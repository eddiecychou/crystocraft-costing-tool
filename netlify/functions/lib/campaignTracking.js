import { campaignOutcomes } from '../../../newsletter/campaignOutcomes.js'
import { asOcDate } from '../../../src/ocTime.js'
import { fail } from './subscriberCampaign.js'

const campaignFields = ['name','status','segment','created_at','sent','failed','failedAt','queued']
const scheduleFields = ['state','nextAt','pending','accepted','skipped','skippedEmails','skippedRecipients','rejectedRecipients','note']
const jobFields = ['kind','referenceId','recipientId','recipientKind','email','state','nextAt','sentAt','updatedAt','note']
const isNewsletter = campaign => campaign.segment?.source === 'newsletter'

function time(value) {
  const millis = asOcDate(value).getTime()
  return Number.isFinite(millis) ? millis : null
}

function legacySkip(reason) {
  return ['Incorrect recipient source','Missing id/email','Recipient is ineligible or requires consent review'].includes(reason)
}

function recipients(campaign, schedule, jobs, snapshot = []) {
  const rows = new Map()
  const saved = new Map(snapshot.map(person=>[person.email,person]))
  const source = isNewsletter(campaign) ? 'newsletter' : campaign.segment?.source === 'customers' ? 'customer' : 'marketing'
  function add(key, status, at, reason, job) {
    const profile = saved.get(key)
    rows.set(key, { id:profile?.id || key, source:profile?.source || source,
      email:profile?.email || job?.email || (key.includes('@') ? key : ''),
      ...(profile?.name && {name:profile.name}), ...(profile?.company && {company:profile.company}),
      status, time:time(at), ...(reason && {reason}) })
  }
  for (const email of schedule?.pending || []) {
    add(email,'scheduled',schedule.state === 'scheduled' ? schedule.nextAt : null,
      schedule.state === 'attention' ? 'This send is on hold for review.' :
        schedule.state === 'paused' ? 'This schedule is paused.' : '')
  }
  for (const [id, date] of campaignOutcomes(campaign.queued)) add(id,'scheduled',date)
  const failedAt = campaignOutcomes(campaign.failedAt)
  for (const [id, reason] of campaignOutcomes(campaign.failed)) {
    add(id,legacySkip(reason) ? 'skipped' : 'failed',failedAt.get(id),reason)
  }
  for (const job of jobs) {
    const id = job.recipientId
    if (job.state === 'skipped') add(id,'skipped',job.updatedAt,job.note || 'The approved send is no longer eligible.',job)
    else if (job.state === 'attention' && job.note === 'The mail provider rejected the queued email.') {
      add(id,'failed',job.updatedAt,job.note,job)
    } else if (!rows.has(id) || rows.get(id).status === 'scheduled') {
      add(id,'scheduled',job.state === 'queued' ? job.nextAt : null,
        job.state === 'attention' ? job.note : job.state === 'sending' ? 'Waiting for the provider response.' : '',job)
    }
  }
  for (const email of schedule?.skippedEmails || []) add(email,'skipped',null,'The subscriber was no longer eligible at send time.')
  for (const [email, outcome] of Object.entries(schedule?.skippedRecipients || {})) add(email,'skipped',outcome.at,outcome.reason)
  for (const [email, outcome] of Object.entries(schedule?.rejectedRecipients || {})) add(email,'failed',outcome.at,outcome.reason)
  for (const email of Object.keys(schedule?.accepted || {})) add(email,'sent')
  const sent = campaignOutcomes(campaign.sent)
  for (const [id, date] of sent) add(id,'sent',date)
  for (const job of jobs) if (job.state === 'sent') add(job.recipientId,'sent',job.sentAt ?? sent.get(job.recipientId),null,job)
  return [...rows.values()].sort((a,b)=>(b.time || 0)-(a.time || 0) || a.email.localeCompare(b.email))
}

function activity(id, campaign, schedule, jobs, detail) {
  const history = recipients(campaign,schedule,jobs,detail?.recipients)
  const counts = {sent:0,scheduled:0,skipped:0,failed:0}
  for (const row of history) counts[row.status]++
  const unknownSkips = Math.max(0,(schedule?.skipped || 0)-counts.skipped)
  counts.skipped += unknownSkips
  const lastSentAt = history.find(row=>row.status === 'sent' && row.time)?.time ?? null
  const nextAt = history.filter(row=>row.status === 'scheduled' && row.time).reduce((earliest,row)=>
    earliest === null ? row.time : Math.min(earliest,row.time),null)
  const state = schedule?.state || campaign.status
  const needsAttention = counts.failed > 0 || ['attention','paused'].includes(state) ||
    jobs.some(job=>job.state === 'attention')
  return {id,name:campaign.name,kind:isNewsletter(campaign) ? 'newsletter' : 'campaign',state,counts,unknownSkips,
    lastSentAt,nextAt,lastOutcomeAt:history.find(row=>row.status !== 'scheduled' && row.time)?.time ?? null,
    needsAttention,note:schedule?.note || '', ...(detail && {savedBatch:detail.exists, recipients:history})}
}

export async function campaignTracking(db, id, admin) {
  const campaigns = db.collection('marketing_campaigns')
  const schedules = db.collection('newsletter_schedules')
  const queue = db.collection('oc_mail_queue')
  if (id !== null) {
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) throw fail(400,'Invalid campaign ID.')
    const [campaign,schedule,saved,queued] = await Promise.all([
      campaigns.doc(id).get(), admin ? schedules.doc(id).get() : null,
      admin ? db.collection('newsletter_batches').doc(id).get() : null,
      queue.where('referenceId','==',id).select(...jobFields).get(),
    ])
    const row = campaign.data()
    if (!row || row.status === 'draft') throw fail(404,'Campaign send history not found.')
    return activity(id,row,schedule?.data(),queued.docs.map(doc=>doc.data()).filter(job=>job.kind === 'campaign'),
      {exists:saved?.exists === true,recipients:saved?.get('recipients')})
  }
  const [campaignRows,scheduleRows,queued] = await Promise.all([
    campaigns.orderBy('created_at','desc').select(...campaignFields).get(),
    admin ? schedules.select(...scheduleFields).get() : null,
    queue.where('kind','==','campaign').select(...jobFields).get(),
  ])
  const scheduleById = new Map(scheduleRows?.docs.map(doc=>[doc.id,doc.data()]))
  const jobsById = new Map()
  for (const doc of queued.docs) {
    const job = doc.data()
    if (!jobsById.has(job.referenceId)) jobsById.set(job.referenceId,[])
    jobsById.get(job.referenceId).push(job)
  }
  return {rows:campaignRows.docs.filter(doc=>doc.get('status') !== 'draft')
    .map(doc=>activity(doc.id,doc.data(),scheduleById.get(doc.id),jobsById.get(doc.id) || []))}
}
