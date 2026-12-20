// Use only inside emulators:exec --only auth,firestore --project demo-corporate-options.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { createPortalEmulatorServer, localPortalEmulators } from './portal-browser-emulators.mjs'
import { createCustomerCatalogueHandler, loadCorporateCatalogue } from '../netlify/functions/lib/customerCatalogue.js'
import { customerDependencies } from '../netlify/functions/lib/customerAccess.js'

const projectId = 'demo-corporate-options'
const local = localPortalEmulators(projectId)
const app = initializeApp({ projectId }), db = getFirestore(app), auth = getAuth(app)
const password = 'only-fictional-options'
const output = 'qa/out/corporate-options'
const gift = db.doc('products/pen')
const { chromium } = createRequire(new URL('../.qa-playwright/package.json', import.meta.url))('playwright-core')
const server = await createPortalEmulatorServer(local)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  await mkdir(output, { recursive: true })
  for (const uid of ['staff','buyer','trade']) {
    const email = uid+'@example.test'
    await auth.createUser({ uid, email, password })
    await db.doc('users/'+uid).set({ email, role: uid==='staff'?'admin':'customer', status:'approved', base_currency:'HKD', company_name:'Fictional Studio' })
  }
  await gift.set({ name:'Studio pen', category:'Stationery', active:true, prices_published_at:FieldValue.serverTimestamp(),
    prices_signature:JSON.stringify({tiers:[[100,20],[500,30]], cost:[[1,20,'HKD',[{min_qty:500,unit_cost:15}],0,'']], rates:{HKD:1}}) })
  await db.doc('products/plain').set({ name:'Classic pen', active:true })
  await db.doc('account_pricing/trade').set({corp_markup_override:1.5})
  await server.listen()
  const origin = 'http://127.0.0.1:'+server.httpServer.address().port
  const handler = createCustomerCatalogueHandler({
    ...customerDependencies(db, auth),
    load:(id,uid,priced)=>loadCorporateCatalogue(db,id,uid,priced),
    hasBrandedImages:async()=>false,
  })
  async function signIn(uid,width) {
    const page = await browser.newPage({ viewport:{width,height:960} })
    page.on('pageerror',err=>{ console.error(err.message); errors.push(err.message) })
    page.setDefaultTimeout(18000)
    await page.route('**/*',async route=>{
      const req=route.request(), url=new URL(req.url())
      if (url.hostname!=='127.0.0.1') return route.abort()
      if (url.pathname==='/api/customer-catalogue' && url.searchParams.get('view')==='products') {
        const res=await handler(new Request(req.url(),{headers:req.headers()}))
        return route.fulfill({status:res.status,contentType:'application/json',body:await res.text()})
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
  const admin=await signIn('staff',1280)
  await admin.goto(origin+'/products/pen/pricing')
  const add=admin.getByRole('button',{name:/Add pattern/})
  await add.click()
  await admin.getByLabel('Pattern 1',{exact:true}).fill('Stars')
  await admin.getByLabel('With packaging 1',{exact:true}).fill('3')
  await add.click()
  await admin.getByLabel('Pattern 2',{exact:true}).fill('Stripes')
  await admin.getByLabel('Without packaging 2',{exact:true}).fill('2')
  await admin.getByLabel('With packaging 2',{exact:true}).fill('5')
  await admin.getByRole('button',{name:'Save options'}).click()
  await admin.getByText('Options saved to the portal.').waitFor()
  await admin.reload()
  assert.equal(await admin.getByLabel('With packaging 2',{exact:true}).inputValue(),'5')
  await admin.locator('form').filter({has:add}).screenshot({path:output+'/admin.png'})
  await admin.setViewportSize({width:375,height:1100})
  await admin.locator('form').filter({has:add}).evaluate(form=>form.scrollIntoView({block:'center'}))
  assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await admin.locator('form').filter({has:add}).screenshot({path:output+'/admin-mobile.png'})
  await admin.close()
  console.log('PASS pricing editor, Firestore save and reload')
  for (const [uid,width,base,boxed] of [['buyer',1280,30,50],['trade',375,23,38]]) {
    const page=await signIn(uid,width)
    await page.goto(origin+'/shop/corporate')
    const card=page.locator('#corp-card-pen')
    await card.getByText('4 options').waitFor()
    await card.getByText('HKD '+base,{exact:false}).waitFor()
    assert.match(await page.locator('#corp-card-plain').innerText(),/Enquire for pricing/i)
    await card.getByRole('button',{name:'Add to favourites'}).click()
    await card.getByRole('button',{name:'Remove from favourites'}).waitFor()
    await page.goto(origin+'/shop/favourites')
    await page.getByRole('link',{name:'Select options'}).click()
    const addLine=page.getByRole('button',{name:'Add to enquiry'})
    await addLine.click()
    await page.getByRole('button',{name:'In enquiry'}).waitFor()
    await page.getByLabel('Pattern',{exact:true}).selectOption({label:'Stripes'})
    await page.getByRole('button',{name:'With packaging',exact:true}).click()
    await page.getByText('Selected · Stripes · With packaging').waitFor()
    assert.equal(await page.locator('tbody tr').first().locator('td').last().innerText(),'HKD '+boxed)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    await page.locator('div.space-y-5').filter({has:addLine}).last().screenshot({path:output+'/'+uid+'.png'})
    await addLine.click()
    await page.getByRole('button',{name:'In enquiry'}).waitFor()
    await page.goto(origin+'/shop/enquiry')
    for (const choice of ['Stars · Without packaging','Stripes · With packaging'])
      await page.getByText('Studio pen · '+choice,{exact:true}).waitFor()
    assert.equal(await page.getByRole('spinbutton').count(),2)
    // Simulate saved favourites from before options existed.
    await db.doc('favourites/'+uid).set({items:[
      {type:'corporate',id:'plain',name:'Classic pen'},
      {type:'corporate',id:'pen',name:'Studio pen'},
    ]})
    await page.goto(origin+'/shop/favourites')
    const favourite = name => page.locator('.mosaic-tile').filter({hasText:name})
    await favourite('Classic pen').getByRole('button',{name:'Add to enquiry'}).click()
    await favourite('Classic pen').getByText('In enquiry',{exact:true}).waitFor()
    await favourite('Studio pen').getByRole('button',{name:'Add to enquiry'}).click()
    await page.getByLabel('Pattern',{exact:true}).waitFor()
    await page.close()
    console.log('PASS',uid,width,'card, tiers, separate enquiry choices on reload')
  }
  assert.deepEqual(errors,[])
  assert.equal((await db.collection('enquiries').get()).size,0)
} finally {
  await browser.close()
  await server.close()
  await deleteApp(app)
}
