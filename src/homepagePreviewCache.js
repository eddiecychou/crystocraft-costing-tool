import { LEAD_COUNT, PREVIEW_HEADER, PREVIEW_KEY, validPreview } from './domain/homepagePreview.js'

const SLOT = 'oc:homepage-previews:v1'
let generation = 0

export function clearHomepagePreviews() {
  generation++
  try { window.sessionStorage.removeItem(SLOT) } catch { /* Storage is optional. */ }
}

async function fingerprint(value) {
  const bytes = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}

// Keep only the front row of public WebPs for this tab. A local entry cannot
// render anything until the server returns its exact key on a fresh card.
export async function prepareHomepagePreviews(scope) {
  const current = ++generation
  try {
    const store = window.sessionStorage
    const owner = await fingerprint(scope)
    if (current !== generation) return
    const raw = store.getItem(SLOT)
    const entries = raw && JSON.parse(raw)
    const available = new Map()
    if (entries?.owner === owner && Array.isArray(entries.photos)) {
      await Promise.all(entries.photos.slice(0, LEAD_COUNT).map(async ({ source, data }) => {
        if (!PREVIEW_KEY.test(source) || !validPreview(data)) return
        // Rehash the actual bytes on reload. Corrupt entries become misses.
        available.set(await fingerprint(source + data), { source, data })
      }))
    } else if (raw) store.removeItem(SLOT)

    return {
      headers: { [PREVIEW_HEADER]: ['v1', ...available.keys()].join(',') },
      apply(items) {
        if (current !== generation) return
        const photos = []
        for (const item of items.slice(0, LEAD_COUNT)) {
          if (!item.resizable_image) continue
          const cached = available.get(item.preview_key)
          if (cached) {
            item.card_preview = cached.data
            photos.push(cached)
          } else if (PREVIEW_KEY.test(item.preview_source) && validPreview(item.card_preview)) {
            photos.push({ source: item.preview_source, data: item.card_preview })
          }
        }
        try {
          if (photos.length) store.setItem(SLOT, JSON.stringify({ owner, photos }))
          else store.removeItem(SLOT)
        } catch { clearHomepagePreviews() }
      },
      deny() {
        if (current === generation) clearHomepagePreviews()
      },
    }
  } catch {
    // Private browsing, malformed storage or unavailable Web Crypto. Request
    // the ordinary inline response without changing login or retry behaviour.
    if (current === generation) clearHomepagePreviews()
  }
}
