import { formatOcTime } from '../ocTime.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { commitUploadedQuote, commitQuoteDocument, loadQuoteDocument, documentVersion, recoveryData, restoreDocument } from '../quoteDocument'

function useLeaveWarning(active) {
  useEffect(() => {
    if (!active) return
    const confirmLeave = () => window.confirm('Leave this quotation with unsaved changes?')
    const unload = e => { e.preventDefault(); e.returnValue = '' }
    const click = e => {
      const link = e.target.closest?.('a[href]')
      if (!link || link.target || link.download || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      if (link.origin === location.origin && link.href !== location.href && !confirmLeave()) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    // BrowserRouter listens to popstate. On cancellation, restore the original
    // history entry before the router can replace the editor.
    const index = window.history.state?.idx
    let restoring = false
    const back = e => {
      if (restoring) { restoring = false; e.stopImmediatePropagation(); return }
      const delta = index - e.state?.idx
      if (delta && !confirmLeave()) {
        e.stopImmediatePropagation()
        restoring = true
        window.history.go(delta)
      }
    }
    window.addEventListener('beforeunload', unload)
    window.addEventListener('popstate', back, true)
    document.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('beforeunload', unload)
      window.removeEventListener('popstate', back, true)
      document.removeEventListener('click', click, true)
    }
  }, [active])
}

const prefix = 'oc:quote-draft:v1:'
const lifetime = 7 * 86400000
function findDrafts(scope) {
  const results = []
  for (const key of Object.keys(localStorage).filter(k => k.startsWith(prefix))) {
    try {
      const raw = localStorage.getItem(key)
      const row = JSON.parse(raw)
      if (Date.now() - row.time > lifetime) localStorage.removeItem(key)
      else if (key.startsWith(scope) && row.version && Array.isArray(row.items)) results.push({ ...row, raw, key })
    } catch { /* Ignore an unreadable entry without removing another tab's work. */ }
  }
  return results.sort((a,b) => b.time - a.time)
}

export default function useQuoteDraft(id, uid) {
  const scope = uid && prefix + JSON.stringify([uid, id]) + ':'
  const [key] = useState(() => scope && scope + crypto.randomUUID())
  const [base, setBase] = useState(null)
  const [draft, setDraft] = useState(null)
  const [savedAt, setSavedAt] = useState('')
  const [recoveries, setRecoveries] = useState([])
  const [version, setVersion] = useState('')
  const [conflict, setConflict] = useState(false)
  const [error, setError] = useState('')
  const [localError, setLocalError] = useState(false)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const restored = useRef(null)
  const dirty = !!draft
  useLeaveWarning(dirty)

  useEffect(() => {
    let active = true
    loadQuoteDocument(id).then(async loaded => {
      if (scope && loaded.quote.quote_type !== 'uploaded') {
        const token = await documentVersion(loaded)
        if (!active) return
        setVersion(token)
        try { setRecoveries(findDrafts(scope)) } catch { setLocalError(true) }
      }
      if (active) setBase(loaded)
    }).catch(() => { if (active) setError('Could not load the full quotation. Check your connection and reload.') })
    return () => { active = false }
  }, [id, scope])

  useLayoutEffect(() => {
    // Staged File objects and private attachment URLs stay in this tab.
    if (!key || !draft || base.quote.quote_type === 'uploaded') return
    try {
      localStorage.setItem(key, JSON.stringify({ ...recoveryData(draft, base), version, time: Date.now() }))
      if (restored.current) {
        forget(restored.current)
        restored.current = null
      }
      setLocalError(false)
    } catch { setLocalError(true) }
  }, [base, draft, key, version])

  function forget(entry) {
    // Do not delete a newer draft written in the originating tab.
    if (localStorage.getItem(entry.key) === entry.raw) localStorage.removeItem(entry.key)
    setRecoveries(list => list.filter(r => r !== entry))
  }
  function recover(entry) {
    restored.current = entry
    setVersion(entry.version)
    setConflict(entry.version !== version)
    setDraft(restoreDocument(base, entry))
    setError('')
  }
  function edit(change) {
    if (pending.current) return
    setDraft(prev => change(prev || base))
  }
  async function finish(save) {
    if (!draft || pending.current || (save && conflict)) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      if (save) {
        if (base.quote.quote_type === 'uploaded') await commitUploadedQuote(base.quote, draft.quote, draft.files)
        else await commitQuoteDocument(base, draft)
      }
      const loaded = await loadQuoteDocument(id)
      const token = await documentVersion(loaded)
      try {
        if (key) localStorage.removeItem(key)
        if (restored.current) forget(restored.current)
      } catch { setLocalError(true) }
      restored.current = null
      setVersion(token)
      setBase(loaded)
      setConflict(false)
      setDraft(null)
      setSavedAt(save ? formatOcTime(new Date(), { hour:'2-digit', minute:'2-digit' }) + ' HKT' : '')
    } catch (err) {
      if (err.code === 'quote-conflict') setConflict(true)
      else setError(save ? 'Could not confirm the save. Your changes are still here. Check your connection and retry.'
        : 'Could not reload the saved quotation. Your changes are still here.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  return { version, files: draft?.files || [], quote: (draft || base)?.quote, items: (draft || base)?.items || [],
    dirty, edit, busy, conflict, error, localError, savedAt, recoveries, recover, forget, finish }
}
