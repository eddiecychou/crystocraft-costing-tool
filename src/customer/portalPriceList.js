import { customerCurrency, convertFromHKD, convertFromUSD } from '../domain/customerCurrency.js'
import { giftCategory } from '../domain/giftCategories.js'
import { packLabel } from '../domain/corporateOptions.js'
import { RANGE_STATUS_CUSTOMER } from '../constants.js'

// Accept only the shop's filtered cards and already projected buyer data.
// No supplier fields, account markup, raw prices or token URLs in cells.
export function portalPriceList({ range, cards, products, profile, rates, library = [] }) {
  const byId = new Map(products.map(p => [p.id, p]))
  const currency = customerCurrency(profile.base_currency)
  const precision = currency === 'HKD' ? 1 : 2
  const price = n => Number.isFinite(n) && n > 0 ? Number(n.toFixed(precision)) || null : null
  const groups = []
  for (const card of cards) {
    const base = byId.get(card.id)
    if (!base) continue
    if (range) {
      const rows = []
      for (const v of base.variants.length ? base.variants : [{}]) {
        const code = v.brand_code ? card.code.replace(/^[A-Za-z]+/, v.brand_code) : card.code
        rows.push({
          name:card.name, code, size:card.size, status:RANGE_STATUS_CUSTOMER[card.status]?.label,
          image:v.image || card.image, platingCode:v.plating_code, plating:v.plating_name,
          colors:v.crystal_colors?.length ? v.crystal_colors : ['__AS_SHOWN__'],
          crystalOption:v.brand_name, piecesPerCarton:base.packing?.pcs_per_carton || null,
          price:price(convertFromUSD(v.customer_price_usd,profile,rates)),
        })
      }
      groups.push({ image:card.image || rows.find(r=>r.image)?.image, rows })
      continue
    }
    for (const version of base.versions?.length ? base.versions : [{id:base.id}]) {
      const member = byId.get(version.id)
      if (!member) continue
      const rows = []
      for (const option of member.options?.length ? member.options : [member]) {
        const labels = option.packaging === 'set'
          ? { setSize: option.pattern }
          : { pattern: option.pattern, packaging: option.packaging && packLabel(option.packaging) }
        for (const tier of option.tiers?.length ? option.tiers : [{}]) {
          rows.push({
            name:base.group_title || member.name, code:member.product_code, image:member.heroImage,
            version:version.label, ...labels,
            leadDays:Number.isSafeInteger(tier.lead_time_days) && tier.lead_time_days >= 0 ? tier.lead_time_days : null,
            quantity:tier.quantity, category:giftCategory(base).label,
            price:price(convertFromHKD(tier.price_hkd,profile,rates)),
          })
        }
      }
      groups.push({ image:member.heroImage, rows })
    }
  }
  const rows = groups.flatMap(group=>group.rows)
  const names = new Map(library.map(c => [c.code,c.name]))
  const colors = [...new Set(rows.flatMap(r => r.colors || []))].map(code => ({code,name:names.get(code) || 'See product details'}))
  return {groups, rows, colors, currency, precision, generatedAt:new Date(), portal:true, corporate:!range}
}
