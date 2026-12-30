import { readSetPublication, buyerSets } from './setPublication.js'
import { DEFAULT_MARKUP, effectiveMarkup, totalUnitCostAtQty } from '../pricingCore.js'

export const visibleCorporate = p => !!p && p.active !== false && !['retired', 'discontinued'].includes(p.status)
export const visibleCorporateImage = (im, viewer) => im.file_url && (!im.visibility || ['public', 'private'].includes(im.visibility))
  && (!viewer.sensitive || !im.branded_for_customer_id || im.branded_for_customer_id === viewer.customerId)

const numeric = n => (typeof n === 'number' || (typeof n === 'string' && n.trim())) && Number.isFinite(Number(n))
const positive = n => numeric(n) && Number(n) > 0
const nonnegative = n => numeric(n) && Number(n) >= 0

// Only the saved Publish snapshot is authoritative. Never use current draft
// tiers, supplier records, another login's prices or reverse a rounded price.
function publicationSnapshot(product) {
  if (!product?.prices_published_at || typeof product.prices_signature !== 'string') return null
  // Older Duplicate copied publication fields without publishing the new item.
  try {
    if (product.createdAt?.toMillis?.() > product.prices_published_at?.toMillis?.()) return null
    return JSON.parse(product.prices_signature)
  } catch { return null }
}

// This publication contains a selling price, never a cost or a markup. Bind it
// to the product so even a copied snapshot cannot price a different version.
const FIXED = 'fixed-hkd-v1'
const validBreak = t => Number.isSafeInteger(t?.quantity) && t.quantity > 0 &&
  Number.isFinite(t.price_hkd) && t.price_hkd > 0 &&
  (t.lead_time_days === null || (Number.isSafeInteger(t.lead_time_days) && t.lead_time_days >= 0))

export function fixedPublicationFields(product, tier) {
  if (!product?.id || !visibleCorporate(product) || product.prices_published_at != null ||
      product.prices_signature != null || product.pricing_summary != null || product.corporate_options?.length ||
      !tier?.id || tier.sell_currency !== 'HKD' || tier.sell_price !== tier.price_hkd) return null
  return fixedFields(product.id, tier, tier.price_hkd)
}

// One explicit HKD amount, independent of supplier cost, rates or buyer markup.
// Reuse the existing fixed publication format so no existing product is rewritten.
export function canSetFixedAmount(product, tiers) {
  return !!product?.id && visibleCorporate(product) && !product.corporate_options?.length &&
    tiers.length === 1 && !!tiers[0]?.id && Number.isSafeInteger(tiers[0].quantity) && tiers[0].quantity > 0
}

export function fixedAmountFields(product, tiers, price_hkd) {
  if (!canSetFixedAmount(product, tiers) || !Number.isFinite(price_hkd) || !Number.isSafeInteger(Math.trunc(price_hkd * 100)) ||
      !/^\d+(\.\d{1,2})?$/.test(String(price_hkd))) return null
  return fixedFields(product.id, tiers[0], price_hkd)
}

function fixedFields(product_id, tier, price_hkd) {
  const { quantity, production_lead_time_days: lead = null } = tier
  const fixed = { kind: FIXED, product_id, quantity, price_hkd, lead_time_days: lead }
  if (!validBreak(fixed)) return null
  return { prices_signature: JSON.stringify(fixed), pricing_summary: [{ quantity, price_hkd }] }
}

export function fixedPriceFromPublication(product) {
  const fixed = publicationSnapshot(product)
  if (fixed?.kind !== FIXED || !product.id || fixed.product_id !== product.id ||
      product.corporate_options?.length || !validBreak(fixed)) return null
  const { quantity, price_hkd, lead_time_days } = fixed
  const summary = product.pricing_summary
  if (!Array.isArray(summary) || summary.length !== 1 || summary[0]?.quantity !== quantity ||
      summary[0]?.price_hkd !== price_hkd) return null
  return { tiers: [{ quantity, price_hkd, lead_time_days }] }
}

export function publishedBasis(product) {
  try {
    const snapshot = publicationSnapshot(product)
    if (!snapshot || snapshot.kind != null) return null
    const { tiers, cost, rates } = snapshot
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

// The catalogue follows the last verified publication. A missing or damaged
// publication means enquiry only, never a draft, old buyer list or quote.
export function portalPublication(product) {
  const snapshot = publicationSnapshot(product)
  if (snapshot?.kind === 'corporate-sets-v1') return readSetPublication(product, snapshot)
  const fixed = fixedPriceFromPublication(product)
  if (fixed) return { mode: 'fixed', fixed }
  const basis = publishedBasis(product)
  return basis ? { mode: 'automatic', basis } : null
}

export function portalPrice(publication, account, groups) {
  if (!publication) return null
  if (publication.variants) return buyerSets(publication.variants, account, groups)
  if (publication.mode === 'fixed') return publication.fixed
  return priceFromPublication(publication.basis, account, groups)
}

// Quote starting prices use the standard markup and the last publication.
// An empty array means manual pricing. Only legacy products without any
// publication metadata may use their standalone selling tiers (null).
export function standardQuoteTiers(product) {
  const publication = portalPublication(product)
  if (publication?.variants) return [] // choose a specific set, never a generic base tier
  if (publication) {
    const price = portalPrice(publication, null, [])
    return price ? price.tiers.sort((a,b) => a.quantity - b.quantity) : []
  }
  return product.prices_published_at != null || product.prices_signature != null ||
    product.pricing_summary != null ? [] : null
}
