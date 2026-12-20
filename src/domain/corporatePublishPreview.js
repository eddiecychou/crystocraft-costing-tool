import { normalizeCostCurrency } from '../costCurrency.js'
import { componentUnitCostAtQty } from '../pricingCore.js'

// Web and Admin SDKs may return Firestore maps in different key orders.
function canonical(value) {
  return JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v)
}

export function pricingSignature({ rates, ...inputs }, currencies) {
  return canonical({ ...inputs, rates: Object.fromEntries(currencies.map(code => [code, rates?.[code]])) })
}

export function costCurrencies(components, referenceQty) {
  return [...new Set(components.flatMap(c => {
    const q = c.preferred_quote
    if (!q) return []
    const currencies = []
    if (componentUnitCostAtQty(q, referenceQty) != null) currencies.push(q.unit_cost_currency)
    if (q.tooling_sample_cost) currencies.push(q.tooling_sample_cost_currency)
    return currencies.map(normalizeCostCurrency)
  }))].sort()
}

export function costSignature(tiers, components, groups, rates) {
  return pricingSignature({
    tiers: tiers.map(t => [t.quantity, t.production_lead_time_days ?? null]),
    cost: components.map(c => {
      const q = c.preferred_quote
      const count = Number(c.qty_per_product ?? 1)
      return q
        ? [count, q.unit_cost, q.unit_cost_currency, q.volume_tiers ?? [], q.tooling_sample_cost ?? 0, q.tooling_sample_cost_currency || '']
        : [count, null]
    }),
    groups: groups.map(g => [g.id, g.markup]), rates,
  }, costCurrencies(components, tiers[0]?.quantity || 200))
}

// Compare reviewed values, never accept prices supplied by the caller.
export function publishRequest(mode, product, tiers, components, groups, rates, amount) {
  const stamp = product.prices_published_at
  const expected = canonical({
    policy: 'current-catalogue-v1', mode, amount, id: product.id, name: product.name, active: product.active, status: product.status,
    group: product.portal_group, options: product.corporate_options,
    revision: stamp ? [stamp.seconds, stamp.nanoseconds] : null,
    previous: product.prices_signature, summary: product.pricing_summary,
    tiers: tiers.map(t => [t.id, t.quantity, t.production_lead_time_days, t.price_hkd, t.sell_price, t.sell_currency]),
    ...(mode === 'fixed' || mode === 'set-fixed' ? {} : {
      sources: components.map(c => [c.id, c.preferred_quote?.id]),
      signature: costSignature(tiers, components, groups, rates),
    }),
  })
  return { id: product.id, mode, expected, ...(mode === 'set-fixed' ? { amount } : {}) }
}
