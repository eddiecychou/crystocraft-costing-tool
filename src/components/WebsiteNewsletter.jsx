import { useState } from 'react'
import { Link } from 'react-router-dom'
import { saveReviewedRoseDraft } from '../domain/reviewedRoseDraft'
import { authedUser } from '../firebase'
import { formatOcDateTime } from '../ocTime.js'
import { introductionHtml, monthlyHtml, renderNewsletterEmail, roseIntro, roseSubject } from '../../newsletter/content.js'
import { createCampaign } from '../domain/campaigns'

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

export function NewsletterDrafts({ reload }) {
  const [preview, setPreview] = useState(''), [locale, setLocale] = useState('en')
  const [subject, setSubject] = useState(roseSubject), [intro, setIntro] = useState(roseIntro)
  const [introductionSubject, setIntroductionSubject] = useState('')
  const [introductionBody, setIntroductionBody] = useState('')
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('')
  const [savingRose, setSavingRose] = useState(false), [roseId, setRoseId] = useState(''), [roseError, setRoseError] = useState('')
  async function saveRose() {
    setSavingRose(true); setRoseError(''); setRoseId('')
    try {
      const id = await saveReviewedRoseDraft()
      await reload()
      setRoseId(id)
    } catch (e) { setRoseError(e.message || 'Could not save the reviewed rose draft.') }
    finally { setSavingRose(false) }
  }
  const email = preview === 'confirmation' || preview === 'welcome' ? renderNewsletterEmail(preview, locale) : null
  const isIntroduction = preview === 'introduction'
  const draftSubject = isIntroduction ? introductionSubject.trim() : subject.trim()
  const draftBody = isIntroduction ? introductionBody.trim() : intro.trim()
  const draftHtml = isIntroduction ? introductionHtml(draftSubject, draftBody) : monthlyHtml(draftSubject, draftBody)
  const savedMessage = isIntroduction ? 'Introduction draft saved.' : 'Monthly draft saved.'

  function togglePreview(kind) {
    setPreview(preview === kind ? '' : kind)
    setMessage('')
  }

  async function save() {
    setBusy(true); setMessage('')
    try {
      await createCampaign({ name: (isIntroduction ? 'Introduction · ' : 'Monthly product update · ') + draftSubject,
        subject: draftSubject, bodyHtml: draftHtml, ...(isIntroduction ? { bodyText: draftBody } : {}), design: null, segment: { source: 'newsletter' } })
      await reload()
      setMessage(savedMessage)
    } catch { setMessage('Could not save the newsletter draft.') } finally { setBusy(false) }
  }
  return <section className="card p-5 space-y-3">
    <h2 className="text-lg">Website newsletter</h2>
    <div className="flex gap-2 flex-wrap">
      <button className="btn-secondary" disabled={busy} onClick={() => togglePreview('introduction')}>Draft a prospect introduction</button>
      <button className="btn-secondary" disabled={busy} aria-pressed={preview === 'confirmation'} onClick={() => togglePreview('confirmation')}>Preview confirmation email</button>
      <button className="btn-secondary" disabled={busy} aria-pressed={preview === 'welcome'} onClick={() => togglePreview('welcome')}>Preview welcome email</button>
      <button className="btn-secondary" disabled={busy} onClick={() => togglePreview('monthly')}>Draft monthly product update</button>
      <button className="btn-secondary" disabled={savingRose} onClick={saveRose}>{savingRose ? 'Checking the reviewed rose issue…' : 'Save reviewed rose issue as draft'}</button>
    </div>
    {roseError && <p role="alert">{roseError}</p>}
    {roseId && <p role="status"><Link className="underline" to={'?tab=campaigns#draft-' + roseId}>Open saved rose draft</Link></p>}
    {email && <label className="block text-sm">Preview language
      <select className="input ml-2" value={locale} onChange={e => setLocale(e.target.value)}>
        {Object.entries(previewLanguages).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>}
    {isIntroduction && <div className="space-y-2">
      <label className="block text-sm">Subject<input className="input w-full" maxLength="200" value={introductionSubject}
        onChange={e => { setIntroductionSubject(e.target.value); setMessage('') }} /></label>
      <label className="block text-sm">Message<textarea className="input w-full" rows="5" maxLength="10000" value={introductionBody}
        onChange={e => { setIntroductionBody(e.target.value); setMessage('') }} /></label>
      <button className="btn-primary" disabled={busy || !draftSubject || !draftBody || message === savedMessage} onClick={save}>
        Save introduction draft
      </button>
    </div>}
    {preview === 'monthly' && <div className="space-y-2">
      <label className="block text-sm">Monthly subject<input className="input w-full" maxLength="200" value={subject} onChange={e => { setSubject(e.target.value); setMessage('') }} /></label>
      <label className="block text-sm">Introduction<textarea className="input w-full" rows="3" value={intro} onChange={e => { setIntro(e.target.value); setMessage('') }} /></label>
      <button className="btn-primary" disabled={busy || !subject.trim() || !intro.trim() || message === 'Monthly draft saved.'} onClick={save}>Save monthly draft</button>
    </div>}
    {message && <p role="status" className="text-sm">{message}</p>}
    {email && <p className="text-sm">Subject · <strong>{email.subject}</strong></p>}
    {preview && <iframe title="Newsletter email preview" className={`w-full border border-ivory-dark ${email ? 'h-[42rem] sm:h-[35rem]' : 'h-96'}`} sandbox=""
      srcDoc={email ? email.html : draftHtml} />}
    {email && <details>
      <summary className="cursor-pointer text-sm">Plain-text version</summary>
      <pre className="mt-2 whitespace-pre-wrap text-sm">{email.text}</pre>
    </details>}
  </section>
}
