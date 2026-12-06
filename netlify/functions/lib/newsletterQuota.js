import { Timestamp } from 'firebase-admin/firestore'
import { manualSendCount } from '../../../newsletter/sharedQuota.js'

export async function readEmailQuota(db, tx, day) {
  const ref = db.doc('newsletter_send_quota/' + day)
  const snapshot = await tx.get(ref)
  let reserved = snapshot.get('reserved') || 0
  if (!snapshot.get('includesManualHistory')) {
    const since = Timestamp.fromDate(new Date(day + 'T00:00:00Z'))
    const [drafts, campaigns] = await Promise.all([
      tx.get(db.collection('outreach_drafts').where('sentAt','>=',since).select()),
      tx.get(db.collection('marketing_campaigns').where('updated_at','>=',since).select('segment','sent')),
    ])
    reserved += manualSendCount(drafts.size,campaigns.docs.map(item => item.data()),day)
  }
  return { ref, reserved }
}

export const saveEmailQuota = (tx, ref, reserved) => tx.set(ref, { reserved, includesManualHistory:true }, { merge:true })
