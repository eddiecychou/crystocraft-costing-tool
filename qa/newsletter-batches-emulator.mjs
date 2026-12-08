import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, beforeEach, test } from 'node:test'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { newsletterDraftVersion } from '../newsletter/batch.js'
import { newsletterFirstName, renderNewsletterGreeting } from '../newsletter/greeting.js'
import { newsletterHandler } from '../netlify/functions/lib/newsletter.js'
import { runNewsletterSchedule } from '../netlify/functions/lib/newsletterSchedule.js'

const host = process.env.FIRESTORE_EMULATOR_HOST
assert.match(host || '', /^127\.0\.0\.1:\d+$/)
const projectId = 'demo-newsletter-batches', app = initializeApp({ projectId }), db = getFirestore(app)
const config = { base:'https://portal.crystocraft.com', schedulingEnabled:true, apiKey:'mock-only',
  secret:'fixture-only', origins:[], acceptsEmail:email => email.endsWith('@example.invalid') }
const source = db.doc('marketing_campaigns/fixture-draft')
const template = db.doc('campaign_templates/fixture-template')
const address = local => local + '@example.invalid'
const contact = (local, id = address(local), personSource = 'marketing') => ({ id, email:address(local), source:personSource })
const body = '<html><body><p>{{first_name}}, a reviewed note.</p></body></html>'
let now, handler, traces, provider, uncertain
const selected = local => db.doc('marketing_contacts/' + address(local))
const saveInput = async (recipients, name = 'Exact batch fixture') =>
  ({action:'save',draftId:source.id,draftVersion:newsletterDraftVersion((await source.get()).data()),name,recipients})

const invoke = (id, data, token = 'admin') => handler(new Request(config.base + '/api/newsletter-batches' + (id ? '?id=' + id : ''), {
  method:data ? 'POST' : 'GET', headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  ...(data && {body:JSON.stringify(data)}),
}))
const mockProvider = async (url, init) => {
  assert.equal(url,'https://api.resend.com/emails/batch')
  const key = init.headers['Idempotency-Key'], messages = JSON.parse(init.body)
  traces.push(key)
  if (provider.has(key)) assert.equal(provider.get(key).bytes, init.body)
  else provider.set(key,{bytes:init.body,messages,ids:messages.map((_,index)=>({id:key+'-'+index}))})
  if (uncertain) { uncertain = false; throw Error('Lost the mock provider response') }
  return Response.json({data:provider.get(key).ids})
}
const tick = id => runNewsletterSchedule({db, config, now:()=>now, id, apiFetch:mockProvider})
const messages = () => [...provider.values()].flatMap(batch => batch.messages)

beforeEach(async () => {
  const response = await fetch('http://' + host + '/emulator/v1/projects/' + projectId + '/databases/(default)/documents', {method:'DELETE'})
  assert.equal(response.status,200)
  now = Date.parse('2026-12-08T15:15:00Z')
  traces = []; provider = new Map(); uncertain = false
  handler = newsletterHandler({db, config, authorized:async () => false, now:()=>now, batchFetch:mockProvider,
    reviewerFor:async request=>['admin','second-admin'].find(id=>request.headers.get('Authorization')==='Bearer '+id) || null })
  await Promise.all([
    db.doc('users/admin').set({role:'admin'}),
    db.doc('users/second-admin').set({role:'admin'}),
    source.set({name:'Original draft',subject:'Original subject',bodyHtml:body,
      bodyText:'{{first_name}}, a reviewed note.',status:'draft',segment:{source:'newsletter'},created_at:new Date(now)}),
    template.set({name:'Reusable fixture',subject:'Original subject'}),
  ])
})
after(() => deleteApp(app))

test('an administrator can reopen an exact draft batch, while source edits and duplicate saves leave its snapshot intact', async () => {
  const exact = contact('viviana','mat-001')
  await Promise.all([
    db.doc('marketing_contacts/mat-001').set({email:exact.email,first_name:'Viviana',status:'subscribed'}),
    selected('viviana').set({email:exact.email,first_name:'Different record',status:'subscribed'}),
  ])
  const id = randomUUID(), input = await saveInput([exact])
  assert.equal((await invoke(id,input,'staff')).status,403)
  assert.equal((await invoke(null,null,'staff')).status,403)
  assert.equal((await invoke(id,await saveInput([exact,{...exact,id:exact.email}]))).status,400)
  assert.equal((await invoke(id,await saveInput([{...exact,email:address('new-address')}]))).status,409)
  const saved = await (await invoke(id,input)).json()
  assert.deepEqual(saved.recipients,[{...exact,name:'Viviana',firstName:'Viviana'}])
  assert.equal(saved.status,'draft')
  await template.update({subject:'New template subject'})
  await source.update({subject:'New draft subject',updated_at:new Date(now+1000)})
  const reopened = await (await invoke(id,null,'second-admin')).json()
  assert.deepEqual(reopened,saved)
  assert.deepEqual(await (await invoke(id,input)).json(),saved)
  assert.equal((await invoke(id,{...input,name:'Conflicting save after a retry'})).status,409)
  assert.deepEqual((await (await invoke(null,null,'second-admin')).json()).rows,[
    {id,name:saved.name,recipientCount:1,status:'draft'},
  ])
  assert.ok((await db.collection('newsletter_schedules').get()).empty)
  assert.equal((await db.collection('marketing_campaigns').get()).size,1)
  assert.ok((await db.collection('newsletter_send_quota').get()).empty)
  assert.equal(provider.size,0)
  const edit = {action:'save',revision:saved.revision,name:'Revised batch',recipients:[exact],
    subject:'Reviewed change',bodyHtml:body,bodyText:'{{first_name}}, a reviewed note.'}
  assert.equal((await invoke(id,edit,'second-admin')).status,200)
  assert.equal((await invoke(id,edit)).status,409)
  assert.equal((await source.get()).get('subject'),'New draft subject')
})

test('a scheduled batch skips changed and suppressed IDs, never substitutes, and waits for the shared UTC allowance', async () => {
  const exact = contact('viviana','original-person'), changed = contact('changed','old-person')
  const shared = contact('orders'), website = contact('blank',address('blank'),'website')
  const ambiguous = contact('ambiguous')
  await Promise.all([
    db.doc('marketing_contacts/' + exact.id).set({email:exact.email,first_name:'Viviana',status:'subscribed'}),
    db.doc('marketing_contacts/' + changed.id).set({email:changed.email,first_name:'Sam',status:'subscribed'}),
    selected('orders').set({email:shared.email,first_name:'Steve',status:'subscribed'}),
    selected('ambiguous').set({email:ambiguous.email,first_name:'Name With Spaces',status:'subscribed'}),
    db.doc('website_newsletter/' + website.id).set({email:website.email,status:'subscribed'}),
  ])
  const id = randomUUID(), saved = await (await invoke(id,await saveInput([exact,changed,shared,ambiguous,website]))).json()
  assert.equal((await invoke(id,{action:'schedule',revision:saved.revision,sendAt:now-1})).status,400)
  const start = now+60000
  const result = await (await invoke(id,{action:'schedule',revision:saved.revision,sendAt:start})).json()
  assert.equal(result.delivery.state,'scheduled')
  assert.equal(result.delivery.remaining,5)
  assert.equal((await invoke(id,{action:'save',revision:saved.revision,name:'No!',recipients:[exact],
    subject:'Do not update',bodyHtml:body,bodyText:''})).status,409)
  await Promise.all([
    db.doc('marketing_contacts/' + changed.id).update({email:address('different')}),
    selected('changed').set({email:changed.email,first_name:'Replacement',status:'subscribed'}),
    db.doc('website_newsletter/' + changed.email).set({email:changed.email,status:'documented'}),
    db.doc('contacts/' + ambiguous.email).set({status:'complained'}),
    db.doc('newsletter_send_quota/2026-12-08').set({reserved:49,includesManualHistory:true}),
  ])
  await tick(id)
  assert.equal(provider.size,0)
  now = start
  await tick(id)
  assert.deepEqual(messages().map(row=>row.to[0]),[exact.email])
  assert.match(messages()[0].html,/Viviana, a reviewed note/)
  const waiting = await (await invoke(id)).json()
  assert.deepEqual(waiting.delivery.skipped,[changed.email,ambiguous.email])
  assert.equal(waiting.delivery.remaining,2)
  assert.equal(waiting.delivery.nextAt,Date.parse('2026-12-09T00:00:00Z'))
  assert.equal((await db.doc('newsletter_send_quota/2026-12-08').get()).get('reserved'),50)
  now = waiting.delivery.nextAt
  await tick(id)
  assert.deepEqual(messages().map(row=>row.to[0]),[exact.email,shared.email,website.email])
  assert.ok(messages().slice(1).every(row=>row.text.startsWith('Hi, a reviewed note.')))
  assert.equal((await (await invoke(id)).json()).delivery.state,'complete')
})

test('double-click Send and a lost provider response reuse the same immutable delivery request', async () => {
  const name = contact('reply')
  await selected('reply').set({email:name.email,first_name:'Viviana',status:'subscribed'})
  const id = randomUUID(), row = await (await invoke(id,await saveInput([name]))).json()
  uncertain = true
  const responses = await Promise.all([invoke(id,{action:'send',revision:row.revision}),invoke(id,{action:'send',revision:row.revision})])
  assert.deepEqual(responses.map(response=>response.status),[200,200])
  assert.equal(provider.size,1)
  assert.equal(traces.length,1)
  const status = await (await invoke(id)).json()
  assert.match(status.delivery.note,/reconcile/)
  now = status.delivery.nextAt
  await selected('reply').update({first_name:'Changed'})
  await tick(id)
  assert.equal(traces.length,2)
  assert.equal(traces[0],traces[1])
  assert.equal(provider.size,1)
  assert.deepEqual((await (await invoke(id)).json()).delivery.sent,[name.email])
  assert.ok(messages()[0].text.startsWith('Viviana,'))
  assert.equal((await db.doc('newsletter_send_quota/2026-12-08').get()).get('reserved'),1)
})

test('only an explicit personal given name is substituted and HTML is escaped', () => {
  assert.equal(newsletterFirstName({email:address('never-infer')}),'Hi')
  assert.equal(newsletterFirstName({email:address('person'),first_name:'Dr'}),'Hi')
  assert.equal(newsletterFirstName({email:address('person'),first_name:'Amber',company:'Amber'}),'Hi')
  assert.equal(newsletterFirstName({email:address('person'),first_name:'Amber',role_address:true}),'Hi')
  assert.equal(newsletterFirstName({email:address('person'),first_name:'Ana-María'}),'Ana-María')
  assert.equal(newsletterFirstName({email:address('hello'),first_name:'Viviana'}),'Hi')
  assert.equal(renderNewsletterGreeting('{{first_name}},', "A'isha", true),'A&#39;isha,')
  assert.equal(renderNewsletterGreeting('{{first_name}},', "A'isha"),"A'isha,")
})
