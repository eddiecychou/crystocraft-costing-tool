import { authedUser } from './firebase'

// Coalesce concurrent mounts only; no persistent cache across users or requests.
const pending = new Map()
export async function loadCustomerCatalogue(id, range = false) {
  return requestCatalogue(id, range)
}

async function requestCatalogue(id, range, view) {
  const user = await authedUser()
  if (!user) throw new Error('Please sign in.')
  const key = `${user.uid}:${view || ''}:${range}:${id || ''}`
  if (pending.has(key)) return pending.get(key)
  const request = (async () => {
    const token = await user.getIdToken()
    const params = new URLSearchParams()
    if (range) params.set('range', '1')
    if (id) params.set('id', id)
    if (view) params.set('view', view)
    const res = await fetch('/api/customer-catalogue?' + params, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Catalogue could not load.')
    return data
  })()
  pending.set(key, request)
  try { return await request } finally { if (pending.get(key) === request) pending.delete(key) }
}
export const loadCustomerFeatured = () => requestCatalogue(null, false, 'featured')
export async function hasCustomerBrandedImages() {
  return (await requestCatalogue(null, false, 'brand-summary')).hasBrandedImages === true
}
export async function loadCustomerProduct(id) {
  return (await loadCustomerCatalogue(id)).products[0] || null
}
export async function loadCustomerBrandedImages(customerId) {
  if (!customerId) return []
  try {
    const { products } = await loadCustomerCatalogue()
    return products.flatMap(p => p.images.filter(im => im.branded_for_customer_id === customerId)
      .map(im => ({ ...im, product_id: p.id, product_name: p.name })))
  } catch {
    // Match the previous gallery loader: unavailable product photos must not
    // strand the customer's independent brand assets/proposal on a spinner.
    return []
  }
}
