import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, X } from 'lucide-react'
import { collection, doc, onSnapshot, query, runTransaction, where } from 'firebase/firestore'
import useOcToday from '../hooks/useOcToday'
import { formatOcDate } from '../ocTime'
import { db } from '../firebase'
import { announcementState, categories, destinations, visibleUpdates } from './portalUpdateState.js'

const Updates = createContext(null)
const dateLabel = date => formatOcDate(date, {day:'numeric', month:'short', year:'numeric'})

export function UpdateArticle({ item, close, preview }) {
  const date = item.effective_date ? new Date(item.effective_date) : item.published_at?.toDate() || new Date()
  return <article className="py-6 border-b border-ivory-dark break-words">
    <div className="flex flex-wrap gap-2 items-center text-xs text-ink-60">
      <span className="rounded-full bg-ivory px-3 py-1 text-bronze">{categories[item.category]}</span>
      {item.effective_date ? 'Effective ' : 'Published '}{dateLabel(date)}
    </div>
    <h3 className="text-xl mt-3 mb-2 normal-case tracking-normal">{item.title}</h3>
    <p className="text-sm leading-relaxed whitespace-pre-line">{item.body}</p>
    {item.links?.filter(l => Object.hasOwn(destinations,l.url)).map(link =>
      <div key={link.url} className="mt-3 text-sm underline underline-offset-4">
        {preview ? link.label : <Link to={link.url} onClick={close}>{link.label}</Link>}
      </div>)}
  </article>
}

export function PortalUpdates({ uid, profile, lanes, children }) {
  const [rows,setRows] = useState(null)
  const [opened,setOpened] = useState(false)
  const [error,setError] = useState(false)
  const [seenError,setSeenError] = useState(false)
  const dialog = useRef(null)
  const storage = 'portal-pin:' + uid
  const [dismissed,setDismissed] = useState(() => {
    try { return localStorage.getItem(storage) } catch { return null }
  })
  useEffect(() => onSnapshot(query(collection(db,'portal_updates'),where('status','==','published'),where('audience','in',['all','figurine','corporate'])),
    {includeMetadataChanges:true}, snap => {
      if (snap.metadata.fromCache) return
      setRows(snap.docs.map(d => ({...d.data(),id:d.id})))
      setError(false)
    }, () => { setRows([]); setError(true) }), [])
  const today = useOcToday()
  const items = visibleUpdates(rows || [], lanes, today)
  const {unread,key,banner} = announcementState(items,profile.last_seen_update_at,dismissed)
  function dismiss() {
    setDismissed(key)
    try { localStorage.setItem(storage,key) } catch { /* session only */ }
  }
  function open() {
    dialog.current.showModal()
    setSeenError(false)
    setOpened(true)
  }
  const latest = items[0]?.published_at
  useEffect(() => {
    if (!opened || !unread || !latest) return
    let active = true
    runTransaction(db,async tx => {
        const ref = doc(db,'users',uid)
        const current = (await tx.get(ref)).data()
        if (announcementState([{published_at:latest}],current.last_seen_update_at).unread)
          tx.update(ref,{ last_seen_update_at: latest })
      }).catch(() => { if (active) setSeenError(true) })
    return () => { active = false }
  }, [opened, unread, latest, uid])
  const close = () => dialog.current.close()
  return <Updates.Provider value={{open,unread,banner,dismiss}}>
    {children}
    <dialog ref={dialog} onClose={()=>setOpened(false)} aria-labelledby="updates-title" className="m-0 ml-auto h-dvh max-h-full w-full max-w-md bg-white text-ink px-6 backdrop:bg-ink/30 overscroll-contain">
      <div className="sticky top-0 bg-white flex items-center justify-between py-4 border-b border-ivory-dark">
        <h2 id="updates-title" className="text-xl">Portal Updates</h2>
        <button aria-label="Close updates" className="p-3" onClick={close}><X size={18}/></button>
      </div>
      {seenError && <p role="alert">Could not mark as read. Reopen to retry.</p>}
      {error ? <p role="alert">Updates unavailable. Reload to retry.</p> :
        !rows ? <p className="py-6">Loading updates…</p> : !items.length ? <p className="py-6">No updates yet.</p> :
        items.map(item => <UpdateArticle key={item.id} item={item} close={close}/>)}
    </dialog>
  </Updates.Provider>
}

export function UpdatesButton() {
  const state = useContext(Updates)
  if (!state) return null
  return <button className="relative flex gap-2 items-center min-h-[44px] px-2" aria-haspopup="dialog"
    aria-label={state.unread ? 'Updates, unread' : 'Updates'} onClick={state.open}>
    <Bell size={17}/><span className="hidden sm:inline">Updates</span>
    {state.unread && <span className="absolute top-2 right-0 rounded-full w-2 h-2 bg-ivory"/>}
  </button>
}

export function PinnedUpdate() {
  const state = useContext(Updates)
  if (!state?.banner) return null
  return <aside className="-mt-6 mb-6 flex items-center gap-2 text-sm text-ink">
    <button className="flex-1 min-w-0 text-left py-3 break-words" onClick={state.open}>
      <span className="text-bronze mr-3">Updates →</span>{state.banner.title}
    </button>
    <button aria-label="Dismiss announcement" className="p-3" onClick={state.dismiss}><X size={16}/></button>
  </aside>
}
