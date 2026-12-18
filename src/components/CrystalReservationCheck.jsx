import { useEffect, useMemo, useState } from 'react'
import { collection, doc, getDocFromServer, getDocsFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { compareCrystals, crystalPlan, rangeLink } from '../crystalReservation.js'

async function savedBom(orderId) {
  const snap = await getDocsFromServer(collection(db, 'orders', orderId, 'lines'))
  const lines = snap.docs.map(d => d.data())
  const ids = new Set(lines.map(rangeLink).filter(Boolean))
  const products = new Map(await Promise.all([...ids].map(async id => {
    const product = await getDocFromServer(doc(db, 'range_products', id))
    return [id, product.data()]
  })))
  return { lines, products }
}

export function useCrystalCheck(orderId, revision, items, rows, byId) {
  const [source, setSource] = useState(null)
  const [attempt, retry] = useState(0)
  const key = orderId && JSON.stringify([orderId, revision, attempt])
  useEffect(() => {
    let active = true
    setSource(null)
    if (!orderId) return
    const timeout = setTimeout(() => {
      active = false
      setSource({ key, error: true })
    }, 12000)
    savedBom(orderId).then(
      data => { if (active) setSource({ key, data }) },
      () => { if (active) setSource({ key, error: true }) },
    ).finally(() => clearTimeout(timeout))
    return () => { active = false; clearTimeout(timeout) }
  }, [key, orderId])

  const result = useMemo(() => {
    if (!key || source?.key !== key) return { loading: true }
    if (!source.data) return { error: true }
    try {
      return crystalPlan(source.data.lines, source.data.products, items)
    } catch {
      return { error: true }
    }
  }, [key, source, items])
  const entries = result.required ? compareCrystals(result, rows, byId) : []
  const differences = entries.filter(e => e.status !== 'Match')
  const warnings = result.warnings || []
  const message = result.error || result.loading ? '\nBOM unavailable. Verify crystals manually.'
    : differences.length || warnings.length ? '\nCheck manual substitutions against the saved BOM.\n' +
      [...warnings, ...differences.map(e => e.code + ' · ' + e.status + ' · BOM ' + (e.qty || '—') + ' / selected ' + e.actual)].join('\n')
    : ''
  return { ...result, entries, message, refresh: () => retry(n => n + 1) }
}

export default function CrystalReservationCheck({ check, stage, busy, onAdd }) {
  const { entries, warnings, loading, error, refresh } = check
  const missing = entries.filter(e => e.status === 'Missing')
  return (
    <section className="mb-4 border border-warm-grey p-3 text-xs" aria-label="Crystal BOM">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-semibold">Crystal BOM · saved order</h4>
        <button type="button" className="text-brand-600" disabled={loading || busy} onClick={refresh}>
          {loading ? 'Checking…' : error ? 'Retry' : 'Refresh'}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-amber-800">BOM unavailable. Check crystals manually or retry.</p>}
      {!!warnings?.length && <div className="mt-2 text-amber-800">
        <strong>Incomplete BOM · check manually</strong>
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
        {stage === 'open' && !!missing.length && <button type="button" disabled={busy}
          className="btn-secondary text-xs mt-2" onClick={() => onAdd(missing)}>
          Add missing to draft ({missing.length})
        </button>}
      </>}
    </section>
  )
}
