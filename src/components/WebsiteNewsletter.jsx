import { useEffect, useState } from 'react'
import { authHeader, authedUser } from '../firebase'
import { formatOcDateTime } from '../ocTime.js'
import { renderNewsletterEmail } from '../../newsletter/content.js'

const welcomeStates = {
  queued: 'Pending',
  sending: 'Delivery awaiting confirmation',
  'daily-limit': 'Daily limit reached',
}
const states = { pending: 'Pending', review: 'Signup recorded', suppressed: 'Suppressed', unsubscribed: 'Unsubscribed' }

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
    <p className="my-2 text-sm">Signing up through the newsletter form is enough to subscribe.</p>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Loading subscriptions…</p>}
    {rows?.length === 0 && <p>No newsletter requests yet.</p>}
    {rows?.map(row => <details key={row.email} className="py-2 border-t border-ivory-dark text-sm">
      <summary className="cursor-pointer break-words">{row.email} · {states[row.status] || (row.consentBasis ? 'Subscribed' : 'Signup recorded')}</summary>
      <dl className="mt-2 grid gap-1">
        <div><dt className="inline font-medium">Signup </dt><dd className="inline">{row.sources.join(', ')} {row.evidence?.locale} · {row.requestedAt && formatOcDateTime(row.requestedAt)}</dd></div>
        {row.evidence && <><div className="break-all">{row.evidence.page}</div><div>{row.evidence.wording} ({row.evidence.version})</div>
          <div>Email interests · {row.evidence.interests.join(', ') || 'None selected'}</div></>}
        {row.legacyConsent && <div className="break-words">
          <div>{row.legacyConsent.reason}</div>
          <div>Elementor {row.legacyConsent.template} · {row.legacyConsent.placement} · {row.legacyConsent.locale}</div>
          <div>{row.legacyConsent.wording}</div>
          <div>{row.legacyConsent.page}</div>
          <div>Receipt {row.legacyConsent.receiptRef}</div>
        </div>}
        {row.verifiedAt && <div>Confirmed · {formatOcDateTime(row.verifiedAt)}</div>}
        {row.welcome && <div>Welcome email · {welcomeStates[row.welcome] || row.welcome}</div>}
      </dl>
    </details>)}
    <div className="flex gap-2 mt-3"><button className="btn-secondary" disabled={busy} onClick={() => load()}>Refresh</button>
    {next && <button className="btn-secondary" disabled={busy} onClick={() => load(next)}>Load more</button>}</div>
  </details>
}

const previewLanguages = { en: 'English', 'zh-hant': '繁體中文', ja: '日本語', es: 'Español', fr: 'Français' }

export function AutomaticSignupEmail() {
  const [preview, setPreview] = useState(false), [locale, setLocale] = useState('en')
  const email = preview ? renderNewsletterEmail('welcome', locale) : null
  return <section className="card p-5 space-y-3">
    <h2 className="text-lg">Automatic signup email</h2>
    <p className="text-sm text-ink-60">One welcome after a new website signup when enabled.</p>
    <button className="btn-secondary" aria-pressed={preview} onClick={() => setPreview(!preview)}>Preview welcome email</button>
    {email && <>
      <label className="block text-sm">Preview language
        <select className="input ml-2" value={locale} onChange={e => setLocale(e.target.value)}>
          {Object.entries(previewLanguages).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      <p className="text-sm">Subject · <strong>{email.subject}</strong></p>
      <iframe title="Newsletter email preview" className="w-full border border-ivory-dark h-[42rem] sm:h-[35rem]"
        sandbox="" srcDoc={email.html} />
      <details>
        <summary className="cursor-pointer text-sm">Plain-text version</summary>
        <pre className="mt-2 whitespace-pre-wrap text-sm">{email.text}</pre>
      </details>
    </>}
  </section>
}

export function AutomaticWelcomeHistory() {
  const [rows, setRows] = useState([])
  const [cursor, setCursor] = useState('')
  const [next, setNext] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setBusy(true)
      setError('')
      try {
        const params = new URLSearchParams({view:'automatic-welcomes'})
        if (cursor) params.set('after', cursor)
        const response = await fetch('/api/newsletter-review?' + params, {
          headers: await authHeader(), cache: 'no-store', signal: controller.signal,
        })
        if (!response.ok) throw Error('Could not load automatic welcomes.')
        const result = await response.json()
        if (controller.signal.aborted) return
        setRows(current => cursor ? [...current, ...result.rows] : result.rows)
        setNext(result.next)
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      } finally {
        if (!controller.signal.aborted) setBusy(false)
      }
    }
    load()
    return () => controller.abort()
  }, [cursor])
  return <section className="card p-4 space-y-2">
    <h3 className="font-medium">Automatic welcomes</h3>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Loading automatic welcomes…</p>}
    {!busy && !error && !rows.length && <p className="text-sm text-ink-60">No automatic welcomes recorded yet.</p>}
    <ul className="divide-y divide-warm-grey">
      {rows.map(row => <li key={row.email} className="py-2 text-sm flex flex-wrap justify-between gap-2">
        <div>
          <div className="break-all">{row.email}</div>
          <div className="text-ink-60">{row.subject}</div>
        </div>
        <div className="text-ink-60">{row.mock ? 'Mock sent' : 'Sent'} · {formatOcDateTime(row.sentAt)}</div>
      </li>)}
    </ul>
    {next && <button className="btn-secondary" disabled={busy} onClick={() => setCursor(next)}>Load more welcomes</button>}
  </section>
}
