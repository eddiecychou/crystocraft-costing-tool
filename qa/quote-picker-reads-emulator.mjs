import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('Add Products reads per quote and user', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-quote-picker' })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const { window } = new JSDOM('<div id="root"></div>', { url:'http://fictional.test' })
  Object.assign(globalThis, { window, document:window.document, HTMLElement:window.HTMLElement,
    Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', { recursive:true })
  const scratch = await mkdtemp(resolve('qa/out/quote-picker-'))
  const root = createRoot(document.querySelector('#root'))
  t.after(async () => {
    await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__picker']) delete globalThis[k]
    await rm(scratch, {recursive:true,force:true})
  })
  const batch = fs.writeBatch(db)
  for (let i=0; i<160; i++) batch.set(fs.doc(db,'products','p'+i), { name:'Gift '+i })
  const variants = [{sku:'BLUE',ws_price_usd:12},{sku:'BLUE',ws_price_usd:15}]
  for (let i=0; i<300; i++) batch.set(fs.doc(db,'range_products','r'+i), { description:'Design '+i, variants })
  await batch.commit()

  let gate, fail, offline, calls=0, reads=0, singles=0
  const qa = globalThis.__picker = {
    db, id:'q1', items:[],
    async getDocs(q) {
      calls++
      if (fail) throw Error('fictional outage')
      await gate
      const snap = await fs.getDocs(q)
      reads += snap.size
      return snap
    },
    async getDocFromServer(ref) {
      singles++
      if (offline) throw Error("fictional verification failure")
      return fs.getDocFromServer(ref)
    },
  }
  const mocks = {
    firebase:'export const {db}=globalThis.__picker',
    'firebase/firestore':'export * from "real-firestore"; export const {getDocs,getDocFromServer}=globalThis.__picker',
    'react-router-dom':'export const useNavigate=()=>null, useParams=()=>({id:globalThis.__picker.id}), Link=({children})=>children',
    useQuoteDraft:'export default id=>({quote:{id,quote_currency:"HKD",usd_to_hkd:8},items:globalThis.__picker.items,recoveries:[],edit:fn=>{globalThis.__picker.added=fn({items:globalThis.__picker.items}).items}})',
    useQuoteCopy:'export default ()=>({})',
    access:'export const useCan=()=>()=>false',
    bankAccounts:'export const listBankAccounts=async()=>[],formatBankDetails=()=>""',
    quoteDocument:'export const deleteUploadedQuote=()=>{}',
    QuoteOrderRecovery:'export const QuoteOrderHistory=()=>null',
    brandGallerySession:'export const gallerySession=()=>{}',
    'brandGalleryUrls':'export const galleryReference=()=>false',
    'quotes.js':'export const quoteTierTotals=()=>[],QUOTE_STATUS_OPTIONS=[]',
  }
  for (const k of ['QuoteExport','BankDetailsPicker','QuoteSaveBar','QuoteItem','UploadedQuoteDetail','ConfirmDialog'])
    mocks[k]='export default ()=>null'
  const entry = join(scratch,'page.mjs')
  await build({entryPoints:['src/pages/QuoteDetail.jsx'],outfile:entry,bundle:true,platform:'node',format:'esm',
    packages:'external',jsx:'automatic',plugins:[{name:'fixture',setup(b) {
      b.onResolve({filter:/^real-firestore$/},()=>({path:'firebase/firestore',external:true}))
      b.onResolve({filter:/.*/},a=>{
        const key=a.path.startsWith('.')?basename(a.path):a.path
        if (Object.hasOwn(mocks,key)) return {path:key,namespace:'mock'}
      })
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:mocks[a.path]}))
    }}]})
  const Page = (await import(entry)).default
  const render = (uid='staff') => act(async()=>root.render(React.createElement(Page,{uid})))
  const button = label => [...document.querySelectorAll('button')].find(b=>b.textContent===label)
  const rows = () => [...document.querySelectorAll('button[aria-pressed]')]
  const click = async target => {
    const b = typeof target==='string'?button(target):target
    assert.ok(b && !b.disabled,String(target))
    await act(async()=>b.click())
  }
  const wait = async predicate => {
    for (let i=0;i<250&&!predicate();i++) await act(async()=>{await delay(10)})
    assert.ok(predicate(),document.body.textContent.slice(-240))
  }
  const open = async (n=160) => { await click('+ Add Products'); await wait(()=>rows().length===n) }
  const range = async () => { await click('Crystocraft Range'); await wait(()=>rows().length===600) }
  await render()
  assert.equal(calls,0)
  const baseline = process.env.QUOTE_PICKER_BASELINE==='1'
  for (let i=0;i<5;i++) {
    await open()
    if (!i) assert.equal(reads,160)
    await click('Cancel')
  }
  console.log('5 Gifts openings', {calls,reads})
  assert.equal(reads,baseline?800:160)
  qa.id='q2'
  await render()
  calls=reads=0
  for (let i=0;i<5;i++) {
    await open()
    await range()
    await click('Corporate Gifts')
    await click('Cancel')
  }
  console.log('5 mixed openings', {calls,reads})
  assert.deepEqual([calls,reads],baseline?[10,2300]:[2,460])
  if (baseline) return
  const select = async index => click(rows()[index])
  await open()
  const search = document.querySelector('input[placeholder="Search products…"]')
  await act(async()=>{ search.value='Gift 159'; Simulate.change(search) })
  assert.equal(rows().length,1)
  await select(0)
  await range()
  await select(0)
  await select(1)
  await click('Add 3 Products')
  await wait(()=>qa.added)
  assert.equal(singles,2)
  assert.equal(qa.added[0].product_id,'p159')
  assert.deepEqual(qa.added.slice(1).map(r=>[r.product_variant_index,r.tiers[0].price]),[[0,96],[1,120]])
  console.log('3 cached choices across 2 documents', { singles })
  qa.items=qa.added
  qa.added=null
  await render()
  await open(159)
  assert.ok(!rows().some(b=>b.textContent.includes('Gift 159')))
  await click('Crystocraft Range')
  await wait(()=>rows().length===598)
  await click('Cancel')
  assert.equal(calls,2)

  qa.items=[]
  await render()
  await open()
  await select(0)
  await range()
  await select(0)
  await fs.updateDoc(fs.doc(db,'range_products/r0'),{variants:[{sku:'BLUE',ws_price_usd:20},variants[1]]})
  await click('Add 2 Products')
  await wait(()=>document.body.textContent.includes('Refresh Crystocraft Range'))
  assert.equal(qa.added,null)
  await click('Refresh')
  await wait(()=>rows().length===600)
  assert.match(rows()[0].textContent,/20\.00/)
  assert.ok(button('Add 1 Product'))
  await select(0)
  await click('Add 2 Products')
  await wait(()=>qa.added)
  assert.equal(qa.added[1].tiers[0].price,160)
  assert.equal(calls,3)
  assert.equal(reads,760)

  fail=true
  await render('other-user')
  await click('+ Add Products')
  await wait(()=>button('Retry'))
  fail=false
  await click('Retry')
  await wait(()=>rows().length===160)
  await click('Cancel')
  assert.equal(calls,5)
  qa.id='q3'
  await render()
  let release
  gate=new Promise(resolve=>{release=resolve})
  await click('+ Add Products')
  await click('Cancel')
  await click('+ Add Products')
  assert.equal(calls,6)
  await act(async()=>release())
  await wait(()=>rows().length===160)
  await click('Cancel')

  await open()
  await select(0)
  qa.added=null
  offline=true
  await click('Add 1 Product')
  await wait(()=>document.body.textContent.includes('Could not check selected products'))
  assert.equal(qa.added,null)
  offline=false
  await fs.deleteDoc(fs.doc(db,'products/p0'))
  await click('Add 1 Product')
  await wait(()=>document.body.textContent.includes('Refresh Corporate Gifts'))
  assert.equal(qa.added,null)
  await click('Refresh')
  await wait(()=>rows().length===159)
  assert.equal(document.querySelectorAll('[aria-pressed=true]').length,0)
  const beforeFreshAdd=singles
  await select(0)
  await click('Add 1 Product')
  await wait(()=>qa.added)
  assert.equal(singles,beforeFreshAdd)
  assert.equal(qa.added.length,1)
})
