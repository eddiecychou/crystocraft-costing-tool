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
    await db.doc('users/'+uid).set({ email, role: uid==='staff'?'admin':'customer', status:'approved', base_currency:'HKD', company_name:'Fictional Studio', sensitive: uid==='trade' })
  }
  await gift.set({ name:'Studio pen', category:'Stationery', active:true, prices_published_at:FieldValue.serverTimestamp(),
    prices_signature:JSON.stringify({tiers:[[100,20],[500,30]], cost:[[1,20,'HKD',[{min_qty:500,unit_cost:15}],0,'']], rates:{HKD:1}}) })
  await db.doc('products/plain').set({ name:'Classic pen', active:true })
  await db.doc('account_pricing/trade').set({corp_markup_override:1.5})
  const tracker = db.doc('products/device'), solo = db.doc('products/solo')
  const prices = []
  for (const ref of [tracker,solo]) {
    await ref.set({name:ref===tracker?'Demo Bluetooth Tracker':'Demo Tracker Only',active:true,category:'Tech Accessories'})
    for (const uid of ['buyer','trade']) {
      const tiers = (ref===tracker ? [[300,58],[500,55],[1000,52]] : [[200,40]])
        .map(([quantity,price])=>({quantity,price_hkd:price+(uid==='trade'?4:0)}))
      const saved=ref.collection('customer_prices').doc(uid)
      await saved.set({tiers,markup:1.5})
      prices.push([saved,{tiers,markup:1.5}])
    }
  }
  const extra = db.doc('products/extra')
  await extra.set({name:'Demo with pouch',active:true,category:'Tech Accessories'})
  await extra.collection('customer_prices').doc('buyer').set({tiers:[{quantity:400,price_hkd:70}]})
  for (const ref of [tracker,solo,extra,gift,db.doc('products/plain')]) {
    await ref.collection('images').doc('public').set({file_url:'https://fictional.test/'+ref.id+'.jpg',visibility:'public',is_hero:true})
    await ref.collection('images').doc('other').set({file_url:'https://fictional.test/other.jpg',visibility:'private',branded_for_customer_id:'other'})
    await ref.collection('images').doc('hidden').set({file_url:'https://fictional.test/internal.jpg',visibility:'internal'})
  }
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
    await page.route('**/*',async route=>{
      const req=route.request(), url=new URL(req.url())
      if (url.hostname!=='127.0.0.1') return route.abort()
      if (url.pathname==='/api/customer-catalogue' && url.searchParams.get('view')==='products') {
        const res=await handler(new Request(req.url(),{headers:req.headers()}))
        const body=await res.text()
        assert.doesNotMatch(body,/internal\.jpg|portal_group|prices_signature|markup/)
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
  await admin.goto(origin+'/products/device/pricing')
  await admin.getByRole('button',{name:'Link another version'}).click()
  await admin.getByLabel('Product 2').selectOption('solo')
  await admin.getByLabel('Buyer label 1').fill('With PU holder')
  await admin.getByLabel('Buyer label 2').fill('Tracker only')
  await solo.update({active:false})
  const link=admin.getByRole('button',{name:'Show together'})
  await link.click()
  await admin.getByText(/These products changed/).waitFor()
  assert.equal((await tracker.get()).get('portal_group'),undefined)
  await solo.update({active:true})
  await link.click()
  const unlink=admin.getByRole('button',{name:'Separate listings'})
  await unlink.waitFor()
  await admin.reload()
  await unlink.waitFor()
  assert.deepEqual((await tracker.get()).get('portal_group'),(await solo.get()).get('portal_group'))
  const stale=await signIn('staff',1280)
  await stale.goto(origin+'/products/solo/pricing')
  await stale.getByRole('button',{name:'Edit versions'}).click()
  await stale.getByLabel('Buyer label 2').fill('Outdated')
  await admin.getByRole('button',{name:'Edit versions'}).click()
  await admin.getByLabel('Card title').fill('Demo Smart Tracker')
  await admin.getByRole('button',{name:/Add version/}).click()
  await admin.getByLabel('Product 3').selectOption('extra')
  await admin.getByLabel('Buyer label 3').fill('  TRACKER ONLY ')
  const saveGroup=admin.getByRole('button',{name:'Save versions'})
  assert.equal(await saveGroup.isDisabled(),true)
  await admin.getByLabel('Buyer label 3').fill('With pouch')
  await saveGroup.click()
  await unlink.waitFor()
  await stale.getByRole('button',{name:'Save versions'}).click()
  await stale.getByText(/Versions changed/).waitFor()
  assert.equal(await stale.getByLabel('Buyer label 2').inputValue(),'Outdated')
  await stale.close()
  await admin.reload()
  await unlink.waitFor()
  const expected={title:'Demo Smart Tracker',ids:['device','solo','extra'],labels:['With PU holder','Tracker only','With pouch']}
  for (const ref of [tracker,solo,extra]) assert.deepEqual((await ref.get()).get('portal_group'),expected)
  console.log('PASS group creation, add version, duplicate labels, stale admin and reload')
  for (const [uid,width,base,boxed] of [['buyer',1280,30,50],['trade',375,23,38]]) {
    const page=await signIn(uid,width)
    await page.goto(origin+'/shop/corporate')
    const card=page.locator('#corp-card-pen')
    await card.getByText('View 4 options').waitFor()
    await card.getByText('HKD '+base+'–'+boxed+' / pc').waitFor()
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
    await page.goto(origin+'/shop/corporate')
    const tile=page.locator('#corp-card-device')
    await tile.getByText('View 3 options').waitFor()
    assert.doesNotMatch(await tile.innerText(), /With PU holder|Tracker only|With pouch/)
    await tile.getByText('Demo Smart Tracker').waitFor()
    assert.equal(await page.locator('#corp-card-solo, #corp-card-extra').count(),0)
    const adj=uid==='trade'?4:0
    await tile.getByText(uid==='buyer'?'HKD 40–70 / pc':'HKD 44–62 / pc').waitFor()
    await tile.getByText(uid==='buyer'?'Varies by quantity':'Some prices on request').waitFor()
    const sizes = await page.locator('[id^="corp-card-"]').evaluateAll(cards =>
      cards.map(c => ({ height:c.getBoundingClientRect().height, overflow:c.scrollWidth-c.clientWidth })))
    assert.ok(sizes.length >= 3 && sizes.every(s => Math.abs(s.height-sizes[0].height)<1 && s.overflow<=1))
    await page.getByPlaceholder('Search products…').fill('Tracker only')
    await tile.click()
    await page.getByRole('link',{name:/With PU holder/}).and(page.locator('[aria-current=page]')).waitFor()
    for (const n of [52,55,58]) await page.getByText('HKD '+(n+adj),{exact:true}).waitFor()
    await page.getByText(/Minimum order: 300/).waitFor()
    await page.locator('div.space-y-5').filter({has:addLine}).last().screenshot({path:output+'/'+uid+'-tracker.png'})
    await addLine.click()
    await page.getByRole('link',{name:/With pouch/}).click()
    await page.waitForURL('**/shop/corporate/extra')
    await page.reload()
    await page.getByRole('heading',{name:'Demo with pouch'}).waitFor()
    if (uid==='buyer') {
      await page.getByText(/Minimum order: 400/).waitFor()
      await page.getByText('HKD 70',{exact:true}).waitFor()
      await addLine.click()
    } else {
      await page.getByRole('link',{name:/With pouch/}).getByText('Enquire for pricing').waitFor()
      assert.doesNotMatch(await page.locator('body').innerText(),/HKD 70/)
    }
    await page.getByRole('link',{name:/Tracker only/}).click()
    await page.waitForURL('**/shop/corporate/solo')
    await page.reload()
    await page.getByText(/Minimum order: 200/).waitFor()
    assert.equal(await page.locator('img[alt="Demo Tracker Only"]').first().getAttribute('src'),'https://fictional.test/solo.jpg')
    await page.getByText('HKD '+(40+adj),{exact:true}).waitFor()
    assert.equal(await page.getByText('500 pcs',{exact:true}).count(),0)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    await addLine.click()
    await page.getByRole('link',{name:/With PU holder/}).click()
    await page.getByText(/Minimum order: 300/).waitFor()
    await page.getByRole('button',{name:'In enquiry'}).waitFor()
    await page.goto(origin+'/shop/enquiry')
    await page.getByText('Demo Bluetooth Tracker · With PU holder',{exact:true}).waitFor()
    await page.getByText('Demo Tracker Only',{exact:true}).waitFor()
    if (uid==='buyer') await page.getByText('Demo with pouch',{exact:true}).waitFor()
    for (const qty of (uid==='buyer'?['200','300','400']:['200','300'])) assert.ok((await page.getByRole('spinbutton').evaluateAll(nodes=>nodes.map(n=>n.value))).includes(qty))
    console.log('PASS',uid,width,'paired card, negotiated tiers, switching, reload, distinct quantities')
    await page.close()
    console.log('PASS',uid,width,'card, tiers, separate enquiry choices on reload')
  }
  await admin.getByRole('button',{name:'Edit versions'}).click()
  await admin.getByRole('button',{name:'Move up'}).last().click()
  await saveGroup.click()
  await unlink.waitFor()
  assert.deepEqual((await extra.get()).get('portal_group').ids,['device','extra','solo'])
  await admin.getByRole('button',{name:'Edit versions'}).click()
  await admin.getByRole('button',{name:'Remove version'}).first().click()
  await saveGroup.click()
  await unlink.waitFor()
  assert.equal((await extra.get()).get('portal_group'),undefined)
  assert.deepEqual((await tracker.get()).get('portal_group').ids,['device','solo'])
  admin.once('dialog',d=>d.accept())
  await unlink.click()
  await admin.getByRole('button',{name:'Link another version'}).waitFor()
  for (const ref of [tracker,solo]) assert.equal((await ref.get()).get('portal_group'),undefined)
  for (const [ref,before] of prices) assert.deepEqual((await ref.get()).data(),before)
  await admin.close()
  assert.deepEqual(errors,[])
  assert.equal((await db.collection('enquiries').get()).size,0)
} finally {
  await browser.close()
  await server.close()
  await deleteApp(app)
}
