import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('Range catalogue crystal reads per visit', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-range-swatches' })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://catalogue.test' })
  const { window } = dom
  Object.assign(globalThis, { window, document: window.document, sessionStorage: window.sessionStorage, IS_REACT_ACT_ENVIRONMENT: true })
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', { recursive: true })
  const scratch = await mkdtemp(resolve('qa/out/swatch-'))
  let root, counts, gate, fail
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const key of ['window', 'document', 'sessionStorage', 'IS_REACT_ACT_ENVIRONMENT', '__swatch']) delete globalThis[key]
    await rm(scratch, { recursive: true, force: true })
  })
  const stockSize = 200
  const batch = fs.writeBatch(db)
  for (let i = 0; i < stockSize; i++) {
    batch.set(fs.doc(db, 'crystals', 'id' + i), { code: i === 99 ? ' qa-99 ' : 'QA-' + i, colour: i % 2 ? 'RE' : 'PI' })
  }
  for (let i = 0; i < 52; i++) {
    const codes = i < 2 ? [1,2] : i === 24 ? [2,3] : i === 48 ? [1,999]
      : i === 49 ? [99] : i === 50 ? Array.from({ length:32 }, (_, j) => j) : []
    const number = String(1000 + i)
    batch.set(fs.doc(db, 'range_products', number), {
      design_code: 'D' + number, design_no: number, format_code: '001', description: 'Design ' + number,
      variants: [{ brand_code:'D', crystal_colors: [codes.length ? 'M1' : 'PI'] }],
      crystal_components: { mixes: { M1: codes.map(n => ({ code: 'QA-' + n, qty: 1 })) } },
    })
  }
  await batch.commit()
  globalThis.__swatch = {
    db,
    async getDocs(q) {
      const log = counts
      if (fail) throw Error('fictional outage')
      const snap = await fs.getDocs(q)
      log.push(snap.size)
      await gate
      return snap
    },
  }
  const baseline = process.env.RANGE_SWATCH_BASELINE
  const entry = join(scratch, 'range.mjs')
  const mocks = {
    '../firebase': 'export const {db}=globalThis.__swatch',
    './firebase': 'export const {db}=globalThis.__swatch',
    'firebase/firestore': 'export * from "real-firestore"; export const {getDocs}=globalThis.__swatch',
    '../access': 'export const useCan=()=>()=>true',
    '../criticalComponents': 'export const useComponents=()=>({components:[]}),buildableFromComponents=()=>({qty:1,byPlating:{}})',
    '../crystalColors': 'export const useCrystalColors=()=>({colors:[]}), colorMap=()=>({RE:{name:"Ruby",swatch:"#ff0000"},PI:{name:"Rosaline",swatch:"#ffdddd"}})',
    'react-router-dom': 'export const Link=({children,id})=>children',
  }
  await build({
    stdin: { contents: await readFile(baseline || 'src/pages/Range.jsx','utf8'), resolveDir:resolve('src/pages'), loader:'jsx' },
    outfile: entry, format:'esm', bundle:true, platform:'node', packages:'external', jsx:'automatic',
    plugins: [{name:'swatch-emulator', setup(b) {
      b.onResolve({filter:/^real-firestore$/}, () => ({path:'firebase/firestore', external:true}))
      b.onResolve({filter:/.*/}, a => {
        if (a.path in mocks || a.path.startsWith('../components/')) return {path:a.path, namespace:'fixture'}
      })
      b.onLoad({filter:/.*/, namespace:'fixture'}, a => ({contents:mocks[a.path] || 'export default ()=>null'}))
    }}],
  })
  const Range = (await import(entry)).default
  const has = label => [...document.querySelectorAll('[role=img]')].some(el => el.title.includes(label))
  async function until(check) {
    for (let i=0; i<200 && !check(); i++) await act(async () => delay(15))
    assert.ok(check(), String(check) + ' ' + JSON.stringify(counts))
  }
  async function open(term) {
    if (root) await act(async () => root.unmount())
    counts = []
    sessionStorage.clear()
    sessionStorage.setItem('rf-search', term)
    root = createRoot(document.getElementById('root'))
    await act(async () => root.render(React.createElement(Range)))
    await until(() => document.querySelector('[role=img]'))
  }
  const search = value => act(async () => Simulate.change(document.querySelector('input[type=text]'), {target:{value}}))
  function verify(label, expected) {
    console.log(label, counts)
    assert.deepEqual([...counts].sort((a,b)=>a-b), baseline ? [stockSize] : expected)
  }
  await open('Design 1012')
  if (baseline) await until(() => counts.length === 1)
  verify('mono-only results', [])
  await open('')
  await until(() => has('Ruby, Rosaline'))
  verify('first 24 cards', [2])
  const more = [...document.querySelectorAll('button')].find(el => el.textContent.includes('Load more'))
  let finishPage
  gate = new Promise(resolve => { finishPage = resolve })
  await act(async () => Simulate.click(more))
  if (!baseline) await until(() => counts.length === 2)
  assert.ok(has('Ruby, Rosaline'), 'Loading another page must not clear the first page colours')
  finishPage()
  await until(() => has('Rosaline, Ruby'))
  await search('Design 1024')
  await search('')
  await until(() => has('Ruby, Rosaline'))
  verify('after 48 cards and repeated searches', [1,2])
  await open('Design 1048')
  await until(() => has('Some colours unavailable'))
  verify('one missing code', [1,stockSize])
  await open('Design 1049')
  await until(() => has('Ruby'))
  verify('padded lower-case stock code', [0,stockSize])
  await open('Design 1050')
  await until(() => has('Rosaline, Ruby'))
  verify('32 distinct codes', [2,30])
  if (baseline) return
  let release
  gate = new Promise(resolve => { release = resolve })
  await open('')
  await until(() => counts.length === 1)
  await search('Design 1024')
  release()
  await until(() => has('Rosaline, Ruby'))
  verify('search while previous request pending', [1,2])
  fail = true
  await open('Design 1000')
  await until(() => has('Recipe colours unavailable'))
  fail = false
  await search('Design 1012')
  await search('Design 1000')
  await until(() => has('Ruby, Rosaline'))
  verify('retry after failure', [2])
})
