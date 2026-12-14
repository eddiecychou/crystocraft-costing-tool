import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { validCopyIdentity } from '../quoteSnapshot.js'
import { authHeader } from '../firebase'
import { validConversionId } from '../quoteConversionModel.js'

const storageError = 'Cannot save the copy request in this browser. Check browser storage and reload.'
const pendingMessage = 'A previous copy is unconfirmed. Check it before making another copy.'

function readPending(key) {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null
    const request = JSON.parse(raw)
    if (validCopyIdentity(request)) {
      return { request_id: request.request_id, source_version: request.source_version }
    }
  } catch { /* Do not replace an unreadable pending request. */ }
  return { invalid: true }
}

async function requestCopy(id, request, action) {
  const response = await fetch('/api/quote-duplicate', {
    method: 'POST',
    headers: { ...(await authHeader()), 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, quote_id: id, ...request }),
    signal: AbortSignal.timeout(55000),
  })
  if (response.status === 403 || response.status === 401) return { state: 'denied' }
  if (!response.ok) throw Error()
  return response.json()
}

// The parent remounts on either a login or a quotation change. Only the request
// identity and original fingerprint survive navigation, never prices or files.
export default function useQuoteCopy(id, uid, version, disabled) {
  const key = 'oc:quote-copy:v1:' + JSON.stringify([uid, id])
  const navigate = useNavigate()
  const mounted = useRef(false)
  const lock = useRef(false)
  const [action, setAction] = useState('')
  const busy = !!action
  const [pending, setPending] = useState(() => readPending(key))
  const [message, setMessage] = useState('')
  const [retry, setRetry] = useState(false)
  const [review, setReview] = useState(false)

  function refresh() {
    setPending(readPending(key))
    setRetry(false)
    setReview(false)
    setMessage('')
  }
  useEffect(() => {
    mounted.current = true
    const sync = e => { if (!lock.current && (!e.key || e.key === key)) refresh() }
    window.addEventListener('storage', sync)
    return () => { mounted.current = false; window.removeEventListener('storage', sync) }
  }, [key])

  function clear(request) {
    if (readPending(key)?.request_id === request.request_id) window.localStorage.removeItem(key)
    refresh()
  }
  function dismiss() {
    if (!review || busy || !window.confirm('Clear this reminder after reviewing the copy? No quotation will be changed.')) return
    try { clear(pending) } catch { setMessage(storageError) }
  }

  async function run() {
    if (lock.current || disabled || !uid || !version) return
    lock.current = true
    const operation = !pending || retry ? 'copy' : 'check'
    setAction(operation)
    setMessage('')
    setRetry(false)
    setReview(false)
    let sent = false
    try {
      // Recheck shared storage inside the browser lock so a second tab cannot
      // turn a simultaneous click into a different outstanding request.
      const claim = () => {
        const current = readPending(key)
        if (current?.invalid) throw Error()
        if (current?.request_id !== pending?.request_id) return null
        if (current) return current
        const next = { request_id: crypto.randomUUID(), source_version: version }
        window.localStorage.setItem(key, JSON.stringify(next))
        return next
      }
      const request = window.navigator.locks ? await window.navigator.locks.request(key, claim) : claim()
      if (!mounted.current) return
      if (!request) { refresh(); return }
      setPending(request)
      sent = true
      const result = await requestCopy(id, request, operation)
      if (!mounted.current) return
      if (readPending(key)?.request_id !== request.request_id) { refresh(); return }
      if (result.state === 'confirmed' && validConversionId(result.copy_id) && result.copy_id !== id) {
        navigate('/quotes/' + result.copy_id)
        clear(request)
      } else if (result.state === 'absent') {
        setRetry(true)
        setMessage('No completed copy found. Retry uses this same request and checks the original again.')
      } else if (result.state === 'review') {
        setReview(true)
        setMessage('The previous copy is missing, changed or cannot be verified. Review Quotes before starting a separate copy.' +
          (validConversionId(result.copy_id) ? ' Copy ID: ' + result.copy_id : ''))
      } else if (result.state === 'denied') {
        setMessage('Could not verify your quotation access. Sign in again before checking the copy.')
      } else if (result.state === 'stale' || result.state === 'oversize') {
        clear(request)
        setMessage(result.state === 'stale'
          ? 'The original quotation changed or is unavailable. Reload and review it before duplicating.'
          : 'This quotation is too large to copy in one operation. No copy was saved.')
      } else throw Error()
    } catch {
      if (mounted.current) setMessage(sent ? 'Could not confirm the copy. Check your connection and use Check copy.' : storageError)
    } finally {
      lock.current = false
      if (mounted.current) setAction('')
    }
  }

  return {
    run, busy, dismiss, review, pending: !!pending && !pending.invalid,
    disabled: disabled || busy || !uid || !version || !!pending?.invalid,
    label: busy ? (action === 'check' ? 'Checking…' : 'Copying…') : retry ? 'Retry copy' : pending ? 'Check copy' : 'Duplicate',
    message: pending?.invalid ? storageError : message || (!busy && pending ? pendingMessage : ''),
  }
}
