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

test('ERP lookup reads and import guards', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-erp-'+Date.now() })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const { window } = new JSDOM('<div id="root"></div>', { url:'http://fictional.test' })
  Object.assign(globalThis, { window, document:window.document, HTMLElement:window.HTMLElement,
    Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/erp-products-'))
  const root = createRoot(document.querySelector('#root'))
  t.after(async () => {
    await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__erp']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const sizes = {customers:100,suppliers:60,range_products:300}
  const batch = fs.writeBatch(db)
  for (const [name,n] of Object.entries(sizes)) for (let i=0;i<n;i++) {
    const row = name==='range_products' ? {design_code:'D'+(1000+i),design_no:String(1000+i),format_code:'001'}
      : {company_name:'Demo '+i,name:'Demo '+i,erp_code:'X'+i}
    batch.set(fs.doc(db,name,String(i)),row)
  }
  await batch.commit()
  let failure, gate, denied=false, transactionsUntilFailure
  const reads=[], attempts=[]
  const intercept = read => async q => {
    const key=Object.keys(sizes).find(k=>fs.queryEqual(q,fs.collection(db,k)))
    if (failure==='parts' && fs.queryEqual(q,fs.query(fs.collection(db,'range_components'),fs.orderBy('code')))) throw Error('Parts offline')
    if (key) {
      attempts.push(key)
      if (gate) await gate
      if (failure===key) throw Error('Demo offline')
    }
    const snap=await read(q)
    if (key) reads.push([key,snap.size])
    return snap
  }
  globalThis.__erp={db,runTransaction:async (...args)=>{
    if (transactionsUntilFailure && --transactionsUntilFailure===0) throw Error('Interrupted batch')
    return fs.runTransaction(...args)
  },getDocs:intercept(fs.getDocs),getDocsFromServer:intercept(fs.getDocsFromServer),
    can:()=>!denied,lookup:async entity=> entity==='item'
      ? ['D1000-001-C','D8888-001-C'].map(code=>({code,name:'Demo item',has_bom:true,type:'FG'}))
      : ['X0','NEW'].map(code=>({code,name:'Demo '+entity+' '+code,active:true}))}
  const entry=join(scratch,'page.mjs')
  await build({stdin:{contents:`
    export {default as Page, importErpSuppliers} from './src/pages/ErpLookup'
    export {importErpCustomers} from './src/domain/customer'
    export {applyErpProduct} from './src/erpProductImport'
  `,resolveDir:process.cwd(),loader:'jsx'},outfile:entry,bundle:true,platform:'node',format:'esm',
    packages:'external',jsx:'automatic',plugins:[{name:'fixture',setup(b) {
      b.onResolve({filter:/^firebase\/firestore$/},a=>a.namespace==='fixture'
        ? {path:a.path,external:true} : {path:'firestore',namespace:'fixture'})
      b.onResolve({filter:/^\.{1,2}\/(firebase|erpApi|access|components\/ErpProductImport)$/},a=>({path:a.path.split('/').pop(),namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:{
        firestore:'export * from "firebase/firestore";export const {getDocs,getDocsFromServer,runTransaction}=globalThis.__erp',
        firebase:'export const {db}=globalThis.__erp; export const authHeader=()=>{throw Error("No live API")}',
        erpApi:'export const erpLookup=globalThis.__erp.lookup,erpBom=async()=>[],erpLines=async()=>[],erpSyncStatus=async()=>null,erpItemImages=async()=>({})',
        access:'export const useCan=()=>globalThis.__erp.can',
        ErpProductImport:'export default function Preview(){return null}',
      }[a.path]}))
    }}]})
  const api=await import(entry)
  const button = label=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===label)
  const wait = async predicate => {
    for (let i=0;i<200&&!predicate();i++) await act(async()=>{await delay(15)})
    assert.ok(predicate(),document.body.textContent.slice(0,260))
  }
  const render = async key=>act(async()=>root.render(React.createElement(api.Page,{key})))
  const click=async label=>act(async()=>button(label).click())
  const row=code=>[...document.querySelectorAll('tbody tr')].find(tr=>tr.textContent.includes(code))
  window.confirm=()=>true
  window.alert=()=>{}
  await render('first')
  await wait(()=>row('NEW'))
  await wait(()=>reads.length>0)
  await act(async()=>delay(100))
  assert.deepEqual(reads,[['customers',100]])
  const box = code=>row(code)?.querySelector('input[type=checkbox]')
  assert.ok(box('X0').disabled)
  assert.ok(!box('NEW').disabled)
  await click('Invoices')
  await wait(()=>row('NEW'))
  assert.equal(reads.length,1)
  await click('Suppliers')
  await wait(()=>row('NEW') && reads.some(([k])=>k==='suppliers'))
  assert.deepEqual(reads[1],['suppliers',60])
  await click('Items')
  await wait(()=>row('D8888') && reads.some(([k])=>k==='range_products'))
  console.log('Then items',reads)
  assert.deepEqual(reads[2],['range_products',300])
  assert.match(row('D1000').textContent,/in app/)
  assert.ok(button('Import'))
  await click('Customers')
  await wait(()=>box('NEW'))
  assert.equal(attempts.length,3)

  // A different operator links an existing random-ID record after page load.
  await fs.setDoc(fs.doc(db,'customers','legacy'),{company_name:'Original',erp_code:' new '})
  await act(async()=>box('NEW').click())
  await click('Import as Customers')
  await wait(()=>box('NEW').disabled && row('NEW').textContent.includes('in app'))
  assert.equal((await fs.getDocs(fs.collection(db,'customers'))).size,101)

  failure='customers'
  await render('error')
  await wait(()=>button('Retry'))
  assert.ok(box('NEW').disabled && box('X0').disabled)
  assert.equal(document.querySelector('thead input').disabled,true)
  failure=null
  await click('Retry')
  await wait(()=>row('X0')?.textContent.includes('in app'))
  let release
  gate=new Promise(resolve=>{release=resolve})
  await click('Suppliers')
  await wait(()=>box('NEW'))
  assert.ok(box('NEW').disabled)
  await click('Invoices')
  gate=null
  release()
  await wait(()=>row('NEW'))
  assert.ok(!box('NEW'))
  await click('Suppliers')
  await wait(()=>box('NEW') && !box('NEW').disabled)
  await act(async()=>box('NEW').click())
  failure='suppliers'
  await click('Import as Suppliers')
  await wait(()=>button('Retry'))
  assert.equal((await fs.getDocs(fs.collection(db,'suppliers'))).size,60)
  failure=null
  await click('Retry')
  await wait(()=>button('Import as Suppliers'))
  await click('Import as Suppliers')
  await wait(()=>row('NEW')?.textContent.includes('in app'))
  assert.equal((await fs.getDocs(fs.collection(db,'suppliers'))).size,61)

  denied=true
  const previous=attempts.length
  await render('restricted')
  await wait(()=>box('X0'))
  assert.ok(box('X0').disabled)
  await click('Suppliers')
  await wait(()=>box('NEW'))
  assert.ok(box('NEW').disabled)
  await click('Items')
  await wait(()=>row('D8888'))
  assert.ok(!button('Import'))
  assert.equal(attempts.length,previous)
  denied=false
  for (const [name,importRows] of [['customers',api.importErpCustomers],['suppliers',api.importErpSuppliers]]) {
    const batch=[{code:' Mixed ',name:'First'},{code:'mixed',name:'Other'}]
    const count=async()=> (await fs.getDocs(fs.collection(db,name))).size
    const start=await count()
    failure=name
    await assert.rejects(importRows(batch),/offline/)
    failure=null
    await assert.rejects(importRows([...batch,{code:'  '}]),/code missing/)
    assert.equal(await count(),start)
    const results=await Promise.all([importRows(batch),importRows(batch.slice().reverse())])
    assert.equal(results.flatMap(r=>r.created).length,1)
    assert.equal((await importRows(batch)).created.length,0)
    assert.equal(await count(),start+1)
    const group=[{code:'PARTIAL-1',name:'Original'},{code:'PARTIAL-2',name:'Remaining'}]
    transactionsUntilFailure=2
    await assert.rejects(importRows(group),/Interrupted batch/)
    assert.equal(await count(),start+2)
    const retried=await importRows(group)
    assert.equal(retried.created.length,1)
    assert.deepEqual(retried.skipped,['PARTIAL-1'])
    assert.equal(await count(),start+3)
    const winner=await fs.getDocs(fs.query(fs.collection(db,name),fs.where('erp_code','==','PARTIAL-1')))
    assert.equal(winner.size,1)
    assert.equal(winner.docs[0].data()[name==='customers'?'company_name':'name'],'Original')
    await fs.updateDoc(winner.docs[0].ref,{erp_code:'REASSIGNED'})
    await assert.rejects(importRows(group),/different ERP code/)
    assert.equal(await count(),start+3)
  }
  const preview={base:'D8888-001',name:'Demo',components:[{code:'DEMO-1',qty:2}]}
  const components=()=>fs.getDocs(fs.collection(db,'range_components'))
  failure='parts'
  await assert.rejects(api.applyErpProduct(preview),/Parts offline/)
  failure='range_products'
  await assert.rejects(api.applyErpProduct(preview),/offline/)
  failure=null
  await assert.rejects(api.applyErpProduct({...preview,base:'D1000-001'}),/already/)
  assert.equal((await components()).size,0)
  const imported=await api.applyErpProduct(preview)
  await assert.rejects(api.applyErpProduct(preview),/already/)
  assert.equal((await components()).size,1)
  const design=(await fs.getDoc(fs.doc(db,'range_products',imported.productId))).data()
  assert.equal(design.active,false)
  assert.equal(design.critical_components[0].qty_per_unit,2)
  const races=await Promise.allSettled([1,2].map(()=>api.applyErpProduct({...preview,base:'D8889-001'})))
  assert.equal(races.filter(r=>r.status==='fulfilled').length,1)
  assert.equal((await components()).size,1)
  assert.equal((await fs.getDocs(fs.collection(db,'range_products'))).size,302)
})
