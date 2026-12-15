import { doc, runTransaction } from 'firebase/firestore'

export const erpCodeKey = value => String(value ?? '').trim().toUpperCase()

// A fresh scan catches legacy random IDs. Concurrent JES imports of the same
// code use one document, so the losing transaction never overwrites the winner.
// Keep manual creation separate, including deliberately shared customer codes.
export async function createErpRecord(db, collectionName, payload) {
  const key = erpCodeKey(payload.erp_code)
  if (!key) throw Error('An ERP code is required for import.')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  const id = 'jes_' + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
  const ref = doc(db, collectionName, id)
  return runTransaction(db, async tx => {
    const current = await tx.get(ref)
    if (current.exists()) {
      if (erpCodeKey(current.data().erp_code) !== key) {
        throw Error('An earlier import has a different ERP code now. Review the linked record before importing.')
      }
      return null
    }
    tx.set(ref, payload)
    return ref
  })
}
