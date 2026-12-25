// FIRESTORE_EMULATOR_HOST=127.0.0.1:PORT node --test qa/daily-drafts-review-emulator.mjs
import {draftPhotoLinks} from '../src/dailyDraftPhotos.js'
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing'
import { dailyReviewHandler } from '../netlify/functions/lib/dailyDraftReview.js'
import { exactDailyDraftsHandler } from '../netlify/functions/lib/exactDailyDrafts.js'
import { runOcMailQueue } from '../netlify/functions/lib/ocMailQueue.js'
import { OC_DAILY_EMAIL_LIMIT } from '../newsletter/manualLimits.js'
import { reviewSnapshot } from '../src/dailyDraftReview.js'

const host = process.env.FIRESTORE_EMULATOR_HOST
assert.match(host || '', /^127\.0\.0\.1:\d+$/)
assert.equal(OC_DAILY_EMAIL_LIMIT, 70)
const projectId = 'demo-daily-review', app = initializeApp({ projectId }), db = getFirestore(app)
const draft = db.doc('outreach_drafts/fiction'), customer = db.doc('customers/company')
const email = 'buyer@example.invalid', config = { FROM:'owner@example.invalid', REPLY_TO:'reply@example.invalid', apiKey:'fake' }
const original = { status:'pending_review', customerEmail:email, customerId:'company', source:'customer',
  topicLabel:'Showroom', draftSubject:'Hello', draftBody:'Earlier', memory_conclusions:['Keep'], imageUrls:[], links:[] }
const edits = { draftSubject:'Edited', draftBody:'A & B', imageUrls:['https://example.invalid/photo.jpg'],
  links:[{ title:'View', url:'https://example.invalid/view' }] }
const verify = async uid => ({ uid })
let clock, env, domain, requests
const options = { db, verify, config, now: () => clock, apiFetch:async (url, init) => {
  requests.push({ url, ...init })
  return Response.json({ id:'fixture-only' })
} }
const handler = dailyReviewHandler(options)
const request = (body, uid) => new Request('https://local.invalid/review', { method:'POST',
  headers:{ Authorization:'Bearer '+uid }, body:JSON.stringify(body) })
const invoke = (body = {}, uid = 'reviewer') => handler(request({ draftId:draft.id, ...body }, uid))
const value = async ref => (await ref.get()).data()
const queue = db.collection('oc_mail_queue')
const current = async () => queue.doc((await value(draft)).queuedMailId)

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore:{ host:'127.0.0.1', port:Number(host.split(':')[1]),
    rules:readFileSync('firestore.rules','utf8') } })
  globalThis.__reviewClient = env.authenticatedContext('reviewer').firestore()
  // Use the actual client transaction and rules. Replace only the app bootstrap.
  const result = await build({ entryPoints:['src/domain/outreachDrafts.js'], bundle:true, write:false, format:'esm',
    platform:'node', plugins:[{ name:'local-firestore-only', setup(b) {
      b.onResolve({ filter:/^\.\.\/firebase$/ }, () => ({ path:'db',namespace:'fixture' }))
      b.onLoad({ filter:/.*/,namespace:'fixture' }, () => ({ contents:'export const db=globalThis.__reviewClient' }))
      b.onResolve({ filter:/^firebase\/firestore$/ }, () => ({ path:import.meta.resolve('firebase/firestore'),external:true }))
    } }] })
  domain = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
})
after(async () => { delete globalThis.__reviewClient; await env?.cleanup(); await deleteApp(app) })
beforeEach(async () => {
  clock = Date.parse('2026-12-12T12:01Z')
  requests = []
  await env.clearFirestore()
  await Promise.all([draft.set(original), customer.set({ last_contacted:'2025-01-01', contacts:[{ email, name:'Fictional' }] }),
    db.doc('users/reviewer').set({ role:'admin' }), db.doc('users/staff').set({role:'staff',modules:['customers']}),
    db.doc('users/editor').set({role:'staff',modules:['marketing']})])
})

test('client persists only editable fields, rejects stale reviews, preserves later status and denies direct queue writes', async () => {
  await domain.saveDraftEdits(draft.id, { ...edits, status:'sent', customerEmail:'other@example.invalid' }, original)
  const { updatedAt, ...saved } = await value(draft)
  assert.ok(updatedAt.toMillis())
  assert.deepEqual(saved, { ...original, ...edits })
  await assert.rejects(domain.saveDraftEdits(draft.id, original, original), /reviewer/)
  assert.equal((await invoke({ reviewed:reviewSnapshot(original) })).status, 409)
  await domain.saveDraftEdits(draft.id, { ...edits,imageUrls:[],links:[] }, saved)
  assert.deepEqual((await domain.listPendingDrafts())[0].links, [])
  assert.deepEqual((await value(draft)).imageUrls, [])
  assert.equal((await invoke()).status, 200)
  await assert.rejects(domain.saveDraftEdits(draft.id, edits), /no longer pending/)
  await assert.rejects(domain.skipDraft(draft.id,'reviewer',''), /no longer pending/)
  await assertFails(globalThis.__reviewClient.doc('oc_mail_queue/test').set({ state:'queued' }))
})

test('two approvals produce one frozen, tagged job and cancellation restores the draft for fresh approval', async () => {
  await draft.update(edits)
  const results = await Promise.all([invoke(), invoke({},'staff')])
  assert.deepEqual(results.map(r => r.status).sort(), [200,409])
  assert.equal((await queue.get()).size,1)
  const job = await value(await current()), payload = JSON.parse(job.payload)
  assert.equal(job.nextAt, Date.parse('2026-12-12T12:05Z'))
  assert.equal(payload.subject, edits.draftSubject)
  assert.equal(payload.to,email)
  assert.equal(payload.from,config.FROM)
  assert.equal(payload.reply_to,config.REPLY_TO)
  assert.match(payload.text,/\/view/)
  assert.match(payload.html,/A &amp; B/)
  assert.ok(payload.html.includes(edits.imageUrls[0]))
  assert.deepEqual(payload.tags.map(t=>t.name), ['draft_id','customer_id'])
  assert.equal((await invoke({action:'send'})).status,409)
  assert.equal((await invoke({action:'cancel'})).status,200)
  assert.equal((await queue.get()).size,0)
  const row = await value(draft)
  assert.equal(row.status,'pending_review')
  assert.equal(row.queuedMailId,undefined)
  assert.deepEqual(row.links,edits.links)
  assert.equal((await invoke({sendAt:clock+600000})).status,200)
  clock += 300000
  await runOcMailQueue(options)
  assert.equal(requests.length,0)
  const ref = await current()
  await ref.update({state:'sending',startedAt:clock})
  assert.equal((await invoke({action:'cancel'})).status,409)
  assert.equal((await value(draft)).status,'scheduled')
})

test('70 reserved rolls to UTC midnight and one acceptance records the CRM log, cooldown and receipt', async () => {
  await db.doc('newsletter_send_quota/2026-12-12').set({reserved:70,includesManualHistory:true})
  await invoke()
  const ref = await current()
  clock += 300000
  await runOcMailQueue(options)
  const midnight = Date.parse('2026-12-13T00:00Z')
  assert.equal((await value(ref)).nextAt, midnight)
  assert.equal(requests.length,0)
  clock = midnight
  await runOcMailQueue(options)
  await runOcMailQueue(options)
  assert.equal(requests.length,1)
  assert.equal(requests[0].headers['Idempotency-Key'],ref.id)
  assert.equal((await value(draft)).status,'sent')
  assert.equal((await value(db.doc('newsletter_send_quota/2026-12-13'))).reserved,1)
  assert.equal((await customer.collection('enquiries').get()).size,1)
  assert.ok((await value(customer)).lastOutreachAt)
  assert.equal((await invoke()).status,409)
})

test('Send for a lead uses the saved address, logs once and cannot be scheduled twice', async () => {
  const lead = db.doc('marketing_contacts/'+email)
  await lead.set({email,emailable:true,status:'subscribed',audiences:['trade']})
  await draft.update({source:'contact',customerId:email,...edits})
  const result = await invoke({ action:'send',customerEmail:'unrelated@example.invalid' },'staff')
  assert.deepEqual(await result.json(),{sent:true})
  assert.equal(JSON.parse(requests[0].body).to,email)
  assert.equal((await lead.collection('enquiries').get()).size,1)
  assert.ok((await value(lead)).lastOutreachAt)
  assert.equal((await value(draft)).reviewedBy,'staff')
  assert.equal((await invoke()).status,409)
  assert.equal(requests.length,1)
})

test('reject unauthorized, skipped, stale, blocked, suppressed or cooling recipients before queueing', async () => {
  for (const uid of ['editor','unknown']) assert.equal((await invoke({},uid)).status,403)
  for (const sendAt of [clock, 'bad', -1]) assert.equal((await invoke({sendAt})).status,400)
  await draft.update({status:'skipped'})
  assert.equal((await invoke()).status,409)
  await draft.set(original)
  for (const patch of [{ email_bounced:true },{ blockOutreachUntil:new Date(clock+1) },
    { lastOutreachAt:new Date(clock-13*86400000) }, { contacts:[] }, {tags:['OUTREACH HOLD']}]) {
    await customer.set({contacts:[{email}],...patch})
    assert.equal((await invoke()).status,409)
  }
  await customer.set({contacts:[{email}]})
  await db.doc('outreach_drafts/old').set({ ...original, status:'sent',sentAt:new Date(clock-20*86400000) })
  assert.equal((await invoke()).status,409)
  await db.doc('outreach_drafts/old').update({sentAt:new Date(clock-22*86400000)})
  await db.doc('website_newsletter/'+email).set({status:'unsubscribed'})
  assert.equal((await invoke()).status,409)
  assert.equal((await queue.get()).size,0)
  assert.equal(requests.length,0)
})

test('both exact holds block creation, and a late hold prevents a queued delivery', async () => {
  const exact = exactDailyDraftsHandler(options)
  for (const tag of ['outreach STRATEGY pending',' Outreach Hold ']) {
    await customer.update({tags:[tag]})
    const res = await exact(request({recipients:[{customerId:'company',email}],topicLabel:'Other',
      master:{subject:'Test',body:'Sample'}},'reviewer'))
    assert.match((await res.json()).results[0].reason,/on hold/)
  }
  await customer.update({tags:[]})
  assert.equal((await invoke()).status,200)
  await customer.update({tags:['Outreach Hold']})
  clock += 300000
  await runOcMailQueue(options)
  assert.equal(requests.length,0)
  assert.equal((await value(draft)).status,'skipped')
})

test('portal projection uses latest approved real login without leaking invitations or suspended profiles', async () => {
  const account = { role:'customer',customer_id:'company',status:'approved',last_login_at:new Date(clock-1000) }
  await Promise.all([db.doc('users/one').set(account),db.doc('users/two').set({...account,last_login_at:new Date(clock-2000)}),
    db.doc('users/three').set({...account,customer_id:'no',status:'suspended'}),
    db.doc('users/four').set({...account,customer_id:'test',account_type:'internal'}),
    db.doc('portal_invitations/inv').set({customer_id:'invited',status:'pending',token_hash:'hidden'}),
    db.doc('portal_invitations/old').set({customer_id:'expired',status:'pending',expires_at:new Date(clock-1)})])
  const result = await invoke({action:'portal'})
  assert.deepEqual((await result.json()).customers, {
    company:{portalStatus:'active',lastLoginAt:account.last_login_at.toISOString()},
    invited:{portalStatus:'invited',lastLoginAt:null},
  })
})

test('order, reply and VIP after scheduling skip only affected drafts and retry never resends', async()=>{
  const jobs=[]
  for(const id of ['order','reply','vip','quiet']){
    const target=id+'@example.invalid'
    await db.doc('customers/'+id).set({contacts:[{email:target}],last_contacted:'2024-01-01'})
    const ref=db.doc('outreach_drafts/'+id)
    await ref.set({...original,customerId:id,customerEmail:target})
    assert.equal((await invoke({draftId:id})).status,200)
    jobs.push(queue.doc((await value(ref)).queuedMailId))
  }
  await db.doc('orders/placed').set({customer_id:'order',createdAt:new Date(clock)})
  await db.doc('customers/reply/email_threads/inbound').set({date_range:[null,new Date(clock)]})
  await db.doc('customers/vip').update({outreach_manual_only:true})
  clock+=600000
  await runOcMailQueue(options)
  await runOcMailQueue(options)
  assert.equal(requests.length,1)
  for (const [i,reason] of [/order/i,/email/i,/VIP/].entries()){
    const job=await value(jobs[i])
    assert.equal(job.state,'skipped')
    assert.equal(job.skipped,1)
    assert.match(job.skipAudit.reason,reason)
    assert.equal(job.skipAudit.email,job.email)
    assert.ok(job.skipAudit.checkedAt)
  }
  assert.equal((await value(db.doc('outreach_drafts/quiet'))).status,'sent')
})

test('linked history is bounded to latest three and respects CRM + marketing access', async()=>{
  const input={action:'context',recipients:[{id:'company',email,source:'customer'}]}
  for (const uid of ['staff','editor']) assert.equal((await invoke(input,uid)).status,403)
  const lead=db.doc('marketing_contacts/lead')
  await lead.set({linked_customer_id:'company',email:'other@example.invalid'})
  for(let i=1;i<=4;i++){
    const date='2025-01-0'+i
    await lead.collection('email_threads').doc(String(i)).set({date_range:[date,date],messages:[{date,subject:'Swans '+i,body_text:'Blue gift '+i}]})
    await customer.collection('enquiries').doc(String(i)).set({date,channel:'Phone',description:'Sample '+i,outcome_notes:'Done'})
  }
  const [gate]=(await (await invoke(input)).json()).gates
  assert.equal(gate.gate,'green')
  assert.deepEqual(gate.emailThreads.map(t=>t.snippet),['Blue gift 4','Blue gift 3','Blue gift 2'])
  assert.deepEqual(gate.enquiries.map(e=>e.description),['Sample 4','Sample 3','Sample 2'])
  await lead.collection('whatsapp_threads').doc('recent').set({date_range:[null,new Date(clock)]})
  const [held]=(await (await invoke(input)).json()).gates
  assert.equal(held.gate,'red')
  assert.equal(held.emailThreads,undefined)
})

test('dated exact drafts wait for individual review and fresh safety checks', async () => {
  const exact = exactDailyDraftsHandler(options)
  const save = (date, topicLabel='Guest gifts') => exact(request({
    recipients:[{customerId:'company',email}], topicLabel, reviewDate:date,
    master:{subject:'Fictional glassware',body:'Sample'}
  },'reviewer'))
  await customer.update({lastOutreachAt:new Date(clock - 86400000)})
  const enquiry = customer.collection('enquiries').doc('test')
  await enquiry.set({status:'Open',channel:'Email',date:new Date(clock - 86400000)})
  assert.equal((await save('2027-02-30')).status,400)
  assert.equal((await (await save()).json()).results[0].status,'skipped')
  const date='2027-01-05'
  const result=(await (await save(date)).json()).results[0]
  assert.equal(result.status,'created',result.reason)
  const draftId=result.draftId
  const ref=db.doc('outreach_drafts/'+draftId)
  await domain.deleteAllPending()
  assert.equal((await value(ref)).reviewDate,date)
  assert.equal((await value(ref)).status,'pending_review')
  assert.equal((await (await save(date)).json()).results[0].status,'skipped')
  await customer.update({email_bounced:true})
  assert.equal((await (await save('2027-01-06','Another')).json()).results[0].status,'skipped')
  await customer.update({email_bounced:false})
  clock=Date.parse('2027-01-04T15:59Z')
  await enquiry.update({status:'Closed'})
  for (const action of ['schedule','send']) assert.equal((await invoke({draftId,action})).status,409)
  clock+=60000
  await enquiry.update({status:'Open'})
  for (const action of ['schedule','send']) assert.equal((await invoke({draftId,action})).status,409)
  assert.equal((await queue.get()).size,0)
  assert.equal(requests.length,0)
  await enquiry.update({status:'Closed'})
  assert.equal((await invoke({draftId,action:'schedule'})).status,200)
  await enquiry.update({status:'Open'})
  clock+=600000
  await runOcMailQueue(options)
  assert.equal(requests.length,0)
  assert.equal((await value(ref)).status,'skipped')
})

test('dated trade and customer selections keep identity, prevent retries and never queue on save', async () => {
  const exact = exactDailyDraftsHandler(options)
  const id='test+buyer@example.invalid', contact=db.doc('marketing_contacts/'+id)
  const lead={email:id,first_name:'Sam',company:'Fictional',status:'subscribed',emailable:true,audiences:['trade'],last_contacted:'2025-01-01'}
  await contact.set(lead)
  const target={customerId:id,email:id,source:'contact'}
  const master={subject:'Crystal Fabric Rose',body:'New year'}
  const links=draftPhotoLinks(master)
  assert.equal(links.length,1)
  const save=(recipients=[target,{customerId:'company',email}],uid='reviewer')=>exact(request({
    recipients,topicLabel:'Fictional January',reviewDate:'2027-01-11',master,links
  },uid))
  assert.equal((await save([target],'editor')).status,403)
  for (const bad of [{customerId:'../test'}, {email}, {source:'other'}])
    assert.equal((await save([{...target,...bad}])).status,400)
  for(const change of [{audiences:['retail']},{linked_customer_id:'company'},{emailable:false},
    {email:'changed@example.invalid'},{status:'unsubscribed'},{last_contacted:null},{tags:['Outreach Hold']}]){
    await contact.set({...lead,...change})
    assert.equal((await (await save([target])).json()).results[0].status,'skipped',JSON.stringify(change))
  }
  await contact.set(lead)
  await customer.update({linked_marketing_contact_ids:[id]})
  assert.equal((await (await save([target])).json()).results[0].status,'skipped')
  await customer.update({linked_marketing_contact_ids:[]})
  const {results}=await (await save()).json()
  assert.deepEqual(results.map(r=>r.status),['created','created'],JSON.stringify(results))
  const draftId=results[0].draftId, ref=db.doc('outreach_drafts/'+draftId)
  const saved=await value(ref)
  assert.equal(saved.reviewDate,'2027-01-11')
  assert.deepEqual(saved.links,links)
  assert.deepEqual((await value(db.doc('outreach_drafts/'+results[1].draftId))).links,links)
  assert.equal(saved.customerId,id)
  assert.equal(saved.source,'contact')
  assert.equal(saved.status,'pending_review')
  assert.equal(saved.queuedMailId,undefined)
  assert.deepEqual((await (await save()).json()).results.map(r=>r.status),['skipped','skipped'])
  for(const action of ['schedule','send']) assert.equal((await invoke({draftId,action})).status,409)
  clock=Date.parse('2027-01-10T16:00Z')
  await contact.update({status:'unsubscribed'})
  for(const action of ['schedule','send']) assert.equal((await invoke({draftId,action})).status,409)
  assert.equal((await queue.get()).size,0)
  assert.equal(requests.length,0)
  assert.equal((await value(ref)).status,'pending_review')
})

test('WhatsApp without a summary blocks email including stale clients and logs one manual send atomically', async () => {
  const messages=Array.from({length:8},(_,i)=>({date:new Date(clock-(42-i)*86400000),body_text:'樣辦'+i,attachment_filename:i===7?'quote.pdf':''}))
  await customer.collection('whatsapp_threads').doc('wa').set({account:'personal',last_message_at:messages.at(-1).date,messages})
  const recipients=[{id:customer.id,email,source:'customer'}]
  const [summary]=(await (await invoke({action:'safety',recipients})).json()).gates
  assert.equal(summary.recommendedChannel,'whatsapp')
  assert.equal(summary.whatsappLatest.account,'personal')
  assert.equal(summary.whatsappMessages,undefined)
  const [context]=(await (await invoke({action:'context',recipients})).json()).gates
  assert.equal(context.whatsappMessages.length,6)
  assert.equal(context.whatsappMessages.at(-1),'樣辦7 quote.pdf')
  assert.equal((await invoke({action:'schedule'})).status,409)
  await draft.update({recommendedChannel:'whatsapp',draftSubject:''})
  for(const action of ['send','schedule']) {
    const r = await invoke({action})
    assert.equal(r.status,409)
    assert.match((await r.json()).error,/Switch to Email/)
  }
  const args={action:'markWhatsApp',reviewed:reviewSnapshot(await value(draft)),previousOverride:''}
  assert.equal((await invoke({...args,reviewed:[]})).status,409)
  const replies=await Promise.all([invoke(args),invoke(args)])
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409])
  const saved=await value(draft)
  assert.equal(saved.status,'sent_whatsapp')
  assert.equal(saved.sentAt.toMillis(),(await value(customer)).lastOutreachAt.toMillis())
  const rows=await customer.collection('enquiries').get()
  assert.equal(rows.size,1)
  assert.equal(rows.docs[0].get('channel'),'WhatsApp')
  assert.equal(rows.docs[0].get('status'),'Closed')
  assert.equal((await queue.get()).size,0)
  assert.equal(requests.length,0)
})

test('switch requires explicit review and switching back prevents stale approval',async()=>{
  await draft.update({recommendedChannel:'whatsapp'})
  const args={action:'switchEmail',reviewed:reviewSnapshot(original),previousOverride:''}
  assert.equal((await invoke(args,'editor')).status,403)
  assert.equal((await invoke(args)).status,200)
  assert.equal((await invoke(args)).status,409)
  assert.equal((await invoke({...args,action:'switchWhatsApp',previousOverride:'email'})).status,200)
  assert.equal((await invoke({action:'send'})).status,409)
  assert.equal((await invoke(args)).status,200)
  assert.equal((await invoke({action:'schedule'})).status,200)
  assert.equal(requests.length,0)
})

test('active thread stays held and an explicit channel change never overrides contact safety',async()=>{
  await customer.collection('whatsapp_threads').doc('new').set({account:'business',date_range:[null,new Date(clock-86400000)]})
  const recipients=[{id:customer.id,email,source:'customer'}]
  const [gate]=(await (await invoke({action:'context',recipients})).json()).gates
  assert.equal(gate.gate,'red')
  assert.equal(gate.recommendedChannel,'whatsapp')
  assert.equal(gate.whatsappMessages,undefined)
  assert.equal((await invoke({action:'switchEmail',reviewed:reviewSnapshot(original),previousOverride:''})).status,200)
  assert.equal((await invoke({action:'send'})).status,409)
  assert.equal((await queue.get()).size,0)
  assert.equal(requests.length,0)
})

test('future-dated exact trade draft keeps manual mode, review date and the correct lead history',async()=>{
  const email='lead@example.invalid',id=email,phone='+852 5555 1234'
  const lead=db.doc('marketing_contacts/'+id)
  await lead.set({email,first_name:'Lee',emailable:true,status:'subscribed',audiences:['trade'],phone})
  await lead.collection('whatsapp_threads').doc('chat').set({date_range:[null,new Date(clock-60*86400000)],account:'business'})
  const result=await exactDailyDraftsHandler(options)(request({
    recipients:[{customerId:id,source:'contact',email}],topicLabel:'Winter',reviewDate:'2027-01-11',
    master:{subject:'Samples',body:'樣辦好嗎？'},links:[],
  },'reviewer'))
  const {results}=await result.json()
  const {draftId}=results[0]
  assert.ok(draftId,results[0].reason)
  const saved=await value(db.doc('outreach_drafts/'+draftId))
  assert.equal(saved.recommendedChannel,'whatsapp')
  assert.equal(saved.primaryPhone,phone)
  const log={draftId,action:'markWhatsApp',reviewed:reviewSnapshot(saved),previousOverride:''}
  assert.equal((await invoke(log)).status,409)
  clock=Date.parse('2027-01-11T01:00:00Z')
  assert.equal((await invoke(log)).status,200)
  assert.equal((await lead.collection('enquiries').get()).size,1)
  assert.equal((await customer.collection('enquiries').get()).size,0)
  assert.equal((await queue.get()).size,0)
  assert.equal(requests.length,0)
})
