import {convertFromHKD, customerCurrency} from './customerCurrency.js'

// Per set, never per component. Below the first break is an unpriced request.
export function setAmount(tiers, qty, profile, rates) {
  const tier = tiers?.findLast(t=>t.quantity <= qty)
  const amount = convertFromHKD(tier?.price_hkd,profile,rates)
  const digits = customerCurrency(profile.base_currency)==='HKD' ? 1 : 2
  const unit = amount>0 ? Number(amount.toFixed(digits)) : null
  return {unit_price:unit || null, line_total:unit ? Number((unit*qty).toFixed(2)) : null}
}
