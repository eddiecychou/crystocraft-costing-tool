import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { createQuoteDuplicateHandler, unavailable } from './lib/quoteDuplicate.js'

export default async function duplicate(req) {
  try {
    initAdminApp()
    return await createQuoteDuplicateHandler(getFirestore(), token => getAuth().verifyIdToken(token, true))(req)
  } catch {
    return unavailable()
  }
}
export const config = { path: '/api/quote-duplicate' }
