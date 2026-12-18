import { useEffect, useMemo, useState } from 'react'
import { collection, doc, getDocFromServer, getDocsFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { compareCrystals, crystalPlan } from '../crystalReservation.js'
import { loadCrystalPreview, previewWarning } from '../crystalPreview.js'

export function useCrystalCheck(orderId, revision, items, rows, byId, inventory) {
  const [source, setSource] = useState(null)
  const [attempt, retry] = useState(0)
  const key = orderId && JSON.stringify([orderId, revision, attempt])
  useEffect(() => {
    let active = true
    setSource(null)
    if (!orderId) return
    loadCrystalPreview({
      readLines: async () => {
        const snap = await getDocsFromServer(collection(db, 'orders', orderId, 'lines'))
        return snap.docs.map(d => d.data())
      },
      readProduct: async id => (await getDocFromServer(doc(db, 'range_products', id))).data(),
      active: () => active,
      publish: data => { if (active) setSource({ key, ...data }) },
    }).catch(() => {
      if (active) setSource({ key, error: 'Could not read the saved order. Check manually.' })
    })
    return () => { active = false }
  }, [key, orderId])

  const [stockTimeout, setStockTimeout] = useState(null)
  useEffect(() => {
    if (!key || !inventory.loading) return
    const timer = setTimeout(() => setStockTimeout(key), 12000)
    return () => clearTimeout(timer)
  }, [key, inventory.loading])
  const stockError = inventory.error || (inventory.loading && stockTimeout === key ? 'deadline-exceeded' : null)
  const result = useMemo(() => {
    if (!key || source?.key !== key) return { loading: true }
    if (source.error) return { error: source.error }
    if (stockError) return { error: previewWarning(stockError, 'Crystal stock') }
    if (!source.lines || inventory.loading) return { loading: true, retrying: source.retrying }
    try {
      const plan = crystalPlan(source.lines, source.products, items, source.failures)
      return { ...plan, retrying: source.retrying, loading: source.retrying }
    } catch {
      return { error: 'Could not calculate the BOM. Check the saved lines and recipes.' }
    }
  }, [key, source, items, inventory.loading, stockError])
  const entries = result.required ? compareCrystals(result, rows, byId) : []
  const differences = entries.filter(e => e.status !== 'Match')
  const warnings = result.warnings || []
  const message = result.error || result.loading ? '\nBOM unavailable. Verify crystals manually.'
    : differences.length || warnings.length ? '\nCheck manual substitutions against the saved BOM.\n' +
      [...warnings, ...differences.map(e => e.code + ' · ' + e.status + ' · BOM ' + (e.qty || '—') + ' / selected ' + e.actual)].join('\n')
    : ''
  return { ...result, entries, message, refresh: () => {
    if (stockError) inventory.retry()
    retry(n => n + 1)
  } }
}

export default function CrystalReservationCheck({ check, stage, busy, onAdd }) {
  const { entries, warnings, loading, error, refresh } = check
  const missing = entries.filter(e => e.status === 'Missing')
  return (
    <section className="mb-4 border border-warm-grey p-3 text-xs" aria-label="Crystal BOM">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-semibold">Crystal BOM · saved order</h4>
        <button type="button" className="text-brand-600" disabled={loading || busy} onClick={refresh}>
          {check.retrying ? 'Retrying…' : loading ? 'Checking…' : error || check.partial ? 'Retry' : 'Refresh'}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-amber-800">BOM unavailable. {error}</p>}
      {!!warnings?.length && <div className="mt-2 text-amber-800">
        <strong>Incomplete BOM · quantities cover resolved lines only</strong>
        {warnings.map((w, i) => <p className="break-words" key={i}>{w}</p>)}
      </div>}
      {!!entries.length && <>
        <p className="my-2 text-ink-60">Current recipes for saved lines only. {stage === 'open' ? 'Choose a different crystal below to substitute.' : 'Check substitutions before production.'}</p>
        <div className="divide-y divide-warm-grey">
          {entries.map(e => (
            <div key={e.id} className="py-2">
              <div className="flex flex-wrap justify-between gap-1">
                <span className="break-all">{e.code} {e.name}</span>
                <strong className={e.status === 'Match' ? 'text-green-700' : 'text-amber-800'}>
                  {e.status}{['Short','Over'].includes(e.status) ? ' ' + Math.abs(e.delta) : ''}
                </strong>
              </div>
              <div className="mt-1 tabular-nums">BOM {e.qty || '—'} · {stage === 'open' ? 'Selected' : 'Reserved'} {e.actual} pcs</div>
              {e.sources && <div className="text-ink-60">{e.sources.join(' + ')}</div>}
            </div>
          ))}
        </div>
        {stage === 'open' && !!missing.length && <button type="button" disabled={busy || loading}
          className="btn-secondary text-xs mt-2" onClick={() => onAdd(missing)}>
          Add missing to draft ({missing.length})
        </button>}
      </>}
    </section>
  )
}
