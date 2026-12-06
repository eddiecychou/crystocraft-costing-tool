export const NEWSLETTER_SELECTION_LIMIT = 20
export const NEWSLETTER_DAILY_LIMIT = 30
export const newsletterQuotaDay = time => new Date(time).toISOString().slice(0, 10)
