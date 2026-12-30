import { completeGroups } from './domain/corporateGroup.js'
import { visibleCorporate } from './domain/corporatePublication.js'
import { costToHKD } from './costCurrency.js'
import { unitCostHKDAtQty } from './pricingCore.js'
import { optionAdjustment } from './giftVariations.js'

// Opt in only for two complete, reciprocal catalogue versions. No matching by
// title, no changes to ordinary selections and no automated product linking.
export function* linkedQuotePairs(choices) {
  const gifts = choices.filter(p => p.source === 'products' && !p.setKey && visibleCorporate(p) && p.portal_group?.ids?.length === 2)
  const groups = new Map(gifts.map(p => [p.id, p.portal_group]))
  yield* completeGroups(gifts, groups)
}

export function linkedQuotePair(choices) {
  if (choices.length !== 2) return null
  return linkedQuotePairs(choices).next().value ?? null
}

// Freeze only the rolled-up unit costs and the references used to calculate
// them. Do not copy supplier documents, notes or attachments into the quote.
export function captureCostBreaks(parts, rates, name) {
  if (!parts.length) throw Error(name + ' has no BOM. Check the components before comparing.')
  const breaks = new Set([1])
  let minimum = 0
  const components = parts.map(({ preferred: q, qty, preferredId }) => {
    const problem = () => new Error('Check the preferred supplier quote and cost breaks for ' + name + '.')
    if (!q || !preferredId || (q.volume_tiers != null && !Array.isArray(q.volume_tiers)) ||
        !Number.isFinite(qty) || qty <= 0 || !(Number(q.unit_cost) > 0) ||
        !Number.isFinite(Number(q.moq ?? 0)) || Number(q.moq) < 0 ||
        !(costToHKD(q.unit_cost, q.unit_cost_currency, rates) > 0) ||
        !(Number(q.tooling_sample_cost ?? 0) >= 0)) throw problem()
    const seen = new Set()
    for (const tier of q.volume_tiers || []) {
      const min = Number(tier?.min_qty)
      if (!Number.isSafeInteger(min) || min < 1 || seen.has(min) ||
          !Number.isFinite(Number(tier.unit_cost)) || !(tier.unit_cost > 0)) throw problem()
      seen.add(min)
      breaks.add(min)
    }
    if (q.moq > 0) minimum = Math.max(minimum, Math.ceil(q.moq / qty))
    return { qty_per_product: qty, preferred_quote: q }
  })
  const steps = [...breaks].sort((a,b) => a-b).map(min_qty => {
    const hkd = unitCostHKDAtQty(components, rates, min_qty)
    if (!Number.isFinite(hkd) || hkd <= 0) throw Error('Cannot calculate unit costs for ' + name + '.')
    return { min_qty, hkd }
  })
  return { minimum, steps, sources: parts.map(({componentId, preferredId}) => ({componentId, preferredId})) }
}

export function tierCost(item, quantity, rate, price) {
  const snapshot = item.quote_cost_breaks
  const unit = snapshot ? snapshot.steps.findLast(step => quantity >= step.min_qty)?.hkd : item.unit_cost_hkd
  const recurring = unit != null && rate > 0 ? unit / rate + optionAdjustment(item.gift_options, 'cost') : null
  const tooling = item.tooling_cost_hkd > 0 && quantity > 0 ? item.tooling_cost_hkd / quantity / rate : 0
  const cost = recurring == null ? null : recurring + tooling
  const margin = cost == null || !Number(price) ? null : (price - cost) / price * 100
  return { recurring, cost, margin, belowMinimum: !!snapshot && quantity > 0 && quantity < snapshot.minimum }
}
