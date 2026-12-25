import { whatsappMode, whatsappConflict } from '../../../src/draftWhatsapp.js'
import { loadCustomerActivity } from './customerWorkbench.js'
import { outreachHold } from '../../../src/dailyDraftReview.js'
import { COOLDOWN_DAYS, TOPIC_COOLDOWN_DAYS, outreachBlocked, outreachDaysAgo } from '../../../src/outreachTiming.js'
import { FieldPath, FieldValue } from 'firebase-admin/firestore'
import { OC_DAILY_EMAIL_LIMIT, newsletterQuotaDay } from '../../../newsletter/manualLimits.js'
import { legacyCampaignEligible } from '../../../newsletter/eligibility.js'
import { scheduleInterval } from '../../../newsletter/schedule.js'
import { campaignOutcomes } from '../../../newsletter/campaignOutcomes.js'
import { isSuppressed, newsletterSuppression } from './newsletterSuppression.js'
import { readEmailQuota, saveEmailQuota } from './newsletterQuota.js'

const stamp = () => FieldValue.serverTimestamp()
const nextDay = time => Date.parse(newsletterQuotaDay(time) + 'T00:00:00Z') + 86400000
const normalize = email => typeof email === 'string' ? email.trim().toLowerCase() : ''

function records(db, job) {
  return {
    draft:db.doc((job.kind === 'daily-draft' ? 'outreach_drafts' : 'marketing_campaigns') + '/' + job.referenceId),
    person:db.doc((job.recipientKind === 'contact' ? 'marketing_contacts' : 'customers') + '/' + job.recipientId),
  }
}

// Check the same records inside the approval and delivery transactions.
export async function applicable(db, tx, job, id, instant, approving = false, audit = {}) {
  const { draft, person } = records(db,job)
  const [record, recipient, actor, signup] = await tx.getAll(draft,person,db.doc('users/' + job.authorizedBy),
    db.doc('website_newsletter/' + job.email))
  const data=record.data(), contact=recipient.data(), user=actor.data()
  const daily = job.kind === 'daily-draft'
  const approved = user?.role === 'admin' || (user?.role === 'staff' &&
    user.modules?.includes(daily ? 'customers' : 'marketing'))
  if (!approved || !data || !contact || isSuppressed(contact) || isSuppressed(signup.data())) return false
  if (daily) {
    const expected = approving ? data.status === 'pending_review' && !data.queuedMailId :
      data.status === 'scheduled' && data.queuedMailId === id
    if (!expected) return false
    if ((data.source || 'customer') !== job.recipientKind || normalize(data.customerEmail) !== job.email ||
        data.customerId !== job.recipientId) return false
  } else if (data.status !== 'active' || data.segment?.source === 'newsletter' ||
      campaignOutcomes(data.sent).has(job.recipientId) || campaignOutcomes(data.failed).has(job.recipientId) || !data.queued?.[job.recipientId]) return false
  if (job.recipientKind === 'contact' && (normalize(contact.email) !== job.email || !daily && !legacyCampaignEligible(contact))) return false
  if (job.recipientKind === 'customer') {
    const primary = contact.contacts?.find(row=>row.is_primary) || contact.contacts?.[0]
    const emails = [primary?.email,contact.contact_emails?.[0],contact.contact_email,
      ...(daily ? [...(contact.contact_emails || []),...(contact.contacts || []).map(row=>row.email)] : [])].map(normalize).filter(Boolean)
    if (daily ? !emails.includes(job.email) : contact.customer_type !== 'retail' || emails[0] !== job.email) return false
  }
  const { blocked, legacy } = await newsletterSuppression(db, tx, [job.email])
  if (blocked.has(job.email)) return false
  const [gate]=await loadCustomerActivity(db,null,{tx,now:instant,newsletter:!daily,
    recipients:[{id:job.recipientId,source:job.recipientKind,email:job.email}]})
  if (daily && approving && whatsappMode(data,gate)) {
    audit.reason=whatsappConflict
    return false
  }
  if (gate.gate!=='green') {
    audit.reason=gate.gateReasons.join(' · ')
    return false
  }
  if (!daily) return true
  if (job.recipientKind === 'contact' && (contact.source_import === 'wordpress_signup' ||
      !contact.emailable || (contact.status && contact.status !== 'subscribed') || contact.linked_customer_id ||
      contact.possible_customer_match || !contact.audiences?.includes('trade'))) return false
  if ([contact, legacy.get(job.email)].some(row => outreachHold(row) ||
      outreachBlocked(row?.blockOutreachUntil, instant) ||
      outreachDaysAgo(row?.lastOutreachAt, instant) < COOLDOWN_DAYS)) return false
  if (data.topicLabel) {
    const history = await tx.get(db.collection('outreach_drafts').where('topicLabel', '==', data.topicLabel)
      .select('customerEmail', 'customerId', 'personId', 'sentAt', 'status'))
    if (history.docs.some(row => row.id !== job.referenceId && ['sent','sent_whatsapp'].includes(row.get('status')) &&
        (normalize(row.get('customerEmail')) === job.email || row.get('customerId') === job.recipientId ||
          row.get('personId') === job.recipientId) &&
        outreachDaysAgo(row.get('sentAt'), instant) < TOPIC_COOLDOWN_DAYS)) return false
  }
  return true
}

async function send(request, config, id, job) {
  try {
    const res = await request('https://api.resend.com/emails',{
      method:'POST', signal:AbortSignal.timeout(6500), body:job.payload,
      headers:{Authorization:'Bearer ' + config.apiKey,'Content-Type':'application/json','Idempotency-Key':id},
    })
    const answer=await res.json()
    if (res.ok && typeof answer.id === 'string' && answer.id) return {providerId:answer.id}
    if (res.status === 429) return {defer:/daily|monthly|quota/i.test(answer.name + ' ' + answer.message)?'quota':'rate'}
    if ([400,401,403,404,422].includes(res.status)) return {rejected:true}
  } catch {}
  return {uncertain:true}
}

export async function processQueueItem(db, ref, config, now, apiFetch) {
  const claim = await db.runTransaction(async tx => {
    const instant = now(), saved = await tx.get(ref), job = saved.data()
    if (!['queued','sending'].includes(job?.state) || job.nextAt > instant) return null
    const audit={}
    const allowed = await applicable(db,tx,job,ref.id,instant,false,audit)
    const day = newsletterQuotaDay(instant)
    const retry = job.state === 'sending'
    if (retry && (!allowed || job.day !== day || nextDay(instant)-instant < 60000 || instant - job.startedAt >= 23 * 3600000)) {
      tx.update(ref,{state:'attention',nextAt:FieldValue.delete(),note:'An earlier provider response needs checking.',updatedAt:stamp()})
      return null
    }
    if (!allowed) {
      // A deleted parent or a Cancel action should never recreate the draft.
      const parent = await tx.get(records(db,job).draft)
      const reason=audit.reason || 'The approved send is no longer eligible.'
      tx.update(ref,{state:'skipped',nextAt:FieldValue.delete(),note:reason,skipped:1,
        skipAudit:{email:job.email,reason,checkedAt:instant},updatedAt:stamp()})
      if (parent.exists && job.kind === 'daily-draft' && parent.get('status') === 'scheduled' && parent.get('queuedMailId') === ref.id) {
        tx.update(parent.ref,{status:'skipped',queuedMailId:FieldValue.delete(),queuedSubject:FieldValue.delete(),scheduledAt:FieldValue.delete(),updatedAt:stamp()})
      } else if (parent.exists && job.kind === 'campaign') {
        tx.update(parent.ref,new FieldPath('queued',job.recipientId),FieldValue.delete(),
          new FieldPath('skippedRecipients',job.recipientId),{email:job.email,reason,checkedAt:instant})
      }
      return null
    }
    if (!retry) {
      const {ref:quota,reserved}=await readEmailQuota(db,tx,day)
      if (reserved >= OC_DAILY_EMAIL_LIMIT || nextDay(instant)-instant < 60000) {
        saveEmailQuota(tx,quota,reserved)
        tx.update(ref,{nextAt:nextDay(instant),updatedAt:stamp()})
        if (job.kind === 'daily-draft') tx.update(records(db,job).draft, { scheduledAt: nextDay(instant) })
        return null
      }
      saveEmailQuota(tx,quota,reserved+1)
    }
    const nextAt=instant+90000
    const claim={...job,state:'sending',day,startedAt:job.startedAt || instant,nextAt}
    tx.update(ref,{state:claim.state,day,startedAt:claim.startedAt,nextAt,updatedAt:stamp()})
    return {...claim,retry}
  })
  if (!claim) return

  const receipt=await send(apiFetch,config,ref.id,claim)
  await db.runTransaction(async tx=>{
    const saved=await tx.get(ref)
    if (saved.get('state') !== 'sending' || saved.get('nextAt') !== claim.nextAt) return
    const {draft,person}=records(db,claim)
    const instant=now()
    if (receipt.providerId) {
      const [parent,recipient]=await tx.getAll(draft,person)
      tx.update(ref,{state:'sent',providerId:receipt.providerId,sentAt:stamp(),nextAt:FieldValue.delete(),updatedAt:stamp()})
      if (!parent.exists) return
      if (claim.kind === 'daily-draft') {
        const message=JSON.parse(claim.payload)
        tx.update(draft,{status:'sent',sentAt:stamp(),reviewedAt:stamp(),reviewedBy:claim.authorizedBy,
          queuedMailId:FieldValue.delete(),queuedMailError:FieldValue.delete(),scheduledAt:FieldValue.delete()})
        if (!recipient.exists) return
        tx.update(person,{lastOutreachAt:stamp()})
        const interest=parent.get('topicLabel') || parent.get('productName')
        tx.set(person.collection('enquiries').doc(ref.id),{
          date:stamp(),contact_id:null,description:'Sent Daily Drafts outreach email — '+message.subject+'\n\n'+message.text,
          product_interest:interest?[interest]:[],channel:'Email',status:'Open',follow_up_date:null,
          outcome_notes:'',linked_quote_ids:[],createdAt:stamp(),updatedAt:stamp(),
        })
      } else {
        tx.update(draft,new FieldPath('sent',claim.recipientId),new Date(instant).toISOString(),
          new FieldPath('queued',claim.recipientId),FieldValue.delete(),'updated_at',stamp())
      }
    } else if ((receipt.defer || receipt.rejected) && !claim.retry) {
      const quota=db.doc('newsletter_send_quota/' + claim.day)
      const used=(await tx.get(quota)).get('reserved') || 0
      if (receipt.rejected) {
        const parent=await tx.get(draft)
        tx.update(ref,{state:'attention',note:'The mail provider rejected the queued email.',nextAt:FieldValue.delete(),updatedAt:stamp()})
        if (claim.kind==='daily-draft' && parent.exists) tx.update(draft,{queuedMailError:'The mail provider rejected the queued email.'})
      } else {
        const nextAt = receipt.defer === 'quota' ? nextDay(instant) : instant + scheduleInterval
        tx.update(ref,{state:'queued',startedAt:FieldValue.delete(),nextAt,updatedAt:stamp()})
        if (claim.kind === 'daily-draft') tx.update(draft, { scheduledAt: nextAt })
      }
      saveEmailQuota(tx,quota,Math.max(0,used-1))
    } else {
      tx.update(ref,{nextAt:instant+scheduleInterval,updatedAt:stamp()})
    }
  })
}

export async function runOcMailQueue({db,config,now=Date.now,apiFetch=fetch}) {
  const due=await db.collection('oc_mail_queue').where('nextAt','<=',now()).orderBy('nextAt').limit(4).get()
  const results=await Promise.allSettled(due.docs.map(item=>processQueueItem(db,item.ref,config,now,apiFetch)))
  if (results.some(r=>r.status==='rejected')) {
    console.error('Queued mail could not verify or record a delivery. Check the pending job before retrying.')
    throw Error('Queued delivery requires verification')
  }
}
