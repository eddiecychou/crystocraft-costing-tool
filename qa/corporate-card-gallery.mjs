import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { build } from 'esbuild'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

// The page, carousel and CSS are real. Bridge the browser's Firestore calls
// to the loopback emulator so each returned document is counted once.
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_DIR || '.qa-playwright', 'package.json'))('playwright-core')
async function bundle(version) {
  const page = version === 'before'
    ? execFileSync('git', ['show','fc5640ea:src/pages/Products.jsx'], {encoding:'utf8'})
    : await readFile('src/pages/Products.jsx','utf8')
  const result = await build({
    stdin:{resolveDir:process.cwd(),loader:'jsx',contents:`
      import {createRoot} from 'react-dom/client'
      import {MemoryRouter, Routes, Route} from 'react-router-dom'
      import Products from './src/pages/Products'
      createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/products']}>
        <Routes><Route path="/products" element={<Products/>}/>
        <Route path="/products/:id" element={<p>Opened product</p>}/></Routes>
      </MemoryRouter>)`},
    bundle:true,write:false,jsx:'automatic',plugins:[{name:'fixture',setup(b){
      b.onLoad({filter:/\/pages\/Products.jsx$/},()=>({contents:page,loader:'jsx'}))
      b.onResolve({filter:/^(firebase\/firestore|\.\.\/firebase)$/},a=>({path:a.path,namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`
        export const db={},collection=(_, ...path)=>path.join('/'),query=path=>path,orderBy=()=>null
        export const doc=collection,runTransaction=()=>{throw Error('Unexpected write')}
        const snapshot=rows=>({docs:rows.map(({id,...row})=>({id,data:()=>row}))})
        export function onSnapshot(path,cb){
          if(path==='catalogue_display/corporate'){cb({data:()=>undefined});return ()=>{}}
          window.publish=(rows,ids)=>cb({...snapshot(rows),docChanges:()=>ids.map(id=>({doc:{id}}))})
          window.fixture(path).then(rows=>{window.rows=rows;window.publish(rows,rows.map(r=>r.id))})
          return ()=>{}
        }
        export const getDocs=async path=>snapshot(await window.fixture(path))
      `}))
    }}],
  })
  return result.outputFiles[0].contents
}

test('Corporate Gifts desktop and mobile galleries',{timeout:60000},async t=>{
  const host=process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host,/^127\.0\.0\.1:\d+$/)
  const app=initializeApp({projectId:'demo-cards-'+Date.now()})
  const db=fs.getFirestore(app)
  fs.connectFirestoreEmulator(db,'127.0.0.1',Number(host.split(':')[1]))
  const dir=await mkdtemp(resolve(tmpdir(),'card-check-'))
  const browser=await chromium.launch({channel:'chrome',headless:true})
  t.after(async()=>{await browser.close();await deleteApp(app);await rm(dir,{recursive:true,force:true})})
  execFileSync('./node_modules/.bin/tailwindcss',['-i','src/index.css','-o',dir+'/styles.css'])
  const css=await readFile(dir+'/styles.css')
  const batch=fs.writeBatch(db)
  for(let i=0;i<24;i++){
    const id='item'+i
    const heroImage=({20:null,21:'/broken.svg',22:'/obsolete.svg',23:'/legacy.svg'})[i] ?? (i===20?null:'/photo0.svg')
    batch.set(fs.doc(db,'products',id),{createdAt:24-i,name:'Gift '+id,heroImage,
      pricing_summary:[{price_hkd:12.5,quantity:100}]})
    if(i!==23)for(let n=0;n<4;n++)batch.set(fs.doc(db,'products',id,'images','pic'+n),
      {sort_order:n,is_hero:n===0,file_url:'/photo'+n+'.svg'})
  }
  await batch.commit()
  const scripts={before:await bundle('before'),after:await bundle('after')}
  for(const mobile of [false,true]){
    let baseline
    for(const version of ['before','after']){
      const context=await browser.newContext({isMobile:mobile,hasTouch:mobile,
        viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
      const p=await context.newPage()
      p.setDefaultTimeout(5000)
      const errors=[], reads=[], attempts=[]
      let failOnce=false
      let unblock, signal
      const started=new Promise(resolve=>{signal=resolve})
      const held=new Promise(resolve=>{unblock=resolve})
      p.on('pageerror',e=>errors.push(e.message))
      await p.exposeFunction('fixture',async path=>{
        assert.match(path,/^products(\/item\d+\/images)?$/)
        attempts.push(path)
        if(failOnce && path==='products/item18/images'){failOnce=false;throw Error('fictional outage')}
        const sort=path==='products'?fs.orderBy('createdAt','desc'):fs.orderBy('sort_order')
        const snap=await fs.getDocs(fs.query(fs.collection(db,path),sort))
        if(path==='products/item17/images' && attempts.filter(x=>x===path).length===1){
          signal()
          await held
        }
        reads.push({path,size:snap.size})
        return snap.docs.map(d=>({id:d.id,...d.data()}))
      })
      await p.route('**/*',route=>{
        const url=new URL(route.request().url())
        if(url.origin!=='http://cards.test')return route.abort()
        const path=url.pathname
        if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/app.js"></script>'})
        if(path==='/style.css')return route.fulfill({contentType:'text/css',body:css})
        if(path==='/app.js')return route.fulfill({contentType:'text/javascript',body:Buffer.from(scripts[version])})
        if(path==='/broken.svg')return route.fulfill({status:404})
        return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><text x="10" y="80">'+path+'</text></svg>'})
      })
      await p.goto('http://cards.test')
      const card=i=>p.locator('#product-card-item'+i)
      const photo=async(i,name)=>p.waitForFunction(([id,path])=>{
        const img=document.querySelector('#product-card-item'+id+' img')
        return img?.getAttribute('src')===path&&img.naturalWidth>0
      },[i,'/'+name+'.svg'])
      const gallery=async i=>card(i).locator('[aria-label="Next image"]').waitFor({state:'attached'})
      const search=p.getByPlaceholder('Search…')
      const count=()=>reads.filter(r=>r.path!=='products').reduce((n,r)=>n+r.size,0)
      await gallery(0)
      await p.waitForTimeout(350)
      const initial=count()
      await search.fill('no such product')
      await p.getByText('No products match your filters.').waitFor()
      await search.fill('')
      await gallery(0)
      await p.waitForTimeout(350)
      const repeat=count()
      console.log(mobile?'mobile':'desktop',version,{initial,repeat})
      if(version==='before'){
        baseline=initial
        assert.equal(repeat,initial*2)
        await context.close()
        continue
      }
      assert.ok(initial>0 && initial<baseline)
      assert.equal(reads.filter(r=>r.path==='products').length,1)
      assert.equal(repeat,initial)
      assert.equal(await card(0).getByText('HKD 12.5').count(),1)
      if(mobile){
        const session=await context.newCDPSession(p)
        const box=await card(0).locator('img').boundingBox()
        const touch=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:box.y+90}]:[]})
        await touch('touchStart',285)
        await touch('touchMove',220)
        await touch('touchMove',90)
        await touch('touchEnd')
        await photo(0,'photo1')
      }else{
        await card(0).focus()
        await card(0).hover()
        await card(0).getByLabel('Next image').click()
        await photo(0,'photo1')
        await card(0).getByLabel('Previous image').click()
        await photo(0,'photo0')
      }
      assert.equal(attempts.filter(path=>path==='products/item0/images').length,1)
      for(const i of [20,21,22,23]){
        await search.fill('item'+i)
        await photo(i,i===23?'legacy':'photo0')
        if(i!==23)await gallery(i)
      }
      // Hold an old gallery across a remount, then simulate the product
      // listener after replacing and deleting the hero in the emulator.
      await search.fill('item17')
      await started
      await search.fill('none')
      await search.fill('item17')
      await photo(17,'photo0')
      assert.equal(attempts.filter(path=>path==='products/item17/images').length,1)
      const hero=fs.doc(db,'products/item17/images/pic0')
      const publish=url=>p.evaluate(heroImage=>{
        window.rows.find(r=>r.id==='item17').heroImage=heroImage
        window.publish(window.rows,['item17'])
      },url)
      await fs.updateDoc(hero,{file_url:'/replacement.svg'})
      await publish('/replacement.svg')
      await gallery(17)
      await photo(17,'replacement')
      unblock()
      await p.waitForTimeout(120)
      await photo(17,'replacement')
      await fs.deleteDoc(hero)
      await publish(null)
      await photo(17,'photo1')
      await gallery(17)
      assert.equal(await card(17).locator('.aspect-square span.rounded-full').count(),3)
      await fs.setDoc(hero,{sort_order:0,is_hero:true,file_url:'/photo0.svg'})
      failOnce=true
      await search.fill('item18')
      await photo(18,'photo0')
      await p.waitForTimeout(200)
      assert.equal(attempts.filter(path=>path==='products/item18/images').length,1)
      await card(18).focus()
      await gallery(18)
      assert.equal(attempts.filter(path=>path==='products/item18/images').length,2)
      // A complete group shares one card. The second version still opens its own record.
      await p.evaluate(()=>{
        const ids=['item19','item18']
        const group={ids,title:'Travel finder',labels:['With holder','Tracker only']}
        for(const row of window.rows)if(ids.includes(row.id)){
          row.category='Accessories'
          row.portal_group=group
        }
        window.publish(window.rows,ids)
      })
      await search.fill('Travel finder')
      await photo(19,'photo0')
      assert.equal(await card(18).count(),0)
      const versionLink=p.locator('#product-version-item18')
      assert.equal(await versionLink.getAttribute('href'),'/products/item18')
      assert.ok(await versionLink.getByText('Tracker only',{exact:false}).isVisible())
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(mobile)await versionLink.tap()
      else await versionLink.click()
      await p.getByText('Opened product').waitFor()
      assert.equal(await p.evaluate(()=>sessionStorage.getItem('products-last-id')),'item18')
      await p.goto('http://cards.test')
      await search.fill('item18')
      await photo(18,'photo0')
      if(mobile)await card(18).locator('img').tap()
      else await card(18).locator('img').click()
      await p.getByText('Opened product').waitFor()
      assert.deepEqual(errors,[])
      await context.close()
    }
  }
})
