import { useEffect, useMemo, useState } from 'react'
import { authHeader } from '../firebase'
import { formatOcDateTime } from '../ocTime'
import { contactName } from '../domain/marketingContact'

const filters = [
  ['all','All'], ['scheduled','Scheduled'], ['sent','Sent'], ['attention','Needs attention'],
]
const labels = {sent:'Sent',scheduled:'Scheduled',skipped:'Skipped',failed:'Failed'}
const sortTime = row => Math.max(row.lastOutcomeAt || 0,row.nextAt || 0)
const normalEmail = value => (value || '').trim().toLowerCase()

async function trackingRequest(signal, id) {
  const query = id ? '?' + new URLSearchParams({id}) : ''
  const response = await fetch('/api/campaign-tracking' + query,{headers:await authHeader(),signal,cache:'no-store'})
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Could not load campaign tracking.')
  return result
}

function matchesFilter(row, filter) {
  if (filter === 'scheduled') return row.counts.scheduled > 0 || row.state === 'scheduled'
  if (filter === 'sent') return row.counts.sent > 0
  if (filter === 'attention') return row.needsAttention || row.counts.skipped > 0
  return true
}

function summarize(row) {
  return Object.entries(labels).flatMap(([key,label])=>
    row.counts[key] ? [row.counts[key] + ' ' + label.toLowerCase()] : []).join(' · ') || 'No outcomes recorded'
}

function useTracking(reloadKey, id) {
  const [result,setResult] = useState(null)
  const [error,setError] = useState('')
  const [request,setRequest] = useState(0)

  useEffect(()=>{
    const controller = new AbortController()
    let loading = false
    async function load() {
      if (loading) return
      loading = true
      try {
        const data = await trackingRequest(controller.signal,id)
        if (!controller.signal.aborted) { setResult(data); setError('') }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      } finally { loading = false }
    }
    load()
    const timer = setInterval(()=>{ if (!document.hidden) load() },30000)
    return ()=>{ controller.abort(); clearInterval(timer) }
  },[id,reloadKey,request])

  return {result,error,retry:()=>setRequest(value=>value+1)}
}

function TrackerError({error,retry}) {
  return error && <p role="alert" className="text-sm text-red-700">
    {error} <button type="button" className="underline" onClick={retry}>Try again</button>
  </p>
}

function RecipientHistory({id,reloadKey,people,actions}) {
  const {result,error,retry} = useTracking(reloadKey,id)
  const [search,setSearch] = useState('')
  const words = search.trim().toLowerCase().split(/\s+/)
  const rows = (result?.recipients || []).map(row=>{
    const person = people.get(row.source + ':' + row.id) ||
      (row.email && people.get('email:' + normalEmail(row.email)))
    const matched = person && (!row.email || normalEmail(person.email) === normalEmail(row.email)) ? person : null
    return {...row, name:row.name || matched?.name,company:row.company || matched?.company,email:row.email || matched?.email}
  }).filter(row=>{
    const value = [row.name,row.company,row.email].join(' ').toLowerCase()
    return words.every(word=>value.includes(word))
  })

  return <div className="space-y-3 border-t border-warm-grey pt-3">
    <TrackerError error={error} retry={retry} />
    {!result && !error && <p role="status" className="text-sm text-ink-60">Loading recipients…</p>}
    {result?.note && <p className="text-sm text-ink-60">{result.note}</p>}
    {result?.unknownSkips > 0 && <p className="text-sm text-ink-60">
      {result.unknownSkips} {result.unknownSkips === 1 ? 'skip has' : 'skips have'} no recipient record in this older schedule.
    </p>}
    {result?.recipients.length > 0 && <label className="block">
      <span className="label">Search recipients by name, company or email</span>
      <input type="search" className="input w-full sm:max-w-96" value={search} onChange={event=>setSearch(event.target.value)} />
    </label>}
    {result && (!rows.length ? <p className="text-sm text-ink-60">
      {search.trim() ? 'No recipients match this search.' : 'No recipient outcomes recorded.'}
    </p> : <div className="overflow-x-auto">
      <table className="text-left text-sm w-full" aria-label="Recipient history">
        <thead className="text-ink-60"><tr>
          {['Name','Company','Email','Status','Time · Hong Kong','Reason'].map(label=>
            <th key={label} className="font-normal px-2 py-1">{label}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-warm-grey">
          {rows.map((row,index)=><tr key={row.source+':'+row.id+':'+row.email+':'+index}>
            <td className="px-2 py-2">{row.name || '—'}</td>
            <td className="px-2 py-2">{row.company || '—'}</td>
            <td className="px-2 py-2 break-all">{row.email || '—'}</td>
            <td className="px-2 py-2">{labels[row.status]}</td>
            <td className="px-2 py-2 whitespace-nowrap">{formatOcDateTime(row.time) || '—'}</td>
            <td className="px-2 py-2">{row.reason || '—'}</td>
          </tr>)}
        </tbody>
      </table>
    </div>)}
    {actions}
  </div>
}

export default function CampaignSendTracker({contacts,customers,reloadKey,renderActions}) {
  const {result,error,retry} = useTracking(reloadKey)
  const [filter,setFilter] = useState('all')
  const [open,setOpen] = useState(null)
  const people = useMemo(()=>{
    const names = new Map(), uniqueEmails = new Map()
    for (const contact of contacts) {
      const row = {name:contactName(contact),company:contact.company,email:contact.email}
      names.set('marketing:' + contact.id,row)
      const email = normalEmail(row.email)
      if (email) uniqueEmails.set(email,uniqueEmails.has(email) ? null : row)
    }
    for (const customer of customers) {
      names.set('customer:' + customer.id,{
        name:customer.contact_name,company:customer.company_name,email:customer.contact_emails?.[0],
      })
    }
    for (const [email,row] of uniqueEmails) if (row) names.set('email:' + email,row)
    return names
  },[contacts,customers])
  const rows = (result?.rows || []).filter(row=>matchesFilter(row,filter)).sort((a,b)=>sortTime(b)-sortTime(a))

  return <section aria-label="Send tracker" className="space-y-3">
    <p className="text-sm text-ink-60">Sent means Resend accepted the message. Delivery is not confirmed here.</p>
    <div role="group" aria-label="Filter sends" className="flex flex-wrap gap-2">
      {filters.map(([id,label])=><button key={id} type="button" className={'btn-secondary' + (filter===id ? ' ring-1 ring-brand-600' : '')}
        aria-pressed={filter===id} onClick={()=>{setFilter(id);setOpen(null)}}>{label}</button>)}
    </div>
    <TrackerError error={error} retry={retry} />
    {!result && !error && <p role="status" className="text-sm text-ink-60">Loading send history…</p>}
    {result && !rows.length && <p className="text-sm text-ink-60">No batches match this view.</p>}
    <ul aria-label="Campaign send history" className="space-y-2">
      {rows.map(row=>{
        const recent = row.lastSentAt || row.lastOutcomeAt
        return <li key={row.id} className="card p-4 space-y-3">
          <button type="button" aria-expanded={open===row.id} className="w-full text-left flex flex-wrap justify-between gap-x-3 gap-y-1"
            onClick={()=>setOpen(open===row.id ? null : row.id)}>
            <span className="min-w-0 font-medium break-words">{row.name}</span>
            <span className="text-sm">{summarize(row)}</span>
            <span className="w-full text-xs text-ink-60">
              {row.state === 'paused' ? 'Paused · ' : row.needsAttention ? 'Needs attention · ' : ''}
              {row.nextAt ? 'Next send ' + formatOcDateTime(row.nextAt) + ' HKT' :
                recent ? (row.lastSentAt ? 'Last sent ' : 'Last outcome ') + formatOcDateTime(recent) + ' HKT' : 'Send time unavailable'}
            </span>
          </button>
          {open===row.id && <RecipientHistory key={row.id} id={row.id} reloadKey={reloadKey} people={people} actions={renderActions(row.id)} />}
        </li>
      })}
    </ul>
  </section>
}
