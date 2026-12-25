import { whatsappMode, whatsappConflict } from '../../../src/draftWhatsapp.js'
import { ocDateOnly } from '../../../src/ocTime.js'
import { loadCustomerActivity } from './customerWorkbench.js'
import { FieldValue } from 'firebase-admin/firestore'
import { personalMessage } from '../../edge-functions/lib/personalMessage.js'
import { queuedMailId } from '../../edge-functions/lib/ocMailQueue.js'
import { scheduleInterval } from '../../../newsletter/schedule.js'
import { draftFields, reviewSnapshot } from '../../../src/dailyDraftReview.js'
import { outreachEmail, validOutreachEmail } from '../../../src/exactOutreachRecipients.js'
import { asOcDate } from '../../../src/ocTime.js'
import { applicable, processQueueItem } from './ocMailQueue.js'

const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } })
const conflict = error => json({ error }, 409)
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 254 && !id.includes('/')
const canReview = user => user?.role === 'admin' ||
  (user?.role === 'staff' && Array.isArray(user.modules) && user.modules.includes('customers'))

// Narrow projection only. Never return user profiles, addresses, invitation
// tokens or account settings to the marketing page.
export async function portalContext(db, now) {
  const [accounts, invitations] = await Promise.all([
    db.collection('users').where('role', '==', 'customer').select('customer_id', 'account_type', 'status', 'last_login_at').get(),
    db.collection('portal_invitations').where('status', 'in', ['pending', 'claimed']).select('customer_id', 'status', 'expires_at').get(),
  ])
  const result = new Map()
  for (const doc of invitations.docs) {
    const { customer_id: id, expires_at, status } = doc.data()
    if (!id || (status === 'pending' && expires_at && !(asOcDate(expires_at).getTime() > now))) continue
    result.set(id, { portalStatus: 'invited', lastLoginAt: null })
  }
  for (const doc of accounts.docs) {
    const { customer_id: id, status, account_type, last_login_at } = doc.data()
    if (!id || status !== 'approved' || account_type === 'internal') continue
    const login = asOcDate(last_login_at).getTime()
    const prior = result.get(id)?.lastLoginAt
    result.set(id, { portalStatus: 'active', lastLoginAt:
      login > 0 && login <= now && (!prior || login > Date.parse(prior)) ? new Date(login).toISOString() : prior || null })
  }
  return Object.fromEntries(result)
}

function cancel(tx, draft, ref, job) {
  if (draft.status !== 'scheduled' || draft.queuedMailId !== ref.id || job?.state !== 'queued' ||
      job.kind !== 'daily-draft' || job.referenceId !== draft.id || job.startedAt) {
    return conflict('This send has started or changed. Reload to check its status.')
  }
  // Only an unclaimed job can be removed. Preserve the reviewed draft and
  // release the deterministic job key so it can be approved again.
  tx.delete(ref)
  tx.update(draft.ref, { status: 'pending_review', queuedMailId: FieldValue.delete(), queuedSubject: FieldValue.delete(),
    scheduledAt: FieldValue.delete(), queuedMailError: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() })
  return json({ cancelled: true })
}

export function dailyReviewHandler({ db, verify, config, now = Date.now, apiFetch = fetch }) {
  return async request => {
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)
    const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
    const identity = token && await verify(token).catch(() => null)
    if (!identity?.uid) return json({ error: 'Please sign in.' }, 401)
    const actor = db.doc('users/' + identity.uid)
    const profile = (await actor.get()).data()
    if (identity.uid.startsWith('mcp-') || !canReview(profile)) return json({ error: 'Access denied.' }, 403)
    const input = await request.json().catch(() => null)
    if (input?.action === 'safety' || input?.action === 'context') {
      if (profile.role !== 'admin' && !profile.modules.includes('marketing')) return json({ error:'Access denied.' },403)
      const { recipients }=input
      if (!Array.isArray(recipients) || !recipients.length || recipients.length>100 ||
          recipients.some(row=>!validId(row?.id) || !['contact','customer'].includes(row.source) ||
          typeof row.email!=='string' || !validOutreachEmail(row.email) || row.email.includes('/'))) return json({error:'Invalid recipients.'},400)
      try {
        const gates=await loadCustomerActivity(db,null,{recipients,now:now(),context:input.action==='context'})
        return json({gates})
      } catch {
        console.error('Daily Drafts safety history unavailable')
        return json({error:'Could not verify contact history. Retry before drafting or approving.'},503)
      }
    }
    if (input?.action === 'portal') {
      if (profile.role !== 'admin' && !profile.modules.includes('marketing')) return json({ error: 'Access denied.' }, 403)
      return json({ customers: await portalContext(db, now()) })
    }
    const { action = 'schedule', draftId, sendAt, reviewed } = input || {}
    if (!validId(draftId) || !['schedule', 'cancel', 'send', 'markWhatsApp', 'switchEmail', 'switchWhatsApp'].includes(action)) return json({ error: 'Invalid draft action.' }, 400)
    const requested = typeof sendAt === 'string' && /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:\d\d)$/.test(sendAt)
      ? Date.parse(sendAt) : sendAt
    if (sendAt !== undefined && (action !== 'schedule' || !Number.isSafeInteger(requested) ||
        requested <= now() || requested > 8640000000000000)) return json({ error: 'Choose a future time.' }, 400)
    const emailAction = action === 'schedule' || action === 'send'

    const draftRef = db.doc('outreach_drafts/' + draftId)
    const result = await db.runTransaction(async tx => {
      const [profile, saved] = await tx.getAll(actor, draftRef)
      if (!canReview(profile.data())) return json({ error: 'Access denied.' }, 403)
      const d = saved.data()
      if (!d) return json({ error: 'Draft not found.' }, 404)
      const recipientId = d.customerId, recipientKind = d.source || 'customer', email = outreachEmail(d.customerEmail)
      if (!validId(recipientId) || !['contact','customer'].includes(recipientKind) || !validOutreachEmail(email)) {
        return conflict('Check the saved recipient.')
      }
      const id = await queuedMailId('daily-draft', draftId, recipientId)
      const ref = db.doc('oc_mail_queue/' + id)
      const existing = await tx.get(ref)
      if (action === 'cancel') return cancel(tx, { ...d, id: draftId, ref: draftRef }, ref, existing.data())
      if (existing.exists || d.status !== 'pending_review' || d.queuedMailId) return conflict('Already reviewed. Reload to check the draft.')
      if (reviewed !== undefined && JSON.stringify(reviewed) !== JSON.stringify(reviewSnapshot(d))) {
        return conflict('This draft changed since you reviewed it. Reload before approving.')
      }
      if (emailAction && whatsappMode(d)) return conflict(whatsappConflict)
      if (emailAction && (!config.FROM || !config.apiKey)) return json({ error: 'Mail is not configured.' }, 503)
      if (!emailAction) {
        if (profile.data().role!=='admin' && !profile.data().modules?.includes('marketing')) return json({error:'Access denied.'},403)
        if (!reviewed || (d.channelOverride || '') !== input.previousOverride) return conflict('Channel changed. Reload before continuing.')
        const [gate] = await loadCustomerActivity(db,null,{tx,now:now(),recipients:[{id:recipientId,source:recipientKind,email}]})
        if (d.recommendedChannel!=='whatsapp' && gate?.recommendedChannel!=='whatsapp') return conflict('Check the saved WhatsApp conversation.')
        const stamp=FieldValue.serverTimestamp()
        if (action!=='markWhatsApp') {
          const override=action==='switchEmail'?'email':''
          tx.update(draftRef,{recommendedChannel:'whatsapp',channelOverride:override,updatedAt:stamp,
            ...(gate.whatsappLatest ? {whatsappLatest:gate.whatsappLatest} : {})})
          return json({changed:true,channelOverride:override})
        }
        if (!whatsappMode(d,gate) || !d.draftBody?.trim() || gate.gate!=='green' || d.reviewDate>ocDateOnly(now()))
          return conflict('Check the channel, message, safety and review date before logging WhatsApp.')
        const person=db.doc((recipientKind==='contact'?'marketing_contacts/':'customers/')+recipientId)
        tx.create(person.collection('enquiries').doc('whatsapp-'+id),{
          date:stamp,contact_id:null,description:d.draftBody,channel:'WhatsApp',status:'Closed',draftId,
          product_interest:[d.topicLabel || d.productName].filter(Boolean),follow_up_date:null,
          outcome_notes:'Manually sent on WhatsApp',linked_quote_ids:[],createdAt:stamp,updatedAt:stamp,
        })
        tx.update(person,{lastOutreachAt:stamp})
        tx.update(draftRef,{status:'sent_whatsapp',sentAt:stamp,reviewedAt:stamp,reviewedBy:identity.uid,updatedAt:stamp})
        return json({logged:true})
      }
      const { subject, body, imageUrls, links } = draftFields(d)
      const web = value => typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value)
      if (!subject?.trim() || !body?.trim() || !Array.isArray(imageUrls) || imageUrls.length > 2 ||
          !imageUrls.every(web) || !Array.isArray(links) || !links.every(link => web(link?.url))) {
        return json({ error: 'Check the subject, message and attachment URLs.' }, 400)
      }
      const t = now()
      if (d.reviewDate && d.reviewDate > ocDateOnly(t)) {
        return conflict('Review this draft on or after ' + d.reviewDate + ' (Hong Kong time).')
      }
      const nextAt = action === 'send' ? t : requested ?? (Math.floor(t / scheduleInterval) + 1) * scheduleInterval
      const job = { kind: 'daily-draft', referenceId: draftId, recipientId, recipientKind, email,
        authorizedBy: identity.uid, authorizedAt: FieldValue.serverTimestamp(), state: 'queued', nextAt }
      const audit={}
      if (!await applicable(db, tx, job, id, t, true, audit)) {
        return conflict(audit.reason || 'Check the recipient, outreach holds, suppression and cooldowns before approval.')
      }
      const payload = personalMessage(config, { draftId, recipientKind, recipientId, customerEmail: email,
        subject: subject.trim(), text: body.trim(), imageUrls, links })
      tx.create(ref, { ...job, payload: JSON.stringify(payload) })
      tx.update(draftRef, { status: 'scheduled', queuedMailId: id, queuedSubject: payload.subject,
        scheduledAt: nextAt, updatedAt: FieldValue.serverTimestamp() })
      return { ref, nextAt }
    })
    if (result instanceof Response) return result
    if (action === 'schedule') return json({ queued: true, nextAt: result.nextAt })
    // Immediate Send uses the very same claim, quota and provider key. A tab
    // closing here cannot lose the receipt or create a second delivery.
    await processQueueItem(db, result.ref, config, now, apiFetch)
    const job = (await result.ref.get()).data()
    if (job?.state === 'sent') return json({ sent: true })
    if (['queued', 'sending'].includes(job?.state)) return json({ queued: true, nextAt: job.nextAt })
    return conflict('Delivery needs review. Reload Daily Drafts for the latest status.')
  }
}
