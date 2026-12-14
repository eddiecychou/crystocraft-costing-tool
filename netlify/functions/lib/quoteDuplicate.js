import { Timestamp } from 'firebase-admin/firestore'
import { duplicateQuoteFields, validConversionId } from '../../../src/quoteConversionModel.js'
import { documentVersion, orderQuoteItems, validCopyIdentity } from '../../../src/quoteSnapshot.js'
import { permitted } from './orderRequestAccess.js'

const reply = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Authorization' },
})
export const unavailable = () => reply({ error: 'Copy confirmation unavailable.' }, 503)
const denied = { state: 'denied' }
const review = { state: 'review' }
const maxLines = 1000 // Same bounded query as Quote → Order.
const row = snap => ({ ...snap.data(), id: snap.id })

// Membership, headers and line edits must all be part of one transaction.
// Never take commercial fields, a destination ID or order links from the client.
async function snapshot(tx, ref) {
  const header = await tx.get(ref)
  if (!header.exists) return null
  const lines = await tx.get(ref.collection('items').limit(maxLines + 1))
  return { quote: row(header), items: orderQuoteItems(lines.docs.map(row)) }
}

async function copyOrCheck(db, uid, input, create) {
  const source = db.collection('client_quotes').doc(input.quote_id)
  const receipt = source.collection('copy_requests').doc(input.request_id)
  const destination = create ? db.collection('client_quotes').doc() : null
  return db.runTransaction(async tx => {
    const profile = (await tx.get(db.collection('users').doc(uid))).data()
    if (uid === 'mcp-range-upload-service' || !permitted(profile, 'quotes') ||
        ['disabled', 'pending', 'suspended', 'rejected'].includes(profile.status)) return denied

    // Always resolve a committed attempt before checking the current source.
    // A later price edit must not strand an already completed copy.
    const saved = await tx.get(receipt)
    if (saved.exists) {
      const r = saved.data()
      if (r.uid !== uid || r.source_version !== input.source_version || !validConversionId(r.copy_id)) return review
      const copy = await snapshot(tx, db.collection('client_quotes').doc(r.copy_id))
      if (!copy || copy.items.length !== r.count || await documentVersion(copy) !== r.copy_version) {
        return { state: 'review', copy_id: r.copy_id }
      }
      return { state: 'confirmed', copy_id: r.copy_id }
    }
    if (!create) return { state: 'absent' }

    const base = await snapshot(tx, source)
    if (!base || base.quote.quote_type === 'uploaded') return { state: 'stale' }
    if (base.items.length > maxLines) return { state: 'oversize' }
    if (await documentVersion(base) !== input.source_version) return { state: 'stale' }

    // Millisecond precision round-trips exactly through Firestore. The receipt
    // compares even the creation stamps, so replacement documents fail closed.
    const now = Timestamp.fromMillis(Date.now())
    const header = {
      ...duplicateQuoteFields(base.quote), status: 'draft', item_count: base.items.length,
      createdAt: now, updatedAt: now,
    }
    const items = base.items.map(({ id, updatedAt, ...fields }, sort_order) => ({
      ...fields, id: destination.collection('items').doc().id, createdAt: now, sort_order,
    }))
    const copy_version = await documentVersion({ quote: { ...header, id: destination.id }, items })
    tx.create(destination, header)
    for (const { id, ...line } of items) tx.create(destination.collection('items').doc(id), line)
    tx.create(receipt, {
      uid, source_version: input.source_version, copy_id: destination.id,
      copy_version, count: items.length, createdAt: now,
    })
    return { state: 'created' }
  })
}

export function createQuoteDuplicateHandler(db, verifyToken) {
  return async req => {
    if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)
    const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
    let uid
    try {
      if (!token || token.length > 8192) throw Error()
      uid = (await verifyToken(token)).uid
      if (!uid) throw Error()
    } catch {
      return reply({ error: 'Sign in again.' }, 401)
    }
    const raw = await req.text()
    let input
    try { input = JSON.parse(raw) } catch { return reply({ error: 'Invalid request' }, 400) }
    if (raw.length > 2048 || !input || typeof input !== 'object' ||
        Object.keys(input).some(k => !['quote_id', 'request_id', 'source_version', 'action'].includes(k)) ||
        !validConversionId(input.quote_id) || !['copy', 'check'].includes(input.action) ||
        !validCopyIdentity(input)) {
      return reply({ error: 'Invalid copy request' }, 400)
    }
    try {
      let result = await copyOrCheck(db, uid, input, input.action === 'copy')
      if (result.state === 'created') result = await copyOrCheck(db, uid, input, false)
      return reply(result, result.state === 'denied' ? 403 : 200)
    } catch {
      return unavailable()
    }
  }
}
