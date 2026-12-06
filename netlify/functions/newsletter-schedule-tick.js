import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { runNewsletterSchedule } from './lib/newsletterSchedule.js'

export default async function handler(request, context) {
  const { NEWSLETTER_PUBLIC_URL: base, NEWSLETTER_LINK_SECRET: secret, RESEND_API_KEY: apiKey } = process.env
  if (context?.deploy?.context !== 'production' || context.deploy.published !== true ||
      base !== 'https://portal.crystocraft.com' || !secret || !apiKey) {
    return new Response(null, { status: 204 })
  }
  initAdminApp()
  await runNewsletterSchedule({ db: getFirestore(), config: { base, secret, apiKey } })
  return new Response(null, { status: 204 })
}

export const config = { schedule: '*/5 * * * *' }
