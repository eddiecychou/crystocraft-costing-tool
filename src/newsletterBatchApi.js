import { authHeader } from './firebase'

export async function newsletterBatchRequest({id, after, view, ...batch} = {}) {
  const query = new URLSearchParams()
  if (id) query.set('id', id)
  if (after) query.set('after', after)
  if (view) query.set('view', view)
  const action = batch.action
  const response = await fetch('/api/newsletter-batches' + (query.size ? '?' + query : ''), {
    method: action ? 'POST' : 'GET',
    headers: {...await authHeader(), 'Content-Type': 'application/json'},
    ...(action && {body: JSON.stringify(batch)}),
    cache: 'no-store',
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw Error(result.error || 'Could not open the newsletter batch.')
  return result
}
