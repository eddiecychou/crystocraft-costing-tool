import { useEffect, useRef, useState } from 'react'
import { giftGroupKey, configuredTiers, optionAdjustment, optionFields } from '../../giftVariations.js'

const labels = { pattern: 'Pattern', packaging: 'Packaging', colour: 'Colour' }
const examples = { pattern: 'Plain or printed', packaging: 'No box or gift box', colour: 'Navy' }

export default function GiftConfiguration({ item, currency, baseCost, minimumCost, onConfigure, onSelectOption }) {
  const [open, setOpen] = useState(false)
  const details = optionFields.map(key => item.gift_options?.[key]?.label).filter(Boolean)
  return <>
    <div className="flex flex-wrap items-center gap-x-3 text-xs">
      <button type="button" className="min-h-11 sm:min-h-9 text-brand-700 hover:underline"
        onClick={() => setOpen(true)}>Configure</button>
      <span className="break-words min-w-0">{details.join(' · ')}</span>
    </div>
    {item.gift_choice && <label className="inline-flex gap-2 items-center text-xs min-h-11 cursor-pointer">
      <input type="radio" className="accent-brand-700" name={'option-'+giftGroupKey(item)}
        checked={item.gift_choice === 'selected'} onChange={onSelectOption} />
      {item.gift_choice === 'selected' ? 'Selected for PI' : 'Alternative · select for PI'}
    </label>}
    {open && <Editor {...{item, currency, baseCost, minimumCost, onConfigure}} close={() => setOpen(false)} />}
  </>
}

function Editor({ item, currency, baseCost, minimumCost, onConfigure, close }) {
  const dialog = useRef(null)
  const [options, setOptions] = useState(item.gift_options || {})
  const [alternatives, setAlternatives] = useState(!!item.gift_choice)
  const [error, setError] = useState('')
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  function update(key, field, value) {
    setOptions(prev => ({...prev, [key]: {...prev[key], [field]: value}}))
    setError('')
  }
  const cost = baseCost == null ? null : baseCost + optionAdjustment(options, 'cost')
  let tiers, issue
  try { tiers = configuredTiers(item, options) } catch (e) { issue = e.message }
  if (minimumCost != null && minimumCost + optionAdjustment(options, 'cost') < 0) issue = 'Internal unit cost cannot be negative.'
  function apply(copy) {
    try {
      onConfigure({options, alternatives, newId: copy ? crypto.randomUUID() : null})
      close()
    } catch (e) { setError(e.message) }
  }
  return <dialog ref={dialog} aria-label="Configure product" onCancel={close}
    className="m-auto w-[calc(100%-2rem)] max-w-xl max-h-[90dvh] overflow-auto bg-white text-ink p-4 sm:p-6 backdrop:bg-ink/50">
    <h2 className="text-base">Configure product</h2>
    <p className="text-sm mt-1 break-words">{item.product_name} {item.gift_variation}</p>
    <p className="text-xs mt-3 text-ink-70">This quote only. Enter changes per unit in {currency}. Price changes apply to every tier. Use a minus sign to remove an included charge.</p>
    {optionFields.map(key => <div key={key} className="grid grid-cols-2 sm:grid-cols-[2fr_1fr_1fr] gap-2 mt-3 text-xs">
      <label className="col-span-2 sm:col-span-1 min-w-0">{labels[key]}
        <input className="input mt-1" maxLength={50} placeholder={examples[key]} value={options[key]?.label ?? ''}
          onChange={e=>update(key,'label',e.target.value)} />
      </label>
      {['price','cost'].map(field => <label key={field} className="min-w-0">
        {field === 'price' ? 'Price change' : 'Internal cost ±'}
        <input type="number" step="any" className="input mt-1" placeholder="0.00"
          aria-label={labels[key]+' '+field} value={options[key]?.[field] ?? ''}
          onChange={e=>update(key,field,e.target.value)} />
      </label>)}
    </div>)}
    <div className="my-4 p-3 bg-ivory text-sm space-y-1">
      {tiers?.map((tier,i)=><div key={i} className="flex justify-between gap-2">
        <span>{tier.quantity} {item.product_unit || 'pcs'}</span>
        <strong>{Number(tier.price ?? tier.price_hkd) > 0
          ? currency + ' ' + Number(tier.price ?? tier.price_hkd).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:6}) + ' / unit'
          : 'Price required'}</strong>
      </div>)}
      <p className="text-xs text-ink-70">{item.quote_cost_breaks ? 'See each quantity’s BOM cost and margin on the quotation after applying.' : cost == null ? 'Base cost unavailable · margin unknown' : 'Internal unit cost before tooling · '+currency+' '+cost.toFixed(2)}</p>
    </div>
    {!item.gift_pair && <><label className="text-sm block">Variations of this product
      <select className="input mt-1" value={alternatives?'one':'all'} onChange={e=>setAlternatives(e.target.value==='one')}>
        <option value="all">Order together · include all in PI</option>
        <option value="one">Alternatives · choose one for PI</option>
      </select>
    </label>
    <p className="text-xs mt-2 text-ink-70">Apply updates this line. Add as variation keeps the original and adds the new option. Save Changes on the quotation to keep your edits.</p></>}
    {(error || issue) && <p className="text-sm text-red-700 mt-2" role="alert">{issue || error}</p>}
    <div className="flex flex-wrap justify-end mt-4 gap-2">
      <button type="button" className="btn-secondary text-xs" onClick={close}>Cancel</button>
      {!item.gift_pair && <button type="button" className="btn-secondary text-xs" disabled={!!issue} onClick={()=>apply(true)}>+ Add as variation</button>}
      <button type="button" className="btn-primary text-xs" disabled={!!issue} onClick={()=>apply(false)}>Apply</button>
    </div>
  </dialog>
}
