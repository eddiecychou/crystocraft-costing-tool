import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { privateJson } from './lib/customerAccess.js'
import { publishCorporatePrice, PublicationError } from './lib/corporatePublish.js'

export default async req => {
  if (req.method !== 'POST') return privateJson({ error: 'POST required.' }, 405)
  const token = /^Bearer (\S+)$/i.exec(req.headers.get('authorization') || '')?.[1]
  if (!token) return privateJson({ error: 'Please sign in.' }, 401)
  let uid
  try {
    initAdminApp()
    uid = (await getAuth().verifyIdToken(token, true)).uid
  } catch { return privateJson({ error: 'Please sign in again.' }, 401) }
  try {
    const input = await req.json().catch(() => null)
    await publishCorporatePrice(getFirestore(), uid, input)
    return privateJson({ published: true }, 200)
  } catch (e) {
    if (e instanceof PublicationError) return privateJson({ error: e.message }, e.status)
    return privateJson({ error: 'Could not confirm the publication. Reload and check prices before retrying.' }, 503)
  }
}
export const config = { path: '/api/publish-corporate-price' }
