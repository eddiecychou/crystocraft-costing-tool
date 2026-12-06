import { useState } from 'react'
import { authHeader } from '../firebase'
import { NEWSLETTER_DAILY_LIMIT, NEWSLETTER_SELECTION_LIMIT } from '../../newsletter/manualLimits.js'
const statusLabels = {
  captured: 'Mock sent',
  suppressed: 'Skipped',
  retry: 'Test pending',
  unsent: 'Not sent',
}
const sources = [
  { id: 'newest', label: 'Newest subscribers' },
  { id: 'contacts', label: 'Marketing Contacts' },
  { id: 'customers', label: 'Customers' },
]

export default function NewsletterMockBatch({ id, people, initialEmails }) {
  const [source, setSource] = useState('contacts')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(initialEmails)
  const [plan, setPlan] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const choices = (people[source] || []).filter(person =>
    (person.name + ' ' + person.email).toLowerCase().includes(search.trim().toLowerCase()))
  const locked = busy || plan?.frozen

  function clearPreview() {
    setPlan(null)
    setMessage('')
    setError('')
  }

  function changeSelection(emails) {
    setSelected(emails)
    clearPreview()
  }

  async function request(send, emails) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const headers = await authHeader()
      const body = send ? { ticket: plan.ticket, ...(plan.selection ? { emails: plan.selection } : {}) } :
        emails ? { preview: true, emails } : null
      async function load(payload) {
        const response = await fetch('/api/newsletter-introduction?id=' + encodeURIComponent(id), {
          method: payload ? 'POST' : 'GET', cache: 'no-store', headers: { ...headers, 'Content-Type': 'application/json' },
          body: payload ? JSON.stringify(payload) : undefined,
        })
        const result = await response.json()
        if (!response.ok) throw Error(result.error || 'Could not preview this newsletter group.')
        return result
      }
      const result = await load(body)
      if (send) {
        setMessage(result.busy ? 'A mock send is already running.' :
          `${result.captured} mock sent · ${result.suppressed} skipped · ${result.pending} pending`)
        try { setPlan(await load(null)) }
        catch { setPlan(null); setError('Preview recipients again to refresh their status.') }
      } else {
        setPlan(result)
      }
    } catch (e) {
      setError(e.message)
      setPlan(null)
    } finally {
      setBusy(false)
    }
  }

  return <div className="mt-3 space-y-3 text-sm">
    <fieldset className="space-y-2" disabled={locked}>
      <legend className="label">Choose recipients</legend>
      <div className="flex flex-wrap gap-2">
        {sources.map(item => <button key={item.id} type="button" className={`btn-secondary text-sm ${source === item.id ? 'ring-1 ring-brand-600' : ''}`}
          aria-pressed={source === item.id} onClick={() => {
            setSource(item.id)
            setSearch('')
            clearPreview()
          }}>{item.label}</button>)}
      </div>
    </fieldset>
    {source !== 'newest' && <div className="space-y-2">
      <label className="block">
        <span className="label">Find a recipient</span>
        <input className="input w-full" value={search} disabled={locked} onChange={e => setSearch(e.target.value)} placeholder="Name or email" />
      </label>
      <div className="max-h-56 overflow-y-auto">
        {choices.slice(0, 25).map(({name, email}) => {
          const checked = selected.includes(email)
          return <label key={email} className="flex gap-2 py-1">
            <input type="checkbox" checked={checked} disabled={locked || (!checked && selected.length >= NEWSLETTER_SELECTION_LIMIT)} onChange={() =>
              changeSelection(checked ? selected.filter(value => value !== email) : [...selected, email])} />
            <span className="break-all">{name && <>{name}<br /></>}{email}</span>
          </label>
        })}
        {choices.length === 0 && <p>No matching recipients.</p>}
      </div>
      <p>{selected.length} of {NEWSLETTER_SELECTION_LIMIT} selected{choices.length > 25 && ' · Search to find more'}</p>
      {selected.length > 0 && <ul className="flex flex-wrap gap-1">
        {selected.map(email => <li key={email}><button type="button" className="badge break-all"
          disabled={locked} aria-label={'Remove ' + email} onClick={() => changeSelection(selected.filter(value => value !== email))}>{email} ×</button></li>)}
      </ul>}
    </div>}
    <button className="btn-secondary" disabled={busy || (source !== 'newest' && !selected.length)}
      onClick={() => request(false, source === 'newest' ? null : selected)}>Preview recipients</button>
    {plan && <div className="space-y-2">
      <p>{plan.count} {plan.count === 1 ? 'recipient' : 'recipients'} in this group</p>
      {plan.mode === 'preview' && <p>Newsletter delivery is off.</p>}
      {plan.mode === 'mock' && !plan.frozen && <p>{plan.available} of {NEWSLETTER_DAILY_LIMIT} places available today in the test allowance.</p>}
      <ul className="divide-y divide-warm-grey">
        {plan.recipients.map(email => <li key={email} className="flex flex-wrap justify-between gap-2 py-1">
          <span className="break-all">{email}</span>
          <span className="text-ink-60">{statusLabels[plan.recipientStates[email]]}</span>
        </li>)}
      </ul>
      {plan.skipped.length > 0 && <details>
        <summary className="cursor-pointer">{plan.skipped.length} skipped</summary>
        <p>Only recipients with recorded newsletter consent and no suppression can receive this email.</p>
        <ul className="list-disc pl-5 break-all">{plan.skipped.map(email => <li key={email}>{email}</li>)}</ul>
      </details>}
      {!message && (plan.captured > 0 || plan.suppressed > 0) &&
        <p>{plan.captured} mock sent · {plan.suppressed} skipped · {plan.pending} pending</p>}
      {plan.mode === 'mock' && !!plan.pending && <button className="btn-primary" disabled={busy || !plan.canSend} onClick={() => request(true)}>
        Mock send to {plan.pending}
      </button>}
    </div>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
  </div>
}
