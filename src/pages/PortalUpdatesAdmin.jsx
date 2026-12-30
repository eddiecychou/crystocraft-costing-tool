import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { UpdateArticle } from '../customer/PortalUpdates'
import useOcToday from '../hooks/useOcToday'
import { formatOcDate, ocDateOnly } from '../ocTime'
import { categories, audiences, destinations, displayStatus } from '../customer/portalUpdateState.js'

const blank = { title:'', body:'', category:'notice', audience:'all', effective_date:'', expiry_date:'', pinned:false, links:[], status:'draft' }
const options = map => Object.entries(map).map(([value,label]) => <option key={value} value={value}>{label}</option>)

export default function PortalUpdatesAdmin() {
  const today = useOcToday()
  const [rows,setRows] = useState(null)
  const [filter,setFilter] = useState('')
  const [item,setItem] = useState(null)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  useEffect(() => onSnapshot(collection(db,'portal_updates'), { includeMetadataChanges:true }, snap => {
    if (snap.metadata.fromCache) return
    setRows(snap.docs.map(d => ({...blank,...d.data(),id:d.id}))
      .sort((a,b) => (b.updated_at?.toMillis() || 0) - (a.updated_at?.toMillis() || 0)))
  }, () => setMessage('Unable to load updates. Please reload.')), [])
  function edit(row) { setItem(row); setMessage('') }
  function change(values) { setItem({...item,...values}) }
  async function save(event) {
    event.preventDefault()
    const status = event.nativeEvent.submitter?.value
    if (busy || !status) return
    if (!item.title.trim() || !item.body.trim()) return setMessage('Enter a title and message.')
    if (status !== 'archived' && item.expiry_date) {
      if (item.effective_date && item.expiry_date < item.effective_date)
        return setMessage('Expiry cannot be before the effective date.')
      if (status === 'published' && item.expiry_date < ocDateOnly(new Date()))
        return setMessage('Choose today or a later expiry date, or clear it to keep the notice visible.')
    }
    if (status === 'published' && !window.confirm('Publish to ' + audiences[item.audience] + ' now? Check for internal costs and supplier names.')) return
    setBusy(true)
    try {
      const ref = item.id ? doc(db,'portal_updates',item.id) : doc(collection(db,'portal_updates'))
      const uid = auth.currentUser.uid
      await runTransaction(db,async tx => {
        if (item.id && !(await tx.get(ref)).data()?.updated_at?.isEqual(item.updated_at))
          throw Error('Changed by another editor. Reopen the update before saving.')
        tx.set(ref,{
          title:item.title.trim(), body:item.body.trim(), category:item.category, audience:item.audience,
          effective_date:item.effective_date, expiry_date:item.expiry_date, pinned:item.pinned, status, links:item.links,
          created_by:item.created_by || uid, created_at:item.created_at || serverTimestamp(),
          updated_by:uid, updated_at:serverTimestamp(),
          published_at:status === 'published' ? item.published_at || serverTimestamp() : null,
        })
      })
      setItem(null); setFilter(''); setMessage('Update saved.')
    } catch (err) {
      setMessage(err.message.startsWith('Changed by') ? err.message : 'Unable to save. Check your connection and try again.')
    } finally { setBusy(false) }
  }
  const filtered = rows?.filter(row => !filter || displayStatus(row, today) === filter)
  const expired = item && displayStatus(item, today) === 'expired'
  return <section className="p-4 md:p-6 max-w-5xl">
    <div className="flex gap-3 items-center flex-wrap mb-5">
      <h2 className="mr-auto">Portal Updates</h2>
      {rows && !item && <>
        <select className="input max-w-40" aria-label="Filter status" value={filter} onChange={e=>setFilter(e.target.value)}>
          {options({'':'All statuses',draft:'Draft',published:'Published',expired:'Expired',archived:'Archived'})}
        </select>
        <button className="btn-primary" onClick={()=>edit(blank)}>New update</button>
      </>}
    </div>
    <p role="status">{message}</p>
    {!rows ? <p>{message ? '' : 'Loading updates…'}</p> : item ? <form onSubmit={save} className="grid md:grid-cols-2 gap-5">
      <fieldset disabled={busy} className="space-y-4 min-w-0">
        <label className="block">Title<input className="input" required maxLength={100} value={item.title} onChange={e=>change({title:e.target.value})}/></label>
        <label className="block">Message<textarea className="input" rows={5} required maxLength={1500} value={item.body} onChange={e=>change({body:e.target.value})}/></label>
        <p className="text-xs">Buyer-facing text only. Omit supplier names and internal costs.</p>
        <div className="grid sm:grid-cols-2 gap-2">
          <label>Category<select className="input" value={item.category} onChange={e=>change({category:e.target.value})}>{options(categories)}</select></label>
          <label>Audience<select className="input" value={item.audience} onChange={e=>change({audience:e.target.value})}>{options(audiences)}</select></label>
        </div>
        <label className="block">Effective date (optional, does not delay publication)<input className="input" type="date" value={item.effective_date} onChange={e=>change({effective_date:e.target.value})}/></label>
        <label className="block">Expiry date (optional)
          <input className="input" type="date" aria-describedby="expiry-help" value={item.expiry_date}
            onChange={e=>change({expiry_date:e.target.value})}/>
        </label>
        <p id="expiry-help" className="text-sm text-ink-60">
          {expired ? 'Expired. Choose a later date or clear the field to show this notice again.' :
            item.expiry_date ? 'Last day visible: ' + formatOcDate(item.expiry_date, {day:'numeric',month:'long',year:'numeric'}) + ' (Hong Kong time).' :
              'Leave blank to keep the notice visible until archived.'}
        </p>
        <label className="block"><input type="checkbox" checked={item.pinned} onChange={e=>change({pinned:e.target.checked})}/> Pin to homepage</label>
        <fieldset><legend>Portal links · up to two</legend>
          {Object.entries(destinations).map(([url,label])=>{
            const checked = item.links.some(l=>l.url===url)
            return <label className="block py-1" key={url}><input type="checkbox" checked={checked} disabled={!checked && item.links.length>=2}
              onChange={()=>change({links:checked ? item.links.filter(l=>l.url!==url) : [...item.links,{url,label}]})}/> {label}</label>
          })}
        </fieldset>
        <div className="flex gap-2 flex-wrap">
          {item.status !== 'published' && <button className="btn-secondary" value="draft">Save draft</button>}
          <button className="btn-primary" value="published">{item.status==='published'?'Save changes':'Publish'}</button>
          {item.id && item.status!=='archived' && <button className="btn-secondary" value="archived">Archive</button>}
          <button type="button" onClick={()=>edit(null)}>Cancel</button>
        </div>
      </fieldset>
      <div className="bg-white self-start p-6 min-w-0"><h2>Customer preview</h2><UpdateArticle item={item} preview/></div>
    </form> : <div className="bg-white">
      {filtered.map(r=><button key={r.id} onClick={()=>edit(r)}
        className="block text-left w-full p-4 border-b border-ivory-dark hover:bg-ivory break-words">
        <span className="block text-xs uppercase text-ink-60">{displayStatus(r, today)} · {audiences[r.audience]} {r.pinned && displayStatus(r, today) === 'published' && '· Pinned'}</span>
        {r.expiry_date && <span className="block text-xs text-ink-60">Expiry · {formatOcDate(r.expiry_date)} HKT</span>}
        {r.title}
      </button>)}
      {!filtered.length && <p className="p-4">No updates yet.</p>}
    </div>}
  </section>
}
