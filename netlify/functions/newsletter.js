import { getFirestore } from 'firebase-admin/firestore'
import { getAuth } from 'firebase-admin/auth'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { stagingNewsletterMail, syntheticAddress } from './lib/newsletterStaging.js'
import { newsletterHandler } from './lib/newsletter.js'

export default async function handler(req, context) {
  try {
    initAdminApp()
    const db = getFirestore(), env = process.env
    const mock = stagingNewsletterMail(db, env)
    const live = context?.deploy?.context === 'production' && context.deploy.published === true
    const newSignupWelcome = env.NEWSLETTER_SINGLE_OPT_IN_WELCOME_ENABLED === 'true' &&
      (!!mock || (live && env.NEWSLETTER_PUBLIC_URL === 'https://portal.crystocraft.com' &&
        !!env.NEWSLETTER_LINK_SECRET && !!env.RESEND_API_KEY))
    const config = { base: env.NEWSLETTER_PUBLIC_URL, secret: env.NEWSLETTER_LINK_SECRET, apiKey: mock ? 'mock-only' : env.RESEND_API_KEY, acceptsEmail: mock ? syntheticAddress : undefined,
      formOptIn: env.NEWSLETTER_FORM_OPT_IN_ENABLED === 'true', newSignupWelcome, recipientPreview: true,
      schedulingEnabled: live && !mock,
      firstBatchGrant: live && !mock ? env.NEWSLETTER_FIRST_BATCH_GRANT : undefined,
      confirmation: env.NEWSLETTER_CONFIRMATION_ENABLED === 'true', welcome: env.NEWSLETTER_WELCOME_ENABLED === 'true',
      origins: (env.SUBSCRIBE_ALLOWED_ORIGINS || 'https://www.crystocraft.com,https://crystocraft.com').split(',').map(s => s.trim()) }
    const principal = async request => {
      const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
      if (!token) return null
      const identity = await getAuth().verifyIdToken(token, true).catch(() => null)
      if (!identity || identity.uid === 'mcp-range-upload-service') return null
      const profile = (await db.doc('users/' + identity.uid).get()).data()
      return { uid: identity.uid, profile }
    }
    return newsletterHandler({ db, config, send: mock || undefined,
      manualSend: env.NEWSLETTER_MANUAL_MOCK_ENABLED === 'true' ? mock : undefined,
      authorized: async request => {
        const { profile } = await principal(request) || {}
        return profile?.role === 'admin' || (profile?.role === 'staff' && Array.isArray(profile.modules) && profile.modules.includes('marketing'))
      },
      reviewerFor: async request => {
        const actor = await principal(request)
        return actor?.profile?.role === 'admin' ? actor.uid : null
      },
    })(req)
  } catch {
    return Response.json({ error: 'Newsletter service unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
export const config = { path: ['/api/subscribe','/api/newsletter-confirm','/api/newsletter-unsubscribe','/api/newsletter-review','/api/newsletter-introduction','/api/newsletter-introduction-once','/api/newsletter-schedule','/api/newsletter-batches','/api/campaign-tracking'] }
