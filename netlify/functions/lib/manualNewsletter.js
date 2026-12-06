import { createHash, randomUUID } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { copy, escapeHtml, newsletterFooterLink } from '../../../newsletter/content.js'
import { newsletterConsentBasis } from '../../../newsletter/eligibility.js'
import { NEWSLETTER_DAILY_LIMIT, NEWSLETTER_SELECTION_LIMIT, newsletterQuotaDay } from '../../../newsletter/manualLimits.js'
import { newsletterLink } from './newsletterLinks.js'

const NEWEST_LIMIT = 10
const LEASE_MS = 60_000
const REPLY_TO = 'newsletter-replies@example.invalid'
const ADDRESS = 'United Art Metals Factory Limited, 11A Seabright Plaza, 9–23 Shell Road, Causeway Bay, Hong Kong'
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const error = (status, message) => Object.assign(Error(message), { status })
const final = state => state === 'captured' || state === 'suppressed'

export function validDraft(draft) {
  return draft?.status === 'draft' && draft.segment?.source === 'newsletter' &&
    Object.keys(draft.segment).length === 1 && !Object.keys(draft.sent || {}).length &&
    !Object.keys(draft.failed || {}).length && !draft.scheduled_at && !draft.scheduledAt && !draft.sent_at && !draft.sentAt &&
    typeof draft.subject === 'string' && draft.subject.trim() &&
    typeof draft.bodyHtml === 'string' && draft.bodyHtml.length <= 150_000 &&
    /<\/body>/i.test(draft.bodyHtml)
}

export function newsletterMessage(config, message, email, replyTo) {
  const unsubscribe = newsletterLink(config, 'unsubscribe', email, '')
  const label = copy.en.unsubscribe
  const footer = `<p style="font:13px/1.6 Arial,Helvetica,sans-serif">${escapeHtml(ADDRESS)}<br>${newsletterFooterLink(label, unsubscribe)}</p>`
  const html = message.html.replace(newsletterFooterLink(label), '').replace(/<\/body>/i, () => footer + '</body>')
  return {
    from: 'Crystocraft <news@crystocraft.com>', to: [email], reply_to: replyTo,
    subject: message.subject, html,
    ...(message.text ? { text: [message.text, ADDRESS, label + ': ' + unsubscribe].join('\n\n') } : {}),
    headers: { 'List-Unsubscribe': '<' + unsubscribe + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    tags: [{ name: 'stream', value: 'website_newsletter' }],
  }
}

export function manualNewsletter({ db, config, send, reviewerFor, history, isSuppressed, now, validEmail }) {
  const mock = !!send && typeof config.acceptsEmail === 'function' && !!config.secret && config.base?.startsWith('https://')
  const acceptsEmail = email => validEmail(email) && (!config.acceptsEmail || config.acceptsEmail(email))
  async function eligible(tx, snapshot) {
    const email = snapshot.id, row = snapshot.data()
    return acceptsEmail(email) && row?.email === email &&
      newsletterConsentBasis(row) && !isSuppressed(row) &&
      await history(db, tx, email) !== 'suppressed'
  }

  async function newest(tx) {
    const recipients = []
    const query = db.collection('website_newsletter').orderBy('requestedAt', 'desc').limit(30)
    let cursor
    while (recipients.length < NEWEST_LIMIT) {
      const page = await tx.get(cursor ? query.startAfter(cursor) : query)
      for (const snapshot of page.docs) {
        if (await eligible(tx, snapshot)) recipients.push(snapshot.id)
        if (recipients.length === NEWEST_LIMIT) break
      }
      if (page.size < 30) break
      cursor = page.docs.at(-1)
    }
    return recipients
  }

  function selectionFrom(values) {
    if (!Array.isArray(values) || !values.length || values.length > NEWSLETTER_SELECTION_LIMIT ||
      values.some(value => typeof value !== 'string' || !acceptsEmail(value.trim().toLowerCase()))) {
      throw error(400, 'Choose up to ' + NEWSLETTER_SELECTION_LIMIT + ' mail recipients.')
    }
    return [...new Set(values.map(value => value.trim().toLowerCase()))].sort()
  }

  async function fromSelection(tx, selection) {
    const snapshots = await tx.getAll(...selection.map(email => db.doc('website_newsletter/' + email)))
    const matches = await Promise.all(snapshots.map(async snapshot => await eligible(tx, snapshot) ? snapshot.id : null))
    return matches.filter(Boolean).sort()
  }

  const summary = job => {
    const outcomes = Object.values(job.outcomes || {})
    return {
      count: job.recipients.length,
      captured: outcomes.filter(s => s === 'captured').length,
      suppressed: outcomes.filter(s => s === 'suppressed').length,
      pending: job.recipients.length - outcomes.filter(final).length,
    }
  }

  return async function handle(req, url) {
    const reviewer = await reviewerFor(req)
    if (!reviewer) throw error(403, 'Administrator access required.')
    const id = url.searchParams.get('id') || ''
    if (!/^[a-z0-9_-]{1,120}$/i.test(id)) throw error(400, 'Invalid newsletter draft.')
    const draft = db.doc('marketing_campaigns/' + id)
    const dispatch = db.doc('newsletter_manual_dispatches/' + id)
    const post = req.method === 'POST'
    const body = post ? await req.json().catch(() => null) : null
    const preview = !post || body?.preview === true
    if (!mock && (!preview || !config.recipientPreview)) throw error(503, 'Manual newsletter delivery is disabled.')
    const selection = body && Object.hasOwn(body, 'emails') ? selectionFrom(body.emails) : null
    if (post && preview && !selection) throw error(400, 'Choose at least one recipient.')
    const selectionHash = selection ? digest(selection) : null
    const lease = randomUUID()
    const plan = await db.runTransaction(async tx => {
      const [saved, batch] = await tx.getAll(draft, dispatch)
      const campaign = saved.data(), job = batch.data()
      if (!validDraft(campaign)) throw error(409, 'Select an unsent website newsletter draft.')
      const message = { subject: campaign.subject, html: campaign.bodyHtml,
        ...(typeof campaign.bodyText === 'string' && campaign.bodyText.length <= 10000 ? { text: campaign.bodyText } : {}) }
      const messageHash = digest(message)
      if (job && job.messageHash !== messageHash) throw error(409, 'The saved draft changed after the mock batch was created.')
      if (job && post && (job.selectionHash ?? null) !== selectionHash) {
        throw error(409, 'This draft already has a batch. Use the original selection or start a new draft.')
      }
      const recipients = job?.recipients || (selection ? await fromSelection(tx, selection) : await newest(tx))
      const chosen = job?.selection || selection
      const chosenHash = job?.selectionHash || selectionHash
      const ticket = digest(chosenHash ? [id, messageHash, recipients, chosenHash] : [id, messageHash, recipients])
      const result = summary(job || { recipients })
      const day = newsletterQuotaDay(now())
      const quota = db.doc('newsletter_send_quota/' + day)
      const reserved = mock ? (await tx.get(quota)).get('reserved') || 0 : 0
      const available = Math.max(0, NEWSLETTER_DAILY_LIMIT - reserved)
      const reserve = job?.quotaDay === day ? 0 : result.pending
      if (preview) return { result: { ...result, ticket, mode: mock ? 'mock' : 'preview',
        recipients, selection: chosen, frozen: !!job,
        recipientStates: Object.fromEntries(recipients.map((email, index) => [email, job?.outcomes?.[index] || 'unsent'])),
        skipped: chosen ? chosen.filter(email => !recipients.includes(email)) : [],
        ...(mock ? { available, canSend: reserve <= available } : {}) } }
      if (body?.ticket !== ticket) throw error(409, 'The draft or audience changed. Preview recipients again.')
      if (!result.pending) return { result }
      if (job?.leaseUntil > now()) return { result: { ...result, busy: true } }
      if (reserve > available) throw error(409, 'Only ' + available + ' of today’s ' + NEWSLETTER_DAILY_LIMIT + ' newsletter places remain.')
      if (reserve) tx.set(quota, { reserved: reserved + reserve })
      const lock = { lease, leaseUntil: now() + LEASE_MS, quotaDay: day }
      if (job) tx.update(dispatch, lock)
      else tx.create(dispatch, {
        ...lock, messageHash, recipients, ...(selectionHash ? { selection, selectionHash } : {}),
        requestedBy: reviewer, requestedAt: FieldValue.serverTimestamp(), outcomes: {},
      })
      return { recipients, message, outcomes: job?.outcomes || {} }
    })
    if (plan.result) return plan.result

    const processed = await Promise.all(plan.recipients.map(async (email, index) => {
      if (final(plan.outcomes[index])) return plan.outcomes[index]
      try {
        const allowed = await db.runTransaction(async tx => {
          const signup = await tx.get(db.doc('website_newsletter/' + email))
          return eligible(tx, signup)
        })
        if (!allowed) return 'suppressed'
        const key = 'newsletter-intro-' + digest([id, email])
        const result = await send(JSON.stringify(newsletterMessage(config, plan.message, email, REPLY_TO)), key)
        return result.status === 'sent' ? 'captured' : 'retry'
      } catch {
        return 'retry'
      }
    }))
    return db.runTransaction(async tx => {
      const latest = (await tx.get(dispatch)).data()
      if (latest.lease !== lease) return summary(latest)
      const outcomes = Object.fromEntries(processed.entries())
      tx.update(dispatch, { outcomes, leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() })
      return summary({ ...latest, outcomes })
    })
  }
}
