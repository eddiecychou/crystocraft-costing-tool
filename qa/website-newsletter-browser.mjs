// Browser preview of the Elementor cutover + the OC Marketing entry points.
// With WP_NEWSLETTER_SNAPSHOTS set, read downloaded public HTML for the five
// homepages (en.html, fr.html, es.html, ja.html, zh-hant.html).
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { chromium } from '../.qa-playwright/node_modules/playwright-core/index.mjs'
import { runNewsletterSchedule } from '../netlify/functions/lib/newsletterSchedule.js'
import { newsletterHandler } from '../netlify/functions/lib/newsletter.js'
import { copy, renderNewsletterEmail } from '../newsletter/content.js'

const host = process.env.FIRESTORE_EMULATOR_HOST
assert.match(host || '', /^127\.0\.0\.1:\d+$/)
const projectId = 'demo-newsletter-browser', app = initializeApp({ projectId }), db = getFirestore(app)
const reset = await fetch(`http://${host}/emulator/v1/projects/${projectId}/databases/(default)/documents`, {method:'DELETE'})
assert.equal(reset.status,200)
const wp = 'https://wp.example.invalid', oc = 'http://' + host
const liveSnippet = await readFile('newsletter/elementor-newsletter.html', 'utf8')
const buildSnippet = endpoint => execFileSync(process.execPath,['newsletter/build-wordpress.mjs',endpoint],{encoding:'utf8'})
assert.equal(liveSnippet,buildSnippet('https://ua-product-manager.netlify.app/api/subscribe'))
const endpoint = 'https://oc.example.invalid/api/subscribe', snippet = buildSnippet(endpoint)
const snapshots = process.env.WP_NEWSLETTER_SNAPSHOTS
async function website(path) {
  const lang = path.split('/')[1] || 'en'
  const supported = Object.hasOwn(copy,lang)
  const title = supported ? copy[lang].title : 'Checkout'
  const markup = snapshots && supported ? await readFile(join(snapshots,lang+'.html'),'utf8') :
    `<!doctype html><html lang="${supported ? lang : 'en'}"><title>${title}</title><body><form id="order"><input name="order"></form><footer></footer></body></html>`
  const dom = new JSDOM(markup), doc = dom.window.document
  // Preserve published markup and inline styles, strip executable legacy code
  // and remote embeds. The old widget's entire HTML is replaced as at cutover.
  doc.querySelectorAll('script,iframe,object,embed,link[rel=preload],link[rel=stylesheet]').forEach(node => node.remove())
  const footer = doc.querySelector('footer.elementor-location-footer') || doc.querySelector('footer')
  const widget = footer.querySelector('.mc-footer[data-id="e8ee6db"]')
  if (supported && snapshots) {
    assert.ok(widget)
    assert.equal(!!widget.querySelector('form[action*="list-manage.com"]'),lang !== 'es')
  }
  const slot = doc.createElement('div'); slot.dataset.ccNewsletterFooter = ''
  if (widget) widget.replaceChildren(slot)
  else footer.append(slot)
  doc.head.insertAdjacentHTML('beforeend',snippet)
  const page = dom.serialize(); dom.window.close(); return page
}

const sdk = `import {initializeApp} from 'firebase/app'
import {connectFirestoreEmulator,initializeFirestore} from 'firebase/firestore'
const app=initializeApp({projectId:'${projectId}',apiKey:'fictional',appId:'fictional'})
export const db=initializeFirestore(app,{experimentalForceLongPolling:true})
connectFirestoreEmulator(db,'127.0.0.1',${host.split(':')[1]})
export const storage={}, auth={}, authedUser=async()=>({getIdToken:async()=>'fixture-review'}), authHeader=async()=>({Authorization:'Bearer fixture-review'})`
// Keep the real Campaigns page and its Firestore writes. Substitute the remote
// editor widget with the same export/load contract and a fictional text design.
const editor = `import React, {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
export default forwardRef(function Editor({onReady,options},ref) {
  const [body,setBody]=useState('')
  const events=useRef({}), input=useRef(null)
  const loadDesign=design=>{
    setBody(design.fixtureText || '')
    events.current['design:loaded']?.()
  }
  useEffect(()=>onReady?.({
    registerCallback() {},
    addEventListener(event, callback) { events.current[event]=callback },
    loadDesign,
  }),[])
  useImperativeHandle(ref,()=>({editor:{
    exportHtml(callback) {
      const text=body.replaceAll('&','&amp;').replaceAll('<','&lt;')
      callback({design:{fixtureText:body},html:'<html><body><p>'+text+'</p></body></html>'})
    },
    loadDesign,
  }}),[body])
  return React.createElement('div',null,
    React.createElement('textarea',{ref:input,'aria-label':'Email design text',value:body,onChange:event=>setBody(event.target.value)}),
    ...Object.values(options?.mergeTags || {}).map(parameter=>React.createElement('button',{key:parameter.value,type:'button',onClick:()=>{
      const {selectionStart,selectionEnd}=input.current
      setBody(body.slice(0,selectionStart)+parameter.value+body.slice(selectionEnd))
    }},'Merge Tags › '+parameter.name)))
})`
const {outputFiles} = await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';import Marketing from './src/pages/Marketing';import {recordBatchResults} from './src/domain/campaigns';globalThis.qaRecordCampaignResults=recordBatchResults;createRoot(document.getElementById('root')).render(<BrowserRouter><Marketing/></BrowserRouter>)`,resolveDir:process.cwd(),loader:'jsx'},
  platform:'browser',format:'iife',bundle:true,write:false,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"','import.meta.env':'{"VITE_FIREBASE_PROJECT_ID":"crystocraft-newsletter-stage"}'},
  plugins:[{ name:'local-services',setup(b) {
    b.onResolve({filter:/(^|\/)firebase(\.js)?$/},a => a.path.startsWith('.') ? { path:'firebase',namespace:'fixture' } : undefined)
    b.onResolve({filter:/^react-email-editor$/},()=>({path:'editor',namespace:'fixture'}))
    b.onResolve({filter:/\.\/Catalogues$|\.\/BlogGenerator$|\.\/FrontPageConfig$|\/DailyDrafts$/},()=>({path:'unused',namespace:'fixture'}))
    b.onResolve({filter:/^\.\.\/access$/},()=>({path:'access',namespace:'fixture'}))
    b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path === 'firebase' ? sdk : a.path === 'editor' ? editor : a.path === 'access' ? 'export const useRole=()=>"admin";export const useAccess=()=>({});export const useCan=()=>true;' : 'export default function(){return null}',resolveDir:process.cwd()}))
  }}]})
const mail = [], subscriberMail = [], inbox = 'confirm-ui@example.invalid'
const config = { origins:[wp], base:new URL(endpoint).origin, secret:'preview-only', apiKey:'fictional', confirmation:false, welcome:false, acceptsEmail: email => email.endsWith('@example.invalid') }
const handler = newsletterHandler({db,config,authorized:async r=>r.headers.get('authorization')==='Bearer fixture-review',
  reviewerFor:async r=>r.headers.get('authorization')==='Bearer fixture-review' ? 'mock-admin' : null,
  send:async bytes => {
    const payload = JSON.parse(bytes)
    assert.deepEqual(payload.to,[inbox])
    mail.push(payload)
    return {status:'sent',provider_id:'preview-message-' + mail.length}
  }})
let scheduleNow = Date.parse('2026-12-08T03:00:00Z')
const scheduleConfig = {...config,base:'https://portal.crystocraft.com',schedulingEnabled:true}
const mockCampaignFetch = async (url, init) => {
  assert.equal(url,'https://api.resend.com/emails/batch')
  const messages = JSON.parse(init.body)
  subscriberMail.push(...messages)
  return Response.json({data:messages.map((_,i)=>({id:'mock-campaign-'+i}))})
}
const scheduleHandler = newsletterHandler({db,
  config:scheduleConfig,now:()=>scheduleNow,
  reviewerFor:async r=>r.headers.get('authorization')==='Bearer fixture-review' ? 'mock-admin' : null,
  batchFetch:mockCampaignFetch})
await db.doc('users/mock-admin').set({role:'admin'})
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true,args:['--disable-background-networking']})
let requests = 0, failNext = false, archiveGate
try {
  const ctx = await browser.newContext()
  await ctx.grantPermissions(['local-network-access'], {origin:oc})
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e=>{errors.push(e.message);console.error('Preview error:',e.message)})
  page.on('console', msg=>{if (msg.text().includes('Firestore')) console.error(msg.text().slice(0,450))})
  await ctx.route('**/*', async route => {
    const r=route.request(), u=new URL(r.url())
    if (u.origin === oc && (u.pathname.startsWith('/google.firestore.v1.Firestore/') ||
      u.pathname.startsWith('/v1/projects/' + projectId + '/databases/(default)/documents:'))) return route.continue()
    if (u.origin === wp && r.isNavigationRequest()) return route.fulfill({contentType:'text/html',body:await website(u.pathname)})
    if (u.href === endpoint || ['/api/newsletter-review','/api/newsletter-confirm','/api/newsletter-unsubscribe','/api/newsletter-schedule','/api/newsletter-batches','/api/campaign-tracking'].includes(u.pathname)) {
      if (u.href === endpoint && r.method()==='POST') {
        requests++
        if (failNext) { failNext=false; return route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':wp},body:'{"ok":true}'}) }
      }
      if (archiveGate && u.pathname === '/api/newsletter-batches' && r.method() === 'POST' &&
          r.postDataJSON()?.action === 'archive') await archiveGate
      const headers = await r.allHeaders()
      const selectedHandler = ['/api/newsletter-schedule','/api/newsletter-batches','/api/campaign-tracking'].includes(u.pathname) ? scheduleHandler : handler
      const response = await selectedHandler(new Request(u.href,{method:r.method(),headers,body:r.postData() ?? undefined}))
      return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
    }
    if (u.origin === oc && u.pathname === '/marketing') return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><div id="root"></div><script src="/qa.js"></script>'})
    if (u.origin === oc && u.pathname === '/qa.js') return route.fulfill({contentType:'text/javascript',body:outputFiles.find(f=>f.path.endsWith('.js'))?.text || outputFiles[0].text})
    assert.ok(['GET','HEAD'].includes(r.method()),'unexpected outbound request: '+r.method()+' '+u.origin+u.pathname)
    return route.abort()
  })
  for (const [i,lang] of Object.keys(copy).entries()) {
    const size = i % 2 === 0 ? {width:390,height:844} : {width:1280,height:800}
    await page.setViewportSize(size)
    await page.goto(wp + (lang==='en' ? '/' : '/'+lang+'/'))
    assert.equal(await page.locator('form[action*="list-manage"]').count(),0)
    for (const source of ['footer','popup']) {
      if (source==='popup') {
        const launcher = page.getByRole('button', { name: copy[lang].title, exact: true })
        // The storefront's Elementor category link can cover this corner on mobile.
        if (size.width === 390) {
          const reachable = await launcher.evaluate(button => {
            const box = button.getBoundingClientRect()
            const link = document.createElement('a')
            link.href = '#category'
            link.style.cssText = `position:fixed;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;z-index:9999`
            document.body.append(link)
            return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === button
          })
          assert.ok(reachable, 'mobile newsletter launcher must receive taps above the Elementor category link')
        }
        await launcher.click()
      }
      const form = page.locator(source==='popup' ? '#cc-news-dialog form' : '[data-cc-newsletter-footer] form')
      const email = lang + '-' + source + '@example.invalid'
      await form.locator('[name=email]').fill(email)
      assert.equal(await form.locator('a').getAttribute('href'),'https://www.crystocraft.com'+copy[lang].privacyPath)
      const start = requests
      failNext = true
      await form.locator('[type=submit]').click()
      await form.getByRole('status').filter({hasText:copy[lang].error}).waitFor()
      assert.equal((await db.doc('website_newsletter/'+email).get()).exists,false)
      await form.locator('[type=submit]').click()
      await form.getByRole('status').filter({hasText:copy[lang].received}).waitFor()
      assert.equal(requests-start,2)
      const saved=(await db.doc('website_newsletter/'+email).get()).data()
      assert.equal(saved.evidence.source,source); assert.equal(saved.evidence.wording,copy[lang].consent)
      assert.equal(saved.status,'pending')
      if (source==='popup') await page.keyboard.press('Escape')
    }
    console.log('PASS preview',lang,size.width,'footer and popup failure, retry, one request per click, recorded consent')
  }
  for (const path of ['/checkout/','/contact/','/wholesale/']) {
    await page.goto(wp+path)
    assert.equal(await page.locator('#cc-news-dialog,.cc-news-launch').count(),0)
    assert.equal(await page.locator('form#order').count(),1)
  }
  assert.equal(mail.length,0)
  config.confirmation = true; config.welcome = true
  await page.goto(wp+'/')
  const signup = page.locator('[data-cc-newsletter-footer] form')
  await signup.locator('[name=email]').fill(inbox)
  await signup.locator('[type=submit]').click()
  await signup.getByText(copy.en.received).waitFor()
  const confirmation = new JSDOM(mail[0].html).window.document.querySelector('a').href
  await page.goto(confirmation)
  assert.equal((await db.doc('website_newsletter/'+inbox).get()).get('status'),'pending')
  await page.getByRole('button',{name:copy.en.confirm}).click()
  await page.getByRole('heading',{name:copy.en.confirmed}).waitFor()
  assert.equal(mail.length,2)
  const opts = new JSDOM(mail[1].html).window.document.querySelector('a[href*="newsletter-unsubscribe"]').href
  await page.goto(opts)
  await page.getByRole('button',{name:copy.en.unsubscribe}).click()
  await page.getByRole('heading',{name:copy.en.stopped}).waitFor()
  assert.equal((await db.doc('website_newsletter/'+inbox).get()).get('status'),'unsubscribed')
  config.confirmation = false; config.welcome = false
  console.log('PASS fictional inbox confirmation, welcome, and unsubscribe links through Chrome')
  config.formOptIn = true
  const legacy = 'older-signup@example.invalid'
  await db.doc('marketing_contacts/' + legacy).set({
    email: legacy, audiences: ['website'], status: 'subscribed', emailable: true, source_import: 'wordpress_signup', tags:['winter-preview-tag','trade-catalogue'],
  })
  const singleOptIn = 'single-opt-in@example.invalid'
  await page.goto(wp+'/')
  await signup.locator('[name=email]').fill(singleOptIn)
  await signup.locator('[type=submit]').click()
  await signup.getByText(copy.en.received).waitFor()
  assert.equal((await db.doc('website_newsletter/' + singleOptIn).get()).get('status'), 'documented')

  await page.setViewportSize({width: 1280, height: 800})
  await page.goto(oc+'/marketing?tab=contacts')
  await page.getByRole('button', {name: /^B2C/}).click()
  await page.locator('select').filter({has: page.locator('option[value="website"]')}).selectOption('website')
  await page.getByRole('row').filter({hasText: legacy}).getByText('Signed up', {exact: true}).waitFor()
  assert.equal(await page.getByText('Campaign consent review').count(), 0)
  assert.equal((await db.doc('website_newsletter/' + legacy).get()).exists, false)

  await page.getByText('Website newsletter subscriptions',{exact:true}).click()
  await page.getByText(singleOptIn + ' · Subscribed',{exact:true}).waitFor()
  await page.getByText(inbox + ' · Unsubscribed',{exact:true}).waitFor()
  await page.getByText('en-footer@example.invalid · Pending',{exact:true}).click()
  await page.locator('details[open] > dl').getByText(copy.en.consent,{exact:false}).waitFor()
  await page.setViewportSize({width: 375, height: 812})
  await page.getByText(singleOptIn + ' · Subscribed',{exact:true}).waitFor({state: 'visible'})
  assert.equal(mail.length, 2)
  console.log('PASS OC signup labels at desktop and mobile, pending and unsubscribe status, and zero single-opt-in emails')
  await page.setViewportSize({width: 1280, height: 800})
  await db.doc('marketing_contacts/' + singleOptIn).set({
    email: singleOptIn, first_name: 'Opted-in prospect', status:'subscribed', audiences:['website'],
  })
  await db.doc('customers/subscribed-fixture').set({company_name:'Opted-in customer', contacts:[{email:singleOptIn}]})
  await db.doc('customers/no-permission-fixture').set({
    company_name:'No-consent customer', contacts:[{email:'unconsented@example.invalid'}],
  })
  await page.getByRole('button',{name:'Campaigns',exact:true}).click()
  await page.getByRole('button',{name:'New newsletter',exact:true}).click()
  await page.getByText('Other campaign tools',{exact:true}).click()
  await page.getByText('Find a tag',{exact:true}).click()
  assert.equal(await page.getByRole('button',{name:'winter-preview-tag',exact:true}).count(),0)
  await page.getByLabel('Search tags').fill('winter')
  await page.getByRole('button',{name:'winter-preview-tag',exact:true}).click()
  await page.getByText('Tag — winter-preview-tag',{exact:true}).waitFor()
  assert.equal(await page.getByRole('button',{name:'trade-catalogue',exact:true}).count(),0)
  await page.getByText('Other campaign tools',{exact:true}).click()
  const beforePreview = mail.length
  await page.getByRole('button',{name:'Automatic welcomes',exact:true}).click()
  const automatic = page.locator('section').filter({has:page.getByRole('heading',{name:'Automatic signup email',exact:true})})
  assert.equal(await automatic.getByRole('button').count(),1)
  await automatic.getByRole('button',{name:'Preview welcome email',exact:true}).click()
  const frame = page.frameLocator('iframe[title="Newsletter email preview"]')
  for (const lang of Object.keys(copy)) {
    await page.getByLabel('Preview language').selectOption(lang)
    const expected = renderNewsletterEmail('welcome',lang)
    await frame.getByRole('heading',{name:expected.subject,exact:true}).waitFor()
    assert.equal(await page.locator('iframe[title="Newsletter email preview"]').getAttribute('srcdoc'),expected.html)
    assert.equal(await frame.locator('a[href]').count(),0)
    await page.getByText('Plain-text version',{exact:true}).click()
    assert.equal(await page.locator('details[open] pre').innerText(),expected.text)
    await page.getByText('Plain-text version',{exact:true}).click()
  }
  assert.equal(mail.length,beforePreview)
  await automatic.getByRole('button',{name:'Preview welcome email',exact:true}).click()

  await page.getByRole('button',{name:'New newsletter',exact:true}).click()
  const editorPanel = page.locator('section').filter({has:page.getByRole('heading',{name:'Newsletter editor',exact:true})})
  await editorPanel.getByLabel('Draft name').fill('Introduction fixture')
  await editorPanel.getByLabel('Subject',{exact:true}).fill('Introduction fixture')
  const message = 'An introduction for a new prospect.'
  const design = editorPanel.getByLabel('Email design text')
  await design.fill(message)
  page.once('dialog',dialog=>dialog.accept('Prospect template fixture'))
  await editorPanel.getByRole('button',{name:'Save as new template',exact:true}).click()
  await editorPanel.getByRole('option',{name:'Prospect template fixture',exact:true}).waitFor({state:'attached'})
  const templates = await db.collection('campaign_templates').get()
  assert.equal(templates.size,1)
  assert.equal(templates.docs[0].get('design.fixtureText'),message)
  assert.equal((await db.collection('marketing_campaigns').get()).size,0)
  await design.fill('Unstored revision')
  await editorPanel.getByLabel('Template',{exact:true}).selectOption(templates.docs[0].id)
  assert.equal(await design.inputValue(),message)

  await editorPanel.getByRole('button',{name:'Save newsletter draft',exact:true}).click()
  const open = editorPanel.getByRole('link',{name:'Open saved newsletter draft',exact:true})
  await open.waitFor()
  await open.click()
  await page.frameLocator('iframe[title="Newsletter draft preview"]').getByText(message,{exact:true}).waitFor()
  assert.equal(await page.getByRole('button',{name:/Send next batch|Nothing left to send/}).count(),0)
  const drafts = await db.collection('marketing_campaigns').get()
  assert.equal(drafts.size,1); assert.equal(drafts.docs[0].get('status'),'draft')
  assert.equal(drafts.docs[0].get('segment.source'),'newsletter')
  await page.getByRole('button',{name:/^Send to \d+ subscribers?$/}).waitFor()
  assert.equal(subscriberMail.length,0)
  await page.getByRole('button',{name:'Contacts',exact:true}).click()
  await page.getByRole('row').filter({hasText:singleOptIn}).getByRole('checkbox').check()
  await page.getByRole('button',{name:'Draft newsletter',exact:true}).click()
  await page.getByRole('status').filter({hasText:'1 contact selected from Contacts.'}).waitFor()
  const card = page.locator('details.card').filter({has:page.getByText('Introduction fixture',{exact:true})})
  await card.locator('summary').first().click()
  await card.getByRole('button',{name:'Send to 1 selected subscriber',exact:true}).waitFor()
  assert.equal(subscriberMail.length,0)
  await page.setViewportSize({width:375,height:812})
  const draftRef = drafts.docs[0].ref
  const editedCard = page.locator('#draft-' + draftRef.id)
  await editedCard.getByRole('button',{name:'Edit',exact:true}).click()
  const editForm = editedCard.getByRole('form',{name:'Edit newsletter draft'})
  const saveEdit = editForm.getByRole('button',{name:'Save changes'}).and(editForm.locator('button:enabled'))
  await saveEdit.waitFor()
  assert.equal(await editForm.getByLabel('Email design text').inputValue(),message)
  await editForm.getByLabel('Draft name').fill('Revised introduction')
  await editForm.getByLabel('Subject',{exact:true}).fill('Updated subject')
  await editForm.getByLabel('Email design text').fill('Updated newsletter body.')
  await editForm.getByRole('button',{name:'Save changes'}).click()
  await editedCard.frameLocator('iframe').getByText('Updated newsletter body.',{exact:true}).waitFor()
  assert.equal((await db.collection('marketing_campaigns').get()).size,1)
  const revised = (await draftRef.get()).data()
  assert.equal(revised.name,'Revised introduction')
  assert.equal(revised.subject,'Updated subject')
  assert.equal(revised.bodyText,'Updated newsletter body.')
  assert.equal(revised.design.fixtureText,'Updated newsletter body.')
  assert.equal(revised.status,'draft')
  assert.equal(revised.segment.source,'newsletter')
  assert.deepEqual(revised.sent,{})
  assert(revised.created_at.isEqual(drafts.docs[0].get('created_at')))

  await editedCard.getByRole('button',{name:'Edit',exact:true}).click()
  await saveEdit.waitFor()
  assert.equal(await editForm.getByLabel('Email design text').inputValue(),'Updated newsletter body.')
  await editForm.getByLabel('Subject',{exact:true}).fill('Stale attempted revision')
  await draftRef.update({subject:'Concurrent change',updated_at:new Date()})
  await editForm.getByRole('button',{name:'Save changes'}).click()
  await editForm.getByRole('alert').filter({hasText:'This draft changed'}).waitFor()
  assert.equal(await editForm.getByLabel('Subject',{exact:true}).inputValue(),'Stale attempted revision')
  assert.equal((await draftRef.get()).get('subject'),'Concurrent change')
  await editForm.getByRole('button',{name:'Cancel',exact:true}).click()

  const htmlRef = db.doc('marketing_campaigns/html-only-fixture')
  const oldHtml = '<!doctype html><html><body><h1>Original HTML newsletter</h1></body></html>'
  await htmlRef.set({
    name:'HTML newsletter fixture', subject:'Legacy HTML', preheader:'Kept preheader', design:null, bodyHtml:oldHtml,
    created_at:new Date(), status:'draft', segment:{source:'newsletter'}, sent:{}, failed:{},
  })
  await page.reload()
  const htmlCard = page.locator('#draft-' + htmlRef.id)
  await htmlCard.getByText('HTML newsletter fixture',{exact:true}).click()
  await htmlCard.getByRole('button',{name:'Edit',exact:true}).click()
  assert.equal(await htmlCard.getByLabel('Email HTML').inputValue(),oldHtml)
  const newHtml = oldHtml.replace('Original HTML newsletter','Updated HTML newsletter')
  await htmlCard.getByLabel('Email HTML').fill(newHtml)
  await htmlCard.getByRole('button',{name:'Save changes'}).click()
  await htmlCard.frameLocator('iframe').getByRole('heading',{name:'Updated HTML newsletter'}).waitFor()
  const htmlDraft = (await htmlRef.get()).data()
  assert.equal(htmlDraft.bodyHtml,newHtml)
  assert.equal(htmlDraft.bodyText,'Updated HTML newsletter')
  assert.equal(htmlDraft.design,null)
  assert.equal(htmlDraft.preheader,'Kept preheader')

  const confirmRemove = page.getByRole('dialog',{name:'Confirm action'})
  await htmlCard.getByRole('button',{name:'Remove',exact:true}).click()
  await confirmRemove.getByRole('button',{name:'Cancel',exact:true}).click()
  assert((await htmlRef.get()).exists)
  await htmlCard.getByRole('button',{name:'Remove',exact:true}).click()
  await confirmRemove.getByRole('button',{name:'Remove draft',exact:true}).click()
  await htmlCard.waitFor({state:'detached'})
  assert(!(await htmlRef.get()).exists)

  // An already-open draft can become scheduled before the user confirms.
  await editedCard.getByText('Revised introduction',{exact:true}).click()
  await editedCard.getByRole('button',{name:'Remove',exact:true}).click()
  await draftRef.update({status:'scheduled'})
  await confirmRemove.getByRole('button',{name:'Remove draft',exact:true}).click()
  await editedCard.getByRole('alert').filter({hasText:'no longer available to change'}).waitFor()
  assert.equal((await draftRef.get()).get('status'),'scheduled')
  await draftRef.update({status:'draft'})
  assert.equal(subscriberMail.length,0)
  const testPeople = [
    ['ricky@example.invalid','Ricky, Wai-Kei','Kwok'],
    ['doris@example.invalid','Doris',''],
    ['karman@example.invalid','Karman','Chan'],
  ]
  await Promise.all(testPeople.map(([email,first,last])=>db.doc('marketing_contacts/'+email).set({
    email,first_name:first,last_name:last,status:'subscribed',audiences:['trade'],
  })))
  await page.reload()
  await editedCard.locator('summary').click()
  await editedCard.getByLabel('Audience',{exact:true}).selectOption('marketing')
  await editedCard.getByRole('button',{name:'Choose people',exact:true}).click()
  for (const [search,name] of [['Ricky Kwok','Ricky, Wai-Kei Kwok'],['Doris','Doris'],['Karman Chan','Karman Chan']]) {
    await editedCard.getByLabel('Find people by name or email').fill(search)
    await editedCard.getByRole('button',{name,exact:true}).click()
  }
  await editedCard.getByRole('button',{name:'Send to 3 selected subscribers',exact:true}).waitFor()
  await editedCard.getByLabel('Audience',{exact:true}).selectOption('website')
  await editedCard.getByRole('button',{name:'No subscribed recipients',exact:true}).waitFor()
  await editedCard.getByLabel('Audience',{exact:true}).selectOption('marketing')
  await editedCard.getByRole('button',{name:'Send to 3 selected subscribers',exact:true}).click()
  const sentCard = page.getByRole('listitem').filter({has:page.getByText('Revised introduction',{exact:true})})
  await sentCard.getByText('3 sent',{exact:true}).waitFor()
  assert.deepEqual(subscriberMail.map(mail=>mail.to[0]).sort(),testPeople.map(row=>row[0]).sort())
  for (const captured of subscriberMail) {
    assert.match(captured.text,/Updated newsletter body/)
    assert.match(captured.headers['List-Unsubscribe'],/newsletter-unsubscribe/)
  }
  console.log('PASS saved newsletter edit/reopen in both formats, concurrent changes and confirmed removal')
  await db.doc('marketing_campaigns/older-results').set({
    name: 'Older newsletter history', created_at: new Date(), status:'completed', segment:{all:true},
    sent:{
      [legacy.split('.')[0]]:{invalid:'2026-12-06T23:40:00Z'},
      'daytime@example.invalid':'2026-12-07T07:00:00+08:00',
      'evening@example.invalid':'2026-12-07T00:10:00Z',
      'undated@example.invalid':'unknown',
    },
    failed:{'other-mail@example.invalid':'Failed at provider'},
  })
  await page.reload()
  await page.getByRole('button',{name:'Automatic welcomes',exact:true}).click()
  const automaticHistory = page.locator('section').filter({has:page.getByRole('heading',{name:'Automatic welcomes',exact:true})})
  await automaticHistory.getByRole('listitem').filter({hasText:inbox}).getByText(/^Sent · /).waitFor()
  assert.equal(await page.getByText('Older newsletter history',{exact:true}).count(),0)
  await page.getByRole('button',{name:'Send tracker',exact:true}).click()
  assert.equal(await automaticHistory.count(),0)
  const earlier = page.getByRole('listitem').filter({has:page.getByText('Older newsletter history',{exact:true})})
  await earlier.getByRole('button',{name:/Older newsletter history/}).click()
  await earlier.getByRole('row').filter({hasText:legacy}).getByRole('cell',{name:'Sent',exact:true}).waitFor()
  await earlier.getByRole('row').filter({hasText:'other-mail@example.invalid'}).getByText('Failed',{exact:true}).waitFor()
  const earlierEmails = await earlier.getByRole('table',{name:'Recipient history'}).locator('tbody tr td:nth-child(3)').allTextContents()
  assert.deepEqual(earlierEmails.slice(0,3),['evening@example.invalid',legacy,'daytime@example.invalid'])
  assert.deepEqual(new Set(earlierEmails.slice(3)),new Set(['undated@example.invalid','other-mail@example.invalid']))
  const dotted = 'test.duplicate@example.invalid'
  await page.evaluate(address => globalThis.qaRecordCampaignResults('older-results',[{id:address,ok:true}]),dotted)
  const recorded = (await db.doc('marketing_campaigns/older-results').get()).get('sent')
  assert.match(recorded[dotted],/^20/)
  assert.equal(recorded[dotted.split('.')[0]],undefined)
  assert.equal((await db.collection('customers').get()).size,2)
  assert.ok((await db.collection('outreach_drafts').get()).empty)
  const dummyContacts = [
    {id:'chosen-compound',email:'compound@example.invalid',first_name:'Shao Chu',last_name:'Shi'},
    {id:'shop@example.invalid',email:'shop@example.invalid',first_name:'Christa',last_name:'Sommer',company:'Fictional Music Shop'},
    {id:'sales@example.invalid',email:'sales@example.invalid',first_name:'Sophie',last_name:'Store',company:'Fictional Trading',role_address:true},
    {id:'ambiguous@example.invalid',email:'ambiguous@example.invalid',first_name:'Shao Chu Shi'},
    {id:'soon-bounced@example.invalid',email:'soon-bounced@example.invalid',first_name:'Brian'},
    {id:'remove-from-batch@example.invalid',email:'remove-from-batch@example.invalid',first_name:'Reggie'},
  ]
  await Promise.all(dummyContacts.map(person => db.doc('marketing_contacts/' + person.id).set({
    ...person,status:'subscribed',audiences:['trade'],
  })))
  await db.doc('marketing_contacts/compound@example.invalid').set({
    email:'compound@example.invalid',first_name:'Alternate',last_name:'Contact',status:'subscribed',audiences:['trade'],
  })
  await db.doc('website_newsletter/blank-name@example.invalid').set({email:'blank-name@example.invalid',status:'subscribed'})

  await page.setViewportSize({width:1280,height:850})
  await page.goto(oc + '/marketing?tab=campaigns')
  await page.getByRole('button',{name:'New newsletter',exact:true}).click()
  const compose = page.locator('section').filter({has:page.getByRole('heading',{name:'Newsletter editor',exact:true})})
  await compose.getByLabel('Draft name').fill('Batch source fixture')
  await compose.getByLabel('Subject',{exact:true}).fill('Snapshot subject')
  const sourceEditor = compose.getByLabel('Email design text')
  await sourceEditor.fill(', from the reviewed template.')
  await sourceEditor.evaluate(field => field.setSelectionRange(0, 0))
  await compose.getByRole('button',{name:'Merge Tags › Salutation',exact:true}).click()
  assert.equal(await sourceEditor.inputValue(),'{{salutation}}, from the reviewed template.')
  page.once('dialog',dialog=>dialog.accept('Personalization fixture template'))
  await compose.getByRole('button',{name:'Save as new template',exact:true}).click()
  await compose.getByRole('option',{name:'Personalization fixture template',exact:true}).waitFor({state:'attached'})
  const template = (await db.collection('campaign_templates').where('name','==','Personalization fixture template').get()).docs[0]
  assert.equal(template.get('design.fixtureText'),'{{salutation}}, from the reviewed template.')
  await compose.getByLabel('Template',{exact:true}).selectOption(template.id)
  await compose.getByRole('button',{name:'Save newsletter draft',exact:true}).click()
  await compose.getByRole('link',{name:'Open saved newsletter draft',exact:true}).click()
  const sourceCard = page.locator('details').filter({has:page.getByText('Batch source fixture',{exact:true})})
  await sourceCard.getByRole('button',{name:'Choose people',exact:true}).click()
  for (const [value, button] of [['compound@example.invalid','Shao Chu Shi'],['shop@example.invalid','Christa Sommer'],['sales@example.invalid','Sophie Store'],
      ['ambiguous@example.invalid','Shao Chu Shi'],['Brian','Brian'],['Reggie','Reggie']]) {
    await sourceCard.getByLabel('Find people by name or email').fill(value)
    await sourceCard.getByRole('button',{name:button,exact:true}).click()
  }
  const schedulesBefore = (await db.collection('newsletter_schedules').get()).size
  const mailBefore = subscriberMail.length
  await sourceCard.getByRole('button',{name:'Save batch',exact:true}).click()
  await sourceCard.getByLabel('Batch name').fill('Reviewed prospects fixture')
  await sourceCard.getByRole('button',{name:'Save batch',exact:true}).click()
  await page.getByText('Reviewed prospects fixture',{exact:true}).waitFor()
  const batch = (await db.collection('newsletter_batches').where('name','==','Reviewed prospects fixture').get()).docs[0]
  const batchCard = page.locator('#batch-' + batch.id)
  await batchCard.getByLabel('Preview for').waitFor()
  assert.equal((await db.collection('newsletter_schedules').get()).size,schedulesBefore)
  assert.equal(subscriberMail.length,mailBefore)
  assert.deepEqual(batch.get('recipients').map(row=>row.id),dummyContacts.map(row=>row.id))
  assert.equal(batch.get('status'),'draft')
  const batchEdit = batchCard.getByRole('form',{name:'Edit saved batch',exact:true})
  const assigned = batchEdit.getByRole('checkbox',{name:'Use Dear Christa for this shared address'})
  const preview = batchCard.frameLocator('iframe[title="Saved batch preview"]')
  await template.ref.update({subject:'A newer reusable subject',design:{fixtureText:'Edited reusable template'}})
  await db.doc('marketing_campaigns/' + batch.get('draftId')).update({subject:'A newer newsletter draft'})
  await page.reload()
  await batchCard.locator('summary').getByText('Reviewed prospects fixture',{exact:true}).click()
  await batchCard.getByText('Subject · Snapshot subject',{exact:true}).waitFor()
  await batchCard.getByRole('button',{name:'Edit batch',exact:true}).evaluate(button=>button.scrollIntoView({block:'center'}))
  await batchCard.getByRole('button',{name:'Edit batch',exact:true}).click()
  await batchEdit.getByLabel('Batch name').fill('Edited prospects fixture')
  await batchEdit.getByLabel('Subject',{exact:true}).fill('Edited batch subject')
  const htmlField = batchEdit.getByLabel('Email HTML')
  await htmlField.fill('<html><body><p>, from the edited batch.</p></body></html>')
  await htmlField.evaluate(field => {
    const start = field.value.indexOf(',')
    field.setSelectionRange(start,start)
  })
  await batchEdit.getByRole('button',{name:'Insert salutation',exact:true}).click()
  assert.match(await htmlField.inputValue(),/\{\{salutation\}\}, from the edited batch/)
  assert.equal(await batchEdit.getByRole('checkbox',{name:/Dear Sophie/}).count(),0)
  await assigned.check()
  await batchEdit.getByRole('button',{name:'Remove remove-from-batch@example.invalid'}).click()
  await batchEdit.getByLabel('Add from').selectOption('website')
  await batchEdit.getByLabel('Find website signup by email').fill('blank-name@example.invalid')
  await batchEdit.getByRole('button',{name:'Add blank-name@example.invalid',exact:true}).click()
  await batchEdit.getByRole('button',{name:'Save changes',exact:true}).click()
  await batchCard.getByText('Subject · Edited batch subject',{exact:true}).waitFor()

  const identityAndOverride = rows => rows.map(({id,email,source,assignedName})=>({id,email,source,assignedName}))
  const savedRecipients = (await batch.ref.get()).get('recipients')
  const savedSelection = identityAndOverride(savedRecipients)
  // Model an unsent batch saved before compound given names were supported.
  await batch.ref.update({recipients:savedRecipients.map(row =>
    row.id === 'chosen-compound' ? {...row,firstName:'Hi'} : row)})
  await page.reload()
  await batchCard.locator('summary').getByText('Edited prospects fixture',{exact:true}).click()
  await batchCard.getByLabel('Preview for').selectOption('compound@example.invalid')
  await preview.getByText('Hi, from the edited batch.',{exact:true}).waitFor()
  await batchCard.getByRole('button',{name:'Edit batch',exact:true}).evaluate(button=>button.scrollIntoView({block:'center'}))
  await batchCard.getByRole('button',{name:'Edit batch',exact:true}).click()
  assert.equal(await assigned.isChecked(),true)
  await batchEdit.getByRole('button',{name:'Save changes',exact:true}).click()
  await batchCard.getByLabel('Preview for').waitFor()
  await page.reload()
  await batchCard.locator('summary').getByText('Edited prospects fixture',{exact:true}).click()
  for (const [email, greeting] of [['compound@example.invalid','Dear Shao Chu'], ['shop@example.invalid','Dear Christa'],
      ['sales@example.invalid','Hi'], ['ambiguous@example.invalid','Hi'], ['blank-name@example.invalid','Hi']]) {
    await batchCard.getByLabel('Preview for').selectOption(email)
    await preview.getByText(greeting + ', from the edited batch.',{exact:true}).waitFor()
  }
  assert.deepEqual(identityAndOverride((await batch.ref.get()).get('recipients')),savedSelection)
  assert.equal(subscriberMail.length,mailBefore)
  assert.equal((await db.collection('newsletter_schedules').get()).size,schedulesBefore)
  assert.equal((await template.ref.get()).get('subject'),'A newer reusable subject')

  const reviewedContacts = (await batch.ref.get()).get('recipients')
  const compoundContact = db.doc('marketing_contacts/chosen-compound')
  const originalContact = (await compoundContact.get()).data()
  const batchViewport = page.viewportSize()
  await page.setViewportSize({width:375,height:812})
  await batchCard.getByRole('button',{name:'Edit batch',exact:true}).evaluate(button=>button.scrollIntoView({block:'center'}))
  await batchCard.getByRole('button',{name:'Edit batch',exact:true}).click()
  const openCustomGreeting = batchEdit.getByRole('listitem').filter({hasText:'compound@example.invalid'})
    .getByText('Custom greeting',{exact:true})
  await openCustomGreeting.evaluate(button=>button.scrollIntoView({block:'center'}))
  await openCustomGreeting.click()
  const customField = batchEdit.getByRole('textbox',{name:'Custom greeting for compound@example.invalid'})
  await customField.fill('Dear Mr. Shi,')
  const fieldBounds = await customField.boundingBox()
  assert.ok(fieldBounds.x >= 0 && fieldBounds.x + fieldBounds.width <= 375)
  await batchEdit.getByRole('button',{name:'Save changes',exact:true}).click()
  await batchCard.getByLabel('Preview for').waitFor()
  await page.setViewportSize(batchViewport)
  await page.reload()
  await batchCard.locator('summary').getByText('Edited prospects fixture',{exact:true}).click()
  await batchCard.getByLabel('Preview for').selectOption('compound@example.invalid')
  await preview.getByText('Dear Mr. Shi, from the edited batch.',{exact:true}).waitFor()
  await batchCard.getByLabel('Preview for').selectOption('shop@example.invalid')
  await preview.getByText('Dear Christa, from the edited batch.',{exact:true}).waitFor()
  assert.deepEqual((await batch.ref.get()).get('recipients'),reviewedContacts.map(row =>
    row.id === 'chosen-compound' ? {...row,salutationOverride:'Dear Mr. Shi,'} : row))
  assert.deepEqual((await compoundContact.get()).data(),originalContact)
  assert.equal(subscriberMail.length,mailBefore)
  assert.equal((await db.collection('newsletter_schedules').get()).size,schedulesBefore)

  const batchViews = page.getByRole('group',{name:'Saved batch views'})
  const clickInView = async locator => {
    await locator.evaluate(element=>element.scrollIntoView({block:'center'}))
    await locator.click()
  }
  const archiveButton = batchCard.getByRole('button',{name:'Archive batch',exact:true})
  const restoreButton = batchCard.getByRole('button',{name:'Restore batch',exact:true})
  const openEditedBatch = () => batchCard.locator('summary').getByText('Edited prospects fixture',{exact:true}).click()
  const beforeArchive = (await batch.ref.get()).data()
  await page.setViewportSize({width:375,height:812})
  const archiveBounds = await archiveButton.boundingBox()
  assert.ok(archiveBounds.x >= 0 && archiveBounds.x + archiveBounds.width <= 375)
  let releaseArchive
  archiveGate = new Promise(resolve=>{ releaseArchive = resolve })
  await clickInView(archiveButton)
  await batchViews.getByRole('button',{name:'Archived',exact:true}).click()
  try {
    await page.getByText('No archived batches.',{exact:true}).waitFor()
  } finally {
    archiveGate = null
    releaseArchive()
  }
  await page.getByText('Batch moved to Archived.',{exact:true}).waitFor()
  await batchCard.waitFor()
  await page.reload()
  await page.getByText('No saved batches yet.',{exact:true}).waitFor()
  await batchViews.getByRole('button',{name:'Archived',exact:true}).click()
  await openEditedBatch()
  await restoreButton.waitFor()
  assert.equal(await batchCard.getByRole('button',{name:/Edit batch|Send batch now|Schedule batch/}).count(),0)
  await batchCard.getByLabel('Preview for').selectOption('compound@example.invalid')
  await preview.getByText('Dear Mr. Shi, from the edited batch.',{exact:true}).waitFor()
  await clickInView(restoreButton)
  await page.getByText('Batch restored.',{exact:true}).waitFor()
  await batchCard.waitFor({state:'detached'})
  await page.setViewportSize(batchViewport)
  await batchViews.getByRole('button',{name:'Saved',exact:true}).click()
  await openEditedBatch()
  await batchCard.getByRole('button',{name:'Edit batch',exact:true}).waitFor()
  const afterRestore = (await batch.ref.get()).data()
  assert.equal(afterRestore.archived,false)
  assert.deepEqual(afterRestore.recipients,beforeArchive.recipients)
  assert.equal(afterRestore.bodyHtml,beforeArchive.bodyHtml)
  assert.equal(subscriberMail.length,mailBefore)
  assert.equal((await db.collection('newsletter_schedules').get()).size,schedulesBefore)

  await db.doc('marketing_contacts/soon-bounced@example.invalid').update({status:'bounced'})
  await db.doc('website_newsletter/soon-bounced@example.invalid').set({email:'soon-bounced@example.invalid',status:'subscribed'})
  await batchCard.getByRole('button',{name:'Schedule batch',exact:true}).click()
  const localTime = new Date(scheduleNow + 9*3600000).toISOString().slice(0,16)
  await batchCard.getByLabel('Send date and time (Hong Kong)').fill(localTime)
  await batchCard.getByRole('button',{name:'Confirm scheduled send',exact:true}).click()
  await batchCard.getByRole('status').filter({hasText:'Scheduled · 0 sent · 6 pending'}).waitFor()
  assert.equal(await archiveButton.count(),0)
  assert.equal(subscriberMail.length,mailBefore)
  const schedule = await db.doc('newsletter_schedules/' + batch.id).get()
  assert.deepEqual(schedule.get('pending'),savedSelection.map(row=>row.email))
  assert.equal(schedule.get('recipientRefs')['compound@example.invalid'].salutationOverride,'Dear Mr. Shi,')
  assert.deepEqual(schedule.get('recipientRefs')['shop@example.invalid'].assignedName,
    savedSelection.find(row=>row.email==='shop@example.invalid').assignedName)
  scheduleNow = schedule.get('nextAt')
  await runNewsletterSchedule({db, id:batch.id, config:scheduleConfig, now:()=>scheduleNow, apiFetch:mockCampaignFetch})
  await page.reload()
  await batchCard.locator('summary').getByText('Edited prospects fixture',{exact:true}).click()
  await batchCard.getByRole('status').filter({hasText:'Completed · 5 sent · 0 pending · 1 skipped'}).waitFor()
  const personalized = subscriberMail.slice(mailBefore)
  assert.deepEqual(personalized.map(message=>message.to[0]),['compound','shop','sales','ambiguous','blank-name'].map(name=>name+'@example.invalid'))
  assert.deepEqual(personalized.map(message=>message.text.split(',')[0]),['Dear Mr. Shi','Dear Christa','Hi','Hi','Hi'])
  assert.ok(personalized.every(message=>!message.html.includes('{{salutation}}') && message.subject === 'Edited batch subject'))
  assert.match(personalized[0].html,/Dear Mr\. Shi, from the edited batch\./)
  assert.match(personalized[0].text,/^Dear Mr\. Shi, from the edited batch\./)
  await batchCard.getByLabel('Preview for').selectOption('compound@example.invalid')
  await preview.getByText('Dear Mr. Shi, from the edited batch.',{exact:true}).waitFor()
  const completed = (await schedule.ref.get()).data()
  await clickInView(archiveButton)
  await page.getByText('Batch moved to Archived.',{exact:true}).waitFor()
  await batchViews.getByRole('button',{name:'Archived',exact:true}).click()
  await openEditedBatch()
  await batchCard.getByRole('status').filter({hasText:'Completed · 5 sent · 0 pending · 1 skipped'}).waitFor()
  await batchCard.getByRole('list',{name:'Saved batch audience'}).getByText('Sent',{exact:true}).first().waitFor()
  assert.deepEqual((await schedule.ref.get()).data(),completed)
  assert.equal(subscriberMail.length,mailBefore+5)
  console.log('PASS mobile archive and restore, active schedule visibility, and archived preview and delivery history; no mail from archive actions')
  console.log('PASS saved audience and shared greeting survive refresh and custom greeting edits; mobile edit, preview, mock receipt and bounce skip verified')
  await page.getByRole('button',{name:'Saved batches',exact:true}).click()
  if (await sourceCard.getAttribute('open') === null) await clickInView(sourceCard.locator('summary'))
  await clickInView(sourceCard.getByRole('button',{name:'Choose people',exact:true}))
  for (const [query, label] of [['shop@example.invalid','Christa Sommer'],['compound@example.invalid','Shao Chu Shi'],
      ['soon-bounced@example.invalid','Brian'],['Reggie','Reggie'],['Sophie','Sophie Store']]) {
    await sourceCard.getByLabel('Find people by name or email').fill(query)
    await sourceCard.getByRole('button',{name:label,exact:true}).click()
  }
  await sourceCard.getByRole('button',{name:'Save batch',exact:true}).click()
  await sourceCard.getByLabel('Batch name').fill('Partial send tracker fixture')
  await sourceCard.getByRole('button',{name:'Save batch',exact:true}).click()
  const partial = page.locator('details.card').filter({has:page.getByText('Partial send tracker fixture',{exact:true})})
  await partial.getByRole('button',{name:'Schedule batch',exact:true}).click()
  const partialTime = new Date(scheduleNow + 32*3600000).toISOString().slice(0,16)
  await partial.getByLabel('Send date and time (Hong Kong)').fill(partialTime)
  await partial.getByRole('button',{name:'Confirm scheduled send',exact:true}).click()
  await partial.getByRole('status').filter({hasText:'Scheduled · 0 sent · 5 pending'}).waitFor()
  const partialId = (await db.collection('newsletter_batches').where('name','==','Partial send tracker fixture').get()).docs[0].id
  const partialJob = db.doc('newsletter_schedules/'+partialId)
  const partialTick = (await partialJob.get()).get('nextAt')
  const quota = instant=>db.doc('newsletter_send_quota/'+new Date(instant).toISOString().slice(0,10))
  await quota(partialTick).set({reserved:49,includesManualHistory:true})
  await runNewsletterSchedule({db,id:partialId,config:scheduleConfig,now:()=>partialTick,apiFetch:mockCampaignFetch})
  await page.goto(oc+'/marketing?tab=campaigns')
  const tracker = page.getByRole('listitem').filter({has:page.getByText('Partial send tracker fixture',{exact:true})})
  await tracker.getByText('1 sent · 3 scheduled · 1 skipped',{exact:true}).waitFor()
  const failureTick = (await partialJob.get()).get('nextAt')
  await quota(failureTick).set({reserved:49,includesManualHistory:true})
  let rejected = 0
  await runNewsletterSchedule({db,id:partialId,config:scheduleConfig,now:()=>failureTick,apiFetch:async(url,init)=>{
    assert.equal(url,'https://api.resend.com/emails/batch')
    assert.deepEqual(JSON.parse(init.body).map(row=>row.to[0]),['compound@example.invalid'])
    rejected++
    return Response.json({message:'Fixture rejected'},{status:422})
  }})
  assert.equal(rejected,1)
  for (let check=0;check<2;check++) {
    await page.reload()
    await page.getByRole('button',{name:'Needs attention',exact:true}).click()
    await tracker.getByText('1 sent · 2 scheduled · 1 skipped · 1 failed',{exact:true}).waitFor()
    await tracker.getByRole('button',{name:/Partial send tracker fixture/}).click()
    const history = tracker.getByRole('table',{name:'Recipient history'})
    const find = tracker.getByRole('searchbox',{name:'Search recipients by name, company or email'})
    await history.getByRole('cell',{name:'The mail provider rejected the batch.',exact:true}).waitFor()
    for (const [query,status] of [['Fictional Music Shop','Sent'],['Shao Chu','Failed'],['soon-bounced@example.invalid','Skipped'],['Reggie','Scheduled']]) {
      await find.fill(query)
      const row = history.locator('tbody tr')
      await row.getByRole('cell',{name:status,exact:true}).waitFor()
      assert.equal(await row.count(),1)
      if (status !== 'Scheduled') assert.notEqual(await row.getByRole('cell').nth(4).innerText(),'—')
    }
    await find.fill('')
    assert.equal(await history.locator('tbody tr').count(),5)
    await history.getByRole('cell',{name:'The address was suppressed by an opt-out, bounce or complaint.'}).waitFor()
  }
  console.log('PASS real Campaigns tracker with partial mock acceptance, queued recipients, suppression, rejection, recipient search and reload')
  assert.deepEqual(errors,[])
  console.log('PASS editor template save and reload, unsent draft, the Subscribers button and mock delivery; no Daily Drafts writes')
  console.log('PASS localized welcome preview and automatic/manual activity filtering; transaction pages remain isolated')
} finally { await browser.close(); await deleteApp(app) }
