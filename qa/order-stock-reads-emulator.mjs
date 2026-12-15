import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, readFile } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp, onLog } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('metal stock library reads and order lifecycle', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-metal-'+Date.now() })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const { window } = new JSDOM('<div id="root"></div>', { url:'http://fictional.test' })
  Object.assign(globalThis, { window, document:window.document, HTMLElement:window.HTMLElement,
    Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  window.confirm = () => true
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/metal-stock-'))
  const root = createRoot(document.querySelector('#root'))
  t.after(async () => {
    onLog(null)
    fs.setLogLevel('error')
    await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__metal']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const order = id => fs.doc(db,'orders',id)
  const part = id => fs.doc(db,'range_components',id)
  const batch = fs.writeBatch(db)
  const codes = ['CHROME','GOLD','SHARED','LOOSE','EXTRA']
  for (let i=0;i<160;i++) {
    const code = codes[i] || 'PART-'+i
    batch.set(part(code),{code, name:'Fixture '+code, plating_code:['C','G'][i] || '', stock_qty:100,
      reserved_qty:5, ledger_seeded:true, movement_seq:0})
  }
  batch.set(fs.doc(db,'range_products','design'),{design_code:'9876', format_code:'001',
    critical_components:[{id:'CHROME',qty_per_unit:2},{code:'GOLD'},{code:'SHARED'}]})
  batch.set(order('open'),{label:'Fictional'})
  for (const [sku,qty] of [['D9876-001-C',10],['D9876-001-G',7]]) {
    batch.set(fs.doc(order('open'),'lines',sku),{item_code:sku,qty_ordered:qty,match_status:'manual',
      matched_product_ref:{collection:'range_products',id:'design'}})
  }
  batch.set(fs.doc(order('open'),'lines','loose'),{item_code:'LOOSE',qty_ordered:3})
  batch.set(fs.doc(order('open'),'lines','gap'),{item_code:'D8888-001-G',qty_ordered:1})
  const stored = [{component_id:'LOOSE',code:'LOOSE',qty:2}]
  batch.set(order('held'),{components_reserved:true, component_lines:stored})
  batch.set(order('done'),{components_committed:true, component_lines:stored})
  await batch.commit()

  const counts = () => ({calls:0, libraryRows:0, otherRows:0, targets:0, received:0})
  let stats = counts(), fail=false, gate
  let deferReserved=false, deliver
  globalThis.__metal = {db, onSnapshot(ref, callback) {
    return fs.onSnapshot(ref, snap => {
      if (deferReserved && snap.data()?.components_reserved) deliver=()=>callback(snap)
      else callback(snap)
    })
  }, async getDocs(q) {
    const library = fs.queryEqual(q,fs.query(fs.collection(db,'range_components'),fs.orderBy('code')))
    if (library) {
      stats.calls++
      if (gate) await gate
      if (fail) throw Error('Fictional outage')
    }
    const snap = await fs.getDocs(q)
    stats[library?'libraryRows':'otherRows'] += snap.size
    return snap
  }}
  // Count SDK Listen traffic separately. Concurrent getDocs calls may share a target.
  onLog(({args})=>{
    if (!String(args[1]).includes("RPC 'Listen'")) return
    const message = String(args[2])
    if (message.includes('addTarget') && message.includes('range_components')) stats.targets++
    if (message.includes('documentChange') && message.includes('/documents/range_components/')) stats.received++
  },{level:'debug'})
  fs.setLogLevel('debug')
  t.mock.method(console, 'log', (...args) => { if (!String(args[0]).includes('@firebase/firestore')) process.stdout.write(JSON.stringify(args)+'\n') })

  const baseline = process.env.STOCK_BASELINE
  const entry = join(scratch,'panel.mjs')
  await build({entryPoints:['src/components/OrderStockIssue.jsx'],outfile:entry,bundle:true,platform:'node',
    format:'esm',packages:'external',jsx:'automatic',plugins:[{name:'fixture',setup(b){
      if (baseline) b.onLoad({filter:/\/(OrderStockIssue\.jsx|orderStock\.js|criticalComponents\.js)$/},async a=>({
        contents:await readFile(join(baseline,basename(a.path)),'utf8'), loader:'jsx',
      }))
      b.onResolve({filter:/^firebase\/firestore$/},a=>a.namespace==='fixture'
        ? {path:a.path,external:true} : {path:'firestore',namespace:'fixture'})
      b.onResolve({filter:/^\.{1,2}\/firebase$/},()=>({path:'db',namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path==='db'
        ? 'export const {db}=globalThis.__metal'
        : 'export * from "firebase/firestore";export const {getDocs,onSnapshot}=globalThis.__metal'}))
    }}]})
  const Panel = (await import(entry)).default
  const button = label => [...document.querySelectorAll('button')].find(b=>b.textContent.includes(label))
  const wait = async predicate => {
    for (let i=0;i<250&&!predicate();i++) await act(async()=>{await delay(10)})
    assert.ok(predicate(), document.body.textContent.slice(-450))
  }
  const click = async label => {
    const b = button(label)
    assert.ok(b && !b.disabled,label)
    await act(async()=>b.click())
  }
  const render = async id => {
    await act(async()=>root.render(React.createElement(Panel,{key:baseline?id:undefined,orderId:id,orderLabel:'QA'})))
    await wait(()=>button({open:'not recorded',held:'Reserved',done:'Produced-in'}[id]))
    await act(async()=>{await delay(60)})
  }
  const values = code => [...document.querySelectorAll('tbody tr')].find(row=>row.cells[0].textContent.startsWith(code))
  const balance = code => [...values(code).cells].slice(1,4).map(c=>Number(c.textContent.trim()))
  await render('open')
  assert.deepEqual(stats,counts())
  await click('Component stock')
  await wait(()=>button('Reserve components') && document.querySelector('select'))
  console.log('Open',stats)
  assert.equal(stats.calls,baseline?2:1)
  assert.equal(stats.libraryRows,baseline?320:160)
  assert.equal(stats.otherRows,5)
  for (const [code,n] of [['CHROME',20],['GOLD',7],['SHARED',17],['LOOSE',3]]) {
    assert.deepEqual(balance(code),[n,95,95-n])
  }
  assert.equal(stats.targets,1)
  assert.equal(stats.received,160)
  for (const id of ['held','done']) {
    stats=counts()
    await render(id)
    await click('Component stock')
    await wait(()=>id==='held'?document.querySelector('select'):button('Reverse production-in'))
    await act(async()=>{await delay(120)})
    console.log(id,stats)
    assert.equal(stats.calls,id==='held'||baseline?1:0)
    assert.equal(stats.otherRows,0)
    assert.equal(stats.received,stats.calls*160)
  }

  let csv
  t.mock.method(URL,'createObjectURL',blob=>{csv=blob; return 'blob:fixture'})
  t.mock.method(window.HTMLAnchorElement.prototype,'click',()=>{})
  await click('Export CSV')
  await wait(()=>csv)
  assert.match(await csv.text(),/LOOSE.*Fixture LOOSE.*"2"/)

  await render('open')
  await click('Component stock')
  await wait(()=>button('Reserve components') && document.querySelector('select'))
  const add = async (code,n) => {
    const select=document.querySelector('select')
    const input=document.querySelector('input[placeholder="Qty"]')
    await act(async()=>{select.value=code;Simulate.change(select)})
    await act(async()=>{input.value=String(n);Simulate.change(input)})
    await click('Add')
  }
  await add('EXTRA',6)
  assert.deepEqual(balance('EXTRA'),[6,95,89])
  const requests=stats.calls
  await click('Component stock')
  await click('Component stock')
  assert.deepEqual(balance('EXTRA'),[6,95,89])
  assert.equal(stats.calls,requests)

  const storedData = async ref => (await fs.getDocFromServer(ref)).data()
  const stock = async (id,qty,reserved) => {
    const data=await storedData(part(id))
    assert.deepEqual([data.stock_qty,data.reserved_qty],[qty,reserved])
  }
  // Simulate the order listener delivering the new stage after reserve resolves.
  // The old panel could start a preview using the still-reserved balance here.
  deferReserved=true
  await click('Reserve components')
  await wait(()=>deliver && button('Reserve components') && !button('Reserve components').disabled)
  if (!baseline) assert.equal(stats.calls,requests)
  deferReserved=false
  await act(async()=>deliver())
  await wait(()=>button('Release reservation') && !button('Release reservation').disabled)
  const saved=await storedData(order('open'))
  assert.equal(saved.component_gaps.unmatched.length,1)
  assert.equal(saved.component_lines.length,5)
  await stock('EXTRA',100,11)
  await stock('CHROME',100,25)
  await stock('GOLD',100,12)
  await stock('SHARED',100,22)
  await stock('LOOSE',100,8)
  await click('Release reservation')
  await wait(()=>button('Reserve components') && !button('Reserve components').disabled)
  for (const id of codes) await stock(id,100,5)
  console.log('Chrome after release', balance('CHROME'))
  if (!baseline) assert.deepEqual(balance('CHROME'),[20,95,75])
  await click('Reserve components')
  await wait(()=>button('Production-in (consume)') && !button('Production-in (consume)').disabled)
  await click('Production-in (consume)')
  await wait(()=>button('Reverse production-in') && !button('Reverse production-in').disabled)
  await stock('CHROME',80,5)
  await stock('SHARED',83,5)
  await click('Reverse production-in')
  await wait(()=>button('Reserve components') && !button('Reserve components').disabled)
  for (const id of codes) await stock(id,100,5)
  if (baseline) return
  assert.deepEqual(balance('GOLD'),[7,95,88])
  const moves = await fs.getDocs(fs.collection(part('CHROME'),'movements'))
  assert.equal(moves.size,5)

  await render('held')
  fail=true
  await click('Component stock')
  await wait(()=>button('Retry'))
  assert.ok(button('Release reservation'))
  fail=false
  await click('Retry')
  await wait(()=>document.querySelector('select'))
  assert.equal(document.querySelector('option[value="LOOSE"]'),null)
  await render('open')
  stats=counts()
  let release
  gate=new Promise(resolve=>{release=resolve})
  await click('Component stock')
  await click('Component stock')
  await click('Component stock')
  assert.equal(stats.calls,1)
  await act(async()=>release())
  await wait(()=>button('Reserve components'))
  assert.deepEqual(balance('SHARED'),[17,95,78])
})
