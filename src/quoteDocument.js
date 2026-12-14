import { collection, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { conversionCanonical } from './quoteConversionModel.js'

const headerFields = ['client_name', 'contact_name', 'contact_email', 'contact_phone', 'contact_address',
  'quote_date', 'quote_no', 'ref_no', 'status', 'notes', 'show_total', 'bank_account_id', 'bank_snapshot']
const lineFields = ['product_unit', 'custom_image', 'item_remarks', 'product_name', 'gift_variation', 'tiers', 'sort_order']
const pick = (row, fields) => Object.fromEntries(fields.filter(k => Object.hasOwn(row, k)).map(k => [k, row[k]]))
const data = snap => ({ ...snap.data(), id: snap.id })
const sorted = items => [...items].sort((a,b) => a.id.localeCompare(b.id))
const canonical = ({ quote, items }) => conversionCanonical([quote, sorted(items)])
const sameDocument = (a,b) => canonical(a) === canonical(b)

export async function loadQuoteDocument(id) {
  const ref = doc(db, 'client_quotes', id)
  const header = await getDocFromServer(ref)
  if (!header.exists()) throw new Error('Quotation unavailable.')
  const quote = data(header)
  if (quote.quote_type === 'uploaded') return { quote, items: [] }
  const lines = await getDocsFromServer(collection(db, 'client_quotes', id, 'items'))
  const items = lines.docs.map(data).sort((a,b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
    (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0))
  return { quote, items }
}

// Keep Firestore metadata, conversion pointers and non-editable header fields out of local drafts.
export async function documentVersion(base) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(base)))
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}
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
