// FIRESTORE_EMULATOR_HOST=127.0.0.1:PORT node --test qa/christmas-greeting-emulator.mjs
import { after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { hash, subscriberMessage } from '../netlify/functions/lib/subscriberCampaign.js'

const host=process.env.FIRESTORE_EMULATOR_HOST
assert.match(host || '', /^127\.0\.0\.1:\d+$/)
const projectId='demo-christmas-2026', app=initializeApp({projectId}), db=getFirestore(app)
const reset=Date.parse('2026-12-23T00:00:00Z')
const config={base:'https://portal.crystocraft.com',secret:'mock',apiKey:'mock'}
const campaign={subject:'Christmas fixture',bodyHtml:'<html><body>Merry Christmas!</body></html>',
  segment:{source:'newsletter'},status:'scheduled',sent:{}}
const messageHash=hash(JSON.stringify(subscriberMessage(campaign)))
const ids=['49ab9079-aec0-429d-a6d6-b8272090a094','1b8f6923-8824-4bbe-9783-a0b4c1f4003c','3e17ea53-b897-430a-bdb1-6e98f22ee526']
const groups=[5,29,35].map((n,i)=>Array.from({length:n},(_,j)=>'person'+i+'-'+String(j).padStart(2,'0')+'@example.invalid'))
const excluded=groups[1][12]
// Substitute only the three audience/message digests for this isolated Node test.
// No dispatch override, alternate sender or test switch in the shipping code.
const hooks=registerHooks({load(url,context,next){
  if (!url.endsWith('/lib/christmasGreeting.js')) return next(url,context)
  let source=readFileSync(new URL(url),'utf8')
  ids.forEach((id,i)=>{
    const digest=hash(JSON.stringify([id,messageHash,groups[i].map(e=>[e,e,'marketing'])]))
    source=source.replace(new RegExp("('"+id+"', \\{ digest:')[0-9a-f]{64}"),(_,prefix)=>prefix+digest)
  })
  return {format:'module',source,shortCircuit:true}
}})
const {runNewsletterSchedule,runSubscriberSchedules}=await import('../netlify/functions/lib/newsletterSchedule.js')
hooks.deregister()
const job=id=>db.doc('newsletter_schedules/'+id)
const lead=e=>db.doc('marketing_contacts/'+e)
const quota=db.doc('newsletter_send_quota/2026-12-23')
let now,received,options
beforeEach(async()=>{
  const cleared=await fetch('http://'+host+'/emulator/v1/projects/'+projectId+'/databases/(default)/documents',{method:'DELETE'})
  assert.equal(cleared.status,200)
  now=reset
  received=[]
  options={db,config,now:()=>now,apiFetch:async(url,init)=>{
    assert.equal(url,'https://api.resend.com/emails/batch')
    const messages=JSON.parse(init.body)
    assert.ok(messages.length<=10 && init.headers['Idempotency-Key'])
    const data=messages.map(m=>{
      assert.ok(m.headers['List-Unsubscribe'] && m.to.length===1 && !m.bcc && !m.cc)
      received.push(m.to[0])
      return {id:'mock-'+received.length}
    })
    return Response.json({data})
  }}
  const b=db.batch()
  b.set(db.doc('users/admin'),{role:'admin'})
  ids.forEach((id,i)=>{
    const pending=groups[i]
    b.set(db.doc('marketing_campaigns/'+id),campaign)
    b.set(job(id),{state:'scheduled',nextAt:reset,authorizedBy:'admin',messageHash,pending,accepted:{},skipped:0,
      source:'all',recipientRefs:Object.fromEntries(pending.map(e=>[e,{id:e,source:'marketing'}]))})
    pending.forEach(email=>b.set(lead(email),{email,status:'subscribed',lastOutreachAt:new Date(reset-1000),
      outreach_manual_only:true,blockOutreachUntil:new Date(reset+86400000)}))
  })
  b.set(db.doc('customers/shared'),{contact_emails:groups[0],linked_marketing_contact_ids:['historical-missing']})
  b.set(db.doc('customers/shared/enquiries/open'),{status:'Open'})
  await b.commit()
})
after(()=>deleteApp(app))
const tick=id=>runNewsletterSchedule({...options,id})

test('eight scheduled ticks accept 5 + 28 + 35 exactly once, even if the reviewed exclusion is now subscribed',async()=>{
  for(let n=0;n<9;n++){await runSubscriberSchedules(options);now+=300000}
  assert.deepEqual(received.sort(),groups.flat().filter(e=>e!==excluded).sort())
  assert.equal((await quota.get()).get('reserved'),68)
  for(const [i,id] of ids.entries()){
    const row=(await job(id).get()).data()
    assert.equal(row.state,'complete')
    assert.equal(row.skipped,i===1?1:0)
    await tick(id)
  }
  assert.equal(received.length,68)
})
test('recheck changed addresses, new unsubscribes, complaints, bounces and linked customer suppression',async()=>{
  const [a,b,c,d,e]=groups[0]
  await lead(a).update({email:'changed@example.invalid'})
  await lead(b).update({status:'unsubscribed'})
  await db.doc('contacts/'+c).set({email_complained:true})
  await db.doc('website_newsletter/'+d).set({email_bounced:true})
  await db.doc('customers/block').set({contact_email:e,suppressed:true})
  await tick(ids[0])
  assert.equal((await job(ids[0]).get()).get('skipped'),5)
  assert.deepEqual(received,[])
})
test('ordinary campaigns retain personal rules, altered snapshots and expired approval stop',async()=>{
  const [a,b,c]=ids
  await job('ordinary').set((await job(a).get()).data())
  await db.doc('marketing_campaigns/ordinary').set(campaign)
  await tick('ordinary')
  assert.equal((await job('ordinary').get()).get('skipped'),5)
  await job(a).update({pending:[...groups[0],'extra@example.invalid']})
  const edited={...campaign,subject:'Replacement'}
  await db.doc('marketing_campaigns/'+b).set(edited)
  await job(b).update({messageHash:hash(JSON.stringify(subscriberMessage(edited)))})
  await tick(a);await tick(b)
  now=reset+16*3600000
  await tick(c)
  for(const id of ids) assert.equal((await job(id).get()).get('state'),'attention')
  assert.deepEqual(received,[])
})
test('existing shared allowance still caps dispatch',async()=>{
  await quota.set({reserved:69,includesManualHistory:true})
  await tick(ids[0])
  assert.equal(received.length,1)
  assert.equal((await quota.get()).get('reserved'),70)
})
