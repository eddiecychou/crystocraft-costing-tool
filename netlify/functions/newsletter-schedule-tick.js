import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { runNewsletterSchedule, runSubscriberSchedules } from './lib/newsletterSchedule.js'
import { runOcMailQueue } from './lib/ocMailQueue.js'

export default async function handler(request, context) {
  const { NEWSLETTER_PUBLIC_URL: base, NEWSLETTER_LINK_SECRET: secret, RESEND_API_KEY: apiKey } = process.env
  if (context?.deploy?.context !== 'production' || context.deploy.published !== true ||
      base !== 'https://portal.crystocraft.com' || !secret || !apiKey) {
    return new Response(null, { status: 204 })
  }
  initAdminApp()
  const options = { db:getFirestore(), config:{base,secret,apiKey} }
  const started = Date.now()
  await runNewsletterSchedule(options)
  if (Date.now()-started < 14000) await runOcMailQueue(options)
  if (Date.now()-started < 14000) await runSubscriberSchedules(options)
  return new Response(null, { status: 204 })
}

export const config = { schedule: '*/5 * * * *' }
