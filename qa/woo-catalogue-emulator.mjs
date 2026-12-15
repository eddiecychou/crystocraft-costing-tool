import { createHash } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('Woo Catalogue match reads and retries', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-woo-'+Date.now() })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const { window } = new JSDOM('<div id="root"></div>', { url:'http://fictional.test' })
  Object.assign(globalThis, { window, document:window.document, HTMLElement:window.HTMLElement,
    Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/woo-match-'))
  const root = createRoot(document.querySelector('#root'))
  t.after(async () => {
    await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__woo']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const sizes={range_products:300,products:100,b2c_stock:60}
  const batch=fs.writeBatch(db)
  for(const [source,n] of Object.entries(sizes)) for(let i=0;i<n;i++){
    const row=source==='range_products'?{design_code:i?'U'+(1000+i):'U062',design_name:'Demo Range'}
      :source==='products'?{sku:i?'P'+(2000+i):'0007',name:'Demo Gift'}
      :{code:i?'B'+(3000+i):'A062-001',name:'Demo Stock'}
    batch.set(fs.doc(db,source,String(i)),row)
  }
  await batch.commit()
  const rows=['UA062-224','P0007-RED','D9999-001'].map((sku,i)=>({
    sku,product_id:i+1,name:'Demo '+i,status:'publish',lang:'en',categories:[],
  }))
  const attempts=[], reads=[], failures=new Map()
  let slowStock
  globalThis.__woo={db,rows,getDocs:async q=>{
    const key=Object.keys(sizes).find(k=>fs.queryEqual(q,k==='b2c_stock'
      ?fs.query(fs.collection(db,k),fs.orderBy('code')):fs.collection(db,k)))
    assert.ok(key)
    attempts.push(key)
    if(key==='b2c_stock' && slowStock) await slowStock
    if(failures.get(key)>0){
      failures.set(key,failures.get(key)-1)
      await delay(25)
      throw Error('offline fixture')
    }
    const snap=await fs.getDocs(q)
    reads.push(snap.size)
    return snap
  }}
  const entry=join(scratch,'page.mjs')
  await build({entryPoints:['src/pages/WooCatalogue.jsx'],outfile:entry,bundle:true,
    platform:'node',format:'esm',packages:'external',jsx:'automatic',plugins:[{name:'fixture',setup(b){
      b.onResolve({filter:/^firebase\/firestore$/},a=>a.namespace==='fixture'
        ?{path:a.path,external:true}:{path:'firestore',namespace:'fixture'})
      b.onResolve({filter:/^\.{1,2}\/(firebase|wooSyncApi|seoStateApi|wooCache)$/},a=>({path:a.path.split('/').pop(),namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:{
        firestore:'export * from "firebase/firestore"; export const {getDocs}=globalThis.__woo',
        firebase:'export const {db}=globalThis.__woo',
        wooSyncApi:'export const wooCataloguePage=null,wooProbeI18nSeo=null',
        seoStateApi:'export const seoLanguages=null',
        wooCache:'export const loadWooCatalogueOverviewCache=async()=>({rows:globalThis.__woo.rows}),saveWooCatalogueOverviewCache=null',
      }[a.path]}))
    }}]})
  const {default:Page}=await import(entry)
  const button=label=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(label))
  const click=async el=>act(async()=>el.click())
  const wait=async predicate=>{
    for(let i=0;i<250&&!predicate();i++)await act(async()=>{await delay(15)})
    assert.ok(predicate(),document.body.textContent.slice(-350))
  }
  const mount=async key=>{
    attempts.length=reads.length=0
    await act(async()=>root.render(React.createElement(Page,{key})))
    assert.equal(attempts.length,0)
    await click(button('In catalogue'))
  }
  const count=()=>reads.reduce((a,b)=>a+b,0)
  const ready=()=>document.body.textContent.includes('Not in any catalogue')
  const csv=async()=>{
    let blob
    const original=URL.createObjectURL
    URL.createObjectURL=b=>{blob=b;return 'blob:fixture'}
    window.HTMLAnchorElement.prototype.click=function(){assert.equal(this.download,'woo-catalogue-match.csv')}
    try{
      await click(button('CSV'))
      return Buffer.from(await blob.arrayBuffer())
    }finally{URL.createObjectURL=original}
  }
  await mount('normal')
  await wait(ready)
  const filtered=await csv()
  await click([...document.querySelectorAll('label')].find(l=>l.textContent.includes('Not in catalogue only')).querySelector('input'))
  const full=await csv()
  // Byte-for-byte reference from 42dbf42e, including BOM, quoting and leading zeros.
  assert.deepEqual([filtered,full].map(b=>createHash('sha256').update(b).digest('hex')),[
    'b0ab1eb764eb59f5f712377f9e294127eeed03f05e8c0533b01fcb1a1f82d943',
    '309c389b838cc8b5dccca39965a3d02aa6d8355ed4e4047b50f33929391bc3aa',
  ])
  const revisit=async()=>{
    await click(button('Catalogue'))
    await click(button('In catalogue'))
    await act(async()=>{await delay(100)})
  }
  await revisit()
  assert.equal(count(),460)
  assert.equal(attempts.length,3)
  const paused=async label=>{
    await wait(()=>button('Retry'))
    assert.ok(document.querySelector('[role=alert]').textContent.includes(label))
    assert.ok(button('CSV').disabled)
    assert.ok(!ready())
  }
  failures.set('products',2)
  await mount('offline')
  await paused('Corporate Gifts')
  await revisit()
  assert.equal(attempts.length,3)
  assert.equal(count(),360)
  await click(button('Retry'))
  await paused('Corporate Gifts')
  assert.equal(attempts.length,4)
  await click(button('Retry'))
  await wait(ready)
  assert.equal(count(),460)
  assert.deepEqual(attempts.slice(3),['products','products'])
  assert.deepEqual(await csv(),filtered)
  console.log('Two failures, two retries:',attempts.length,'queries,',count(),'documents')

  failures.set('b2c_stock',1)
  await mount('stock')
  await paused('Finished Goods')
  assert.equal(count(),400)
  await click(button('Retry'))
  await wait(ready)
  assert.equal(count(),460)
  assert.deepEqual(attempts.slice(3),['b2c_stock'])
  await click([...document.querySelectorAll('label')].find(l=>l.textContent.includes('Not in catalogue only')).querySelector('input'))
  assert.deepEqual(await csv(),full)

  failures.set('range_products',2)
  failures.set('b2c_stock',1)
  await mount('multiple')
  await paused('Crystocraft Range, Finished Goods')
  assert.equal(count(),100)
  await click(button('Retry'))
  await paused('Crystocraft Range')
  assert.equal(count(),160)
  await click(button('Retry'))
  await wait(ready)
  assert.deepEqual(attempts.slice(3),['range_products','b2c_stock','range_products'])
  assert.equal(count(),460)
  assert.deepEqual(await csv(),filtered)

  // Switching tabs during a slow read must neither expose partial results
  // nor launch another batch. Empty inventory is a valid result.
  const empty=fs.writeBatch(db)
  for(let i=0;i<sizes.b2c_stock;i++) empty.delete(fs.doc(db,'b2c_stock',String(i)))
  await empty.commit()
  let release
  slowStock=new Promise(resolve=>{release=resolve})
  await mount('slow')
  await revisit()
  assert.ok(button('CSV').disabled)
  assert.equal(attempts.length,3)
  release()
  await wait(ready)
  assert.equal(count(),400)
  assert.ok(!button('CSV').disabled)
  assert.ok(document.body.textContent.includes('0In finished goods'))
  assert.deepEqual(await csv(),filtered)
})
