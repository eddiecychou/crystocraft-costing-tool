import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { validCustomerFileId } from '../../src/customerFilesModel.js'

const reply = (body, status = 200) => Response.json(body, { status, headers: {
  'Cache-Control': 'private, no-store', 'Netlify-CDN-Cache-Control': 'no-store', Vary: 'Authorization',
} })

// Same index as the storefront, deliberately separate projection. Staff can
// see internal images here. Never return orphaned or non-product photos.
export async function staffPhotos(db, customerId) {
  const matches = await db.collectionGroup('images').where('branded_for_customer_id', '==', customerId)
    .select('branded_for_customer_id', 'file_url', 'caption', 'visibility').get()
  const groups = new Map()
  for (const doc of matches.docs) {
    const ref = doc.ref.parent.parent
    const image = doc.data()
    if (ref?.parent.path !== 'products' || image.branded_for_customer_id !== customerId) continue
    if (!groups.has(ref.id)) groups.set(ref.id, { ref, photos: [] })
    groups.get(ref.id).photos.push({
      id: doc.id, product_id: ref.id, file_url: image.file_url, caption: image.caption, visibility: image.visibility,
    })
  }
  const refs = Array.from(groups.values(), group => group.ref)
  const photos = []
  for (let i = 0; i < refs.length; i += 100) {
    const docs = await db.getAll(...refs.slice(i, i + 100), { fieldMask: ['name'] })
    for (const doc of docs) {
      if (!doc.exists) continue
      for (const photo of groups.get(doc.id).photos) photos.push({ ...photo, product_name: doc.data().name || '' })
    }
  }
  return photos
}

export async function handlePhotos(req, verify, db) {
  if (req.method !== 'GET') return reply({}, 405)
  const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
  if (!token) return reply({}, 401)
  let uid
  try { uid = (await verify(token, true)).uid } catch { return reply({}, 401) }
  if (!uid || uid === 'mcp-range-upload-service') return reply({}, 403)
  const id = new URL(req.url).searchParams.get('customer')
  if (!validCustomerFileId(id)) return reply({}, 400)
  const profile = (await db.doc('users/' + uid).get()).data()
  const modules = profile?.role === 'staff' && Array.isArray(profile.modules) ? profile.modules : []
  if (profile?.role !== 'admin' && !(modules.includes('customers') &&
    (modules.includes('products') || modules.includes('quotes')))) return reply({}, 403)
  if (!(await db.doc('customers/' + id).get()).exists) return reply({}, 404)
  return reply({ photos: await staffPhotos(db, id) })
}

export default async req => {
  try {
    initAdminApp()
    return await handlePhotos(req, (token, revoked) => getAuth().verifyIdToken(token, revoked), getFirestore())
  } catch { return reply({}, 503) }
}
export const config = { path: '/api/staff-brand-photos' }
