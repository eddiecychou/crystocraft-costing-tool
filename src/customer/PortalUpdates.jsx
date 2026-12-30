import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { collection, doc, onSnapshot, query, runTransaction, where } from 'firebase/firestore'
import useOcToday from '../hooks/useOcToday'
import { formatOcDate } from '../ocTime'
import { db } from '../firebase'
import { announcementState, categories, destinations, isNewer, visibleUpdates } from './portalUpdateState.js'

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
  const {unreadCount,key,pins} = announcementState(items,profile.last_seen_update_at,dismissed)
  function dismiss() {
    setDismissed(key)
    try { localStorage.setItem(storage,key) } catch { /* session only */ }
  }
  function open(id) {
    const panel = dialog.current
    panel.showModal()
    // The bell opens at the top. A banner links to the article being previewed.
    const index = items.findIndex(item => item.id === id)
    const article = panel.querySelectorAll('article')[index]
    panel.scrollTop = article ? article.offsetTop - panel.firstElementChild.offsetHeight : 0
    setSeenError(false)
    setOpened(true)
  }
  const latest = items[0]?.published_at
  useEffect(() => {
    if (!opened || !unreadCount || !latest) return
    let active = true
    runTransaction(db,async tx => {
        const ref = doc(db,'users',uid)
        const current = (await tx.get(ref)).data()
        if (isNewer(latest, current.last_seen_update_at))
          tx.update(ref,{ last_seen_update_at: latest })
      }).catch(() => { if (active) setSeenError(true) })
    return () => { active = false }
  }, [opened, unreadCount, latest, uid])
  const close = () => dialog.current.close()
  return <Updates.Provider value={{open,unreadCount,pins,key,dismiss}}>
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
  const count = state.unreadCount
  return <button className="buyer-updates-button flex gap-2 items-center min-h-[44px] px-2" aria-haspopup="dialog"
    aria-label={count ? `Updates, ${count} unread` : 'Updates'} onClick={() => state.open()}>
    <Bell size={17}/><span className="hidden sm:inline">Updates</span>
    {count > 0 && <span aria-hidden="true" className="buyer-unread">{count > 99 ? '99+' : count}</span>}
  </button>
}

export function PinnedUpdate() {
  const state = useContext(Updates)
  if (!state?.pins.length) return null
  return <AnnouncementStrip key={state.key} pins={state.pins} open={state.open} dismiss={state.dismiss} />
}

function AnnouncementStrip({ pins, open, dismiss }) {
  const [selected, setSelected] = useState(null)
  const touch = useRef(null)
  const index = Math.max(0, pins.findIndex(pin => pin.id === selected))
  const current = pins[index]
  const multiple = pins.length > 1

  function move(step) {
    setSelected(pins[(index + step + pins.length) % pins.length].id)
  }

  function endSwipe(event) {
    const start = touch.current
    touch.current = null
    if (!start || event.touches.length || !multiple) return
    const { clientX, clientY } = event.changedTouches[0]
    const dx = clientX - start.clientX
    if (Math.abs(dx) < 36 || Math.abs(dx) <= Math.abs(clientY - start.clientY) * 1.5) return
    // Once the browser has claimed the gesture it already suppresses the tap.
    if (event.cancelable) event.preventDefault()
    move(dx < 0 ? 1 : -1)
  }

  return <aside aria-label="Pinned announcements" className="buyer-announcements -mt-6 mb-6 flex items-center text-sm text-ink"
    onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null }}
    onTouchCancel={() => { touch.current = null }}
    onTouchEnd={endSwipe}>
    <button className="buyer-announcement-title flex-1 min-w-0 text-left" aria-haspopup="dialog"
      onClick={() => open(current.id)} title={current.title}>
      <span className="hidden sm:inline mr-3 text-bronze">Updates →</span>
      <span aria-live="polite" aria-atomic="true">{current.title}</span>
    </button>
    {multiple && <>
      <button aria-label="Previous announcement" onClick={() => move(-1)}><ChevronLeft size={17}/></button>
      <span className="buyer-position">{index + 1}/{pins.length}</span>
      <button aria-label="Next announcement" onClick={() => move(1)}><ChevronRight size={17}/></button>
    </>}
    <button aria-label="Dismiss announcement" onClick={dismiss}><X size={16}/></button>
  </aside>
}
