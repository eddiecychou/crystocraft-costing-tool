import { optionKey, packLabel } from '../domain/corporateOptions'
import { convertFromHKD, fmtMoney } from '../currency'

export default function CorporateOptionPicker({ options, selected, onSelect, profile, rates, cur }) {
  const patterns = [...new Set(options.map(o => o.pattern))]
  const choices = options.filter(o => o.pattern === selected.pattern)
  const quantities = [...new Set(choices.flatMap(o => o.tiers.map(t => t.quantity)))].sort((a,b) => a - b)
  function choosePattern(pattern) {
    const next = options.filter(o => o.pattern === pattern)
    onSelect(next.find(o => o.packaging === selected.packaging) || next[0])
  }
  return (
    <div className="space-y-4 min-w-0">
      <label className="block">
        <span className="label block mb-2">Pattern</span>
        <select aria-label="Pattern" className="input w-full" value={selected.pattern} onChange={e => choosePattern(e.target.value)}>
          {patterns.map(pattern => <option key={pattern}>{pattern}</option>)}
        </select>
      </label>
      <fieldset className="min-w-0">
        <legend className="label mb-2">Packaging</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map(o => (
            <button key={o.packaging} type="button" aria-pressed={o.packaging === selected.packaging}
              onClick={() => onSelect(o)}
              className={`border min-h-11 text-sm px-3 flex-1 ${o.packaging === selected.packaging
                ? 'bg-brand-50 border-brand-600 text-brand-700 font-medium' : 'bg-white border-warm-grey text-ink-70'}`}>
              {packLabel(o.packaging)}
            </button>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">
        <p className="label mb-2">Indicative ex-factory prices ({cur})</p>
        {quantities.length ? (
          <table className="w-full table-fixed text-xs sm:text-sm text-right">
            <thead><tr>
              <th className="w-1/4 text-left py-2 font-normal text-ink-60">Pcs</th>
              {choices.map(o => <th key={o.packaging} className={o.packaging === selected.packaging
                ? 'bg-brand-50 text-brand-700 p-2 font-medium' : 'p-2 text-ink-60 font-normal'}>{packLabel(o.packaging)}</th>)}
            </tr></thead>
            <tbody>{quantities.map(q => (
              <tr className="border-t border-warm-grey" key={q}>
                <td className="py-3 text-left break-words">{Number(q).toLocaleString()}</td>
                {choices.map(o => {
                  const tier = o.tiers.find(t => t.quantity === q)
                  const amount = convertFromHKD(tier?.price_hkd, profile, rates)
                  return <td key={optionKey(o)} className={o.packaging === selected.packaging
                    ? 'p-2 break-words bg-brand-50 text-brand-700 font-medium' : 'p-2 break-words'}>
                    {amount == null ? 'Enquire' : fmtMoney(amount, cur)}
                  </td>
                })}
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="text-sm text-ink-60">Enquire for pricing</p>}
        <p className="text-sm text-ink mt-3 break-words">Selected · {selected.pattern} · {packLabel(selected.packaging)}</p>
      </div>
    </div>
  )
}
