import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('component migration probe, live availability and cleanup on rapid navigation', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-range-inventory' })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const dom = new JSDOM('<div id="root"></div>')
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  const require = createRequire(import.meta.url)
  await mkdir('qa/out', { recursive:true })
  const scratch = await mkdtemp(resolve('qa/out/range-inventory-'))
  const entry = join(scratch, 'inventory.mjs')
  let root, state, gate, fail = false
  const listeners = new Set()
  const reads = { checks:[], snapshots:[], legacy:0 }
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    for (const stop of listeners) stop()
    await deleteApp(app)
    dom.window.close()
    for (const key of ['window','document','IS_REACT_ACT_ENVIRONMENT','__inventory']) delete globalThis[key]
    await rm(scratch, { recursive:true, force:true })
  })
  globalThis.__inventory = {
    db,
    async getDocs(q) {
      if (fail) throw Error('Fictional check failure')
      const snapshot = await fs.getDocs(q)
      reads.checks.push(snapshot.size)
      if (gate) await gate
      return snapshot
    },
    getDoc(ref) {
      if (ref.path === 'settings/components') reads.legacy++
      return fs.getDoc(ref)
    },
    onSnapshot(q, next, error) {
      const stop = fs.onSnapshot(q, snapshot => {
        reads.snapshots.push(snapshot.docChanges().length)
        next(snapshot)
      }, error)
      listeners.add(stop)
      return () => { listeners.delete(stop); stop() }
    },
  }
  await build({
    entryPoints:['src/criticalComponents.js'], outfile:entry, bundle:true, platform:'node', format:'esm',
    plugins:[{name:'inventory-emulator', setup(b) {
      b.onResolve({filter:/^react$/}, a=>({path:require.resolve(a.path),external:true}))
      b.onResolve({filter:/^\.\/firebase$|^firebase\/firestore$/}, a=>({path:a.path,namespace:'fixture'}))
      b.onResolve({filter:/^real-firestore$/}, ()=>({path:'firebase/firestore',external:true}))
      b.onLoad({filter:/.*/,namespace:'fixture'}, ()=>({contents:`
        export * from 'real-firestore'
        export const { db, getDocs, getDoc, onSnapshot } = globalThis.__inventory
      `}))
    }}],
  })
  const { useComponents, migrateLegacyComponents, productAvailability, buildableFromComponents } = await import(pathToFileURL(entry))
  function Probe() { state = useComponents(); return null }
  async function mount() {
    root = createRoot(document.getElementById('root'))
    await act(async () => root.render(React.createElement(Probe)))
  }
  async function close() {
    await act(async () => root.unmount())
    root = null
  }
  async function until(check) {
    for (let i=0; i<200; i++) {
      if (check()) return
      await act(async () => { await delay(20) })
    }
    assert.fail(String(check))
  }
  const parts = fs.collection(db,'range_components')
  const legacy = fs.doc(db,'settings/components')
  assert.equal(await migrateLegacyComponents(),0)
  await fs.setDoc(legacy,{components:[{code:'BODY',stock_qty:60,reserved_qty:5},{code:''}]})
  // An existing row without a code must also prevent legacy migration.
  const unlabelled = fs.doc(parts,'unlabelled')
  await fs.setDoc(unlabelled,{name:'Fictional uncoded part'})
  assert.equal(await migrateLegacyComponents(),0)
  await fs.deleteDoc(unlabelled)
  assert.equal(await migrateLegacyComponents(),1)
  assert.equal(await migrateLegacyComponents(),0)
  assert.equal((await fs.getDocs(parts)).size,1)
  const fixtures = [
    {code:'CHROME',plating_code:'C',stock_qty:100,reserved_qty:20},
    {code:'GOLD',plating_code:'G',stock_qty:35,reserved_qty:5},
    {code:'FAST',stock_qty:0,lead_time_weeks:2},
  ]
  for (let start=0; start<861; start+=450) {
    const batch = fs.writeBatch(db)
    for (let i=start; i<Math.min(start+450,861); i++) {
      batch.set(fs.doc(parts,String(i)),fixtures[i] || {code:'QA-'+i,stock_qty:i})
    }
    await batch.commit()
  }
  const product = {
    variants:[{plating_code:'C'},{plating_code:'G'}],
    critical_components:[{code:'BODY'},{id:'0',code:'OLD',qty_per_unit:2},{code:'GOLD'},{code:'FAST'}],
  }
  reads.checks.length = reads.legacy = 0
  await mount()
  await until(()=>!state.loading)
  assert.equal(state.components.length,862)
  assert.equal(reads.legacy,0)
  assert.equal(listeners.size,1)
  console.log('Opened',JSON.stringify(reads))
  const buildable = () => buildableFromComponents(product,state.components)
  const checkStock = (chrome,gold,total) => {
    const result = buildable()
    assert.deepEqual(result.byPlating,{C:chrome,G:gold})
    assert.equal(result.qty,total)
    assert.equal(productAvailability(product,state.components).buildable,total)
    console.log('Stock',JSON.stringify(result))
  }
  checkStock(40,30,55)
  await act(async()=>fs.updateDoc(fs.doc(parts,'0'),{reserved_qty:90}))
  await until(()=>buildable().byPlating.C===5)
  checkStock(5,30,35)
  await act(async()=>fs.updateDoc(fs.doc(parts,'1'),{stock_qty:2}))
  await until(()=>buildable().byPlating.G===0)
  checkStock(5,0,5)
  await close()
  assert.equal(listeners.size,0)

  let release
  gate = new Promise(resolve=>{release=resolve})
  await mount()
  await until(()=>reads.checks.length===2)
  await close()
  await act(async()=>{release(); await gate})
  console.log('After early exit',JSON.stringify(reads),'active listeners',listeners.size)
  assert.equal(listeners.size,0)
  assert.deepEqual(reads.checks,[1,1])
  assert.deepEqual(reads.snapshots,[862,1,1])

  fail = true
  await mount()
  await until(()=>!state.loading)
  checkStock(5,0,5)
  await close()
  assert.equal(listeners.size,0)
})
