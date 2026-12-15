import { initializeApp as initAdmin, deleteApp as deleteAdmin } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { handlePhotos } from '../netlify/functions/staff-brand-photos.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, readFile, writeFile } from 'node:fs/promises'
import { resolve, join, basename, dirname } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('Brand & Proposal catalogue reads, cross-section reuse, saving and exports', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-proposal' })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const dom = new JSDOM('<div id="root"></div>', {url:'http://proposal.test'})
  const { window } = dom
  Object.assign(globalThis, { window, document:window.document, sessionStorage:window.sessionStorage,
    HTMLElement:window.HTMLElement, Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/proposal-'))
  const baseline = process.env.PROPOSAL_BASELINE
  const originalFetch = globalThis.fetch
  const urls = []
  const downloads = []
  const create = URL.createObjectURL
  URL.createObjectURL = blob => { downloads.push(blob); return 'blob:fictional' }
  window.HTMLAnchorElement.prototype.click = () => {}
  const admin = initAdmin({projectId:'demo-proposal'}, 'proposal-qa')
  const server = getFirestore(admin)
  const verifyToken = async (uid, revoked) => { assert.equal(revoked,true); return {uid} }
  const request = (path, token) => new Request('http://proposal.test'+path, {headers:{Authorization:'Bearer '+token}})
  globalThis.fetch = async path => {
    if (path.startsWith('/api/staff-brand-photos?')) {
      const tally = counts
      if (fail==='photos') return new Response(null,{status:503})
      const response = await handlePhotos(request(path,'admin'),verifyToken,{
        doc: p => server.doc(p),
        collectionGroup: name => server.collectionGroup(name),
        getAll: (...args) => { tally.corporate+=args.length-1; return server.getAll(...args) },
      })
      assert.equal(response.status,200)
      tally.imageQueries++
      return response
    }
    assert.ok(path.startsWith('/api/download-image?'))
    urls.push(new URL(path, 'https://fictional.invalid').searchParams.get('url'))
    return new Response(await readFile('src/assets/logo.png'))
  }
  let root, counts, fail = '', gate
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    globalThis.fetch = originalFetch
    URL.createObjectURL = create
    await deleteAdmin(admin)
    await deleteApp(app)
    window.close()
    for (const key of ['window','document','sessionStorage','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__proposal']) delete globalThis[key]
    await rm(scratch,{recursive:true,force:true})
  })

  const proposal = id => fs.doc(db,'customers',id,'proposal','current')
  const ref = (id, collection='range_products') => ({collection,id,caption:'Caption '+id,image_id:null})
  const sections = [
    { heading:'First', product_refs:[ref('0'),ref('1'),{...ref('0','products'),image_id:'blue'}] },
    { heading:'Second', product_refs:[ref('0'),ref('2'),ref('1','products')] },
  ]
  const batch = fs.writeBatch(db)
  for (let i=0;i<319;i++) batch.set(fs.doc(db,'range_products',String(i)),{design_name:'Design '+i,gallery:['design'+i+'.png']})
  for (let i=0;i<160;i++) batch.set(fs.doc(db,'products',String(i)),{name:'Gift '+i,heroImage:'gift'+i+'.png'})
  for (const id of ['empty','mixed','another']) batch.set(fs.doc(db,'customers',id),{company_name:'Fictional '+id})
  batch.set(proposal('mixed'),{status:'draft',sections})
  batch.set(proposal('another'),{status:'draft',sections:[{heading:'Another',product_refs:[ref('9')]}]})
  for (const [i,id] of ['pink','blue','hidden'].entries()) batch.set(fs.doc(db,'products','0','images',id),{
    sort_order:i,visibility:id==='hidden'?'internal':'public',branded_for_customer_id:'mixed',file_url:id+'.png',
  })
  const roles = {admin:{role:'admin'},crm:{role:'staff',modules:['customers']},
    pending:{role:'customer',status:'pending'},suspended:{role:'customer',status:'suspended'},
    buyer:{role:'customer',status:'approved',modules:['customers','products']},catalogue:{role:'staff',modules:['products']},
    allowed:{role:'staff',modules:['customers','quotes']}}
  for (const [id,data] of Object.entries(roles)) batch.set(fs.doc(db,'users',id),data)
  await batch.commit()
  if (!baseline) {
    const api = '/api/staff-brand-photos?customer=mixed'
    for (const uid of ['pending','suspended','buyer','crm','catalogue','unknown','mcp-range-upload-service']) {
      assert.equal((await handlePhotos(request(api,uid),verifyToken,server)).status,403)
    }
    assert.equal((await handlePhotos(new Request('http://proposal.test'+api),verifyToken,server)).status,401)
    const paths = ['products/gone/images/orphan','crystal_products/0/images/other','products/1/images/theirs']
    try {
      for (const path of paths) await server.doc(path).set({file_url:'wrong.png',branded_for_customer_id:path.endsWith('theirs')?'another':'mixed'})
      const res = await handlePhotos(request(api,'allowed'),verifyToken,server)
      assert.match(res.headers.get('Cache-Control'),/no-store/)
      const {photos} = await res.json()
      assert.deepEqual(photos.map(p=>p.id),['blue','hidden','pink'])
      assert.ok(photos.every(p=>p.product_name==='Gift 0' && p.product_id==='0'))
    } finally {
      for (const path of paths) await server.doc(path).delete()
    }
  }

  const qa = globalThis.__proposal = {
    db,
    async getDocs(q) {
      const tally = counts
      if (q.path && q.path === fail) throw Error('Fictional outage')
      const snap = await fs.getDocs(q)
      const path = q.path || 'products/subcollection/images'
      if (path === 'products') tally.corporate += snap.size
      if (path === 'range_products') { tally.range += snap.size; await gate }
      if (path.endsWith('/images')) tally.imageQueries++
      return snap
    },
    async getDoc(d) {
      if (d.parent.path==='range_products') counts.range++
      if (d.parent.path==='products') counts.corporate++
      return fs.getDoc(d)
    },
  }
  const entry = join(scratch,'page.mjs')
  const mocks = {
    firebase:'export const {db}=globalThis.__proposal,auth={currentUser:{uid:"test"}},storage={},authHeader=()=>{},authedUser=()=>null',
    'firebase/firestore':'export * from "real-firestore";export const {getDocs,getDoc}=globalThis.__proposal',
    'react-router-dom':'export const useParams=()=>({id:globalThis.__proposal.id}), Link=({children})=>children',
    brandGallerySession:'export const gallerySession=async()=>{}',
  }
  await build({ entryPoints:['src/pages/CustomerBrand.jsx'],outfile:entry,bundle:true,platform:'node',format:'esm',
    packages:'external',jsx:'automatic',loader:{'.png':'dataurl','.ttf':'dataurl'},
    plugins:[{ name:'local-proposal',setup(b) {
      b.onResolve({filter:/^real-firestore$/},()=>({path:'firebase/firestore',external:true}))
      b.onResolve({filter:/.*/},a=>{
        const key=a.path.startsWith('.')?basename(a.path):a.path
        if (Object.hasOwn(mocks,key)) return {path:key,namespace:'mock'}
      })
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:mocks[a.path]}))
      if (baseline) b.onLoad({filter:/\/(CustomerBrand\.jsx|ProposalEditor\.jsx|CustomerBrandGallery\.jsx|customerAssets\.js)$/},async a=>({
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
  async function open(id) {
    if (root) await act(async()=>root.unmount())
    qa.id = id
    counts = {corporate:0,range:0,imageQueries:0}
    root=createRoot(document.getElementById('root'))
    await act(async()=>root.render(React.createElement(Page)))
    await until(()=>button('Save draft') && counts.imageQueries>=(baseline?320:1))
    if (baseline) await until(()=>counts.range===319)
  }
  function verify(label, corporate, range, photos) {
    console.log(label, counts)
    assert.deepEqual(counts, {corporate:baseline?480:corporate,range:baseline?319:range,imageQueries:(baseline?320:1)+photos})
  }
  await open('empty')
  verify('No proposal',0,0,0)
  await open('mixed')
  await until(()=>document.querySelector('[title="Design 2"]') && document.querySelector('[title="Gift 1"]') && counts.imageQueries>=(baseline?322:3))
  verify('Five distinct products',3,3,2)
  const activePhoto = () => document.querySelector('button.border-brand-500 img')
  await until(()=>activePhoto())
  assert.equal(activePhoto().getAttribute('src'),'blue.png')
  assert.ok(!document.querySelector('button.border-brand-500 img[src="hidden.png"]'))
  if (!baseline) {
    fail='range_products'
    await click(button('Add'))
    await until(()=>button('Retry'))
    assert.ok(document.querySelector('[title="Design 2"]'))
    fail=''
    let release
    gate=new Promise(resolve=>{release=resolve})
    await click(button('Retry'))
    await click(button('Done'))
    await click(button('Add',1))
    release()
  } else await click(button('Add',1))
  await until(()=>document.querySelectorAll('label input[type=checkbox]').length>=479)
  const search=document.querySelector('input[placeholder="Search products…"]')
  await act(async()=>Simulate.change(search,{target:{value:'Gift 159'}}))
  const added=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Gift 159'))
  assert.ok(added)
  await act(async()=>Simulate.change(added.querySelector('input')))
  await click(button('Done'))
  await click(button('Add'))
  await click(button('Done'))
  await until(()=>counts.imageQueries>=(baseline?323:4))
  verify('After picker and reopen',163,322,3)
  const area=document.querySelector('textarea[placeholder^="Why this"]')
  await act(async()=>Simulate.change(area,{target:{value:'Edited caption'}}))
  await click(button('Save draft'))
  await until(()=>document.body.textContent.includes('Saved '))
  const saved=(await fs.getDoc(proposal('mixed'))).data()
  assert.equal(saved.status,'draft')
  assert.equal(saved.sections[0].product_refs[0].caption,'Edited caption')
  assert.equal(saved.sections[0].product_refs[2].image_id,'blue')
  assert.deepEqual(saved.sections.map(s=>s.product_refs.map(r=>r.collection+':'+r.id)),[
    ['range_products:0','range_products:1','products:0'],['range_products:0','range_products:2','products:1','products:159']])
  await click(button('Export for AI mapping'))
  await until(()=>downloads.length===1)
  const json=JSON.parse(await downloads.pop().text())
  assert.equal(json.corporate_gift_catalogue.total_count,160)
  assert.equal(json.current_proposal.sections[0].product_refs[2].image_id,'blue')
  assert.equal(json.current_proposal.sections[0].product_refs[0].caption,'Edited caption')
  if (process.env.QA_PROPOSAL_OUT) await writeFile(join(process.env.QA_PROPOSAL_OUT,baseline?'before.json':'after.json'),JSON.stringify(json))
  await click(button('Download PDF preview'))
  await until(()=>downloads.length===1 || document.querySelector('.text-red-600'))
  assert.equal(downloads.length,1,document.querySelector('.text-red-600')?.textContent)
  const pdf=Buffer.from(await downloads.pop().arrayBuffer())
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-')
  assert.ok(urls.includes('blue.png') && !urls.includes('hidden.png'))
  if (process.env.QA_PROPOSAL_OUT) await writeFile(join(process.env.QA_PROPOSAL_OUT,baseline?'before.pdf':'after.pdf'),pdf)
  if (baseline) return
  sessionStorage.setItem('cd-collapse:mixed:proposal','1')
  await open('mixed')
  verify('Collapsed',1,0,0)
  await click(button('Proposal'))
  await until(()=>document.querySelector('[title="Design 2"]') && document.querySelector('[title="Gift 159"]'))
  assert.equal(document.querySelector('textarea[placeholder^="Why this"]').value,'Edited caption')
  assert.equal(activePhoto().getAttribute('src'),'blue.png')
  qa.id='another'
  await act(async()=>root.render(React.createElement(Page)))
  await until(()=>document.querySelector('[title="Design 9"]'))
  assert.ok(!document.querySelector('[title="Gift 159"]'))
  assert.ok(!document.querySelector('img[src="blue.png"]'))
  fail='photos'
  qa.id='empty'
  await act(async()=>root.render(React.createElement(Page)))
  await until(()=>button('Retry') && document.body.textContent.includes('Catalogue photos unavailable'))
  const previous=counts.imageQueries
  fail=''
  await click(button('Retry'))
  await until(()=>counts.imageQueries===previous+1 && !button('Retry'))
  qa.id='another'
  // A failed Corporate Gifts scan should be recoverable without reading Range twice.
  fail='products'
  await act(async()=>root.unmount())
  root=createRoot(document.getElementById('root'))
  await act(async()=>root.render(React.createElement(Page)))
  await until(()=>document.querySelector('[title="Design 9"]'))
  const rangeAtOpen=counts.range
  await click(button('Add'))
  await until(()=>button('Retry') && counts.range===rangeAtOpen+319)
  fail=''
  await click(button('Retry'))
  await until(()=>document.querySelectorAll('label input[type=checkbox]').length>=479)
  assert.equal(counts.range,rangeAtOpen+319)
})
