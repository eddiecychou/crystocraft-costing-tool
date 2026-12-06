import { useState } from 'react'
import { legacyForms } from '../../newsletter/legacyForms.js'
import { authHeader } from '../firebase'

export default function LegacyNewsletterReview({ id }) {
  const [form, setForm] = useState('')
  const [receiptRef, setReceiptRef] = useState('')
  const [checkedReceipt, setCheckedReceipt] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function approve(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/api/newsletter-review', {
        method: 'POST', headers: { ...await authHeader(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: id, form, receiptRef: receiptRef.trim(), checkedReceipt }),
      })
      const result = await response.json()
      if (!response.ok) throw Error(result.error)
      setSaved(true)
    } catch (e) {
      setError(e.message || 'Could not record newsletter consent.')
    } finally {
      setSaving(false)
    }
  }

  return <details className="card p-4">
    <summary className="cursor-pointer font-medium">Review legacy newsletter consent</summary>
    {saved ? <p role="status" className="mt-3">Newsletter consent documented. Mailbox confirmation status was unchanged.</p> :
      <form className="mt-3 space-y-3" onSubmit={approve}>
        <p className="text-sm">Use an independent submission receipt that identifies the original newsletter form, the email address and the signup time.</p>
        <label className="block text-sm">Archived newsletter form
          <select className="input w-full" value={form} required onChange={e => { setForm(e.target.value); setCheckedReceipt(false) }}>
            <option value="">Choose the original form</option>
            {Object.entries(legacyForms).map(([key, item]) => <option value={key} key={key}>
              {item.placement === 'popup' ? 'Popup' : 'Footer'} · {item.locale} · Elementor {item.template}
            </option>)}
          </select>
        </label>
        {form && <p className="text-sm">{legacyForms[form].wording}</p>}
        <label className="block text-sm">Submission receipt reference
          <input className="input w-full" required minLength={6} maxLength={120} value={receiptRef}
            onChange={e => { setReceiptRef(e.target.value); setCheckedReceipt(false) }} />
        </label>
        <label className="flex gap-2 text-sm">
          <input type="checkbox" required checked={checkedReceipt} onChange={e => setCheckedReceipt(e.target.checked)} />
          <span>I matched this receipt to a submission of this exact newsletter form.</span>
        </label>
        <button className="btn-primary" disabled={saving || !checkedReceipt}>Record newsletter consent</button>
        {error && <p role="alert">{error}</p>}
      </form>}
  </details>
}
