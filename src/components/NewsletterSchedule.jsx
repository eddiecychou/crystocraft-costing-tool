import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { formatOcDateTime } from '../ocTime'
import { continuationIssueId } from '../../newsletter/schedule.js'
import { authHeader } from '../firebase'
import { newsletterBatchRecipientLimit, newsletterDraftVersion } from '../../newsletter/batch.js'
import { newsletterBatchRequest } from '../newsletterBatchApi'

const labels = { scheduled: 'Scheduled', paused: 'Paused', attention: 'Needs attention', complete: 'Schedule completed' }

export default function NewsletterSchedule({ id, recipients, contacts, presetContacts, draft, onBatchSaved, onChange }) {
  const audienceId = useId()
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [source, setSource] = useState(recipients ? 'marketing' : 'all')
  const [chosen, setChosen] = useState(() => recipients?.map(email => {
    const preset = presetContacts?.filter(contact => contact.email === email) || []
    if (preset.length > 1) return {email, name:email, ambiguous:true}
    return preset[0] || contacts?.find(contact => contact.email === email) || {email, name:email}
  }))
  const selected = useMemo(() => chosen?.map(person => person.email), [chosen])
  const [search, setSearch] = useState('')
  const [batchName, setBatchName] = useState(null)
  const [batchError, setBatchError] = useState('')
  const batchId = useRef(null)
  const choosing = selected !== undefined
  const term = search.trim().toLowerCase()
  const words = term.split(/\s+/)
  const matches = term && choosing ? (contacts || []).filter(person => {
    const searchable = (person.name + ' ' + person.email).toLowerCase()
    return !selected.includes(person.email) && words.every(word => searchable.includes(word))
  }).slice(0, 5) : []
  const directEmail = choosing && /^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(term) &&
    !selected.includes(term) && !matches.some(person => person.email === term)

  function choose(next) {
    setPlan(null)
    setChosen(next)
    setSearch('')
  }

  const load = useCallback(async (action, planToken, signal) => {
    const payload = action || choosing || source !== 'all' ? { action: action || 'preview', plan: planToken,
      source, ...(choosing ? {emails:selected} : {}) } : undefined
    const res = await fetch('/api/newsletter-schedule?id=' + encodeURIComponent(id), {
      method: payload ? 'POST' : 'GET', signal, cache: 'no-store',
      headers: { ...await authHeader(), 'Content-Type': 'application/json' },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    })
    const result = await res.json()
    if (!res.ok) throw Error(result.error || 'Could not read the newsletter schedule.')
    setError('')
    setPlan(result)
    return result
  }, [id, source, selected, choosing])

  useEffect(() => {
    const controller = new AbortController()
    load(undefined, undefined, controller.signal).catch(err => {
      if (!controller.signal.aborted) setError(err.message)
    })
    return () => controller.abort()
  }, [load])

  useEffect(() => {
    if (plan?.state !== 'scheduled') return
    const controller = new AbortController()
    const timer = setInterval(() => load(undefined, undefined, controller.signal).then(() => onChange?.()).catch(err => {
      if (!controller.signal.aborted) setError(err.message)
    }), 20000)
    return () => { controller.abort(); clearInterval(timer) }
  }, [load, onChange, plan?.state])

  async function change(action) {
    setError('')
    setBusy(true)
    try {
      await load(action, plan?.plan)
      await onChange?.()
    } catch (err) {
      if (action === 'start') await load().catch(() => {})
      setError(err.message)
    }
    finally { setBusy(false) }
  }

  async function saveBatch(event) {
    event.preventDefault()
    if (busy || !batchName?.trim() || !selected?.length) return
    setBusy(true)
    setBatchError('')
    try {
      batchId.current ||= crypto.randomUUID()
      const audience = chosen.map(person => {
        if (source !== 'website' && person.ambiguous) throw Error('Multiple selected contacts share this address. Remove the address and choose one record.')
        const collection = source === 'all' ? (person.id ? 'marketing' : 'website') : source
        return { source:collection, id:collection === 'marketing' ? person.id || person.email : person.email, email:person.email }
      })
      const saved = await newsletterBatchRequest({id:batchId.current, action:'save', draftId:draft.id,
        draftVersion:newsletterDraftVersion(draft), name:batchName.trim(), recipients:audience})
      onBatchSaved(saved)
      setBatchName(null)
      batchId.current = null
    } catch (err) { setBatchError(err.message) }
    finally { setBusy(false) }
  }

  const continuation = id === continuationIssueId
  const label = plan?.remaining === 1 ? 'subscriber' : 'subscribers'
  return <section className="w-full border-t border-warm-grey mt-3 pt-3 text-sm space-y-2" aria-label={continuation ? 'Newsletter schedule' : 'Subscribers'}>
    {error && <p role="alert">{error}</p>}
    {contacts && (!plan || plan.state === 'ready') && <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor={audienceId} className="label block">Audience</label>
          <select id={audienceId} className="input" value={source} disabled={busy} onChange={event => {
            setPlan(null)
            setSource(event.target.value)
          }}>
            <option value="all">All subscribers</option>
            <option value="marketing">Marketing Contacts</option>
            <option value="website">Website Signups</option>
          </select>
        </div>
        {!choosing && <button type="button" className="btn-secondary" disabled={busy} onClick={() => choose([])}>
          Choose people
        </button>}
      </div>
      {choosing && <>
        <label className="block">
          <span className="label">Find people by name or email</span>
          <input className="input w-full md:w-80" value={search} disabled={busy} onChange={event => setSearch(event.target.value)} />
        </label>
        {(matches.length > 0 || directEmail) && <ul className="divide-y divide-warm-grey">
          {[...matches, ...(directEmail ? [{email:term,name:term}] : [])].map(person => <li key={person.id || person.email}>
            <button type="button" className="text-left py-1 underline" disabled={busy}
              onClick={() => choose([...chosen, person])}>{person.name}</button>
          </li>)}
        </ul>}
        <div className="flex flex-wrap items-center gap-2">
          {chosen.map(person => <button key={person.email} type="button" className="btn-secondary" disabled={busy}
            aria-label={'Remove ' + person.name} onClick={() => choose(chosen.filter(value => value.email !== person.email))}>{person.name} ×</button>)}
          <button type="button" className="underline" disabled={busy} onClick={() => choose(undefined)}>Use whole audience</button>
        </div>
      </>}
    </div>}
    {draft && choosing && selected.length > 0 && (!plan || plan.state === 'ready') && (
      batchName === null ? <button type="button" className="btn-secondary" disabled={busy || selected.length > newsletterBatchRecipientLimit}
        onClick={() => setBatchName(draft.name)}>Save batch</button> :
        <form className="flex flex-wrap gap-2 items-end" onSubmit={saveBatch}>
          {batchError && <p role="alert" className="w-full text-red-700">{batchError}</p>}
          <label>Batch name<input className="input block" value={batchName} maxLength={160}
            onChange={event => setBatchName(event.target.value)} disabled={busy} required /></label>
          <button type="submit" className="btn-primary" disabled={busy || !batchName.trim()}>{busy ? 'Saving…' : 'Save batch'}</button>
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => {
            setBatchName(null)
            setBatchError('')
            batchId.current = null
          }}>Cancel</button>
        </form>
    )}
    {draft && selected?.length > newsletterBatchRecipientLimit && <p role="status">
      Choose up to {newsletterBatchRecipientLimit} people to save a batch.
    </p>}
    {!plan && !error && !continuation && <p role="status">Checking subscribers…</p>}
    {plan?.state === 'ready' && <>
      {continuation ?
        <p>{plan.remaining} remaining on the approved list. Shared OC allowance: {plan.dailyLimit} emails per UTC day.</p> :
        <p>{choosing && plan.remaining < selected.length && `${plan.remaining} of ${selected.length} selected eligible · `}
          Shared OC allowance: {plan.dailyLimit} emails per UTC day.</p>}
      <button type="button" className={continuation ? 'btn-secondary' : 'btn-primary'}
        onClick={() => change('start')} disabled={busy || !plan.remaining}>
        {busy ? 'Sending…' : continuation ? 'Schedule remaining subscribers' : plan.remaining ?
          `Send to ${plan.remaining} ${choosing ? 'selected ' : ''}${label}` : 'No subscribed recipients'}
      </button>
    </>}
    {plan && plan.state !== 'ready' && <>
      <p role="status">{labels[plan.state]} · {plan.sent} sent · {plan.remaining} remaining{plan.skipped ? ' · ' + plan.skipped + ' skipped' : ''}</p>
      {plan.nextAt && <p>Next send {formatOcDateTime(new Date(plan.nextAt).toISOString())}</p>}
      {plan.note && <p>{plan.note}</p>}
      {plan.state === 'scheduled' && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change('pause')}>Pause schedule</button>}
      {plan.state === 'paused' && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change('resume')}>Resume schedule</button>}
    </>}
  </section>
}
