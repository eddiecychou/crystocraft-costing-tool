import { Link, useLocation } from 'react-router-dom'
import { convertFromHKD, fmtMoney } from '../currency'

export default function CorporateVersions({ versions, current, profile, rates }) {
  const { state } = useLocation()
  return <div className="grid grid-cols-2 gap-2">
    {versions.map((v, index) => {
      const price = v.price_hkd > 0 ? convertFromHKD(v.price_hkd, profile, rates) : null
      const active = current === v.id
      const content = <>
        <span className="block font-medium break-words">{v.label}</span>
        <span className="block text-xs text-ink-70">{price === undefined ? '…' : price == null ? 'Enquire for pricing' :
          <>{fmtMoney(price, profile?.base_currency || 'USD')}{v.quantity > 0 && ' at ' + v.quantity.toLocaleString() + (v.unit==='set'?' sets':' pcs')}</>}</span>
      </>
      return <Link state={{giftBrowse:state?.giftBrowse}} key={v.id} to={'/shop/corporate/' + v.id} aria-current={active ? 'page' : undefined}
        className={'min-w-0 border p-2.5 text-sm ' + (versions.length % 2 && index === versions.length - 1 ? 'col-span-2 ' : '') + (active ? 'bg-brand-50 text-brand-700 border-brand-600' : 'border-ivory-dark hover:border-brand-400')}>
        {content}
      </Link>
    })}
  </div>
}
