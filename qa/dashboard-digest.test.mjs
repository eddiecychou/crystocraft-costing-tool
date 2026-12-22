import test from 'node:test'
import assert from 'node:assert/strict'
import handler, { config } from '../netlify/functions/dashboard-digest.js'
import { loadDigest, runDigest } from '../netlify/functions/lib/dashboardDigest.js'

function fixture() {
  const data = new Map()
  const doc = (id) => ({
    id,
    get: async () => ({ data: () => data.get(id) }),
    set: async (v) => data.set(id, v),
  })
  const rows = {
    work_items: [
      [
        'a',
        {
          kind: 'task',
          text: 'Sample check',
          state: 'waiting',
          waiting_on: 'supplier',
          due_on: '2026-12-21',
          expected_on: '2026-12-22',
        },
      ],
      ['a', { kind: 'project', text: 'Keyrings', expected_on: '2026-12-23' }],
      ['a', { kind: 'task', text: 'Done', state: 'done', due_on: '2026-12-22' }],
      ['b', { kind: 'task', text: 'Retail secret', due_on: '2026-12-22' }],
    ],
    enquiries: [['a', { follow_up_date: '2026-12-22', todo_text: 'Call buyer' }]],
  }
  return {
    data,
    collection: () => ({ doc }),
    runTransaction: (fn) => fn({ get: (r) => r.get(), set: (r, v) => r.set(v) }),
    collectionGroup: (k) => ({
      select: () => ({
        get: async () => ({
          docs: rows[k].map(([id, v], i) => ({
            id: String(i),
            ref: { parent: { parent: { id, parent: { path: 'customers' } } } },
            data: () => v,
          })),
        }),
      }),
    }),
    getAll: async (...refs) =>
      refs
        .slice(0, -1)
        .map(({ id }) => ({
          exists: true,
          id,
          data: () => ({ company_name: 'Demo', customer_type: id === 'b' ? 'retail' : 'b2b' }),
        })),
  }
}
const now = new Date('2026-12-22T00:00:00Z')
const mail = { RESEND_API_KEY: 'fictional', MAIL_FROM: 'qa@example.invalid' }
test('production schedule, preview disabled, no sends before HK 8am', async () => {
  assert.equal(config.schedule, '0,10,20 0 * * *')
  assert.equal((await handler(null, { deploy: { context: 'deploy-preview', published: true } })).status, 204)
  assert.equal(await runDigest(null, { now: new Date(+now - 1) }), 'outside window')
})
test('matches Dashboard, retries frozen content, one owner, no retail or completed items', async () => {
  const db = fixture(),
    calls = []
  const send = async (p, k) => {
    calls.push([p, k])
    return calls.length === 1 ? { status: 'unknown' } : { status: 'sent', provider_id: 'test' }
  }
  await assert.rejects(runDigest(db, { now, mail, send }), /unconfirmed/)
  assert.equal(await runDigest(db, { now, mail, send }), 'claimed')
  const retry = { now: new Date(+now + 600000), mail, send, load: () => assert.fail('reloaded') }
  assert.equal(await runDigest(db, retry), 'sent')
  assert.equal(await runDigest(db, retry), 'already sent')
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0], calls[1])
  const p = JSON.parse(calls[0][0])
  assert.deepEqual(p.to, ['eddie@uart.com.hk'])
  assert.match(p.text, /Overdue 1 \| Today 1 \| Tomorrow 1/)
  assert.match(p.text, /Waiting for supplier/)
  assert.match(p.text, /Call buyer/)
  assert.doesNotMatch(p.text, /Retail secret|Done/)
  assert.equal(db.data.get('2026-12-22').payload, undefined)
})
test('quiet days and failed lookups are distinct', async () => {
  const db = fixture()
  db.getAll = async () => []
  assert.match((await loadDigest(db, '2026-12-22')).text, /No open reminders/)
  db.getAll = async () => {
    throw Error('offline')
  }
  await assert.rejects(runDigest(db, { now, mail, send: () => assert.fail() }), /offline/)
  assert.equal(db.data.size, 0)
})
