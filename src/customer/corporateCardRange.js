import { convertFromHKD, customerCurrency } from '../domain/customerCurrency.js'

// Use only the viewer's projected catalogue. Version summaries contain just
// the cheapest break, so read each member's full set of selectable tiers here.
export function corporateCardRange(product, byId, profile, rates) {
  const members = product.versions?.length ? product.versions.map(v => byId.get(v.id)) : [product]
  const choices = members.flatMap(member => member?.options?.length ? member.options : [member])
  const quantities = new Set()
  let low = Infinity, high = 0, partial = false
  for (const choice of choices) {
    if (!choice?.tiers?.length) partial = true
    for (const tier of choice?.tiers || []) {
      const amount = convertFromHKD(tier.price_hkd, profile, rates)
      if (!Number.isFinite(amount) || amount <= 0) {
        partial = true
        continue
      }
      low = Math.min(low, amount)
      high = Math.max(high, amount)
      quantities.add(Number(tier.quantity))
    }
  }

  const count = choices.length
  if (!high) return { count, price: null, caption: '' }
  const currency = customerCurrency(profile?.base_currency)
  const format = new Intl.NumberFormat(undefined, currency === 'HKD'
    ? { maximumFractionDigits: 1 }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const min = format.format(low), max = format.format(high)
  const price = currency + ' ' + (min === max ? min : min + '–' + max)
  const [qty] = quantities
  let caption = ''
  if (partial) caption = 'Some prices on request'
  else if (quantities.size > 1) caption = 'Varies by quantity'
  else if (qty > 0) caption = 'At ' + qty.toLocaleString() + (choices.every(o=>o?.packaging==='set')?' sets':' pcs')
  return { count, price, caption }
}
