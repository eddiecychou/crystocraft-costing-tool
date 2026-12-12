import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { greetingWarning, engagementWindow, recentVisitor } from '../src/dailyDraftReview.js'
import { personalMessage, personalSender } from '../netlify/edge-functions/lib/personalMessage.js'

const now = Date.parse('2026-12-12T06:00:00Z')
const ago = days => new Date(now - days * 86400000)

test('shared mailboxes and mismatched personal names prompt review without guessing single names', () => {
  for (const local of ['sales','info','Purchasing','orders.hk']) assert.match(greetingWarning(local+'@example.test'), /Shared/)
  assert.match(greetingWarning('kaiser.imtiaz@example.test', 'Shahaban Ali'), /differ/)
  assert.equal(greetingWarning('j.garcia@example.test', 'José García'), '')
  assert.equal(greetingWarning('tom@example.test', 'Thomas'), '')
})

test('approved visitors require a recent login and verified quiet contact history', () => {
  const active = { portalStatus:'active', lastLoginAt:ago(60) }
  const quiet = { historyState:'known', lastContactAt:ago(14) }
  assert.ok(recentVisitor(active, quiet, now))
  for (const lastLoginAt of [null, 'broken', ago(61), ago(-1)]) assert.ok(!recentVisitor({ ...active,lastLoginAt }, quiet, now))
  for (const portalStatus of ['none','invited']) assert.ok(!recentVisitor({ ...active,portalStatus }, quiet, now))
  for (const historyState of ['unknown','partial']) assert.ok(!recentVisitor(active, { ...quiet,historyState }, now))
  assert.ok(!recentVisitor(active, { ...quiet,lastContactAt:ago(13) }, now))
})

test('engagement uses the latest saved message and event, and enforces the outreach cooldown independently', () => {
  const row = { status:'sent', sentAt:ago(25), customerEmail:'test@example.invalid', engagement:{ openedAt:ago(21) } }
  const size = (...rows) => engagementWindow(rows, now).size
  assert.equal(size(row), 1)
  assert.equal(size({ ...row, engagement:{ clickedAt:ago(7) } }), 1)
  for (const patch of [{ engagement:{ openedAt:ago(22) } }, { engagement:{ openedAt:ago(10),clickedAt:ago(6) } },
    { status:'scheduled' }, { repliedAt:ago(1) }, { sentAt:ago(13),engagement:{ openedAt:ago(9) } }]) {
    assert.equal(size({ ...row,...patch }), 0)
  }
  assert.equal(size(row, { ...row, sentAt:ago(15), repliedAt:ago(8) }), 0)
})

test('active portal instructions override the master, and contradictory output is dropped', async () => {
  const bundle = await build({ entryPoints:['netlify/edge-functions/generate-outreach-drafts.js'], platform:'node',
    bundle:true, write:false, format:'esm', plugins:[{ name:'offline-jose', setup(b) {
      b.onResolve({ filter:/^https:/ }, () => ({ path:'jose',namespace:'offline' }))
      b.onLoad({ filter:/.*/, namespace:'offline' }, () => ({ contents:'export const createRemoteJWKSet=()=>null,jwtVerify=()=>{throw Error()}' }))
    } }] })
  const edge = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
  const candidate = { name:'Example', portalStatus:'active', lastLoginAt:ago(3).toISOString() }
  const context = edge.buildCustomerContext(candidate, [])
  assert.ok(context.includes(candidate.lastLoginAt))
  const master = { subject:'Hello', body:'Please create an account.' }
  assert.match(edge.personalizePrompt(master, candidate, context, '').system, /Never ask them to register/)
  assert.ok(edge.contradictsPortalAccess(candidate, master))
  assert.ok(edge.contradictsPortalAccess(candidate, { subject:'Sign up now', body:'Hello' }))
  assert.ok(!edge.contradictsPortalAccess(candidate, { subject:'New ideas', body:'Please sign in.' }))
  assert.match(edge.buildCustomerContext({portalStatus:'invited'}, []), /invitation already issued/)
})

test('sender fallback, tracking tags, HTML escaping and plain text links match both delivery paths', () => {
  const sender = personalSender(key => ({ MAIL_PERSONAL_FROM:'me@example.invalid', MAIL_ADMIN:'reply@example.invalid' })[key])
  const message = personalMessage(sender, { customerEmail:'buyer@example.invalid', subject:'Review', text:'A & B',
    draftId:'draft', recipientId:'buyer@example.invalid', recipientKind:'contact', links:[{ url:'https://example.invalid/a' }] })
  assert.equal(message.reply_to,'reply@example.invalid')
  assert.match(message.html, /A &amp; B/)
  assert.match(message.text, /https:\/\/example.invalid\/a/)
  assert.deepEqual(message.tags.map(tag => tag.name), ['draft_id','mc_id'])
})
