import { createHash, randomUUID } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { continuationIssueId as issueId, scheduleInterval } from '../../../newsletter/schedule.js'
import { legacyArchiveThrough } from '../../../newsletter/legacyForms.js'
import { NEWSLETTER_DAILY_LIMIT, newsletterQuotaDay } from '../../../newsletter/manualLimits.js'
import { newsletterConsentBasis } from '../../../newsletter/eligibility.js'
import { newsletterMessage } from './manualNewsletter.js'
import { continuationMessage, continuationReplyTo } from './newsletterFirstBatch.js'
import { isSuppressed, newsletterSuppression } from './newsletterSuppression.js'
import { readEmailQuota, saveEmailQuota } from './newsletterQuota.js'

const limit = 10
const stamp = () => FieldValue.serverTimestamp()
const hash = value => createHash('sha256').update(value).digest('hex')
const fail = (status, message) => Object.assign(Error(message), { status })
const nextTick = time => (Math.floor(time / scheduleInterval) + 1) * scheduleInterval
const nextDay = time => Date.parse(newsletterQuotaDay(time) + 'T00:00:00Z') + 86400000
const safeAddress = email => /^[^@/\s]+@[^@/\s]+\.[^@/\s]+$/.test(email) && email === email.toLowerCase() &&
  email !== continuationReplyTo && !/@(?:example\.(?:com|net|org|invalid)|[^@]+\.(?:invalid|test))$|^(?:qa|test|demo)[-_.+]/i.test(email)
const captured = (row, email) => row?.email?.trim().toLowerCase() === email && row.source_import === 'wordpress_signup' &&
  row.audiences?.includes('website') && row.wordpress_signup_at?.toMillis?.() <= Date.parse(legacyArchiveThrough)

function refs(db) {
  return { issue: db.doc('marketing_campaigns/' + issueId), schedule: db.doc('newsletter_schedules/' + issueId),
    first: db.doc('newsletter_manual_dispatches/' + issueId) }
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
    availableToday: Math.max(0, NEWSLETTER_DAILY_LIMIT - quota.reserved),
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

export function scheduleNewsletter({ db, config, reviewerFor, now, apiFetch = fetch }) {
  return async (request, url) => {
    const reviewer = await reviewerFor(request)
    if (!reviewer) throw fail(403, 'Administrator access required.')
    if (url.searchParams.get('id') !== issueId) throw fail(404, 'Newsletter schedule not found.')
    if (!config.schedulingEnabled || config.base !== 'https://portal.crystocraft.com' || !config.secret || !config.apiKey) {
      throw fail(503, 'Newsletter scheduling is unavailable here.')
    }
    const documents = refs(db)
    const { issue, schedule } = documents
    const current = (await schedule.get()).data()
    if (request.method === 'GET') {
      if (current) return status(current)
      const plan = await continuationPlan(db, documents, now())
      return { state: 'ready', remaining: plan.pending.length, sent: plan.initialSent, plan: plan.plan,
        availableToday: plan.availableToday, dailyLimit: NEWSLETTER_DAILY_LIMIT }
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
    return db.runTransaction(async tx => {
      const job = (await tx.get(schedule)).data()
      if (!job) throw fail(409, 'There is no active schedule.')
      const state = body.action === 'pause' && job.state === 'scheduled' ? 'paused' :
        body.action === 'resume' && job.state === 'paused' ? 'scheduled' : job.state
      tx.update(schedule, { state, updatedAt: stamp() })
      return status({ ...job, state })
    })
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

export async function runNewsletterSchedule({ db, config, now = Date.now, apiFetch = fetch }) {
  const { issue, schedule } = refs(db)
  const lock = randomUUID()
  const batch = await db.runTransaction(async tx => {
    const tick = now(), instant = await tx.get(schedule), job = instant.data()
    if (job?.state !== 'scheduled' || job.nextAt > tick || job.batch?.leaseUntil > tick) return null
    const campaign = (await tx.get(issue)).data()
    let message
    try { message = continuationMessage(campaign, job.messageHash) }
    catch {
      tx.update(schedule, { state:'attention', note:'The saved newsletter changed.', updatedAt:stamp() })
      return null
    }
    const day = newsletterQuotaDay(tick)
    if (job.batch) {
      const replay = job.batch
      const stillEligible = await eligibility(db, tx, replay.recipients, campaign.sent || {})
      if (replay.day !== day || nextDay(tick) - tick < 60000 || tick - replay.startedAt >= 23 * 3600000 ||
          stillEligible.length !== replay.recipients.length) {
        tx.update(schedule, { state:'attention', note:'An earlier provider response needs checking.', updatedAt:stamp() })
        return null
      }
      const claim = { ...replay, lock, leaseUntil:tick + 90000, retry:true }
      tx.update(schedule, { batch:claim, updatedAt:stamp() })
      return claim
    }
    const { ref:quota, reserved } = await readEmailQuota(db, tx, day)
    const eligible = await eligibility(db, tx, job.pending, campaign.sent || {})
    const pending = eligible.map(row => row.email)
    const skipped = job.skipped + job.pending.length - pending.length
    if (!pending.length) {
      tx.update(schedule, { state:'complete', pending, skipped, nextAt:null, updatedAt:stamp() })
      tx.update(issue, { status:'completed', updated_at:stamp() })
      return null
    }
    const immediate = job.immediate?.day === day
    const ceiling = immediate ? job.immediate.ceiling : NEWSLETTER_DAILY_LIMIT
    const slots = Math.min(limit, ceiling - reserved)
    // Leave enough time for the provider to accept before this UTC day's
    // reservation resets.
    if (slots <= 0 || nextDay(tick) - tick < 60000) {
      saveEmailQuota(tx, quota, reserved)
      tx.update(schedule, { pending, skipped, nextAt:nextDay(tick), updatedAt:stamp() })
      return null
    }
    const chosen = eligible.slice(0, slots)
    const recipients = chosen.map(row => row.email)
    const payload = JSON.stringify(recipients.map(email => newsletterMessage(config, message, email, continuationReplyTo)))
    const claim = { recipients, payload, day, startedAt:tick, lock, leaseUntil:tick + 90000,
      immediate, exhausted:reserved + recipients.length === ceiling,
      key:'oc-newsletter-schedule-' + issueId + '-' + lock }
    saveEmailQuota(tx, quota, reserved + recipients.length)
    for (const { email, signup, signedUpAt } of chosen) {
      if (!signup.exists) tx.create(signup.ref, { email, status:'documented', sources:['legacy-website'],
        requestedAt:signedUpAt, updatedAt:stamp(), ownerConsent:{
          source:'owner-confirmed-website-newsletter-list', attestedAt:stamp(), reviewedBy:job.authorizedBy, dispatch:issueId,
        } })
    }
    tx.update(schedule, { pending, skipped, batch:claim, updatedAt:stamp() })
    return claim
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
      const nextAt = pending.length ? (batch.exhausted ? nextDay(tick) : batch.immediate ? tick : nextTick(tick)) : null
      tx.update(schedule, { ...fields, accepted:{ ...job.accepted, ...receipts }, pending, batch:null, note:'',
        nextAt, state:pending.length ? job.state : 'complete' })
      tx.update(issue, { sent:{ ...campaign.get('sent'), ...sent }, status:pending.length ? 'scheduled' : 'completed',
        updated_at:stamp() })
    } else if ((result.defer || result.rejected) && !batch.retry) {
      const quota = db.doc('newsletter_send_quota/' + batch.day)
      const reserved = (await tx.get(quota)).get('reserved') || 0
      saveEmailQuota(tx, quota, Math.max(0, reserved - batch.recipients.length))
      tx.update(schedule, { ...fields, batch:null, state:result.rejected ? 'attention' : job.state,
        nextAt:result.defer === 'quota' ? nextDay(tick) : nextTick(tick),
        note:result.rejected ? 'The mail provider rejected the batch.' : 'Waiting for the mail provider allowance.' })
    } else {
      const retryAt = nextTick(tick)
      const state = (batch.retry && (result.rejected || result.defer === 'quota')) ? 'attention' : job.state
      tx.update(schedule, { ...fields, state, nextAt:retryAt, 'batch.leaseUntil':0,
        note:'Waiting to reconcile the last provider response.' })
    }
  })
}
