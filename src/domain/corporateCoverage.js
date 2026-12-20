import { fixedPriceFromPublication, publishedBasis, priceFromPublication, visibleCorporate, visibleCorporateImage } from './corporatePublication.js'
import { convertFromHKD } from './customerCurrency.js'

export const PUBLISHED = 'Published pricing'
export const HIDDEN = 'Hidden from portal'

export function coverageLabel(product) {
  if (!visibleCorporate(product)) return HIDDEN
  if (fixedPriceFromPublication(product) || publishedBasis(product)) return PUBLISHED
  return product.prices_published_at ? 'Review published pricing' : 'No published pricing'
}

// Count only approved, external logins that can actually see this card.
// An existing buyer document is authoritative, even if intentionally empty.
export function countCorporateCoverage({ product, buyers, companies, images, prices, accounts, groups, rates }) {
  const fixed = fixedPriceFromPublication(product)
  const basis = fixed ? null : publishedBasis(product)
  const counts = { visible: 0, saved: 0, automatic: 0, enquiry: 0, currency: 0 }
  if (!visibleCorporate(product)) return counts
  for (const buyer of buyers) {
    if (buyer.role !== 'customer' || buyer.status !== 'approved' || buyer.account_type === 'internal') continue
    if (buyer.sensitive) {
      const company = companies.get(buyer.customer_id)
      const viewer = { sensitive: company ? company.sensitive === true : true, customerId: company ? buyer.customer_id : '' }
      if (!images.some(im => visibleCorporateImage(im, viewer))) continue
    }
    counts.visible++
    const saved = prices.has(buyer.id)
    const price = saved ? prices.get(buyer.id) : fixed ?? priceFromPublication(basis, accounts.get(buyer.id), groups)
    const valid = Array.isArray(price?.tiers) && price.tiers.some(t => Number.isFinite(Number(t?.price_hkd)) && t.price_hkd > 0)
    if (!valid || convertFromHKD(1, buyer, rates) == null) {
      counts.enquiry++
      if (valid) counts.currency++
    } else if (saved) counts.saved++
    else counts.automatic++
  }
  return counts
}
