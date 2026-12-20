import { Link } from 'react-router-dom'
import { convertFromHKD, fmtMoney } from '../currency'

export default function CorporateVersions({ versions, current, profile, rates }) {
  return <div className={current ? 'grid grid-cols-2 gap-2' : 'space-y-1.5'}>
    {(current ? versions : versions.slice(0, 3)).map((v, index) => {
      const price = v.price_hkd > 0 ? convertFromHKD(v.price_hkd, profile, rates) : null
      const active = current === v.id
      const content = <>
        <span className="block font-medium break-words">{v.label}</span>
        <span className="block text-xs text-ink-70">{price === undefined ? '…' : price == null ? 'Enquire for pricing' :
          <>{fmtMoney(price, profile?.base_currency || 'USD')}{v.quantity > 0 && ' at ' + v.quantity.toLocaleString() + ' pcs'}</>}</span>
      </>
      return current ? <Link key={v.id} to={'/shop/corporate/' + v.id} aria-current={active ? 'page' : undefined}
        className={'min-w-0 border p-2.5 text-sm ' + (versions.length % 2 && index === versions.length - 1 ? 'col-span-2 ' : '') + (active ? 'bg-brand-50 text-brand-700 border-brand-600' : 'border-ivory-dark hover:border-brand-400')}>
        {content}
      </Link> : <div key={v.id} className="text-xs text-ink">{content}</div>
    })}
    {!current && versions.length > 3 && <p className="text-xs text-brand-600">+ {versions.length - 3} more</p>}
  </div>
}
