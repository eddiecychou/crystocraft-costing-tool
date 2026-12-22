import { cleanWorkItem } from './customerWorkItems.js'

export const stages = [
  'Exploration',
  'Quotation',
  'Sampling',
  'Approval',
  'Production',
  'Delivery',
  'Completed',
]
export const company = (c) => c?.company_name || c?.contact_name || c?.id
export function offsetDay(day, n) {
  const date = new Date(day + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + n)
  return date.toISOString().slice(0, 10)
}
export function dayGroups(tasks, today) {
  const groups = {
    Overdue: [],
    Today: [],
    'Next 7 days': [],
    'Waiting for reply': [],
    Later: [],
    'No date': [],
  }
  const week = offsetDay(today, 7)
  for (const t of tasks) {
    if (t.state === 'done' || t.kind !== 'task') continue
    const d = t.due_on
    const label =
      d && d < today
        ? 'Overdue'
        : d === today
          ? 'Today'
          : t.state === 'waiting'
            ? 'Waiting for reply'
            : !d
              ? 'No date'
              : d <= week
                ? 'Next 7 days'
                : 'Later'
    groups[label].push(t)
  }
  return groups
}
export function recordPath(value) {
  const url = new URL(value, 'https://portal.crystocraft.com')
  if (
    url.origin !== 'https://portal.crystocraft.com' ||
    !/^\/(?:design\/projects|products|range|suppliers|purchase-orders|quotes|shipments|customers)\/[\w-]+(?:\/components\/[\w-]+(?:\/quotes\/[\w-]+)?|\/pi)?$/.test(
      url.pathname,
    ) ||
    url.pathname.endsWith('/new')
  )
    throw Error('Use a saved OC record link.')
  return url.pathname
}
export function cleanPlan(input) {
  const links = [
    ...new Set(
      (input.links || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .map(recordPath),
    ),
  ].join('\n')
  if (links.length > 3000) throw Error('Too many record links.')
  const expected_on = cleanWorkItem({ kind: 'task', text: 'date', due_on: input.expected_on }).due_on
  const fields = { links, expected_on, project_key: input.project_key || '' }
  if (input.kind === 'project') {
    const text = input.text.trim()
    if (!text || text.length > 160 || !stages.includes(input.stage) || !fields.project_key)
      throw Error('Enter a project name and select its stage.')
    return {
      ...fields,
      kind: 'project',
      text,
      stage: input.stage,
      state: input.stage === 'Completed' ? 'done' : 'todo',
      due_on: '',
      contact: input.contact || '',
      details: input.details?.trim() || '',
    }
  }
  const clean = cleanWorkItem(input)
  const waiting_on = clean.state === 'waiting' ? input.waiting_on || '' : ''
  if (waiting_on && !clean.due_on) throw Error('Choose when to follow up.')
  return { ...clean, ...fields, waiting_on }
}

// dashboardTasks is already ordered by due date with undated items last.
// Map insertion order keeps the most urgent company and its earliest task first.
export function customerTaskGroups(tasks) {
  const groups = new Map()
  for (const task of tasks) {
    if (!groups.has(task.customerId)) groups.set(task.customerId, [])
    groups.get(task.customerId).push(task)
  }
  return [...groups.values()]
}
