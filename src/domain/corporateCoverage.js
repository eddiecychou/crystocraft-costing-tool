import { portalPublication, portalPrice, visibleCorporate, visibleCorporateImage } from './corporatePublication.js'
import { convertFromHKD } from './customerCurrency.js'

export const PUBLISHED = 'Published pricing'
export const HIDDEN = 'Hidden from portal'

export function coverageLabel(product) {
  if (!visibleCorporate(product)) return HIDDEN
  if (portalPublication(product)) return PUBLISHED
  return product.prices_published_at ? 'Review published pricing' : 'No published pricing'
}

// Count only approved, external logins that can actually see this card.
export function countCorporateCoverage({ product, buyers, companies, images, accounts, groups, rates }) {
  const publication = portalPublication(product)
  const counts = { visible: 0, fixed: 0, automatic: 0, enquiry: 0, currency: 0 }
  if (!visibleCorporate(product)) return counts
  for (const buyer of buyers) {
    if (buyer.role !== 'customer' || buyer.status !== 'approved' || buyer.account_type === 'internal') continue
    if (buyer.sensitive) {
      const company = companies.get(buyer.customer_id)
      const viewer = { sensitive: company ? company.sensitive === true : true, customerId: company ? buyer.customer_id : '' }
      if (!images.some(im => visibleCorporateImage(im, viewer))) continue
    }
    counts.visible++
    const price = portalPrice(publication, accounts.get(buyer.id), groups)
    const valid = Array.isArray(price?.tiers) && price.tiers.some(t => Number.isFinite(Number(t?.price_hkd)) && t.price_hkd > 0)
    if (!valid || convertFromHKD(1, buyer, rates) == null) {
      counts.enquiry++
      if (valid) counts.currency++
    } else if (publication.mode === 'fixed') counts.fixed++
    else counts.automatic++
  }
  return counts
}
