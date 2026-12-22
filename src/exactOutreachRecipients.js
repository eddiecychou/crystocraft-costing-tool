import { outreachHold } from './dailyDraftReview.js'
export const EXACT_DRAFT_RECIPIENT_LIMIT = 50
export const outreachEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
export const validOutreachEmail = email => email.length <= 254 && /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)

export function exactOutreachRecipients(customer) {
  const company = customer.company_name || customer.name || ''
  const legacyEmail = Array.isArray(customer.contact_emails) && customer.contact_emails.length
    ? customer.contact_emails.find(outreachEmail) : customer.contact_email
  const contacts = Array.isArray(customer.contacts) && customer.contacts.length ? customer.contacts : [{
    name: customer.contact_name || '',
    email: legacyEmail || '',
    whatsapp: customer.contact_whatsapps?.[0] || customer.whatsapp || '',
  }]
  const recipients = contacts.map(contact => ({
    customerId: customer.id,
    company,
    name: contact?.name || '',
    email: outreachEmail(contact?.email),
    whatsapp: contact?.whatsapp || '',
    whatsapp_personal: contact?.whatsapp_personal || '',
    whatsapp_business: contact?.whatsapp_business || '',
  }))
  const counts = new Map()
  for (const row of recipients) counts.set(row.email, (counts.get(row.email) || 0) + 1)
  return recipients.map(row => ({
    ...row,
    problem: outreachHold(customer) || (!row.email ? 'No email on file.' :
      !validOutreachEmail(row.email) ? 'Invalid email on file.' :
      counts.get(row.email) > 1 ? 'More than one contact at this company uses this address. Update the customer record first.' : ''),
  }))
}

// Trade contacts use the canonical email as their Firestore key. Never
// substitute an email supplied by the picker for the saved address.
export function exactTradeRecipient(contact) {
  const email = outreachEmail(contact.email)
  if (!validOutreachEmail(email) || contact.id !== email || contact.source_import === 'wordpress_signup' ||
      contact.status !== 'subscribed' || contact.emailable !== true ||
      !Array.isArray(contact.audiences) || !contact.audiences.includes('trade') ||
      contact.possible_customer_match || contact.linked_customer_id || outreachHold(contact) ||
      contact.suppressed || contact.bounced || contact.unsubscribed || contact.unsubscribed_at ||
      contact.unsubscribedAt || contact.email_bounced || contact.email_complained) return null
  return {
    source: 'contact', customerId: contact.id, email, company: contact.company || '',
    name: [contact.first_name, contact.last_name].filter(Boolean).join(' '),
  }
}
