import { createHash } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { NEWSLETTER_DAILY_LIMIT, newsletterQuotaDay } from '../../../newsletter/manualLimits.js'
import { validDraft, newsletterMessage } from './manualNewsletter.js'
import { continuationIssueId as draftId } from '../../../newsletter/schedule.js'

const subject = 'What would you like to see from Crystocraft?'
export const continuationReplyTo = 'eddie@uart.com.hk'
const maximum = 10
const digest = value => createHash('sha256').update(value).digest('hex')
const fail = (status, message) => Object.assign(Error(message), { status })
const letters = value => value.replace(/\s/g, '')
const text = [
  'Hi there,',
  'Thanks for subscribing to Crystocraft. We make crystal gifts and keepsakes, from figurines and music boxes to spinning whisky glasses. We also work with retailers and businesses on wholesale and custom gifts.',
  'Are you shopping for yourself or for a gift, looking for products for your business, or a bit of both? Just reply and tell me what caught your eye. I’d be happy to point you to the right range.',
  'Best regards,\nEddie\nCrystocraft',
].join('\n\n')

function parseGrant(value, now) {
  let grant
  try { grant = JSON.parse(value || 'null') } catch { return null }
  if (grant?.draftId !== draftId || !Number.isSafeInteger(grant.expires) ||
      grant.expires <= now || grant.expires > now + 24 * 3600000 ||
      !/^[a-f0-9]{64}$/.test(grant.secretHash || '') || !/^[a-f0-9]{64}$/.test(grant.messageHash || '') ||
      !Array.isArray(grant.recipients) || grant.recipients.length !== maximum ||
      new Set(grant.recipients).size !== maximum ||
      grant.recipients.some(hash => !/^[a-f0-9]{64}$/.test(hash))) return null
  return grant
}

export function continuationMessage(row, messageHash) {
  if (row?.segment?.source !== 'newsletter' || row.name !== 'Crystocraft welcome newsletter' || row.subject !== subject ||
      typeof row.bodyText !== 'string' || letters(row.bodyText) !== letters(text) ||
      digest(JSON.stringify([row.subject, row.bodyHtml, row.bodyText])) !== messageHash) {
    throw fail(409, 'The approved newsletter has changed.')
  }
  return { subject, html: row.bodyHtml, text }
}

function outcome(job) {
  return {
    state: job.state,
    accepted: Object.keys(job.accepted || {}).length,
    skipped: job.skipped,
    attempted: job.recipients.length,
  }
}

function usageHeadroom(periods) {
  if (periods.some(period => !period || !Number.isSafeInteger(period.used) || period.used < 0 ||
      !(period.limit === null || Number.isSafeInteger(period.limit) && period.limit >= 0))) return null
  return Math.max(0, Math.min(...periods.map(period => period.limit === null ? Infinity : period.limit - period.used)))
}

async function providerHeadroom(apiFetch, key) {
  try {
    const result = await apiFetch('https://api.resend.com/usage', {
      headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(5000),
    })
    if (!result.ok) return null
    const { emails } = await result.json()
    return usageHeadroom([emails?.daily, emails?.monthly])
  } catch { return null }
}

function dashboardHeadroom(reading, now) {
  if (!Number.isSafeInteger(reading?.observedAt) || reading.observedAt > now ||
      now - reading.observedAt > 5 * 60000 || newsletterQuotaDay(reading.observedAt) !== newsletterQuotaDay(now) ||
      !Number.isSafeInteger(reading.daily?.limit) || !Number.isSafeInteger(reading.monthly?.limit)) return null
  return usageHeadroom([reading.daily, reading.monthly])
}

export function firstNewsletterBatch({
  db, config, reviewerFor, history, isSuppressed, validEmail, now, apiFetch = fetch,
}) {
  const issue = db.doc('marketing_campaigns/' + draftId)
  const dispatch = db.doc('newsletter_manual_dispatches/' + draftId)

  return async function handle(req, url) {
    const reviewer = await reviewerFor(req)
    if (!reviewer) throw fail(403, 'Administrator access required.')
    if (url.searchParams.get('id') !== draftId) throw fail(404, 'Newsletter batch not found.')
    const existing = (await dispatch.get()).data()
    if (existing?.kind === 'website-first-ten') return outcome(existing)
    if (existing) throw fail(409, 'This draft already has a dispatch.')
    const grant = parseGrant(config.firstBatchGrant, now())
    if (!grant || config.base !== 'https://portal.crystocraft.com' || !config.apiKey || !config.secret) {
      throw fail(503, 'One-time delivery is off.')
    }
    if (req.method === 'GET') {
      const available = await providerHeadroom(apiFetch, config.apiKey)
      return available === null ? { state: 'dashboard-usage-required' } :
        { state: 'ready', providerAvailable: Math.min(maximum, available) }
    }
    const request = await req.json().catch(() => null)
    if (typeof request?.key !== 'string' || request.key.length > 128 || digest(request.key) !== grant.secretHash) {
      throw fail(403, 'The one-time dispatch key is required.')
    }

    // Identify the authorized ten by address hash. Any changed or suppressed
    // address is skipped. Another address cannot take its place.
    const contacts = await db.collection('marketing_contacts').where('audiences', 'array-contains', 'website').limit(100).get()
    const listed = new Map(contacts.docs.map(s => [digest(s.id), s.ref]))
    const providerAvailable = await providerHeadroom(apiFetch, config.apiKey)
    const available = providerAvailable ?? dashboardHeadroom(request.dashboardUsage, now())
    if (available === null) throw fail(503, 'A current Resend dashboard usage reading is required.')
    const claim = await db.runTransaction(async tx => {
      const [storedDraft, prior] = await tx.getAll(issue, dispatch)
      if (prior.exists) {
        if (prior.get('kind') !== 'website-first-ten') throw fail(409, 'This draft already has a dispatch.')
        return { previous: outcome(prior.data()) }
      }
      if (now() >= grant.expires) throw fail(503, 'One-time delivery is off.')
      if (!validDraft(storedDraft.data())) throw fail(409, 'The approved draft is no longer unsent.')
      const message = continuationMessage(storedDraft.data(), grant.messageHash)
      const day = newsletterQuotaDay(now())
      const quota = db.doc('newsletter_send_quota/' + day)
      const reserved = (await tx.get(quota)).get('reserved') || 0
      const chosen = []
      for (const hash of grant.recipients) {
        const ref = listed.get(hash)
        if (!ref) continue
        const email = ref.id
        if (!validEmail(email) || email !== email.toLowerCase() ||
            /@(?:example\.(?:com|net|org|invalid)|[^@]+\.(?:invalid|test))$|^(?:qa|test|demo)[-_.+]/i.test(email)) continue
        const subscription = db.doc('website_newsletter/' + email)
        const [contact, signup] = await tx.getAll(ref, subscription)
        const record = contact.data()
        if (record?.email?.trim().toLowerCase() !== email || record.source_import !== 'wordpress_signup' ||
            !record.audiences?.includes('website') || record.status !== 'subscribed' || record.emailable !== true ||
            !record.wordpress_signup_at || record.resubscribe_requested_at || isSuppressed(record) ||
            signup.exists || await history(db, tx, email) === 'suppressed') continue
        chosen.push({ email, subscription, signedUpAt: record.wordpress_signup_at })
      }
      if (!chosen.length) throw fail(409, 'None of the selected addresses is eligible.')
      if (chosen.length > available || chosen.length + reserved > NEWSLETTER_DAILY_LIMIT) {
        throw fail(409, 'There is insufficient email capacity for the approved batch.')
      }
      const recipients = chosen.map(row => row.email)
      const job = { kind: 'website-first-ten', state: 'claimed', recipients, skipped: maximum - recipients.length,
        accepted: {}, requestedBy: reviewer, requestedAt: FieldValue.serverTimestamp(), quotaDay: day,
        messageHash: grant.messageHash, ...(providerAvailable === null ? { dashboardUsage: {
          observedAt: request.dashboardUsage.observedAt,
          daily: { used: request.dashboardUsage.daily.used, limit: request.dashboardUsage.daily.limit },
          monthly: { used: request.dashboardUsage.monthly.used, limit: request.dashboardUsage.monthly.limit },
        } } : {}) }
      tx.create(dispatch, job)
      tx.set(quota, { reserved: reserved + chosen.length }, { merge:true })
      for (const row of chosen) tx.create(row.subscription, {
        email: row.email, status: 'documented', sources: ['legacy-website'],
        requestedAt: row.signedUpAt, updatedAt: FieldValue.serverTimestamp(),
        ownerConsent: { source: 'owner-confirmed-website-newsletter-list', attestedAt: FieldValue.serverTimestamp(),
          reviewedBy: reviewer, dispatch: draftId },
      })
      return { message, job }
    })
    if (claim.previous) return claim.previous

    // Recheck suppression immediately before the provider call. Once claimed,
    // a lost response is held for reconciliation and never creates a second send.
    const rendered = new Map(claim.job.recipients.map(email => [email,
      newsletterMessage(config, claim.message, email, continuationReplyTo)]))
    const probes = await Promise.all([...rendered.values()].map(async message => {
      const url = message.headers['List-Unsubscribe'].slice(1,-1)
      const probe = await apiFetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) })
      return probe.ok && (await probe.text()).includes('method="post"')
    }))
    if (probes.some(ok => !ok)) {
      await dispatch.update({ state: 'blocked-unsubscribe' })
      throw fail(503, 'Signed unsubscribe verification failed. Nothing was sent.')
    }
    const recipients = await db.runTransaction(async tx => {
      const addressList = []
      for (const email of claim.job.recipients) {
        const row = await tx.get(db.doc('website_newsletter/' + email))
        if (row.exists && !isSuppressed(row.data()) && await history(db, tx, email) !== 'suppressed') addressList.push(email)
      }
      return addressList
    })
    const messages = recipients.map(email => rendered.get(email))
    const skipped = maximum - recipients.length
    let accepted = {}
    let state = 'complete'
    if (messages.length && now() < grant.expires) {
      try {
        const result = await apiFetch('https://api.resend.com/emails/batch', {
          method: 'POST', signal: AbortSignal.timeout(7000),
          headers: { Authorization: 'Bearer ' + config.apiKey, 'Content-Type': 'application/json',
            'Idempotency-Key': 'crystocraft-newsletter-first-ten-' + draftId,
            'x-batch-validation': 'strict' },
          body: JSON.stringify(messages),
        })
        const data = (await result.json()).data
        if (!result.ok || !Array.isArray(data) || data.length !== messages.length ||
            data.some(item => typeof item?.id !== 'string' || !item.id)) state = 'provider-unconfirmed'
        else accepted = Object.fromEntries(recipients.map((email, index) => [email, data[index].id]))
      } catch { state = 'provider-unconfirmed' }
    } else if (messages.length) state = 'expired'

    return await db.runTransaction(async tx => {
      tx.update(dispatch, { state, accepted, skipped, updatedAt: FieldValue.serverTimestamp() })
      if (Object.keys(accepted).length) tx.update(issue, {
        sent: Object.fromEntries(Object.keys(accepted).map(email => [email, new Date(now()).toISOString()])),
        status: 'completed', sentAt: FieldValue.serverTimestamp(),
      })
      return outcome({ ...claim.job, state, accepted, skipped })
    })
  }
}
