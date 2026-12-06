// Run only with a local Firestore emulator. No provider credentials are used.
import assert from 'node:assert/strict'
import { beforeEach, after, test } from 'node:test'
import { generateKeyPairSync, createHmac } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import entryPoint from '../netlify/functions/newsletter.js'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { build } from 'esbuild'
import { newsletterHandler } from '../netlify/functions/lib/newsletter.js'
import { copy, version } from '../newsletter/content.js'
import { campaignEligible, sendableCampaign } from '../netlify/edge-functions/lib/campaignEligibility.js'
import migration from '../migration/merge_marketing_contact.cjs'

const host = process.env.FIRESTORE_EMULATOR_HOST
assert.match(host || '', /^127\.0\.0\.1:\d+$/)
const projectId = 'demo-website-newsletter', app = initializeApp({ projectId }), db = getFirestore(app)
const origin = 'https://wp.example.invalid', base = 'https://oc.example.invalid'
const email = 'fictional@example.invalid', path = 'website_newsletter/' + email
const originalFetch = globalThis.fetch
const config = { origins: [origin], base, secret: 'local-test-secret', apiKey: 'fictional', confirmation: false, welcome: false }
let seen, now, handler, uncertain, attempts
const req = (source = 'footer', extra = {}) => new Request(base + '/api/subscribe', {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, source, page: origin + '/roses/?private=removed#gone', locale: 'en-US',
    consent: copy.en.consent, version, interests: ['trade'], ...extra }),
})
const submit = (...args) => handler(req(...args))
const state = async () => (await db.doc(path).get()).data()
const linkFrom = () => [...seen.values()].find(v => v.subject === copy.en.confirm).html.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&')
const click = (link, method = 'POST') => handler(new Request(link, { method }))

beforeEach(async () => {
  const res = await originalFetch('http://' + host + '/emulator/v1/projects/' + projectId + '/databases/(default)/documents', { method: 'DELETE' })
  assert.equal(res.status, 200)
  now = Date.now(); seen = new Map(); uncertain = false; attempts = 0
  config.confirmation = false; config.welcome = false
  handler = newsletterHandler({ db, config, authorized: async r => r.headers.get('authorization') === 'Bearer fictional-review',
    now: () => now, send: async (bytes, key) => {
      attempts++
      const payload = JSON.parse(bytes)
      assert.deepEqual(payload.to, [email])
      if (seen.has(key)) assert.deepEqual(seen.get(key), payload)
      seen.set(key, payload)
      if (uncertain && payload.subject === copy.en.welcome) { uncertain = false; return { status: 'unknown' } }
      return { status: 'sent', provider_id: key }
    } })
})
after(async () => { globalThis.fetch = originalFetch; delete globalThis.Deno; await deleteApp(app) })

test('parallel normalized requests preserve evidence, both placements and one address without sending', async () => {
  const responses = await Promise.all([submit('footer',{ email: ' Fictional@Example.Invalid ' }), submit('popup'), submit('footer')])
  assert.deepEqual(responses.map(r => r.status), [200,200,200])
  const row = await state()
  assert.deepEqual(new Set(row.sources), new Set(['footer','popup']))
  assert.equal(row.evidence.wording, copy.en.consent); assert.equal(row.evidence.page, origin + '/roses/')
  assert.equal(row.evidence.locale,'en-US'); assert.deepEqual(row.evidence.interests,['trade'])
  assert.ok(row.requestedAt.toMillis() && row.lastRequestAt.toMillis())
  assert.equal(row.status,'pending'); assert.equal(seen.size,0)
  for (const col of ['marketing_contacts','customers','outreach_drafts','marketing_campaigns']) assert.ok((await db.collection(col).get()).empty)
})

test('old payload, wrong origin, missing wording and honeypot fail closed', async () => {
  assert.equal((await submit('wordpress_popup',{ version: undefined, consent: undefined })).status,400)
  assert.equal((await submit('footer',{ consent: 'other' })).status,400)
  assert.equal((await submit('footer',{ hp: 'filled' })).status,400)
  assert.equal((await submit('footer',{ page: 'https://bad.example' })).status,400)
  const request = req(); request.headers.set('origin','https://other.example')
  assert.equal((await handler(request)).status,403); assert.equal(await state(),undefined)
})

test('legacy opt-in stays review only and signup after historical opt-out is suppressed', async () => {
  config.confirmation = true; config.welcome = true
  await db.doc('marketing_contacts/' + email).set({ status:'subscribed', emailable:true, optin_time:'', company:'Fictional' })
  assert.equal((await submit()).status,200); assert.equal((await state()).status,'review')
  await db.doc('contacts/' + email).set({ status:'unsubscribed', emailable:false })
  assert.equal((await submit('popup')).status,200); assert.equal((await state()).status,'suppressed')
  assert.equal(seen.size,0)
  const ref = db.doc('marketing_contacts/' + email)
  await migration.importContact(db,email,{ status:'subscribed',emailable:true },() => FieldValue.serverTimestamp())
  assert.equal((await ref.get()).get('status'),'unsubscribed')
  assert.equal((await ref.get()).get('company'),'Fictional')
})

test('legacy import cannot undo a hard bounce or reactivate a nonsubscriber', async () => {
  const ref = db.doc('marketing_contacts/' + email)
  for (const status of ['cleaned','nonsubscribed']) {
    await ref.set({ status, emailable:false })
    await migration.importContact(db,email,{ status:'subscribed',emailable:true },() => FieldValue.serverTimestamp())
    assert.equal((await ref.get()).get('status'),status); assert.equal((await ref.get()).get('emailable'),false)
  }
})

test('a newsletter opt-out predating a first legacy import remains ineligible in both stores', async () => {
  await db.doc(path).set({email,status:'unsubscribed'})
  await migration.importContact(db,email,{email, status:'subscribed', emailable:true, audiences:['trade']},() => FieldValue.serverTimestamp())
  const imported = (await db.doc('marketing_contacts/'+email).get()).data()
  assert.equal(imported.status,'unsubscribed'); assert.equal(imported.emailable,false)
})

test('scanner GET is inert, concurrent confirmation and ambiguous provider retry produce a single welcome', async () => {
  config.confirmation = true; config.welcome = true
  await submit(); await submit(); assert.equal(seen.size,1)
  const confirm = linkFrom()
  assert.equal((await click(confirm,'GET')).status,200); assert.equal((await state()).status,'pending')
  uncertain = true
  assert.equal((await click(confirm)).status,503)
  await Promise.all([click(confirm),click(confirm)])
  assert.equal(seen.size,2)
  const row = await state()
  assert.equal(row.status,'verified'); assert.ok(row.verifiedAt.toMillis()); assert.equal(row.welcome.state,'sent')
  const welcome = [...seen.values()].find(x => x.subject === copy.en.welcome)
  assert.match(welcome.html,/Shop Crystal Gifts/); assert.match(welcome.html,/Explore Wholesale & Corporate Gifts/)
  const unsub = welcome.headers['List-Unsubscribe'].slice(1,-1)
  // A recipient can still opt out while an enabled mail provider is offline.
  const key = config.apiKey
  try { config.apiKey = ''; assert.equal((await click(unsub)).status,200) } finally { config.apiKey = key }
  await submit('popup'); await click(confirm)
  assert.equal((await state()).status,'unsubscribed'); assert.equal(seen.size,2)
})

test('enabling welcome later cannot send for an earlier confirmation, expired tokens cannot confirm', async () => {
  config.confirmation = true
  await submit(); const confirm = linkFrom()
  await click(confirm); config.welcome = true; await click(confirm)
  assert.equal(seen.size,1); assert.equal((await state()).welcome.state,'disabled')
  now += 86400001; assert.equal((await click(confirm)).status,400)
})

test('a suppression arriving after signup prevents verification or welcome', async () => {
  config.welcome = true; config.confirmation = true
  await submit(); const link = linkFrom()
  await db.doc('customers/fictional').set({ email_complained:true, contacts:[{ email:'FICTIONAL@EXAMPLE.INVALID' }] })
  await click(link); assert.equal((await state()).status,'suppressed'); assert.equal(seen.size,1)
})

test('review endpoint is private, paginates consent fields and never returns tokens or mail payloads', async () => {
  await submit()
  const url = base + '/api/newsletter-review'
  assert.equal((await handler(new Request(url))).status,403)
  const res = await handler(new Request(url,{headers:{authorization:'Bearer fictional-review'}}))
  const data = await res.json()
  assert.equal(data.rows[0].evidence.version,version); assert.equal(data.next,null)
  assert.doesNotMatch(JSON.stringify(data),/nonce|sending.*payload|fictional-review/)
})

// Bundle the real edge entry points with their pinned jose dependency. Redirect
// only Firestore REST to loopback. Every other external destination is rejected.
const env = { VITE_FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL:'fixture@example.invalid',
  FIREBASE_PRIVATE_KEY:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({format:'pem',type:'pkcs8'}).toString(),
  RESEND_API_KEY:'fixture', RESEND_WEBHOOK_SECRET:'whsec_' + Buffer.from('test-hook').toString('base64') }
async function edge(name) {
  const {outputFiles} = await build({ entryPoints:['netlify/edge-functions/' + name + '.js'],bundle:true,write:false,format:'esm',platform:'browser',
    plugins:[{name:'pinned-edge-jose',setup(b) {
      b.onResolve({filter:/^https:\/\/esm\.sh\/jose@5\.9\.6$/}, a => b.resolve('jose',{kind:a.kind,resolveDir:process.cwd()}))
    }}] })
  return (await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))).default
}
async function withEdge(run) {
  globalThis.Deno = {env:{get:k=>env[k]}}
  globalThis.fetch = async (url,init={}) => {
    if (url === 'https://oauth2.googleapis.com/token') return Response.json({access_token:'owner'})
    if (String(url).startsWith('https://firestore.googleapis.com/')) return originalFetch(String(url).replace('https://firestore.googleapis.com','http://' + host),init)
    throw Error('External network disabled in test')
  }
  try { await run() } finally { globalThis.fetch = originalFetch }
}
for (const event of ['bounced','complained']) test('signed ' + event + ' webhook prevents repeat signup and welcome', async () => {
  config.confirmation = true; config.welcome = true
  await submit(); const link = linkFrom()
  const webhook = await edge('resend-webhook')
  const time = String(Math.floor(Date.now()/1000)), id = 'fictional-event'
  const body = JSON.stringify({type:'email.'+event,data:{to:[email],tags:{stream:'website_newsletter'}}})
  const sig = createHmac('sha256','test-hook').update(id+'.'+time+'.'+body).digest('base64')
  await withEdge(async () => {
    const r = await webhook(new Request(base+'/api/resend-webhook',{method:'POST',body,headers:{'svix-id':id,'svix-timestamp':time,'svix-signature':'v1,'+sig}}))
    assert.equal(r.status,200,await r.text())
  })
  await submit('popup'); await click(link)
  assert.equal((await state()).suppressionReason,event); assert.equal((await state()).status,'suppressed'); assert.equal(seen.size,1)
})

test('previously issued campaign unsubscribe works, and the final sender checks old and current suppressions', async () => {
  const unsubscribe = await edge('unsubscribe'), t = createHmac('sha256','fixture').update(email).digest('hex').slice(0,32)
  const contact = { email, status:'subscribed',emailable:true,source_import:'mailchimp',optin_time:'2026-01-02' }
  await db.doc('marketing_contacts/'+email).set(contact)
  const eligible = () => campaignEligible({ project:projectId,token:'owner',id:email,email,isCustomer:false })
  await withEdge(async () => {
    assert.ok(await eligible())
    await db.doc('contacts/'+email).set({status:'unsubscribed'}); assert.equal(await eligible(),false)
    const r = await unsubscribe(new Request(base+'/api/unsubscribe?'+new URLSearchParams({id:email,t})))
    assert.equal(r.status,200,await r.text()); assert.equal(await eligible(),false)
  })
  assert.equal((await db.doc('marketing_contacts/'+email).get()).get('emailable'),false)
  await submit(); assert.ok(['unsubscribed','suppressed'].includes((await state()).status))
})

test('campaign dispatch loads saved content and refuses draft or newsletter campaigns at the server', async () => {
  const ref = db.doc('marketing_campaigns/monthly')
  const campaign = {subject:'Local rose preview',bodyHtml:'<p>Rose</p>',segment:{source:'newsletter'},status:'draft'}
  await withEdge(async () => {
    await ref.set(campaign); assert.equal(await sendableCampaign(projectId,'owner',ref.id),null)
    await ref.update({ status:'active' }); assert.equal(await sendableCampaign(projectId,'owner',ref.id),null)
    await ref.update({ segment:{all:true} }); assert.equal((await sendableCampaign(projectId,'owner',ref.id)).subject,campaign.subject)
  })
})

test('an uncertain welcome is held beyond the provider retry window', async () => {
  config.confirmation = true; config.welcome = true
  await submit(); const confirm = linkFrom(); uncertain = true
  await click(confirm); const firstAttempts = attempts
  now += 23 * 3600000 + 1
  assert.equal((await click(confirm)).status,200)
  assert.equal(attempts,firstAttempts); assert.equal((await state()).welcome.state,'sending')
})

test('configured Netlify entry records intake with mail off and checks fresh OC roles for consent review', async () => {
  const settings = { SUBSCRIBE_ALLOWED_ORIGINS:origin, NEWSLETTER_CONFIRMATION_ENABLED:'false', NEWSLETTER_WELCOME_ENABLED:'false' }
  const saved = Object.fromEntries(Object.keys(settings).map(k=>[k,process.env[k]]))
  Object.assign(process.env,settings)
  const auth = getAuth(app), verify = auth.verifyIdToken
  auth.verifyIdToken = async (id,revoked) => { assert.equal(revoked,true); return {uid:id} }
  try {
    assert.equal((await entryPoint(req())).status,200)
    assert.equal((await state()).status,'pending'); assert.equal((await state()).confirmation,undefined)
    const review = id => entryPoint(new Request(base+'/api/newsletter-review',{headers:{Authorization:'Bearer '+id}}))
    for (const [id,profile,status] of [
      ['a',{role:'admin'},200],['m',{role:'staff',modules:['marketing']},200],
      ['c',{role:'customer',modules:['marketing']},403],['s',{role:'staff',modules:['customers']},403],
      ['malformed',{role:'staff',modules:'marketing'},403],
    ]) {
      await db.doc('users/'+id).set(profile)
      assert.equal((await review(id)).status,status)
    }
    assert.equal((await entryPoint(new Request(base+'/api/newsletter-review'))).status,403)
  } finally {
    auth.verifyIdToken = verify
    for (const [k,v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k]=v }
  }
})
