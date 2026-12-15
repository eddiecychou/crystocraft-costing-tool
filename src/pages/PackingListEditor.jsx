import { packingItemUnit, packingItemTierRemarks } from '../packingUnits'
import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { CheckCircle2, AlertTriangle, Plus, Trash2, RefreshCw, Package, Star, Pencil, Copy, FileText, ChevronUp, ChevronDown } from 'lucide-react'
import {
  PL_STATUSES, CARTON_MODES,
  buildFullCartonPlan, calcPackedVsOrdered, derivedCbm, effectiveGw,
  loadRangeProductsWithPacking,
  loadPackingSelection, newPackingScenario, updatePackingList,
  selectScenario, deleteScenario, watchPackingSelection,
  savePackingScenario, loadPackingScenario,
  PALLET_WEIGHT_KG, palletDimCbm, palletisedTotals,
} from '../packing'

// ── Helpers ───────────────────────────────────────────────────────────────────
function newCarton(seq = 1, pack_mode = 'single') {
  return {
    _localId: crypto.randomUUID(), id: null,
    carton_seq: seq, carton_count: 1,
    pallet_no: 1,
    pack_mode,
    packaging_code: '',
    gw_kg_standard: null, gw_kg_actual: null,
    length_cm: null, width_cm: null, height_cm: null,
    cbm_per_carton: null, nw_kg: null,
    is_estimate: true, notes: '',
    contents: [],
  }
}

function newContent() {
  return { _localId: crypto.randomUUID(), id: null, item_code: '', description: '', qty: '', order_line_id: '' }
}

function nextSeq(cartons) {
  if (!cartons.length) return 1
  const last = cartons[cartons.length - 1]
  return (parseInt(last.carton_seq) || 1) + (parseInt(last.carton_count) || 1)
}

// ── Sub-components ────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const s = PL_STATUSES.find(x => x.value === status) || PL_STATUSES[0]
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${s.style}`}>{s.label}</span>
}

function PackedVsOrdered({ packableLines, cartons }) {
  const rows = useMemo(() => calcPackedVsOrdered(packableLines, cartons), [packableLines, cartons])
  if (!rows.length) return null
  const allOk = rows.every(r => r.packed === r.ordered)
  return (
    <div className={`rounded-none border p-4 ${allOk ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
      <div className="flex items-center gap-2 mb-3">
        {allOk
          ? <CheckCircle2 size={15} className="text-green-600" />
          : <AlertTriangle size={15} className="text-amber-600" />}
        <span className={`text-sm font-medium ${allOk ? 'text-green-700' : 'text-amber-700'}`}>
          {allOk ? 'All quantities reconciled' : 'Quantity mismatch — resolve before marking Final'}
        </span>
      </div>
      <div className="space-y-1">
        {rows.map(r => {
          const ok   = r.packed === r.ordered
          const diff = r.packed - r.ordered
          return (
            <div key={r.key} className="flex items-center justify-between text-xs gap-4">
              <span className="font-mono text-ink-70 shrink-0">{r.item_code}</span>
              <span className="text-ink-60 truncate flex-1">{r.description}</span>
              <span className={`shrink-0 font-medium ${ok ? 'text-green-700' : 'text-amber-700'}`}>
                {r.packed} / {r.ordered} {ok ? '✓' : diff > 0 ? `+${diff} over` : `${diff} short`}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Per-carton card ───────────────────────────────────────────────────────────
function LinePicker({ packableLines, orderLineId, itemCode, onSelect }) {
  if (!packableLines?.length) return null
  const matchedId = orderLineId ||
    packableLines.find(l => l.item_code && l.item_code === itemCode)?.id || ''
  return (
    <select
      className="input py-1 text-xs w-44 shrink-0"
      value={matchedId}
      onChange={e => {
        const line = packableLines.find(l => l.id === e.target.value)
        onSelect(line || null)
      }}
      title="Pick from order lines — auto-fills code & description"
    >
      <option value="">– free text –</option>
      {packableLines.map(l => (
        <option key={l.id} value={l.id}>
          {[l.item_code, l.description].filter(Boolean).join(' · ')}
        </option>
      ))}
    </select>
  )
}

function CartonCard({ carton, packableLines, palletCount, onChange, onRemove, onMoveUp, onMoveDown, isFirst, isLast }) {
  const c = carton
  const mode = c.pack_mode === 'mixed' ? 'mixed' : 'single'
  const seqEnd = parseInt(c.carton_seq) + parseInt(c.carton_count || 1) - 1
  const seqLabel = parseInt(c.carton_count) > 1 ? `CTN ${c.carton_seq}–${seqEnd}` : `CTN ${c.carton_seq}`
  const cbm = derivedCbm(c)
  // Net above gross is physically impossible, so it is always a typo in one of
  // the two. Flagged on the field rather than blocked — the person entering it
  // knows which number they are sure of.
  const nwOverGw = c.nw_kg != null && effectiveGw(c) != null && c.nw_kg > effectiveGw(c)
  const contents = c.contents?.length ? c.contents : [newContent()]
  const extraItems = Math.max(0, contents.length - 1)

  function patchDims(field, val) {
    const updated = { ...c, [field]: val === '' ? null : parseFloat(val) || null }
    const l = parseFloat(updated.length_cm), w = parseFloat(updated.width_cm), h = parseFloat(updated.height_cm)
    onChange({ ...updated, cbm_per_carton: l && w && h ? Math.round(l * w * h / 1e6 * 1e6) / 1e6 : c.cbm_per_carton, is_estimate: false })
  }
  function patchFirstContent(patch) {
    onChange({ ...c, contents: contents.map((it, i) => (i === 0 ? { ...it, ...patch } : it)) })
  }
  function setMode(next) {
    onChange({ ...c, pack_mode: next, contents: c.contents?.length ? c.contents : [newContent()] })
  }
  function addItem() { onChange({ ...c, contents: [...contents, newContent()] }) }
  function updateItem(i, patch) { onChange({ ...c, contents: contents.map((it, j) => (j === i ? { ...it, ...patch } : it)) }) }
  function removeItem(i) {
    const next = contents.filter((_, j) => j !== i)
    onChange({ ...c, contents: next.length ? next : [newContent()] })
  }

  // Build pallet number options: at least 1..current, plus up to palletCount
  const maxPallet = Math.max(palletCount, parseInt(c.pallet_no) || 1)
  const palletOptions = Array.from({ length: maxPallet }, (_, i) => i + 1)

  return (
    <div className="border border-warm-grey rounded-none overflow-hidden mb-3">
      {/* Carton header */}
      <div className="bg-ivory px-4 py-3 flex flex-wrap items-center gap-3">
        {/* Reorder — move this carton up/down; renumbers to match physical stacking */}
        <div className="flex flex-col -my-1">
          <button type="button" onClick={onMoveUp} disabled={isFirst} title="Move up"
            className="text-ink-60 hover:text-brand-600 disabled:opacity-25 disabled:hover:text-ink-60 leading-none"><ChevronUp size={14} /></button>
          <button type="button" onClick={onMoveDown} disabled={isLast} title="Move down"
            className="text-ink-60 hover:text-brand-600 disabled:opacity-25 disabled:hover:text-ink-60 leading-none"><ChevronDown size={14} /></button>
        </div>
        <span className="text-sm font-medium text-ink-80 min-w-[78px]">{seqLabel}</span>

        {/* Pallet assignment */}
        <div className="flex items-center gap-1">
          <span className="text-xs text-ink-60">Plt</span>
          <select
            className="input py-1 text-xs w-14"
            value={c.pallet_no || 1}
            onChange={e => onChange({ ...c, pallet_no: parseInt(e.target.value) || 1 })}
            title="Pallet number"
          >
            {palletOptions.map(n => <option key={n} value={n}>{n}</option>)}
            <option value={maxPallet + 1}>+ new</option>
          </select>
        </div>

        {/* Per-carton mode toggle */}
        <div className="flex rounded-none border border-warm-grey overflow-hidden text-2xs">
          {CARTON_MODES.map(m => (
            <button key={m.value} type="button" onClick={() => setMode(m.value)} title={m.desc}
              className={`px-2 py-1 font-medium transition-colors ${mode === m.value ? 'bg-ink text-white' : 'bg-white text-ink-60 hover:bg-ivory-dark'}`}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1">
            <span className="text-xs text-ink-60">GW</span>
            <input
              className={`input py-1 text-xs w-20 text-right ${c.gw_kg_actual !== null ? 'border-green-400' : ''}`}
              type="number" step="0.1" min="0" placeholder="kg"
              value={c.gw_kg_actual ?? c.gw_kg_standard ?? ''}
              onChange={e => onChange({ ...c, gw_kg_actual: e.target.value === '' ? null : parseFloat(e.target.value) || null, is_estimate: false })}
              title={c.gw_kg_standard ? `Standard: ${c.gw_kg_standard} kg` : ''}
            />
            <span className="text-xs text-ink-60">kg</span>
          </div>
          {/* Net weight. The printed packing list has always had N.W/Ctn and
              N.W columns; until 2026-07-21 there was no way to fill them, so
              they printed blank on every document. */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-ink-60">NW</span>
            <input
              className={`input py-1 text-xs w-20 text-right ${nwOverGw ? 'border-red-400' : ''}`}
              type="number" step="0.1" min="0" placeholder="kg"
              value={c.nw_kg ?? ''}
              onChange={e => onChange({ ...c, nw_kg: e.target.value === '' ? null : parseFloat(e.target.value) || null })}
              title={nwOverGw
                ? 'Net weight is higher than gross weight — one of the two is wrong.'
                : 'Net weight per carton: the goods alone, without carton or packaging.'}
            />
            <span className="text-xs text-ink-60">kg</span>
          </div>
          <div className="flex items-center gap-1">
            {(['length_cm','width_cm','height_cm']).map(f => (
              <input
                key={f}
                className={`input py-1 text-xs w-14 text-right ${!c.is_estimate ? 'border-green-400' : ''}`}
                type="number" step="0.1" min="0" placeholder={f === 'length_cm' ? 'L' : f === 'width_cm' ? 'W' : 'H'}
                value={c[f] ?? ''}
                onChange={e => patchDims(f, e.target.value)}
              />
            ))}
            <span className="text-xs text-ink-60">cm</span>
          </div>
          {cbm > 0 && <span className="text-xs text-ink-60">{cbm.toFixed(4)} CBM</span>}
          {c.is_estimate
            ? <span className="text-2xs px-1.5 py-0.5 rounded-none bg-blue-100 text-blue-600">Est</span>
            : <span className="text-2xs px-1.5 py-0.5 rounded-none bg-green-100 text-green-700">Actual</span>}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="text-xs text-ink-60">× Ctns</span>
            <input
              className="input py-1 text-xs w-14 text-right"
              type="number" min="1"
              value={c.carton_count || 1}
              onChange={e => onChange({ ...c, carton_count: parseInt(e.target.value) || 1 })}
            />
          </div>
          <button type="button" onClick={onRemove} className="text-platinum hover:text-red-500 ml-2">
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {/* Contents */}
      {mode === 'single' ? (
        <div className="px-4 py-2.5 flex items-center gap-2 flex-wrap">
          <LinePicker
            packableLines={packableLines}
            orderLineId={contents[0]?.order_line_id}
            itemCode={contents[0]?.item_code}
            onSelect={line => patchFirstContent(line
              ? { item_code: line.item_code || '', description: line.description || '', order_line_id: line.id, unit: line.unit || 'pcs', tier_remarks: line.tier_remarks || '' }
              : { order_line_id: '' }
            )}
          />
          <input
            className="input py-1 text-xs font-mono w-32"
            value={contents[0]?.item_code || ''} placeholder="Item code"
            onChange={e => patchFirstContent({ item_code: e.target.value })}
          />
          <input
            className="input py-1 text-xs flex-1 min-w-[120px]"
            value={contents[0]?.description || ''} placeholder="Description"
            onChange={e => patchFirstContent({ description: e.target.value })}
          />
          <textarea className="input py-1 text-xs w-full resize-y" rows={1} aria-label="Tier remarks"
            placeholder="Tier remarks" value={packingItemTierRemarks(contents[0] || {}, packableLines)}
            onChange={e => patchFirstContent({ tier_remarks: e.target.value })} />
          <input
            className="input py-1 text-xs w-20 text-right"
            type="number" min="0" value={contents[0]?.qty || ''} placeholder="Qty/ctn"
            onChange={e => patchFirstContent({ qty: e.target.value })}
          />
          <select className="input py-1 text-xs w-20" aria-label="Quantity unit"
            value={packingItemUnit(contents[0] || {}, packableLines)}
            onChange={e => patchFirstContent({ unit:e.target.value })}>
            {[...new Set(['', 'pcs','set','pair','box','kg','g','m',packingItemUnit(contents[0] || {}, packableLines)])].map(u => <option key={u} value={u}>{u || 'Select unit'}</option>)}
          </select>
          {extraItems > 0 && (
            <button type="button" onClick={() => setMode('mixed')}
              className="text-2xs px-1.5 py-0.5 rounded-none bg-amber-100 text-amber-700 hover:bg-amber-200"
              title="This carton holds more items — switch to mixed to see them all">
              +{extraItems} more — show
            </button>
          )}
        </div>
      ) : (
        <div className="px-4 py-2 space-y-1.5">
          {contents.map((item, i) => (
            <div key={item._localId || i} className="flex items-center gap-2 flex-wrap">
              <LinePicker
                packableLines={packableLines}
                orderLineId={item.order_line_id}
                itemCode={item.item_code}
                onSelect={line => updateItem(i, line
                  ? { item_code: line.item_code || '', description: line.description || '', order_line_id: line.id, unit: line.unit || 'pcs', tier_remarks: line.tier_remarks || '' }
                  : { order_line_id: '' }
                )}
              />
              <input
                className="input py-1 text-xs font-mono w-32"
                value={item.item_code} placeholder="Item code"
                onChange={e => updateItem(i, { item_code: e.target.value })}
              />
              <input
                className="input py-1 text-xs flex-1 min-w-[120px]"
                value={item.description} placeholder="Description"
                onChange={e => updateItem(i, { description: e.target.value })}
              />
              <textarea className="input py-1 text-xs w-full resize-y" rows={1} aria-label="Tier remarks"
                placeholder="Tier remarks" value={packingItemTierRemarks(item, packableLines)}
                onChange={e => updateItem(i, { tier_remarks: e.target.value })} />
              <input
                className="input py-1 text-xs w-20 text-right"
                type="number" min="0" value={item.qty} placeholder="Qty"
                onChange={e => updateItem(i, { qty: e.target.value })}
              />
              <select className="input py-1 text-xs w-20" aria-label="Quantity unit"
                value={packingItemUnit(item, packableLines)} onChange={e => updateItem(i, { unit:e.target.value })}>
                {[...new Set(['', 'pcs','set','pair','box','kg','g','m',packingItemUnit(item, packableLines)])].map(u => <option key={u} value={u}>{u || 'Select unit'}</option>)}
              </select>
              <button type="button" onClick={() => removeItem(i)} className="text-platinum hover:text-red-500">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <button type="button" onClick={addItem} className="mt-1 flex items-center gap-1 text-xs text-brand-600 hover:text-brand-800">
            <Plus size={12} /> Add item
          </button>
        </div>
      )}
    </div>
  )
}

// ── Pallets dimensions editor ─────────────────────────────────────────────────
function PalletsEditor({ pallets, onChange }) {
  // pallets: [{ pallet_no, length_m, width_m, height_m }]
  function update(no, field, val) {
    const exists = pallets.find(p => p.pallet_no === no)
    if (exists) {
      onChange(pallets.map(p => p.pallet_no === no ? { ...p, [field]: val } : p))
    } else {
      onChange([...pallets, { pallet_no: no, length_m: '', width_m: '', height_m: '', [field]: val }])
    }
  }
  function get(no, field) {
    return pallets.find(p => p.pallet_no === no)?.[field] ?? ''
  }

  return { update, get }
}

// ── Main component ────────────────────────────────────────────────────────────
export default function PackingListEditor({ orderId, orderLines, canReadRange = true }) {
  const packableLines = useMemo(() => (orderLines || []).filter(l => l.packable), [orderLines])
  const unclassified  = useMemo(() => (orderLines || []).filter(l => !l.line_type).length, [orderLines])

  const [scenarios, setScenarios] = useState([])
  const [workingId, setWorkingId] = useState(null)
  const [selectionNeedsReview, setSelectionNeedsReview] = useState(false)
  const [activeId, setActiveId] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [requestedId, setRequestedId] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [savedId, setSavedId] = useState(null)
  const [standardPacking, setStandardPacking] = useState({ status: 'idle' })
  const generation = useRef(null)
  const packingRequest = useRef(null)
  const [error, setError] = useState('')
  const loadRequest = useRef(0)
  const mounted = useRef(false)
  const busy = useRef(false)
  const saveAttempts = useRef(new Map())
  const lastWorkingId = useRef(undefined)

  const draft = drafts[activeId]
  const pl = scenarios.find(s => s.id === activeId)
  const { cartons = [], shippedPer = '', caseMark = '', pallets = [] } = draft || {}

  function editDraft(field, value) {
    setSavedId(null)
    setDrafts(current => {
      const active = current[activeId]
      if (!active) return current
      return { ...current, [activeId]: { ...active, [field]: typeof value === 'function' ? value(active[field]) : value } }
    })
  }
  const setCartons = value => editDraft('cartons', value)
  const setShippedPer = value => editDraft('shippedPer', value)
  const setCaseMark = value => editDraft('caseMark', value)
  const setPallets = value => editDraft('pallets', value)

  const palletNums = useMemo(() => {
    const nums = new Set(cartons.map(c => parseInt(c.pallet_no) || 1))
    return Array.from(nums).sort((a, b) => a - b)
  }, [cartons])

  function openDraft(scenario, cartons, isNew = false) {
    setDrafts(current => ({ ...current, [scenario.id]: {
      scenario, previous: isNew ? [] : cartons, cartons, isNew,
      shippedPer: scenario.shipped_per || '', caseMark: scenario.case_mark || '', pallets: scenario.pallets || [],
    } }))
    setActiveId(scenario.id)
  }

  function applySelection(id, needsReview = false) {
    setWorkingId(id)
    setSelectionNeedsReview(needsReview)
  }

  function applyPackingList(result) {
    setScenarios(current => [
      ...result.scenarios,
      ...current.filter(row => drafts[row.id]?.isNew && !result.scenarios.some(saved => saved.id === row.id)),
    ])
    if (lastWorkingId.current === undefined) applySelection(result.selectedId, result.needsReview)
    else applySelection(lastWorkingId.current)
  }

  function reloadWorkingPlan() {
    return runMutation(async () => {
      const result = await loadPackingSelection(orderId)
      if (mounted.current) applyPackingList(result)
    })
  }

  async function loadInitial() {
    const request = ++loadRequest.current
    setLoading(true)
    setLoadError(null)
    try {
      const result = await loadPackingSelection(orderId)
      const loaded = result.selectedId && await loadPackingScenario(result.selectedId, orderId)
      if (request !== loadRequest.current) return
      setScenarios(result.scenarios)
      if (lastWorkingId.current === undefined) applySelection(result.selectedId, result.needsReview)
      else applySelection(lastWorkingId.current)
      if (loaded) openDraft(loaded.scenario, loaded.cartons)
    } catch (err) {
      if (request === loadRequest.current) setLoadError({ message: err.message || 'Could not load packing scenarios.' })
    } finally {
      if (request === loadRequest.current) setLoading(false)
    }
  }

  useEffect(() => {
    mounted.current = true
    lastWorkingId.current = undefined
    if (!orderId) return
    void loadInitial()
    const unsubscribe = watchPackingSelection(orderId, id => {
      lastWorkingId.current = id
      applySelection(id)
    })
    return () => {
      unsubscribe()
      mounted.current = false
      loadRequest.current += 1
    }
  }, [orderId])

  useLayoutEffect(() => {
    setStandardPacking({ status: canReadRange ? 'idle' : 'restricted' })
    return () => { packingRequest.current = null }
  }, [orderId, canReadRange])

  // A late catalogue response may populate the cache, never replace a changed draft.
  useLayoutEffect(() => () => { generation.current = null },
    [activeId, draft, requestedId, saving, packableLines])

  async function fetchStandardPacking() {
    if (packingRequest.current || !canReadRange) return
    const request = {}
    packingRequest.current = request
    setStandardPacking({ status: 'loading' })
    try {
      const products = await loadRangeProductsWithPacking()
      if (packingRequest.current !== request) return
      setStandardPacking({ status: 'ready', products })
      return products
    } catch (err) {
      if (packingRequest.current === request) {
        setStandardPacking({ status: err.code === 'permission-denied' ? 'restricted' : 'error' })
      }
    } finally {
      if (packingRequest.current === request) packingRequest.current = null
    }
  }

  async function switchScenario(id, allowDuringMutation = false) {
    if (busy.current && !allowDuringMutation) return
    const request = ++loadRequest.current
    setError('')
    setLoadError(null)
    setSavedId(null)
    if (drafts[id]) {
      setActiveId(id)
      setRequestedId(null)
      return
    }
    setRequestedId(id)
    try {
      const loaded = await loadPackingScenario(id, orderId)
      if (request === loadRequest.current) openDraft(loaded.scenario, loaded.cartons)
    } catch (err) {
      if (request === loadRequest.current) {
        setLoadError({ id, message: err.message || 'Could not load this packing scenario.' })
      }
    } finally {
      if (request === loadRequest.current) setRequestedId(null)
    }
  }

  function createScenario(label, startCartons) {
    const scenario = newPackingScenario(orderId, label)
    setScenarios(current => [...current, scenario])
    setError('')
    setSavedId(null)
    openDraft(scenario, startCartons, true)
  }

  function duplicateScenario() {
    if (!pl || !draft) return
    const copyCartons = cartons.map(c => ({
      ...c, _localId: crypto.randomUUID(), id: null,
      contents: (c.contents || []).map(it => ({ ...it, _localId: crypto.randomUUID(), id: null })),
    }))
    createScenario(`${pl.label} copy`, copyCartons)
  }

  async function runMutation(action) {
    if (busy.current || requestedId) return
    busy.current = true
    setSaving(true)
    setError('')
    setSavedId(null)
    try { await action() }
    catch (err) { if (mounted.current) setError(err.message || 'Could not update the packing scenario.') }
    finally {
      busy.current = false
      if (mounted.current) setSaving(false)
    }
  }

  function renameScenario(id, label) {
    if (scenarios.find(row => row.id === id)?.label === label) return
    return runMutation(async () => {
      if (!drafts[id]?.isNew) await updatePackingList(id, { label })
      if (mounted.current) setScenarios(current => current.map(row => row.id === id ? { ...row, label } : row))
    })
  }

  function chooseScenario(id) {
    return runMutation(async () => {
      try {
        await selectScenario(orderId, id)
        if (!mounted.current) return
        const latest = await loadPackingSelection(orderId).catch(() => null)
        if (latest && mounted.current) applyPackingList(latest)
        else if (mounted.current) setError('Working plan saved. Reload the working plan to confirm it here.')
      } catch (err) {
        if (mounted.current) {
          const latest = await loadPackingSelection(orderId).catch(() => null)
          if (latest && mounted.current) applyPackingList(latest)
        }
        throw err
      }
    })
  }

  function removeScenario(id) {
    if (!confirm('Delete this packing scenario and all its cartons? This cannot be undone.')) return
    return runMutation(async () => {
      const draft = drafts[id]
      if (!draft?.isNew) await deleteScenario(draft?.scenario || scenarios.find(row => row.id === id))
      if (!mounted.current) return
      const remaining = scenarios.filter(row => row.id !== id)
      setScenarios(remaining)
      setDrafts(current => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)))
      saveAttempts.current.delete(id)
      if (id === activeId) setActiveId(null)
      let nextId = workingId
      if (!draft?.isNew) {
        const latest = await loadPackingSelection(orderId).catch(() => null)
        if (!mounted.current) return
        if (latest) {
          applyPackingList(latest)
          nextId = latest.selectedId
        } else {
          nextId = null
          setError('Packing plan deleted. Reload the working plan to confirm the selection.')
        }
      }
      const next = nextId === id ? remaining[0]?.id : nextId || remaining[0]?.id
      if (id === activeId && next) await switchScenario(next, true)
    })
  }

  function resequence(rows) {
    let seq = 1
    return rows.map(c => {
      const r = { ...c, carton_seq: seq }
      seq += parseInt(c.carton_count) || 1
      return r
    })
  }

  function updateCarton(localId, patch) {
    setCartons(prev => resequence(prev.map(c => c._localId === localId ? { ...c, ...patch } : c)))
  }
  function removeCarton(localId) {
    setCartons(prev => resequence(prev.filter(c => c._localId !== localId)))
  }
  // Reorder a carton up/down, then renumber so CTN numbers follow the new
  // (physical stacking) order.
  function moveCarton(localId, dir) {
    setCartons(prev => {
      const i = prev.findIndex(c => c._localId === localId)
      const j = i + dir
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const next = [...prev]
      ;[next[i], next[j]] = [next[j], next[i]]
      return resequence(next)
    })
  }
  function addCarton() {
    setCartons(prev => {
      const seq = nextSeq(prev)
      const lastPallet = prev.length ? (parseInt(prev[prev.length - 1].pallet_no) || 1) : 1
      return [...prev, { ...newCarton(seq), pallet_no: lastPallet }]
    })
  }

  async function generateFromStandard() {
    if (!canGenerate || busy.current || requestedId) return
    const intent = {}
    generation.current = intent
    const products = standardPacking.products ?? await fetchStandardPacking()
    if (!products || generation.current !== intent || busy.current) return
    const plan = buildFullCartonPlan(packableLines, products).map(c => ({ ...c, pack_mode: 'single', pallet_no: 1 }))
    if (!activeId) createScenario('Standard carton', plan)
    else setCartons(plan)
  }

  // ── Pallet helpers ────────────────────────────────────────────────────────
  const { update: updatePallet, get: getPallet } = PalletsEditor({ pallets, onChange: setPallets })

  // ── Save ──────────────────────────────────────────────────────────────────
  function handleSave(promoteToFinal = false) {
    if (!draft || !cartons.length || (promoteToFinal && !canFinal)) return
    return runMutation(async () => {
      const previousAttempt = saveAttempts.current.get(activeId)
      const attemptId = previousAttempt?.draft === draft && previousAttempt.promoteToFinal === promoteToFinal
        ? previousAttempt.id : crypto.randomUUID()
      saveAttempts.current.set(activeId, { id: attemptId, draft, promoteToFinal })
      const result = await savePackingScenario({
        scenario: draft.isNew ? pl : draft.scenario,
        previous: draft.previous, cartons, orderLines: packableLines, attemptId, isNew: draft.isNew,
        patch: {
          status: promoteToFinal ? 'final' : (draft.scenario.status || 'estimate'),
          shipped_per: shippedPer, case_mark: caseMark, pallets,
          totals: { carton_count: totals.totalCartons, cbm: totals.totalCbm, chargeable_weight_kg: totals.totalGw },
        },
      })
      if (!mounted.current) return
      saveAttempts.current.delete(activeId)
      if (result.selectedId !== undefined && lastWorkingId.current === undefined) applySelection(result.selectedId)
      setScenarios(current => current.map(row => row.id === activeId ? result.scenario : row))
      openDraft(result.scenario, result.cartons)
      setSavedId(activeId)
    })
  }

  // ── Derived totals ────────────────────────────────────────────────────────
  // Palletised: a pallet with L×W×H entered ships at that wrapped volume (not the
  // loose carton sum) and adds one pallet's timber weight (8kg). Shared with the
  // printed PDF so the editor and the document always agree.
  const totals = useMemo(() => palletisedTotals(cartons, pallets), [cartons, pallets])

  const pvORows   = useMemo(() => calcPackedVsOrdered(packableLines, cartons), [packableLines, cartons])
  const pvOAllOk  = pvORows.every(r => r.packed === r.ordered)
  const allActual = cartons.length > 0 && cartons.every(c => !c.is_estimate)
  const canFinal  = pvOAllOk && allActual

  // ── Render ────────────────────────────────────────────────────────────────
  if (unclassified > 0) {
    return (
      <div className="p-4 rounded-none border border-amber-200 bg-amber-50 text-sm text-amber-700 flex items-center gap-2">
        <AlertTriangle size={16} />
        Classify all order lines before building the packing list.
        ({unclassified} line{unclassified > 1 ? 's' : ''} need a type)
      </div>
    )
  }

  if (loading) return <p role="status" className="py-8 text-center text-sm text-ink-60">Loading packing list…</p>
  if (loadError && !scenarios.length) return (
    <div className="space-y-2">
      <p role="alert">{loadError.message}</p>
      <button type="button" className="btn-secondary" onClick={loadInitial}>Retry</button>
    </div>
  )

  const canGenerate = standardPacking.status === 'idle' || standardPacking.status === 'ready'
  const standardPackingStatus = !canGenerate && (
    <div role="status" className="flex flex-wrap items-center gap-2 text-xs text-ink-60">
      {standardPacking.status === 'loading' && 'Loading standard packing…'}
      {standardPacking.status === 'restricted' && 'Standard packing requires catalogue access. You can enter cartons manually.'}
      {standardPacking.status === 'error' && (
        <>
          <span>Standard packing could not load. You can enter cartons manually.</span>
          <button type="button" className="text-brand-600 hover:text-brand-800"
            onClick={fetchStandardPacking}>
            Retry standard packing
          </button>
        </>
      )}
    </div>
  )

  if (!scenarios.length && cartons.length === 0) {
    return (
      <div className="rounded-none border border-dashed border-warm-grey p-10 text-center">
        <Package size={36} strokeWidth={1.25} className="mx-auto mb-3 text-platinum" />
        <p className="text-ink-60 text-sm mb-1">No packing scenario yet for this shipment.</p>
        <p className="text-xs text-ink-60 mb-5">
          {packableLines.length} packable line{packableLines.length !== 1 ? 's' : ''} from the order will be included.
          You can pack it more than one way (e.g. Standard carton vs Flat pack) and compare.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={generateFromStandard}
            className="btn-primary"
            disabled={!packableLines.length || !canGenerate}
          >
            Generate from standard packing
          </button>
          <button
            type="button"
            onClick={() => createScenario('Standard carton', [newCarton(1, 'mixed')])}
            className="btn-secondary"
          >
            Start manually (mixed carton)
          </button>
        </div>
        {packableLines.length > 0 && standardPackingStatus && (
          <div className="mt-3 flex justify-center">{standardPackingStatus}</div>
        )}
      </div>
    )
  }

  const SOFT_CAP = 3
  const actionsDisabled = saving || Boolean(requestedId)
  const workingListOutdated = workingId && !scenarios.some(row => row.id === workingId)

  return (
    <div className="space-y-5">
      {/* Scenario switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {scenarios.map(s => {
          const isActive = s.id === (requestedId || activeId)
          const selected = s.id === workingId
          return (
            <div key={s.id}
              className={`flex items-center gap-1.5 rounded-none border px-2.5 py-1.5 text-sm transition-colors ${
 isActive ? 'border-ink bg-ink/5' : 'border-warm-grey hover:border-ink-60'}`}>
              <button type="button" onClick={() => chooseScenario(s.id)} disabled={actionsDisabled || drafts[s.id]?.isNew}
                title={drafts[s.id]?.isNew ? 'Save the scenario before selecting it' : selected ? 'Selected plan (used for export/shipment)' : 'Use this scenario as the selected plan'}
                className={selected ? 'text-yellow-500' : 'text-platinum hover:text-yellow-500'}>
                <Star size={14} className={selected ? 'fill-current' : ''} />
              </button>
              <button type="button" onClick={() => switchScenario(s.id)} disabled={saving} className="font-medium text-ink-80">
                {s.label}{drafts[s.id]?.isNew ? ' (unsaved)' : ''}
              </button>
              <button type="button" disabled={actionsDisabled} onClick={() => { const l = prompt('Rename scenario', s.label); if (l && l.trim()) renameScenario(s.id, l.trim()) }}
                className="text-platinum hover:text-brand-600" title="Rename"><Pencil size={12} /></button>
              {scenarios.length > 1 && (
                <button type="button" onClick={() => removeScenario(s.id)} disabled={actionsDisabled} className="text-platinum hover:text-red-500" title="Delete scenario"><Trash2 size={12} /></button>
              )}
            </div>
          )
        })}
        {scenarios.length < SOFT_CAP && (
          <button type="button" disabled={actionsDisabled} onClick={() => createScenario(`Scenario ${scenarios.length + 1}`, [newCarton(1)])}
            className="flex items-center gap-1 rounded-none border border-dashed border-warm-grey px-2.5 py-1.5 text-sm text-ink-60 hover:border-brand-400 hover:text-brand-600">
            <Plus size={13} /> New scenario
          </button>
        )}
        {pl && (
          <button type="button" onClick={duplicateScenario} disabled={actionsDisabled}
            className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-800" title="Duplicate this scenario as a starting point">
            <Copy size={12} /> Duplicate
          </button>
        )}
        {scenarios.length >= SOFT_CAP && (
          <span className="text-2xs text-ink-60">Keep scenarios to a few for a clean comparison.</span>
        )}
      </div>

      {(selectionNeedsReview || workingListOutdated) && (
        <p className="text-sm text-amber-800">
          {workingListOutdated ? 'The working plan changed in another tab.' : 'Confirm the working plan by clicking its star.'}
        </p>
      )}
      <button type="button" disabled={actionsDisabled} onClick={reloadWorkingPlan} className="text-xs text-brand-600">
        Reload working plan
      </button>

      {requestedId && <p role="status" className="text-sm text-ink-60">Loading packing scenario…</p>}
      {loadError && <div className="space-y-2">
        <p role="alert">{loadError.message}</p>
        <button type="button" className="btn-secondary" onClick={() => switchScenario(loadError.id)}>Retry</button>
      </div>}
      {draft && !requestedId && <fieldset disabled={saving} className="min-w-0 space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={generateFromStandard}
          disabled={!canGenerate}
          className="flex items-center gap-1.5 text-xs text-brand-600 hover:text-brand-800 disabled:opacity-50"
          title="Replace current cartons with standard-packing pre-fill"
        >
          <RefreshCw size={13} /> Re-generate from standard
        </button>
        <div className="ml-auto flex items-center gap-2">
          {pl?.status && <StatusBadge status={pl.status} />}
          <span className="text-xs text-ink-60">
            {totals.totalCartons} CTN
            {totals.palletCount > 0
              ? <> · cartons {totals.cartonCbm}/pallet {totals.totalCbm} CBM · {totals.totalGw} kg GW <span className="text-platinum">(incl. {totals.palletWt}kg pallet{totals.palletCount > 1 ? 's' : ''})</span></>
              : <> · {totals.totalCbm} CBM · {totals.totalGw} kg GW</>}
          </span>
        </div>
      </div>
      {standardPackingStatus}

      {/* Shipped Per (vessel / carrier) */}
      <div className="flex items-center gap-2">
        <label className="text-xs text-ink-60 whitespace-nowrap">Shipped per (vessel / carrier)</label>
        <input
          className="input py-1 text-sm flex-1 max-w-xs"
          value={shippedPer}
          onChange={e => setShippedPer(e.target.value)}
          placeholder="e.g. CMA CGM MARCO POLO"
        />
      </div>

      {/* Case Mark (printed in the boxed area on the PDF, top-right) */}
      <div className="flex items-start gap-2">
        <label className="text-xs text-ink-60 whitespace-nowrap pt-1.5">Case mark</label>
        <textarea
          className="input py-1 text-sm flex-1 max-w-xs font-mono"
          rows={5}
          value={caseMark}
          onChange={e => setCaseMark(e.target.value)}
          placeholder={'e.g.\nKELVINCOLLECTIONS\nPO#PO2604005\nHONG KONG\nCTN.:1-24\nMADE IN CHINA'}
        />
      </div>

      {/* ── Cartons (per-carton single/mixed mode) ── */}
      <div>
        {cartons.map((c, i) => (
          <CartonCard
            key={c._localId}
            carton={c}
            packableLines={packableLines}
            palletCount={palletNums.length}
            onChange={patch => updateCarton(c._localId, patch)}
            onRemove={() => removeCarton(c._localId)}
            onMoveUp={() => moveCarton(c._localId, -1)}
            onMoveDown={() => moveCarton(c._localId, 1)}
            isFirst={i === 0}
            isLast={i === cartons.length - 1}
          />
        ))}
        <button
          type="button"
          onClick={addCarton}
          className="flex items-center gap-2 text-sm text-brand-600 hover:text-brand-800 mt-2"
        >
          <Plus size={15} /> Add carton
        </button>
      </div>

      {/* ── Pallet dimensions ── */}
      {palletNums.length > 0 && (
        <div className="border border-warm-grey rounded-none p-4 space-y-3">
          <p className="text-sm font-medium text-ink-80">Pallet dimensions</p>
          <div className="space-y-2">
            {palletNums.map(no => {
              const palletCartons = cartons.filter(c => (parseInt(c.pallet_no) || 1) === no)
              const firstSeq = palletCartons[0]?.carton_seq ?? '—'
              const lastCarton = palletCartons[palletCartons.length - 1]
              const lastSeq = lastCarton
                ? (parseInt(lastCarton.carton_seq) || 0) + (parseInt(lastCarton.carton_count) || 1) - 1
                : '—'
              const palletCbm = palletCartons.reduce((s, c) => s + (derivedCbm(c) || 0) * (parseInt(c.carton_count) || 1), 0)
              const palletCtns = palletCartons.reduce((s, c) => s + (parseInt(c.carton_count) || 1), 0)
              const dimCbm = palletDimCbm(pallets.find(p => (parseInt(p.pallet_no) || 1) === no))
              return (
                <div key={no} className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm text-ink-70 w-20 shrink-0">Pallet {no}</span>
                  <span className="text-xs text-ink-60 w-44 shrink-0">
                    CTN {firstSeq}–{lastSeq} ({palletCtns} ctns)
                    {dimCbm != null
                      ? <> · <span className="text-ink-70 font-medium">{dimCbm.toFixed(4)} CBM</span> <span className="text-platinum line-through">{palletCbm.toFixed(4)}</span></>
                      : <> · {palletCbm.toFixed(4)} CBM</>}
                  </span>
                  <div className="flex items-center gap-1">
                    {(['length_m','width_m','height_m']).map((f, fi) => (
                      <input
                        key={f}
                        className="input py-1 text-xs w-16 text-right"
                        type="number" step="0.01" min="0"
                        placeholder={['L','W','H'][fi]}
                        value={getPallet(no, f)}
                        onChange={e => updatePallet(no, f, e.target.value)}
                      />
                    ))}
                    <span className="text-xs text-ink-60">m</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      className="input py-1 text-xs w-16 text-right"
                      type="number" step="0.1" min="0"
                      placeholder={String(PALLET_WEIGHT_KG)}
                      value={getPallet(no, 'weight_kg')}
                      onChange={e => updatePallet(no, 'weight_kg', e.target.value)}
                      title={`Empty pallet weight — defaults to ${PALLET_WEIGHT_KG}kg`}
                    />
                    <span className="text-xs text-ink-60">kg pallet</span>
                  </div>
                  {getPallet(no, 'length_m') && getPallet(no, 'width_m') && getPallet(no, 'height_m') && (
                    <span className="text-xs text-ink-60">
                      {getPallet(no, 'length_m')} × {getPallet(no, 'width_m')} × {getPallet(no, 'height_m')} m
                    </span>
                  )}
                </div>
              )
            })}
          </div>
          <p className="text-2xs text-ink-60">Pallet dimensions print on the exported PDF.</p>
        </div>
      )}

      {/* ── Packed vs ordered ── */}
      {packableLines.length > 0 && cartons.length > 0 && (
        <PackedVsOrdered packableLines={packableLines} cartons={cartons} />
      )}

      {/* ── Actions ── */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-none px-4 py-3">
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => handleSave(false)}
          disabled={saving || cartons.length === 0}
          className="btn-primary disabled:opacity-40"
        >
          {saving ? 'Saving…' : 'Save packing list'}
        </button>
        <button
          type="button"
          onClick={() => handleSave(true)}
          disabled={saving || !canFinal || pl?.status === 'final'}
          className={`btn-secondary disabled:opacity-40 ${canFinal && pl?.status !== 'final' ? 'border-green-500 text-green-700 hover:bg-green-50' : ''}`}
          title={
            !pvOAllOk ? 'Quantity mismatch — check packed vs ordered'
            : !allActual ? 'Enter actual dimensions for all cartons'
            : pl?.status === 'final' ? 'Already marked as Final'
            : 'Mark as Final'
          }
        >
          Mark as Final
        </button>
        {activeId && !draft.isNew && (
          <button
            type="button"
            onClick={() => window.open(`/packing/${activeId}/print`, '_blank')}
            className="flex items-center gap-1.5 btn-secondary"
            title="Export as PDF"
          >
            <FileText size={14} /> Export PDF
          </button>
        )}
        {savedId === activeId && <span className="text-xs text-green-600">Saved ✓</span>}
        {!canFinal && cartons.length > 0 && pl?.status !== 'final' && (
          <span className="text-xs text-ink-60">
            {!pvOAllOk ? 'Qty mismatch · ' : ''}{!allActual ? 'Enter actual dims to finalise' : ''}
          </span>
        )}
      </div>
      </fieldset>}
    </div>
  )
}
