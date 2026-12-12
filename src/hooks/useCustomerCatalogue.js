import { useState, useEffect } from 'react'
import { loadCustomerCatalogue, loadCustomerFeatured } from '../customerCatalogueApi'

const FEATURED_REFRESH_MS = 5 * 60_000

export function useCustomerCatalogue(profile, id, range = false, enabled = true) {
  return useCatalogue(profile, id, range, enabled, false)
}

export function useCustomerFeatured(profile) {
  return useCatalogue(profile, null, false, true, true)
}

// Authenticated projection replaces raw Firestore listeners. Refresh while open
// and on return to the tab; abandoned responses cannot populate a new identity.
function useCatalogue(profile, id, range, enabled, featuredOnly) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let alive = true, loading = false, lastStarted = -Infinity
    setState({ data: null, error: '', loading: true })
    async function refresh() {
      if (loading || document.hidden || (featuredOnly && Date.now() - lastStarted < FEATURED_REFRESH_MS)) return
      loading = true
      lastStarted = Date.now()
      try {
        const data = await (featuredOnly ? loadCustomerFeatured() : loadCustomerCatalogue(id, range))
        if (alive) setState({ data, error: '', loading: false })
      } catch (err) {
        if (alive) setState({ data: null, error: err.message || 'Catalogue could not load.', loading: false })
      } finally { loading = false }
    }
    if (!enabled) return
    refresh()
    const timer = featuredOnly ? null : setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => { alive = false; clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh) }
  }, [profile?.id, profile?.customer_id, profile?.sensitive, id, range, enabled, featuredOnly, retry])
  return { ...state, retry: () => setRetry(v => v + 1) }
}
