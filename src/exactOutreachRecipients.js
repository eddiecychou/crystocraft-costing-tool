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
