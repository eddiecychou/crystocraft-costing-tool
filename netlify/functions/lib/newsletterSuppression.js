export function isSuppressed(row) {
  return !!row && (['cleaned','unsubscribed','bounced','complained','suppressed'].includes(row.status) ||
    !!(row.unsubscribed || row.unsubscribed_at || row.unsubscribedAt || row.email_bounced || row.email_complained) ||
    (Array.isArray(row.tags) && row.tags.some(tag =>
      ['unsubscribed','unsubscribe','unsubcribed'].includes(String(tag).trim().toLowerCase()))))
}

const normalize = email => typeof email === 'string' ? email.trim().toLowerCase() : ''

export async function newsletterSuppression(db, tx, emails) {
  const pairs = emails.flatMap(email => [db.doc('marketing_contacts/' + email), db.doc('contacts/' + email)])
  const entries = await tx.getAll(...pairs)
  const legacy = new Map(), blocked = new Set()
  for (let index = 0; index < emails.length; index++) {
    const email = emails[index]
    const current = entries[2 * index]
    if (current.exists) legacy.set(email, current.data())
    if (isSuppressed(current.data()) || isSuppressed(entries[2 * index + 1].data())) blocked.add(email)
  }
  for (const email of await newsletterCustomerOptOuts(db, query => tx.get(query), emails)) blocked.add(email)
  return { legacy, blocked }
}

export async function newsletterCustomerOptOuts(db, read, emails) {
  // Older signed links and CRM bounces can predate the newsletter store.
  const requested = new Set(emails), blocked = new Set()
  const flagged = await Promise.all(['unsubscribed','email_bounced','email_complained'].map(field =>
    read(db.collection('customers').where(field, '==', true).select('contact_email','contact_emails','contacts'))))
  for (const matches of flagged) {
    for (const entry of matches.docs) {
      const row = entry.data()
      const addresses = [row.contact_email, ...(Array.isArray(row.contact_emails) ? row.contact_emails : []),
        ...(Array.isArray(row.contacts) ? row.contacts.map(contact => contact?.email) : [])]
      for (const value of addresses) {
        const email = normalize(value)
        if (requested.has(email)) blocked.add(email)
      }
    }
  }
  return blocked
}

export async function newsletterHistory(db, tx, email) {
  const { legacy, blocked } = await newsletterSuppression(db, tx, [email])
  return blocked.has(email) ? 'suppressed' : legacy.has(email) ? 'review' : ''
}
