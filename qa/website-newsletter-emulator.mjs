// Run only with a local Firestore emulator. No provider credentials are used.
import assert from 'node:assert/strict'
import { beforeEach, after, test } from 'node:test'
import { generateKeyPairSync, createHmac } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import entryPoint from '../netlify/functions/newsletter.js'
import dailyDraftsExact from '../netlify/functions/daily-drafts-exact.js'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { build } from 'esbuild'
import { newsletterHandler } from '../netlify/functions/lib/newsletter.js'
import { JSDOM } from 'jsdom'
import { copy, language, renderNewsletterEmail, shop, trade, version } from '../newsletter/content.js'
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
const linkFrom = () => [...seen.values()].find(v => v.subject === 'Confirm your Crystocraft subscription').html.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&')
const click = (link, method = 'POST') => handler(new Request(link, { method }))

beforeEach(async () => {
  const res = await originalFetch('http://' + host + '/emulator/v1/projects/' + projectId + '/databases/(default)/documents', { method: 'DELETE' })
  assert.equal(res.status, 200)
  now = Date.now(); seen = new Map(); uncertain = false; attempts = 0
  config.confirmation = false; config.welcome = false; config.newSignupWelcome = false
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
  assert.match(welcome.text, /Explore crystal gifts/); assert.match(welcome.text, /Explore wholesale and corporate gifts/)
  const unsub = welcome.headers['List-Unsubscribe'].slice(1,-1)
  // A recipient can still opt out while an enabled mail provider is offline.
  const key = config.apiKey
  try { config.apiKey = ''; assert.equal((await click(unsub)).status,200) } finally { config.apiKey = key }
  await submit('popup'); await click(confirm)
  assert.equal((await state()).status,'unsubscribed'); assert.equal(seen.size,2)
})

const localizedSubjects = [
  ['en-GB', 'Confirm your Crystocraft subscription'],
  ['zh-HK', '請確認訂閱 Crystocraft 電郵通訊'],
  ['ja-JP', 'Crystocraft メールニュースのご登録確認'],
  ['es-ES', 'Confirma tu suscripción a Crystocraft'],
  ['fr-FR', 'Confirmez votre inscription aux nouvelles de Crystocraft'],
]
for (const [locale, confirmationSubject] of localizedSubjects) {
  test(locale + ' mock signup and confirmation deliver both localized formats exactly once', async () => {
    config.confirmation = true; config.welcome = true
    const lang = language(locale), t = copy[lang]
    const signup = () => submit('popup', { locale, consent: t.consent })
    await signup(); await signup()
    assert.equal(seen.size, 1)
    const [confirmation] = seen.values()
    assert.equal(confirmation.subject, confirmationSubject)
    const doc = new JSDOM(confirmation.html).window.document
    const [confirm, unsubscribe] = [...doc.querySelectorAll('a[href]')].map(a => a.href)
    assert.equal(doc.querySelectorAll('a[href]').length, 2)
    assert.equal(new URL(confirm).pathname, '/api/newsletter-confirm')
    assert.match(new URL(confirm).searchParams.get('t'), /^[0-9a-f]{64}$/)
    assert.equal(new URL(unsubscribe).pathname, '/api/newsletter-unsubscribe')
    assert.equal((await click(confirm, 'GET')).status, 200)
    assert.equal((await state()).status, 'pending')
    assert.equal(seen.size, 1)
    const invalid = new URL(confirm)
    invalid.searchParams.set('t', '0'.repeat(64))
    assert.equal((await click(invalid)).status, 400)
    assert.equal((await click(confirm)).status, 200)
    await click(confirm); await signup()
    assert.equal(seen.size, 2)
    const welcome = [...seen.values()][1]
    assert.equal(welcome.subject, t.welcome)
    for (const [kind, payload, urls] of [
      ['confirmation', confirmation, [confirm, unsubscribe]],
      ['welcome', welcome, [shop, trade, unsubscribe]],
    ]) {
      const sent = new JSDOM(payload.html).window.document
      const preview = renderNewsletterEmail(kind, locale)
      const inert = new JSDOM(preview.html).window.document
      assert.equal(sent.documentElement.lang, lang)
      assert.equal(sent.querySelector('h1').textContent, payload.subject)
      assert.equal(sent.body.textContent, inert.body.textContent)
      assert.equal(inert.querySelectorAll('[href]').length, 0)
      assert.equal(sent.querySelectorAll('img').length, 1)
      assert.equal(sent.querySelector('img').src, 'https://www.crystocraft.com/wp-content/uploads/2021/10/crystocraft-logo-h-600x97.png')
      assert.equal(sent.querySelector('img').alt, 'Crystocraft')
      assert.deepEqual([...sent.querySelectorAll('a[href]')].map(a => a.href), urls)
      assert.deepEqual(payload.text.match(/https:\/\/\S+/g), urls)
      assert.equal(payload.text.replace(/\nhttps:\/\/\S+/g, ''), preview.text)
      assert.equal(payload.from, 'Crystocraft <news@crystocraft.com>')
      assert.deepEqual(payload.headers, { 'List-Unsubscribe': '<' + unsubscribe + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' })
    }
    assert.equal((await click(unsubscribe, 'GET')).status, 200)
    assert.equal((await state()).status, 'verified')
    await click(unsubscribe)
    assert.equal((await state()).status, 'unsubscribed')
    await signup(); assert.equal(attempts, 2)
  })
}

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

test('administrator can record matched original form consent without changing mailbox confirmation or legacy outreach', async () => {
  await db.doc('users/admin-proof').set({ role: 'admin' })
  await db.doc('users/staff-proof').set({ role: 'staff', modules: ['marketing'] })
  const auth = getAuth(app), verify = auth.verifyIdToken
  auth.verifyIdToken = async (uid, revoked) => { assert.equal(revoked,true); return {uid} }
  const past = new Date('2026-12-04T09:16:35Z')
  const legacyRef = db.doc('marketing_contacts/'+email)
  const legacy = { email, wordpress_signup_at:past, signup_page:'https://www.crystocraft.com/fr/roses/?private=1',
    source_import:'wordpress_signup', audiences:['website'], status:'subscribed', emailable:true }
  const proof = { email, form:'57616-popup', receiptRef:'capture:fixture-123', checkedReceipt:true }
  const approve = (patch = {}, uid = 'admin-proof') => entryPoint(new Request(base+'/api/newsletter-review',{
    method:'POST', headers:{Authorization:'Bearer '+uid,'Content-Type':'application/json'},
    body:JSON.stringify({...proof,...patch}),
  }))
  try {
    await legacyRef.set(legacy)
    assert.equal((await approve({},'staff-proof')).status,403)
    for (const patch of [
      {checkedReceipt:false}, {receiptRef:''}, {form:'wordpress_mc_popup'}, {form:'generic-website-signup'},
      {form:'purchase'}, {form:'account'}, {form:'enquiry'}, {form:'67-footer'}, {form:'65278-footer'},
    ]) assert.equal((await approve(patch)).status,409,JSON.stringify(patch))
    assert.equal(await state(),undefined)
    await legacyRef.update({signup_page:'https://www.crystocraft.com/fr/my-account/',source_import:'account_registration'})
    assert.equal((await approve()).status,409)
    await legacyRef.set(legacy)
    await db.doc(path).set({status:'pending',email,nonce:'awaiting'})
    assert.equal((await approve()).status,409)
    assert.equal((await state()).nonce,'awaiting')
    await db.doc(path).set({status:'verified',email,verifiedAt:past})
    assert.equal((await approve()).status,409)
    assert.ok((await state()).verifiedAt)
    await db.doc(path).delete()
    await db.doc('contacts/'+email).set({status:'unsubscribed'})
    assert.equal((await approve()).status,409)
    await db.doc('contacts/'+email).delete()
    await db.doc('customers/flagged').set({contacts:[{email:email.toUpperCase()}],email_bounced:true})
    assert.equal((await approve()).status,409)
    await db.doc('customers/flagged').update({email_bounced:false,email_complained:true})
    assert.equal((await approve()).status,409)
    await db.doc('customers/flagged').delete()
    await db.doc(path).set({status:'suppressed',email})
    assert.equal((await approve()).status,409)
    await db.doc(path).delete()
    await legacyRef.update({status:'unsubscribed',emailable:false})
    assert.equal((await approve()).status,409)
    await legacyRef.set(legacy)
    const responses = await Promise.all([approve(),approve({email:' '+email.toUpperCase()+' '})])
    for (const r of responses) assert.deepEqual(await r.json(),{status:'documented'})
    const row=await state()
    assert.equal(row.status,'documented'); assert.equal(row.legacyConsent.locale,'en');assert.equal(row.legacyConsent.pageLocale,'fr')
    assert.equal(row.legacyConsent.page,'https://www.crystocraft.com/fr/roses/')
    assert.equal(row.legacyConsent.receiptRef,proof.receiptRef); assert.equal(row.legacyConsent.reviewedBy,'admin-proof')
    assert.ok(row.legacyConsent.reviewedAt.toMillis())
    assert.equal(row.verifiedAt,undefined); assert.equal(row.welcome,undefined); assert.equal(row.nonce,undefined)
    assert.equal((await db.collection('website_newsletter').get()).size,1)
    assert.equal((await approve({receiptRef:'capture:other-123'})).status,409)
    assert.deepEqual((await state()).legacyConsent,row.legacyConsent)
    assert.equal((await legacyRef.get()).get('status'),'subscribed')
    await submit();assert.equal((await state()).status,'documented');assert.equal(attempts,0)
    assert.equal((await state()).verifiedAt,undefined)
    await db.doc(path).update({status:'unsubscribed'});assert.equal((await approve()).status,409)
    await db.doc(path).delete()
    assert.equal((await approve({form:'65275-footer',receiptRef:'widget:fr-e8ee6db:fixture-001'})).status,200)
    assert.equal((await state()).legacyConsent.capture,'wordpress_mc_popup')
    assert.equal((await state()).legacyConsent.locale,'fr')
  } finally { auth.verifyIdToken=verify }
})

test('current-version forms record new consent once and the mock introduction freezes the newest ten', async () => {
  const introductions = new Map()
  const originSignup = (identity, source='footer') => manual(req(source,{email:identity}))
  const admin = 'Bearer intro-admin', draftId='intro-test'
  const makeAddress = n => 'qa-footer-intro-'+n+'@example.invalid'
  const route = base+'/api/newsletter-introduction?id='+draftId
  const call = (ticket, authorization=admin) => manual(new Request(route,{
    method: ticket ? 'POST' : 'GET', headers:{Authorization:authorization,'Content-Type':'application/json'},
    body:ticket ? JSON.stringify({ticket}) : undefined,
  }))
  config.formOptIn=false
  config.acceptsEmail=e=>/^qa-(footer|popup)-[a-z0-9-]+@example\.invalid$/.test(e)
  let failure=true
  let pause, resume
  const started = new Promise(resolve=>{pause=resolve})
  const waiting = new Promise(resolve=>{resume=resolve})
  const manual = newsletterHandler({db,config,authorized:async()=>false,
    reviewerFor:async r=>r.headers.get('Authorization') === admin ? 'intro-admin' : null,
    send:async()=>{assert.fail('Automatic email was attempted')},
    manualSend:async(bytes,key)=>{
      const payload=JSON.parse(bytes)
      assert.equal(payload.to.length,1)
      assert(config.acceptsEmail(payload.to[0]))
      if (payload.to[0] === makeAddress(12) && failure) {
        failure=false; pause(); await waiting
        return {status:'unknown'}
      }
      if (introductions.has(key)) assert.deepEqual(introductions.get(key),payload)
      introductions.set(key,payload)
      return {status:'sent'}
    },
  })
  const row = identity => db.doc('website_newsletter/'+identity)
  const draft=db.doc('marketing_campaigns/'+draftId)
  const html='<html><body><p>Introduction fixture</p></body></html>'
  try {
    await originSignup(makeAddress('old'))
    config.formOptIn=true
    await originSignup(makeAddress('old'))
    assert.equal((await row(makeAddress('old')).get()).get('status'),'pending')
    const historical=makeAddress('review')
    await db.doc('marketing_contacts/'+historical).set({email:historical,status:'subscribed',emailable:true})
    await originSignup(historical)
    assert.equal((await row(historical).get()).get('status'),'review')
    const declined=makeAddress('declined')
    assert.equal((await manual(req('footer',{email:declined,version:'old'}))).status,400)
    assert.equal((await row(declined).get()).exists,false)

    for (let n=1;n<=12;n++) assert.equal((await originSignup(makeAddress(n),n%2?'footer':'popup')).status,200)
    const first=(await row(makeAddress(12)).get()).data()
    assert.equal(first.status,'documented')
    assert.equal(first.evidence.source,'popup')
    assert.equal(first.evidence.version,version)
    assert.ok(first.formConsentAt.toMillis())
    assert.equal(first.verifiedAt,undefined); assert.equal(first.nonce,undefined)
    await Promise.all([originSignup(' '+makeAddress(12).toUpperCase()+' '),originSignup(makeAddress(12))])
    assert.equal((await row(makeAddress(12)).get()).get('requestedAt').toMillis(),first.requestedAt.toMillis())
    assert.equal((await row(makeAddress(12)).get()).get('requestedAt').toMillis(),first.formConsentAt.toMillis())

    await db.doc('contacts/'+makeAddress(11)).set({status:'unsubscribed'})
    await db.doc('customers/intro-bounce').set({email_bounced:true,contacts:[{email:makeAddress(10).toUpperCase()}]})
    await db.doc('customers/intro-complaint').set({email_complained:true,contact_emails:[makeAddress(9)]})
    await draft.set({status:'draft',subject:'Introduction fixture',bodyHtml:html,segment:{source:'newsletter'}})
    assert.equal((await call(null,'Bearer marketing-staff')).status,403)
    assert.equal((await call(null,'')).status,403)
    assert.equal(introductions.size,0)
    const oldPlan=await (await call()).json()
    assert.equal(oldPlan.count,9)
    await originSignup(makeAddress(13))
    await originSignup(makeAddress(14))
    assert.equal((await call(oldPlan.ticket)).status,409)
    assert.equal(introductions.size,0)
    const plan=await (await call()).json()
    assert.equal(plan.count,10)
    const attempt=call(plan.ticket)
    await started
    try {
      assert.equal((await (await call(plan.ticket)).json()).busy,true)
      await originSignup(makeAddress(15))
    } finally { resume() }
    const partial=await (await attempt).json()
    assert.deepEqual(partial,{count:10,captured:9,suppressed:0,pending:1})
    const complete=await (await call(plan.ticket)).json()
    assert.deepEqual(complete,{count:10,captured:10,suppressed:0,pending:0})
    assert.deepEqual(await (await call(plan.ticket)).json(),complete)
    const received=[...introductions.values()].map(payload=>payload.to[0])
    assert.deepEqual(new Set(received),new Set([14,13,12,8,7,6,5,4,3,2].map(makeAddress)))
    assert.equal(introductions.size,10)
    const delivered=[...introductions.values()][0]
    assert.match(delivered.html,/Seabright Plaza/)
    assert.equal(delivered.reply_to,'newsletter-replies@example.invalid')
    assert.equal(delivered.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click')
    const unsubscribe=delivered.headers['List-Unsubscribe'].slice(1,-1)
    const open = method => manual(new Request(unsubscribe,{method}))
    assert.equal((await open('GET')).status,200)
    assert.equal((await row(delivered.to[0]).get()).get('status'),'documented')
    assert.equal((await open('POST')).status,200)
    await originSignup(delivered.to[0])
    assert.equal((await row(delivered.to[0]).get()).get('status'),'unsubscribed')
    assert.equal((await draft.get()).get('status'),'draft')
    assert.equal(introductions.size,10)
  } finally { delete config.formOptIn; delete config.acceptsEmail }
})

test('selected newsletter batch verifies consent, caps twenty choices, and freezes the exact audience', async () => {
  const addresses = Array.from({length:21}, (_, index) => 'qa-footer-pick-' + String(index).padStart(2,'0') + '@example.invalid')
  const unknown = addresses[19], suppressed = addresses[18]
  const sent = new Map()
  config.formOptIn = true
  config.acceptsEmail = address => /^qa-footer-pick-\d\d@example\.invalid$/.test(address)
  const role = 'Bearer pick-admin'
  const route = base + '/api/newsletter-introduction?id='
  const manual = newsletterHandler({ db, config, authorized: async () => false, now: () => now,
    reviewerFor: async r => r.headers.get('Authorization') === role ? 'pick-admin' : null,
    send: async () => assert.fail('automatic email attempted'),
    manualSend: async (bytes, key) => {
      assert(!sent.has(key))
      sent.set(key, JSON.parse(bytes))
      return { status:'sent' }
    },
  })
  const call = (body, auth = role, id = 'picked') => manual(new Request(route + id, {
    method: body ? 'POST' : 'GET', headers:{ Authorization:auth, 'Content-Type':'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  }))
  try {
    for (const address of addresses.filter(value => value !== unknown)) {
      assert.equal((await manual(req('footer',{email:address}))).status,200)
    }
    await db.doc('marketing_contacts/' + addresses[0]).set({email:addresses[0], status:'subscribed', emailable:true})
    await db.doc('customers/picked-customer').set({contacts:[{email:addresses[1]}]})
    await db.doc('marketing_contacts/' + unknown).set({email:unknown, status:'subscribed', emailable:true})
    await db.doc('contacts/' + suppressed).set({status:'unsubscribed'})
    const draft = db.doc('marketing_campaigns/picked')
    const safeBody = 'Draft introduction here.'
    await draft.set({status:'draft',subject:'An introduction',bodyHtml:'<html><body>Introduction</body></html>',
      bodyText:safeBody, segment:{source:'newsletter'}})
    assert.equal((await call({preview:true,emails:addresses},'Bearer marketing-staff')).status,403)
    assert.equal((await call({preview:true,emails:addresses})).status,400)
    const selection = addresses.slice(0,20)
    const preview = {preview:true,emails:selection}
    const exact = addresses.slice(0,18)
    const done = await (await call(preview)).json()
    assert.deepEqual(done.recipients,exact)
    assert.deepEqual(done.skipped,[suppressed,unknown])
    assert.equal(sent.size,0)
    const normalized = [addresses[0].toUpperCase(), ' ' + addresses[0] + ' ']
    assert.deepEqual((await (await call({preview:true,emails:normalized})).json()).recipients,[addresses[0]])
    assert.equal((await call({ticket:done.ticket,emails:selection.slice(1)})).status,409)
    await db.doc('website_newsletter/' + addresses[17]).update({status:'unsubscribed'})
    assert.equal((await call({ticket:done.ticket,emails:selection})).status,409)
    assert.equal(sent.size,0)
    const fresh = await (await call(preview)).json()
    const valid = {ticket:fresh.ticket,emails:selection}
    const responses = await Promise.all([call(valid),call(valid)])
    assert(responses.every(r => r.status === 200))
    const reopen = await (await call()).json()
    assert.deepEqual(reopen.selection,selection)
    assert.deepEqual(reopen.recipients,addresses.slice(0,17))
    assert(reopen.frozen)
    assert.equal(reopen.recipientStates[addresses[0]],'captured')
    assert.equal(reopen.available,53)
    assert.equal((await (await call(valid)).json()).captured,17)
    assert.equal((await call({preview:true,emails:[addresses[20]]})).status,409)
    assert.equal(sent.size,17)
    for (const packet of sent.values()) {
      assert.equal(packet.to.length,1)
      assert.match(packet.text,/Draft introduction here\./)
      assert.equal(packet.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click')
      assert.equal((await manual(new Request(packet.headers['List-Unsubscribe'].slice(1,-1)))).status,200)
    }
    assert.equal((await draft.get()).get('status'),'draft')
    assert.equal((await draft.get()).get('scheduledAt'),undefined)

    const another = db.doc('marketing_campaigns/second')
    await another.set((await draft.get()).data())
    const quota = db.doc('newsletter_send_quota/' + new Date(now).toISOString().slice(0,10))
    await quota.update({reserved:57})
    const tooMany = addresses.slice(0,14)
    const blocked = await (await call({preview:true,emails:tooMany},role,'second')).json()
    assert.equal(blocked.available,13)
    assert.equal(blocked.canSend,false)
    assert.equal((await call({ticket:blocked.ticket,emails:tooMany},role,'second')).status,409)
    assert.equal(sent.size,17)
    const fits = addresses.slice(0,13)
    const remaining = await (await call({preview:true,emails:fits},role,'second')).json()
    assert.equal(remaining.canSend,true)
    assert.equal((await (await call({ticket:remaining.ticket,emails:fits},role,'second')).json()).captured,13)
    assert.equal(sent.size,30)
    assert.equal((await (await call(null,role,'second')).json()).available,0)

    const previewOnly = newsletterHandler({db,config:{...config, recipientPreview:true, acceptsEmail:undefined},
      authorized:async()=>false, reviewerFor:async r=>r.headers.get('Authorization')===role ? 'pick-admin' : null,
      send:async()=>assert.fail('real delivery attempted')})
    const previewRequest = new Request(route + 'picked', {headers:{Authorization:role}})
    assert.equal((await (await previewOnly(previewRequest)).json()).mode,'preview')
    const attempted = new Request(route + 'picked', {method:'POST',headers:{Authorization:role},
      body:JSON.stringify({ticket:done.ticket,emails:selection})})
    assert.equal((await previewOnly(attempted)).status,503)
  } finally { delete config.formOptIn; delete config.acceptsEmail }
})

test('a fresh single opt-in welcomes once and shares the newsletter daily cap', async () => {
  config.formOptIn = true
  const earlier = 'earlier-opt-in@example.invalid'
  const capped = 'over-limit@example.invalid'
  const quota = db.doc('newsletter_send_quota/' + new Date(now).toISOString().slice(0,10))
  try {
    assert.equal((await submit('footer',{email:earlier})).status,200)
    config.newSignupWelcome = true
    config.confirmation = true
    assert.equal((await submit('popup',{email:earlier})).status,200)
    assert.equal(attempts,0)
    await quota.set({reserved:29})
    const locale = {locale:'fr-FR', consent:copy.fr.consent}
    const responses = await Promise.all([submit('footer',locale),submit('popup',locale),submit('footer',locale)])
    assert(responses.every(response => response.status === 200))
    assert.equal(attempts,1)
    assert.equal(seen.size,1)
    const row = await state()
    assert.equal(row.status,'documented')
    assert.equal(row.verifiedAt,undefined)
    assert.equal(row.confirmation,undefined)
    assert.equal(row.welcome.state,'sent')
    const packet = [...seen.values()][0]
    assert.equal(packet.subject,copy.fr.welcome)
    assert.match(packet.html,/lang="fr"/)
    const link = packet.headers['List-Unsubscribe'].slice(1,-1)
    assert.match(packet.text,/Me désabonner/)
    assert.equal((await click(link,'GET')).status,200)
    assert.equal((await click(link)).status,200)
    assert.equal((await submit('footer',locale)).status,200)
    assert.equal((await state()).status,'unsubscribed')

    const last = await submit('popup',{email:capped})
    assert.equal(last.status,200)
    const cappedRow = await db.doc('website_newsletter/' + capped).get()
    assert.equal(cappedRow.get('status'),'documented')
    assert.equal(cappedRow.get('welcome.state'),'daily-limit')
    assert.equal((await quota.get()).get('reserved'),30)
    assert.equal(attempts,1)
  } finally { delete config.formOptIn }
})

test('an uncertain automatic welcome never reissues after a repeated signup', async () => {
  config.formOptIn = true
  config.newSignupWelcome = true
  uncertain = true
  try {
    assert.equal((await submit()).status,200)
    assert.equal((await state()).welcome.state,'sending')
    assert.equal((await submit('popup')).status,200)
    assert.equal((await state()).status,'documented')
    assert.equal(attempts,1)
  } finally { delete config.formOptIn }
})

test('the new-signup welcome switch cannot send for old confirmation links', async () => {
  config.confirmation = true
  assert.equal((await submit()).status,200)
  const link = linkFrom()
  config.confirmation = false
  config.formOptIn = true
  config.newSignupWelcome = true
  assert.equal((await click(link)).status,200)
  assert.equal((await state()).status,'verified')
  assert.equal(attempts,1)
  assert.equal(seen.size,1)
  delete config.formOptIn
})

test('only administrators can check effective newsletter delivery settings', async () => {
  const probe = newsletterHandler({db,config:{...config,formOptIn:true,newSignupWelcome:true},
    authorized:async()=>true, reviewerFor:async r => r.headers.get('Authorization') === 'Bearer fixture-admin' ? 'fixture-admin' : null})
  const url = base + '/api/newsletter-review?check=delivery'
  assert.equal((await probe(new Request(url))).status,403)
  const response = await probe(new Request(url,{headers:{Authorization:'Bearer fixture-admin'}}))
  assert.equal(response.status,200)
  assert.deepEqual(await response.json(),{formOptIn:true,newSignupWelcome:true,confirmation:false,confirmedWelcome:false,
    manualNewsletter:false,dailyLimit:70,signedOptOutReady:true})
})

test('the native Netlify entry captures one single-opt-in welcome with the staging sender', async () => {
  const settings = {
    VITE_FIREBASE_PROJECT_ID:'crystocraft-newsletter-stage', FIREBASE_PROJECT_ID:'crystocraft-newsletter-stage',
    SUBSCRIBE_ALLOWED_ORIGINS:origin, NEWSLETTER_PUBLIC_URL:base, NEWSLETTER_LINK_SECRET:'native-welcome-fixture',
    NEWSLETTER_FORM_OPT_IN_ENABLED:'true', NEWSLETTER_SINGLE_OPT_IN_WELCOME_ENABLED:'true',
    NEWSLETTER_CONFIRMATION_ENABLED:'false', NEWSLETTER_WELCOME_ENABLED:'false',
  }
  const saved = Object.fromEntries(Object.keys(settings).map(key => [key,process.env[key]]))
  Object.assign(process.env,settings)
  const synthetic = 'qa-footer-native-welcome@example.invalid'
  try {
    const responses = await Promise.all([entryPoint(req('footer',{email:synthetic})),
      entryPoint(req('popup',{email:synthetic.toUpperCase()}))])
    assert(responses.every(response => response.status === 200))
    const row = await db.doc('website_newsletter/' + synthetic).get()
    assert.equal(row.get('status'),'documented')
    assert.equal(row.get('welcome.state'),'sent')
    assert.equal(row.get('confirmation'),undefined)
    const inbox = await db.collection('newsletter_mock_inbox').get()
    assert.equal(inbox.size,1)
    const message = inbox.docs[0].get('message')
    assert.deepEqual(message.to,[synthetic])
    assert.equal(message.subject,copy.en.welcome)
    assert.match(message.headers['List-Unsubscribe'],/https:\/\/oc\.example\.invalid\/api\/newsletter-unsubscribe/)
  } finally {
    for (const [key,value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

test('automatic welcome history paginates sent records and omits pending requests and private provider data', async () => {
  const historyRoute = base + '/api/newsletter-review?view=automatic-welcomes'
  const auth = { headers: {Authorization:'Bearer fictional-review'} }
  const group = db.batch()
  const emails = Array.from({length:51},(_,n) => 'welcome-' + n + '@example.invalid')
  for (const [index,address] of emails.entries()) {
    group.set(db.doc('website_newsletter/' + address),{evidence:{locale:'en'},status:'documented',
      welcome:{state:'sent',at:new Date(now+index),providerId:'mock-hidden-id'}})
  }
  group.set(db.doc('website_newsletter/waiting@example.invalid'),{welcome:{state:'queued'},status:'documented'})
  await group.commit()
  assert.equal((await handler(new Request(historyRoute))).status,403)
  const first = await (await handler(new Request(historyRoute,auth))).json()
  assert.equal(first.rows.length,50)
  assert.deepEqual(first.rows.map(row=>row.email),emails.slice(1).reverse())
  assert(first.rows.every(row=>row.mock && row.subject==='Welcome to Crystocraft' && row.sentAt))
  assert.doesNotMatch(JSON.stringify(first),/providerId|mock-hidden-id|waiting@/)
  const second = await (await handler(new Request(historyRoute+'&after='+encodeURIComponent(first.next),auth))).json()
  assert.deepEqual(second.rows.map(row=>row.email),[emails[0]])
  assert.equal(second.next,null)
})

test('one authorized saved draft dispatches its frozen first ten at most once', async () => {
  const { createHash } = await import('node:crypto')
  const fingerprint = value => createHash('sha256').update(value).digest('hex')
  const issueId = 'pRqiMYo78C5wvsENqzVb'
  const subject = 'What would you like to see from Crystocraft?'
  const sourceText = [
    'Hi there,',
    'Thanks for subscribing to Crystocraft. We make crystal gifts and keepsakes, from figurines and music boxes to spinning whisky glasses. We also work with retailers and businesses on wholesale and custom gifts.',
    'Are you shopping for yourself or for a gift, looking for products for your business, or a bit of both? Just reply and tell me what caught your eye. I’d be happy to point you to the right range.',
    'Best regards,', 'Eddie', 'Crystocraft',
  ].join('')
  const html = '<html><body>Reviewed draft</body></html>'
  const campaign = db.doc('marketing_campaigns/' + issueId)
  await campaign.set({ status:'draft', name:'Crystocraft welcome newsletter', subject, bodyHtml:html,
    bodyText:sourceText, segment:{source:'newsletter'}, sent:{}, failed:{} })
  const cohort = Array.from({length:11}, (_,i) => 'newsletter-' + i + '@fictional.example')
  for (const address of cohort) {
    await db.doc('marketing_contacts/' + address).set({email:address, status:'subscribed', emailable:true,
      source_import:'wordpress_signup', audiences:['website'], wordpress_signup_at:new Date(now - 60000)})
  }
  const grant = { draftId:issueId, expires:now+60000, secretHash:fingerprint('approved-fixture'),
    messageHash:fingerprint(JSON.stringify([subject,html,sourceText])), recipients:cohort.slice(0,10).map(fingerprint) }
  const settings = { ...config, base:'https://portal.crystocraft.com', firstBatchGrant:JSON.stringify(grant) }
  const captured = []
  let headroom = 3
  let providerUsageAvailable = true
  const oneTime = newsletterHandler({db,config:settings, now:()=>now, authorized:async()=>false,
    reviewerFor:async r=>r.headers.get('Authorization') === 'Bearer batch-admin' ? 'batch-admin' : null,
    send:async()=>assert.fail('Automatic delivery attempted'),
    batchFetch:async (url, init) => {
      if (url === 'https://api.resend.com/usage') return providerUsageAvailable ?
        Response.json({ emails:{daily:{used:30-headroom,limit:30},monthly:{used:10,limit:100}} }) :
        Response.json({ message:'Sending-only API key' }, { status:403 })
      if (url.startsWith(settings.base + '/api/newsletter-unsubscribe?')) {
        // Suppress a selected address after authorization while checking the native links.
        await db.doc('contacts/' + cohort[1]).set({status:'unsubscribed'})
        return oneTime(new Request(url))
      }
      assert.equal(url, 'https://api.resend.com/emails/batch')
      assert.equal(init.method,'POST')
      assert.equal(init.headers['Idempotency-Key'],'crystocraft-newsletter-first-ten-' + issueId)
      const messages = JSON.parse(init.body)
      captured.push(messages)
      return Response.json({data:messages.map((_,i)=>({id:'provider-fixture-'+i}))})
    },
  })
  const invoke = ({id=issueId, key='approved-fixture', role='batch-admin', method='POST', dashboardUsage} = {}) => oneTime(new Request(
    settings.base + '/api/newsletter-introduction-once?id=' + id,{
      method, headers:{Authorization:'Bearer ' + role,'Content-Type':'application/json'},
      ...(method==='POST' ? {body:JSON.stringify({key,dashboardUsage})} : {}),
    }))
  assert.equal((await invoke({role:'staff'})).status,403)
  assert.equal((await invoke({id:'other'})).status,404)
  assert.equal((await invoke({key:'invalid'})).status,403)
  assert.deepEqual(await (await invoke({method:'GET'})).json(),{state:'ready',providerAvailable:3})
  assert.equal((await invoke()).status,409)
  assert.equal(captured.length,0)
  const quota = db.doc('newsletter_send_quota/' + new Date(now).toISOString().slice(0,10))
  await quota.set({reserved:67})
  headroom=30
  assert.equal((await invoke()).status,409)
  assert.equal(captured.length,0)
  await quota.set({reserved:1})
  await db.doc('contacts/' + cohort[0]).set({status:'unsubscribed'})
  providerUsageAvailable = false
  const dashboardUsage = { observedAt:now-1000, daily:{used:21,limit:100}, monthly:{used:25,limit:3000} }
  assert.deepEqual(await (await invoke({method:'GET'})).json(),{state:'dashboard-usage-required'})
  assert.equal((await invoke()).status,503)
  assert.equal((await invoke({dashboardUsage:{...dashboardUsage,observedAt:now-301000}})).status,503)
  assert.equal((await invoke({dashboardUsage:{...dashboardUsage,daily:{used:99,limit:100}}})).status,409)
  assert.equal(captured.length,0)
  const first = await invoke({dashboardUsage})
  assert.equal(first.status,200)
  assert.deepEqual(await first.json(),{state:'complete',accepted:8,skipped:2,attempted:9})
  assert.equal((await invoke()).status,200)
  assert.equal(captured.length,1)
  assert.deepEqual(captured[0].map(message=>message.to),cohort.slice(2,10).map(email=>[email]))
  for (const message of captured[0]) {
    assert.equal(message.reply_to,'eddie@uart.com.hk')
    assert.equal(message.subject,subject)
    assert(!message.cc && !message.bcc)
    assert.match(message.text,/Hi there,\n\nThanks for subscribing/)
    assert.match(message.html,/Seabright Plaza/)
    assert.match(message.headers['List-Unsubscribe'],/^<https:\/\/portal\.crystocraft\.com\/api\/newsletter-unsubscribe/)
    assert.equal(message.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click')
  }
  const after = await campaign.get()
  assert.equal(after.get('status'),'completed')
  assert.equal(Object.keys(after.get('sent')).length,8)
  assert.equal(after.get('bodyText'),sourceText)
  assert.deepEqual((await db.doc('newsletter_manual_dispatches/'+issueId).get()).get('dashboardUsage'),dashboardUsage)
  assert.equal((await quota.get()).get('reserved'),10)
  assert.equal((await db.doc('website_newsletter/'+cohort[10]).get()).exists,false)
})

test('manual newsletter trusts subscribed status, skips opt-outs and sends the frozen audience once', async () => {
  const { runSubscriberSchedules } = await import('../netlify/functions/lib/newsletterSchedule.js')
  const campaign = db.doc('marketing_campaigns/subscribers-draft')
  const schedule = db.doc('newsletter_schedules/' + campaign.id)
  const address = name => name + '@example.invalid'
  const subscribed = name => ({email:address(name),status:'subscribed'})
  const contact = name => db.doc('marketing_contacts/' + address(name))
  const signup = name => db.doc('website_newsletter/' + address(name))
  now = Date.parse('2026-12-06T17:22:51Z')
  const batch = db.batch()
  batch.set(campaign,{name:'Subscriber update',subject:'New designs',bodyHtml:'<html><body>Hello</body></html>',
    status:'draft',segment:{source:'newsletter'},sent:{},failed:{}})
  batch.set(db.doc('users/subscriber-admin'),{role:'admin'})
  batch.set(contact('alpha'),{...subscribed('alpha'),source_import:'wordpress_signup',emailable:false})
  batch.set(signup('alpha'),{email:address('alpha'),status:'documented'})
  batch.set(signup('beta'),{email:address('beta'),status:'verified'})
  batch.set(contact('gamma'),subscribed('gamma'))
  batch.set(contact('delta'),subscribed('delta'))
  batch.set(contact('tagged'),{...subscribed('tagged'),tags:[' Unsubscribed ']})
  batch.set(contact('opted-out'),{...subscribed('opted-out'),status:'unsubscribed'})
  batch.set(signup('opted-out'),{email:address('opted-out'),status:'verified'})
  batch.set(contact('bounced'),{...subscribed('bounced'),email_bounced:true})
  batch.set(contact('historical'),subscribed('historical'))
  batch.set(db.doc('contacts/' + address('historical')),{tags:['unsubscribe']})
  batch.set(contact('customer-blocked'),subscribed('customer-blocked'))
  batch.set(db.doc('customers/customer-blocked'),{email_complained:true,contacts:[{email:address('customer-blocked')}]})
  batch.set(signup('pending'),{email:address('pending'),status:'pending'})
  const quota = db.doc('newsletter_send_quota/2026-12-06')
  batch.set(quota,{reserved:69,includesManualHistory:true})
  await batch.commit()

  const settings = {...config,base:'https://portal.crystocraft.com',schedulingEnabled:true,
    acceptsEmail:value=>value.endsWith('@example.invalid')}
  const provider = new Map()
  let loseResponse = false
  const options = {db, config:settings, now:()=>now, apiFetch:async (url,init)=>{
    assert.equal(url,'https://api.resend.com/emails/batch')
    const key = init.headers['Idempotency-Key']
    const deliveries=JSON.parse(init.body)
    if (provider.has(key)) assert.deepEqual(deliveries,provider.get(key))
    else provider.set(key,deliveries)
    if (loseResponse) {
      loseResponse = false
      throw Error('Mock provider response lost')
    }
    return Response.json({data:deliveries.map((_,index)=>({id:'provider-'+provider.size+'-'+index}))})
  }}
  const appHandler = newsletterHandler({...options,batchFetch:options.apiFetch,authorized:async()=>false,
    reviewerFor:async req=>req.headers.get('Authorization')==='Bearer subscriber-admin'?'subscriber-admin':null})
  const invoke = (body, role='subscriber-admin') => appHandler(new Request(settings.base+'/api/newsletter-schedule?id='+campaign.id,
    {method:body?'POST':'GET',headers:{Authorization:'Bearer '+role,'Content-Type':'application/json'},
      ...(body ? {body:JSON.stringify(body)} : {})}))
  assert.equal((await invoke(null,'staff')).status,403)
  const selected = await (await invoke({action:'preview',emails:[address('beta'),address('tagged')]})).json()
  assert.equal(selected.remaining,1)
  const choices = [address('beta'),address('gamma')]
  const marketing = await (await invoke({action:'preview',source:'marketing',emails:choices})).json()
  const website = await (await invoke({action:'preview',source:'website',emails:choices})).json()
  assert.equal(marketing.remaining,1)
  assert.equal(website.remaining,1)
  assert.notEqual(marketing.plan,website.plan)
  assert.equal((await invoke({action:'start',source:'website',emails:choices,plan:marketing.plan})).status,409)
  const preview = await (await invoke()).json()
  assert.equal(preview.remaining,4)
  assert.equal(provider.size,0)
  assert.equal((await invoke({action:'start',plan:'stale'})).status,409)
  const start = {action:'start',plan:preview.plan}
  const responses = await Promise.all([invoke(start),invoke(start)])
  assert(responses.every(response=>response.ok))
  assert.equal(provider.size,1)
  assert.equal((await quota.get()).get('reserved'),70)
  assert.deepEqual((await schedule.get()).get('pending'),['beta','delta','gamma'].map(address))

  // New subscribers join the next issue, and later opt-outs are skipped.
  await contact('later').set(subscribed('later'))
  await contact('delta').update({tags:['Unsubscribed']})
  now = Date.parse('2026-12-07T00:00:00Z')
  loseResponse = true
  await runSubscriberSchedules(options)
  const held = await schedule.get()
  assert.equal(held.get('batch.payload'),undefined)
  assert.match(held.get('batch.payloadHash'),/^[a-f0-9]{64}$/)
  now = held.get('nextAt')
  await Promise.all([runSubscriberSchedules(options),runSubscriberSchedules(options)])
  const final = (await schedule.get()).data()
  assert.equal(final.state,'complete')
  assert.equal(final.skipped,1)
  const messages = [...provider.values()].flat()
  assert.deepEqual(messages.map(message=>message.to[0]),['alpha','beta','gamma'].map(address))
  for (const message of messages) {
    assert.match(message.html,/Seabright Plaza/)
    assert.equal(message.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click')
  }
  assert.equal(Object.keys((await campaign.get()).get('sent')).length,3)
  const unsub = messages.at(-1).headers['List-Unsubscribe'].slice(1,-1)
  assert(!(await signup('gamma').get()).exists)
  assert.equal((await appHandler(new Request(unsub))).status,200)
  assert(!(await signup('gamma').get()).exists)
  assert.equal((await appHandler(new Request(unsub,{method:'POST'}))).status,200)
  assert.equal((await signup('gamma').get()).get('status'),'unsubscribed')
  assert.equal((await invoke(start)).status,200)
  await runSubscriberSchedules(options)
  assert.equal(provider.size,2)
})

test('the approved continuation schedules remaining recipients, obeys the daily cap and stops', async () => {
  const { runNewsletterSchedule } = await import('../netlify/functions/lib/newsletterSchedule.js')
  const { continuationIssueId } = await import('../newsletter/schedule.js')
  const { createHash } = await import('node:crypto')
  const subject = 'What would you like to see from Crystocraft?'
  const bodyHtml = '<html><body>Reviewed newsletter fixture</body></html>'
  const bodyText = [
    'Hi there,',
    'Thanks for subscribing to Crystocraft. We make crystal gifts and keepsakes, from figurines and music boxes to spinning whisky glasses. We also work with retailers and businesses on wholesale and custom gifts.',
    'Are you shopping for yourself or for a gift, looking for products for your business, or a bit of both? Just reply and tell me what caught your eye. I’d be happy to point you to the right range.',
    'Best regards,', 'Eddie', 'Crystocraft',
  ].join('')
  const messageHash = createHash('sha256').update(JSON.stringify([subject,bodyHtml,bodyText])).digest('hex')
  const campaign = db.doc('marketing_campaigns/' + continuationIssueId)
  const schedule = db.doc('newsletter_schedules/' + continuationIssueId)
  now = Date.parse('2026-12-06T17:22:51Z')
  const cohort = Array.from({length:37}, (_,i) => 'reader-' + (i+1) + '@fictional.example')
  const initial = cohort.slice(0,10)
  const seed = db.batch()
  cohort.forEach((address,index) => seed.set(db.doc('marketing_contacts/' + address),{
    email:address, status:'subscribed', emailable:true, source_import:'wordpress_signup',
    audiences:['website'],wordpress_signup_at:new Date(Date.parse('2026-12-05T12:30:00Z')-index*1000),
  }))
  seed.set(campaign,{ name:'Crystocraft welcome newsletter', subject, bodyHtml, bodyText,
    status:'completed', segment:{source:'newsletter'}, sent:Object.fromEntries(initial.map(address=>[address,new Date(now).toISOString()])) })
  seed.set(db.doc('newsletter_manual_dispatches/' + continuationIssueId),{
    kind:'website-first-ten', state:'complete', skipped:0, messageHash, accepted:Object.fromEntries(initial.map((address,i)=>[address,'past-'+i])),
  })
  const firstQuota = db.doc('newsletter_send_quota/2026-12-06')
  seed.set(firstQuota,{ reserved:10 })
  await seed.commit()

  const settings = { ...config, base:'https://portal.crystocraft.com', schedulingEnabled:true }
  const route = (id=continuationIssueId, request, role='schedule-admin') => newsletterHandler({
    db, config:settings, now:()=>now, authorized:async()=>false,
    reviewerFor:async req=>req.headers.get('Authorization')==='Bearer schedule-admin' ? 'schedule-admin' : null,
  })(new Request(settings.base+'/api/newsletter-schedule?id='+id,{
    method:request?'POST':'GET', headers:{Authorization:'Bearer '+role,'Content-Type':'application/json'},
    ...(request ? {body:JSON.stringify(request)} : {}),
  }))
  assert.equal((await route('wrong')).status,404)
  assert.equal((await route(continuationIssueId,undefined,'staff')).status,403)
  const preview = await (await route()).json()
  assert.equal(preview.remaining,27)
  assert.equal(preview.availableToday,60)
  assert.equal((await route(continuationIssueId,{action:'start', plan:'wrong'})).status,409)
  settings.schedulingEnabled = false
  assert.equal((await route()).status,503)
  settings.schedulingEnabled = true
  const start = await (await route(continuationIssueId,{action:'start',plan:preview.plan})).json()
  assert.equal(start.state,'scheduled')
  assert.equal(start.sent,10)
  assert.equal((await campaign.get()).get('status'),'scheduled')
  assert.equal((await route(continuationIssueId,{action:'start',plan:preview.plan})).status,200)

  const receipts = new Map()
  const calls = []
  let replyMode = 'quota'
  const run = () => runNewsletterSchedule({ db,config:settings,now:()=>now,apiFetch:async (url,init)=>{
    assert.equal(url,'https://api.resend.com/emails/batch')
    const messages = JSON.parse(init.body), key = init.headers['Idempotency-Key']
    calls.push(key)
    if (replyMode === 'quota') return Response.json({name:'daily_quota_exceeded'},{status:429})
    if (receipts.has(key)) assert.equal(receipts.get(key).payload,init.body)
    else receipts.set(key,{ payload:init.body, ids:messages.map((message,index)=>{
      assert.equal(message.to.length,1)
      assert.equal(message.subject, subject)
      assert.equal(message.reply_to,'eddie@uart.com.hk')
      assert.equal(message.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click')
      assert.match(message.text,/Hi there,\n\nThanks for subscribing/)
      assert.match(message.html,/Seabright Plaza/)
      return {id:'record-'+receipts.size+'-'+index}
    }) })
    if (replyMode === 'uncertain') throw Error('Lost response')
    return Response.json({data:receipts.get(key).ids})
  } })
  await run()
  assert.equal(calls.length,0)
  await route(continuationIssueId,{action:'pause'})
  now = start.nextAt
  await run()
  assert.equal(calls.length,0)
  await route(continuationIssueId,{action:'resume'})
  await run()
  assert.equal(calls.length,1)
  assert.equal((await firstQuota.get()).get('reserved'),10)
  assert.equal((await schedule.get()).get('nextAt'),Date.parse('2026-12-07T00:00:00Z'))

  const secondQuota = db.doc('newsletter_send_quota/2026-12-07')
  await secondQuota.set({reserved:50})
  // The next run cannot duplicate the first ten and sees a new opt-out.
  await db.doc('marketing_contacts/' + cohort[11]).update({status:'unsubscribed'})
  now = Date.parse('2026-12-07T00:00:00Z')
  replyMode = 'uncertain'
  await run()
  assert.equal(receipts.size,1)
  const held = await schedule.get()
  const uncertainKey = held.get('batch.key')
  assert.equal((await secondQuota.get()).get('reserved'),60)
  replyMode = 'accepted'
  now = held.get('nextAt')
  await Promise.all([run(),run()])
  assert.equal(calls.filter(key=>key === uncertainKey).length,2)
  assert.equal(Object.keys((await campaign.get()).get('sent')).length,20)
  now = (await schedule.get()).get('nextAt')
  await run()
  assert.equal((await secondQuota.get()).get('reserved'),70)
  assert.equal((await schedule.get()).get('nextAt'),Date.parse('2026-12-08T00:00:00Z'))
  assert.equal((await schedule.get()).get('pending').length,6)

  now = Date.parse('2026-12-08T00:00:00Z')
  await run()
  const final = (await schedule.get()).data()
  assert.equal(final.state,'complete')
  assert.equal(final.pending.length,0)
  assert.equal(final.skipped,1)
  assert.equal(final.nextAt,null)
  assert.equal(Object.keys(final.accepted).length,26)
  const saved = (await campaign.get()).data()
  assert.equal(saved.status,'completed')
  assert.equal(Object.keys(saved.sent).length,36)
  assert.equal(saved.bodyText,bodyText)
  assert.equal(saved.sent[cohort[11]],undefined)
  const all = [...receipts.values()].flatMap(row=>JSON.parse(row.payload).map(message=>message.to[0]))
  assert.equal(new Set(all).size,26)
  assert(all.every(email=>!initial.includes(email)))
  now += 300000
  const count = calls.length
  await run()
  assert.equal(calls.length,count)
  // An explicit same-day continuation can use the verified account room,
  // while the shared counter continues to record every send.
  now = Date.parse('2026-12-06T19:22:51Z')
  await schedule.delete()
  await db.doc('marketing_contacts/' + cohort[11]).update({status:'subscribed'})
  await campaign.update({status:'completed',sent:Object.fromEntries(initial.map(email=>[email,new Date(now).toISOString()]))})
  await firstQuota.set({reserved:27,includesManualHistory:true})
  receipts.clear()
  calls.length=0
  const today = await (await route()).json()
  const usage = {observedAt:now-1000,daily:{used:31,limit:100},monthly:{used:35,limit:3000}}
  assert.equal((await route(continuationIssueId,{action:'send-now',plan:today.plan,
    usage:{...usage,daily:{used:95,limit:100}}})).status,409)
  const instant = await (await route(continuationIssueId,{action:'send-now',plan:today.plan,usage})).json()
  assert.equal(instant.nextAt,now)
  await run()
  await run()
  await run()
  const done = (await schedule.get()).data()
  assert.equal(done.state,'complete')
  assert.equal(done.pending.length,0)
  assert.equal(Object.keys(done.accepted).length,27)
  assert.equal((await firstQuota.get()).get('reserved'),54)

})

test('Node functions and Edge functions use the same configured UTC allowance', async () => {
  const key = 'OC_DAILY_EMAIL_LIMIT'
  const previous = process.env[key]
  const deno = globalThis.Deno
  try {
    process.env[key] = '45'
    assert.equal((await import('../newsletter/manualLimits.js?node-quota')).OC_DAILY_EMAIL_LIMIT, 45)
    globalThis.Deno = { env: { get: name => name === key ? '45' : undefined } }
    assert.equal((await import('../newsletter/manualLimits.js?edge-quota')).OC_DAILY_EMAIL_LIMIT, 45)
    process.env[key] = '0'
    delete globalThis.Deno
    assert.equal((await import('../newsletter/manualLimits.js?invalid-quota')).OC_DAILY_EMAIL_LIMIT, 70)
  } finally {
    if (deno) globalThis.Deno = deno
    else delete globalThis.Deno
    if (previous === undefined) delete process.env[key]
    else process.env[key] = previous
  }
})

test('Daily Drafts, campaigns and newsletters use one atomic daily allowance', async () => {
  const { reserveOcEmail, releaseOcEmail, rejectedWithoutSend } = await import('../netlify/edge-functions/lib/ocEmailQuota.js')
  const { readEmailQuota, saveEmailQuota } = await import('../netlify/functions/lib/newsletterQuota.js')
  now = Date.parse('2026-12-06T17:22:51Z')
  const day = new Date(now).toISOString().slice(0,10)
  const ledger = db.doc('newsletter_send_quota/' + day)
  await ledger.set({reserved:50})
  await db.doc('outreach_drafts/legacy-personal-send').set({sentAt:new Date(now-1000)})
  await db.doc('marketing_campaigns/legacy-campaign').set({updated_at:new Date(now-1000), sent:{
    'legacy-recipient@fictional.example':new Date(now-1000).toISOString(),
  }})
  await db.doc('marketing_campaigns/newsletter-already-counted').set({updated_at:new Date(now-1000),
    segment:{source:'newsletter'},sent:{'old-subscriber@fictional.example':new Date(now-1000).toISOString()}})
  const request = (url,options) => originalFetch(url.replace('https://firestore.googleapis.com','http://' + host),options)
  const clock = () => now
  const [manual, marketing, newsletter] = await Promise.all([
    reserveOcEmail(projectId,'owner',1,{now:clock,request}),
    reserveOcEmail(projectId,'owner',20,{now:clock,request}),
    db.runTransaction(async tx => {
      const {ref,reserved}=await readEmailQuota(db,tx,day)
      const available=Math.min(10,70-reserved)
      saveEmailQuota(tx,ref,reserved+available)
      return available
    }),
  ])
  assert.equal(manual.slots+marketing.slots+newsletter,18)
  const after = await ledger.get()
  assert.equal(after.get('includesManualHistory'),true)
  assert.equal(after.get('reserved'),70)
  assert.equal((await reserveOcEmail(projectId,'owner',1,{now:clock,request})).slots,0)
  assert.equal(rejectedWithoutSend(429),true)
  assert.equal(rejectedWithoutSend(500),false)
  await releaseOcEmail(projectId,'owner',day,2,request)
  assert.equal((await reserveOcEmail(projectId,'owner',2,{now:clock,request})).slots,2)
  assert.equal((await ledger.get()).get('reserved'),70)
  await releaseOcEmail(projectId,'owner',day,1,request)
  assert.equal((await ledger.get()).get('reserved'),69)
  const lastSlot = await Promise.all([
    reserveOcEmail(projectId,'owner',1,{now:clock,request}),
    reserveOcEmail(projectId,'owner',1,{now:clock,request}),
  ])
  assert.deepEqual(lastSlot.map(result => result.slots).sort(),[0,1])
  await ledger.update({reserved:71})
  now = Date.parse('2026-12-06T23:59:59.999Z')
  assert.equal((await reserveOcEmail(projectId,'owner',1,{now:clock,request})).slots,0)
  assert.equal((await ledger.get()).get('reserved'),71)
  now++
  assert.equal((await reserveOcEmail(projectId,'owner',1,{now:clock,request})).slots,1)
  assert.equal((await db.doc('newsletter_send_quota/2026-12-07').get()).get('reserved'),1)
  assert.equal((await ledger.get()).get('reserved'),71)
})

test('clicked Daily Draft and marketing campaign overflow queues safely until the next daily allowance', async () => {
  const { enqueueOcMail } = await import('../netlify/edge-functions/lib/ocMailQueue.js')
  const { runOcMailQueue } = await import('../netlify/functions/lib/ocMailQueue.js')
  now = Date.parse('2026-12-06T17:22:51Z')
  const request = (url,options) => originalFetch(url.replace('https://firestore.googleapis.com','http://' + host),options)
  const actor = 'fixture-admin'
  const contact = 'retail-team@fixture.example'
  const customer = 'owner@trade.fixture.example'
  const source = db.batch()
  source.set(db.doc('users/'+actor),{role:'admin'})
  source.set(db.doc('marketing_contacts/'+contact),{email:contact,status:'subscribed',emailable:true,optin_time:'2026-10-01'})
  source.set(db.doc('customers/trade-fixture'),{contact_email:customer,last_contacted:'2025-01-01'})
  source.set(db.doc('outreach_drafts/personal'),{status:'pending_review',customerId:'trade-fixture',customerEmail:customer,source:'customer',topicLabel:'Autumn gifts'})
  source.set(db.doc('marketing_campaigns/promotional'),{status:'active',segment:{all:true},sent:{},failed:{}})
  await source.commit()

  const fields = {project:projectId,token:'owner',uid:actor,request,now:()=>now}
  const plan = {kind:'daily-draft',referenceId:'personal',recipientKind:'customer',recipientId:'trade-fixture',
    payload:{from:'Eddie <news@crystocraft.com>',to:customer,subject:'A personal note',text:'Copy approved at Send.'}}
  const campaignPlan = {kind:'campaign',referenceId:'promotional',recipientKind:'contact',recipientId:contact,
    payload:{from:'Crystocraft <news@crystocraft.com>',to:contact,subject:'Audience update',html:'<p>Approved copy</p>'}}
  const [draft,campaign] = await Promise.all([enqueueOcMail({...fields,...plan}),enqueueOcMail({...fields,...campaignPlan})])
  assert(draft.queued && campaign.queued)
  assert.equal(draft.nextAt,Date.parse('2026-12-07T00:00:00Z'))
  assert.equal((await db.doc('outreach_drafts/personal').get()).get('status'),'scheduled')
  assert.ok((await db.doc('marketing_campaigns/promotional').get()).get('queued')[contact])
  await enqueueOcMail({...fields,...plan})
  assert.equal((await db.collection('oc_mail_queue').get()).size,2)

  const sent = new Map()
  const run = () => runOcMailQueue({db,config,now:()=>now,apiFetch:async(url,init)=>{
    assert.equal(url,'https://api.resend.com/emails')
    const key=init.headers['Idempotency-Key']
    assert(!sent.has(key))
    sent.set(key,JSON.parse(init.body))
    return Response.json({id:'queued-receipt-'+sent.size})
  }})
  await run()
  assert.equal(sent.size,0)
  now = draft.nextAt
  await db.doc('newsletter_send_quota/2026-12-07').set({reserved:68,includesManualHistory:true})
  await Promise.all([run(),run()])
  assert.equal(sent.size,2)
  assert.equal((await db.doc('newsletter_send_quota/2026-12-07').get()).get('reserved'),70)
  const personal = (await db.doc('outreach_drafts/personal').get()).data()
  assert.equal(personal.status,'sent')
  assert.equal(personal.reviewedBy,actor)
  assert.ok(personal.sentAt)
  assert.ok((await db.doc('customers/trade-fixture').get()).get('lastOutreachAt'))
  assert.equal((await db.collection('customers/trade-fixture/enquiries').get()).size,1)
  const saved = (await db.doc('marketing_campaigns/promotional').get()).data()
  assert.ok(saved.sent[contact])
  assert.equal(saved.queued[contact],undefined)
  assert.equal([...sent.values()].find(row=>row.to===customer).text,plan.payload.text)
  await run()
  assert.equal(sent.size,2)
})

test('native exact Daily Drafts creates editable drafts only for selected, eligible saved customers', async () => {
  now = Date.now()
  const customer = (id, contacts, extra = {}) => db.doc('customers/' + id).set({ company_name: id, contacts, last_contacted:'2025-01-01', ...extra })
  const contact = (local, name = local) => ({ name, email: local + '@example.invalid' })
  const pick = (customerId, local = customerId) => ({ customerId, email: local + '@example.invalid' })
  const shared = contact('target', 'Matched secondary person')
  const topicLabel = 'Synthetic exact draft topic'
  await Promise.all([
    db.doc('users/admin').set({ role: 'admin' }),
    db.doc('users/staff').set({ role: 'staff', modules: ['marketing', 'customers'] }),
    db.doc('users/mcp-range-upload-service').set({ role: 'admin' }),
    customer('target', [contact('other-person'), shared]),
    customer('duplicate', [shared]),
    customer('unrelated', [contact('unrelated')]),
    customer('concurrent', [contact('concurrent')]),
    customer('ambiguous', [contact('ambiguous', 'One'), contact('ambiguous', 'Two')]),
    customer('stale', [contact('changed-address')]),
    customer('paused', [contact('paused')], { blockOutreachUntil: new Date(now + 86400000) }),
    customer('cooldown', [contact('cooldown')], { lastOutreachAt: new Date(now - 86400000) }),
    customer('topic-cooldown', [contact('topic-cooldown')]),
    customer('topic-log', [contact('topic-log')]),
    customer('suppressed', [contact('suppressed')]),
    customer('bounce', [contact('bounce')]),
    customer('overlap', [contact('overlap')]),
    customer('old-format', [], { contact_name: 'Legacy person', contact_email: 'old-format@example.invalid' }),
    db.doc('contacts/suppressed@example.invalid').set({ status: 'unsubscribed' }),
    db.doc('website_newsletter/bounce@example.invalid').set({ status: 'suppressed' }),
    db.doc('marketing_contacts/target@example.invalid').set({ status: 'subscribed' }),
    db.doc('outreach_drafts/topic-sent').set({
      topicLabel, source: 'contact', status: 'sent', customerEmail: 'Topic-Cooldown@example.invalid',
      sentAt: new Date(now - 16 * 86400000),
    }),
    db.doc('outreach_drafts/overlap-lead').set({
      topicLabel, source: 'contact', status: 'pending_review', customerEmail: 'Overlap@example.invalid',
    }),
    db.doc('customers/topic-log/enquiries/prior').set({ product_interest: [topicLabel] }),
  ])
  const auth = getAuth(app), verify = auth.verifyIdToken
  auth.verifyIdToken = async (uid, revoked) => { assert.equal(revoked, true); return { uid } }
  globalThis.fetch = () => assert.fail('Exact draft creation must not call any external service')
  const master = { subject: 'Synthetic subject', body: 'Synthetic message details' }
  const extra = { imageUrls: ['https://example.invalid/a.jpg'], links: [{ url: 'https://example.invalid', title: 'Context' }] }
  const invoke = (recipients, uid = 'admin') => dailyDraftsExact(new Request(base + '/api/daily-drafts-exact', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid && { Authorization: 'Bearer ' + uid }) },
    body: JSON.stringify({ recipients, topicLabel, master, ...extra }),
  }))
  try {
    assert.equal((await invoke([pick('target')], null)).status, 401)
    assert.equal((await invoke([pick('target')], 'staff')).status, 403)
    assert.equal((await invoke([pick('target')], 'mcp-range-upload-service')).status, 403)
    assert.equal((await invoke([pick('target', 'invalid email')])).status, 400)
    const response = await invoke([
      { ...pick('target'), email: ' TARGET@EXAMPLE.INVALID ' }, pick('duplicate', 'target'), pick('cooldown'),
      pick('paused'), pick('topic-cooldown'), pick('topic-log'), pick('overlap'), pick('bounce'),
      pick('suppressed'), pick('ambiguous'), pick('stale'), pick('old-format'), pick('removed'),
    ])
    assert.equal(response.status, 200)
    const { results } = await response.json()
    const byId = new Map(results.map(row => [row.customerId, row]))
    assert.deepEqual(results.filter(row => row.status === 'created').map(row => row.customerId), ['target', 'old-format'])
    for (const [id, reason] of Object.entries({
      duplicate: /already selected/, cooldown: /14 days/, paused: /paused/, 'topic-cooldown': /21 days/,
      'topic-log': /interaction log/, overlap: /pending or scheduled/, bounce: /suppressed/,
      suppressed: /suppressed/, ambiguous: /More than one contact/, stale: /no longer on the customer record/,
      removed: /no longer exists/,
    })) assert.match(byId.get(id).reason, reason, id)
    const created = db.doc('outreach_drafts/' + byId.get('target').draftId)
    const draft = (await created.get()).data()
    assert.equal(draft.status, 'pending_review')
    assert.equal(draft.customerName, shared.name)
    assert.equal(draft.customerEmail, shared.email)
    assert.equal(draft.draftSubject, master.subject)
    assert.equal(draft.draftBody, master.body)
    assert.deepEqual(draft.imageUrls, extra.imageUrls)
    assert.deepEqual(draft.links, extra.links)
    assert.ok(draft.createdAt.toMillis())
    await created.update({ draftSubject: 'Edited before Send' })
    assert.equal((await created.get()).get('draftSubject'), 'Edited before Send')
    assert.match((await (await invoke([pick('target')])).json()).results[0].reason, /pending or scheduled/)

    const parallel = await Promise.all([invoke([pick('concurrent')]), invoke([pick('concurrent')])])
    assert.deepEqual(parallel.map(res => res.status), [200, 200])
    const receipts = await Promise.all(parallel.map(res => res.json()))
    assert.deepEqual(receipts.map(res => res.results[0].status).sort(), ['created', 'skipped'])
    const actual = await db.collection('outreach_drafts').where('source', '==', 'customer').get()
    assert.deepEqual(actual.docs.map(doc => doc.get('customerId')).sort(), ['concurrent', 'old-format', 'target'])
    assert.ok((await db.collection('oc_mail_queue').get()).empty)
    assert.ok((await db.collection('newsletter_send_quota').get()).empty)
    assert.equal((await db.doc('customers/target').get()).get('lastOutreachAt'), undefined)
  } finally {
    auth.verifyIdToken = verify
    globalThis.fetch = originalFetch
  }
})
