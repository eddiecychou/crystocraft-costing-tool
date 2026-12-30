// Each row describes available combinations relative to one existing BOM.
// Null means unavailable. A zero keeps the buyer's exact published terms.
export const packagingChoices = ['without', 'with']
export const packLabel = pack => pack === 'set' ? 'Set' : pack === 'with' ? 'With packaging' : 'Without packaging'
export const optionKey = option => JSON.stringify([option.pattern, option.packaging])
export const optionName = (name, option) => (option.packaging === 'set'
  ? [name, option.pattern] : [name, option.pattern, packLabel(option.packaging)]).join(' · ')

export function validateOptions(rows, basis) {
  if (!Array.isArray(rows) || rows.length > 30) throw Error('Use up to 30 patterns.')
  const seen = new Set()
  const result = rows.map(row => {
    const pattern = typeof row?.pattern === 'string' ? row.pattern.trim().replace(/\s+/g, ' ') : ''
    if (!pattern || pattern.length > 60) throw Error('Enter a pattern name of up to 60 characters.')
    const key = pattern.normalize('NFKC').toLowerCase()
    if (seen.has(key)) throw Error('Give each pattern a distinct name.')
    seen.add(key)
    const clean = { pattern }
    for (const pack of packagingChoices) {
      const delta = row[pack]
      if (delta !== null) {
        if (!Number.isFinite(delta) || !/^-?\d+(\.\d{1,3})?$/.test(String(delta)) || !Number.isSafeInteger(Math.trunc(delta * 1000)))
          throw Error('Use HKD amounts with up to three decimal places.')
        if (basis?.some(t => !(t.costHKD + delta > 0))) throw Error('Every adjusted cost must be positive at all quantities.')
      }
      clean[pack] = delta
    }
    if (clean.without === null && clean.with === null) throw Error('Enter at least one amount per pattern. Use 0 for the base cost.')
    return clean
  })
  if (rows.length && !result.some(row => row.with === 0 || row.without === 0))
    throw Error('Enter 0 for the combination covered by the base cost.')
  return result
}

export function combinations(rows) {
  return rows.flatMap(row => packagingChoices.filter(pack => row[pack] !== null)
    .map(packaging => ({ pattern: row.pattern, packaging, delta: row[packaging] })))
}

export function publishedOptions(product) {
  try { return combinations(validateOptions(product?.corporate_options ?? [])) }
  catch { return [] }
}

// Apply only the difference between two rounded selling prices. This keeps
// the negotiated base down to its original precision, even at volume breaks.
// Never invent missing quantities, infer a multiplier or expose a cost input.
export function optionPrices(product, tiers, basis, markup) {
  const costs = new Map(basis?.map(t => [t.quantity, t.costHKD]))
  return publishedOptions(product).map(({ pattern, packaging, delta }) => ({
    pattern, packaging,
    tiers: tiers.flatMap(t => {
      if (!delta) return [t]
      const cost = costs.get(t.quantity)
      if (!(cost + delta > 0) || !Number.isFinite(markup) || markup <= 0) return []
      const adjustment = Math.ceil((cost + delta) * markup) - Math.ceil(cost * markup)
      const price_hkd = Number((t.price_hkd + adjustment).toFixed(8))
      return price_hkd > 0 && Number.isFinite(price_hkd) ? [{ ...t, price_hkd }] : []
    }),
  }))
}
