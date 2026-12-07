export const NEWSLETTER_SELECTION_LIMIT = 20
// Shared by the Node scheduler and the Edge send functions. Counts are by UTC day.
const configuredLimit = Number(globalThis.Deno?.env?.get('OC_DAILY_EMAIL_LIMIT') ??
  globalThis.process?.env?.OC_DAILY_EMAIL_LIMIT)
export const OC_DAILY_EMAIL_LIMIT = Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 50
export const newsletterQuotaDay = time => new Date(time).toISOString().slice(0, 10)
