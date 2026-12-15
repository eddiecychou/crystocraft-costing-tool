import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, readFile } from 'node:fs/promises'
import { resolve, join, basename, dirname } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing'
import * as fs from 'firebase/firestore'

test('Previous supplier quote picker with fictional staff, products and exact terms', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const env = await initializeTestEnvironment({
    projectId: process.env.QUOTE_BASELINE ? 'demo-before-quotes' : 'demo-after-quotes',
    firestore: {host:'127.0.0.1',port:Number(host.split(':')[1]),rules:await readFile('firestore.rules','utf8')},
  })
  const db=env.authenticatedContext('staff').firestore()
  const dom = new JSDOM('<div id="root"></div>', {url:'http://previous.test'})
  const { window } = dom
  Object.assign(globalThis, { window, document:window.document, sessionStorage:window.sessionStorage,
    HTMLElement:window.HTMLElement, Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/previous-'))
  const baseline = process.env.QUOTE_BASELINE
  let root, saved, fail = false, gate
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    await env.cleanup()
    window.close()
    for (const k of ['window','document','sessionStorage','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__previous']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const quote = {
    supplier_id:'s',supplier_name:'Fictional Works', unit_cost:1.222, unit_cost_currency:'USD',
    moq:1000,tooling_sample_cost:155,tooling_sample_cost_currency:'RMB',
    sampling_lead_time_days:5,tooling_lead_time_days:13,production_lead_time_days:24,
    volume_tiers:[{min_qty:2000,unit_cost:1.111}],notes:'Private note',is_preferred:true,
    attachments:[{file_name:'Fictional.pdf'}],createdAt:fs.Timestamp.fromMillis(1000),
  }
  const path=(i,side='A')=>'products/p'+i+'/components/'+side+'/supplier_quotes/original'
  await env.withSecurityRulesDisabled(async ctx=>{
    const seed=ctx.firestore()
    const writes=[
      ['users/staff',{role:'staff',modules:['products','supply']}],
      ['users/buyer',{role:'customer',status:'approved'}],
      ['users/sales',{role:'staff',modules:['products']}],
      ['suppliers/s',{name:quote.supplier_name}],
      ['range_components/r/supplier_quotes/range',{...quote,supplier_name:'Forbidden'}],
    ]
    for(let i=0;i<160;i++){
      writes.push(['products/p'+i,{name:'Model '+i}])
      for(const side of ['A','B']){
        writes.push(['products/p'+i+'/components/'+side,{name:'Part '+i+side}])
        if(i<40) writes.push([path(i,side),{...quote,createdAt:fs.Timestamp.fromMillis(1000*(i+1)),unit_cost:side==='A'?1.222:2.345}])
      }
    }
    for(let i=0;i<writes.length;i+=400){
      const batch=fs.writeBatch(seed)
      for(const [p,data] of writes.slice(i,i+400)) batch.set(fs.doc(seed,p),data)
      await batch.commit()
    }
  })
  const counts={docs:0,requests:0}
  let tracking=false
  const qa=globalThis.__previous={
    db,navigate:p=>{saved=p},
    async getDocs(q){
      if(!tracking) return fs.getDocs(q)
      counts.requests++
      if(fail) throw Error('Fictional outage')
      await gate
      const snap=await fs.getDocs(q)
      counts.docs+=snap.size
      if(!baseline) {
        assert.ok(snap.docs.every(d=>d.ref.path.startsWith('products/')))
        for(const uid of ['buyer','sales']){
          if(counts.requests===1){
            const denied=env.authenticatedContext(uid).firestore()
            await assertFails(fs.getDocs(fs.query(fs.collectionGroup(denied,'supplier_quotes'),
              fs.where(fs.documentId(),'>=',fs.doc(denied,'products','\u0000')),
              fs.where(fs.documentId(),'<',fs.doc(denied,'products!','_')))))
          }
        }
      }
      return snap
    },
    async getDoc(ref){
      const result=await fs.getDoc(ref)
      if(tracking){counts.requests++;counts.docs+=Number(result.exists())}
      return result
    },
  }
  const entry = join(scratch,'page.mjs')
  const mocks = {
    firebase:'export const {db}=globalThis.__previous,auth={currentUser:{uid:"test"}},storage={},authHeader=()=>{},authedUser=()=>null',
    'firebase/firestore':'export * from "real-firestore";export const {getDocs,getDoc}=globalThis.__previous',
    'react-router-dom':'export const useNavigate=()=>globalThis.__previous.navigate, useSearchParams=()=>[new URLSearchParams()], useParams=()=>({productId:"p159",componentId:"B"}), Link=({children})=>children',
  }
  await build({ entryPoints:['src/pages/SupplierQuoteForm.jsx'],outfile:entry,bundle:true,platform:'node',format:'esm',
    packages:'external',jsx:'automatic',loader:{'.png':'dataurl','.ttf':'dataurl'},
    plugins:[{ name:'local-copy',setup(b) {
      b.onResolve({filter:/^real-firestore$/},()=>({path:'firebase/firestore',external:true}))
      b.onResolve({filter:/.*/},a=>{
        const key=a.path.startsWith('.')?basename(a.path):a.path
        if (Object.hasOwn(mocks,key)) return {path:key,namespace:'mock'}
      })
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:mocks[a.path]}))
      if (baseline) b.onLoad({filter:/\/SupplierQuoteForm\.jsx$/},async a=>({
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
  const open=()=>click(button('Copy from Previous Quote'))
  const close=()=>click(button('×'))
  const rows=()=>[...document.querySelectorAll('.fixed button')].filter(b=>b.textContent.includes('Use →'))
  const input=()=>document.querySelector('.fixed input')
  const search=term=>act(async()=>Simulate.change(input(),{target:{value:term}}))
  root=createRoot(document.getElementById('root'))
  await act(async()=>root.render(React.createElement(Page)))
  await until(()=>button('Copy from Previous Quote'))
  tracking=true
  let release
  gate=new Promise(resolve=>{release=resolve})
  await open()
  if(!baseline){await close();await open()}
  release()
  await until(()=>rows().length===2)
  console.log('First lookup',counts)
  assert.deepEqual(counts,baseline?{docs:560,requests:481}:{docs:200,requests:121})
  assert.ok(rows().every(r=>r.textContent.includes('used in 40')&&r.textContent.includes('Part 39')))
  await search('MODEL 39')
  assert.equal(rows().length,2)
  await search('part 9a')
  assert.equal(rows().length,1)
  await search('fictional works')
  assert.equal(rows().length,2)
  await search('Forbidden')
  assert.equal(rows().length,0)
  await close()
  const prior={...counts}
  await open()
  await until(()=>rows().length===2)
  assert.deepEqual(counts,prior)
  if(!baseline){
    // A quote source must disappear when the catalogue no longer has quotes.
    await env.withSecurityRulesDisabled(async ctx=>{
      const seed=ctx.firestore()
      const batch=fs.writeBatch(seed)
      for(let i=0;i<40;i++) for(const side of ['A','B']) batch.delete(fs.doc(seed,path(i,side)))
      await batch.commit()
    })
    await click(button('Refresh'))
    await until(()=>document.body.textContent.includes('No quotes found.'))
    assert.equal(rows().length,0)
    await env.withSecurityRulesDisabled(async ctx=>{
      const seed=ctx.firestore()
      const batch=fs.writeBatch(seed)
      for(let i=0;i<40;i++) for(const side of ['A','B']) batch.set(fs.doc(seed,path(i,side)),
        {...quote,createdAt:fs.Timestamp.fromMillis(1000*(i+1)),unit_cost:side==='A'?1.222:2.345})
      await batch.commit()
    })
    fail=true
    await click(button('Refresh'))
    await until(()=>button('Retry'))
    fail=false
    await env.withSecurityRulesDisabled(async ctx=>{
      const seed=ctx.firestore()
      const batch=fs.writeBatch(seed)
      for(const p of [path('gone'),path(0,'gone'),path('nameless'),'products/p0/other/c/supplier_quotes/q']){
        batch.set(fs.doc(seed,p),{...quote,supplier_name:'Forbidden'})
      }
      batch.set(fs.doc(seed,'products/pnameless'),{active:true})
      batch.set(fs.doc(seed,'products/pnameless/components/A'),{name:'Other'})
      const {createdAt,...undated}=quote
      batch.set(fs.doc(seed,path(101)),{...undated,supplier_name:'Forbidden'})
      await batch.commit()
    })
    await click(button('Retry'))
    await until(()=>button('Refresh'))
    assert.equal(rows().length,2)
    assert.ok(!document.body.textContent.includes('Forbidden'))
  }
  tracking=false
  await click(rows().find(r=>r.textContent.includes('1.222 USD')))
  assert.equal(document.querySelector('#preferred').checked,false)
  assert.equal(document.querySelector('textarea').value,'')
  assert.equal(document.querySelector('[placeholder="0.000"]').value,'1.222')
  await act(async()=>Simulate.submit(document.querySelector('form')))
  await until(()=>saved)
  const snap=await fs.getDocs(fs.collection(db,'products/p159/components/B/supplier_quotes'))
  assert.equal(snap.size,1)
  const data=snap.docs[0].data()
  for(const key of Object.keys(quote)){
    if(!['createdAt','is_preferred','attachments','notes'].includes(key)) assert.deepEqual(data[key],quote[key],key)
  }
  assert.deepEqual([data.is_preferred,data.notes,data.attachments],[false,'',[]])
  assert.deepEqual((await fs.getDoc(fs.doc(db,path(0)))).data(),quote)
  // Full coverage is a control case for the expected limit on savings.
  await env.withSecurityRulesDisabled(async ctx=>{
    const seed=ctx.firestore()
    const batch=fs.writeBatch(seed)
    for(let i=40;i<160;i++) for(const side of ['A','B']) batch.set(fs.doc(seed,path(i,side)),
      {...quote,unit_cost:side==='A'?1.222:2.345})
    for(const d of snap.docs) batch.delete(fs.doc(seed,d.ref.path))
    for(const p of [path('gone'),path(0,'gone'),path('nameless'),'products/p0/other/c/supplier_quotes/q']) batch.delete(fs.doc(seed,p))
    await batch.commit()
  })
  await act(async()=>root.unmount())
  root=createRoot(document.getElementById('root'))
  await act(async()=>root.render(React.createElement(Page)))
  await until(()=>button('Copy from Previous Quote'))
  counts.docs=counts.requests=0
  tracking=true
  await open()
  await until(()=>rows().length===2)
  console.log('Every component quoted',counts)
  assert.deepEqual(counts,{docs:800,requests:481})
})
