// Marketing campaign sender — batched, admin-triggered (no cron: the owner
// clicks "Send next batch" in the app; see src/pages/Campaigns.jsx). Same
// admin-token posture as /api/bank.
//
// Sends from news@crystocraft.com. Domain-level, not per-address: Resend only
// needs crystocraft.com verified once (already done for the portal's
// noreply@crystocraft.com), so this needed no new DNS or Resend domain slot —
// deliberately NOT a fresh subdomain, since the free Resend plan caps at one
// verified domain and a second would need Pro.
//
// POST { campaignId, contacts: [{ id, email, first_name?, last_name? }] }
//   -> { ok, results: [{ id, ok, error? }] }
// bodyHtml is a full HTML document exported by the Unlayer drag-and-drop
// editor (src/pages/Campaigns.jsx) — already mobile-responsive/Outlook-safe.
// This function does NOT re-wrap it in its own shell (unlike send-email.js's
// transactional templates); it only injects a per-recipient unsubscribe
// footer before </body>, so compliance doesn't depend on the sender
// remembering to build one in the editor. It DOES resolve {{merge_tags}}
// (see mergeTags() below) against each contact before sending — the one
// per-recipient personalization step, since everything else about bodyHtml
// is identical across the batch.
//
// Env (Netlify site vars, server-side only):
//   RESEND_API_KEY        — required (shared with send-email.js)
//   MAIL_REPLY_TO         — where a prospect's reply lands (falls back to MAIL_ADMIN)
//   VITE_FIREBASE_PROJECT_ID / FIREBASE_PROJECT_ID — for admin-token verification
//   APP_URL                — this app's own origin, for the unsubscribe link
//     (default https://portal.crystocraft.com — matches PORTAL_URL elsewhere)
import { jwtVerify, createRemoteJWKSet } from 'https://esm.sh/jose@5.9.6'
import { campaignEligible, sendableCampaign } from './lib/campaignEligibility.js'
import { campaignOutcomes } from '../../newsletter/campaignOutcomes.js'
import { getAccessToken } from './lib/firestoreService.js'
import { reserveOcEmail, releaseOcEmail, rejectedWithoutSend } from './lib/ocEmailQuota.js'
import { enqueueOcMail, hasQueuedMail, queuedMailId } from './lib/ocMailQueue.js'
import { buildResendTags } from './lib/resendTags.js'

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
)
const json = (b, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } })

const MAX_BATCH = 100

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

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
))

// Mailchimp-style merge tags, resolved server-side per recipient since this
// is the one place that already has both the raw bodyHtml and each
// contact's fields in scope. Syntax: {{first_name}}, or {{first_name:there}}
// for a fallback when that contact has no value — same idea as Mailchimp's
// *|FNAME|Fallback|*, just JS-template-literal-shaped to match how the rest
// of this app writes placeholders. Values are HTML-escaped (a contact's own
// name landing raw in an email body is a real injection surface).
function mergeTags(html, contact) {
  return html.replace(/\{\{\s*(\w+)\s*(?::([^}]*))?\}\}/g, (_, key, fallback = '') => {
    const val = String(contact[key] ?? '').trim()
    return esc(val || fallback)
  })
}

// Table-based (Outlook-safe) footer, inserted just before </body> of the
// Unlayer-exported document. If for any reason there's no </body> tag
// (shouldn't happen — Unlayer always exports a full document), append it —
// an email with the footer in the wrong place is still better than one
// missing an unsubscribe link.
function withUnsubscribeFooter(html, unsubUrl) {
  const footer = `
<table role="presentation" width="100%" style="max-width:600px;margin:0 auto;">
  <tr><td style="padding:16px 24px;text-align:center;color:#888;font-size:11px;font-family:Helvetica,Arial,sans-serif;">
    Crystocraft — craftsmanship that catches the light, since 1958.<br>
    <a href="${esc(unsubUrl)}" style="color:#888;">Unsubscribe</a>
  </td></tr>
</table>`
  return html.includes('</body>') ? html.replace('</body>', `${footer}</body>`) : html + footer
}

// HMAC-SHA256(id, RESEND_API_KEY) — a lightweight unsubscribe token so the
// link can't be used to unsubscribe an arbitrary guessed email address.
// Deliberately reuses the API key as the secret rather than provisioning a
// new env var: it's already required for this whole feature to work at all.
async function unsubToken(id, secret) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(id))
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const API_KEY = Deno.env.get('RESEND_API_KEY')
  const PROJECT_ID = Deno.env.get('VITE_FIREBASE_PROJECT_ID') || Deno.env.get('FIREBASE_PROJECT_ID')
  if (!API_KEY || !PROJECT_ID) return json({ error: 'Server not configured' }, 500)

  const token = (req.headers.get('authorization') || '').match(/^Bearer (.+)$/i)?.[1]
  if (!token) return json({ error: 'Not signed in' }, 401)
  let uid
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`, audience: PROJECT_ID,
    })
    uid = payload.sub
  } catch { return json({ error: 'Invalid or expired session' }, 401) }
  if (!(await isFrontOffice(uid, token, PROJECT_ID, 'marketing'))) return json({ error: 'Access denied' }, 403)

  let body
  try { body = await req.json() } catch { return json({ error: 'Bad JSON' }, 400) }
  const campaignId = body?.campaignId
  const contacts = Array.isArray(body?.contacts) ? body.contacts.slice(0, MAX_BATCH) : []
  if (!campaignId) return json({ error: 'Reload Campaigns and select a saved campaign.' }, 400)
  if (!contacts.length) return json({ error: 'No contacts in this batch' }, 400)

  const FROM = 'Crystocraft <news@crystocraft.com>'
  const REPLY_TO = Deno.env.get('MAIL_REPLY_TO') || Deno.env.get('MAIL_ADMIN') || ''
  const APP_URL = Deno.env.get('APP_URL') || 'https://portal.crystocraft.com'

  let serviceToken, campaign
  try {
    serviceToken = await getAccessToken(Deno.env.get('FIREBASE_CLIENT_EMAIL'), Deno.env.get('FIREBASE_PRIVATE_KEY'))
    campaign = await sendableCampaign(PROJECT_ID, serviceToken, campaignId)
  } catch { return json({ error: 'Cannot verify recipient eligibility' }, 503) }
  if (!campaign) return json({ error: 'This campaign is unavailable for sending.' }, 409)
  const { subject, bodyHtml } = campaign
  const sent = campaignOutcomes(campaign.sent)
  const failed = campaignOutcomes(campaign.failed)

  const checked = await Promise.all(contacts.map(async (c) => {
    const id = String(c.id || '').trim()
    const email = String(c.email || '').trim()
    const customerId = String(c.customerId || '').trim()
    // Retail Customer Campaigns (2026-08-22): a recipient sourced from
    // `customers` (customer_type: 'retail') rather than `marketing_contacts`
    // — Campaigns.jsx sets this per-batch, never mixed within one batch.
    // Changes which collection /api/unsubscribe patches (customers has no
    // status/emailable — see customer.js's `unsubscribed` field) and which
    // Resend tag carries the id (a customer send's `id` IS the customer's
    // own doc id, not a marketing_contacts id — tagging it as `mc_id` would
    // have resend-webhook.js patching a marketing_contacts doc that doesn't
    // exist for this person).
    const isCustomer = c.recipientKind === 'customer'
    if (isCustomer !== (campaign.segment.source === 'customers')) return { id, ok: false, error: 'Incorrect recipient source' }
    if (!id || !email) return { id, ok: false, error: 'Missing id/email' }
    if (sent.has(id) || failed.has(id)) return { id, ok: false, error: 'This campaign already has an outcome for the recipient' }
    try {
      if (!await campaignEligible({ project: PROJECT_ID, token: serviceToken, id, email, isCustomer })) {
        return { id, ok: false, error: 'Recipient is ineligible or requires consent review' }
      }
      const sendKey = await queuedMailId('campaign',campaignId,id)
      if (await hasQueuedMail(PROJECT_ID,serviceToken,sendKey)) return {id,queued:true}
      return { contact:c, id, email, customerId, isCustomer, sendKey }
    } catch { return { id, ok:false, error:'Cannot verify recipient eligibility' } }
  }))
  const safe = checked.filter(result => result.contact)
  const failures = checked.filter(result => !result.contact && !result.queued)
  const alreadyQueued = checked.filter(result => result.queued).length
  if (!safe.length) return json({ ok:true, results:failures, deferred:alreadyQueued, unscheduled:0 })
  let quota
  try { quota = await reserveOcEmail(PROJECT_ID, serviceToken, safe.length) }
  catch { return json({ error:'Could not check the OC email allowance. Try again shortly.' }, 503) }
  const results = await Promise.all(safe.map(async ({contact:c,id,email,customerId,isCustomer,sendKey},index) => {
    try {
      const t = await unsubToken(id, API_KEY)
      const unsubUrl = `${APP_URL}/api/unsubscribe?id=${encodeURIComponent(id)}&t=${t}${isCustomer ? '&col=customers' : ''}`
      const payload = {
          from: FROM, to: email, subject,
          html: withUnsubscribeFooter(mergeTags(bodyHtml, c), unsubUrl),
          ...(REPLY_TO ? { reply_to: REPLY_TO } : {}),
          headers: { 'List-Unsubscribe': '<' + unsubUrl + '>' },
          // Correlation id(s) for resend-webhook.js — without mc_id a campaign
          // bounce/complaint had no reliable way back to the marketing_contact
          // that caused it (bug-fix pack C-04). Same idea as send-personal-
          // email.js's draft_id tag. `id` is a marketing_contacts doc id,
          // which is the contact's own email address (idFromEmail in
          // domain/marketingContact.js) — Resend rejects a tag containing
          // '@'/'.', so it goes through lib/resendTags.js first (found live
          // 2026-08-18: every campaign send was failing with Resend's 422
          // "Tags should only contain ASCII letters, numbers, underscores,
          // or dashes"). The unmodified email/id is unaffected — this only
          // touches what Resend sees in the tag.
          //
          // customer_id (SU-08 audit, 2026-08-18): when this contact is
          // already linked to a real customers/ record, tag that too — a
          // campaign bounce against an already-linked customer used to have
          // NO way to reach resend-webhook.js's customer-side handling
          // (email_bounced flag + Interaction Log entry), only the
          // marketing_contacts one, even though that handling has existed
          // since the Daily Drafts personal-send path.
          tags: buildResendTags(isCustomer
            ? [{ name: 'customer_id', value: id, prefix: 'customer' }]
            : [
                { name: 'mc_id', value: id, prefix: 'mc' },
                ...(customerId ? [{ name: 'customer_id', value: customerId, prefix: 'customer' }] : []),
              ]),
      }
      if (index >= quota.slots) {
        try {
          await enqueueOcMail({project:PROJECT_ID,token:serviceToken,kind:'campaign',referenceId:campaignId,
            recipientId:id,recipientKind:isCustomer?'customer':'contact',uid,payload})
          return {id,queued:true}
        } catch { return {id,unscheduled:true} }
      }
      const r = await fetch('https://api.resend.com/emails',{
        method:'POST',body:JSON.stringify(payload),
        headers:{Authorization:'Bearer ' + API_KEY,'Content-Type':'application/json','Idempotency-Key':sendKey},
      })
      if (!r.ok) return { id, ok: false, release:rejectedWithoutSend(r.status), error: (await r.text()).slice(0, 200) }
      return { id, ok: true }
    } catch (e) {
      return { id, ok: false, error: String(e?.message || e) }
    }
  }))

  const releases = results.filter(row=>row.release).length
  await releaseOcEmail(PROJECT_ID,serviceToken,quota.day,releases).catch(() => {})
  // A capacity-deferred address has no outcome and stays eligible.
  return json({ ok:true,
    results:[...failures,...results.filter(row=>!row.queued&&!row.unscheduled).map(({ release, ...row })=>row)],
    deferred:alreadyQueued+results.filter(row=>row.queued).length, unscheduled:results.filter(row=>row.unscheduled).length,
  })
}
