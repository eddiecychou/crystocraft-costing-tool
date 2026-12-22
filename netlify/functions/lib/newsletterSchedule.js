import { randomUUID } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { continuationIssueId as issueId, scheduleInterval } from '../../../newsletter/schedule.js'
import { hasNewsletterSalutation, renderNewsletterGreeting, renderNewsletterSalutation } from '../../../newsletter/greeting.js'
import { legacyArchiveThrough } from '../../../newsletter/legacyForms.js'
import { OC_DAILY_EMAIL_LIMIT, newsletterQuotaDay } from '../../../newsletter/manualLimits.js'
import { newsletterConsentBasis } from '../../../newsletter/eligibility.js'
import { newsletterMessage, validDraft } from './manualNewsletter.js'
import { continuationMessage, continuationReplyTo } from './newsletterFirstBatch.js'
import { isSuppressed, newsletterSuppression } from './newsletterSuppression.js'
import { readEmailQuota, saveEmailQuota } from './newsletterQuota.js'
import { currentSubscribers, fail, hash, subscriberAudience, subscriberMessage, subscriberSources } from './subscriberCampaign.js'

import { christmasGreeting } from './christmasGreeting.js'
import { loadCustomerActivity } from './customerWorkbench.js'
const limit = 10
const stamp = () => FieldValue.serverTimestamp()
const nextTick = time => (Math.floor(time / scheduleInterval) + 1) * scheduleInterval
const nextDay = time => Date.parse(newsletterQuotaDay(time) + 'T00:00:00Z') + 86400000
const safeAddress = email => /^[^@/\s]+@[^@/\s]+\.[^@/\s]+$/.test(email) && email === email.toLowerCase() &&
  email !== continuationReplyTo && !/@(?:example\.(?:com|net|org|invalid)|[^@]+\.(?:invalid|test))$|^(?:qa|test|demo)[-_.+]/i.test(email)
const captured = (row, email) => row?.email?.trim().toLowerCase() === email && row.source_import === 'wordpress_signup' &&
  row.audiences?.includes('website') && row.wordpress_signup_at?.toMillis?.() <= Date.parse(legacyArchiveThrough)

function refs(db, id = issueId) {
  return { issue: db.doc('marketing_campaigns/' + id), schedule: db.doc('newsletter_schedules/' + id),
    first: db.doc('newsletter_manual_dispatches/' + id) }
}

function status(row) {
  return { state: row.state, remaining: row.pending.length,
    sent: row.initialSent + Object.keys(row.accepted).length, skipped: row.skipped,
    nextAt: row.state === 'scheduled' ? row.nextAt : null, note: row.note || '',
  }
}

async function continuationPlan(db, { issue, first }, now) {
  const [campaign, earlier, contacts, quota] = await Promise.all([
    issue.get(), first.get(), db.collection('marketing_contacts').where('audiences','array-contains','website').limit(100).get(),
    db.runTransaction(tx => readEmailQuota(db,tx,newsletterQuotaDay(now))),
  ])
  const batch = earlier.data(), saved = campaign.data()
  if (batch?.kind !== 'website-first-ten' || batch.state !== 'complete' || batch.skipped !== 0 ||
      Object.keys(batch.accepted || {}).length !== 10 || Object.keys(saved?.sent || {}).length !== 10 ||
      !Object.keys(batch.accepted).every(email => !!saved.sent[email])) throw fail(409, 'The first batch could not be matched.')
  continuationMessage(saved, batch.messageHash)
  const matched = contacts.docs.filter(entry => captured(entry.data(), entry.id))
  if (matched.length !== 37 || !Object.keys(batch.accepted).every(email => matched.some(row => row.id === email))) {
    throw fail(409, 'The previously approved website signup list has changed.')
  }
  const pending = matched
    .filter(doc => !saved.sent[doc.id])
    .sort((left, right) => right.get('wordpress_signup_at').toMillis() - left.get('wordpress_signup_at').toMillis() ||
      left.id.localeCompare(right.id))
    .map(doc => doc.id)
  return { pending, messageHash: batch.messageHash, initialSent: Object.keys(saved.sent).length,
    plan: hash(JSON.stringify([batch.messageHash, pending])),
    availableToday: Math.max(0, OC_DAILY_EMAIL_LIMIT - quota.reserved),
  }
}

function immediateAllowance(usage, now) {
  if (!Number.isSafeInteger(usage?.observedAt) || usage.observedAt > now || now-usage.observedAt > 5*60000 ||
      newsletterQuotaDay(usage.observedAt) !== newsletterQuotaDay(now) ||
      usage.daily?.limit !== 100 || usage.monthly?.limit !== 3000 ||
      !Number.isSafeInteger(usage.daily.used) || usage.daily.used < 0 ||
      !Number.isSafeInteger(usage.monthly.used) || usage.monthly.used < usage.daily.used) {
    throw fail(409,'A current Resend allowance reading is required.')
  }
  return Math.min(usage.daily.limit-usage.daily.used,usage.monthly.limit-usage.monthly.used)
}

async function subscriberSchedule({db, config, now, documentId, documents, current, request, reviewer, apiFetch}) {
  const { issue, schedule } = documents
  const body = request.method === 'POST' ? await request.json().catch(() => null) : null
  const action = body?.action
  if (current && (request.method === 'GET' || ['preview','start'].includes(action))) return status(current)
  if (['pause','resume'].includes(action)) return changeSchedule(db, schedule, action, now)
  if (request.method !== 'GET' && !['preview','start'].includes(action)) throw fail(400,'Choose a send action.')
  if (body?.emails !== undefined && (!Array.isArray(body.emails) ||
    body.emails.some(value => typeof value !== 'string' || value.length > 254))) throw fail(400,'Invalid subscriber selection.')
  const source = body?.source ?? 'all'
  if (!subscriberSources.includes(source)) throw fail(400,'Select an OC subscriber source.')
  const selected = body?.emails ? new Set(body.emails.map(email => email.trim().toLowerCase())) : null
  const snapshot = await issue.get()
  if (!snapshot.exists) throw fail(404,'Newsletter draft not found.')
  const saved = snapshot.data()
  if (!validDraft(saved) || Object.keys(saved.queued || {}).length) throw fail(409,'Open an unsent newsletter draft.')
  const messageHash = hash(JSON.stringify(subscriberMessage(saved)))
  const pending = await subscriberAudience(db, config, source, selected)
  const plan = hash(JSON.stringify([messageHash,source,pending]))
  if (action !== 'start') return {state:'ready',remaining:pending.length,plan,dailyLimit:OC_DAILY_EMAIL_LIMIT}
  if (body.plan !== plan) throw fail(409,'The draft or subscriber list changed. Check the updated count before sending.')
  if (!pending.length) throw fail(409,'There are no subscribed recipients for this draft.')

  await db.runTransaction(async tx => {
    const [existing, fresh, actor] = await tx.getAll(schedule,issue,db.doc('users/' + reviewer))
    if (existing.exists) return
    if (actor.get('role') !== 'admin') throw fail(403,'Administrator access required.')
    const newsletter = fresh.data()
    if (!validDraft(newsletter) || Object.keys(newsletter.queued || {}).length ||
      hash(JSON.stringify(subscriberMessage(newsletter))) !== messageHash) {
      throw fail(409,'The draft changed. Reopen it before sending.')
    }
    tx.create(schedule,{state:'scheduled',source,pending,personalize:true,compoundGivenNames:true,
      ...(hasNewsletterSalutation(subscriberMessage(newsletter)) && {salutations:true}),initialSent:0,accepted:{},skipped:0,messageHash,
      authorizedBy:reviewer,authorizedAt:stamp(),updatedAt:stamp(),nextAt:now()})
    tx.update(issue,{status:'scheduled',updated_at:stamp()})
  })
  await runNewsletterSchedule({db,config,now,apiFetch,id:documentId})
  return status((await schedule.get()).data())
}

async function changeSchedule(db, schedule, action, now) {
  return db.runTransaction(async tx => {
    const job = (await tx.get(schedule)).data()
    if (!job) throw fail(409, 'There is no active schedule.')
    const state = action === 'pause' && job.state === 'scheduled' ? 'paused' :
      action === 'resume' && job.state === 'paused' ? 'scheduled' : job.state
    const nextAt = state === 'paused' ? null : job.nextAt ?? now()
    tx.update(schedule, { state, nextAt, updatedAt: stamp() })
    return status({ ...job, state, nextAt })
  })
}

export function scheduleNewsletter({ db, config, reviewerFor, now, apiFetch = fetch }) {
  return async (request, url) => {
    const reviewer = await reviewerFor(request)
    if (!reviewer) throw fail(403, 'Administrator access required.')
    const documentId = url.searchParams.get('id') || ''
    if (!/^[a-z0-9_-]{1,120}$/i.test(documentId)) throw fail(404, 'Newsletter schedule not found.')
    if (!config.schedulingEnabled || config.base !== 'https://portal.crystocraft.com' || !config.secret || !config.apiKey) {
      throw fail(503, 'Newsletter scheduling is unavailable here.')
    }
    const documents = refs(db, documentId)
    const { issue, schedule } = documents
    const current = (await schedule.get()).data()
    if (documentId !== issueId) {
      return subscriberSchedule({db,config,now,documentId,documents,current,request,reviewer,apiFetch})
    }
    if (request.method === 'GET') {
      if (current) return status(current)
      const plan = await continuationPlan(db, documents, now())
      return { state: 'ready', remaining: plan.pending.length, sent: plan.initialSent, plan: plan.plan,
        availableToday: plan.availableToday, dailyLimit: OC_DAILY_EMAIL_LIMIT }
    }

    const body = await request.json().catch(() => null)
    if (body?.action === 'run-now') {
      if (current?.state === 'scheduled' && current.immediate?.day === newsletterQuotaDay(now())) {
        await runNewsletterSchedule({ db, config, now, apiFetch })
      }
      const live=(await schedule.get()).data()
      if (!live) throw fail(409,'There is no active schedule.')
      return status(live)
    }
    const immediate = body?.action === 'send-now'
    if (body?.action === 'start' || immediate) {
      if (current) return status(current)
      const plan = await continuationPlan(db, documents, now())
      if (body.plan !== plan.plan) throw fail(409, 'The next batch changed. Refresh the schedule preview.')
      return db.runTransaction(async tx => {
        const [live, saved] = await tx.getAll(schedule, issue)
        if (live.exists) return status(live.data())
        continuationMessage(saved.data(), plan.messageHash)
        if (Object.keys(saved.get('sent') || {}).length !== plan.initialSent) throw fail(409, 'The send history changed.')
        const tick = now()
        let allowance
        if (immediate) {
          const available = immediateAllowance(body.usage,tick)
          const day = newsletterQuotaDay(tick)
          const {reserved} = await readEmailQuota(db,tx,day)
          const ceiling = Math.min(100,reserved+available)
          if (ceiling-reserved < plan.pending.length) throw fail(409,'Resend does not have room for the full approved continuation.')
          allowance = { day, ceiling, observedAt:body.usage.observedAt,
            dailyUsed:body.usage.daily.used, monthlyUsed:body.usage.monthly.used }
        }
        const job = { state: 'scheduled', pending: plan.pending, initialSent: plan.initialSent,
          accepted: {}, skipped: 0, authorizedBy: reviewer, authorizedAt: stamp(), messageHash: plan.messageHash,
          nextAt: immediate ? tick : nextTick(tick), updatedAt: stamp(),
          ...(allowance ? {immediate:allowance} : {}) }
        tx.create(schedule, job)
        tx.update(issue, { status: 'scheduled', updated_at: stamp() })
        return status(job)
      })
    }
    if (!['pause','resume'].includes(body?.action)) throw fail(400, 'Choose a schedule action.')
    return changeSchedule(db, schedule, body.action, now)
  }
}

async function eligibility(db, tx, emails, sent) {
  const candidates = emails.filter(email => safeAddress(email) && !sent[email])
  if (!candidates.length) return []
  const signups = await tx.getAll(...candidates.map(email => db.doc('website_newsletter/' + email)))
  const { legacy, blocked } = await newsletterSuppression(db, tx, candidates)
  return candidates.flatMap((email, index) => {
    const contact = legacy.get(email), signup = signups[index], row = signup.data()
    return captured(contact,email) && contact.status === 'subscribed' && contact.emailable === true &&
      !contact.resubscribe_requested_at && !blocked.has(email) && !isSuppressed(row) &&
      (!row || newsletterConsentBasis(row) && !row.welcome?.state)
      ? [{ email, signup, signedUpAt:contact.wordpress_signup_at }] : []
  })
}

async function deliverBatch(apiFetch, apiKey, batch) {
  try {
    const response = await apiFetch('https://api.resend.com/emails/batch', { method: 'POST',
      signal: AbortSignal.timeout(6500), body:batch.payload,
      headers:{ Authorization:'Bearer ' + apiKey, 'Content-Type':'application/json', 'Idempotency-Key':batch.key,
        'x-batch-validation':'strict' } })
    const result = await response.json()
    if (response.ok && result.data?.length === batch.recipients.length &&
        result.data.every(row => typeof row?.id === 'string' && row.id)) return { data: result.data }
    // A quota rejection accepts none of a strict batch. Ambiguous results keep
    // their exact payload and provider key until reconciled.
    if (response.status === 429) return { defer: /daily|monthly|quota/i.test(result.name + ' ' + result.message) ? 'quota' : 'rate' }
    if ([400,401,403,404,422].includes(response.status)) return { rejected: true }
  } catch {}
  return { uncertain: true }
}

export async function runSubscriberSchedules(options) {
  const {db, now = Date.now} = options
  const due = await db.collection('newsletter_schedules').where('nextAt','>',0)
    .where('nextAt','<=',now()).orderBy('nextAt').limit(2).get()
  const next = due.docs.find(row => row.id !== issueId && row.get('state') === 'scheduled')
  if (next) await runNewsletterSchedule({...options,id:next.id})
}

export async function runNewsletterSchedule({ db, config, now = Date.now, apiFetch = fetch, id = issueId }) {
  const { issue, schedule } = refs(db, id)
  const general = id !== issueId
  const render = (message, emails, firstNames, salutations, recipientRefs) => JSON.stringify(emails.map((email, index) => {
    const firstName = firstNames?.[index], salutation = salutations?.[index]
    const personalize = (value, html = false) => {
      const legacy = firstName ? renderNewsletterGreeting(value, firstName, html) : value
      const override = salutation === recipientRefs?.[email]?.salutationOverride
      return salutation ? renderNewsletterSalutation(legacy, salutation, html, override) : legacy
    }
    const personalized = {
      ...message, html: personalize(message.html, true), ...(message.text && {text:personalize(message.text)}),
    }
    return newsletterMessage(config, personalized, email, continuationReplyTo)
  }))
  const lock = randomUUID()
  const batch = await db.runTransaction(async tx => {
    const tick = now(), instant = await tx.get(schedule), job = instant.data()
    if (job?.state !== 'scheduled' || job.nextAt > tick || job.batch?.leaseUntil > tick) return null
    const campaign = (await tx.get(issue)).data()
    let message
    try {
      if (general) {
        message = subscriberMessage(campaign)
        const owner = (await tx.get(db.doc('users/' + job.authorizedBy))).data()
        if (owner?.role !== 'admin' || campaign.status !== 'scheduled' ||
            hash(JSON.stringify(message)) !== job.messageHash) throw Error('Campaign changed')
      } else message = continuationMessage(campaign, job.messageHash)
    } catch {
      tx.update(schedule, { state:'attention', nextAt:null, note:'The newsletter or its send approval changed.', updatedAt:stamp() })
      return null
    }
    const greeting = christmasGreeting(id, job, tick)
    if (greeting?.hold) {
      tx.update(schedule, { state:'attention', nextAt:null, note:greeting.hold, updatedAt:stamp() })
      return null
    }
    const sent = campaign.sent || {}
    const reasons = new Map()
    const consent = emails => general ? currentSubscribers(db,tx,emails.filter(email => !Object.hasOwn(sent,email)),job.source,{
      exact:job.recipientRefs, personalize:job.personalize, salutations:job.salutations, compoundGivenNames:job.compoundGivenNames,
      onSkip:(email,reason)=>reasons.set(email,reason),
    }) : eligibility(db, tx, emails, sent)
    const check=async emails=>{
      const eligible=await consent(emails.filter(email=>{
        if (email !== greeting?.excluded) return true
        reasons.set(email,'Excluded from this greeting at review.')
        return false
      }))
      if (!eligible.length) return []
      const gates=await loadCustomerActivity(db,null,{tx,now:tick,newsletter:true,reviewedGreeting:!!greeting,
        recipients:eligible.map(({email})=>{
          const ref=job.recipientRefs?.[email]
          return ref?.source==='marketing' ? {email,source:'contact',id:ref.id} : {email}
        })}).catch(error=>{
          console.error('Newsletter safety lookup unavailable. Dispatch blocked.')
          throw error
        })
      return eligible.filter((row,i)=>{
        if (gates[i].gate==='green') return true
        reasons.set(row.email,gates[i].gateReasons.join(' · '))
        return false
      })
    }
    const day = newsletterQuotaDay(tick)
    if (job.batch) {
      const replay = job.batch
      const stillEligible = await check(replay.recipients)
      const payload = general ? render(message,replay.recipients,replay.firstNames,replay.salutations,job.recipientRefs) : replay.payload
      const changedSalutation = replay.salutations && stillEligible.some((row,index) => row.salutation !== replay.salutations[index])
      if (changedSalutation || replay.day !== day || nextDay(tick) - tick < 60000 || tick - replay.startedAt >= 23 * 3600000 ||
          stillEligible.length !== replay.recipients.length || general && hash(payload) !== replay.payloadHash) {
        tx.update(schedule, { state:'attention', nextAt:null, note:'An earlier provider response needs checking.', updatedAt:stamp() })
        return null
      }
      const claim = { ...replay, lock, leaseUntil:tick + 90000, retry:true }
      tx.update(schedule, { batch:claim, updatedAt:stamp() })
      return { ...claim,payload }
    }
    const { ref:quota, reserved } = await readEmailQuota(db, tx, day)
    if (general && (reserved >= OC_DAILY_EMAIL_LIMIT || nextDay(tick) - tick < 60000)) {
      saveEmailQuota(tx, quota, reserved)
      tx.update(schedule,{nextAt:nextDay(tick),updatedAt:stamp()})
      return null
    }
    // For large lists, recheck the upcoming addresses rather than re-reading
    // the entire frozen list at each tick.
    const upcoming = job.pending.slice(0, limit * 3)
    const eligible = await check(upcoming)
    const pending = eligible.map(row => row.email).concat(job.pending.slice(upcoming.length))
    const skipped = job.skipped + job.pending.length - pending.length
    const kept = new Set(pending)
    const removed = upcoming.filter(email=>!kept.has(email))
    const skipHistory = removed.length ? {
      ...(job.recipientRefs && {skippedEmails:[...(job.skippedEmails || []),...removed]}),
      skippedRecipients:{...job.skippedRecipients,...Object.fromEntries(removed.map(email=>[email,{
        email,checkedAt:tick,at:tick,reason:reasons.get(email) || 'The subscriber was no longer eligible at send time.',
      }]))},
    } : {}
    if (!pending.length) {
      tx.update(schedule, { state:'complete', pending, skipped, ...skipHistory, nextAt:null, updatedAt:stamp() })
      tx.update(issue, { status:'completed', updated_at:stamp() })
      return null
    }
    if (!eligible.length) {
      tx.update(schedule,{pending,skipped,...skipHistory,nextAt:nextTick(tick),updatedAt:stamp()})
      return null
    }
    const immediate = !general && job.immediate?.day === day
    const ceiling = immediate ? job.immediate.ceiling : OC_DAILY_EMAIL_LIMIT
    const slots = Math.min(limit, ceiling - reserved)
    // Leave enough time for the provider to accept before this UTC day's
    // reservation resets.
    if (slots <= 0 || nextDay(tick) - tick < 60000) {
      saveEmailQuota(tx, quota, reserved)
      tx.update(schedule, { pending, skipped, ...skipHistory, nextAt:nextDay(tick), updatedAt:stamp() })
      return null
    }
    const chosen = eligible.slice(0, slots)
    const recipients = chosen.map(row => row.email)
    const firstNames = job.personalize && chosen.map(row => row.firstName || 'Hi')
    const salutations = job.salutations && chosen.map(row => row.salutation || 'Hi')
    const payload = render(message,recipients,firstNames,salutations,job.recipientRefs)
    const claim = { recipients, ...(firstNames && { firstNames }), ...(salutations && { salutations }), ...(general ? {payloadHash:hash(payload)} : {payload}), day,
      startedAt:tick, lock, leaseUntil:tick + 90000, immediate, exhausted:reserved + recipients.length === ceiling,
      key:'oc-newsletter-schedule-' + hash(id).slice(0,20) + '-' + lock }
    saveEmailQuota(tx, quota, reserved + recipients.length)
    for (const { email, signup, signedUpAt } of chosen) {
      if (signup && !signup.exists) tx.create(signup.ref, { email, status:'documented', sources:['legacy-website'],
        requestedAt:signedUpAt, updatedAt:stamp(), ownerConsent:{
          source:'owner-confirmed-website-newsletter-list', attestedAt:stamp(), reviewedBy:job.authorizedBy, dispatch:issueId,
        } })
    }
    tx.update(schedule, { pending, skipped, ...skipHistory, batch:claim, updatedAt:stamp() })
    return { ...claim,payload }
  })
  if (!batch) return

  const result = await deliverBatch(apiFetch, config.apiKey, batch)
  await db.runTransaction(async tx => {
    const [saved, campaign] = await tx.getAll(schedule, issue)
    const job = saved.data(), tick = now()
    if (job?.batch?.lock !== lock) return
    const fields = { updatedAt:stamp() }
    if (result.data) {
      const receipts = Object.fromEntries(batch.recipients.map((email, index) => [email, result.data[index].id]))
      const sent = Object.fromEntries(batch.recipients.map(email => [email, new Date(tick).toISOString()]))
      const pending = job.pending.filter(email => !Object.hasOwn(receipts,email))
      const nextAt = pending.length && job.state === 'scheduled' ?
        (batch.exhausted ? nextDay(tick) : batch.immediate ? tick : nextTick(tick)) : null
      const sentSalutations = batch.salutations && Object.fromEntries(batch.recipients.map((email, index) => [email, batch.salutations[index]]))
      tx.update(schedule, { ...fields, accepted:{ ...job.accepted, ...receipts }, pending, batch:null, note:'',
        ...(sentSalutations && {sentSalutations:{...job.sentSalutations,...sentSalutations}}),
        nextAt, state:pending.length ? job.state : 'complete' })
      tx.update(issue, { sent:{ ...campaign.get('sent'), ...sent }, status:pending.length ? 'scheduled' : 'completed',
        updated_at:stamp() })
    } else if ((result.defer || result.rejected) && !batch.retry) {
      const quota = db.doc('newsletter_send_quota/' + batch.day)
      const reserved = (await tx.get(quota)).get('reserved') || 0
      saveEmailQuota(tx, quota, Math.max(0, reserved - batch.recipients.length))
      const rejectedRecipients = result.rejected && Object.fromEntries(batch.recipients.map(email=>[
        email,{at:tick,reason:'The mail provider rejected the batch.'},
      ]))
      tx.update(schedule, { ...fields, batch:null, state:result.rejected ? 'attention' : job.state,
        ...(rejectedRecipients && {rejectedRecipients:{...job.rejectedRecipients,...rejectedRecipients}}),
        nextAt:result.rejected || job.state === 'paused' ? null : result.defer === 'quota' ? nextDay(tick) : nextTick(tick),
        note:result.rejected ? 'The mail provider rejected the batch.' : 'Waiting for the mail provider allowance.' })
    } else {
      const retryAt = nextTick(tick)
      const state = (batch.retry && (result.rejected || result.defer === 'quota')) ? 'attention' : job.state
      tx.update(schedule, { ...fields, state, nextAt:state === 'scheduled' ? retryAt : null, 'batch.leaseUntil':0,
        note:'Waiting to reconcile the last provider response.' })
    }
  })
}
