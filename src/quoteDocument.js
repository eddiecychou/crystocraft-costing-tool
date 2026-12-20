import { collection, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { conversionCanonical } from './quoteConversionModel.js'
import { canonical, orderQuoteItems } from './quoteSnapshot.js'
export { documentVersion } from './quoteSnapshot.js'

const headerFields = ['client_name', 'contact_name', 'contact_email', 'contact_phone', 'contact_address',
  'quote_date', 'quote_no', 'ref_no', 'status', 'notes', 'show_total', 'bank_account_id', 'bank_snapshot']
const lineFields = ['product_unit', 'custom_image', 'item_remarks', 'product_name', 'gift_variation', 'gift_options', 'gift_choice', 'gift_pair', 'tiers', 'sort_order']
const pick = (row, fields) => Object.fromEntries(fields.filter(k => Object.hasOwn(row, k)).map(k => [k, row[k]]))
const data = snap => ({ ...snap.data(), id: snap.id })
const sameDocument = (a,b) => canonical(a) === canonical(b)

export async function loadQuoteDocument(id) {
  const ref = doc(db, 'client_quotes', id)
  const header = await getDocFromServer(ref)
  if (!header.exists()) throw new Error('Quotation unavailable.')
  const quote = data(header)
  if (quote.quote_type === 'uploaded') return { quote, items: [] }
  const lines = await getDocsFromServer(collection(db, 'client_quotes', id, 'items'))
  const items = orderQuoteItems(lines.docs.map(data))
  return { quote, items }
}

// Keep Firestore metadata, conversion pointers and non-editable header fields out of local drafts.
const stripMeta = ({ createdAt, updatedAt, ...row }) => row
export function recoveryData(draft, base) {
  // Store only edits for existing records. New lines need their priced snapshot.
  const originals = new Map(base.items.map(row => [row.id, row]))
  return {
    quote: changed(base.quote, draft.quote, headerFields),
    items: draft.items.map(row => {
      const old = originals.get(row.id)
      if (!old) return stripMeta(row)
      return { id: row.id, product_name: row.product_name, ...changed(old, row, lineFields) }
    }),
  }
}
export function restoreDocument(base, draft) {
  const originals = new Map(base.items.map(row => [row.id, row]))
  return {
    quote: { ...base.quote, ...pick(draft.quote, headerFields) },
    items: draft.items.map(row => originals.has(row.id)
      ? { ...originals.get(row.id), ...pick(row, lineFields) } : row),
  }
}

const changed = (old, row, fields) => pick(row, fields.filter(k =>
  conversionCanonical(old[k]) !== conversionCanonical(row[k])))

export async function commitQuoteDocument(base, draft) {
  const id = base.quote.id
  const header = doc(db, 'client_quotes', id)
  const lines = collection(header, 'items')
  const originals = new Map(base.items.map(row => [row.id, row]))
  const ids = new Set(draft.items.map(row => row.id))
  if (draft.quote.id !== id || base.quote.quote_type === 'uploaded' || ids.size !== draft.items.length ||
      [...ids].some(key => !key || typeof key !== 'string' || key.includes('/'))) throw new Error('Invalid quote draft')
  const rows = draft.items.map((row, sort_order) => ({ ...row, sort_order }))
  const patch = { ...changed(base.quote, draft.quote, headerFields), item_count: rows.length }
  const conflict = () => { throw Object.assign(new Error('Quotation has changed'), { code: 'quote-conflict' }) }

  await runTransaction(db, async tx => {
    const head = await tx.get(header)
    if (!head.exists()) conflict()
    // Web transactions cannot query a collection. Membership writers also
    // update the header. Lock individual documents for legacy line-only edits.
    const listed = await getDocsFromServer(lines)
    const keys = new Set([...listed.docs.map(s => s.id), ...originals.keys(), ...ids])
    const snaps = await Promise.all([...keys].map(key => tx.get(doc(lines, key))))
    const current = { quote: data(head), items: snaps.filter(s => s.exists()).map(data) }
    if (!sameDocument(current, base)) {
      // A lost acknowledgement can be retried without writing another copy.
      const expected = { quote: { ...base.quote, ...patch }, items: rows }
      const content = doc => ({ quote: stripMeta(doc.quote), items: doc.items.map(stripMeta) })
      if (sameDocument(content(expected), content(current))) return
      conflict()
    }
    for (const key of originals.keys()) if (!ids.has(key)) tx.delete(doc(lines, key))
    for (const row of rows) {
      const ref = doc(lines, row.id)
      const old = originals.get(row.id)
      if (old) {
        const changes = changed(old, row, lineFields)
        if (Object.keys(changes).length) tx.update(ref, changes)
      } else {
        const { id: ignored, ...fields } = stripMeta(row)
        tx.set(ref, { ...fields, createdAt: serverTimestamp() })
      }
    }
    tx.update(header, { ...patch, updatedAt: serverTimestamp() })
  })
}

// Uploaded quotations have no editable lines. Keep the files and commercial
// fields in one version-checked update without touching conversion metadata.
const uploadedFields = ['client_name', 'quote_date', 'quote_currency', 'amount', 'status', 'notes',
  'attachments', 'removed_attachments']

// One preallocated ID per modal. A retry can acknowledge a previous commit
// but can never replace an existing quote, even after another staff edit.
export async function createUploadedQuote(id, form, customerId, attachments) {
  const header = doc(db, 'client_quotes', id)
  const payload = {
    quote_type: 'uploaded', customer_id: customerId || null, client_name: form.client_name.trim(),
    quote_date: form.quote_date, quote_currency: form.quote_currency,
    amount: form.amount === '' ? null : Number(form.amount), status: form.status,
    notes: form.notes.trim(), item_count: 0, attachments,
  }
  await runTransaction(db, async tx => {
    const snapshot = await tx.get(header)
    if (snapshot.exists()) {
      if (conversionCanonical(stripMeta(snapshot.data())) === conversionCanonical(payload)) return
      throw Object.assign(new Error('Quotation has changed'), { code: 'quote-conflict' })
    }
    tx.set(header, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  })
}

export async function commitUploadedQuote(base, draft, files = []) {
  if (base.quote_type !== 'uploaded' || draft.quote_type !== 'uploaded' || base.id !== draft.id) {
    throw new Error('Invalid uploaded quotation')
  }
  const header = doc(db, 'client_quotes', base.id)
  const patch = changed(base, draft, uploadedFields)
  if (files.length) {
    // Avoid sending files for an already stale draft. Storage writes cannot
    // run inside the transaction because Firestore can rerun its callback.
    if (files.some(file => !file.ready())) checkUploadedVersion(await getDocFromServer(header), base)
    const attachments = [...(draft.attachments || [])]
    for (const file of files) attachments.push(await file.upload())
    patch.attachments = attachments
  }
  if (!Object.keys(patch).length) return
  await runTransaction(db, async tx => {
    if (checkUploadedVersion(await tx.get(header), base, patch)) tx.update(header, { ...patch, updatedAt: serverTimestamp() })
  })
}

function checkUploadedVersion(snapshot, base, patch) {
  const current = snapshot.exists() && data(snapshot)
  if (current && conversionCanonical(current) === conversionCanonical(base)) return true
  // A lost acknowledgement may have committed the exact same files already.
  if (patch && current && conversionCanonical({ ...base, ...patch, updatedAt: current.updatedAt }) === conversionCanonical(current)) return false
  throw Object.assign(new Error('Quotation has changed'), { code: 'quote-conflict' })
}

export async function deleteUploadedQuote(base) {
  if (base.quote_type !== 'uploaded') throw new Error('Invalid uploaded quotation')
  const header = doc(db, 'client_quotes', base.id)
  await runTransaction(db, async tx => {
    checkUploadedVersion(await tx.get(header), base)
    tx.delete(header)
  })
}
