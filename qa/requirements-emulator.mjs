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

test('Requirements read budget and selection ownership', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-requirements-'+Date.now() })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const { window } = new JSDOM('<div id="root"></div>', { url:'http://fictional.test' })
  Object.assign(globalThis, { window, document:window.document, HTMLElement:window.HTMLElement,
    Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/requirements-stock-'))
  const root = createRoot(document.querySelector('#root'))
  t.after(async () => {
    await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__requirements']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const order = id => fs.doc(db,'orders',id)
  const sizes = {range_products:300, range_components:160, crystals:120}
  for (const [name,count] of Object.entries(sizes)) {
    const batch = fs.writeBatch(db)
    for (let i=0;i<count;i++) {
      const code = name+'-'+i
      const data = name==='range_products' ? {design_code:String(9876-i),format_code:'001',
        critical_components:[{id:'range_components-0',qty_per_unit:2}],
        crystal_components:{positions:[{shape:'chaton',size:'18',qty:1}],mixes:{MX:[{code:'crystals-0',qty:1}]}}}
        : {code,name:code,stock_qty:5,reserved_qty:2}
      batch.set(fs.doc(db,name,code),data)
    }
    await batch.commit()
  }
  for (const id of ['open','held','done','closed']) {
    await fs.setDoc(order(id),{customer_name:'Test '+id,status:'confirmed',components_reserved:id==='held',
      components_committed:id==='done',shipping_closed:id==='closed'})
    await fs.setDoc(fs.doc(order(id),'lines','l'),{item_code:'D9876-001-CMX',qty_ordered:10,line_no:1,
      match_status:'manual',matched_product_ref:{collection:'range_products',id:'range_products-0'}})
  }
  let reads = [], fail, delayLines
  globalThis.__requirements = {db, async getDocs(q) {
    const name = Object.keys(sizes).find(k=>fs.queryEqual(q,k==='range_products'
      ? fs.collection(db,k) : fs.query(fs.collection(db,k),fs.orderBy('code')))) || 'lines'
    if (name==='lines' && delayLines) await delayLines
    if (fail===name) throw Error('Fictional outage')
    const snap=await fs.getDocs(q)
    reads.push([name,snap.size])
    return snap
  }}
  const entry = join(scratch,'panel.mjs')
  await build({entryPoints:['src/pages/ComponentRequirements.jsx'],outfile:entry,bundle:true,platform:'node',
    format:'esm',packages:'external',jsx:'automatic',plugins:[{name:'fixture',setup(b){
      b.onResolve({filter:/^firebase\/firestore$/},a=>a.namespace==='fixture'
        ? {path:a.path,external:true} : {path:'firestore',namespace:'fixture'})
      b.onResolve({filter:/^\.{1,2}\/firebase$/},()=>({path:'db',namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path==='db'
        ? 'export const {db}=globalThis.__requirements'
        : 'export * from "firebase/firestore";export const {getDocs}=globalThis.__requirements'}))
    }}]})
  const Panel = (await import(entry)).default
  const button = label => [...document.querySelectorAll('button')].find(b=>b.textContent.includes(label))
  const wait = async predicate => {
    for (let i=0;i<250&&!predicate();i++) await act(async()=>{await delay(10)})
    assert.ok(predicate(), document.body.textContent.slice(-450))
  }
  const compute = () => button('Compute requirements')
  const click = async el => { assert.ok(el && !el.disabled); await act(async()=>el.click()) }
  const output = () => button('Export CSV')
  const render = async key => {
    await act(async()=>root.render(React.createElement(Panel,{key})))
    await wait(()=>compute() && !compute().disabled)
  }
  await render('first')
  assert.deepEqual(reads, [])
  await click(compute())
  await wait(output)
  assert.deepEqual(reads.slice().sort(),Object.entries({...sizes,lines:1}).sort())
  assert.match(document.body.textContent,/2 reserved orders excluded/)
  const cells = () => [...document.querySelectorAll('tbody tr')].map(row=>[...row.cells].map(c=>c.textContent))
  const verifyTotals = () => {
    assert.deepEqual(cells()[0].slice(2,5), ['20','3','17'])
    assert.deepEqual(cells()[1].slice(1,4), ['10','3','7'])
  }
  verifyTotals()
  assert.doesNotMatch(document.body.textContent,/Test closed/)
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL
  let exported
  URL.createObjectURL = blob => { exported=blob; return 'blob:test' }
  URL.revokeObjectURL = () => {}
  window.HTMLAnchorElement.prototype.click = () => {}
  try {
    await click(output())
    const csv = await exported.text()
    assert.match(csv, /"Component".*"20","3","17"/)
    assert.match(csv, /"Crystal".*"10","3","7"/)
  } finally { URL.createObjectURL=create; URL.revokeObjectURL=revoke }

  await click(compute())
  await wait(output)
  assert.deepEqual(reads.slice(4), [['lines',1]])
  verifyTotals()
  const before = reads.length
  let release
  delayLines = new Promise(resolve=>{release=resolve})
  await click(compute())
  await click(button('Clear'))
  release()
  await wait(()=>reads.length>before)
  delayLines = null
  assert.ok(!output())

  reads = []
  await render('reserved')
  const open = [...document.querySelectorAll('label')].find(l=>l.textContent.includes('Test open'))
  await click(open.querySelector('input'))
  await click(compute())
  await wait(output)
  assert.deepEqual(reads, [])
  assert.match(document.body.textContent,/2 reserved orders excluded/)
  await click(button('Select demand'))
  assert.ok(!output())
  await click(compute())
  await wait(output)
  verifyTotals()
  await act(async()=>fs.updateDoc(order('open'),{components_reserved:true}))
  await wait(()=>!output())
  await click(compute())
  await wait(output)
  assert.match(document.body.textContent,/3 reserved orders excluded/)
  await act(async()=>fs.updateDoc(order('open'),{components_reserved:false}))
  await wait(()=>!output())

  // Complete an earlier calculation after a new selection already has results.
  await render('overlap')
  delayLines = new Promise(resolve=>{release=resolve})
  await click(compute())
  await click([...document.querySelectorAll('label')].find(l=>l.textContent.includes('Test open')).querySelector('input'))
  await click(compute())
  await wait(output)
  const count = reads.length
  release()
  delayLines = null
  await wait(()=>reads.length>count)
  assert.equal(cells().length, 0)
  assert.match(document.body.textContent,/2 reserved orders excluded/)
  assert.equal(reads.length,count+1)

  for (const source of ['lines', ...Object.keys(sizes)]) {
    reads = []
    await render(source)
    fail = source
    await click(compute())
    await wait(()=>button('Retry calculation'))
    assert.ok(document.querySelector('[role="alert"]'))
    assert.ok(!output())
    fail = null
    await click(button('Retry calculation'))
    await wait(output)
    verifyTotals()
    assert.equal(document.querySelector('[role="alert"]'),null)
    assert.deepEqual(reads.filter(([k])=>k!=='lines').sort(),Object.entries(sizes).sort())
  }
})
