// Test-to-self only. Reviewed sends use /api/daily-drafts-review so Send
// and Schedule share a single transactional approval and provider key.
// Env (Netlify site vars, server-side only):
//   RESEND_API_KEY        — required (shared with send-email.js / send-campaign.js)
//   MAIL_PERSONAL_FROM    — required, e.g. "Eddie Chou <eddie@crystocraft.com>".
//     Must be on a Resend-VERIFIED domain (crystocraft.com already is, via
//     send-campaign.js/send-email.js) — it does NOT need a real mailbox behind
//     it, Resend only needs to be allowed to send as that domain. Distinct
//     from send-campaign.js's news@crystocraft.com so these read as a
//     personal note, not a marketing blast.
//   MAIL_REPLY_TO          — where a customer's reply actually lands (the
//     owner's real inbox, e.g. eddie@uart.com.hk — crystocraft.com has no
//     mailbox to receive at). Shared with send-campaign.js; falls back to
//     MAIL_ADMIN, same as there.
//   VITE_FIREBASE_PROJECT_ID / FIREBASE_PROJECT_ID — for admin-token verification
import { jwtVerify, createRemoteJWKSet } from 'https://esm.sh/jose@5.9.6'
import { personalMessage, personalSender } from './lib/personalMessage.js'
import { getAccessToken } from './lib/firestoreService.js'
import { reserveOcEmail, releaseOcEmail, rejectedWithoutSend } from './lib/ocEmailQuota.js'
import { dailyEmailLimitMessage } from '../../newsletter/sharedQuota.js'

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
)
const json = (b, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } })

async function isFrontOffice(uid, idToken, projectId, moduleKey) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`
  const r = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } })
  if (!r.ok) return false
  const doc = await r.json()
  // V8.14: admin, OR a `staff` account whose modules[] contains this key.
  const role = doc?.fields?.role?.stringValue
  if (role === 'admin') return true
  if (role !== 'staff') return false
  const mods = (doc?.fields?.modules?.arrayValue?.values || []).map(v => v?.stringValue)
  return mods.includes(moduleKey)
}

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const API_KEY = Deno.env.get('RESEND_API_KEY')
  const { FROM, REPLY_TO } = personalSender(key => Deno.env.get(key))
  const PROJECT_ID = Deno.env.get('VITE_FIREBASE_PROJECT_ID') || Deno.env.get('FIREBASE_PROJECT_ID')
  if (!API_KEY || !FROM || !PROJECT_ID) return json({ error: 'Server not configured' }, 500)

  const token = (req.headers.get('authorization') || '').match(/^Bearer (.+)$/i)?.[1]
  if (!token) return json({ error: 'Not signed in' }, 401)
  let uid, reviewerEmail
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`, audience: PROJECT_ID,
    })
    uid = payload.sub
    reviewerEmail = payload.email
  } catch { return json({ error: 'Invalid or expired session' }, 401) }
  if (!(await isFrontOffice(uid, token, PROJECT_ID, 'customers'))) return json({ error: 'Access denied' }, 403)

  let body
  try { body = await req.json() } catch { return json({ error: 'Bad JSON' }, 400) }
  if (body?.draftId || body?.recipientId) return json({ error: 'Reload Daily Drafts before sending.' }, 409)
  if (!reviewerEmail || reviewerEmail !== body?.customerEmail) return json({ error: 'Test sends must be addressed to yourself.' }, 403)
  const customerEmail = reviewerEmail
  const subject = String(body?.subject || '').trim()
  const text = String(body?.body || '').trim()
  const imageUrls = Array.isArray(body?.imageUrls) ? body.imageUrls.filter(Boolean).slice(0, 2) : []
  const links = Array.isArray(body?.links)
    ? body.links.filter(l => l?.url).map(l => ({ title: String(l.title || ''), url: String(l.url) }))
    : []
  if (!customerEmail || !subject || !text) return json({ error: 'customerEmail, subject and body are required' }, 400)

  const payload = personalMessage({ FROM, REPLY_TO }, { customerEmail, subject, text, imageUrls, links })
  let serviceToken, quota
  try {
    serviceToken = await getAccessToken(Deno.env.get('FIREBASE_CLIENT_EMAIL'), Deno.env.get('FIREBASE_PRIVATE_KEY'))
    quota = await reserveOcEmail(PROJECT_ID, serviceToken, 1)
  } catch { return json({ error: 'Could not check the OC email allowance. Try again shortly.' }, 503) }

  if (!quota.slots) return json({error:dailyEmailLimitMessage},429)

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method:'POST', body:JSON.stringify(payload),
      headers:{Authorization:'Bearer ' + API_KEY,'Content-Type':'application/json'},
    })
    if (!r.ok) {
      if (rejectedWithoutSend(r.status)) await releaseOcEmail(PROJECT_ID,serviceToken,quota.day,1).catch(() => {})
      return json({ error: (await r.text()).slice(0, 300) }, 502)
    }
    return json({ ok: true })
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}

export const config = { path: '/api/send-personal-email' }
