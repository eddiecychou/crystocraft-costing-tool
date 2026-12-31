// Only the first row can carry inline data. Keep settings/front_page small
// and never use a thumbnail as the identity of a gallery photo or video.
export const LEAD_COUNT = 3
export const MAX_PREVIEW_BYTES = 24 * 1024
const prefix = 'data:image/webp;base64,'

export function matchesPhoto(a, b) {
  return a.product_id === b.product_id && a.product_type === b.product_type &&
    a.image_url === b.image_url
}

export function previewFor(item, previews) {
  if (!Array.isArray(previews)) return
  const data = previews.find(p => p && matchesPhoto(p, item))?.data
  return validPreview(data)
}

export function validPreview(data) {
  if (typeof data !== 'string' || !data.startsWith(prefix)) return
  const payload = data.slice(prefix.length)
  if (payload.length < 28 || payload.length % 4 || payload.length > MAX_PREVIEW_BYTES * 4 / 3 ||
      !/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(payload)) return
  const header = atob(payload.slice(0, 24))
  if (header.startsWith('RIFF') && header.slice(8, 15) === 'WEBPVP8') return data
}

export function leadPreviews(items, previews) {
  const result = []
  for (const item of items.slice(0, LEAD_COUNT)) {
    const data = previewFor(item, previews)
    if (data && !previewFor(item, result)) {
      const { product_type, product_id, image_url } = item
      result.push({ product_type, product_id, image_url, data })
    }
  }
  return result
}

// The client advertises only fingerprints, never photo URLs or bearer tokens.
export const PREVIEW_HEADER = 'X-OC-Preview-Keys'
export const PREVIEW_KEY = /^[a-f0-9]{64}$/
