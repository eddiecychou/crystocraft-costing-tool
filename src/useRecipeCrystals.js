import { useEffect, useState } from 'react'
import { onSnapshot } from 'firebase/firestore'
import { crystalInventory, crystalStockQueries } from './crystals'

const empty = { items: [], loading: false }

// Only the recipe editor may use this partial inventory. Production, MRP and
// stock calculations continue to consume their original complete libraries.
export function useRecipeCrystals(mixes) {
  const [all, setAll] = useState(false)
  const [result, setResult] = useState(null)
  // null/undefined means the form is hidden or still loading. Quantity and
  // unrelated form edits must not restart the listeners.
  const uniqueCodes = new Set()
  if (mixes && !all) {
    for (const lines of Object.values(mixes)) {
      for (const line of lines) {
        const code = String(line.code || '').trim().toUpperCase()
        if (code) uniqueCodes.add(code)
      }
    }
  }
  const scope = all && mixes ? 'all' : uniqueCodes.size ? JSON.stringify([...uniqueCodes].sort()) : null

  useEffect(() => {
    if (!scope) return
    const groups = crystalStockQueries(scope === 'all' ? null : JSON.parse(scope))
    const pages = new Map()
    let active = true
    const stops = []
    function close() {
      active = false
      for (const stop of stops.splice(0)) stop()
    }
    groups.forEach(({ codes, stockQuery }, i) => {
      const stop = onSnapshot(stockQuery, { includeMetadataChanges: true }, snap => {
        if (!active) return
        // A local cache warmed by the small queries can contain only a
        // handful of matches. Never offer that as the complete picker.
        if (!codes && snap.metadata.fromCache) return
        const rows = snap.docs.map(crystalInventory.fromDoc)
        // The old reader trims and uppercases stored codes. An exact query
        // alone cannot distinguish a missing code from a legacy spelling.
        if (codes && new Set(rows.map(row => row.code)).size < codes.length) {
          if (!snap.metadata.fromCache) setAll(true)
          return
        }
        pages.set(i, rows)
        if (pages.size === groups.length) {
          setResult({ scope, items: [...pages.values()].flat(), loading: false })
        }
      }, () => {
        if (!active) return
        close()
        setResult({ scope, ...empty, unavailable: true })
      })
      stops.push(stop)
    })
    return close
  }, [scope])

  const current = !scope ? empty
    : result?.scope === scope ? result : { items: [], loading: true }
  return { ...current, loadAll: () => setAll(true) }
}
