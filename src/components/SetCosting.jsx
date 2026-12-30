import { useState } from 'react'
import { PublishSets, SetPricingMatrix } from './SetPricingMatrix'
import { withSetTerms, setTerms, pricedSets } from '../domain/setPublication'
import { DEFAULT_MARKUP } from '../pricingCore.js'
import { reviewSets, setRecipe, suggestSets } from '../domain/setCosting.js'

const money = n => n.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const formatQty = n => n.toLocaleString('en-HK')
const cost = p => Object.entries(p.totals).map(([c,v]) => c + ' ' + money(v)).join(' + ')
const quoteLabel = q => [q.notes?.match(/^SET OF \d+/i)?.[0], q.supplier_name,
  q.unit_cost_currency + ' ' + q.unit_cost, q.is_preferred ? 'Preferred' : null].filter(Boolean).join(' · ')

export function SetPrices({ rows, compact = false }) {
  const [quantity, choose] = useState(null)
  const quantities = rows[0].prices.map(p => p.sets)
  const order = quantities.includes(quantity) ? quantity : quantities[0]
  const priced = rows.map(row => ({ ...row, price: row.prices.find(p => p.sets === order) }))
  if (compact) return <div className="mt-1 space-y-1 text-xs tabular-nums">
    <p className="text-ink-60">Draft · {formatQty(order)} sets · per set</p>
    {priced.map(({label, price:p}) => <div key={label} className="flex justify-between gap-2 border-t border-ivory-dark pt-1">
      <span className="text-brand-600 font-medium break-words min-w-0">{label}</span>
      <span className="text-right">{cost(p)}{p.estimated && ' est.'} · HKD {p.fixed ?? p.standardHKD}{p.fixed && ' fixed'}</span>
    </div>)}
    <p className="text-ink-60">Cost · standard {DEFAULT_MARKUP}× or fixed price</p>
  </div>
  return <div className="text-sm space-y-3">
    <div className="flex flex-wrap gap-2 items-center">
      <span className="text-xs text-ink-60">Order size</span>
      {quantities.map(n => <button key={n} type="button" aria-pressed={order === n}
        className={order === n ? 'tag-active' : 'tag-clickable'} onClick={()=>choose(n)}>{formatQty(n)} sets</button>)}
    </div>
    <div className="grid sm:grid-cols-2 gap-3">
      {priced.map(({label, price:p}) => <div key={label} className="border border-ivory-dark p-3 min-w-0 tabular-nums">
        <h3 className="font-medium text-brand-600 break-words">{label}</h3>
        <div className="text-lg font-medium mt-1">{cost(p)} <span className="text-xs text-ink-60">/ set{p.estimated && ' · est.'}</span></div>
        <p className="text-xs text-ink-70">HKD {money(p.costHKD)} cost · HKD {p.standardHKD} at {DEFAULT_MARKUP}×</p>
        <ul className="text-xs mt-2">{p.items.map((line,i) => <li key={i} className="border-t border-ivory-dark py-2">
          <span className="break-words">{line.qty} × {line.name}{line.option && <strong> · {line.option}</strong>}</span>
          <div className="text-ink-60 mt-0.5">{formatQty(line.pieces)} units at {line.currency} {line.unit}{line.estimated && ' est.'}</div>
        </li>)}</ul>
      </div>)}
    </div>
    <p className="text-xs text-ink-60">Cost detail before selling overrides. Estimates use the preceding supplier break. Confirm intermediate prices before quoting.</p>
  </div>
}

export function SetEditor({ initial, product, parts, tiers, rates, onSave, onClear, disabled, groups, publishDisabled, onPublish, publishMessage }) {
  const [draft, setDraft] = useState(() => initial || withSetTerms(suggestSets(product, parts, tiers),tiers))
  const [breaks, setBreaks] = useState(draft.quantities.join(', '))
  const [editing, edit] = useState(!initial && draft.variants.length > 0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const rows = (!editing && initial ? initial : draft).variants
  const quantities = breaks.split(',').map(v => /^\d+$/.test(v.trim()) ? Number(v) : NaN)
  let preview, error, sellingError
  function forSave() {
    return {quantities, variants:rows.map((r,i)=>({
      label:preview[i].label, lines:r.lines.filter(l=>l.qty!==0), mode:r.mode || 'automatic',
      terms:quantities.map(q=>({...setTerms(r,q),...(r.mode==='fixed'?{}:{fixed_hkd:null})})),
    }))}
  }
  if (rows.length) {
    try { preview = reviewSets({variants:rows, quantities},parts,rates) }
    catch (e) { error = e.message }
  }
  if (preview) {
    try { pricedSets(forSave(),parts,rates) } catch (e) { sellingError=e.message }
  }
  function replace(variants) { setDraft({ ...draft, variants }); setMessage('') }
  function patch(i, changes) { replace(rows.map((r,j)=> i===j ? {...r,...changes} : r)) }
  function lineChange(i, part, changes) {
    const lines = rows[i].lines
    const old = rows[i].lines.find(l=>l.part === part.id) || {part:part.id,qty:0,quote:''}
    const next = { ...old,...changes }
    patch(i, {lines:lines.includes(old) ? lines.map(l=>l===old ? next : l) : [...lines,next]})
  }
  async function save(clear) {
    if (busy || disabled) return
    setBusy(true)
    try {
      if (clear) await onClear()
      else await onSave(forSave())
      edit(false)
      setMessage(clear ? 'Draft removed.' : 'Draft saved. Portal prices unchanged.')
    } catch (e) { setMessage(e.message || 'Could not save. Reload to check the latest draft.') }
    finally { setBusy(false) }
  }
  function add() {
    replace([...rows, setRecipe('',parts)])
    edit(true)
  }
  return <section className="card p-4 sm:p-5 mb-4 space-y-3 text-sm" id="set-variations">
    <div className="flex justify-between gap-3 items-center">
      <h2 className="text-ink">Set variations</h2>
      {!editing && <button type="button" className="btn-secondary text-xs" onClick={rows.length ? ()=>{if(initial) setDraft(initial);edit(true)} : add}>
        {rows.length ? 'Edit sets' : '+ Add variation'}</button>}
    </div>
    {!rows.length && <p className="text-xs text-ink-60">Choose the components, quantities and supplier quotes for each set on this product.</p>}
    {editing && <fieldset disabled={busy || disabled} className="space-y-3 min-w-0">
      {!initial && <p className="text-xs text-amber-800">Unsaved draft. Check each quantity and quote before saving.</p>}
      <label className="block text-xs">Order quantities in sets, separated by commas
        <input className="input w-full mt-1" value={breaks} placeholder="500, 1000, 3000" onChange={e=>{setBreaks(e.target.value);setMessage('')}} />
      </label>
      {rows.map((row,i) => <div key={i} className="bg-ivory border border-ivory-dark p-3 space-y-2">
        <div className="flex gap-2 items-center">
          <input className="input min-w-0 flex-1" aria-label={'Variation '+(i+1)} maxLength={60}
            placeholder="Set of 2" value={row.label} onChange={e=>patch(i,{label:e.target.value})} />
          {rows.length>1 && <button type="button" className="text-xs text-brand-600" onClick={()=>replace(rows.filter((_,k)=>k!==i))}>Remove</button>}
        </div>
        {parts.map(part => {
          const line = row.lines.find(l=>l.part===part.id)
          const label = (row.label || 'Variation '+(i+1))+' · '+part.name
          return <div key={part.id} className="text-xs space-y-1">
            <p className="break-words">{part.name}</p>
            <div className="flex items-center gap-2">
              <input aria-label={label+' quantity'} className="input w-20" type="number" min="0" step="1"
                value={line?.qty ?? 0} onChange={e=>lineChange(i,part,{qty:e.target.value===''?'':Number(e.target.value)})}/>
              <select className="input min-w-0 flex-1" aria-label={label+' quote'} value={line?.quote || ''}
                onChange={e=>lineChange(i,part,{quote:e.target.value})}>
                <option value="">Choose quote</option>
                {part.quotes.map(q=><option key={q.id} value={q.id}>{quoteLabel(q)} · {q.id.slice(-5)}</option>)}
              </select>
            </div>
          </div>
        })}
        {row.lines.some(l=>!parts.some(p=>p.id===l.part)) &&
          <button type="button" className="btn-secondary text-xs" onClick={()=>patch(i,{lines:row.lines.filter(l=>parts.some(p=>p.id===l.part))})}>Remove missing components</button>}
      </div>)}
      <div className="flex items-center flex-wrap gap-2">
        {rows.length<12 && <button type="button" className="btn-secondary text-xs" onClick={add}>+ Add variation</button>}
        <span className="text-ink-60 text-xs">Use 0 to omit a component.</span>
      </div>
    </fieldset>}
    {error && <p role="alert" className="text-amber-800 text-xs">
      {initial && !editing && product.prices_published_at && 'Out of date · Previous portal prices retained. '}{error}
    </p>}
    {preview && <fieldset className="min-w-0" disabled={busy || disabled}>
      <SetPricingMatrix rows={preview} recipes={rows} editing={editing} patch={patch} groups={groups}/>
    </fieldset>}
    {sellingError && <p role="alert" className="text-xs text-amber-800">{sellingError}</p>}
    {initial && !editing && preview && onPublish && <PublishSets {...{product,parts,rates,groups,onPublish}}
      disabled={disabled || publishDisabled || !!sellingError} draft={initial} message={publishMessage}/>}
    {preview && <details><summary className="text-xs cursor-pointer">Supplier quantities and break details</summary>
      <div className="mt-3"><SetPrices rows={preview} /></div></details>}
    {editing && <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-primary text-sm" disabled={!preview || !!sellingError || busy || disabled} onClick={()=>save(false)}>Save set draft</button>
      {initial && <><button type="button" disabled={busy} onClick={()=>{setDraft(initial);setBreaks(initial.quantities.join(', '));edit(false);setMessage('')}}>Cancel</button>
        <button type="button" disabled={busy || disabled} className="text-xs text-brand-600 ml-auto"
          onClick={()=>{if(window.confirm('Remove the internal set draft? The base BOM and supplier quotes will stay.')) save(true)}}>Remove draft</button></>}
    </div>}
    {message && <p role="status" className="text-xs">{message}</p>}
  </section>
}
