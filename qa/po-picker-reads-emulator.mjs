import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, readFile } from 'node:fs/promises'
import { resolve, join, basename, dirname } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('PO picker reads, mixed links, refresh, retries and live Range updates', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-po' })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const dom = new JSDOM('<div id="root"></div>', {url:'http://po.test'})
  const { window } = dom
  Object.assign(globalThis, { window, document:window.document, sessionStorage:window.sessionStorage,
    HTMLElement:window.HTMLElement, Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/po-'))
  const baseline = process.env.PO_BASELINE
  let root, saved, fail = false, gate
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','sessionStorage','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__po']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const lines = ['Ruby','Sapphire','Chrome','Gold','Ruby','Violet'].map((colour,i)=>({
    code:i===2?'QA-C':i===3?'QA-G':'ITEM-'+i, description:colour, qty:10+i, unit:'pcs', unit_price:3,
  }))
  const order = fs.doc(db,'purchase_orders','fixture')
  const writes = [
    [order,{supplier_id:'vendor',supplier_name:'Demo',lines,status:'draft'}],
    [fs.doc(db,'suppliers','vendor'),{name:'Demo'}],
  ]
  for (let i=0;i<862;i++) writes.push([fs.doc(db,'range_components','r'+i),
    {code:['QA-C','QA-G'][i] || 'PART-'+i,name:['Chrome','Gold'][i] || 'Metal '+i}])
  for (let i=0;i<160;i++) {
    const p=fs.doc(db,'products','p'+i)
    writes.push([p,{name:'Gift '+i}])
    for (const colour of ['Ruby','Sapphire']) writes.push([fs.doc(p,'components',colour+i),{name:colour+' '+i}])
  }
  for (let i=0;i<writes.length;i+=400) {
    const batch=fs.writeBatch(db)
    for (const [ref,data] of writes.slice(i,i+400)) batch.set(ref,data)
    await batch.commit()
  }
  const counts={products:0,components:0,scans:0,queries:0,checks:0,listeners:0,initialRows:0}
  const qa=globalThis.__po={
    db, id:'fixture', navigate:path=>{saved=path},
    async getDocs(q) {
      if(q.path==='products') {
        counts.scans++
        if(fail) throw Error('Fictional outage')
        await gate
      }
      const snap=await fs.getDocs(q)
      if(q.path==='products') counts.products+=snap.size
      else if(q.path?.endsWith('/components')) {counts.queries++;counts.components+=snap.size}
      else if(fs.queryEqual(q,fs.query(fs.collection(db,'range_components'),fs.limit(1)))) counts.checks+=snap.size
      return snap
    },
    onSnapshot(q,next,error) {
      counts.listeners++
      let first=true
      return fs.onSnapshot(q,snap=>{
        if (first) counts.initialRows+=snap.size
        first=false
        next(snap)
      },error)
    },
  }
  const entry = join(scratch,'page.mjs')
  const mocks = {
    firebase:'export const {db}=globalThis.__po,auth={currentUser:{uid:"test"}},storage={},authHeader=()=>{},authedUser=()=>null',
    'firebase/firestore':'export * from "real-firestore";export const {getDocs,onSnapshot}=globalThis.__po',
    'react-router-dom':'export const useNavigate=()=>globalThis.__po.navigate, useSearchParams=()=>[new URLSearchParams()], useParams=()=>({id:globalThis.__po.id}), Link=({children})=>children',
  }
  await build({ entryPoints:['src/pages/PurchaseOrderForm.jsx'],outfile:entry,bundle:true,platform:'node',format:'esm',
    packages:'external',jsx:'automatic',loader:{'.png':'dataurl','.ttf':'dataurl'},
    plugins:[{ name:'local-po',setup(b) {
      b.onResolve({filter:/^real-firestore$/},()=>({path:'firebase/firestore',external:true}))
      b.onResolve({filter:/.*/},a=>{
        const key=a.path.startsWith('.')?basename(a.path):a.path
        if (Object.hasOwn(mocks,key)) return {path:key,namespace:'mock'}
      })
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:mocks[a.path]}))
      if (baseline) b.onLoad({filter:/\/(PurchaseOrderForm\.jsx|ComponentLinkPicker\.jsx)$/},async a=>({
        contents:await readFile(join(baseline,basename(a.path)),'utf8'),loader:'jsx',resolveDir:dirname(a.path)
      }))
    }}],
  })
  const Page = (await import(entry)).default
  const button = (name,i=0) => [...document.querySelectorAll('button')].filter(b=>b.textContent.trim()===name)[i]
  const click = el => act(async()=>Simulate.click(el))
  const until = async check => {
    for(let i=0;i<500&&!check();i++) await act(async()=>delay(15))
    assert.ok(check(), String(check)+' '+JSON.stringify(counts))
  }
  const links=()=>[...document.querySelectorAll('button')].filter(b=>b.textContent.includes('Link component'))
  const search=()=>document.querySelector('input[placeholder^="Search component"]')
  const find=text=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes(text))
  const mount=async()=>{
    if(root) await act(async()=>root.unmount())
    root=createRoot(document.getElementById('root'))
    await act(async()=>root.render(React.createElement(Page)))
    await until(()=>document.querySelectorAll('#po-component-codes option').length===500)
  }
  await mount()
  await until(()=>links().length===6)
  assert.equal(counts.scans,0)
  const expected=[]
  for(const [i,name] of ['Ruby 0','Sapphire 1','QA-C','QA-G','Ruby 0','Sapphire 159'].entries()) {
    await click(links()[0])
    const scans=baseline?i+1:1
    await until(()=>find('Corp Gift (320)') && counts.initialRows===862*(baseline?i+2:1))
    assert.equal(search().value,'')
    const range=i===2||i===3
    if(range) await click(find('Crystocraft Range ('))
    await act(async()=>Simulate.change(search(),{target:{value:name}}))
    const number=name.split(' ')[1]
    const row=find(name+(range?'':'Gift '+number))
    assert.ok(row,name)
    await click(row)
    expected.push(range?{type:'range',component_id:'r'+(i-2),label:name}:
      {type:'corp',product_id:'p'+number,component_id:name.replace(' ',''),label:name})
    assert.equal(links().length,5-i)
    assert.equal(counts.scans,scans)
    if(i===0 || i===5) console.log('Openings',i+1,counts)
  }
  const scans=baseline?6:1
  assert.deepEqual(counts,{products:160*scans,components:320*scans,scans,queries:160*scans,
    checks:baseline?7:1,listeners:baseline?7:1,initialRows:862*(baseline?7:1)})
  await act(async()=>Simulate.submit(document.querySelector('form')))
  await until(()=>saved)
  assert.equal(saved,'/purchase-orders/fixture')
  const result=(await fs.getDoc(order)).data()
  assert.deepEqual(result.lines.map(l=>l.linked),expected)
  assert.deepEqual(result.lines.map(l=>l.qty),lines.map(l=>l.qty))
  assert.deepEqual(result.linked_component_ids,[...new Set(expected.map(l=>l.component_id))])
  assert.equal(result.total,225)
  await mount()
  await until(()=>document.querySelectorAll('[title="Unlink"]').length===6)
  if(baseline) return
  await click(document.querySelector('[title="Unlink"]'))
  fail=true
  await click(links()[0])
  await until(()=>button('Retry'))
  fail=false
  let release
  gate=new Promise(resolve=>{release=resolve})
  await click(button('Retry'))
  await click(document.querySelector('.fixed h2').parentElement.querySelector('button:last-child'))
  await click(links()[0])
  release()
  await until(()=>find('Corp Gift (320)'))
  assert.equal(counts.scans,3)
  await fs.setDoc(fs.doc(db,'products','p0','components','new'),{name:'New colour'})
  await click(button('Refresh'))
  await until(()=>find('Corp Gift (321)'))
  assert.ok(find('New colour'))
  await click(find('Crystocraft Range ('))
  await act(async()=>Simulate.change(search(),{target:{value:'QA-LIVE'}}))
  await act(async()=>fs.setDoc(fs.doc(db,'range_components','live'),{name:'New plating',code:'QA-LIVE'}))
  await until(()=>find('QA-LIVE'))
  await click(find('QA-LIVE'))
  assert.equal(counts.scans,4)
  assert.equal(counts.listeners,2)
  assert.deepEqual((await fs.getDoc(order)).data().lines,result.lines)

  // A second draft in the same mounted form must not inherit the old lookup.
  const second=fs.doc(db,'purchase_orders','second')
  await fs.setDoc(second,{supplier_id:'vendor',supplier_name:'Demo',lines:lines.slice(0,3),status:'draft'})
  await fs.updateDoc(fs.doc(db,'products','p0','components','new'),{name:'Updated colour'})
  qa.id='second'
  saved=null
  await act(async()=>root.render(React.createElement(Page)))
  await until(()=>links().length===3)
  for (const name of ['Updated colour','Ruby 0Gift 0','Sapphire 1Gift 1']) {
    await click(links()[0])
    await until(()=>find(name))
    await click(find(name))
  }
  assert.equal(counts.scans,5)
  await act(async()=>Simulate.submit(document.querySelector('form')))
  await until(()=>saved)
  assert.equal(saved,'/purchase-orders/second')
  const secondResult=(await fs.getDoc(second)).data()
  assert.deepEqual(secondResult.linked_component_ids,['new','Ruby0','Sapphire1'])
  assert.equal(secondResult.total,99)
  assert.deepEqual((await fs.getDoc(order)).data().lines,result.lines)
})
