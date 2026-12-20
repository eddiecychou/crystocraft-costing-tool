import { useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, getDocsFromServer, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { MAX_VERSIONS, validGroupId, validGroup } from '../domain/corporateGroup'
import { visibleCorporate } from '../domain/corporatePublication'
import { saveCorporateGroup } from '../corporateGroupSave'

const blank = () => ({ id: '', label: '' })

export default function CorporateGroupEditor({ product, onSaved }) {
  const [choices, setChoices] = useState(null)
  const [rows, setRows] = useState([])
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const current = product.portal_group
  if (!current && (!product.category || !visibleCorporate(product))) return null
  if (current && !validGroup(current, product.id)) return <p role="alert">Invalid portal versions. Check this group before editing.</p>
  const group = { title: title.trim(), ids: rows.map(r => r.id), labels: rows.map(r => r.label.trim()) }

  async function act(action) {
    setBusy(true)
    setError('')
    try { await action() }
    catch (err) { setError(err.message || 'Unable to update versions. Please retry.') }
    finally { setBusy(false) }
  }

  async function edit() {
    const snapshot = await getDocsFromServer(query(collection(db, 'products'), where('category', '==', product.category)))
    setChoices(snapshot.docs.map(d => ({ ...d.data(), id: d.id }))
      .filter(p => p.id !== product.id && (!p.portal_group || current?.ids.includes(p.id)) &&
        visibleCorporate(p) && validGroupId(p.id))
      .sort((a,b) => (a.name || '').localeCompare(b.name || '')))
    setTitle(current?.title || product.name || '')
    setRows(current ? current.ids.map((id,i) => ({ id, label: current.labels[i] })) : [{ id: product.id, label: '' }, blank()])
  }

  async function save(next) {
    await saveCorporateGroup(db, product, choices, next)
    onSaved(next)
    setChoices(null)
  }

  function change(index, patch) {
    setRows(rows.map((r,i) => i === index ? { ...r, ...patch } : r))
  }

  return <section className="card p-5 mb-4 space-y-3 text-sm">
    <h2 className="text-ink">Portal versions</h2>
    <p className="text-xs text-ink-60">One card for up to {MAX_VERSIONS} products in this category. The first supplies the cover photo. Each keeps its own photos, quantity breaks and buyer prices. Changes appear immediately.</p>
    {choices === null ? <>
      {current && <>
        <p className="font-medium">{current.title}</p>
        {current.ids.map((id,i) => <Link className="block text-brand-600" key={id} to={'/products/'+id}>
          {i+1}. {current.labels[i]} {id === product.id ? '(this product)' : '→'}
        </Link>)}
      </>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => act(edit)}>
          {current ? 'Edit versions' : 'Link another version'}
        </button>
        {current && <button type="button" className="btn-secondary" disabled={busy} onClick={() => {
          if (window.confirm('Show all versions as separate cards? Prices and records will stay unchanged.')) act(() => save(null))
        }}>Separate listings</button>}
      </div>
    </> : <form onSubmit={e => { e.preventDefault(); if (!busy && validGroup(group, product.id)) act(() => save(group)) }}>
      <fieldset disabled={busy} className="space-y-3 min-w-0">
        <label className="block">Card title<input className="input w-full" required maxLength={120} value={title}
          onChange={e=>setTitle(e.target.value)} /></label>
        {rows.map((r,i) => <div key={i} className="grid md:grid-cols-2 gap-2 border-t border-ivory-dark pt-3">
          <label className="min-w-0">Product {i+1}
            <select required aria-label={'Product '+(i+1)} className="input w-full" disabled={r.id===product.id}
              value={r.id} onChange={e=>change(i,{id:e.target.value,label:''})}>
              <option value="">Choose a product</option>
              {r.id===product.id ? <option value={product.id}>{product.name}</option> :
                choices.filter(p => p.id===r.id || !group.ids.includes(p.id))
                  .map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>Buyer label {i+1}<input className="input w-full" required maxLength={60} value={r.label}
            onChange={e=>change(i,{label:e.target.value})} /></label>
          <div className="flex gap-4 text-brand-600 text-xs">
            {i>0 && <button type="button" onClick={()=>{const copy=[...rows]; copy.splice(i-1,0,...copy.splice(i,1)); setRows(copy)}}>Move up</button>}
            {rows.length>2 && r.id!==product.id && <button type="button" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>Remove version</button>}
          </div>
        </div>)}
        {rows.length<MAX_VERSIONS && <button type="button" className="text-brand-600" onClick={()=>setRows([...rows,blank()])}>+ Add version</button>}
        <p className="text-xs text-ink-60">Give each product a different buyer label. Removing a version restores its separate card.</p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary" disabled={!validGroup(group,product.id)}>{current ? 'Save versions' : 'Show together'}</button>
          <button type="button" className="btn-secondary" onClick={()=>{setChoices(null); setError('')}}>Cancel</button>
        </div>
      </fieldset>
    </form>}
    {error && <p role="alert" className="text-red-600">{error}</p>}
  </section>
}
