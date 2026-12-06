import test from 'node:test'
import assert from 'node:assert/strict'
import { ownerInbox, hash } from './run.mjs'
import { prepare, recipient, sender, stage, subject, body } from './message.mjs'

const token = 'a'.repeat(64)
const id = 'b'.repeat(24)
const origin = 'https://' + id + '--ua-product-manager.netlify.app'
const unsubscribe = stage + '/api/newsletter-unsubscribe?email=qa-footer-owner-inbox-' +
  'c'.repeat(20) + '%40example.invalid&t=' + 'd'.repeat(64)
const site = { id: '4a234708-a213-477f-91a5-97cdc939c1db' }
const context = { site, deploy: { context: 'deploy-preview', id, published: false } }
const gate = { tokenHash: hash(token), linkHash: hash(unsubscribe), expires: 50000 }

function harness({ apiKey = 're_mock', now = () => 25000, reject = false } = {}) {
  const calls = []
  const contents = new Map()
  const openStore = () => ({
    get: async key => contents.get(key),
    setJSON: async (key, value, options) => {
      if (options?.onlyIfNew && contents.has(key)) return { modified: false }
      contents.set(key, value)
      return { modified: true }
    },
  })
  const run = ownerInbox({ gate, openStore, env: { RESEND_API_KEY: apiKey }, now, fetchImpl: async (url, request) => {
    calls.push([url, request])
    if (reject) throw new Error('transport broke after writing')
    return Response.json({ id: 'db4fb839-60a1-4ecf-a634-0d3da09d9595', last_event: 'delivered' })
  } })
  function request(method, { link = unsubscribe, host = origin, access = token, platform = context } = {}) {
    return run(new Request(host + '/api/owner-inbox-test', {
      method,
      headers: { Authorization: 'Bearer ' + access },
      ...(method === 'POST' ? { body: JSON.stringify({ unsubscribe: link, to: ['unauthorized@example.invalid'] }) } : {}),
    }), platform)
  }
  return { request, calls }
}

test('shared OC email shell, single signed footer, exact text and owner headers', () => {
  const packet = prepare(unsubscribe)
  assert.deepEqual(packet.to, [recipient])
  assert.equal(packet.from, sender)
  assert.equal(packet.reply_to, recipient)
  assert.equal(packet.subject, subject)
  assert(packet.text.includes(body))
  assert(packet.text.includes('11A Seabright Plaza, 9–23 Shell Road, Causeway Bay, Hong Kong'))
  assert.match(packet.html, /crystocraft-logo-h-600x97\.png" alt="Crystocraft"/)
  assert.equal((packet.html.match(/href=/g) || []).length, 1)
  assert.match(packet.html, /Best regards,<br>Eddie<br>Crystocraft/)
  assert(packet.html.includes('I’d be happy to point you to the right range.'))
  assert(!packet.html.includes('Confirm my subscription'))
  assert.equal(packet.headers['List-Unsubscribe'], '<' + unsubscribe + '>')
  assert.equal(packet.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
  assert.deepEqual(packet.tags, [{ name: 'stream', value: 'owner_inbox_test' }])
  assert(!Object.keys(packet).some(key => ['cc', 'bcc', 'scheduled_at'].includes(key)))
})

test('refuses wrong context, live domain, wrong capability, malformed link, and expired grant', async () => {
  const { request, calls } = harness()
  assert.equal((await request('POST', { access: 'c'.repeat(64) })).status, 404)
  assert.equal((await request('POST', { host: 'https://portal.crystocraft.com' })).status, 404)
  assert.equal((await request('POST', { platform: { site, deploy: { ...context.deploy, context: 'production' } } })).status, 404)
  assert.equal((await request('POST', { platform: { site, deploy: { ...context.deploy, published: true } } })).status, 404)
  assert.equal((await request('POST', { link: unsubscribe.replace(stage, 'https://portal.crystocraft.com') })).status, 400)
  assert.equal((await request('POST', { link: unsubscribe + 'a' })).status, 400)
  assert.equal((await harness({ now: () => 50000 }).request('POST')).status, 404)
  assert.equal((await harness({ apiKey: '' }).request('POST')).status, 503)
  assert.equal(calls.length, 0)
})

test('concurrent sends use exactly one provider POST and a stable provider idempotency key', async () => {
  const { request, calls } = harness()
  assert.deepEqual(await (await request('GET')).json(), { status: 'ready' })
  const responses = await Promise.all([request('POST'), request('POST'), request('POST')])
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409, 409])
  assert.equal(calls.length, 1)
  assert.equal(calls[0][0], 'https://api.resend.com/emails')
  assert.equal(calls[0][1].method, 'POST')
  assert.equal(calls[0][1].headers['Idempotency-Key'], 'owner-inbox-test/' + gate.tokenHash)
  assert.deepEqual(JSON.parse(calls[0][1].body), prepare(unsubscribe))
  assert.equal((await (await request('GET')).json()).event, 'delivered')
  assert.equal(calls.filter(([, req]) => req.method === 'POST').length, 1)
})

test('uncertain provider response leaves the lock and prevents any retry', async () => {
  const { request, calls } = harness({ reject: true })
  assert.equal((await (await request('POST')).json()).status, 'unknown')
  assert.equal((await request('POST')).status, 409)
  assert.equal((await (await request('GET')).json()).status, 'unknown')
  assert.equal(calls.length, 1)
})
