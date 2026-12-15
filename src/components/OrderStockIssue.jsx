import { formatOcDate } from '../ocTime.js'
import { useState, useEffect, useRef } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { computeOrderIssue, reserveForOrder, produceForOrder, releaseForOrder, reverseProduceForOrder, adjustReservedLine, addReservedLine, removeReservedLine, metalOrderConfig } from '../orderStock'
import { gapsOf } from '../orderStockStatus'
import { loadComponents, availableOf } from '../criticalComponents'
import { downloadCsv } from '../exportCsv'
import EditableQty from './EditableQty'
import { Lock, Factory, RotateCcw, AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Download, Plus, Trash2 } from 'lucide-react'

// Order → component stock card (V7.13a R1). Two-stage, matching the ERP:
// Reserve at confirmation (allocated, on-hand unchanged) → Production-in when
// built (consumed). Both reversible. Metal lines come from the BOM explosion.

const cfg = metalOrderConfig
const fmt = n => (Number.isFinite(Number(n)) ? Number(n).toLocaleString() : '0')

export default function OrderStockIssue(props) {
  return <MetalStockPanel key={props.orderId} {...props} />
}

function MetalStockPanel({ orderId, orderLabel }) {
  const [state, setState] = useState({ stage: 'open', at: null, lines: [], gaps: { missing: [], unmatched: [], count: 0 } })
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [library, setLibrary] = useState([])

  const pending = useRef(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!orderId) return
    return onSnapshot(doc(db, 'orders', orderId), snap => {
      const d = snap.data() || {}
      const o = cfg.order
      const committed = !!d[o.committed] || !!d[o.legacyIssued]
      const reserved = !!d[o.reserved]
      const stage = committed ? 'committed' : reserved ? 'reserved' : 'open'
      const at = committed ? (d[o.committedAt] || d[`${o.legacyIssued}_at`] || null) : reserved ? d[o.reservedAt] : null
      const lines = (d[o.lines]?.length ? d[o.lines] : d[o.legacyLines]) || []
      if (pending.current && pending.current.stage !== stage) pending.current = null
      setState({ stage, at, lines, gaps: gapsOf(d, cfg), ready: true })
      // Invalidate on the actual stage change. Clearing on reserve completion
      // can start an open preview before the reserved snapshot arrives.
      if (stage !== 'open') setPreview(null)
    })
  }, [orderId])

  // One fresh library per preview, shared with the picker. Reserved orders
  // need only the picker. Produced-in orders use saved lines until export.
  useEffect(() => {
    if (!open || !state.ready) return
    setLoadFailed(false)
    if (state.stage === 'committed') return
    const needsPreview = state.stage === 'open'
    if ((needsPreview && preview) || (!needsPreview && library.length)) return

    let active = true
    setLoading(true)
    setError('')
    // Share an unfinished request across collapse/reopen, never across stages.
    if (pending.current?.stage !== state.stage) {
      const components = loadComponents({ throwOnError: true })
      const request = Promise.all([components, needsPreview ? computeOrderIssue(orderId, components) : null])
      pending.current = { stage: state.stage, request }
    }
    const { request } = pending.current
    request.then(([rows, issue]) => {
      if (!active || pending.current?.request !== request) return
      setLibrary(rows)
      if (needsPreview) setPreview(issue)
    }, () => {
      if (active && pending.current?.request === request) setLoadFailed(true)
    }).finally(() => {
      if (pending.current?.request === request) pending.current = null
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [open, orderId, state.ready, state.stage, preview, library.length, retry])

  async function run(fn, confirmMsg) {
    if (confirmMsg && !window.confirm(confirmMsg)) return
    setBusy(true); setError('')
    try { await fn() }
    catch (e) { setError(e.message || 'Action failed.') }
    finally { setBusy(false) }
  }

  const doReserve = () => {
    const lines = (preview?.items || []).map(it => ({ component_id: it.component_id, code: it.code, qty: it.required }))
    const gaps = { missing: preview?.missing || [], unmatched: preview?.unmatched || [] }
    const gapCount = gaps.missing.length + gaps.unmatched.length
    run(() => reserveForOrder(cfg, orderId, orderLabel, lines, gaps),
      `Reserve components for order ${orderLabel}? Stock is allocated to this order (still physically on hand).`
        + (gapCount ? `\n\n${gapCount} line(s) CANNOT be reserved and will be recorded as a gap on this order.` : ''))
  }
  const doProduce = () => run(() => produceForOrder(cfg, orderId, orderLabel),
    `Production-in for order ${orderLabel}? This consumes the reserved components into finished goods.`)
  const doRelease = () => run(() => releaseForOrder(cfg, orderId, orderLabel),
    `Release the reservation for order ${orderLabel}? Components return to free stock.`)
  const doReverse = () => run(() => reverseProduceForOrder(cfg, orderId, orderLabel),
    `Reverse production-in for order ${orderLabel}? Consumed components return to stock.`)
  const doAdjust = (lineId, code, newQty) => run(
    () => adjustReservedLine(cfg, orderId, orderLabel, lineId, newQty),
    `Change the reserved quantity for ${code} to ${fmt(newQty)}? The difference is reserved or released on the component ledger.`)
  const doAddLine = (component_id, code, qty) => run(
    () => addReservedLine(cfg, orderId, orderLabel, { component_id, code, qty }),
    `Add ${code} × ${fmt(qty)} to this reservation? This reserves it on the component ledger.`)
  const doRemoveLine = (lineId, code) => run(
    () => removeReservedLine(cfg, orderId, orderLabel, lineId),
    `Remove ${code} from this reservation? Its reserved quantity returns to free stock.`)

  // Preview-stage edits (before Reserve) — pure local state, nothing is
  // persisted until "Reserve components" is clicked, which reserves exactly
  // whatever is in `preview.items` at that moment. Lets a deviation from the
  // BOM (a substitute part, an extra add-on, a part this run skips) be fixed
  // before it's ever written to the ledger.
  const byLibId = Object.fromEntries(library.map(c => [c.id, c]))
  const updatePreviewQty = (component_id, newQty) => setPreview(p => ({
    ...p,
    items: p.items.map(it => it.component_id === component_id
      ? { ...it, required: newQty, after: it.inStock - newQty, manual: true }
      : it),
  }))
  const removePreviewItem = component_id => setPreview(p => ({
    ...p, items: p.items.filter(it => it.component_id !== component_id),
  }))
  const addPreviewItem = (component_id, qty) => {
    const c = byLibId[component_id]
    if (!c) return
    // inStock here is AVAILABLE (on-hand − already reserved), matching
    // computeOrderIssue/mrp.js's own r.inStock exactly (mrp.js: "'In stock'
    // for planning = AVAILABLE... reserved parts can't cover new demand").
    const inStock = availableOf(c)
    setPreview(p => ({
      ...p,
      items: [...p.items, { component_id, code: c.code, name: c.name, required: qty, inStock, after: inStock - qty, manual: true }],
    }))
  }

  const dateStr = state.at?.toDate ? formatOcDate(state.at.toDate(), {}) : null

  // Export the components for this production order (XiangXia, 2026-07-23).
  //
  // What is exportable depends on the stage: before reserving there is a full
  // preview (need / in stock / after), afterwards only the code and qty that
  // were actually reserved or consumed are stored on the order. Rather than
  // export a thin file, the stored lines are enriched with names at click time
  // — a one-shot read, so no extra subscription on every order page.
  const [exporting, setExporting] = useState(false)
  const exportable = state.stage === 'open' ? (preview?.items || []) : state.lines
  async function doExport() {
    setExporting(true); setError('')
    try {
      const stem = `components_${String(orderLabel || orderId).replace(/[^\w.-]+/g, '-')}`
      if (state.stage === 'open') {
        downloadCsv(`${stem}_required`, [
          { label: 'Component', value: r => r.code, text: true },
          { label: 'Name', value: r => r.name || '' },
          { label: 'Required', value: r => r.required },
          { label: 'In stock', value: r => r.inStock },
          { label: 'After reserve', value: r => r.after },
        ], preview.items)
        return
      }
      // Reserved / produced-in: stored lines carry code and qty only.
      let nameByCode = {}
      try {
        const lib = await loadComponents()
        nameByCode = Object.fromEntries(lib.map(c => [String(c.code || '').toUpperCase(), c.name || '']))
      } catch { /* names are a nicety; the code and qty still export */ }
      downloadCsv(`${stem}_${state.stage === 'committed' ? 'consumed' : 'reserved'}`, [
        { label: 'Component', value: r => r.code, text: true },
        { label: 'Name', value: r => nameByCode[String(r.code || '').toUpperCase()] || '' },
        { label: 'Qty', value: r => r.qty },
      ], state.lines)
    } catch (e) {
      setError(e.message || 'Could not export.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="card p-4">
      <button type="button" onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between gap-2 text-left">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink-80">
          {open ? <ChevronDown size={15} className="text-ink-60" /> : <ChevronRight size={15} className="text-ink-60" />}
          Component stock
        </span>
        <StageChip stage={state.stage} dateStr={dateStr} gapCount={state.gaps.count} />
      </button>

      {open && (
        <div className="mt-3">
          {state.stage !== 'open' && <GapNotice gaps={state.gaps} />}
          {exportable.length > 0 && (
            <div className="flex justify-end -mt-1 mb-2">
              <button type="button" onClick={doExport} disabled={exporting}
                      className="inline-flex items-center gap-1.5 text-xs text-brand-600 hover:text-brand-800 disabled:opacity-50"
                      title="Export this order's components as a CSV for Excel">
                <Download size={13} /> {exporting ? 'Exporting…' : 'Export CSV'}
              </button>
            </div>
          )}
          {state.stage === 'committed' ? (
            <>
              <p className="text-xs text-ink-60 mb-2">{state.lines.length} component(s) consumed (production-in) for this order.</p>
              <LinesTable lines={state.lines} />
              <button type="button" onClick={doReverse} disabled={busy}
                className="mt-3 inline-flex items-center gap-1.5 text-sm text-amber-700 hover:text-amber-800 disabled:opacity-50">
                <RotateCcw size={14} /> {busy ? 'Reversing…' : 'Reverse production-in (return to stock)'}
              </button>
            </>
          ) : state.stage === 'reserved' ? (
            <>
              <p className="text-xs text-ink-60 mb-2">{state.lines.length} component(s) reserved — on the line, not yet consumed. Edit a quantity, remove a line, or add one if this run isn’t standard.</p>
              <LinesTable lines={state.lines} onAdjust={doAdjust} onRemove={doRemoveLine} busy={busy} />
              <AddComponentRow
                library={library}
                excludeIds={state.lines.map(l => l.component_id)}
                busy={busy}
                onAdd={doAddLine}
              />
              <div className="mt-3 flex items-center gap-3 flex-wrap">
                <button type="button" onClick={doProduce} disabled={busy} className="inline-flex items-center gap-1.5 btn-primary text-sm">
                  <Factory size={14} /> {busy ? 'Working…' : 'Production-in (consume)'}
                </button>
                <button type="button" onClick={doRelease} disabled={busy}
                  className="inline-flex items-center gap-1.5 text-sm text-amber-700 hover:text-amber-800 disabled:opacity-50">
                  <RotateCcw size={14} /> Release reservation
                </button>
              </div>
            </>
          ) : loading ? (
            <p className="text-sm text-ink-60 py-3 text-center">Computing requirements…</p>
          ) : preview ? (
            <>
              {preview.items.length === 0 ? (
                <p className="text-sm text-ink-60 py-2">No metal-component BOM on this order — add one below if this run needs a component anyway.</p>
              ) : (
                <PreviewTable items={preview.items} onAdjust={updatePreviewQty} onRemove={removePreviewItem} busy={busy} />
              )}
              <AddComponentRow
                library={library}
                excludeIds={preview.items.map(it => it.component_id)}
                busy={busy}
                onAdd={(id, code, qty) => addPreviewItem(id, qty)}
              />
              {preview.items.length > 0 && (
                <button type="button" onClick={doReserve} disabled={busy} className="mt-3 inline-flex items-center gap-1.5 btn-primary text-sm">
                  <Lock size={14} /> {busy ? 'Reserving…' : 'Reserve components'}
                </button>
              )}
              {(preview.missing?.length > 0 || preview.unmatched?.length > 0) && (
                <div className="mt-3 flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-none px-3 py-2">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <div>
                    {preview.missing?.length > 0 && <p>{preview.missing.length} BOM part(s) not in the component ledger — won’t be reserved: {preview.missing.map(m => m.code).join(', ')}.</p>}
                    {preview.unmatched?.length > 0 && <p>{preview.unmatched.length} Crystocraft Range line(s) not matched to a product — no BOM to reserve.</p>}
                  </div>
                </div>
              )}
            </>
          ) : null}
          {loadFailed && <p role="alert" className="text-xs text-red-600 mt-2">
            Could not load component stock.
            <button type="button" className="ml-2 underline" onClick={() => setRetry(n => n + 1)}>Retry</button>
          </p>}
          {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
        </div>
      )}
    </div>
  )
}

function StageChip({ stage, dateStr, gapCount }) {
  // A gap outranks the stage: "produced-in, but 2 parts were never reserved" is
  // the state that used to be indistinguishable from a clean one.
  if (gapCount > 0) return (
    <span className="inline-flex items-center gap-1 text-xs text-amber-700 font-medium">
      <AlertTriangle size={13} /> {stage === 'committed' ? 'Produced-in' : 'Reserved'} · {gapCount} gap{gapCount > 1 ? 's' : ''}
    </span>
  )
  if (stage === 'committed') return <span className="inline-flex items-center gap-1 text-xs text-green-700"><CheckCircle2 size={13} /> Produced-in{dateStr ? ` · ${dateStr}` : ''}</span>
  if (stage === 'reserved') return <span className="inline-flex items-center gap-1 text-xs text-amber-600"><Lock size={12} /> Reserved{dateStr ? ` · ${dateStr}` : ''}</span>
  // Not a hint — this is the state that quietly drifts stock, so it reads as one.
  return <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium"><AlertTriangle size={13} /> not recorded</span>
}

// The gaps recorded at reserve time, shown for as long as the reservation
// lives. Before V7.16 this existed only in the pre-reserve preview.
function GapNotice({ gaps }) {
  if (!gaps?.count) return null
  return (
    <div className="mb-3 flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-none px-3 py-2">
      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
      <div>
        <p className="font-medium">{gaps.count} line(s) were never reserved — this order's consumption is incomplete.</p>
        {gaps.missing.length > 0 && <p className="mt-0.5">Not in the component ledger: {gaps.missing.map(m => m.code).join(', ')}.</p>}
        {gaps.unmatched.length > 0 && <p className="mt-0.5">Not matched to the Range: {gaps.unmatched.map(u => u.label).join(', ')}.</p>}
      </div>
    </div>
  )
}

// items: BOM-derived rows, optionally flagged `manual: true` for a
// hand-added one (never confuse it for a BOM-exact figure — L-C,
// RESERVE-QTY-EDIT-AUDIT.md). onAdjust/onRemove are only passed while still
// in the editable preview stage.
function PreviewTable({ items, onAdjust, onRemove, busy }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-2xs uppercase tracking-wide text-ink-60 text-left border-b border-ivory-dark">
            <th className="py-1.5 pr-2 font-medium">Component</th>
            <th className="py-1.5 pr-2 font-medium text-right">Need</th>
            <th className="py-1.5 pr-2 font-medium text-right">In stock</th>
            <th className="py-1.5 font-medium text-right">After reserve</th>
            {onRemove && <th className="py-1.5 pl-2 w-6" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-warm-grey">
          {items.map(it => (
            <tr key={it.component_id}>
              <td className="py-1.5 pr-2">
                <span className="font-mono text-xs">{it.code}</span>{it.name ? <span className="text-ink-60"> · {it.name}</span> : ''}
                {it.manual && <span className="ml-1.5 text-2xs uppercase tracking-wide text-brand-600">manual</span>}
              </td>
              <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-amber-700">
                {onAdjust
                  ? <EditableQty value={it.required} busy={busy} onSave={n => onAdjust(it.component_id, n)} />
                  : fmt(it.required)}
              </td>
              <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink-60">{fmt(it.inStock)}</td>
              <td className={`py-1.5 text-right font-mono tabular-nums ${it.after < 0 ? 'text-red-600 font-semibold' : 'text-green-700'}`}>{fmt(it.after)}</td>
              {onRemove && (
                <td className="py-1.5 pl-2 text-right">
                  <button type="button" onClick={() => onRemove(it.component_id)} className="text-platinum hover:text-red-500" title="Remove this component from the reservation">
                    <Trash2 size={14} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LinesTable({ lines, onAdjust, onRemove, busy }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <tbody className="divide-y divide-warm-grey">
          {lines.map((l, i) => (
            <tr key={l.component_id || i}>
              <td className="py-1.5 pr-2"><span className="font-mono text-xs">{l.code}</span></td>
              <td className="py-1.5 text-right">
                {onAdjust
                  ? <EditableQty value={l.qty} busy={busy} onSave={n => onAdjust(l.component_id, l.code, n)} />
                  : <span className="font-mono tabular-nums text-ink-70">{fmt(l.qty)}</span>}
              </td>
              {onRemove && (
                <td className="py-1.5 pl-2 text-right w-6">
                  <button type="button" onClick={() => onRemove(l.component_id, l.code)} disabled={busy}
                    className="text-platinum hover:text-red-500 disabled:opacity-50" title="Remove this component from the reservation">
                    <Trash2 size={14} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Shared "add a component that isn't already on the list" picker — same
// shape at both the preview and reserved stages, just wired to a different
// onAdd. Mirrors OrderInventoryIssue.jsx's existing add-row UX (crystals/
// packaging), since that panel has always allowed hand-picking a line where
// this one previously only ever showed the BOM explosion.
function AddComponentRow({ library, excludeIds, busy, onAdd }) {
  const [componentId, setComponentId] = useState('')
  const [qty, setQty] = useState('')
  const excluded = new Set(excludeIds)
  const options = library.filter(c => !excluded.has(c.id))
  const selected = library.find(c => c.id === componentId)

  function add() {
    const n = Math.round(Number(qty))
    if (!componentId || !Number.isFinite(n) || n <= 0) return
    onAdd(componentId, selected?.code || '', n)
    setComponentId(''); setQty('')
  }

  if (options.length === 0 && !componentId) return null
  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:items-center mt-2">
      <select className="input text-sm flex-1" value={componentId} onChange={e => setComponentId(e.target.value)}>
        <option value="">— add a component —</option>
        {options.map(c => <option key={c.id} value={c.id}>{c.code}{c.name ? ` · ${c.name}` : ''}</option>)}
      </select>
      <div className="flex gap-2 items-center">
        <input className="input text-sm w-24 text-right tabular-nums" inputMode="numeric" value={qty}
               onChange={e => setQty(e.target.value.replace(/[^\d]/g, ''))} placeholder="Qty" />
        <button type="button" onClick={add} disabled={busy || !componentId || !qty}
          className="inline-flex items-center gap-1 text-sm text-brand-600 hover:text-brand-800 disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
          <Plus size={14} /> Add
        </button>
      </div>
    </div>
  )
}
