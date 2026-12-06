import { createHash } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'

const project = 'crystocraft-newsletter-stage'
export const syntheticAddress = email => /^qa-(?:footer|popup)-[a-z0-9-]{1,50}@example\.invalid$/.test(email)

// This project has no provider credential. Captures are server-only and keyed
// exactly like the provider request so a retry cannot create a second message.
export function stagingNewsletterMail(db, env) {
  const projectId = env.VITE_FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID
  const stageSite = env.SITE_ID === 'df07f968-eff5-4640-ab83-52eb1871b906'
  if (!stageSite && projectId !== project) return null
  if (projectId !== project || env.FIREBASE_PROJECT_ID && env.FIREBASE_PROJECT_ID !== project) {
    throw Error('Newsletter staging project mismatch')
  }
  return async (bytes, key) => {
    const message = JSON.parse(bytes)
    if (message.to?.length !== 1 || !syntheticAddress(message.to[0])) throw Error('Synthetic recipient required')
    const id = createHash('sha256').update(key).digest('hex')
    const ref = db.collection('newsletter_mock_inbox').doc(id)
    await db.runTransaction(async tx => {
      const old = await tx.get(ref)
      if (!old.exists) tx.create(ref, { message, capturedAt: FieldValue.serverTimestamp() })
      else if (old.get('message.html') !== message.html) throw Error('Mock delivery content changed')
    })
    return { status: 'sent', provider_id: 'mock-' + id }
  }
}
