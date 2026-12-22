import { ocDateOnly } from '../../ocTime.js'
import { useMemo, useState } from 'react'
import { EXACT_DRAFT_RECIPIENT_LIMIT, exactOutreachRecipients } from '../../exactOutreachRecipients.js'

const recipientKey = ({ customerId, email }) => JSON.stringify([customerId, email])

function Recipient({ row }) {
  return (
    <span className="min-w-0 break-words">
      <span className="block text-ink">{[row.name, row.company].filter(Boolean).join(' · ') || 'Unnamed customer'}</span>
      {row.email && <span className="block text-xs text-ink-70">{row.email}</span>}
      {row.problem && <span className="block text-xs text-ink-70">{row.problem}</span>}
    </span>
  )
}

export default function DailyDraftsExactRecipients({ customers, customersError, retryCustomers, generating, hasMaster, create }) {
  const [reviewDate, setReviewDate] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [outcomes, setOutcomes] = useState(new Map())
  const [error, setError] = useState('')
  const rows = useMemo(() => customers?.flatMap(exactOutreachRecipients) || [], [customers])
  const searchTerms = search.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const matches = searchTerms.length ? rows.filter(row => {
    const description = [row.name, row.company, row.email].join(' ').toLowerCase()
    return searchTerms.every(term => description.includes(term))
  }) : []
  const full = selected.length >= EXACT_DRAFT_RECIPIENT_LIMIT

  async function handleCreate() {
    if (reviewDate && reviewDate < ocDateOnly(Date.now())) return setError('Choose today or a future Hong Kong review date.')
    setError('')
    try {
      const results = await create(selected.map(({ customerId, email }) => ({ customerId, email })), reviewDate || undefined)
      setOutcomes(new Map(results.map(result => [recipientKey(result), result])))
    } catch (e) {
      setError(e.message || 'Could not create the selected drafts.')
    }
  }

  return (
    <section className="space-y-3">
      <label className="block text-sm">
        Find saved customers by company, name or email
        <input type="search" className="input mt-1 max-w-md" value={search}
          onChange={event => setSearch(event.target.value)} disabled={generating || !customers} />
      </label>
      {customersError && <p role="alert" className="text-sm text-red-700">{customersError} <button type="button" className="underline" disabled={generating} onClick={retryCustomers}>Retry customers</button></p>}
      {!customers && !customersError && <p role="status">Loading customers…</p>}
      {!!customers && !!searchTerms.length && !matches.length && <p role="status">No matching customers.</p>}
      {!!matches.length && (
        <ul aria-label="Matching customer addresses" className="max-h-56 divide-y divide-ink-10 overflow-auto border border-ink-10">
          {matches.slice(0, 30).map((row, index) => {
            const alreadySelected = selected.some(value => recipientKey(value) === recipientKey(row))
            return (
              <li key={recipientKey(row) + index} className="flex items-center justify-between gap-3 p-2 text-sm">
                <Recipient row={row} />
                {!row.problem && (
                  <button type="button" className="btn-ghost" disabled={generating || alreadySelected || full}
                    aria-label={alreadySelected ? undefined : 'Select ' + row.email}
                    onClick={() => setSelected(previous => [...previous, row])}>
                    {alreadySelected ? 'Selected' : 'Select'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {matches.length > 30 && <p className="text-xs text-ink-70">Showing 30 of {matches.length} matches. Narrow your search to see more.</p>}
      {!!selected.length && (
        <ul aria-label="Selected customer addresses" className="divide-y divide-ink-10">
          {selected.map(row => {
            const key = recipientKey(row)
            const result = outcomes.get(key)
            return (
              <li key={key} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <Recipient row={row} />
                  {result && <p role="status" className="text-xs text-ink-70">
                    {result.status === 'created' ? 'Draft created. Open Pending Review to edit.' : result.reason}
                  </p>}
                </div>
                <button type="button" className="btn-ghost" disabled={generating} aria-label={'Remove ' + row.email}
                  onClick={() => setSelected(previous => previous.filter(value => recipientKey(value) !== key))}>Remove</button>
              </li>
            )
          })}
        </ul>
      )}
      <label className="block text-sm">
        Review on (optional, Hong Kong)
        <input className="input mt-1 max-w-xs block" type="date" min={ocDateOnly(Date.now())} value={reviewDate} disabled={generating}
          onChange={event => setReviewDate(event.target.value)} />
        <span className="block text-xs text-ink-70 mt-1">Dated drafts stay in Pending Review for individual approval. No automatic send. Open enquiries and cooldowns still block sending.</span>
      </label>
      {full && <p className="text-sm">You’ve selected {EXACT_DRAFT_RECIPIENT_LIMIT} addresses.</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="button" className="btn-primary" disabled={generating || !hasMaster || !selected.length} onClick={handleCreate}>
        {generating ? 'Creating drafts…' : 'Create selected drafts'}
      </button>
    </section>
  )
}
