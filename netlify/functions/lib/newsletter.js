import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { FieldPath, FieldValue, Timestamp } from 'firebase-admin/firestore'
import { copy, language, renderNewsletterEmail, shop, trade, version } from '../../../newsletter/content.js'
import { reviewLegacyConsent } from './legacyConsent.js'
import { newsletterConsentBasis } from '../../../newsletter/eligibility.js'
import { OC_DAILY_EMAIL_LIMIT, newsletterQuotaDay } from '../../../newsletter/manualLimits.js'
import { newsletterLink, newsletterToken } from './newsletterLinks.js'
import { manualNewsletter } from './manualNewsletter.js'
import { firstNewsletterBatch } from './newsletterFirstBatch.js'
import { sendPortalMail } from './portalMail.js'
import { isSuppressed, newsletterHistory as history } from './newsletterSuppression.js'
import { campaignTracking } from './campaignTracking.js'
import { newsletterBatches } from './newsletterBatches.js'
import { scheduleNewsletter } from './newsletterSchedule.js'
import { readEmailQuota, saveEmailQuota } from './newsletterQuota.js'

// Existing automatic welcome admission stays at 30 shared reservations.
const WELCOME_ADMISSION_LIMIT = 30

const DAY = 86400000
const collection = 'website_newsletter'
const stamp = () => FieldValue.serverTimestamp()
const emailOf = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
const validEmail = email => email.length <= 254 && /^[^@\s/\x00-\x1f]+@[^@\s/\x00-\x1f]+\.[^@\s/\x00-\x1f]+$/.test(email)
const problem = (status, message) => Object.assign(Error(message), { status })
const bad = () => problem(400, 'Invalid newsletter request.')
const noStore = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }
const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { ...noStore, ...headers } })
const html = (lang, title, body) => new Response(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="max-width:32rem;margin:10vh auto;padding:1.5rem;font:1.1rem/1.5 system-ui"><p>CRYSTOCRAFT</p><h1>${title}</h1>${body}</body></html>`, {
  headers: { ...noStore, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" },
})

function evidence(data, origin) {
  let page
  try { page = new URL(data.page) } catch { throw bad() }
  const locale = data.locale || ''
  const t = copy[language(locale)]
  if (page.origin !== origin || page.username || page.password || page.pathname.length > 1200 ||
      !['footer', 'popup'].includes(data.source) || data.version !== version || data.consent !== t.consent ||
      typeof locale !== 'string' || !/^[a-z\d-]{0,35}$/i.test(locale) || !Array.isArray(data.interests) ||
      data.interests.length > 2 || data.interests.some(v => !['trade','retail'].includes(v))) throw bad()
  return { page: origin + page.pathname, source: data.source, locale, version, wording: t.consent, interests: [...new Set(data.interests)] }
}

function message(kind, row, config) {
  const unsubscribe = newsletterLink(config, 'unsubscribe', row.email, '')
  const links = kind === 'confirmation'
    ? { confirm: newsletterLink(config, 'confirm', row.email, row.nonce), unsubscribe }
    : { shop, trade, unsubscribe }
  return JSON.stringify({ from: 'Crystocraft <news@crystocraft.com>', to: [row.email],
    ...renderNewsletterEmail(kind, row.evidence.locale, links),
    headers: { 'List-Unsubscribe': '<' + unsubscribe + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    tags: [{ name: 'stream', value: 'website_newsletter' }] })
}

export function newsletterHandler({ db, config, authorized, reviewerFor = async () => null, now = Date.now, send = sendPortalMail, manualSend, batchFetch }) {
  const refFor = email => db.collection(collection).doc(email)
  const firstBatch = firstNewsletterBatch({ db, config, reviewerFor, history, isSuppressed, now, validEmail, apiFetch: batchFetch })
  const batches = newsletterBatches({ db, config, reviewerFor, now, apiFetch:batchFetch })
  const scheduling = scheduleNewsletter({ db, config, reviewerFor, now, apiFetch:batchFetch })
  const introduction = manualNewsletter({ db, config, send: manualSend, reviewerFor, history, isSuppressed, now, validEmail })
  // Store the first exact request bytes and key. Ambiguous deliveries can be
  // retried inside the provider's deduplication window, never beyond it.
  async function deliver(kind, email, nonce) {
    if (!config[kind] && !(kind === 'welcome' && config.newSignupWelcome)) return
    if (!config.apiKey || !config.secret || !config.base?.startsWith('https://')) {
      throw problem(503, 'Email delivery is temporarily unavailable.')
    }
    const ref = refFor(email)
    const job = await db.runTransaction(async tx => {
      const row = (await tx.get(ref)).data()
      const isWelcome = kind === 'welcome'
      const directWelcome = isWelcome && row?.status === 'documented'
      const eligible = directWelcome
        ? config.newSignupWelcome && row.welcomeEligible === true && row.welcomeNonce === nonce &&
          newsletterConsentBasis(row) === 'documented-form'
        : config[kind] && row?.status === (isWelcome ? 'verified' : 'pending') && row.nonce === nonce
      if (!eligible || row[kind]?.state === 'sent' || row[kind]?.state === 'daily-limit') return
      const prior = await history(db, tx, email)
      if (prior === 'suppressed' || (prior === 'review' && !isWelcome)) {
        tx.update(ref, { status: prior, updatedAt: stamp() })
        return
      }
      const existing = row[kind]?.nonce === nonce ? row[kind] : null
      const arrival = now()
      if (existing && (directWelcome || existing.state !== 'sending' || arrival - existing.started >= 23 * 3600000)) return
      const day = newsletterQuotaDay(arrival)
      const claim = existing || { state: 'sending', nonce, started: arrival, payload: message(kind, row, config),
        key: 'newsletter-' + kind + '-' + createHash('sha256').update(email + '/' + nonce).digest('hex') }
      if (isWelcome && claim.quotaDay !== day) {
        const { ref:quota, reserved } = await readEmailQuota(db,tx,day)
        if (reserved >= Math.min(WELCOME_ADMISSION_LIMIT, OC_DAILY_EMAIL_LIMIT)) {
          saveEmailQuota(tx, quota, reserved)
          if (!existing) tx.update(ref, { welcome: { state: 'daily-limit', nonce } })
          return
        }
        saveEmailQuota(tx, quota, reserved + 1)
        tx.update(ref, { [kind]: { ...claim, quotaDay: day } })
        return { ...claim, quotaDay: day }
      }
      if (!existing) tx.update(ref, { [kind]: claim })
      return claim
    })
    if (!job) return
    const result = await send(job.payload, job.key, { apiKey: config.apiKey, timeoutMs: 6000 })
    if (result.status !== 'sent') throw problem(503, 'Please try again.')
    await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data()?.[kind]
      if (current?.key === job.key && current.state !== 'sent') tx.update(ref, {
        [kind]: { state: 'sent', nonce, providerId: result.provider_id, at: stamp() },
      })
    })
  }

  async function signup(req, origin) {
    if (!req.headers.get('content-type')?.includes('application/json')) throw bad()
    const data = await req.json().catch(() => { throw bad() })
    if (!data || data.hp || !validEmail(emailOf(data.email)) || (config.acceptsEmail && !config.acceptsEmail(emailOf(data.email)))) throw bad()
    const first = evidence(data, origin), email = emailOf(data.email), ref = refFor(email)
    const delivery = await db.runTransaction(async tx => {
      const row = (await tx.get(ref)).data()
      const previous = await history(db, tx, email)
      const status = previous === 'suppressed' ? previous : row?.status || previous || 'pending'
      const patch = { updatedAt: stamp(), sources: FieldValue.arrayUnion(first.source), lastRequest: first, lastRequestAt: stamp() }
      if (!row?.evidence) Object.assign(patch, { email, evidence: first, requestedAt: stamp() })
      if (!row && !previous && config.formOptIn) {
        const welcomeNonce = config.newSignupWelcome ? randomUUID() : null
        tx.create(ref, { ...patch, status: 'documented', formConsentAt: stamp(),
          ...(welcomeNonce ? { welcomeEligible: true, welcomeNonce, welcome: { state: 'queued' } } : {}) })
        if (welcomeNonce) return { kind: 'welcome', nonce: welcomeNonce }
        return
      }
      if (status === 'pending' && previous !== 'review') {
        if (!row?.nonce || row.expires.toMillis() <= now()) {
          const fresh = randomUUID()
          Object.assign(patch, { status, nonce: fresh, expires: Timestamp.fromMillis(now() + DAY), evidence: first, requestedAt: stamp(), confirmation: FieldValue.delete() })
          tx.set(ref, patch, { merge: true })
          return { kind: 'confirmation', nonce: fresh }
        }
        tx.update(ref, patch)
        return { kind: 'confirmation', nonce: row.nonce }
      }
      tx.set(ref, { ...patch, status: status === 'pending' ? 'review' : status }, { merge: true })
      if (status === 'documented' && row?.welcome?.state === 'queued' &&
          now() - row.requestedAt?.toMillis() < DAY) {
        return { kind: 'welcome', nonce: row.welcomeNonce }
      }
    })
    if (delivery?.kind === 'confirmation') await deliver('confirmation', email, delivery.nonce)
    if (delivery?.kind === 'welcome') {
      // The signup is recorded even if the optional welcome fails or is deferred.
      try { await deliver('welcome', email, delivery.nonce) }
      catch { console.warn('Automatic newsletter welcome could not be completed.') }
    }
  }

  async function action(req, url, kind) {
    const email = emailOf(url.searchParams.get('email')), signature = url.searchParams.get('t') || ''
    if (!validEmail(email) || !/^[0-9a-f]{64}$/.test(signature) || !config.secret) throw bad()
    const ref = refFor(email)
    const { lang, nonce, welcome } = await db.runTransaction(async tx => {
      const row = (await tx.get(ref)).data()
      if (kind === 'confirm' && (!row?.nonce || row.expires.toMillis() <= now())) throw bad()
      const expected = newsletterToken(config.secret, kind, email, kind === 'confirm' ? row.nonce : '')
      if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw bad()
      const result = { lang: language(row?.evidence?.locale), nonce: row?.nonce }
      if (req.method === 'GET') return result // Link scanners cannot confirm a mailbox.
      if (kind === 'unsubscribe') {
        tx.set(ref, { email, status: 'unsubscribed', unsubscribedAt: stamp(), updatedAt: stamp() }, { merge: true })
      } else if (['pending','verified'].includes(row.status)) {
        const previous = await history(db, tx, email)
        if (previous === 'suppressed' || (previous === 'review' && row.status === 'pending')) {
          tx.update(ref, { status: previous, updatedAt: stamp() })
        } else if (row.status === 'pending') {
          tx.update(ref, { status: 'verified', verifiedAt: stamp(), updatedAt: stamp(),
            welcome: config.welcome ? FieldValue.delete() : { state: 'disabled' }, welcomeEligible: config.welcome })
          result.welcome = config.welcome
        } else result.welcome = row.welcomeEligible === true
      }
      return result
    })
    if (welcome) await deliver('welcome', email, nonce)
    const t = copy[lang], label = kind === 'confirm' ? t.confirm : t.unsubscribe
    return req.method === 'GET'
      ? html(lang, label, `<form method="post"><button>${label}</button></form>`)
      : html(lang, kind === 'confirm' ? t.confirmed : t.stopped, '')
  }

  return async req => {
    const url = new URL(req.url), origin = req.headers.get('origin')
    const headers = { Vary: 'Origin' }
    try {
      if (url.pathname === '/api/subscribe') {
        if (!config.origins.includes(origin)) return json({ error: 'Origin not allowed.' }, 403, headers)
        Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' })
        if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
        if (req.method !== 'POST') throw problem(405, 'POST required.')
        await signup(req, origin)
        return json({ ok: true }, 200, headers)
      }
      if (url.pathname === '/api/campaign-tracking' && req.method === 'GET') {
        const admin = Boolean(await reviewerFor(req))
        if (!admin && !await authorized(req)) throw problem(403, 'Marketing access required.')
        return json(await campaignTracking(db, url.searchParams.get('id'), admin))
      }
      if (url.pathname === '/api/newsletter-batches' && ['GET', 'POST'].includes(req.method)) {
        return json(await batches(req, url))
      }
      if (url.pathname === '/api/newsletter-schedule' && ['GET', 'POST'].includes(req.method)) {
        return json(await scheduling(req, url))
      }
      if (url.pathname === '/api/newsletter-introduction-once' && ['GET', 'POST'].includes(req.method)) {
        return json(await firstBatch(req, url))
      }
      if (url.pathname === '/api/newsletter-introduction' && ['GET', 'POST'].includes(req.method)) {
        return json(await introduction(req, url))
      }
      if (url.pathname === '/api/newsletter-review' && req.method === 'POST') {
        const reviewer = await reviewerFor(req)
        if (!reviewer) throw problem(403, 'Administrator access required.')
        if (!req.headers.get('content-type')?.includes('application/json')) throw bad()
        const data = await req.json().catch(() => { throw bad() })
        const email = emailOf(data?.email)
        if (!validEmail(email)) throw bad()
        const result = await reviewLegacyConsent({ db, ref: refFor(email), email, data, reviewer, history, isSuppressed })
        return json(result, result.error ? 409 : 200)
      }
      if (url.pathname === '/api/newsletter-review' && req.method === 'GET') {
        if (url.searchParams.get('check') === 'delivery') {
          if (!await reviewerFor(req)) throw problem(403, 'Administrator access required.')
          return json({
            formOptIn: !!config.formOptIn,
            newSignupWelcome: !!(config.formOptIn && config.newSignupWelcome),
            confirmation: !!config.confirmation, confirmedWelcome: !!config.welcome,
            manualNewsletter: !!manualSend, dailyLimit: OC_DAILY_EMAIL_LIMIT,
            signedOptOutReady: !!(config.secret && config.base?.startsWith('https://')),
          })
        }
        if (!await authorized(req)) throw problem(403, 'Marketing access required.')
        const after = url.searchParams.get('after')
        if (url.searchParams.get('view') === 'automatic-welcomes') {
          let sent = db.collection(collection).orderBy('welcome.at','desc').orderBy(FieldPath.documentId(),'desc').limit(51)
          if (after) {
            if (!validEmail(after)) throw bad()
            const cursor = await refFor(after).get()
            if (!cursor.get('welcome.at')) throw bad()
            sent = sent.startAfter(cursor)
          }
          const docs = (await sent.get()).docs
          const rows = docs.slice(0,50).flatMap(doc => {
            const r = doc.data()
            if (r.welcome?.state !== 'sent') return []
            return [{ email: doc.id, subject: copy[language(r.evidence?.locale)].welcome,
              sentAt: r.welcome.at.toDate(), mock: r.welcome.providerId?.startsWith('mock-') === true }]
          })
          return json({ rows, next: docs.length > 50 ? docs[49].id : null })
        }
        let query = db.collection(collection).orderBy(FieldPath.documentId()).limit(51)
        if (after) query = query.startAfter(after)
        const docs = (await query.get()).docs
        const rows = docs.slice(0,50).map(s => {
          const r = s.data()
          return { email: s.id, status: r.status, consentBasis: newsletterConsentBasis(r), legacyConsent: r.legacyConsent, evidence: r.evidence, sources: r.sources || [], requestedAt: r.requestedAt?.toDate(), verifiedAt: r.verifiedAt?.toDate(), welcome: r.welcome?.state || '' }
        })
        return json({ rows, next: docs.length > 50 ? rows.at(-1).email : null })
      }
      if (['/api/newsletter-confirm','/api/newsletter-unsubscribe'].includes(url.pathname) && ['GET','POST'].includes(req.method)) {
        return await action(req, url, url.pathname.split('-').at(-1))
      }
      throw problem(405, 'Method not allowed.')
    } catch (err) {
      return json({ error: err.status ? err.message : 'Newsletter service unavailable.' }, err.status || 503, headers)
    }
  }
}
