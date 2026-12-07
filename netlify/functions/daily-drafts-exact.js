import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { exactDailyDraftsHandler } from './lib/exactDailyDrafts.js'

export default async function handler(req) {
  try {
    initAdminApp()
    return await exactDailyDraftsHandler({
      db: getFirestore(),
      verify: token => getAuth().verifyIdToken(token, true),
    })(req)
  } catch {
    return Response.json({ error: 'Draft creation is unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}

export const config = { path: '/api/daily-drafts-exact' }
