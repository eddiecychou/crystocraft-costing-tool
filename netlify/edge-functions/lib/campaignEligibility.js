import { legacyCampaignEligible } from '../../../newsletter/eligibility.js'

function value(raw) {
  if (raw?.mapValue) return object(raw.mapValue.fields || {})
  if (raw?.arrayValue) return (raw.arrayValue.values || []).map(value)
  return raw?.stringValue ?? raw?.booleanValue ?? raw?.timestampValue
}
const object = fields => Object.fromEntries(Object.entries(fields).map(([k,v]) => [k,value(v)]))

async function read(project, token, collection, key) {
  const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${collection}/${encodeURIComponent(key)}`
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } })
  if (r.status === 404) return null
  if (!r.ok) throw Error('Cannot verify recipient eligibility')
  return object((await r.json()).fields || {})
}

export async function sendableCampaign(project, token, id) {
  if (typeof id !== 'string' || !id || id.includes('/') || id.length > 200) return null
  const campaign = await read(project, token, 'marketing_campaigns', id)
  return campaign?.status === 'active' && campaign.segment && campaign.segment.source !== 'newsletter' &&
    campaign.subject && campaign.bodyHtml ? campaign : null
}

// Recheck the actual destination at dispatch, including historical opt-outs.
export async function campaignEligible({ project, token, id, email, isCustomer }) {
  const address = email.trim().toLowerCase()
  if (!id || id.includes('/') || address.includes('/') || !address.includes('@')) return false
  const [recipient, historical, newsletter, contact] = await Promise.all([
    read(project, token, isCustomer ? 'customers' : 'marketing_contacts', id),
    read(project, token, 'contacts', address), read(project, token, 'website_newsletter', address),
    isCustomer ? read(project, token, 'marketing_contacts', address) : null,
  ])
  const suppressed = r => r && (['unsubscribed','suppressed','cleaned','bounced','complained'].includes(r.status) ||
    r.unsubscribed || r.unsubscribed_at || r.email_bounced || r.email_complained)
  if (!recipient || [recipient, historical, newsletter, contact].some(suppressed)) return false
  if (!isCustomer) return recipient.email?.trim().toLowerCase() === address && legacyCampaignEligible(recipient)
  const primary = recipient.contacts?.find(c => c.is_primary) || recipient.contacts?.[0]
  const current = primary?.email || recipient.contact_emails?.[0] || recipient.contact_email || ''
  return recipient.customer_type === 'retail' && current.trim().toLowerCase() === address
}
