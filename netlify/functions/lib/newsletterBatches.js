import { FieldValue } from 'firebase-admin/firestore'
import { newsletterBatchRecipientLimit, newsletterContactCollections, newsletterDraftVersion } from '../../../newsletter/batch.js'
import { hasNewsletterSalutation, isGenericNewsletterAddress, newsletterAssignedName, newsletterFirstName, sameNewsletterAssignedName } from '../../../newsletter/greeting.js'
import { runNewsletterSchedule } from './newsletterSchedule.js'
import { acceptsSubscriberEmail, fail, hash, subscriberMessage } from './subscriberCampaign.js'

const stamp = () => FieldValue.serverTimestamp()
const validBatchId = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
const validDocId = value => typeof value === 'string' && value.length <= 254 && /^[^/\x00-\x1f]+$/.test(value) &&
  value !== '.' && value !== '..' && !/^__.*__$/.test(value)
const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const contactName = (row, email) => clean(row?.display_name || row?.name ||
  [row?.first_name, row?.last_name].filter(Boolean).join(' ') || row?.company, 200) || email

function batchFields(data, config) {
  const name = clean(data.name, 160)
  if (!name || !Array.isArray(data.recipients) || !data.recipients.length ||
      data.recipients.length > newsletterBatchRecipientLimit) {
    throw fail(400, `Enter a batch name and choose 1–${newsletterBatchRecipientLimit} saved contacts.`)
  }
  const emails = new Set()
  const recipients = data.recipients.map(row => {
    const source = row?.source
    const id = row?.id
    const email = typeof row?.email === 'string' ? row.email.trim().toLowerCase() : ''
    if (!Object.hasOwn(newsletterContactCollections, source) || !validDocId(id) ||
        !acceptsSubscriberEmail(email, config)) throw fail(400, 'Select a valid saved contact for each recipient.')
    if (emails.has(email)) throw fail(400, 'An address appears more than once. Keep one contact for each address.')
    emails.add(email)
    let assignedName
    if (row.assignedName != null) {
      const { firstName, lastName } = row.assignedName
      if (source !== 'marketing' || ![firstName,lastName].every(value => typeof value === 'string' && value && value.length <= 60)) {
        throw fail(400, 'Review the assigned contact before using a named salutation.')
      }
      assignedName = { firstName, lastName }
    }
    return { source, id, email, ...(assignedName && { assignedName }) }
  })
  return { name, recipients }
}

function content(row) {
  return { subject: row.subject, bodyHtml: row.bodyHtml, bodyText: row.bodyText || '' }
}

function preview(row) {
  return subscriberMessage({ ...row, segment: { source: 'newsletter' } })
}

function editableContent(data) {
  if (typeof data.subject !== 'string' || data.subject.length > 500 ||
      typeof data.bodyText !== 'string' || data.bodyText.length > 10000) {
    throw fail(400, 'Enter a valid subject and message.')
  }
  const values = content({ ...data, subject: data.subject.trim() })
  preview(values)
  return values
}

const contactRef = (db, { source, id }) => db.doc(newsletterContactCollections[source] + '/' + id)
const emailMatches = (row, email) => typeof row?.email === 'string' && row.email.trim().toLowerCase() === email

async function readRecipients(db, tx, refs, previous = []) {
  const key = ({ source, id, email }) => JSON.stringify([source, id, email])
  const known = new Map(previous.map(row => [key(row), row]))
  const needed = refs.filter(row => !known.has(key(row)) || row.assignedName)
  const documents = needed.length ? await tx.getAll(...needed.map(row => contactRef(db, row))) : []
  const current = new Map(needed.map((row, index) => [key(row), documents[index].data()]))
  return refs.map(row => {
    const saved = known.get(key(row)), contact = current.get(key(row))
    if ((!saved || row.assignedName) && !emailMatches(contact, row.email)) {
      throw fail(409, 'A selected contact is missing or its address changed. Check the selection and save again.')
    }
    if (row.assignedName && !sameNewsletterAssignedName(newsletterAssignedName(contact), row.assignedName)) {
      throw fail(409, 'The named contact changed or is marked as a role address. Reopen the batch and review the salutation.')
    }
    return {...row, name:saved?.name ?? contactName(contact, row.email),
      firstName:saved?.firstName ?? newsletterFirstName(contact)}
  })
}

async function salutationOptions(db, recipients) {
  const shared = recipients.filter(row => row.source === 'marketing' && isGenericNewsletterAddress(row.email))
  if (!shared.length) return recipients
  const docs = await db.getAll(...shared.map(row => contactRef(db, row)), {
    fieldMask:['email','first_name','last_name','company','role_address'],
  })
  const options = new Map(shared.map((row, index) => {
    const contact = docs[index].data()
    return [row.email, emailMatches(contact, row.email) ? newsletterAssignedName(contact) : null]
  }))
  return recipients.map(row => options.get(row.email) ? {...row, salutationOption:options.get(row.email)} : row)
}

const summary = (id, row) => ({ id, name: row.name, recipientCount: row.recipients.length, status: row.status })

async function detail(db, ref) {
  const row = (await ref.get()).data()
  if (!row) throw fail(404, 'Saved batch not found.')
  const schedule = row.status === 'launched' ? (await db.doc('newsletter_schedules/' + ref.id).get()).data() : null
  return { ...summary(ref.id, row), ...content(row), revision: row.revision,
    recipients: row.status === 'draft' ? await salutationOptions(db, row.recipients) : row.recipients, ...(schedule && { delivery: {
      state: schedule.state, nextAt: schedule.nextAt, remaining: schedule.pending.length, note: schedule.note || '',
      salutations: schedule.salutations === true, sentSalutations: schedule.sentSalutations || {},
      sent: Object.keys(schedule.accepted), skipped: schedule.skippedEmails || [],
    } }) }
}

async function save(db, ref, data, actor, config) {
  const { name, recipients } = batchFields(data, config)
  const fromDraft = data.draftId !== undefined
  if (fromDraft && !validDocId(data.draftId)) throw fail(400, 'Choose a saved newsletter draft.')
  const requestHash = fromDraft ? hash(JSON.stringify([data.draftId, data.draftVersion, name, recipients])) : null
  await db.runTransaction(async tx => {
    const existing = (await tx.get(ref)).data()
    if (fromDraft && existing?.createRequest === requestHash && existing.createdBy === actor) return
    if (fromDraft && existing) throw fail(409, 'This batch was already saved. Reopen it before changing its selection.')
    if (!fromDraft && (!existing || existing.status !== 'draft' || existing.revision !== data.revision)) {
      throw fail(409, 'This batch changed since you opened it. Reopen the saved batch and try again.')
    }

    let message
    if (fromDraft) {
      const draft = (await tx.get(db.doc('marketing_campaigns/' + data.draftId))).data()
      if (!draft || draft.status !== 'draft' || newsletterDraftVersion(draft) !== data.draftVersion) {
        throw fail(409, 'The newsletter draft changed. Reopen it before saving the batch.')
      }
      subscriberMessage(draft)
      message = content(draft)
    } else message = editableContent(data)

    const selected = await readRecipients(db, tx, recipients, existing?.recipients)
    const patch = { name, ...message, recipients: selected, updatedAt: stamp(), revision: (existing?.revision || 0) + 1 }
    if (fromDraft) tx.create(ref, { ...patch, status: 'draft', draftId: data.draftId, createRequest: requestHash, createdBy: actor, createdAt: stamp() })
    else tx.update(ref, patch)
  })
  return detail(db, ref)
}

async function launch({db, ref, data, actor, config, now, apiFetch}) {
  if (!config.schedulingEnabled || config.base !== 'https://portal.crystocraft.com' || !config.secret || !config.apiKey) {
    throw fail(503, 'Newsletter scheduling is unavailable here.')
  }
  const instant = now()
  const nextAt = data.action === 'schedule' ? data.sendAt : instant
  const started = await db.runTransaction(async tx => {
    const row = (await tx.get(ref)).data()
    if (!row) throw fail(404, 'Saved batch not found.')
    if (row.status === 'launched') return false
    if (row.status !== 'draft' || row.revision !== data.revision) throw fail(409, 'Reopen the latest batch and review it before sending.')
    if (!Number.isSafeInteger(nextAt) || (data.action === 'schedule' && nextAt <= now())) {
      throw fail(400, 'Choose a future date and time.')
    }
    const message = preview(row)
    const messageHash = hash(JSON.stringify(message))
    const campaign = db.doc('marketing_campaigns/' + ref.id), schedule = db.doc('newsletter_schedules/' + ref.id)
    tx.create(campaign, { ...content(row), name: row.name, status: 'scheduled', segment: { source: 'newsletter' },
      sent: {}, failed: {}, created_at: stamp(), updated_at: stamp() })
    tx.create(schedule, { state: 'scheduled', source: 'all', pending: row.recipients.map(person => person.email),
      recipientRefs: Object.fromEntries(row.recipients.map(({ email, id, source, firstName, assignedName }) => [email, { id, source, firstName, ...(assignedName && {assignedName}) }])),
      personalize: true, ...(hasNewsletterSalutation(message) && {salutations:true}), initialSent: 0, accepted: {}, skipped: 0, skippedEmails: [], messageHash,
      authorizedBy: actor, authorizedAt: stamp(), updatedAt: stamp(), nextAt })
    tx.update(ref, { status: 'launched', updatedAt: stamp() })
    return true
  })
  if (started && data.action === 'send') await runNewsletterSchedule({db, config, now, apiFetch, id: ref.id})
  return detail(db, ref)
}

export function newsletterBatches({db, config, reviewerFor, now, apiFetch}) {
  return async (req, url) => {
    const actor = await reviewerFor(req)
    if (!actor) throw fail(403, 'Administrator access required.')
    const batches = db.collection('newsletter_batches')
    const id = url.searchParams.get('id')
    if (req.method === 'GET' && !id) {
      let page = batches.orderBy('createdAt', 'desc').limit(51)
      const after = url.searchParams.get('after')
      if (after) {
        if (!validBatchId(after)) throw fail(400, 'Invalid saved batch cursor.')
        const cursor = await batches.doc(after).get()
        if (!cursor.exists) throw fail(404, 'Saved batch not found.')
        page = page.startAfter(cursor)
      }
      const { docs } = await page.get()
      return { rows: docs.slice(0, 50).map(snapshot => summary(snapshot.id, snapshot.data())),
        next: docs.length === 51 ? docs[49].id : null }
    }
    if (!validBatchId(id)) throw fail(400, 'Invalid saved batch ID.')
    const ref = batches.doc(id)
    if (req.method === 'GET') return detail(db, ref)
    const data = await req.json().catch(() => null)
    if (data?.action === 'save') return save(db, ref, data, actor, config)
    if (['send', 'schedule'].includes(data?.action)) return launch({db, ref, data, actor, config, now, apiFetch})
    throw fail(400, 'Choose a batch action.')
  }
}
