import { useState } from 'react'
import { authHeader } from '../firebase'

export default function NewsletterMockBatch({ id }) {
  const [plan, setPlan] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function request(send) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const headers = await authHeader()
      const response = await fetch('/api/newsletter-introduction?id=' + encodeURIComponent(id), {
        method: send ? 'POST' : 'GET', cache: 'no-store', headers: { ...headers, 'Content-Type': 'application/json' },
        body: send ? JSON.stringify({ ticket: plan.ticket }) : undefined,
      })
      const result = await response.json()
      if (!response.ok) throw Error(result.error || 'Could not load the mock newsletter batch.')
      if (send) setMessage(result.busy ? 'The mock batch is already running.' :
        `${result.captured} captured · ${result.suppressed} suppressed · ${result.pending} pending`)
      setPlan(send ? { ...plan, ...result } : result)
    } catch (e) {
      setError(e.message)
      setPlan(null)
    } finally {
      setBusy(false)
    }
  }

  return <div className="mt-2 space-y-2 text-sm">
    <button className="btn-secondary" disabled={busy} onClick={() => request(false)}>Preview mock batch</button>
    {plan && <div className="space-y-2">
      <p>{plan.count} subscribers selected for this batch · maximum 10</p>
      {!message && (plan.captured > 0 || plan.suppressed > 0) &&
        <p>{plan.captured} captured · {plan.suppressed} suppressed · {plan.pending} pending</p>}
      {!!plan.pending && <button className="btn-primary" disabled={busy} onClick={() => request(true)}>Send mock batch</button>}
    </div>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
  </div>
}
