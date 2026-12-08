import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, beforeEach, test } from 'node:test'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { newsletterDraftVersion } from '../newsletter/batch.js'
import { newsletterAssignedName, newsletterFirstName, newsletterSalutationLimit, renderNewsletterGreeting, renderNewsletterSalutation } from '../newsletter/greeting.js'
import { newsletterHandler } from '../netlify/functions/lib/newsletter.js'
import { runNewsletterSchedule } from '../netlify/functions/lib/newsletterSchedule.js'
import { hash, subscriberMessage } from '../netlify/functions/lib/subscriberCampaign.js'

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

test('compound given names require a credible separate surname and preserve shared inbox safeguards', () => {
  const person = {email:address('compound'),first_name:'Shao  Chu',last_name:'Shi',company:'Fictional Imports'}
  assert.equal(newsletterFirstName(person),'Shao Chu')
  assert.equal(newsletterFirstName(person,false),'Hi')
  for (const fields of [
    {last_name:''}, {last_name:'Surname'}, {last_name:'Unknown'},
    {first_name:'Shao Chu Shi'}, {first_name:'Sales Team'},
    {company:'Shao Chu Shi'}, {role_address:true}, {email:address('shop')},
  ]) assert.equal(newsletterFirstName({...person,...fields}),'Hi')
  const shared = {...person,email:address('shop')}
  assert.deepEqual(newsletterAssignedName(shared),{firstName:'Shao Chu',lastName:'Shi'})
  assert.equal(newsletterAssignedName(shared,false),null)
  assert.equal(newsletterAssignedName({...shared,role_address:true}),null)
  const given = newsletterFirstName({...person,first_name:"D'Arcy May"})
  assert.equal(renderNewsletterSalutation('{{salutation}},', 'Dear ' + given, true),'Dear D&#39;Arcy May,')
  assert.equal(renderNewsletterSalutation('{{salutation}},', 'Dear ' + given),"Dear D'Arcy May,")
})

test('a custom greeting replaces the template comma and escapes HTML', () => {
  const html = '<p><b>{{salutation}}</b>, a reviewed note.</p>'
  assert.equal(renderNewsletterSalutation(html, 'Dear Mr. Shi,', true, true),
    '<p><b>Dear Mr. Shi,</b> a reviewed note.</p>')
  assert.equal(renderNewsletterSalutation(html, 'Dear Mr. Shi', true, true),
    '<p><b>Dear Mr. Shi</b> a reviewed note.</p>')
  assert.equal(renderNewsletterSalutation(html, 'Dear Shao Chu', true),
    '<p><b>Dear Shao Chu</b>, a reviewed note.</p>')
  assert.equal(renderNewsletterSalutation('{{salutation}},', '<D’Arcy> & "Family",', true, true),
    '&lt;D’Arcy&gt; &amp; &quot;Family&quot;,')
})

test('a reviewed custom greeting is limited to one recipient in an unsent batch', async () => {
  const person = contact('compound'), other = contact('other'), role = contact('store'), shared = contact('orders')
  const profile = {email:person.email,first_name:'Shao Chu',last_name:'Shi',status:'subscribed'}
  const otherProfile = {email:other.email,first_name:'Anna Maria',last_name:'Sommer',status:'subscribed'}
  await Promise.all([
    selected('compound').set(profile),
    selected('other').set(otherProfile),
    selected('store').set({email:role.email,status:'subscribed',role_address:true}),
    selected('orders').set({email:shared.email,status:'subscribed'}),
  ])
  const id = randomUUID(), initial = await (await invoke(id,await saveInput([person,other,role,shared]))).json()
  const approved = 'Dear Mr. Shi,'
  const edit = (revision, recipients) => ({action:'save',revision,name:initial.name,subject:initial.subject,
    bodyHtml:'<html><body><b>{{salutation}}</b>, a reviewed note.</body></html>',
    bodyText:'{{salutation}}, a reviewed note.',recipients})
  const withGreeting = (contact, salutationOverride) => [person,other,role,shared].map(row =>
    row.id === contact.id ? {...row,salutationOverride} : row)
  for (const invalid of [12,'X'.repeat(newsletterSalutationLimit+1),'Dear\nMr. Shi,']) {
    assert.equal((await invoke(id,edit(initial.revision,withGreeting(person,invalid)))).status,400)
  }
  for (const invalid of [role,shared]) {
    assert.equal((await invoke(id,edit(initial.revision,withGreeting(invalid,approved)))).status,409)
  }
  assert.equal((await invoke(id,{...edit(initial.revision,withGreeting(person,approved)),
    bodyHtml:initial.bodyHtml})).status,400)
  await selected('other').update({first_name:'Changed Given Name'})
  const saved = await (await invoke(id,edit(initial.revision,withGreeting(person,approved)))).json()
  assert.deepEqual(saved.recipients,initial.recipients.map(row =>
    row.id === person.id ? {...row,salutationOverride:approved} : row))
  assert.deepEqual((await selected('compound').get()).data(),profile)
  const cleared = await (await invoke(id,edit(saved.revision,withGreeting(person,'')))).json()
  assert.deepEqual(cleared.recipients,initial.recipients)
  assert.equal(provider.size,0)
  assert.ok((await db.collection('newsletter_schedules').get()).empty)

  await selected('other').set(otherProfile)
  const restored = await (await invoke(id,edit(cleared.revision,withGreeting(person,approved)))).json()
  const start = now + 60000
  assert.equal((await invoke(id,{action:'schedule',revision:restored.revision,sendAt:start})).status,200)
  assert.equal((await invoke(id,edit(restored.revision,withGreeting(person,'Another greeting,')))).status,409)
  now = start
  uncertain = true
  await tick(id)
  let history = await (await invoke(id,null,'second-admin')).json()
  now = history.delivery.nextAt
  await tick(id)
  assert.deepEqual(traces,[traces[0],traces[0]])
  assert.equal(provider.size,1)
  assert.deepEqual(messages().map(message=>message.text.split('\n')[0]),[
    'Dear Mr. Shi, a reviewed note.', 'Dear Anna Maria, a reviewed note.',
    'Hi, a reviewed note.', 'Hi, a reviewed note.',
  ])
  assert.match(messages()[0].html,/<b>Dear Mr\. Shi,<\/b> a reviewed note\./)
  history = await (await invoke(id,null,'second-admin')).json()
  assert.equal(history.delivery.state,'complete')
  assert.equal(history.delivery.sentSalutations[person.email],approved)
  assert.deepEqual((await selected('compound').get()).data(),profile)
})

test('an older unsent batch can review an assigned shared address and its queued HTML and text use the saved salutation', async () => {
  const people = [
    [contact('viviana'), {first_name:'Shao Chu',last_name:'Shi'}],
    [contact('shop','explicit-shop-contact'), {first_name:'Anna Maria',last_name:'Sommer',company:'Music House'}],
    [contact('sales'), {first_name:'Sarah',last_name:'Example'}],
    [contact('blank'), {company:'Example Corporation'}],
    [contact('ambiguous'), {first_name:'Avery Example'}],
    [contact('info'), {first_name:'Donna',last_name:'Example',role_address:true}],
    [contact('orders'), {first_name:'Mia',last_name:'Example'}],
  ]
  await Promise.all(people.map(([person,fields])=>db.doc('marketing_contacts/'+person.id)
    .set({email:person.email,status:'subscribed',...fields})))
  const id = randomUUID(), initial = await (await invoke(id,await saveInput(people.map(([person])=>person)))).json()
  // Pre-existing saved batches only carry the stored display name and the legacy first name.
  const batch = db.doc('newsletter_batches/'+id)
  assert(initial.recipients.every(person=>!person.assignedName))
  assert(!((await batch.get()).get('recipients').some(person=>person.salutationOption)))
  const reopened = await (await invoke(id,null,'second-admin')).json()
  assert.deepEqual(reopened.recipients[1].salutationOption,{firstName:'Anna Maria',lastName:'Sommer'})
  assert.equal(reopened.recipients[5].salutationOption,undefined)
  const recipients = people.map(([person],index)=>({ ...person,
    ...([1,6].includes(index) && {assignedName:reopened.recipients[index].salutationOption}),
  }))
  const text = '{{salutation}}, a reviewed note. Legacy field: {{first_name}}.'
  const update = {action:'save',revision:initial.revision,name:'Salutation fixture',subject:'Reviewed message',
    bodyHtml:'<html><body><p>'+text+'</p></body></html>',bodyText:text,recipients}
  const forged = (index, assignedName) => ({
    ...update, recipients:recipients.map((person,i)=>i===index ? {...person,assignedName} : person),
  })
  assert.equal((await invoke(id,forged(1,{firstName:'Someone',lastName:'Else'}))).status,409)
  assert.equal((await invoke(id,forged(5,{firstName:'Donna',lastName:'Example'}))).status,409)
  const response = await invoke(id,update,'second-admin')
  assert.equal(response.status,200)
  const edited = await response.json()
  assert.deepEqual(edited.recipients[1].assignedName,{firstName:'Anna Maria',lastName:'Sommer'})
  assert.equal(edited.recipients[1].firstName,'Hi')
  assert.equal((await batch.get()).get('recipients')[1].salutationOption,undefined)
  assert.ok((await db.collection('newsletter_schedules').get()).empty)
  const start = now + 60000
  const launch = await invoke(id,{action:'schedule',revision:edited.revision,sendAt:start})
  assert.equal(launch.status,200)
  assert.equal((await launch.json()).delivery.salutations,true)
  assert.equal((await invoke(id,{...update,revision:edited.revision,recipients:people.map(([person]) => person)})).status,409)
  await Promise.all([
    template.update({subject:'Changed template after schedule'}),
    source.update({subject:'Changed draft after schedule',bodyHtml:'<html><body>Changed content</body></html>'}),
    selected('orders').update({role_address:true}),
  ])
  assert.equal(provider.size,0)
  now = start
  await tick(id)
  const expected = ['Dear Shao Chu','Dear Anna Maria','Hi','Hi','Hi','Hi','Hi']
  assert.deepEqual(messages().map(message=>message.text.split(',')[0]),expected)
  assert.deepEqual(messages().map(message=>message.html.match(/<p>([^,]+), a reviewed note/)[1]),expected)
  assert(messages().every(message=>message.subject==='Reviewed message'))
  assert.match(messages()[0].text,/Legacy field: Shao Chu\./)
  assert.match(messages()[1].text,/Legacy field: Hi\./)
  const history = await (await invoke(id,null,'second-admin')).json()
  assert.equal(history.delivery.state,'complete')
  assert.deepEqual(history.recipients.map(person=>history.delivery.sentSalutations[person.email]),expected)
})

test('the queue leaves schedules without the salutation version on the original renderer', async () => {
  const shared = contact('shop')
  await selected('shop').set({email:shared.email,first_name:'Christa',last_name:'Sommer',status:'subscribed'})
  await source.update({bodyHtml:'<html><body>{{first_name}}, legacy {{salutation}}</body></html>',
    bodyText:'{{first_name}}, legacy {{salutation}}'})
  const id = randomUUID(), initial = await (await invoke(id,await saveInput([shared]))).json()
  const start = now+60000
  await invoke(id,{action:'schedule',revision:initial.revision,sendAt:start})
  // Simulate a schedule created by the prior release, which omitted the version.
  const oldJob = db.doc('newsletter_schedules/'+id)
  const snapshot = (await oldJob.get()).data()
  delete snapshot.salutations
  delete snapshot.compoundGivenNames
  await oldJob.set(snapshot)
  now = start
  await tick(id)
  assert.match(messages()[0].text,/^Hi, legacy \{\{salutation\}\}/)
  assert.equal((await oldJob.get()).get('sentSalutations'),undefined)
})

test('existing schedules with salutations keep the original single-word name behavior', async () => {
  const email = address('compound')
  await selected('compound').set({email,first_name:'Shao Chu',last_name:'Shi',status:'subscribed'})
  const text = '{{salutation}}, a reviewed note.'
  await source.update({status:'scheduled',bodyHtml:'<html><body><p>'+text+'</p></body></html>',bodyText:text})
  const message = subscriberMessage((await source.get()).data())
  const schedule = db.doc('newsletter_schedules/'+source.id)
  await schedule.set({
    state:'scheduled',source:'marketing',pending:[email],personalize:true,salutations:true,
    initialSent:0,accepted:{},skipped:0,messageHash:hash(JSON.stringify(message)),authorizedBy:'admin',nextAt:now,
  })
  await tick(source.id)
  assert.match(messages()[0].text,/^Hi, a reviewed note\./)
  assert.equal((await schedule.get()).get('sentSalutations')[email],'Hi')
})
