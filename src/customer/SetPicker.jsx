import { setAmount } from '../domain/setSelection'
import { convertFromHKD, fmtMoney } from '../currency'

export default function SetPicker({options, selected, onSelect, profile, rates, cur, quantity, onQuantity}) {
  const total = setAmount(selected.tiers,quantity,profile,rates).line_total
  return <fieldset className="min-w-0 space-y-3">
    <legend className="label mb-2">Choose a set</legend>
    <div className="flex flex-wrap gap-2">
      {options.map(o=><button key={o.pattern} type="button" aria-pressed={selected===o}
        className={'flex-1 px-4 min-h-11 text-sm border break-words '+(o===selected?'bg-ink text-white border-ink':'border-warm-grey text-ink bg-white')}
        onClick={()=>onSelect(o)}>{o.pattern}</button>)}
    </div>
    <div aria-live="polite">
      <p className="label mb-2">{selected.pattern} · Indicative prices</p>
      <table className="w-full text-right text-xs sm:text-sm tabular-nums">
        <thead className="text-ink-60"><tr>
          <th className="text-left py-2 font-normal">Order (sets)</th>
          <th className="font-normal">Per set</th><th className="font-normal">Lead time</th>
        </tr></thead>
        <tbody>{selected.tiers.map(t=>{
          const amount = convertFromHKD(t.price_hkd,profile,rates)
          return <tr key={t.quantity} className={'border-t border-ivory-dark '+(quantity===t.quantity?'bg-brand-50 text-brand-700':'')}>
            <td className="text-left"><label className="flex items-center gap-2 min-h-11 cursor-pointer px-1">
              <input type="radio" name="set-size" checked={quantity===t.quantity} onChange={()=>onQuantity(t.quantity)}/>
              {t.quantity.toLocaleString()}</label></td>
            <td>{amount==null?'Enquire':fmtMoney(amount,cur)}</td>
            <td className="pr-1">{t.lead_time_days==null?'On request':t.lead_time_days+' days'}</td>
          </tr>
        })}</tbody>
      </table>
      {total!=null && <p className="flex flex-wrap justify-between gap-1 border-t border-warm-grey text-sm py-3">
        <span>{quantity.toLocaleString()} sets · Indicative total</span>
        <strong className="font-medium">{fmtMoney(total,cur)}</strong>
      </p>}
    </div>
  </fieldset>
}
