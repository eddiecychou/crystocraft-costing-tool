import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act } from 'react'
import { setupDailyDraftsTests, host, f, button, click, change, remount } from './daily-drafts-test-harness.mjs'

const panel = () => [...host.querySelectorAll('h2')].find(e => e.textContent === '2. Who do you want to reach?').parentElement
const targeting = () => panel().querySelector('input:not([type])')
const includePrior = () => [...panel().querySelectorAll('label')].find(el => el.textContent.includes('Include people already contacted')).querySelector('input')
const readyMaster = async () => {
  await change(host.querySelector('textarea'), '  Fictional topic  ')
  await click(button('Draft with AI'))
}
const generated = () => f.calls.filter(c => c[0] === 'generateDrafts').at(-1)
const candidateIds = () => generated()[3].map(c => c.id).sort()

setupDailyDraftsTests()

test('empty master keeps every targeting control and generation disabled', async () => {
  assert.equal(panel().querySelector('input[value=b2b]').checked, true)
  assert.equal(panel().querySelectorAll('input[type=checkbox]').length, 5)
  assert.ok([...panel().querySelectorAll('input,button')].every(el => el.disabled))
  assert.ok(panel().classList.contains('opacity-50'))
  await click(button('Generate Drafts')); assert.equal(generated(), undefined)
  await readyMaster(); assert.ok([...panel().querySelectorAll('input,button')].every(el => !el.disabled))
  assert.ok(!panel().classList.contains('opacity-50'))
  await change(host.querySelector('input[placeholder=Subject]'), '   ')
  assert.ok(button('Generate Drafts').disabled)
})
test('category selections survive audience switches and notes/toggles remain parent-owned', async () => {
  await readyMaster()
  const labels = () => [...panel().querySelectorAll('label')]
  await click(labels().find(l => l.textContent.trim() === 'Distributor').querySelector('input'))
  await click(labels().find(l => l.textContent.trim() === 'Gift / OEM').querySelector('input'))
  await change(targeting(), '  Hong Kong gift projects  '); await click(includePrior())
  await click(panel().querySelector('input[value=retail]'))
  assert.equal(panel().querySelectorAll('input[type=checkbox]').length, 1)
  await click(panel().querySelector('input[value=all]'))
  await click(panel().querySelector('input[value=b2b]'))
  assert.ok(labels().find(l => l.textContent.trim() === 'Distributor').querySelector('input').checked)
  assert.ok(labels().find(l => l.textContent.trim() === 'Gift / OEM').querySelector('input').checked)
  assert.equal(targeting().value, '  Hong Kong gift projects  '); assert.equal(includePrior().checked, true)
  await click(labels().find(l => l.textContent.trim() === 'Gift / OEM').querySelector('input'))
  await click(button('Generate Drafts')); assert.deepEqual(candidateIds(), ['trade'])
  assert.deepEqual(generated().slice(1, 3), [{ subject: 'Fictional master subject', body: 'Fictional approved message' }, 'Fictional topic'])
  assert.equal(generated()[5], 'Hong Kong gift projects')
})
for (const [audience, ids] of [['b2b', ['gift', 'lead', 'trade']], ['retail', ['retail']], ['all', ['gift', 'lead', 'retail', 'trade']]]) {
  test('real generation handler preserves ' + audience + ' audience and never sends email', async () => {
    f.contacts = [{ id: 'lead', status: 'subscribed', emailable: true, audiences: ['trade'], tags: [], email: 'lead@example.test' }]
    await readyMaster(); await click(panel().querySelector('input[value=' + audience + ']'))
    await click(button('Generate Drafts')); assert.deepEqual(candidateIds(), ids)
    assert.ok(!f.calls.some(c => ['sendPersonalEmail', 'markDraftSent', 'addInteraction'].includes(c[0])))
  })
}
test('prior-contact opt-in annotates reminders without changing the history query or sending', async () => {
  f.prior = [{ id: 'prior', parentId: 'trade', date: { toMillis: () => Date.parse('2026-10-01'), toDate: () => new Date('2026-10-01') } }]
  await readyMaster(); await click(button('Generate Drafts')); assert.deepEqual(candidateIds(), ['gift'])
  await click(includePrior()); await click(button('Generate Drafts'))
  assert.deepEqual(candidateIds(), ['gift', 'trade'])
  assert.ok(generated()[3].find(c => c.id === 'trade').previouslyContactedAt)
  assert.deepEqual(f.calls.find(c => c[0] === 'getDocs' && c[1].kind === 'group')[1], { kind: 'group', path: 'enquiries', filters: [['product_interest', 'array-contains', 'Fictional topic']] })
})
test('busy generation prevents a second click; failure retains edits and permits retry', async () => {
  await readyMaster(); await change(targeting(), 'Keep this targeting note')
  let reject
  f.handlers.generateDrafts = () => new Promise((_resolve, fail) => { reject = fail })
  await click(button('Generate Drafts')); assert.ok(button('Generating…').disabled)
  await click(button('Generating…')); assert.equal(f.calls.filter(c => c[0] === 'generateDrafts').length, 1)
  await act(async () => reject(Error('Fictional provider unavailable')))
  assert.match(host.textContent, /Fictional provider unavailable/)
  assert.equal(targeting().value, 'Keep this targeting note'); assert.ok(!button('Generate Drafts').disabled)
  delete f.handlers.generateDrafts; await click(button('Generate Drafts'))
  assert.equal(f.calls.filter(c => c[0] === 'generateDrafts').length, 2)
})
test('successful generation preserves creation payload and resets compose while keeping audience selection', async () => {
  await readyMaster(); await click(panel().querySelector('input[value=retail]'))
  f.handlers.generateDrafts = async () => [{ customerId: 'retail', source: 'customer', subject: 'Fictional draft', body: 'Review before sending' }]
  await click(button('Generate Drafts'))
  const create = f.calls.find(c => c[0] === 'createDrafts')
  assert.deepEqual(create[1], { topicLabel: 'Fictional topic', productId: null, productName: null, productSource: null })
  assert.deepEqual(create[3], { imageUrls: [], links: [] })
  assert.equal(create[2][0].customerId, 'retail')
  assert.equal(panel().querySelector('input[value=retail]').checked, true)
  assert.equal(host.querySelector('textarea').value, '')
  assert.ok(button('Generate Drafts').disabled)
  assert.ok(!f.calls.some(c => ['sendPersonalEmail', 'markDraftSent', 'addInteraction'].includes(c[0])))
})

const contactMode=()=>panel().querySelector('select')
const daysAgo=n=>new Date(Date.now()-n*86400000).toISOString()
test('quiet 90 mode uses real recorded contact dates before the candidate cap, excludes B2C/leads and never sends',async()=>{
 f.contacts=Array.from({length:75},(_,i)=>({id:'lead'+i,status:'subscribed',emailable:true,audiences:['trade'],tags:[],email:'lead'+i+'@example.test'}))
 f.customers.push({id:'unknown',company_name:'Unknown history',contacts:[{email:'unknown@example.test'}]})
 f.handlers.fetchCustomerActivity=async()=>({checkedAt:new Date().toISOString(),customers:[{customerId:'trade',lastContactAt:daysAgo(120),historyState:'known'},{customerId:'gift',lastContactAt:daysAgo(10),historyState:'known'},{customerId:'retail',lastContactAt:daysAgo(180),historyState:'known'},{customerId:'unknown',lastContactAt:null,historyState:'unknown'}]})
 await readyMaster();await change(contactMode(),'quiet90');assert.equal(generated(),undefined)
 await click(button('Generate Drafts'));assert.deepEqual(candidateIds(),['trade']);assert.match(panel().textContent,/Unknown or partial histories are excluded/)
 assert.ok(!f.calls.some(c=>['sendPersonalEmail','markDraftSent','addInteraction'].includes(c[0])))
})
test('quiet history failure preserves composer, stops generation, and never falls back to normal audience',async()=>{
 f.handlers.fetchCustomerActivity=async()=>{throw Error('Fictional history unavailable')}
 await readyMaster();await change(targeting(),'Keep this targeting');await change(contactMode(),'quiet90');await click(button('Generate Drafts'))
 assert.equal(generated(),undefined);assert.equal(targeting().value,'Keep this targeting');assert.equal(host.querySelector('input[placeholder=Subject]').value,'Fictional master subject');assert.match(host.textContent,/Fictional history unavailable/)
})
test('quiet mode preserves outreach/topic cooldowns and includes current work in the reviewed draft context',async()=>{
 f.customers.find(c=>c.id==='trade').sales_pipeline={status:'active',detail:'A long-running custom sample request'}
 f.handlers.fetchCustomerActivity=async()=>({customers:[{customerId:'trade',lastContactAt:daysAgo(120),historyState:'known'},{customerId:'gift',lastContactAt:daysAgo(120),historyState:'partial'}]})
 f.prior=[{id:'prior',parentId:'trade',date:{toDate:()=>new Date()}}]
 await readyMaster();await change(contactMode(),'quiet90');await click(button('Generate Drafts'));assert.equal(generated(),undefined,'Topic exclusion remains in force')
 await click(includePrior());await click(button('Generate Drafts'));assert.deepEqual(candidateIds(),['trade']);assert.match(generated()[3][0].notes,/long-running custom sample/)
})

test('admin searches saved names, selects exact addresses and creates pending drafts only', async () => {
  f.customers.push({ id: 'alamo', company_name: 'Fictional Alamo Trading', contacts: [
    { name: 'First person', email: 'first@example.test' },
    { name: 'Second person', email: ' SECOND@Example.Test ' },
    { name: 'No address' },
  ] })
  f.customers.push({ id: 'dazzling', company_name: 'Fictional Dazzling Giftz', contacts: [
    { name: 'Purchaser', email: 'buyer@example.test' },
  ] })
  f.handlers.createExactDrafts = async () => [
    { customerId: 'alamo', email: 'second@example.test', status: 'created', draftId: 'fictional-pending' },
    { customerId: 'dazzling', email: 'buyer@example.test', status: 'skipped', reason: 'Outreach is currently paused.' },
  ]
  await remount()
  await readyMaster()
  await change(contactMode(), 'exact')
  const search = panel().querySelector('input[type="search"]')
  await change(search, 'alamo')
  assert.match(panel().textContent, /No email on file/)
  await click(panel().querySelector('button[aria-label="Select second@example.test"]'))
  await change(search, 'buyer@example.test')
  await click(panel().querySelector('button[aria-label="Select buyer@example.test"]'))
  await change(panel().querySelector('input[type="date"]'), '2099-01-06')
  await click(button('Create selected drafts'))
  const [request] = f.calls.filter(call => call[0] === 'createExactDrafts')
  assert.equal(request[1].reviewDate, '2099-01-06')
  assert.deepEqual(request[1].recipients, [
    { customerId: 'alamo', email: 'second@example.test' },
    { customerId: 'dazzling', email: 'buyer@example.test' },
  ])
  assert.equal(request[1].master.subject, 'Fictional master subject')
  assert.match(panel().textContent, /Draft created/)
  assert.match(panel().textContent, /Outreach is currently paused/)
  assert.equal(generated(), undefined)
  assert(!f.calls.some(call => call[0] === 'sendPersonalEmail'))
})

test('staff cannot open the exact customer picker', async () => {
  f.role = 'staff'
  await remount()
  await readyMaster()
  assert(![...contactMode().options].some(option => option.value === 'exact'))
})

test('VIP tags suppress automatic drafts and duplicate leads, and block exact selection', async () => {
  f.customers[0].tags = ['OUTREACH Strategy Pending']
  f.customers[1].tags = [' outreach HOLD ']
  f.contacts = [{ id: 'duplicate', email: 'trade@example.test', status: 'subscribed', emailable: true, audiences: ['trade'], tags: [] }]
  await readyMaster()
  await click(button('Generate Drafts'))
  assert.equal(generated(), undefined)
  await change(contactMode(), 'exact')
  await change(panel().querySelector('input[type=search]'), 'trade')
  assert.match(panel().textContent, /Outreach on hold/)
  assert.equal(button('Select'), undefined)
})

test('recent visitors are opt-in with portal context, known quiet history, B2B and cooldowns', async () => {
  const active = { portalStatus: 'active', lastLoginAt: daysAgo(5) }
  f.handlers.reviewDailyDraft = () => ({ customers: { trade: active, gift: active, retail: active } })
  f.handlers.fetchCustomerActivity = () => ({ customers: f.customers.map(c => ({
    customerId: c.id, historyState: 'known', lastContactAt: daysAgo(c.id === 'gift' ? 13 : 20),
  })) })
  await readyMaster()
  await change(contactMode(), 'visitors')
  assert.equal(generated(), undefined)
  assert.equal(f.calls.some(c => c[0] === 'reviewDailyDraft'), false)
  await click(button('Generate Drafts'))
  assert.deepEqual(candidateIds(), ['trade'])
  assert.equal(generated()[3][0].portalStatus, 'active')
  assert.equal(generated()[3][0].lastLoginAt, active.lastLoginAt)
  f.customers[0].blockOutreachUntil = daysAgo(-1)
  await click(button('Generate Drafts'))
  assert.equal(f.calls.filter(c => c[0] === 'generateDrafts').length, 1)
})

test('engaged targeting rechecks sent history and excludes newer interactions and replies', async () => {
  await readyMaster()
  await change(contactMode(), 'engaged')
  assert.equal(generated(), undefined)
  f.sent = f.customers.map(c => ({ customerId: c.id, customerEmail: c.contacts[0].email,
    status: 'sent', sentAt: daysAgo(17), engagement: { clickedAt: daysAgo(8) } }))
  f.sent[1].repliedAt = daysAgo(1)
  await click(button('Generate Drafts'))
  assert.deepEqual(candidateIds(), ['trade'])
  f.handlers.getDocs = ref => ({ docs: ref.path === 'customers/trade/enquiries'
    ? [{ data: () => ({ date: daysAgo(2), channel: 'WeChat' }) }] : [], forEach: () => {} })
  await click(button('Generate Drafts'))
  assert.equal(f.calls.filter(c => c[0] === 'generateDrafts').length, 1)
  assert.ok(!f.calls.some(c => c[0] === 'reviewDailyDraft' && c[1].action !== 'portal'))
})

test('scheduled-only review skips directories and does not alter the queue', async () => {
  f.handlers.listScheduledDrafts = () => [{ id:'scheduled', queuedSubject:'Fictional scheduled message' }]
  await remount()
  assert.match(host.textContent, /Fictional scheduled message/)
  assert.equal(f.calls.some(([name]) => ['loadCustomers','loadBlogProducts','reviewDailyDraft','createDrafts','sendPersonalEmail'].includes(name)), false)
})

test('customer failure blocks lead generation, keeps the message and rechecks current holds after retry', async () => {
  await readyMaster()
  f.handlers.loadCustomers = () => { throw Error('Offline') }
  await click(button('Generate Drafts'))
  assert.match(host.textContent, /Could not verify customers/)
  assert.equal(host.querySelector('input[placeholder=Subject]').value, 'Fictional master subject')
  assert.equal(generated(), undefined)
  assert.equal(f.calls.some(([name])=>['createDrafts','sendPersonalEmail'].includes(name)), false)
  delete f.handlers.loadCustomers
  await click(button('Retry customers'))
  assert.equal(button('Retry customers'), undefined)
  f.customers=[{...f.customers[0],tags:['Outreach Hold']}, ...f.customers.slice(1)]
  await click(button('Generate Drafts'))
  assert.deepEqual(candidateIds(), ['gift'])
  const reads=f.calls.filter(([name])=>name==='loadCustomers')
  assert.equal(reads.length, 3)
  assert.ok(reads.every(([,options])=>options.requireServer))
})

test('a slow customer read cannot generate early or twice on a second click', async () => {
  await readyMaster()
  let finish
  f.handlers.loadCustomers=()=>new Promise(resolve=>{finish=resolve})
  await click(button('Generate Drafts'))
  assert.ok(button('Generating…').disabled)
  await click(button('Generating…'))
  assert.equal(generated(), undefined)
  await act(async()=>finish(f.customers))
  assert.equal(f.calls.filter(([name])=>name==='generateDrafts').length,1)
  assert.deepEqual(candidateIds(),['gift','trade'])
})

test('exact recipient retry refreshes the directory without creating or sending anything', async () => {
  await readyMaster()
  f.handlers.loadCustomers = () => {throw Error('offline')}
  await change(contactMode(), 'exact')
  assert.ok(panel().querySelector('input[type=search]').disabled)
  delete f.handlers.loadCustomers
  await click(button('Retry customers'))
  await change(panel().querySelector('input[type=search]'), 'trade')
  assert.match(panel().textContent,/trade@example.test/)
  assert.equal(f.calls.some(([name])=>['createExactDrafts','createDrafts','sendPersonalEmail'].includes(name)),false)
})

test('trade contacts load on demand, retry and retain their source in dated drafts', async () => {
  const lead = id => ({id,email:id,company:'Fictional Orchard',status:'subscribed',emailable:true,audiences:['trade']})
  f.contacts.push(lead('rose@example.test'), {...lead('retail@example.test'),audiences:['retail']},
    {...lead('linked@example.test'),linked_customer_id:'trade'}, {...lead('hold@example.test'),tags:['Outreach Hold']})
  await readyMaster()
  await change(contactMode(), 'exact')
  assert(!f.calls.some(([k,r])=>k==='getDocs' && r.path==='marketing_contacts'))
  f.handlers.getDocs=()=>{throw Error('offline')}
  await click(button('Include marketing contacts'))
  delete f.handlers.getDocs
  await click(button('Retry marketing contacts'))
  await change(panel().querySelector('input[type=search]'),'orchard')
  assert.equal(panel().querySelectorAll('button[aria-label^="Select "]').length,1)
  await click(panel().querySelector('button[aria-label="Select rose@example.test"]'))
  await change(panel().querySelector('input[type=date]'),'2099-01-11')
  f.handlers.createExactDrafts=async()=>[]
  await click(button('Create selected drafts'))
  const payload=f.calls.find(([name])=>name==='createExactDrafts')[1]
  assert.equal(payload.reviewDate,'2099-01-11')
  assert.deepEqual(payload.recipients,[{source:'contact',customerId:'rose@example.test',email:'rose@example.test'}])
})
