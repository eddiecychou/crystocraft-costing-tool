import { useEffect, useMemo, useState } from 'react'
import { getDocs } from 'firebase/firestore'
import { crystalInventory, crystalStockQueries } from '../crystals'

export const CARD_SWATCH_LIMIT = 12
const empty = new Map()

export function swatchStockCodes(recipe) {
  return recipe.filter(line => Number(line?.qty) > 0)
    .map(line => String(line.code ?? '').trim().toUpperCase())
}

function visibleCodes(cards) {
  const codes = new Set()
  for (const card of cards) {
    for (const option of card.colorCodes.slice(0, CARD_SWATCH_LIMIT)) {
      const recipe = card.recipes?.[option]
      if (!Array.isArray(recipe)) continue
      for (const code of swatchStockCodes(recipe)) if (code) codes.add(code)
    }
  }
  return [...codes].sort()
}

async function readColours(codes) {
  const snapshots = await Promise.all(crystalStockQueries(codes).map(({ stockQuery }) => getDocs(stockQuery)))
  const colours = new Map()
  for (const snap of snapshots) {
    for (const doc of snap.docs) {
      const { code, colour } = crystalInventory.fromDoc(doc)
      colours.set(code, colour.toUpperCase())
    }
  }
  return colours
}

// Keep only colour codes for this catalogue visit. Serialize searches so
// overlapping pages share in-flight reads and older results cannot win.
export function useRangeSwatchColours(cards, allowed) {
  const key = allowed ? JSON.stringify(visibleCodes(cards)) : null
  const cache = useMemo(() => allowed ? { colours: new Map(), full: false, pending: Promise.resolve() } : null, [allowed])
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!cache) {
      setResult(null)
      return
    }
    if (key === '[]') return
    let active = true
    cache.pending = cache.pending.then(async () => {
      if (!active) return
      const missing = JSON.parse(key).filter(code => !cache.colours.has(code))
      if (!cache.full && missing.length) {
        const found = await readColours(missing)
        for (const [code, colour] of found) cache.colours.set(code, colour)
        // Match the editor's fallback for old mixed-case or padded stock codes.
        if (found.size < missing.length) {
          if (!active) return
          cache.colours = await readColours(null)
          cache.full = true
        }
      }
      if (active) setResult({ cache, key, colours: new Map(cache.colours) })
    }).catch(() => {
      if (active) setResult({ cache, key, colours: new Map(cache.colours) })
    })
    return () => { active = false }
  }, [cache, key])
  if (!cache) return null
  const current = result?.cache === cache ? result : null
  return { colours: current?.colours || empty, loading: key !== '[]' && current?.key !== key }
}
