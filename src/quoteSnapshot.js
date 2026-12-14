import { conversionCanonical } from './quoteConversionModel.js'

// Shared by the browser editor and the server copy transaction. Keep the
// existing draft fingerprint, including source IDs and Firestore timestamps.
export const orderQuoteItems = rows => [...rows].sort((a,b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
    (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0))
// Fix the collation locale across the browser and Node for the same saved IDs.
const sorted = items => [...items].sort((a,b) => a.id.localeCompare(b.id, 'en'))
export const canonical = ({ quote, items }) => conversionCanonical([quote, sorted(items)])
export async function documentVersion(base) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(base)))
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

export function validCopyIdentity(request) {
  return typeof request?.request_id === 'string' && typeof request.source_version === 'string' &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(request.request_id) &&
    /^[a-f0-9]{64}$/.test(request.source_version)
}
