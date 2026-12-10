import { useEffect, useRef, useState } from 'react'
import { newsletterBatchRecipientLimit } from '../../newsletter/batch.js'
import { isGenericNewsletterAddress, newsletterSalutation, newsletterSalutationLimit, renderNewsletterGreeting, renderNewsletterSalutation, sameNewsletterAssignedName } from '../../newsletter/greeting.js'
import { newsletterBatchRequest } from '../newsletterBatchApi'
import { asOcDate, formatOcDateTime } from '../ocTime'
import NewsletterHtmlField, { newsletterBody } from './NewsletterHtmlField'

const sources = { marketing: 'Marketing Contacts', website: 'Website Signups' }
const states = { scheduled: 'Scheduled', paused: 'Paused', complete: 'Completed', attention: 'Needs attention' }
const validAddress = value => /^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(value)

function BatchAudience({ recipients, contacts, setRecipients, disabled }) {
  const [source, setSource] = useState('marketing')
  const [search, setSearch] = useState('')
  const term = search.trim().toLowerCase()
  const selected = new Set(recipients.map(row => row.email))
  const full = recipients.length >= newsletterBatchRecipientLimit
  const matches = !term || full ? [] : source === 'website'
    ? validAddress(term) && !selected.has(term) ? [{id:term, email:term, name:term}] : []
    : contacts.filter(person => !selected.has(person.email) &&
      term.split(/\s+/).every(word => (person.name + ' ' + person.email).toLowerCase().includes(word))).slice(0, 8)

  return <fieldset disabled={disabled} className="space-y-2">
    <legend className="label">Recipients</legend>
    <ul aria-label="Batch recipients" className="divide-y divide-warm-grey">
      {recipients.map(person => {
        const option = person.assignedName || person.salutationOption
        const outdated = person.assignedName && !sameNewsletterAssignedName(person.assignedName, person.salutationOption)
        return <li key={person.email} className="flex flex-wrap items-start justify-between gap-2 py-2">
          <div className="min-w-0 space-y-1">
            <p className="break-all">{person.name === person.email ? person.email : person.name + ' · ' + person.email}</p>
            {option && <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={!!person.assignedName}
                onChange={event => setRecipients(recipients.map(row => row.email === person.email ? {
                  ...row, assignedName: event.target.checked ? row.salutationOption : undefined,
                  salutationOverride: event.target.checked ? row.salutationOverride : undefined,
                } : row))} />
              Use {newsletterSalutation(null, option)} for this shared address
            </label>}
            {outdated && <p className="text-ink-60">The contact details changed. Clear this choice and review the current name.</p>}
            {(!isGenericNewsletterAddress(person.email) || person.assignedName) && <details>
              <summary className="cursor-pointer underline">
                {person.salutationOverride ? 'Edit custom greeting' : 'Custom greeting'}
              </summary>
              <input className="input mt-1 block w-full" aria-label={'Custom greeting for ' + person.email}
                placeholder="Automatic greeting" value={person.salutationOverride || ''} maxLength={newsletterSalutationLimit}
                onChange={event => setRecipients(recipients.map(row => row.email === person.email ? {
                  ...row, salutationOverride: event.target.value,
                } : row))} />
              <p className="text-ink-60">Enter the approved greeting with its punctuation. Uses the Salutation field.</p>
            </details>}
          </div>
          <button type="button" className="btn-secondary" aria-label={'Remove ' + person.email}
            onClick={() => setRecipients(recipients.filter(other => other.email !== person.email))}>Remove</button>
        </li>
      })}
    </ul>
    {!full && <div className="flex flex-wrap gap-2">
      <label className="block">Add from
        <select className="input block" value={source} onChange={event => { setSource(event.target.value); setSearch('') }}>
          {Object.entries(sources).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label className="block">{source === 'website' ? 'Find website signup by email' : 'Find marketing contact by name or email'}
        <input type="search" className="input block" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
    </div>}
    {full && <p>{newsletterBatchRecipientLimit} recipients selected.</p>}
    {!!matches.length && <ul className="divide-y divide-warm-grey">{matches.map(person =>
      <li key={person.id}><button type="button" className="py-1 underline text-left" onClick={() => {
        setRecipients([...recipients, {...person, source}])
        setSearch('')
      }}>Add {person.name}{person.name !== person.email ? ' · ' + person.email : ''}</button></li>)}</ul>}
    {!!term && !full && !matches.length && <p>No matching addresses to add.</p>}
  </fieldset>
}

function BatchEditor({ batch, contacts, busy, onSave, onCancel }) {
  const [name, setName] = useState(batch.name)
  const [subject, setSubject] = useState(batch.subject)
  const [html, setHtml] = useState(batch.bodyHtml)
  const [recipients, setRecipients] = useState(batch.recipients)
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    setError('')
    try {
      await onSave({name: name.trim(), subject: subject.trim(), ...newsletterBody(html),
        recipients: recipients.map(({id, source, email, assignedName, salutationOverride}) =>
          ({id, source, email, assignedName, salutationOverride}))})
    } catch (err) { setError(err.message) }
  }

  return <form aria-label="Edit saved batch" className="space-y-3" onSubmit={save}>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="grid gap-2 md:grid-cols-2">
      <label>Batch name<input className="input block w-full" value={name} maxLength={160} required
        onChange={event => setName(event.target.value)} disabled={busy} /></label>
      <label>Subject<input className="input block w-full" value={subject} maxLength={500} required
        onChange={event => setSubject(event.target.value)} disabled={busy} /></label>
    </div>
    <NewsletterHtmlField value={html} onChange={setHtml} disabled={busy} />
    <BatchAudience recipients={recipients} contacts={contacts} setRecipients={setRecipients} disabled={busy} />
    <p className="text-ink-60">Saving refreshes automatic greetings unless you change a custom greeting.</p>
    <div className="flex flex-wrap gap-2">
      <button className="btn-primary" type="submit" disabled={busy || !recipients.length || !name.trim() || !subject.trim()}>Save changes</button>
      <button className="btn-secondary" type="button" disabled={busy} onClick={onCancel}>Cancel</button>
    </div>
  </form>
}

function BatchCard({ summary, contacts, onChanged, reveal }) {
  const details = useRef(null)
  const [open, setOpen] = useState(false)
  const [batch, setBatch] = useState(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [recipient, setRecipient] = useState('')
  const [choosingTime, setChoosingTime] = useState(false)
  const [time, setTime] = useState('')
  const state = batch?.delivery?.state
  const editable = batch?.status === 'draft' && !batch.archived
  const preview = batch?.recipients.find(row => row.email === recipient) || batch?.recipients[0]
  const greeting = batch?.delivery?.sentSalutations?.[preview?.email] || preview?.salutationOverride ||
    newsletterSalutation(isGenericNewsletterAddress(preview?.email) ? null : preview?.firstName, preview?.assignedName)
  const legacyPreview = batch && renderNewsletterGreeting(batch.bodyHtml, preview?.firstName, true)
  const messagePreview = batch?.status === 'draft' || batch?.delivery?.salutations
    ? renderNewsletterSalutation(legacyPreview, greeting, true, greeting === preview?.salutationOverride) : legacyPreview

  useEffect(() => {
    if (reveal) {
      details.current.open = true
      details.current.scrollIntoView({block:'start'})
    }
  }, [reveal])

  useEffect(() => {
    if (!open || editing) return
    let active = true
    const refresh = () => newsletterBatchRequest({id:summary.id}).then(value => {
      if (active) { setBatch(value); setError('') }
    }).catch(err => { if (active) setError(err.message) })
    refresh()
    const timer = state === 'scheduled' ? setInterval(refresh, 15000) : null
    return () => { active = false; clearInterval(timer) }
  }, [open, editing, state, summary.id])

  async function change(action, fields = {}) {
    setBusy(true)
    setError('')
    try {
      const saved = await newsletterBatchRequest({id:summary.id, action, revision:batch.revision, ...fields})
      setBatch(saved)
      setEditing(false)
      setChoosingTime(false)
      onChanged(saved, action)
    } catch (err) {
      if (action === 'save') throw err
      setError(err.message)
    } finally { setBusy(false) }
  }

  const progress = batch?.delivery || summary.delivery
  const sent = new Set(batch?.delivery?.sent)
  const skipped = new Set(batch?.delivery?.skipped)
  const failed = new Set(batch?.delivery?.failed)
  const status = summary.status === 'draft' ? 'Unsent' : progress ?
    states[progress.state] + ' · ' + (progress.sentCount ?? progress.sent.length) + ' sent' : 'Needs attention'
  return <details ref={details} id={'batch-' + summary.id} className="card p-4" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer">
      <span className="font-medium">{summary.name}</span>
      <span className="ml-2 text-sm text-ink-60">{summary.recipientCount} recipient{summary.recipientCount === 1 ? '' : 's'} ·
        {' '}{status}</span>
    </summary>
    {open && <div className="mt-3 space-y-3 text-sm">
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!batch && !error && <p role="status">Opening batch…</p>}
      {batch && (editing ? <BatchEditor batch={batch} contacts={contacts} busy={busy}
        onCancel={() => setEditing(false)} onSave={patch => change('save', patch)} /> : <>
        <p>Subject · {batch.subject}</p>
        <label className="block">Preview for
          <select className="input block w-full md:w-96" value={preview?.email || ''} onChange={event => setRecipient(event.target.value)}>
            {batch.recipients.map(row => <option value={row.email} key={row.email}>{row.name === row.email
              ? row.email : row.name + ' · ' + row.email}</option>)}
          </select>
        </label>
        <iframe title="Saved batch preview" sandbox="" className="w-full h-80"
          srcDoc={messagePreview} />
        <ul aria-label="Saved batch audience" className="divide-y divide-warm-grey">
          {batch.recipients.map(row => <li key={row.email} className="flex flex-wrap justify-between gap-2 py-1">
            <span className="break-all">{row.name === row.email ? row.email : row.name + ' · ' + row.email} · {sources[row.source]}</span>
            <span className="text-ink-60">{sent.has(row.email) ? 'Sent' :
              skipped.has(row.email) ? 'Skipped · subscription or address no longer eligible' :
                failed.has(row.email) ? 'Failed' : batch.delivery ? 'Scheduled' : ''}</span>
          </li>)}
        </ul>
        {batch.delivery && <div role="status">
          {states[state]} · {sent.size} sent · {batch.delivery.remaining - failed.size} pending · {skipped.size} skipped
          {failed.size > 0 && ' · ' + failed.size + ' failed'}
          {batch.delivery.nextAt && <p>Next send · {formatOcDateTime(batch.delivery.nextAt)} Hong Kong time</p>}
          {batch.delivery.note && <p>{batch.delivery.note}</p>}
        </div>}
        {(editable || batch.canArchive || batch.archived) && <div className="flex flex-wrap gap-2">
          {editable && <>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setEditing(true)}>Edit batch</button>
            <button type="button" className="btn-primary" disabled={busy} onClick={() => change('send')}>Send batch now</button>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setChoosingTime(v => !v)}>Schedule batch</button>
          </>}
          {batch.canArchive && <button type="button" className="btn-secondary" disabled={busy}
            onClick={() => change('archive')}>Archive batch</button>}
          {batch.archived && <button type="button" className="btn-secondary" disabled={busy}
            onClick={() => change('restore')}>Restore batch</button>}
        </div>}
        {editable && choosingTime && <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
          event.preventDefault()
          change('schedule', {sendAt:asOcDate(time).getTime()})
        }}>
          <label>Send date and time (Hong Kong)
            <input type="datetime-local" className="input block" value={time} onChange={event => setTime(event.target.value)} required />
          </label>
          <button type="submit" className="btn-primary" disabled={busy || !time}>Confirm scheduled send</button>
        </form>}
      </>)}
    </div>}
  </details>
}

function BatchList({ contacts, newest, onActivity, archived, movedToView, onMove }) {
  const [rows, setRows] = useState([])
  const [next, setNext] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef(0)

  async function load(after) {
    const request = ++latest.current
    setLoading(true)
    setError('')
    try {
      const data = await newsletterBatchRequest({after, view:archived ? 'archived' : undefined})
      if (request !== latest.current) return
      setRows(current => after ? [...current, ...data.rows.filter(row => !current.some(prior => prior.id === row.id))] : data.rows)
      setNext(data.next)
      setLoaded(true)
    } catch (err) {
      if (request === latest.current) setError(err.message)
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }

  useEffect(() => {
    load()
    return () => { latest.current++ }
  }, [newest?.id, movedToView])

  function update(batch, action) {
    if (action === 'archive' || action === 'restore') {
      latest.current++
      setLoading(false)
      setRows(current => current.filter(row => row.id !== batch.id))
      onMove(action === 'archive')
      return
    }
    setRows(current => current.map(row => row.id === batch.id ? batch : row))
    if (action === 'send' || action === 'schedule') onActivity()
  }

  return <>
    {error && <p role="alert" className="text-sm text-red-700">{error} <button type="button" className="underline" onClick={() => load()}>Try again</button></p>}
    {!loaded && loading && <p className="text-sm text-ink-60" role="status">Loading batches…</p>}
    {loaded && !loading && !rows.length && !next && <p className="text-sm text-ink-60">
      {archived ? 'No archived batches.' : 'No saved batches yet.'}
    </p>}
    {rows.map(row => <BatchCard key={row.id} summary={row} contacts={contacts} onChanged={update} reveal={newest?.id === row.id} />)}
    {next && <button type="button" className="btn-secondary" disabled={loading}
      onClick={() => load(next)}>{loading ? 'Loading…' : 'Load more batches'}</button>}
  </>
}

export default function SavedNewsletterBatches({ contacts, newest, onActivity }) {
  const [archived, setArchived] = useState(false)
  const [move, setMove] = useState(null)
  useEffect(() => {
    if (newest) {
      setArchived(false)
      setMove(null)
    }
  }, [newest?.id])

  return <section className="space-y-3">
    <h2 className="text-lg">Saved newsletter batches</h2>
    <div role="group" aria-label="Saved batch views" className="flex flex-wrap gap-2">
      <button type="button" className={'btn-secondary' + (!archived ? ' border-brand-600 text-brand-600' : '')}
        aria-pressed={!archived} onClick={() => setArchived(false)}>Saved</button>
      <button type="button" className={'btn-secondary' + (archived ? ' border-brand-600 text-brand-600' : '')}
        aria-pressed={archived} onClick={() => setArchived(true)}>Archived</button>
    </div>
    {move && <p className="text-sm text-ink-60" role="status">
      {move.archived ? 'Batch moved to Archived.' : 'Batch restored.'}
    </p>}
    <BatchList key={String(archived)} contacts={contacts} newest={archived ? null : newest}
      onActivity={onActivity} archived={archived} movedToView={move?.archived === archived ? move : null}
      onMove={destinationArchived => setMove({archived:destinationArchived})} />
  </section>
}
