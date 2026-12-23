import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { runDigest } from './lib/dashboardDigest.js'

export default async function handler(_request, context) {
  if (context?.deploy?.context === 'production' && context.deploy.published === true) {
    initAdminApp()
    console.log('Dashboard digest', await runDigest(getFirestore()))
  }
  return new Response(null, { status: 204 })
}

// 08:00 Hong Kong (00:00 UTC). The later ticks only recover missed or failed delivery.
export const config = { schedule: '0,10,20 0 * * *' }
