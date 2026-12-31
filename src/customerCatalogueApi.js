import { authedUser } from './firebase'
import { prepareHomepagePreviews } from './homepagePreviewCache.js'

// Coalesce concurrent mounts only; no persistent cache across users or requests.
const pending = new Map()
export async function loadCustomerCatalogue(id, range = false) {
  return requestCatalogue(id, range, range ? undefined : 'products')
}

async function requestCatalogue(id, range, view) {
  const user = await authedUser()
  if (!user) throw new Error('Please sign in.')
  const key = `${user.uid}:${view || ''}:${range}:${id || ''}`
  if (pending.has(key)) return pending.get(key)
  const request = fetchCatalogue(user, id, range, view)
  pending.set(key, request)
  try { return await request } finally { if (pending.get(key) === request) pending.delete(key) }
}

async function fetchCatalogue(user, id, range, view, signal, previews) {
  const token = await user.getIdToken()
  if (signal?.aborted) throw Error('Request expired.')
  const params = new URLSearchParams()
  if (range) params.set('range', '1')
  if (id) params.set('id', id)
  if (view) params.set('view', view)
  const res = await fetch('/api/customer-catalogue?' + params, {
    headers: { ...previews?.headers, Authorization: `Bearer ${token}` }, cache: 'no-store', signal,
  })
  if (res.status === 401 || res.status === 403) previews?.deny()
  // A gateway timeout can return HTML. Classify the status before parsing.
  if (!res.ok && view === 'featured') throw Object.assign(Error('Featured products could not load.'), {
    retryable: res.status === 408 || res.status >= 500,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Catalogue could not load.')
  return data
}

// Keep the timeout on the shared request. Timing out only a component would
// leave a hung Promise in pending, so every retry would wait on the same call.
export function loadCustomerFeatured(uid, scope) {
  const key = JSON.stringify(['featured', uid, scope])
  if (pending.has(key)) return pending.get(key)
  const controller = new AbortController()
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(Object.assign(Error('Featured request timed out.'), { retryable: true }))
    }, 30000)
  })
  const request = Promise.race([fetchFeatured(uid, scope, controller.signal), timeout]).finally(() => {
    clearTimeout(timer)
    pending.delete(key)
  })
  pending.set(key, request)
  return request
}

async function fetchFeatured(uid, scope, signal) {
  try {
    const user = await authedUser()
    if (!uid || user?.uid !== uid) throw Error('Please sign in.')
    if (signal.aborted) throw Error('Request expired.')
    const previews = typeof window !== 'undefined' && window.crypto?.subtle ? await prepareHomepagePreviews(scope) : undefined
    const data = await fetchCatalogue(user, null, false, 'featured', signal, previews)
    if (!Array.isArray(data?.featured?.items)) throw Error('Invalid featured products.')
    if (!signal.aborted) previews?.apply(data.featured.items)
    return data
  } catch (error) {
    if (error instanceof TypeError || error?.code === 'auth/network-request-failed') {
      throw Object.assign(Error('Network unavailable.'), { retryable: true })
    }
    throw error
  }
}
export async function hasCustomerBrandedImages() {
  return (await requestCatalogue(null, false, 'brand-summary')).hasBrandedImages === true
}
export async function loadCustomerProduct(id) {
  if (!id) return null
  return (await requestCatalogue(id, false, 'proposal')).products[0] || null
}
export async function loadCustomerBrandedImages(customerId) {
  if (!customerId) return []
  try {
    const { images } = await requestCatalogue(null, false, 'brand-images')
    return images.filter(im => im.branded_for_customer_id === customerId)
  } catch {
    // Match the previous gallery loader: unavailable product photos must not
    // strand the customer's independent brand assets/proposal on a spinner.
    return []
  }
}
