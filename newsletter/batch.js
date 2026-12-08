export const newsletterBatchRecipientLimit = 200
export const newsletterContactCollections = { marketing: 'marketing_contacts', website: 'website_newsletter' }
export const newsletterDraftVersion = row => {
  const time = row.updated_at ?? row.created_at
  return time?.seconds != null ? `${time.seconds}.${time.nanoseconds}` : String(time ?? '')
}
