import { useState, useEffect, useMemo } from 'react'
import { getDocFromServer } from 'firebase/firestore'
import { withSetTerms, setTerms } from '../domain/setPublication'
import { readDraft, setSources, saveSetDraft } from '../setCostingStore'
import { db } from '../firebase'
import { loadConfiguredExchangeRates } from '../configuredExchangeRates'
import { reviewSets } from '../domain/setCosting'
import { SetEditor, SetPrices } from './SetCosting'

export function SetSummary({ product, compact }) {
  const [state, update] = useState(null)
  const key = product.id + '/' + product.set_costing_revision
  useEffect(() => {
    let live = true
    async function load() {
      const draft = await readDraft(db, product)
      const [parts, {rates}] = await Promise.all([setSources(db, product.id,draft,getDocFromServer), loadConfiguredExchangeRates()])
      const rows = reviewSets(draft,parts,rates)
      rows.forEach((row,i)=>{
        const v = draft.variants[i]
        if (v.mode==='fixed') for (const p of row.prices) p.fixed=setTerms(v,p.sets).fixed_hkd
      })
      if (live) update({key, rows})
    }
    load().catch(()=>{ if (live) update({key, error:true}) })
    return ()=>{ live=false }
  },[key])
  if (state?.key !== key) return <p className="text-xs">Loading set costs…</p>
  if (state.error) return <p className="text-xs text-amber-800">Set costs unavailable. Check Manage Pricing.</p>
  return <SetPrices compact={compact} rows={state.rows}/>
}

export function ProductSetEditor({ product, parts, rates, tiers, disabled, onSaved, ...publication }) {
  const [initial, setInitial] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(()=>{
    if (!product.set_costing_revision) return
    let live = true
    readDraft(db, product).then(draft=>{ if(live) setInitial(draft) }).catch(()=>{ if(live) setFailed(true) })
    return ()=>{ live=false }
  },[product.id,product.set_costing_revision])

  const prepared = useMemo(()=>initial && withSetTerms(initial,tiers),[initial,tiers])
  async function save(draft) {
    onSaved(await saveSetDraft(db, product, draft, parts, rates))
  }
  if (failed) return <p role="alert">Could not load set variations. Reload to retry.</p>
  if (product.set_costing_revision && !initial) return <p>Loading set variations…</p>
  return <SetEditor initial={prepared} {...publication} {...{product,parts,rates,tiers,disabled}} onSave={save} onClear={()=>save(null)}/>
}
