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

test('Copy Existing lookup reads, retries, search and copied fields', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-copy' })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const dom = new JSDOM('<div id="root"></div>', {url:'http://copy.test'})
  const { window } = dom
  Object.assign(globalThis, { window, document:window.document, sessionStorage:window.sessionStorage,
    HTMLElement:window.HTMLElement, Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/copy-'))
  const baseline = process.env.COPY_BASELINE
  let root, saved, fail = false, gate
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','sessionStorage','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__copy']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const batch=fs.writeBatch(db)
  for(let i=0;i<160;i++){
    const p=fs.doc(db,'products','p'+i)
    batch.set(p,{name:'Design '+i})
    for(const side of ['L','R']) batch.set(fs.doc(p,'components',side),{
      name:'Part '+i+side, spec:'Metal '+i+side, notes:'Keep me', unit:'set', sort_order:side==='L'?0:1, qty_per_product:3,
    })
  }
  const source=fs.doc(db,'products/p1/components/L')
  for(const i of [0,1]) batch.set(fs.doc(source,'images','img'+i),{
    file_url:'fictional-'+i+'.png', sort_order:i, storage_path:'original/'+i,
  })
  batch.set(fs.doc(source,'supplier_quotes','private'),{unit_cost:12})
  await batch.commit()
  const counts={products:0,components:0,scans:0,queries:0}
  const qa=globalThis.__copy={
    id:'p0',db,supply:true,navigate:path=>{saved=path},
    async getDocs(q){
      const products=fs.queryEqual(q,fs.query(fs.collection(db,'products'),fs.orderBy('name')))
      if(products){
        counts.scans++
        if(fail) throw Error('Test outage')
        await gate
      }
      const result=await fs.getDocs(q)
      if(products) counts.products+=result.size
      if(q.path?.endsWith('/components')) {
        counts.queries++
        counts.components+=result.size
      }
      return result
    },
  }
  const entry = join(scratch,'page.mjs')
  const mocks = {
    access:'export const useCan=()=>k=>k==="supply" && globalThis.__copy.supply',
    customer:'export const RETAIL_TAG="Retail"',
    ImageGallery:'export default ()=>null',
    useScrollMemory:'export default ()=>()=>{}',
    firebase:'export const {db}=globalThis.__copy,auth={currentUser:{uid:"test"}},storage={},authHeader=()=>{},authedUser=()=>null',
    'firebase/firestore':'export * from "real-firestore";export const {getDocs}=globalThis.__copy',
    'react-router-dom':'export const useNavigate=()=>globalThis.__copy.navigate, useSearchParams=()=>[new URLSearchParams()], useParams=()=>({id:globalThis.__copy.id}), Link=({children})=>children',
  }
  await build({ entryPoints:['src/pages/ProductDetail.jsx'],outfile:entry,bundle:true,platform:'node',format:'esm',
    packages:'external',jsx:'automatic',loader:{'.png':'dataurl','.ttf':'dataurl'},
    plugins:[{ name:'local-copy',setup(b) {
      b.onResolve({filter:/^real-firestore$/},()=>({path:'firebase/firestore',external:true}))
      b.onResolve({filter:/.*/},a=>{
        const key=a.path.startsWith('.')?basename(a.path):a.path
        if (Object.hasOwn(mocks,key)) return {path:key,namespace:'mock'}
      })
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:mocks[a.path]}))
      if (baseline) b.onLoad({filter:/\/ProductDetail\.jsx$/},async a=>({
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
  const open=()=>click(button('+ Copy Existing'))
  const close=()=>click(button('×'))
  const rows=()=>[...document.querySelectorAll('.fixed button')].filter(b=>b.querySelector('p'))
  const input=()=>document.querySelector('.fixed input')
  const search=term=>act(async()=>Simulate.change(input(),{target:{value:term}}))
  const mount=async()=>{
    if(root) await act(async()=>root.unmount())
    root=createRoot(document.getElementById('root'))
    await act(async()=>root.render(React.createElement(Page)))
    await until(()=>document.querySelector('h1') && document.body.textContent.includes('Part 0L'))
  }
  await mount()
  assert.equal(counts.scans,0)
  await open()
  await until(()=>rows().length===318)
  console.log('First open',counts)
  assert.equal(counts.components,baseline?320:318)
  assert.ok(!rows().some(b=>b.textContent.includes('Part 0L')))
  await close()
  await open()
  await until(()=>rows().length===318)
  assert.equal(counts.scans,1)
  await search('DESIGN 159')
  assert.equal(rows().length,2)
  await search('part 1L')
  assert.equal(rows().length,1)
  await search('no match')
  assert.match(document.body.textContent,/No matching components/)
  await search('metal 1l')
  assert.equal(rows().length,1)
  await close()

  await mount()
  const prior={...counts}
  let release
  gate=new Promise(resolve=>{release=resolve})
  await open()
  await close()
  await open()
  release()
  const scans=baseline?2:1
  await until(()=>rows().length===318 && counts.queries===prior.queries+scans*(baseline?160:159))
  const delta=Object.fromEntries(Object.keys(counts).map(k=>[k,counts[k]-prior[k]]))
  console.log('Close and reopen during load',delta)
  assert.equal(delta.scans,scans)
  assert.equal(delta.products+delta.components,baseline?960:478)
  assert.equal(input().value,'')
  await search('metal 1l')
  await click(rows()[0])
  await until(()=>saved)
  assert.match(saved,/^\/products\/p0\/components\/[^/]+$/)
  const copied=fs.doc(db,saved.slice(1))
  const data=(await fs.getDoc(copied)).data()
  assert.deepEqual([data.name,data.spec,data.notes,data.unit,data.sort_order],['Part 1L','Metal 1L','Keep me','set',2])
  assert.equal((await fs.getDocs(copied.parent)).size,3)
  const images=await fs.getDocs(fs.query(fs.collection(copied,'images'),fs.orderBy('sort_order')))
  assert.deepEqual(images.docs.map(d=>d.data()),[0,1].map(i=>({file_url:'fictional-'+i+'.png',sort_order:i})))
  assert.equal((await fs.getDocs(fs.collection(copied,'supplier_quotes'))).size,0)
  assert.equal((await fs.getDoc(fs.doc(source,'images','img0'))).data().storage_path,'original/0')
  await act(async()=>root.unmount())
  root=null
  const cleanup=fs.writeBatch(db)
  for(const image of images.docs) cleanup.delete(image.ref)
  cleanup.delete(copied)
  await cleanup.commit()
  if(baseline) return
  await mount()
  fail=true
  await open()
  await until(()=>button('Retry'))
  fail=false
  await click(button('Retry'))
  await until(()=>rows().length===318)
  await fs.updateDoc(source,{name:'Changed'})
  await search('Changed')
  assert.equal(rows().length,0)
  await click(button('Refresh'))
  await until(()=>rows().length===1)
  assert.equal(rows()[0].querySelector('p').textContent,'Changed')
  qa.id='p1'
  await act(async()=>root.render(React.createElement(Page)))
  await until(()=>rows().length===318)
  assert.ok(rows().some(row=>row.textContent.includes('Part 0L')))
  assert.ok(!rows().some(row=>row.textContent.includes('Changed')))
  qa.id='p0'
  qa.supply=false
  await act(async()=>root.render(React.createElement(Page)))
  assert.ok(!button('+ Copy Existing') && !input())
  qa.supply=true
  await mount()
  const clear=fs.writeBatch(db)
  for(let i=1;i<160;i++) for(const side of ['L','R']) clear.delete(fs.doc(db,'products','p'+i,'components',side))
  await clear.commit()
  await open()
  await until(()=>document.body.textContent.includes('No components available from other products'))
  const total=counts.scans
  await close()
  await open()
  await until(()=>button('Refresh'))
  assert.equal(counts.scans,total)
})
