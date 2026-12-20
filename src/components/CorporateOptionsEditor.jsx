import { useState } from 'react'
import { doc, runTransaction } from 'firebase/firestore'
import { db } from '../firebase'
import { publishedBasis } from '../domain/corporatePublication'
import { combinations, packagingChoices, packLabel, validateOptions } from '../domain/corporateOptions'
import { DEFAULT_MARKUP } from '../pricingCore'

const draftRows = product => (Array.isArray(product.corporate_options) ? product.corporate_options : []).map(row => ({
  pattern: String(row?.pattern ?? ''), without: row?.without ?? '', with: row?.with ?? '',
}))
const value = v => v === '' ? null : Number(v)

export default function CorporateOptionsEditor({ product, onSaved, busy, onBusy, onDirty }) {
  const [rows, setRows] = useState(() => draftRows(product))
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const basis = publishedBasis(product)
  let options, issue
  try {
    options = validateOptions(rows.map(r => ({
      pattern: r.pattern, without: value(r.without), with: value(r.with),
    })), basis)
  } catch (e) { issue = e.message }

  const changed = next => JSON.stringify(next) !== JSON.stringify(draftRows(product))
  const dirty = changed(rows)
  function change(next) {
    setRows(next)
    setMessage('')
    setError('')
    onDirty(changed(next))
  }
  function edit(i, field, v) {
    change(rows.map((row, j) => i === j ? { ...row, [field]: v } : row))
  }
  async function save(event) {
    event.preventDefault()
    if (!dirty || issue || saving || busy) return
    setSaving(true)
    onBusy(true)
    setError('')
    try {
      const ref = doc(db, 'products', product.id)
      await runTransaction(db, async tx => {
        const live = (await tx.get(ref)).data()
        if (!live || live.prices_signature !== product.prices_signature ||
            JSON.stringify(draftRows(live)) !== JSON.stringify(draftRows(product))) {
          throw Error('Another editor changed the product or its pricing. Copy your edits before reloading.')
        }
        tx.update(ref, { corporate_options: options })
      })
      setRows(draftRows({ corporate_options: options }))
      onSaved(options)
      onDirty(false)
      setMessage(options.length ? 'Options saved to the portal.' : 'Options removed. Base pricing still applies.')
    } catch (e) { setError(e.message) }
    finally { setSaving(false); onBusy(false) }
  }

  return (
    <form className="card p-5 mb-6" onSubmit={save}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-sm text-ink-80">Patterns &amp; packaging</h2>
        <button className="btn-secondary text-xs" type="button" disabled={busy || rows.length >= 30}
          onClick={() => change([...rows, { pattern: rows.length ? '' : 'Standard', without: rows.length ? '' : 0, with: '' }])}>
          + Add pattern
        </button>
      </div>
      <p className="text-xs mt-2 text-ink-60">Set the cost difference in HKD per piece. Enter 0 for the base product, add or subtract for each alternative, and leave unavailable choices blank.</p>
      <fieldset disabled={busy} className="min-w-0">
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-4 mt-4 gap-3 border-t border-warm-grey pt-3">
            <div className="col-span-2 text-xs text-ink-70">
              <span className="flex justify-between mb-1">Pattern {i + 1}
                <button type="button" className="text-brand-600 underline" aria-label={'Remove pattern '+(i+1)}
                  onClick={() => change(rows.filter((_, j) => j !== i))}>Remove</button>
              </span>
              <input className="input w-full" aria-label={'Pattern '+(i+1)} value={row.pattern} maxLength={60}
                placeholder="e.g. Stars" onChange={e => edit(i, 'pattern', e.target.value)} />
            </div>
            {packagingChoices.map(pack => (
              <label key={pack} className="text-xs text-ink-70">
                <span className="block mb-1">{packLabel(pack)}</span>
                <input className="input w-full text-right" aria-label={packLabel(pack)+' '+(i+1)}
                  type="number" step="0.001" placeholder="—" value={row[pack]}
                  onChange={e => edit(i, pack, e.target.value)} />
              </label>
            ))}
          </div>
        ))}
      </fieldset>
      {issue && <p className="text-xs mt-3 text-amber-800" role="alert">{issue}</p>}
      {options?.length > 0 && (basis ? (
        <div className="mt-4 overflow-x-auto">
          <p className="text-xs text-ink-70 mb-2">Preview in HKD using the last published costs and default markup. Actual buyer prices follow their own terms.</p>
          <table className="w-full text-xs text-right">
            <thead><tr><th className="text-left py-2">Option</th>{basis.map(t => <th className="pl-3 whitespace-nowrap" key={t.quantity}>{t.quantity} pcs</th>)}</tr></thead>
            <tbody>{combinations(options).map(o => (
              <tr className="border-t border-warm-grey" key={o.pattern+':'+o.packaging}>
                <td className="text-left py-2 break-words">{o.pattern} · {packLabel(o.packaging)}</td>
                {basis.map(t => <td key={t.quantity}>{Math.ceil((t.costHKD + o.delta) * DEFAULT_MARKUP)}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="text-xs text-amber-800 mt-3">Publish complete base prices to calculate alternatives. Until then adjusted options are enquiry only.</p>)}
      {dirty && (
        <div className="mt-4">
          <p className="text-xs text-ink-70 mb-3">{rows.length ? 'Save updates portal options immediately. Saved documents stay unchanged.' : 'Saving removes all options from the portal.'}</p>
          <div className="flex gap-2 flex-wrap">
            <button type="submit" className="btn-primary text-xs" disabled={busy || !!issue}>{saving ? 'Saving…' : 'Save options'}</button>
            <button type="button" className="btn-secondary text-xs" disabled={busy} onClick={() => change(draftRows(product))}>Cancel</button>
          </div>
        </div>
      )}
      {error && <p className="text-xs mt-3 text-red-600" role="alert">{error}</p>}
      {message && <p className="text-xs mt-3 text-green-700" role="status">{message}</p>}
    </form>
  )
}
