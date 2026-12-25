import { ocDateOnly } from '../../../src/ocTime.js'
import { outreachHold } from '../../../src/dailyDraftReview.js'
import { createHash } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { EXACT_DRAFT_RECIPIENT_LIMIT, exactOutreachRecipients, exactTradeRecipient, outreachEmail, validOutreachEmail } from '../../../src/exactOutreachRecipients.js'
import { outreachDraftFields } from '../../../src/outreachDraftRecord.js'
import { COOLDOWN_DAYS, TOPIC_COOLDOWN_DAYS, outreachBlocked, outreachDaysAgo } from '../../../src/outreachTiming.js'
import { isSuppressed, newsletterSuppression } from './newsletterSuppression.js'

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const nonempty = (value, max) => typeof value === 'string' && value.length <= max && value.trim()
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)

// Dated drafts can wait out timing holds. Unknown or compliance holds still fail closed.
const reviewHolds = new Set(['Open enquiry', COOLDOWN_DAYS + '-day outreach cooldown'])

function draftInput(data, time) {
  const reviewDate = data?.reviewDate
  if (reviewDate !== undefined && (typeof reviewDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(reviewDate) || reviewDate < ocDateOnly(time) ||
      ocDateOnly(Date.parse(reviewDate + 'T00:00:00+08:00')) !== reviewDate)) return null
  if (!Array.isArray(data?.recipients) || !data.recipients.length ||
      data.recipients.length > EXACT_DRAFT_RECIPIENT_LIMIT ||
      !nonempty(data.topicLabel, 200) || !nonempty(data.master?.subject, 998) || !nonempty(data.master?.body, 30000)) return null

  const recipients = data.recipients.map(row => ({ source: row?.source === undefined ? 'customer' : row.source, customerId: row?.customerId, email: outreachEmail(row?.email) }))
  if (recipients.some(row => !validOutreachEmail(row.email) ||
    (row.source === 'contact' ? row.customerId !== row.email : row.source !== 'customer' || !validId(row.customerId)))) return null
  const { imageUrls = [], links = [], productId, productName, productSource } = data
  if (!Array.isArray(imageUrls) || imageUrls.length > 2 || imageUrls.some(url => !nonempty(url, 3500)) ||
      !Array.isArray(links) || links.length > 30 ||
      links.some(link => !nonempty(link?.url, 3500) || !nonempty(link?.title, 3500)) ||
      (productId && !nonempty(productId, 200)) || (productName && !nonempty(productName, 350)) ||
      (productSource && !['range', 'corporate'].includes(productSource))) return null
  return {
    recipients, reviewDate, topicLabel: data.topicLabel.trim(), master: data.master, imageUrls,
    links: links.map(({ title, url }) => ({ title, url })),
    productId, productName, productSource,
  }
}

function matchingDraft(draft, { customerId, email }) {
  const address = outreachEmail(draft.customerEmail)
  return address ? address === email : [draft.customerId, draft.personId].includes(customerId)
}

function blockReason(row, exact, customer, legacy, blocked, optOut, prior, related, time, reviewDate) {
  if (row.source === 'contact' && !exact) return 'Marketing contact changed or is no longer eligible. Check for a linked customer.'
  if (!customer) return 'Customer no longer exists.'
  if (outreachHold(customer) || outreachHold(legacy)) return outreachHold(customer) || outreachHold(legacy)
  if (!exact) return 'This email is no longer on the customer record. Search again.'
  if (exact.problem) return exact.problem
  if (blocked.has(row.email) || isSuppressed(customer) || isSuppressed(optOut)) return 'Unsubscribed or suppressed.'
  if ([customer, legacy].some(record => outreachBlocked(record?.blockOutreachUntil, time))) return 'Outreach is currently paused.'
  if (related.some(draft => ['pending_review', 'scheduled'].includes(draft.status))) return 'This recipient already has a pending or scheduled draft for this topic.'
  if (related.some(draft => ['sent','sent_whatsapp'].includes(draft.status) && outreachDaysAgo(draft.sentAt, time) < TOPIC_COOLDOWN_DAYS)) {
    return `Sent this topic within the last ${TOPIC_COOLDOWN_DAYS} days.`
  }
  if (!reviewDate && [customer, legacy].some(record => outreachDaysAgo(record?.lastOutreachAt, time) < COOLDOWN_DAYS)) {
    return `Contacted within the last ${COOLDOWN_DAYS} days.`
  }
  if (!prior.empty) return 'The customer’s interaction log already includes this topic.'
  return ''
}

import { loadCustomerActivity } from './customerWorkbench.js'

async function createExactDrafts(db, data, time) {
  const pathFor = row => (row.source === 'contact' ? 'marketing_contacts/' : 'customers/') + row.customerId
  const paths = [...new Set(data.recipients.map(pathFor))]
  const emails = [...new Set(data.recipients.map(row => row.email))]
  const drafts = db.collection('outreach_drafts')
  return db.runTransaction(async tx => {
    const [customers, signups, history, { legacy, blocked }, interactions] = await Promise.all([
      tx.getAll(...paths.map(path => db.doc(path))),
      tx.getAll(...emails.map(email => db.doc('website_newsletter/' + email))),
      tx.get(drafts.where('topicLabel', '==', data.topicLabel)),
      newsletterSuppression(db, tx, emails),
      Promise.all(paths.map(path => tx.get(db.collection(path + '/enquiries')
        .where('product_interest', 'array-contains', data.topicLabel).limit(1)))),
    ])
    const records = new Map(customers.filter(snapshot => snapshot.exists)
      .map(snapshot => [snapshot.ref.path, { ...snapshot.data(), id: snapshot.id }]))
    const signupByEmail = new Map(signups.map(snapshot => [snapshot.id, snapshot.data()]))
    const priorByCustomer = new Map(paths.map((path, index) => [path, interactions[index]]))
    const past = history.docs.map(snapshot => ({ ...snapshot.data(), id: snapshot.id }))
    const gates=await loadCustomerActivity(db,null,{tx,now:time,requireStandaloneContact:true,recipients:data.recipients.map(row=>({
      id:row.customerId,email:row.email,source:row.source,
    }))})
    const createdEmails = new Set()

    return data.recipients.map((row,index) => {
      const customer = records.get(pathFor(row))
      const exact = customer && (row.source === 'contact'
        ? exactTradeRecipient(customer)
        : exactOutreachRecipients(customer).find(contact => contact.email === row.email))
      const related = past.filter(draft => matchingDraft(draft, row))
      const reason = blockReason(row, exact, customer, legacy.get(row.email), blocked,
        signupByEmail.get(row.email), priorByCustomer.get(pathFor(row)), related, time, data.reviewDate)
      if (reason) return { ...row, status: 'skipped', reason }
      const { gate, gateReasons, historyState } = gates[index]
      const waiting = data.reviewDate && historyState === 'known' && gateReasons.length &&
        gateReasons.every(reason => reviewHolds.has(reason))
      if (gate !== 'green' && !waiting) return { ...row, status: 'skipped', reason: gateReasons.join(' · ') }
      if (createdEmails.has(row.email)) return { ...row, status: 'skipped', reason: 'This address was already selected.' }

      createdEmails.add(row.email)
      // Use the same document for concurrent attempts, while allowing a later draft after the cooldown.
      const id = createHash('sha256').update(JSON.stringify([
        data.topicLabel, row.email, related.map(draft => draft.id).sort(),
      ])).digest('hex')
      tx.create(drafts.doc(id), {
        ...outreachDraftFields(data, {
          ...exact,
          ...gates[index].whatsappNumbers,
          recommendedChannel:gates[index].recommendedChannel,
          whatsappLatest:gates[index].whatsappLatest,
          customerEmail: row.email,
          contactName: exact.name,
          customerName: exact.name || exact.company || row.email,
          customerContext: [exact.name, exact.company].filter(Boolean).join(' · '),
          draftSubject: data.master.subject,
          draftBody: data.master.body,
        }, data),
        ...(data.reviewDate ? { reviewDate: data.reviewDate } : {}),
        createdAt: FieldValue.serverTimestamp(),
      })
      return { ...row, status: 'created', draftId: id }
    })
  })
}

export function exactDailyDraftsHandler({ db, verify, now = Date.now }) {
  return async request => {
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)
    const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
    const identity = token && await verify(token).catch(() => null)
    if (!identity) return json({ error: 'Please sign in.' }, 401)
    if (identity.uid === 'mcp-range-upload-service' ||
        (await db.doc('users/' + identity.uid).get()).get('role') !== 'admin') {
      return json({ error: 'Only administrators can create drafts from exact recipients.' }, 403)
    }
    const time = now()
    const data = draftInput(await request.json().catch(() => null), time)
    if (!data) return json({ error: `Include a message and up to ${EXACT_DRAFT_RECIPIENT_LIMIT} saved customer or trade contact addresses.` }, 400)
    return json({ results: await createExactDrafts(db, data, time) })
  }
}
