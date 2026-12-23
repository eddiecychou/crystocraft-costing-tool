import test from 'node:test'
import assert from 'node:assert/strict'
import { customerTaskGroups, cleanPlan, dayGroups, offsetDay, recordPath } from '../src/myDay.js'

test('each task has one group, waiting returns on the chase date even with later delivery', () => {
  const today = '2026-12-31'
  const tasks = [-1, 0, 1, 7, 8, 9, 10, 11].map((n, id) => ({
    kind: 'task',
    id,
    state: [0, 1, 2].includes(id) ? 'waiting' : 'todo',
    due_on: id > 4 ? '' : offsetDay(today, n),
    expected_on: '2027-02-01',
  }))
  tasks[6].state = 'done'
  tasks[7].kind = 'note'
  const groups = dayGroups(tasks, today)
  assert.deepEqual(
    Object.values(groups).map((g) => g.map((t) => t.id)),
    [[0], [1], [3], [2], [4], [5]],
  )
  assert.equal(offsetDay(today, 1), '2027-01-01')
})
test('links must be internal OC records and project stage remains independent of the CRM', () => {
  assert.throws(() => recordPath('https://example.org/products/1'))
  assert.throws(() => recordPath('/products/new'))
  const p = cleanPlan({
    kind: 'project',
    text: 'Box',
    project_key: 'x',
    stage: 'Completed',
    links: '/quotes/test\nhttps://portal.crystocraft.com/quotes/test',
  })
  assert.equal(p.links, '/quotes/test')
  assert.equal(p.state, 'done')
  assert.throws(() => cleanPlan({ kind: 'task', text: 'Sample', state: 'waiting', waiting_on: 'supplier' }))
})

import { calendarDays, nextMonth, workCalendar } from '../src/workCalendar.js'

test('Monday calendar includes full weeks and clamps end-of-month navigation', () => {
  assert.equal(calendarDays('2024-02-15')[0], '2024-01-29')
  assert.equal(calendarDays('2024-02-15').at(-1), '2024-03-03')
  assert.equal(calendarDays('2026-03-01').length, 42)
  assert.equal(nextMonth('2024-01-31', 1), '2024-02-29')
  assert.equal(nextMonth('2026-01-01', -1), '2025-12-01')
  assert.equal(nextMonth('2026-12-31', 1), '2027-01-31')
})

test('reminders include waiting, legacy and expected dates, collapse duplicates and drop closed work', () => {
  const today = '2026-12-31'
  const task = {
    kind: 'task',
    state: 'waiting',
    waiting_on: 'supplier',
    id: '1',
    customerId: 'a',
    due_on: today,
    expected_on: '2027-01-01',
  }
  const tasks = [
    task,
    { ...task, source: 'interaction', expected_on: today },
    { ...task, state: 'done' },
    { ...task, id: '2', due_on: '', expected_on: '' },
  ]
  const p = { kind: 'project', customerId: 'a', id: '3', state: 'todo', expected_on: '2027-01-01' }
  const { dates, reminders } = workCalendar(tasks, [p, { ...p, state: 'done' }], today)
  assert.equal(dates.get(today).length, 2)
  assert.equal(dates.get('2027-01-01').length, 2)
  assert.equal(new Set(reminders.map((r) => r.id)).size, 3)
  assert.equal(reminders.length, 3)
  assert.equal(workCalendar(tasks, [p], '2026-12-29').reminders.length, 0)
  assert.equal(
    workCalendar([{ ...task, due_on: '2027-01-12', expected_on: '' }], [], today).reminders.length,
    0,
  )
})

test('tasks group by customer ID, retaining the order of first due dates and separate identical names', () => {
  const rows = ['a', 'b', 'a', 'c', 'b'].map((customerId, id) => ({
    customerId,
    id,
    customer: { company_name: 'Demo' },
  }))
  assert.deepEqual(
    customerTaskGroups(rows).map((group) => group.map((task) => task.id)),
    [[0, 2], [1, 4], [3]],
  )
})
