import { useState, useEffect } from 'react'
import { loadCustomerCatalogue, loadCustomerFeatured } from '../customerCatalogueApi'

const FEATURED_REFRESH_MS = 5 * 60_000
const RETRY_DELAYS = [2000, 8000]
const INITIAL = { data: null, error: '', loading: true }

// Authenticated projection replaces raw Firestore listeners. Refresh while open
// and on return to the tab; abandoned responses cannot populate a new identity.
export function useCustomerCatalogue(profile, id, range = false, enabled = true) {
  const [state, setState] = useState(INITIAL)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let alive = true, loading = false
    setState(INITIAL)
    async function refresh() {
      if (loading || document.hidden) return
      loading = true
      try {
        const data = await loadCustomerCatalogue(id, range)
        if (alive) setState({ data, error: '', loading: false })
      } catch (err) {
        if (alive) setState({ data: null, error: err.message || 'Catalogue could not load.', loading: false })
      } finally { loading = false }
    }
    if (!enabled) return
    refresh()
    const timer = setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => { alive = false; clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh) }
  }, [profile?.id, profile?.customer_id, profile?.sensitive, id, range, enabled, retry])
  return { ...state, retry: () => setRetry(v => v + 1) }
}

// The homepage never polls. Throttle successful loads, not failed attempts.
// Keep the retry budget across focus, visibility and connectivity events.
export function useCustomerFeatured(profile) {
  const uid = profile?.id
  const scope = JSON.stringify([uid, profile?.customer_id, profile?.sensitive])
  const [state, setState] = useState(INITIAL)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true, busy = false, failures = 0, nextLoad = 0
    let timer, slow
    const show = fields => setState({ ...INITIAL, scope, ...fields })

    async function refresh() {
      if (!active || busy || timer !== undefined || document.hidden || Date.now() < nextLoad) return
      if (window.navigator.onLine === false) {
        show({ offline: true })
        return
      }
      busy = true
      slow = setTimeout(() => show({ slow: true }), 5000)
      try {
        const data = await loadCustomerFeatured(uid, scope)
        if (!active) return
        failures = 0
        nextLoad = Date.now() + FEATURED_REFRESH_MS
        show({ data, loading: false })
      } catch (err) {
        if (!active) return
        const delay = RETRY_DELAYS[failures]
        if (err?.retryable && delay !== undefined) {
          failures++
          show({ recovering: true })
          timer = setTimeout(resume, delay)
        } else {
          // Don't turn focus changes or repeated network events into a retry loop.
          nextLoad = Infinity
          show({ error: 'Featured products could not load.', loading: false })
        }
      } finally {
        clearTimeout(slow)
        busy = false
      }
    }

    function resume() {
      clearTimeout(timer)
      timer = undefined
      refresh()
    }
    show({})
    refresh()
    window.addEventListener('online', resume)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      active = false
      clearTimeout(timer)
      clearTimeout(slow)
      window.removeEventListener('online', resume)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [uid, scope, attempt])
  return { ...(state.scope === scope ? state : INITIAL), retry: () => setAttempt(v => v + 1) }
}
