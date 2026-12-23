import { isDashboardB2B } from '../../../src/dashboardWorkbench.js'
import { legacyWorkItems } from '../../../src/customerWorkItems.js'
import { workCalendar } from '../../../src/workCalendar.js'
import { ocDateOnly } from '../../../src/ocTime.js'
import { sendPortalMail } from './portalMail.js'

const OWNER = 'eddie@uart.com.hk'
const line = (value) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)

function customerRows(snapshot) {
  return snapshot.docs.flatMap((doc) => {
    const customer = doc.ref.parent.parent
    if (customer?.parent.path !== 'customers') return []
    return [{ ...doc.data(), id: doc.id, customerId: customer.id }]
  })
}

export async function loadDigest(db, day) {
  // Same sources as My Day. Only fetch customer headers for records in the reminder window.
  const [work, history] = await Promise.all([
    db
      .collectionGroup('work_items')
      .select('kind', 'text', 'state', 'due_on', 'expected_on', 'waiting_on', 'stage', 'project_key')
      .get(),
    db
      .collectionGroup('enquiries')
      .select(
        'follow_up_date',
        'todo_status',
        'todo_due_on',
        'todo_text',
        'todo_expected_on',
        'todo_project_key',
        'todo_waiting_on',
      )
      .get(),
  ])
  const rows = customerRows(work)
  const tasks = [...legacyWorkItems(customerRows(history)), ...rows.filter((r) => r.kind === 'task')]
  const projects = rows.filter((r) => r.kind === 'project')
  const { reminders } = workCalendar(tasks, projects, day)
  const ids = [...new Set(reminders.map((r) => r.item.customerId))]
  const names = new Map()
  for (let i = 0; i < ids.length; i += 200) {
    const customers = await db.getAll(
      ...ids.slice(i, i + 200).map((id) => db.collection('customers').doc(id)),
      { fieldMask: ['company_name', 'name', 'customer_type', 'tags'] },
    )
    for (const doc of customers) {
      if (!doc.exists) continue
      const c = { ...doc.data(), id: doc.id }
      if (isDashboardB2B(c)) names.set(c.id, line(c.company_name || c.name) || 'Customer')
    }
  }
  const key = (r) => r.customerId + '/' + r.project_key
  const titles = new Map(projects.map((p) => [key(p), line(p.text)]))
  const sections = { Overdue: [], Today: [], Tomorrow: [] }
  for (const { item, type, date } of reminders) {
    if (!names.has(item.customerId)) continue
    const section = date < day ? 'Overdue' : date === day ? 'Today' : 'Tomorrow'
    const status = item.state === 'waiting' ? 'Waiting for ' + (item.waiting_on || 'reply') : item.stage
    const title = [names.get(item.customerId), item.kind === 'task' && titles.get(key(item))]
      .filter(Boolean)
      .join(' / ')
    sections[section].push(
      [date, title, type, line(item.text) || 'Follow up', status].filter(Boolean).join(' · '),
    )
  }
  const summary = Object.entries(sections)
    .map(([label, items]) => label + ' ' + items.length)
    .join(' | ')
  const body = [
    'My Day · ' + day + ' (Hong Kong)',
    summary,
    '',
    'Open OC Dashboard',
    'https://portal.crystocraft.com/dashboard',
  ]
  if (!reminders.some((r) => names.has(r.item.customerId)))
    body.push('', 'No open reminders through tomorrow.')
  for (const [label, items] of Object.entries(sections)) {
    if (!items.length) continue
    body.push('', label + ' (' + items.length + ')', ...items.slice(0, 20))
    if (items.length > 20) body.push('See ' + (items.length - 20) + ' more in OC.')
  }
  return { subject: 'OC My Day · ' + day + ' · ' + summary, text: body.join('\n') }
}

export async function runDigest(
  db,
  { now = new Date(), mail = process.env, send = sendPortalMail, load = loadDigest } = {},
) {
  if (now.getUTCHours() !== 0) return 'outside window'
  const day = ocDateOnly(now)
  const ref = db.collection('oc_dashboard_digests').doc(day)
  const previous = (await ref.get()).data()
  if (previous?.status === 'sent') return 'already sent'
  if (!mail.RESEND_API_KEY || !mail.MAIL_FROM) throw Error('Dashboard email configuration missing')
  // Freeze the exact body before sending, including across an uncertain response.
  const draft =
    previous?.payload || JSON.stringify({ ...(await load(db, day)), from: mail.MAIL_FROM, to: [OWNER] })
  const payload = await db.runTransaction(async (tx) => {
    const prior = (await tx.get(ref)).data()
    if (prior?.status === 'sent' || prior?.leaseUntil > now.getTime()) return null
    const payload = prior?.payload || draft
    // Recovery must respect the same owner-only boundary as a fresh digest.
    // Reject unexpected routing fields without rewriting the idempotent payload.
    const message = JSON.parse(payload)
    if (!Array.isArray(message.to) || message.to.length !== 1 || message.to[0] !== OWNER ||
        Object.keys(message).some(key => !['from', 'to', 'subject', 'text'].includes(key)))
      throw Error('Invalid dashboard digest envelope')
    tx.set(ref, { payload, status: 'pending', leaseUntil: now.getTime() + 120000 })
    return payload
  })
  if (!payload) return 'claimed'
  const result = await send(payload, 'oc-dashboard-' + day, { apiKey: mail.RESEND_API_KEY, timeoutMs: 6500 })
  if (result.status !== 'sent') throw Error('Dashboard digest delivery unconfirmed')
  await ref.set({ status: 'sent', provider_id: result.provider_id, sentAt: new Date() })
  return 'sent'
}
