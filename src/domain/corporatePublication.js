import { DEFAULT_MARKUP, effectiveMarkup, totalUnitCostAtQty } from '../pricingCore.js'

export const visibleCorporate = p => !!p && p.active !== false && !['retired', 'discontinued'].includes(p.status)
export const visibleCorporateImage = (im, viewer) => im.file_url && (!im.visibility || ['public', 'private'].includes(im.visibility))
  && (!viewer.sensitive || !im.branded_for_customer_id || im.branded_for_customer_id === viewer.customerId)

const numeric = n => (typeof n === 'number' || (typeof n === 'string' && n.trim())) && Number.isFinite(Number(n))
const positive = n => numeric(n) && Number(n) > 0
const nonnegative = n => numeric(n) && Number(n) >= 0

// Only the saved Publish snapshot is authoritative. Never use current draft
// tiers, supplier records, another login's prices or reverse a rounded price.
export function publishedBasis(product) {
  if (!product?.prices_published_at || typeof product.prices_signature !== 'string') return null
  // Older Duplicate copied publication fields without publishing the new item.
  try {
    if (product.createdAt?.toMillis?.() > product.prices_published_at?.toMillis?.()) return null
    const { tiers, cost, rates } = JSON.parse(product.prices_signature)
    if (!Array.isArray(tiers) || !tiers.length || !Array.isArray(cost) || !cost.length) return null
    const components = []
    for (const row of cost) {
      if (!Array.isArray(row) || row.length !== 6) return null
      const [count, unit, currency, volume, tooling, toolingCurrency] = row
      if (!positive(count) || !nonnegative(unit) || !nonnegative(tooling) || !Array.isArray(volume) ||
        volume.some(t => !positive(t?.min_qty) || !nonnegative(t.unit_cost))) return null
      components.push({ qty_per_product: count, preferred_quote: {
        unit_cost: unit, unit_cost_currency: currency, volume_tiers: volume,
        tooling_sample_cost: tooling, tooling_sample_cost_currency: toolingCurrency,
      } })
    }
    const summary = product.pricing_summary
    if (summary != null && (!Array.isArray(summary) || summary.length !== tiers.length)) return null
    const basis = []
    const seen = new Set()
    for (const row of tiers) {
      if (!Array.isArray(row) || row.length !== 2) return null
      const [quantity, lead] = row
      if (!positive(quantity) || (lead != null && !nonnegative(lead))) return null
      if (seen.has(Number(quantity))) return null
      seen.add(Number(quantity))
      const costHKD = totalUnitCostAtQty(components, rates, Number(quantity))
      if (!positive(costHKD)) return null
      if (summary && !summary.some(t => Number(t.quantity) === Number(quantity)
        && Number(t.price_hkd) === Math.ceil(costHKD * DEFAULT_MARKUP))) return null
      basis.push({ quantity: Number(quantity), costHKD, lead_time_days: lead == null ? null : Number(lead) })
    }
    return basis
  } catch {
    return null
  }
}

export function priceFromPublication(basis, account, groups) {
  if (!basis || !Array.isArray(groups)) return null
  const markup = effectiveMarkup(account, groups)
  const tiers = basis.map(({ quantity, costHKD, lead_time_days }) =>
    ({ quantity, price_hkd: Math.ceil(costHKD * markup), lead_time_days }))
  return tiers.every(t => positive(t.price_hkd)) ? { tiers } : null
}
