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
  const chat=edge.personalizePrompt({subject:'Hello',body:'Sample'},{recommendedChannel:'whatsapp',whatsappMessages:['有冇收到？','quote.pdf']},'Commitments','')
  assert.match(chat.system,/2–4 short lines/)
  assert.match(chat.system,/Cantonese/)
  assert.match(chat.user,/有冇收到？/)
  assert.match(chat.user,/quote.pdf/)
  const invoices=await edge.recentInvoices('https://erp.invalid','fake','FICT',async url=>Response.json(
    url.includes('_line?') ? [{invoice_no:'SI7',item_code:'D0026',description:'Swan'},{invoice_no:'SI8',item_code:'PRIVATE'}]
      : [{customer_code:'FICT',code:'SI7',status:'CONFIRMED',date:'2024-01-05'}]))
  for(const emailSummary of [null,{summary:'Old summary'}]){
    const person={name:'Fixture',emailSummary,emailThreads:[{subject:'Fictional chat',snippet:'Gift samples'}],
      enquiries:[{description:'Blue award',outcome:'Accepted'}]}
    const prompt=edge.personalizePrompt({subject:'Sample',body:'Body'},person,edge.buildCustomerContext(person,invoices),'')
    for(const detail of ['Gift samples','Blue award','D0026 Swan']) assert.ok(prompt.user.includes(detail))
    assert.doesNotMatch(prompt.user,/PRIVATE/)
  }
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

test('WhatsApp detection uses the latest personal thread and never copies other contacts or groups',async()=>{
  const {whatsappRecommendation}=await import('../netlify/functions/lib/outreachActivity.js')
  const {whatsappLink,whatsappTarget}=await import('../src/draftWhatsapp.js')
  const row={type:'whatsapp_threads',contact_id:'a',date_range:[null,ago(100)],account:'business'}
  const rows=[row,{...row,last_message_at:ago(2),account:'personal'}, ...[{contact_id:'b'},{migrated_to:'old'},{thread_type:'group'}].map(extra=>({...row,...extra,last_message_at:ago(1)}))]
  const person={contacts:[{id:'a',email:'a@example.test',whatsapp_personal:'+852 5555 0101',whatsapp_business:'+852 5555 0102'}],whatsapp_summary:{summary:'stale'}}
  const {metadata}=whatsappRecommendation(rows,person,'a@example.test')
  assert.equal(metadata.whatsappLatest.date,ago(2).toISOString())
  assert.equal(whatsappTarget({},metadata).digits,'85255550101')
  assert.equal(whatsappLink('','private text'),'https://web.whatsapp.com/')
  assert.equal(whatsappRecommendation([],person,'a@example.test').metadata,undefined)
  const multi={contacts:[...person.contacts,{id:'b',email:'b@example.test'}]}
  const legacy=whatsappRecommendation([{...row,contact_id:null,topic:'Private topic'}],multi,'a@example.test')
  assert.equal(legacy.privateMatch,false)
  assert.equal(legacy.metadata.whatsappLatest.topic,'')
  assert.equal(legacy.metadata.recommendedChannel,'whatsapp')
})

test('generation accepts a Cantonese body without subject and stores no live chat excerpts',async t=>{
  const bundle=await build({entryPoints:['netlify/edge-functions/generate-outreach-drafts.js'],platform:'node',
    bundle:true,write:false,format:'esm',plugins:[{name:'mock-auth',setup(b){
      b.onResolve({filter:/^https:/},()=>({path:'jose',namespace:'offline'}))
      b.onLoad({filter:/.*/,namespace:'offline'},()=>({contents:"export const createRemoteJWKSet=()=>null,jwtVerify=()=>({payload:{sub:'fixture'}})"}))
    }}]})
  const edge=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
  const old=globalThis.Deno
  t.after(()=>{if(old) globalThis.Deno=old; else delete globalThis.Deno})
  globalThis.Deno={env:{get:()=> 'fixture'}}
  const body='早晨！\n份報價睇咗未？'
  const latest={account:'business',date:'2026-12-10'}
  const prompts=[]
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(url.startsWith('https://firestore.googleapis.com/'))return Response.json({fields:{role:{stringValue:'admin'}}})
    if(url.endsWith('/api/daily-drafts-review')) return Response.json({gates:[{gate:'green',recommendedChannel:'whatsapp',
      whatsappLatest:latest,whatsappMessages:['internal-example.pdf']} ]})
    assert.equal(url,'https://api.deepseek.com/chat/completions')
    prompts.push(JSON.parse(options.body).messages)
    return Response.json({choices:[{message:{content:JSON.stringify(prompts.length===1?{fitScore:0.8}:{body})}}]})
  })
  const result=await edge.default(new Request('https://portal.crystocraft.com/api/generate-outreach-drafts',{method:'POST',
    headers:{Authorization:'Bearer mock'},body:JSON.stringify({master:{subject:'Quote',body:'Check quote'},
      candidates:[{source:'customer',id:'sample',name:'Fixture',email:'buyer@example.invalid'}]})}))
  const {drafts}=await result.json()
  assert.equal(drafts.length,1)
  assert.match(prompts[1][1].content,/internal-example.pdf/)
  const {outreachDraftFields}=await import('../src/outreachDraftRecord.js')
  const saved=outreachDraftFields({topicLabel:'Quote'},drafts[0],{})
  assert.deepEqual(saved.whatsappLatest,latest)
  assert.equal(saved.recommendedChannel,'whatsapp')
  assert.equal(saved.draftSubject,'')
  assert.equal(saved.draftBody,body)
  assert.doesNotMatch(JSON.stringify(saved),/internal-example.pdf/)
})
