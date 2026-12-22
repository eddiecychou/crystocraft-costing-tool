import { offsetDay } from './myDay.js'

export function calendarDays(day) {
  const start = day.slice(0, 7) + '-01'
  const first = offsetDay(start, -((new Date(start + 'T12:00:00Z').getUTCDay() + 6) % 7))
  const days = []
  for (let i = 0; i < 42; i++) {
    const d = offsetDay(first, i)
    if (i % 7 === 0 && d.slice(0, 7) > start.slice(0, 7)) break
    days.push(d)
  }
  return days
}

export function nextMonth(day, step) {
  const start = day.slice(0, 7) + '-01'
  const month = offsetDay(start, step < 0 ? -1 : 31).slice(0, 7)
  const end = offsetDay(offsetDay(month + '-01', 31).slice(0, 7) + '-01', -1)
  const desired = month + day.slice(7)
  return desired > end ? end : desired
}

// A chase date and an expected milestone can be different. Never double-count
// the same record in a reminder, even if both dates need attention.
export function workCalendar(tasks, projects, today) {
  const dates = new Map(),
    reminders = []
  const tomorrow = offsetDay(today, 1)
  for (const item of [...tasks, ...projects]) {
    if (item.state === 'done' || !['task', 'project'].includes(item.kind)) continue
    const events = []
    const due = item.kind === 'task' && item.due_on
    const expected = item.expected_on
    if (due) events.push({ date: due, type: due === expected ? 'Follow up & expected' : 'Follow up' })
    if (expected && expected !== due) events.push({ date: expected, type: 'Expected' })
    let reminder
    for (const e of events) {
      const event = { ...e, item, id: [item.customerId, item.source || 'work_item', item.id].join('/') }
      if (!dates.has(e.date)) dates.set(e.date, [])
      dates.get(e.date).push(event)
      if (e.date <= tomorrow && (!reminder || e.date < reminder.date)) reminder = event
    }
    if (reminder) reminders.push(reminder)
  }
  reminders.sort((a, b) => a.date.localeCompare(b.date))
  return { dates, reminders }
}
