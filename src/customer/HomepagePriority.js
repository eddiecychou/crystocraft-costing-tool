import { createContext, useLayoutEffect, useMemo } from 'react'
import { hasCustomerBrandedImages } from '../customerCatalogueApi'

// The menu mounts before the lazy homepage. Both can request the same
// brand-summary function that serves featured cards. Coordinate one visit,
// never cache an access decision or share work between accounts.
export const HomepagePriority = createContext(null)

export function useHomepagePriority(scope, home) {
  const priority = useMemo(() => {
    let visit
    return {
      begin() {
        let release
        const ready = new Promise(resolve => { release = resolve })
        const timer = setTimeout(release, 3000)
        visit = { ready, release() { clearTimeout(timer); release() } }
        return () => {
          visit.release()
          visit = null
        }
      },
      settled() { visit?.release() },
      async check(active) {
        const current = visit
        if (current) await current.ready
        if (!active()) return false
        if (!current) return hasCustomerBrandedImages()
        // A slow proposal read may finish after the menu's request.
        current.summary ??= hasCustomerBrandedImages()
        return current.summary
      },
    }
  }, [scope])
  useLayoutEffect(() => {
    if (home) return priority.begin()
  }, [priority, home])
  return priority
}
