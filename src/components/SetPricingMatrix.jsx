import { useEffect, useState } from 'react'
import { DEFAULT_MARKUP } from '../pricingCore'
import { setPublicationPreview, setTerms } from '../domain/setPublication'
import { portalPublication } from '../domain/corporatePublication'

const money = n => n.toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2})
const qty = n => n.toLocaleString('en-HK')
const number = e => e.target.value === '' ? null : Number(e.target.value)

export function SetPricingMatrix({rows, recipes, editing, patch, groups=[]}) {
  const [group, choose] = useState('')
  const markup = Number(groups.find(g=>g.id===group)?.markup || DEFAULT_MARKUP)
  function terms(i, sets, changes) {
    const recipe = recipes[i]
    patch(i,{terms:[...(recipe.terms || []).filter(t=>t.quantity!==sets),{...setTerms(recipe,sets),...changes}]})
  }
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2 items-center justify-between">
      <p className="text-xs text-ink-70">Per set · Costs in source currency and HKD</p>
      <label className="text-xs flex flex-wrap items-center">Preview prices
        <select className="input ml-2 text-xs max-w-48" value={group} onChange={e=>choose(e.target.value)}>
          <option value="">Standard · {DEFAULT_MARKUP}×</option>
          {groups.map(g=><option key={g.id} value={g.id}>{g.name} · {g.markup}×</option>)}
        </select>
      </label>
    </div>
    <div className="overflow-x-auto border border-ivory-dark" tabIndex="0" role="region" aria-label="Set pricing comparison">
      <table className="text-xs sm:text-sm w-full tabular-nums border-collapse text-left">
        <thead><tr className="bg-ivory">
          <th className="sticky left-0 bg-ivory p-2 sm:p-3 font-medium">Sets</th>
          {rows.map(({label},i)=><th key={i} className="border-l border-ivory-dark p-2 sm:p-3 min-w-[8.5rem] sm:min-w-[15rem] font-medium">
            <div className="break-words">{label}</div>
            {editing ? <select className="input text-xs mt-2 w-full" aria-label={label+' pricing'} value={recipes[i].mode || 'automatic'}
              onChange={e=>patch(i,{mode:e.target.value})}>
              <option value="automatic">Automatic</option><option value="fixed">Fixed HKD</option>
            </select> : <span className="text-xs font-normal text-ink-60">{recipes[i].mode==='fixed'?'Fixed HKD':'Automatic'}</span>}
          </th>)}
        </tr></thead>
        <tbody>{rows[0].prices.map(({sets},j)=><tr key={sets} className="border-t border-ivory-dark align-top">
          <th className="sticky left-0 bg-white p-2 sm:p-3 font-medium">{qty(sets)}</th>
          {rows.map((row,i)=>{
            const p = row.prices[j]
            const t = setTerms(recipes[i],sets)
            const fixed = recipes[i].mode==='fixed'
            const label = row.label+' · '+sets
            const sale = fixed ? t.fixed_hkd : Math.ceil(Number((p.costHKD*markup).toFixed(8)))
            return <td key={i} className="p-2 sm:p-3 border-l border-ivory-dark">
              <div className="flex flex-wrap items-center gap-x-2">
                <span>{Object.entries(p.totals).map(([c,n])=>c+' '+money(n)).join(' + ')}</span>
                {p.estimated && <strong className="text-[11px] text-amber-800 bg-amber-50 px-1">Estimate</strong>}
              </div>
              <div className="text-xs text-ink-60 mt-1">Cost · HKD {money(p.costHKD)}</div>
              {fixed && editing ? <label className="text-xs block mt-2">Fixed HKD
                <input className="input block w-full" type="number" min="0.01" step="0.01" aria-label={label+' fixed HKD'} value={t.fixed_hkd ?? ''}
                  onChange={e=>terms(i,sets,{fixed_hkd:number(e)})}/></label> :
                <div className="font-medium text-brand-700 mt-2">Sell · HKD {sale>0?money(sale):'—'}</div>}
              {editing ? <label className="block text-xs mt-2">Lead days
                <input className="input w-full block" type="number" min="0" step="1" aria-label={label+' lead days'}
                  value={t.lead_time_days ?? ''} onChange={e=>terms(i,sets,{lead_time_days:number(e)})}/></label> :
                <div className="text-xs mt-1 text-ink-70">{t.lead_time_days==null?'Lead time on request':t.lead_time_days+' days'}</div>}
              <details className="mt-2 text-xs text-ink-70">
                <summary className="cursor-pointer">Components</summary>
                {p.items.map((item,k)=><p key={k} className="mt-2">{item.qty} × {item.name} · {item.currency} {money(item.unit*item.qty)}{item.estimated?' (estimate)':''}</p>)}
              </details>
            </td>
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <p className="text-xs text-ink-60">Automatic prices follow buyer markups. Fixed amounts apply to every buyer before currency conversion.</p>
  </div>
}

export function PublishSets({product, draft, parts, rates, groups, disabled, onPublish, message}) {
  const [review, setReview] = useState(null)
  const [accepted, accept] = useState(null)
  const [failure, fail] = useState('')
  useEffect(()=>{
    let live = true
    setReview(null)
    accept(null)
    fail('')
    setPublicationPreview(product,draft,parts,rates,groups)
      .then(result=>{ if(live) setReview(result) })
      .catch(e=>{ if(live) fail(e.message) })
    return ()=>{ live=false }
  },[product,draft,parts,rates,groups])
  const published = portalPublication(product)?.variants
  const current = review && review.fields.prices_signature===product.prices_signature && !!published
  const approved = review && (!review.estimated || accepted===review.request.expected)
  return <div className="space-y-3 border-t border-warm-grey pt-3">
    {failure && <p role="alert">{failure}</p>}
    {published && <details className="text-xs">
      <summary className="cursor-pointer">Last published · standard HKD</summary>
      {published.map(v=><p key={v.label} className="mt-2">{v.label} · {v.tiers.map(t=>
        qty(t.quantity)+' sets at '+(t.fixed_hkd ?? Math.ceil(Number((t.costHKD*DEFAULT_MARKUP).toFixed(8))))+' HKD').join(' / ')}</p>)}
    </details>}
    {!current && review?.estimated && <label className="flex gap-2 items-start text-xs bg-amber-50 text-amber-900 p-3">
      <input type="checkbox" className="mt-0.5" checked={!!approved} disabled={disabled}
        onChange={e=>accept(e.target.checked?review.request.expected:null)}/>
      I have reviewed the estimated supplier breaks and approve these selling prices.
    </label>}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs" role="status">{current?'Published · Up to date':!review?'Check price inputs':
        published?'Out of date · last publication retained':product.prices_published_at?'Draft · previous portal prices retained':'Unpublished set draft'}</p>
      <button type="button" className="btn-primary text-sm" disabled={disabled || !approved || !!current}
        onClick={()=>{if (window.confirm('Publish all set prices together? This replaces the previous portal prices without changing product visibility or saved documents.'))
          onPublish({...review.request,...(review.estimated?{reviewedEstimates:accepted}:{})})}}>Publish prices</button>
    </div>
    {message && <p role="status" className="text-xs">{message}</p>}
  </div>
}
