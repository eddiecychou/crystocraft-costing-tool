import { selectionIssue, includedInPI } from './giftVariations.js'
export const QUOTE_STATUS_OPTIONS = ['draft', 'sent', 'confirmed', 'lost']

// 'confirmed' is canonical. Existing quotes can still carry 'won'.
export const quoteIsConfirmed = status => status === 'confirmed' || status === 'won'

// Compare the same tier position on each line. Only the first tier is included
// in the optional PDF total. Keep quantities separate when units differ.
export function quoteTierTotals(items) {
  if (selectionIssue(items)) return []
  items = items.filter(includedInPI)
  const tiers = items.map(item => item.tiers?.length ? item.tiers : [item])
  const count = Math.max(0, ...tiers.map(row => row.length))
  return Array.from({ length: count }, (_, index) => {
    const lines = tiers.flatMap((row, i) => {
      const tier = row[index]
      return tier ? [{
        quantity: Number(tier.quantity) || 0,
        unit: items[i].product_unit || 'pcs',
        price: Number(tier.price ?? tier.price_hkd) || 0,
      }] : []
    })
    const total = lines.reduce((sum, line) => sum + line.quantity * line.price, 0)
    if (total <= 0) return null

    const { quantity, unit } = lines[0]
    const prefix = count > 1 ? `Tier ${index + 1} total` : 'Total'
    const coverage = lines.length < items.length ? ` (${lines.length}/${items.length} items)` : ''
    let detail
    if (lines.some(line => line.unit !== unit)) {
      detail = 'mixed units'
    } else if (lines.every(line => line.quantity === quantity)) {
      detail = `${quantity} ${unit}${lines.length > 1 ? ' each' : ''}`
    } else {
      const combined = lines.reduce((sum, line) => sum + line.quantity, 0)
      detail = `${combined.toLocaleString('en-HK', { maximumSignificantDigits: 15 })} ${unit} combined`
    }
    return { label: `${prefix} · ${detail}${coverage}`, total }
  }).filter(Boolean)
}
