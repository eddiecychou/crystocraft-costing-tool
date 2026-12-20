import { includedInPI, isGiftItem, quoteLineName } from './giftVariations.js'

// Normalize old flat lines and price_hkd without modifying the saved quote.
export function giftTiers(item) {
  const tiers = item.tiers?.length ? item.tiers : [{ quantity: item.quantity, price: item.price ?? item.price_hkd }]
  return tiers.map(t => ({
    ...t, quantity: t?.quantity ?? '', price: t?.price ?? t?.price_hkd ?? '',
  }))
}

const positive = value => ['string', 'number'].includes(typeof value) &&
  Number.isFinite(Number(value)) && Number(value) > 0

export function giftTierIssue({ quantity, price }) {
  if (!positive(quantity)) return 'Quantity required'
  // The exported unit price has two decimal places. Even a small positive
  // adjustment must not turn into an apparent free item on the document.
  if (!positive(price) || Number(price) < 0.005) return 'Price required'
  return ''
}

// The buyer sees all alternatives and breaks. A PI uses only the first
// break of each included line. Neither check runs when saving a draft.
export function giftPriceIssue(items, forPI = false) {
  for (const item of items) {
    if (!isGiftItem(item) || (forPI && !includedInPI(item))) continue
    const tiers = giftTiers(item)
    const index = (forPI ? tiers.slice(0, 1) : tiers).findIndex(t => giftTierIssue(t))
    if (index >= 0) {
      const name = quoteLineName(item) || 'Corporate Gift'
      return `${giftTierIssue(tiers[index])} for ${name}, tier ${index + 1}.`
    }
  }
  return ''
}

// Check the edited PI too. A positive quote can still be cleared in Shipping.
export function giftOrderPriceIssue(lines) {
  const invalid = lines.findIndex(line =>
    (line.line_type === 'corp_gift' || line.matched_product_ref?.collection === 'products') &&
    giftTierIssue({ quantity: line.qty_ordered, price: line.unit_price }))
  return invalid < 0 ? '' : `Enter a positive quantity and unit price on PI line ${invalid + 1}.`
}
