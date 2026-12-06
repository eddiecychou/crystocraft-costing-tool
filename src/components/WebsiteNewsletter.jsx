import { useState } from 'react'
import { authedUser } from '../firebase'
import { formatOcDateTime } from '../ocTime.js'
import { copy, monthlyHtml, roseIntro, roseSubject, welcomeHtml } from '../../newsletter/content.js'
import { createCampaign } from '../domain/campaigns'

const states = { pending: 'Awaiting email confirmation', verified: 'Verified', review: 'Review only', suppressed: 'Suppressed', unsubscribed: 'Unsubscribed' }

export function NewsletterContacts() {
  const [rows, setRows] = useState(null), [next, setNext] = useState(null)
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function load(after) {
    setBusy(true); setError('')
    try {
      const user = await authedUser()
      if (!user) throw Error('Please sign in.')
      const token = await user.getIdToken()
      const r = await fetch('/api/newsletter-review' + (after ? '?after=' + encodeURIComponent(after) : ''), {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store',
      })
      if (!r.ok) throw Error('Could not load newsletter subscriptions.')
      const page = await r.json()
      setRows(prev => after ? [...prev, ...page.rows] : page.rows)
      setNext(page.next)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  return <details className="card p-4 mb-4" onToggle={e => {
    if (e.currentTarget.open && rows === null && !busy) load()
  }}>
    <summary className="cursor-pointer font-medium">Website newsletter subscriptions</summary>
    <p className="my-2 text-sm">Email preferences apply to the newsletter only. Earlier website and imported contacts require separate newsletter consent review.</p>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Loading subscriptions…</p>}
    {rows?.length === 0 && <p>No newsletter requests yet.</p>}
    {rows?.map(row => <details key={row.email} className="py-2 border-t border-ivory-dark text-sm">
      <summary className="cursor-pointer break-words">{row.email} · {states[row.status] || 'Review only'}</summary>
      <dl className="mt-2 grid gap-1">
        <div><dt className="inline font-medium">Signup </dt><dd className="inline">{row.sources.join(', ')} {row.evidence?.locale} · {row.requestedAt && formatOcDateTime(row.requestedAt)}</dd></div>
        {row.evidence && <><div className="break-all">{row.evidence.page}</div><div>{row.evidence.wording} ({row.evidence.version})</div>
          <div>Email interests · {row.evidence.interests.join(', ') || 'None selected'}</div></>}
        {row.verifiedAt && <div>Confirmed · {formatOcDateTime(row.verifiedAt)}</div>}
        {row.welcome && <div>Welcome email · {row.welcome === 'sending' ? 'Delivery awaiting confirmation' : row.welcome}</div>}
      </dl>
    </details>)}
    <div className="flex gap-2 mt-3"><button className="btn-secondary" disabled={busy} onClick={() => load()}>Refresh</button>
    {next && <button className="btn-secondary" disabled={busy} onClick={() => load(next)}>Load more</button>}</div>
  </details>
}

export function NewsletterDrafts({ reload }) {
  const [preview, setPreview] = useState(''), [locale, setLocale] = useState('en')
  const [subject, setSubject] = useState(roseSubject), [intro, setIntro] = useState(roseIntro)
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('')
  async function save() {
    setBusy(true); setMessage('')
    try {
      await createCampaign({ name: 'Monthly product update · ' + subject.trim(), subject: subject.trim(),
        bodyHtml: monthlyHtml(subject.trim(), intro.trim()), design: null, segment: { source: 'newsletter' } })
      await reload()
      setMessage('Monthly draft saved.')
    } catch { setMessage('Could not save the monthly draft.') } finally { setBusy(false) }
  }
  return <section className="card p-5 space-y-3">
    <h2 className="text-lg">Website newsletter</h2>
    <div className="flex gap-2 flex-wrap">
      <button className="btn-secondary" onClick={() => setPreview(preview === 'welcome' ? '' : 'welcome')}>Preview welcome email</button>
      <button className="btn-secondary" onClick={() => setPreview(preview === 'monthly' ? '' : 'monthly')}>Draft monthly product update</button>
    </div>
    {preview === 'welcome' && <label className="block text-sm">Preview language
      <select className="input ml-2" value={locale} onChange={e => setLocale(e.target.value)}>
        {Object.keys(copy).map(k => <option key={k}>{k}</option>)}</select></label>}
    {preview === 'monthly' && <div className="space-y-2">
      <label className="block text-sm">Monthly subject<input className="input w-full" maxLength="200" value={subject} onChange={e => { setSubject(e.target.value); setMessage('') }} /></label>
      <label className="block text-sm">Introduction<textarea className="input w-full" rows="3" value={intro} onChange={e => { setIntro(e.target.value); setMessage('') }} /></label>
      <button className="btn-primary" disabled={busy || !subject.trim() || !intro.trim() || message === 'Monthly draft saved.'} onClick={save}>Save monthly draft</button>
    </div>}
    {message && <p role="status" className="text-sm">{message}</p>}
    {preview && <iframe title="Newsletter email preview" className="w-full h-96 border border-ivory-dark" sandbox=""
      srcDoc={preview === 'welcome' ? welcomeHtml(locale, '#unsubscribe-preview') : monthlyHtml(subject, intro)} />}
  </section>
}
