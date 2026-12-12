import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { dailyReviewHandler } from './lib/dailyDraftReview.js'
import { personalSender } from '../edge-functions/lib/personalMessage.js'

export default async function handler(request) {
  try {
    initAdminApp()
    return await dailyReviewHandler({
      db: getFirestore(), verify: token => getAuth().verifyIdToken(token, true),
      config: { ...personalSender(key => process.env[key]), apiKey: process.env.RESEND_API_KEY },
    })(request)
  } catch {
    return Response.json({ error: 'Could not confirm the result. Reload Daily Drafts before retrying.' }, { status: 503 })
  }
}

export const config = { path: '/api/daily-drafts-review' }
