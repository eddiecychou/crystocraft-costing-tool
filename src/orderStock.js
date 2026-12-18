import { collection, getDocs, doc, serverTimestamp, runTransaction } from 'firebase/firestore'
import { db } from './firebase'
import { computeRequirements } from './mrp'
import { loadComponents } from './criticalComponents'
import { postMovement, stageStockMovement } from './stockLedger'

// Order → component stock issue (V7.13a step 2). A deliberate, reversible action:
// the operator issues an order's metal-component consumption to the ledger when
// production actually draws the parts. We reuse the MRP explosion so the issued
// quantities are IDENTICAL to what the Component Requirements report says the
// order needs (plating-aware, shared parts counted once). See
// docs/specs/Inventory_Roadmap_V7.13_Spec.md — deduction timing = manual issue.
//
// State lives on the order doc:
//   components_issued     : bool
//   components_issued_at  : timestamp
//   issued_lines          : [{ component_id, code, qty }]   (what was deducted)
// so reversal posts the exact opposite and nothing double-counts.

// Load everything needed to explode ONE order: full range products (with BOM),
// the component library (id + stock), and the order's persisted lines. Lines are
// read fresh from Firestore so we always issue the saved truth, never unsaved edits.
async function loadContext(orderId, library) {
  const [prodSnap, lib, lineSnap] = await Promise.all([
    getDocs(collection(db, 'range_products')),
    library,
    getDocs(collection(db, 'orders', orderId, 'lines')),
  ])
  const products = prodSnap.docs.map(d => ({ id: d.id, ...d.data() }))
  const lines = lineSnap.docs.map(d => ({ id: d.id, ...d.data() }))
  return { products, lib, lines }
}

// Preview the issue for an order: the per-component quantities that WOULD be
// deducted, plus anything that can't be issued (figurine codes not in the range,
// or lines with no BOM). Non-mutating.
export async function computeOrderIssue(orderId, library = loadComponents()) {
  const { products, lib, lines } = await loadContext(orderId, library)
  const { rows, warnings, unmatched } = computeRequirements({ lines, products, lib })
  const idByCode = {}
  for (const c of lib) if (c.code) idByCode[c.code.toUpperCase()] = c.id

  const items = rows
    .filter(r => r.required > 0)
    .map(r => {
      const component_id = idByCode[r.code.toUpperCase()] || null
      return {
        component_id, code: r.code, name: r.name,
        required: r.required, inStock: r.inStock,
        after: r.inStock - r.required,   // resulting balance (negative = oversell)
      }
    })
  return {
    items: items.filter(i => i.component_id),
    missing: items.filter(i => !i.component_id),   // in BOM but no ledger component
    warnings, unmatched,
  }
}

// ── Two-stage reserve → production-in (V7.13a R1) ────────────────────────────
// All three classes follow the owner's ERP practice: Reserve at order
// confirmation (components allocated, sitting on the line — on-hand unchanged,
// reserved ↑), then Production-in when built (consumed — on-hand ↓, reserved ↓).
// Both stages are reversible. Driven by a `cfg` per class carrying the parent
// collection path + the exact order-doc field names (cfg.order.*), so metal,
// crystals and packaging share one implementation and no data migrates.

// Metal config lives here (its lines come from the BOM explosion, below).
// Crystals/packaging carry their config on crystalInventory / packagingInventory.
export const metalOrderConfig = {
  collectionPath: 'range_components',
  noun: 'component',
  order: {
    reserved: 'components_reserved', reservedAt: 'components_reserved_at',
    committed: 'components_committed', committedAt: 'components_committed_at',
    lines: 'component_lines', lineIdField: 'component_id',
    // What could NOT be reserved, persisted at reserve time (V7.16). Only the
    // metal class has gaps — its lines come from the BOM explosion, so a part
    // can be required but absent from the ledger. Crystals/packaging are picked
    // by hand, so there is nothing to miss.
    gaps: 'component_gaps',
    // Legacy single-stage (V7.13a step 2) — read so any already-issued test
    // order still reverses cleanly.
    legacyIssued: 'components_issued', legacyLines: 'issued_lines',
  },
  cardTitle: 'Component',
}

// Reserve a set of lines to an order. lines: [{ [lineIdField], code, qty }].
// `gaps` (optional) = { missing, unmatched } from computeOrderIssue — what the
// preview warned about and could NOT be reserved. Persisted with the
// reservation: before V7.16 this warning vanished the moment you clicked
// Reserve, so an order reserved with 3 of 5 components displayed exactly like
// one reserved with 5 of 5. Stock silently drifted with no record of where.
// Idempotency-key generation: one per order, bumped only by reserveForOrder
// (bug-fix pack B-03). The four functions below all loop postMovement calls
// and only mark the order doc done AFTER the loop — a failure partway through
// used to mean a retry re-posted every already-succeeded line a second time.
// Keying each movement on orderId + generation + line id makes a retry of
// the SAME attempt dedupe cleanly (postMovement skips a movement doc that
// already exists), while a genuinely NEW reservation after a release gets a
// fresh generation and can never collide with the old, already-released one.
const genField = order => `${order.reserved}_generation`

// A durable per-class operation survives a lost response or a partially posted
// ledger. Closure waits for the same operation to finish or for Supply review.
async function beginStockWork(ref, config, action, details, validate) {
  const field = `${config.reserved.replace(/_reserved$/, '')}_stock_pending`
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([action, details])))
  const key = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  const { work: pending, attempt } = await runTransaction(db, async tx => {
    const data = (await tx.get(ref)).data()
    if (!data) throw new Error('Order no longer exists.')
    if (data.shipping_closed === true) throw new Error('This order is closed.')
    if (data[field] && data[field].key !== key)
      throw new Error('Another stock action needs to finish. Retry that action or ask Supply to review.')
    const work = validate(data)
    const attempt = data[field]?.attempt || crypto.randomUUID()
    if (!data[field] && work !== null) tx.update(ref, { [field]: { key, attempt }, stock_activity: true })
    return { work, attempt }
  })
  return { pending, ownership: { field, attempt }, finish: patch => runTransaction(db, async tx => {
    const data = (await tx.get(ref)).data()
    if (!data || data.shipping_closed === true) throw new Error('This order is unavailable for stock changes.')
    if (data[field]?.attempt === attempt) tx.update(ref, { ...patch, [field]: null })
  }) }
}

// Reserve, produce and release each post one movement per item ID and
// generation. Use the same totals for confirmation, retry identity and storage.
export function initialReservationLines(cfg, lines) {
  const idField = cfg.order.lineIdField
  const clean = (lines || [])
    .filter(l => l[idField] && Number(l.qty) > 0)
    .map(l => ({ [idField]: l[idField], code: l.code || '', qty: Math.abs(Number(l.qty)) }))
  if (cfg.collectionPath !== 'crystals') return clean
  const totals = new Map()
  for (const row of clean) {
    const previous = totals.get(row[idField])
    if (previous) previous.qty += row.qty
    else totals.set(row[idField], row)
  }
  return [...totals.values()]
}

export async function reserveForOrder(cfg, orderId, orderLabel, lines, gaps) {
  const { collectionPath, order } = cfg
  const idField = order.lineIdField
  const clean = initialReservationLines(cfg, lines)
  if (!clean.length) throw new Error('Nothing to reserve — add at least one line with a quantity.')

  const orderRef = doc(db, 'orders', orderId)
  const gf = genField(order)
  const { pending: generation, ownership, finish } = await beginStockWork(orderRef, order, 'reserve', clean, d => {
    if (d[order.reserved] || d[order.committed] || d[order.legacyIssued]) throw new Error('Already reserved for this order.')
    return (Number.isFinite(d[gf]) ? d[gf] : 0) + 1
  })

  for (const l of clean) {
    await postMovement(collectionPath, l[idField], {
      type: 'reserve', qty: l.qty, order_id: orderId,
      note: `Reserved for order ${orderLabel || orderId}`,
      ownership, idempotencyKey: `reserve_${orderId}_g${generation}_${l[idField]}`,
    })
  }
  const patch = { [order.reserved]: true, [order.reservedAt]: serverTimestamp(), [order.lines]: clean, [gf]: generation }
  if (order.gaps) patch[order.gaps] = summariseGaps(gaps)
  await finish(patch)
  return clean
}

// Trim the preview's gap lists to what is worth keeping on the order doc: the
// code and why, nothing else. Returns null when there is nothing to record, so
// a clean reservation clears any gaps left by an earlier one.
function summariseGaps(gaps) {
  const missing = (gaps?.missing || []).map(m => ({ code: m.code || '', name: m.name || '', qty: Number(m.required) || 0 }))
  const unmatched = (gaps?.unmatched || []).map(u => (typeof u === 'string' ? { label: u } : { label: u?.code || u?.description || u?.label || 'unmatched line' }))
  if (!missing.length && !unmatched.length) return null
  return { missing, unmatched, at: new Date().toISOString() }
}

// Adjust ONE already-reserved line to a new absolute qty, before production-in
// (XiangXia ask #2 — see docs/plans/RESERVE-QTY-EDIT-AUDIT.md). Posts the delta as a
// `reserve` (increase) or `release` (decrease) movement on that item's ledger,
// then rewrites the stored line's qty — the number produceForOrder /
// releaseForOrder already trust. Class-agnostic: works for metal, crystals and
// packaging through the same `cfg`.
//
// Retry-safe: the movement key carries a per-line `adj_seq` (stored on the line
// and bumped every edit), so re-hitting an earlier value can never collide with
// that earlier movement's key and get silently deduped by postMovement.
export async function adjustReservedLine(cfg, orderId, orderLabel, lineId, newQty) {
  const { collectionPath, order } = cfg
  const idField = order.lineIdField
  const target = Math.round(Number(newQty))
  if (!lineId) throw new Error('No line to adjust.')
  if (!Number.isFinite(target) || target <= 0) throw new Error('Enter a quantity greater than zero.')

  const orderRef = doc(db, 'orders', orderId)
  const { pending, ownership, finish } = await beginStockWork(orderRef, order, 'adjust', [lineId, target], d => {
    if (!d[order.reserved]) throw new Error('Nothing is reserved for this order.')
    if (d[order.committed]) throw new Error('Already produced-in — reverse production-in before editing.')
    const lines = d[order.lines] || []
    const idx = lines.findIndex(l => l[idField] === lineId)
    if (idx < 0) throw new Error('That line is not part of the reservation.')
    const oldQty = Math.abs(Number(lines[idx].qty) || 0)
    const generation = Number.isFinite(d[genField(order)]) ? d[genField(order)] : 0
    const adjSeq = (Number.isFinite(lines[idx].adj_seq) ? lines[idx].adj_seq : 0) + 1
    return oldQty === target ? null : { lines, idx, oldQty, generation, adjSeq }
  })
  if (!pending) return { oldQty: target, newQty: target, delta: 0 }
  const { lines, idx, oldQty, generation, adjSeq } = pending
  const delta = target - oldQty

  await postMovement(collectionPath, lineId, {
    type: delta > 0 ? 'reserve' : 'release',
    qty: Math.abs(delta), order_id: orderId,
    note: `Adjusted reservation ${oldQty} → ${target} — order ${orderLabel || orderId}`,
    ownership, idempotencyKey: `adjust_${orderId}_g${generation}_${lineId}_a${adjSeq}`,
  })

  const nextLines = lines.map((l, i) => (i === idx ? { ...l, qty: target, adj_seq: adjSeq } : l))
  await finish({ [order.lines]: nextLines })
  return { oldQty, newQty: target, delta }
}

// Add a brand-new component to an existing reservation — the BOM didn't call
// for it, but the actual production run needs it (XiangXia ask #3,
// 2026-09-12: "有些 BOM 可能跟实际有出入" — some BOMs deviate from actual need).
// Posts a plain `reserve` (this component_id has no existing line, so there's
// no delta) and appends the line. Blocks a component already on the list —
// edit that line's qty instead, so one component_id never has two lines
// fighting over the same reserved balance.
// V8.20: order append + reservation movement + cached balance now commit in
// one transaction. The per-class add sequence prevents new-add ID reuse.
// Legacy movements without an order row are refused for explicit review.
export async function addReservedLine(cfg, orderId, orderLabel, { component_id, code, qty }) {
  const { collectionPath, order } = cfg
  const idField = order.lineIdField
  const target = Number(qty)
  if (!component_id) throw new Error('Pick a component.')
  if (!Number.isSafeInteger(target) || target <= 0) throw new Error('Enter a whole quantity greater than zero.')

  const orderRef = doc(db, 'orders', orderId)
  return runTransaction(db, async tx => {
    const snap = await tx.get(orderRef)
    if (!snap.exists()) throw new Error('Order no longer exists.')
    const d = snap.data()
    if (d.shipping_closed === true || d[`${order.reserved.replace(/_reserved$/, '')}_stock_pending`])
      throw new Error('This order is closed or has an unfinished stock action.')
    if (!d[order.reserved]) throw new Error('Nothing is reserved for this order yet.')
    if (d[order.committed] || (order.legacyIssued && d[order.legacyIssued])) throw new Error('Already produced-in — reverse production-in before editing.')

    const lines = Array.isArray(d[order.lines]) ? d[order.lines] : []
    if (lines.some(l => l[idField] === component_id)) {
      throw new Error('That component is already on the list — edit its quantity instead of adding it again.')
    }
    const generation = d[genField(order)] ?? 0
    const sequenceField = `${order.lines}_add_sequence`
    const previousSequence = d[sequenceField] ?? 0
    if (!Number.isSafeInteger(generation) || generation < 0 || !Number.isSafeInteger(previousSequence) || previousSequence < 0 || previousSequence === Number.MAX_SAFE_INTEGER) throw new Error('Reservation history needs review before adding an item.')
    const sequence = previousSequence + 1
    const stockRef = doc(db, collectionPath, component_id)
    const movementRef = doc(db, collectionPath, component_id, 'movements', `add_v2_${orderId}_g${generation}_${component_id}_a${sequence}`)
    const legacyRef = doc(db, collectionPath, component_id, 'movements', `add_${orderId}_g${generation}_${component_id}`)
    const [stock, movement, legacy] = await Promise.all([tx.get(stockRef), tx.get(movementRef), tx.get(legacyRef)])
    if (!stock.exists()) throw new Error('Stock item no longer exists. Pick another item.')
    if (movement.exists() || legacy.exists()) throw new Error('An existing add-to-reservation movement needs review. Reload the order before adding this item.')
    const stockCode = stock.data().code || ''
    if (code && String(code).trim().toUpperCase() !== String(stockCode).trim().toUpperCase()) throw new Error('Stock item code changed. Reload before adding it.')

    stageStockMovement(tx, collectionPath, component_id, stock.data(), {
      type: 'reserve', qty: target, order_id: orderId,
      note: `Added to reservation — order ${orderLabel || orderId}`,
    }, movementRef)
    tx.update(orderRef, {
      [order.lines]: [...lines, { [idField]: component_id, code: stockCode, qty: target, adj_seq: 0 }],
      [sequenceField]: sequence,
    })
    return { component_id, qty: target }
  })
}

// Remove a line entirely — the BOM called for it, this run doesn't need it.
// Releases whatever was reserved on that line back to free stock, then drops
// it from the stored lines. Distinct verb prefix ("remove_") from
// adjust/reserve/release so its idempotency key can never collide with an
// edit to the same line (L-A, RESERVE-QTY-EDIT-AUDIT.md).
export async function removeReservedLine(cfg, orderId, orderLabel, lineId) {
  const { collectionPath, order } = cfg
  const idField = order.lineIdField
  if (!lineId) throw new Error('No line to remove.')

  const orderRef = doc(db, 'orders', orderId)
  const { pending: d, ownership, finish } = await beginStockWork(orderRef, order, 'remove', lineId, d => {
    if (!d[order.reserved]) throw new Error('Nothing is reserved for this order.')
    if (d[order.committed]) throw new Error('Already produced-in — reverse production-in before editing.')
    if (!(d[order.lines] || []).some(line => line[idField] === lineId)) throw new Error('That line is not part of the reservation.')
    return d
  })

  const lines = Array.isArray(d[order.lines]) ? d[order.lines] : []
  const idx = lines.findIndex(l => l[idField] === lineId)
  const qty = Math.abs(Number(lines[idx].qty) || 0)

  const generation = Number.isFinite(d[genField(order)]) ? d[genField(order)] : 0
  if (qty > 0) {
    await postMovement(collectionPath, lineId, {
      type: 'release', qty, order_id: orderId,
      note: `Removed from reservation — order ${orderLabel || orderId}`,
      ownership, idempotencyKey: `remove_${orderId}_g${generation}_${lineId}`,
    })
  }

  const nextLines = lines.filter((_, i) => i !== idx)
  await finish({ [order.lines]: nextLines })
}

// Production-in: consume the reservation into finished goods (on-hand ↓, reserved ↓).
export async function produceForOrder(cfg, orderId, orderLabel) {
  const { collectionPath, order } = cfg
  const idField = order.lineIdField
  const orderRef = doc(db, 'orders', orderId)
  const { pending: d, ownership, finish } = await beginStockWork(orderRef, order, 'produce', null, d => {
    if (!d[order.reserved]) throw new Error('Reserve the stock before production-in.')
    if (d[order.committed]) throw new Error('Already produced-in for this order.')
    return d
  })

  const lines = d[order.lines] || []
  const generation = Number.isFinite(d[genField(order)]) ? d[genField(order)] : 0
  for (const l of lines) {
    if (!l[idField]) continue
    await postMovement(collectionPath, l[idField], {
      type: 'produce', qty: Math.abs(Number(l.qty) || 0), order_id: orderId,
      note: `Production-in — order ${orderLabel || orderId}`,
      ownership, idempotencyKey: `produce_${orderId}_g${generation}_${l[idField]}`,
    })
  }
  await finish({ [order.committed]: true, [order.committedAt]: serverTimestamp() })
  return lines
}

// Release a reservation (before production-in): reserved back to free stock.
export async function releaseForOrder(cfg, orderId, orderLabel) {
  const { collectionPath, order } = cfg
  const idField = order.lineIdField
  const orderRef = doc(db, 'orders', orderId)
  const { pending: d, ownership, finish } = await beginStockWork(orderRef, order, 'release', null, d => {
    if (d[order.committed] || d[order.legacyIssued]) throw new Error('Produced stock requires a confirmed return before reversal.')
    return d[order.reserved] ? d : null
  })
  if (!d) return
  const lines = d[order.lines] || []
  const generation = Number.isFinite(d[genField(order)]) ? d[genField(order)] : 0
  for (const l of lines) {
    if (!l[idField]) continue
    await postMovement(collectionPath, l[idField], {
      type: 'release', qty: Math.abs(Number(l.qty) || 0), order_id: orderId,
      note: `Released reservation — order ${orderLabel || orderId}`,
      ownership, idempotencyKey: `release_${orderId}_g${generation}_${l[idField]}`,
    })
  }
  const patch = {
    [order.reserved]: false, [order.reservedAt]: null,
    [order.committed]: false, [order.committedAt]: null, [order.lines]: [],
  }
  if (order.gaps) patch[order.gaps] = null   // the reservation is gone; so are its gaps
  await finish(patch)
}

// Reverse a production-in: consumed stock returns to on-hand (order → open).
// Also unwinds a legacy single-stage `issue` (same effect: add on-hand back).
export async function reverseProduceForOrder(cfg, orderId, orderLabel) {
  const { collectionPath, order } = cfg
  const idField = order.lineIdField
  const orderRef = doc(db, 'orders', orderId)
  const { pending: d, ownership, finish } = await beginStockWork(orderRef, order, 'reverse', null, d => {
    if (!d[order.committed] && !d[order.legacyIssued]) throw new Error('No recorded production-in to reverse.')
    return d
  })
  const lines = (d[order.lines] && d[order.lines].length ? d[order.lines] : (order.legacyLines ? d[order.legacyLines] : null)) || []
  const generation = Number.isFinite(d[genField(order)]) ? d[genField(order)] : 0
  for (const l of lines) {
    if (!l[idField]) continue
    await postMovement(collectionPath, l[idField], {
      type: 'adjustment', qty: Math.abs(Number(l.qty) || 0), order_id: orderId,
      note: `Reversed production-in — order ${orderLabel || orderId}`,
      ownership, idempotencyKey: `reverse_produce_${orderId}_g${generation}_${l[idField]}`,
    })
  }
  const patch = {
    [order.reserved]: false, [order.reservedAt]: null,
    [order.committed]: false, [order.committedAt]: null, [order.lines]: [],
  }
  if (order.legacyIssued) { patch[order.legacyIssued] = false; patch[order.legacyLines] = [] }
  if (order.gaps) patch[order.gaps] = null   // back to open — nothing reserved, nothing missing
  await finish(patch)
}
