// Run from repository root with demo-portal-updates Auth and Firestore on loopback.
import { createServer } from 'vite'
import { chromium } from '../.qa-playwright/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const project='demo-portal-updates'
const server=await createServer({server:{host:'127.0.0.1',port:15198,strictPort:true},plugins:[{
 name:'portal-updates-emulators',enforce:'pre',transform(code,id){
  if(!id.endsWith('/src/firebase.js'))return
  return code.replace(/const firebaseConfig = \{[^}]*\}/,`const firebaseConfig={apiKey:'fictional',projectId:'${project}',authDomain:'localhost',storageBucket:'demo-portal-updates.appspot.com'}`)+`
    import {connectAuthEmulator} from 'firebase/auth'
    import {connectFirestoreEmulator} from 'firebase/firestore'
    connectAuthEmulator(auth,'http://127.0.0.1:19198',{disableWarnings:true})
    connectFirestoreEmulator(db,'127.0.0.1',18198)`
 }
}]})
await server.listen()
const b=await chromium.launch({channel:'chrome'})
const root='http://127.0.0.1:15198'
let p
const button=name=>p.getByRole('button',{name,exact:true})
const title='Spring arrivals '+Date.now()
async function login(role,width) {
 const email=role+Date.now()+'@example.test',password='QA-only-1234'
 const account=await fetch('http://127.0.0.1:19198/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fictional',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})}).then(r=>r.json())
 assert(account.localId)
 const res=await fetch('http://127.0.0.1:18198/v1/projects/'+project+'/databases/(default)/documents/users/'+account.localId,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:{role:{stringValue:role},email:{stringValue:email},company_name:{stringValue:'Demo Studio'},status:{stringValue:'approved'},base_currency:{stringValue:'HKD'}}})})
 assert(res.ok)
 p=await b.newPage({viewport:{width,height:width===1440?960:844},hasTouch:width<=768,serviceWorkers:'block'})
 p.setDefaultTimeout(16000)
 p.on('pageerror',e=>console.log(e.message.slice(0,120)))
 await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.hostname!=='127.0.0.1')return r.abort()
  if(u.pathname.startsWith('/.netlify/')||u.pathname.startsWith('/api/'))return r.fulfill({json:{products:[],items:[],featured:[]}})
  return r.continue()
 })
 await p.clock.setFixedTime(new Date('2027-02-20T15:59:55Z'))
 await p.goto(root+'/login')
 await p.locator('input[type=email]').fill(email)
 await p.locator('input[type=password]').fill(password)
 await p.locator('button[type=submit]').click()
 await p.waitForURL(root+(role==='admin'?'/dashboard':'/shop'))
 console.log('fresh sign-in',role,width)
}
try{
 await login('admin',1440)
 await p.goto(root+'/marketing?tab=updates')
 await button('New update').click()
 await p.getByLabel('Title',{exact:true}).fill(title)
 await p.getByLabel('Message',{exact:true}).fill('Explore the latest collection.')
 await p.getByLabel('Pin to homepage').check()
 await p.getByRole('checkbox',{name:'Corporate Gifts'}).check()
 await button('Save draft').click()
 await p.locator('button').filter({hasText:title}).click()
 p.on('dialog',d=>d.accept())
 await button('Publish').click()
 await button('New update').waitFor()
 const admin=p
 // Add an expiry to an already published notice, as for the CNY announcement.
 const expiry='2027-02-20'
 await p.clock.setFixedTime(new Date('2027-02-20T15:59:55Z'))
 await p.locator('button').filter({hasText:title}).click()
 await p.getByLabel('Expiry date',{exact:false}).fill(expiry)
 await button('Save changes').click()
 await button('New update').waitFor()
 await p.reload()
 await p.locator('button').filter({hasText:title}).click()
 assert.equal(await p.getByLabel('Expiry date',{exact:false}).inputValue(),expiry)
 await button('Cancel').click()
 for(const w of [1440,768,390,320]){
  await login('customer',w)
  if(w===768){
   await p.locator('header button[aria-haspopup=dialog]').click()
   await p.locator('dialog').getByText(title).waitFor()
   await button('Close updates').click()
  }else await button('Updates, 1 unread').waitFor()
  await p.locator('aside button').filter({hasText:title}).click()
  assert.equal(await p.locator('.buyer-position').count(),0)
  await p.locator('dialog').getByText(title).waitFor()
  await button('Close updates').click()
  await button('Updates').waitFor()
  await button('Dismiss announcement').click()
  await p.reload()
  await button('Updates').waitFor()
  await button('Updates').click()
  await p.locator('dialog').getByText(title).waitFor()
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  assert.equal(await p.locator('header nav a[href="/shop/figurine"]').count(),1)
  assert.equal(await p.locator('header nav a[href="/shop/corporate"]').count(),1)
  assert.equal(await p.locator('aside').filter({hasText:title}).count(),0)
  await p.locator('dialog a[href="/shop/corporate"]').first().click()
  await p.waitForURL(root+'/shop/corporate')
  console.log('read, dismissal, link passed',w)
 }
 const customer=p
 for(const w of [1440,390]){
  await login('customer',w)
  const pin=p.locator('aside button').filter({hasText:title})
  await pin.waitFor()
  await button('Updates, 1 unread').waitFor()
  if(w===390) await pin.click()
  await p.clock.setFixedTime(new Date('2027-02-20T16:00:00Z'))
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await pin.waitFor({state:'detached'})
  if(w===1440)await button('Updates').click()
  await p.locator('dialog').getByText('No updates yet.').waitFor()
  assert.equal(await p.locator('dialog article').count(),0)
  console.log('expiry passed',w)
 }
 p=admin
 await p.clock.setFixedTime(new Date('2027-02-20T16:00:00Z'))
 await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await p.getByLabel('Filter status').selectOption('expired')
 await p.locator('button').filter({hasText:title}).click()
 await p.getByLabel('Expiry date',{exact:false}).fill('')
 await button('Save changes').click()
 await button('New update').waitFor()
 p=admin
 await p.locator('button').filter({hasText:title}).click()
 await button('Archive').click()
 await button('New update').waitFor()
 p=customer
 await button('Updates').click()
 await p.locator('dialog').getByText(title).waitFor({state:'hidden'})
 console.log('archive passed')

 // Only seed the local emulator. Four different pinned headlines, newest first.
 const notices=[
  ['Chinese New Year 2027: Production and delivery lead times','notice','Allow extra time for artwork and sample approval. Send us your item numbers, quantities, destination and delivery date so we can confirm timing.'],
  ['Corporate Gifts price update','price_update','Check the latest prices before placing a new order. For an existing quotation, please contact us with your reference number.'],
  ['Sample delivery dates','notice','Let us know when your samples need to arrive so we can check delivery options.'],
  ['New designs for spring','new_arrivals','Explore the latest pieces in the Crystocraft Range.']
 ]
 const origin='http://127.0.0.1:18198/v1/projects/'+project+'/databases/(default)/documents/portal_updates/'
 for(const [i,[headline,category,body]] of notices.entries()){
  const fields={title:{stringValue:headline},body:{stringValue:body},category:{stringValue:category},
   audience:{stringValue:'all'},pinned:{booleanValue:true},status:{stringValue:'published'},
   published_at:{timestampValue:new Date(Date.now()-(i+1)*86400000).toISOString()}}
  const res=await fetch(origin+'pin-'+i,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields})})
  assert.ok(res.ok)
 }
 for(const width of [1440,768,390,320]){
  await login('customer',width)
  const gestureErrors=[]
  p.on('console',msg=>{
   if (/cancel.*touchend|preventDefault.*passive/i.test(msg.text())) gestureErrors.push(msg.text())
  })
  const capture=async name=>{
   if(process.env.PORTAL_PREVIEW_DIR) await p.screenshot({path:process.env.PORTAL_PREVIEW_DIR+'/'+width+'-'+name+'.png'})
  }
  const bar=p.locator('.buyer-announcements')
  const position=async n=>{
   await bar.getByText(n+'/4',{exact:true}).waitFor()
   await bar.getByText(notices[n-1][0],{exact:true}).waitFor()
   assert.equal(await p.locator('dialog[open]').count(),0)
   assert.equal(await p.locator('.buyer-unread').innerText(),'4')
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
   assert.equal((await bar.boundingBox()).height,width<640?64:44)
  }
  await position(1)
  await p.evaluate(()=>document.fonts.ready)
  if(width>=390) assert.equal(await bar.locator('[aria-live]').evaluate(el=>el.scrollHeight>el.clientHeight),false)
  await capture('first')
  await button('Previous announcement').click()
  await position(4)
  await button('Next announcement').click()
  await position(1)
  if(width<=768){
   const client=await p.context().newCDPSession(p)
   const swipe=async (x,dx,dy=0)=>{
    const y=Math.round((await bar.boundingBox()).y+32)
    const send=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[{x,y}])
    await send('touchMove',[{x:x+dx,y:y+dy}])
    await send('touchEnd',[])
   }
   await swipe(136,-90)
   await position(2)
   await capture('second')
   await swipe(46,90)
   await position(1)
   await swipe(100,2,-42)
   await position(1)
   assert.deepEqual(gestureErrors,[])
   await client.detach()
   await p.evaluate(()=>window.scrollTo(0,0))
  }
  await button('Next announcement').click()
  await position(2)
  if(width>=768) await capture('second')
  await button('Previous announcement').press('Enter')
  await position(1)
  await button('Next announcement').press('Enter')
  await position(2)
  await bar.locator('.buyer-announcement-title').click()
  await p.locator('dialog[open]').waitFor()
  const headings=p.locator('dialog article h3')
  assert.deepEqual(await headings.allTextContents(),notices.map(n=>n[0]))
  assert.ok((await headings.nth(1).boundingBox()).y<400)
  await button('Close updates').click()
  await button('Updates').waitFor()
  await button('Dismiss announcement').click()
  await p.reload()
  await button('Updates').waitFor()
  await button('Updates').click()
  await p.locator('dialog[open] article').nth(3).waitFor()
  assert.equal(await bar.count(),0)
  await button('Close updates').click()
  await p.locator('dialog[open]').waitFor({state:'detached'})
  assert.equal(await p.locator('.buyer-unread').count(),0)
  console.log('Four pins, navigation, compact layout, read and dismiss passed',width)
 }

}catch(e){console.log((await p?.locator('body').innerText())?.slice(-480));throw e}
finally{await b.close();await server.close()}
