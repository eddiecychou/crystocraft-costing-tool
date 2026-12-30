import { convertFromHKD, fmtMoney } from '../domain/customerCurrency'

// Pass only the terms available to this viewer. Never fill a missing buyer
// break from a product summary or a different version.
export default function CorporateCardPrices({ tiers, options, buyer, rates }) {
  if (tiers == null) return <span className="text-xs text-ink-60">…</span>
  const choices = options?.length > 0
  const rows = choices ? options.flatMap(option => option.tiers) : tiers
  const breaks = new Map()
  for (const row of rows) {
    const hkd = Number(row.price_hkd)
    if (!Number.isFinite(hkd) || hkd <= 0) continue
    const qty = Number(row.quantity) || 0
    if (!breaks.has(qty) || hkd < breaks.get(qty)) breaks.set(qty, hkd)
  }
  const currency = buyer ? buyer.base_currency || 'USD' : 'HKD'
  const amounts = [...breaks].sort(([a],[b]) => a-b).map(([qty,hkd]) =>
    [qty, buyer ? convertFromHKD(hkd, buyer, rates) : hkd])
  if (!amounts.length || amounts.some(([,price]) => price == null)) {
    return <span className="text-xs text-ink-60 italic">{buyer ? 'Enquire for pricing' : 'No pricing set'}</span>
  }
  return <div className="space-y-0.5 text-xs text-ink-70 tabular-nums">
    {amounts.map(([qty,price]) => (
      <div key={qty}>
        {choices && 'From '}<span className="font-medium text-ink">{fmtMoney(price, currency)}</span>
        {qty > 0 && ' at ' + qty.toLocaleString() + (options?.[0]?.packaging==='set'?' sets':' pcs')}
      </div>
    ))}
  </div>
}
