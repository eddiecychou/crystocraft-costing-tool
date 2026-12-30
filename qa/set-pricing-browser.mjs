import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { createPortalEmulatorServer, localPortalEmulators } from './portal-browser-emulators.mjs'
import { createCustomerCatalogueHandler, loadCorporateCatalogue } from '../netlify/functions/lib/customerCatalogue.js'
import { publishCorporatePrice } from '../netlify/functions/lib/corporatePublish.js'
import { customerDependencies } from '../netlify/functions/lib/customerAccess.js'

const projectId = 'demo-oc-sets'
const local = localPortalEmulators(projectId)
const app = initializeApp({ projectId }), db = getFirestore(app), auth = getAuth(app)
const password = 'only-fictional-options'
const output = process.env.SET_SCREENSHOTS || 'qa/out/sets'
const gift = db.doc('products/demo-set')
const { chromium } = createRequire(new URL('../.qa-playwright/package.json', import.meta.url))('playwright-core')
const server = await createPortalEmulatorServer(local)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
import {readFileSync} from 'node:fs'
import {saveCustomerEnquiry} from '../netlify/functions/lib/customerEnquiry.js'
import {setPublicationPreview,withSetTerms} from '../src/domain/setPublication.js'
import {optionKey} from '../src/domain/corporateOptions.js'
import {suggestSets} from '../src/domain/setCosting.js'
const errors=[]
const {parts,product,draft,tiers,rates}=process.env.SET_FIXTURE ? JSON.parse(readFileSync(process.env.SET_FIXTURE)) : fixture()
function fixture(){
  const product={name:'Sample gift box',category:'Gift sets',corporate_options:[{pattern:'Set of 2',with:0,without:null},{pattern:'Set of 4',with:1,without:null}]}
  const parts=[{id:'glass',name:'Glass',qty_per_product:2,quotes:[{id:'glass',is_preferred:true,unit_cost:5,unit_cost_currency:'RMB',volume_tiers:[{min_qty:1000,unit_cost:5}]}]}]
  const tiers=[500,1000,3000].map((quantity,i)=>({quantity,production_lead_time_days:30+i*5}))
  return {product,tiers,rates:{RMB:1.1,HKD:1},parts,draft:{...suggestSets(product,parts,tiers),revision:crypto.randomUUID()}}
}
const groups=[{id:'demo',name:'Trade',markup:1.5}]
const initial={id:gift.id,name:product.name,category:product.category,corporate_options:product.corporate_options,
  set_costing_revision:draft.revision,active:false,status:'concept'}
const draftRef=gift.collection('set_costing').doc('draft')
const current=async()=> (await gift.get()).data()
const sign = async()=>setPublicationPreview(await current(),withSetTerms(draft,tiers),parts,rates,groups)
const snap=async(page,file)=>{
  await page.evaluate(()=>{window.scrollTo({top:0,behavior:'instant'});return document.fonts.ready})
  await page.waitForFunction(()=>window.scrollY===0)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const viewport=page.viewportSize()
  if(viewport.width<1000) await page.setViewportSize({...viewport,height:await page.evaluate(()=>document.documentElement.scrollHeight)})
  await page.screenshot({path:output+'/'+file+'.png',fullPage:true})
  await page.setViewportSize(viewport)
}
let activePage
try {
  await mkdir(output,{recursive:true})
  for(const uid of ['staff','buyer','trade','fxbuyer']){
    const email=uid+'@example.test'
    if (!await auth.getUser(uid).catch(()=>null)) await auth.createUser({uid,email,password})
    await db.doc('users/'+uid).set({email,role:uid==='staff'?'admin':'customer',status:'approved',base_currency:uid==='fxbuyer'?'USD':'HKD',company_name:'Sample Studio'})
  }
  await db.doc('settings/exchange_rates').set(rates)
  await db.doc('settings/pricing_groups').set({groups})
  await db.doc('account_pricing/trade').set({pricing_group:'demo'})
  await gift.set({...initial,createdAt:FieldValue.serverTimestamp()})
  await draftRef.set(draft)
  for(const [i,{quotes,...part}] of parts.entries()){
    const ref=gift.collection('components').doc(part.id)
    await ref.set({...part,sort_order:i})
    for(const q of quotes) await ref.collection('supplier_quotes').doc(q.id).set({...q,attachments:['private.pdf']})
  }
  for(const tier of tiers) await gift.collection('pricing_tiers').doc(String(tier.quantity)).set(tier)
  await gift.collection('images').doc('main').set({file_url:'https://fictional.test/glass.png',visibility:'public',is_hero:true})
  const {request}=await sign()
  const ok={...request,reviewedEstimates:request.expected}
  const publish=(input,uid='staff')=>publishCorporatePrice(db,uid,input)
  await assert.rejects(publish(request),/estimated/)
  await assert.rejects(publish(ok,'buyer'),e=>e.status===403)
  await assert.rejects(publish({...ok,mode:'cost'}),/set draft/)
  await db.doc('settings/exchange_rates').update({RMB:rates.RMB+0.01})
  await assert.rejects(publish(ok),e=>e.status===409)
  await db.doc('settings/exchange_rates').set(rates)
  assert.equal((await current()).prices_signature,undefined)
  await publish(ok)
  assert.equal((await current()).active,false)
  await assert.rejects(publish(ok),e=>e.status===409)
  const old=await current()
  const source=gift.collection('components').doc(parts[0].id).collection('supplier_quotes').doc(parts[0].quotes[0].id)
  const next=(await sign()).request
  await source.update({unit_cost:12.05})
  await assert.rejects(publish({...next,reviewedEstimates:next.expected}),e=>e.status===409)
  assert.deepEqual(await current(),old)
  await source.update({unit_cost:parts[0].quotes[0].unit_cost})
  await gift.update({active:true})
  console.log('PASS admin-only transaction, estimate review, stale rates, supplier edit, retries, hidden product')
  await server.listen()
  const origin = 'http://127.0.0.1:'+server.httpServer.address().port
  const handler = createCustomerCatalogueHandler({
    ...customerDependencies(db, auth),
    load:(id,uid,priced,options)=>loadCorporateCatalogue(db,id,uid,priced,options),
    hasBrandedImages:async()=>false,
  })
  async function signIn(uid,width) {
    const page = await browser.newPage({ viewport:{width,height:960} })
    page.on('pageerror',err=>{ console.error(err.message); errors.push(err.message) })
    page.setDefaultTimeout(18000)
    await page.context().route('**/*',async route=>{
      const req=route.request(), url=new URL(req.url())
      if (url.hostname==='fictional.test' && process.env.SET_PHOTO) return route.fulfill({path:process.env.SET_PHOTO})
      if (url.hostname!=='127.0.0.1') return route.abort()
      if (url.pathname==='/api/publish-corporate-price') {
        const identity = await auth.verifyIdToken(req.headers().authorization.slice(7))
        try {
          await publishCorporatePrice(db,identity.uid,req.postDataJSON())
          return route.fulfill({json:{published:true}})
        } catch (e) {
          return route.fulfill({status:e.status||503,json:{error:e.message}})
        }
      }
      if (url.pathname==='/api/customer-catalogue' && url.searchParams.get('view')==='products') {
        const res=await handler(new Request(req.url(),{headers:req.headers()}))
        const body=await res.text()
        assert.doesNotMatch(body,/internal\.jpg|portal_group|prices_signature|markup|private.pdf|unit_cost|costHKD|set_costing|estimated|supplier_id/)
        if (uid==='trade') assert.doesNotMatch(body,/other\.jpg/)
        return route.fulfill({status:res.status,contentType:'application/json',body})
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({json:{featured:{items:[]}}})
      return route.continue()
    })
    await page.goto(origin+'/login')
    await page.locator('input[type=email]').fill(uid+'@example.test')
    await page.locator('input[type=password]').fill(password)
    await page.locator('form button[type=submit]').click()
    await page.waitForURL(u=>u.pathname!=='/login')
    return page
  }
  const admin=activePage=await signIn('staff',1340)
  admin.on('dialog',d=>d.accept())
  await admin.goto(origin+'/products/'+gift.id+'/pricing')
  const panel=admin.locator('#set-variations')
  const publishBtn=panel.getByRole('button',{name:'Publish prices'})
  await panel.getByText(/Up to date/).waitFor()
  const previous=(await current()).prices_signature
  await panel.getByText('Edit sets').click()
  const lead=panel.getByLabel('Set of 4 · 1000 lead days')
  await lead.fill('36')
  await snap(admin,'Edit')
  await lead.fill('35')
  await panel.getByText('Save set draft').click()
  await panel.getByText(/Out of date/).waitFor()
  assert.equal((await current()).prices_signature,previous)
  await admin.reload()
  await panel.getByText(/Out of date/).waitFor()
  assert(await publishBtn.isDisabled())
  await panel.getByRole('checkbox').check()
  await panel.screenshot({path:output+'/Matrix.png'})
  await snap(admin,'Admin')
  await admin.setViewportSize({width:820,height:1180})
  await snap(admin,'Admin-tablet')
  await admin.setViewportSize({width:390,height:844})
  await snap(admin,'Admin-mobile')
  await panel.getByRole('checkbox').check()
  await publishBtn.click()
  await panel.getByText(/Up to date/).waitFor()
  assert.notEqual((await current()).prices_signature,previous)
  console.log('PASS saved draft, reload and reviewed republication from mobile')
  // Hold only the Settings read. The real portal and catalogue still render.
  const fxPage=activePage=await signIn('fxbuyer',390)
  await fxPage.route('**/src/configuredExchangeRates.js*',route=>route.fulfill({
    contentType:'text/javascript',
    body:`export const HKD_ONLY={HKD:1}
      export const loadConfiguredExchangeRates=()=>new Promise(resolve=>{
        window.finishRates=USD=>resolve({rates:{HKD:1,USD}})
      })`,
  }))
  const pending = () => fxPage.getByText('Loading prices…',{exact:true}).waitFor()
  await fxPage.goto(origin+'/shop/corporate?gift=all')
  await fxPage.locator('#corp-card-'+gift.id).waitFor()
  await pending()
  assert.equal(await fxPage.getByRole('button',{name:/Download (PDF|Excel)/}).count(),0)
  assert.doesNotMatch(await fxPage.locator('#corp-card-'+gift.id).innerText(),/USD\s*\d/)
  await fxPage.evaluate(()=>window.finishRates(0))
  await fxPage.getByRole('button',{name:'Retry prices'}).click()
  await pending()
  await fxPage.evaluate(()=>window.finishRates(8))
  for (const format of ['PDF','Excel']) await fxPage.getByRole('button',{name:new RegExp('Download '+format)}).waitFor()
  await fxPage.locator('#corp-card-'+gift.id).click()
  await fxPage.getByRole('radio').nth(1).check()
  await pending()
  assert.doesNotMatch(await fxPage.locator('fieldset').innerText(),/USD\s*\d/)
  const priceHKD=(await current()).pricing_summary.find(t=>t.quantity===1000&&t.variation==='Set of 2').price_hkd
  const expected='USD '+(Number((priceHKD/8).toFixed(2))*1000).toLocaleString('en-US')
  await fxPage.evaluate(()=>window.finishRates(8))
  await fxPage.getByText(expected,{exact:true}).first().waitFor()
  await fxPage.getByRole('button',{name:'Add to enquiry'}).click()
  await fxPage.goto(origin+'/shop/enquiry')
  await pending()
  const send=fxPage.getByRole('button',{name:'Send enquiry'})
  assert(await send.isDisabled())
  assert.doesNotMatch(await fxPage.locator('body').innerText(),/USD\s*\d/)
  await fxPage.evaluate(()=>window.finishRates(8))
  await fxPage.getByText(expected,{exact:true}).first().waitFor()
  assert(await send.isEnabled())
  await fxPage.close()
  console.log('PASS delayed USD, invalid rate, retry, catalogue downloads, detail and enquiry totals')
  for (const [width,uid] of [[1360,'buyer'],[820,'trade'],[390,'buyer']]) {
    const page=activePage=await signIn(uid,width)
    await page.goto(origin+'/shop/corporate?gift=all')
    const select=page.getByLabel('Set variation for '+product.name)
    await select.selectOption({label:'Set of 4'})
    await snap(page,'Card-'+width)
    await page.locator('#corp-card-'+gift.id).click()
    await page.getByText('35 days').waitFor()
    assert.equal(await page.getByRole('button',{name:'Set of 4'}).getAttribute('aria-pressed'),'true')
    await page.getByRole('radio').nth(1).check()
    await snap(page,'Buyer-'+width)
    await page.getByRole('button',{name:'Add to enquiry'}).click()
    await page.getByRole('button',{name:'Set of 2'}).click()
    await page.getByRole('button',{name:'Set of 2',pressed:true}).waitFor()
    await snap(page,'Pair-'+width)
    await page.getByRole('button',{name:'Add to enquiry'}).click()
    await page.goto(origin+'/shop/enquiry')
    await page.getByText(/· Set of 4/).first().waitFor()
    await snap(page,'Enquiry-'+width)
    const lines=await page.evaluate(uid=>JSON.parse(localStorage.getItem('cc_cart:'+uid)),uid)
    assert.equal(lines.length,2)
    assert.equal(lines[0].qty,1000)
    assert.equal(lines[0].option_key,optionKey({pattern:'Set of 4',packaging:'set'}))
    const price=lines[0].set_tiers[1].price_hkd
    assert.equal(price,Math.ceil(JSON.parse((await current()).prices_signature).variants[1].tiers[1].costHKD*(uid==='trade'?1.5:2)))
    assert((await page.locator('body').innerText()).includes((price*1000).toLocaleString('en-US')))
    const item={type:'corporate',id:gift.id,qty:1000,option_key:lines[0].option_key,name:'tampered',unit_price:price,line_total:price*1000}
    const request={enquiryId:crypto.randomUUID(),enquiry:{uid,items:[item],attachments:[],currency:'HKD',message:''}}
    await assert.rejects(saveCustomerEnquiry(db,uid,{...request,enquiry:{...request.enquiry,items:[{...item,unit_price:1}]}}),e=>e.status===409)
    await saveCustomerEnquiry(db,uid,request)
    const saved=(await db.doc('enquiries/'+request.enquiryId).get()).data()
    assert.equal(saved.items[0].name,product.name+' · Set of 4')
    assert.equal(saved.estimated_total,price*1000)
    assert.equal(saved.items[0].unit,'set')
    console.log('PASS buyer',width,'selection, group, cart, enquiry, tamper protection')
    await page.close()
  }
  activePage=admin
  const quote=db.collection('client_quotes').doc()
  await quote.set({quote_currency:'HKD',client_name:'Demo studio',item_count:0,status:'draft'})
  const result=await admin.evaluate(async ({id,pid})=>{
    const {createQuoteCatalogues,verifyQuoteChoices}=await import('/src/quotePickerCatalogues.js')
    const {prepareQuoteDraftProducts}=await import('/src/quoteItems.js')
    const {commitQuoteDocument,loadQuoteDocument}=await import('/src/quoteDocument.js')
    const {setGiftMode,includedInPI}=await import('/src/giftVariations.js')
    const {quoteItemToOrderLine}=await import('/src/rangeQuote.js')
    const choices=(await createQuoteCatalogues().products(false)).rows.filter(c=>c.id===pid)
    await verifyQuoteChoices(choices)
    const base=await loadQuoteDocument(id)
    const items=await prepareQuoteDraftProducts(base.quote,[],choices)
    const selected=items.find(i=>i.gift_variation==='Set of 4')
    selected.tiers.unshift(...selected.tiers.splice(1,1))
    const draft={quote:base.quote,items:setGiftMode(items,selected,true,selected.id)}
    await commitQuoteDocument(base,draft)
    await commitQuoteDocument(base,draft)
    const saved=await loadQuoteDocument(id)
    return {count:saved.items.length,lines:saved.items.filter(includedInPI).map(quoteItemToOrderLine)}
  },{id:quote.id,pid:gift.id})
  assert.equal(result.count,2)
  assert.equal(result.lines.length,1)
  assert.equal(result.lines[0].qty_ordered,1000)
  assert.equal(result.lines[0].unit,'set')
  assert.equal(result.lines[0].unit_price,old.pricing_summary.find(t=>t.quantity===1000&&t.variation==='Set of 4').price_hkd)
  assert.match(result.lines[0].description,/Set of 4/)
  const snapshot=async()=>(await quote.collection('items').get()).docs.map(d=>d.data())
  const savedQuote=await snapshot()
  const details=await signIn('staff',1360)
  await details.goto(origin+'/quotes/'+quote.id)
  await details.getByText('Set of 4',{exact:true}).first().waitFor()
  await snap(details,'Quote')
  await details.close()
  console.log('PASS real picker, quote save, retry, reload, selected set and tier for PI')
  await panel.getByText('Edit sets').click()
  await panel.getByLabel('Set of 4 pricing').selectOption('fixed')
  await panel.getByLabel('Set of 4 · 1000 lead days').fill('36')
  for(const n of [500,1000,3000]) await panel.getByLabel('Set of 4 · '+n+' fixed HKD').fill('125')
  await panel.getByText('Save set draft').click()
  await panel.getByText(/Out of date/).waitFor()
  await panel.getByRole('checkbox').check()
  await publishBtn.click()
  await panel.getByText(/Up to date/).waitFor()
  for(const uid of ['buyer','trade']) {
    const [{price}]=await loadCorporateCatalogue(db,gift.id,uid)
    assert.deepEqual(price.options[1].tiers.map(t=>t.price_hkd),[125,125,125])
    assert.deepEqual(price.options[1].tiers.map(t=>t.lead_time_days),[30,36,40])
    assert.deepEqual(price.options[0].tiers.map(t=>t.lead_time_days),[30,35,40])
  }
  assert.deepEqual((await source.get()).data().attachments,['private.pdf'])
  assert.deepEqual(await snapshot(),savedQuote)
  assert.deepEqual(errors,[])
  console.log('PASS fixed price in mixed publication and original attachments')
} catch(e) {
  if(activePage && !activePage.isClosed()) console.log((await activePage.locator('body').innerText()).slice(0,1600))
  throw e
} finally {
  await browser.close()
  await server.close()
  await deleteApp(app)
}
