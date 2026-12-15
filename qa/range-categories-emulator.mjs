import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('Range editor category reads and free text', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-range-categories' })
  const db = fs.initializeFirestore(app, { ignoreUndefinedProperties: true })
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const dom = new JSDOM('<div id="root"></div>')
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true })
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', { recursive: true })
  const scratch = await mkdtemp(resolve('qa/out/range-categories-'))
  let root, reads, scans, pending, gate, fail
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    await deleteApp(app)
    dom.window.close()
    for (const key of ['window', 'document', 'IS_REACT_ACT_ENVIRONMENT', '__rangeQA']) delete globalThis[key]
    await rm(scratch, { recursive: true, force: true })
  })
  const products = fs.collection(db, 'range_products')
  const batch = fs.writeBatch(db)
  for (let i = 0; i < 319; i++) {
    batch.set(fs.doc(products, String(i)), i === 0
      ? { design_no: '9000', format_code: '001', category: 'Legacy swan', product_type: 'Custom stand' }
      : { design_code: 'D' + String(i).padStart(4, '0'), design_type: ' 星星 ', category: 'Ignored', product_type: ' Custom stand ' })
  }
  await batch.commit()
  globalThis.__rangeQA = {
    db, params: null, search: null,
    getDoc(ref) {
      reads++
      const result = fs.getDoc(ref)
      pending.push(result)
      return result
    },
    getDocs(q) {
      scans++
      const result = (async () => {
        if (fail) throw Error('fictional failure')
        await gate
        const snap = await fs.getDocs(q)
        reads += snap.size
        return snap
      })()
      pending.push(result)
      return result
    },
  }
  // Mount the editor itself, isolating unrelated stock, media and access hooks.
  const baseline = process.env.RANGE_CATEGORY_BASELINE
  const entry = join(scratch, 'editor.mjs')
  const mocks = {
    '../firebase': 'export const {db} = globalThis.__rangeQA, auth = {}, storage = {}',
    'firebase/firestore': 'export * from "real-firestore"; export const {getDoc,getDocs} = globalThis.__rangeQA',
    'react-router-dom': 'export const useParams=()=>globalThis.__rangeQA.params,useSearchParams=()=>[globalThis.__rangeQA.search],useNavigate=()=>path=>globalThis.__rangeQA.navigate(path),Link=()=>null',
    '../access': 'export const useCan=()=>()=>true',
    '../criticalComponents': 'export const useComponents=()=>({components:[]}),resolveRef=()=>null,productAvailability=()=>({})',
    '../crystals': 'export const useCrystals=()=>({items:[],loading:false})',
    '../crystalColors': 'export const useCrystalColors=()=>({colors:[]}),colorMap=()=>({}),ensureColors=()=>{}',
    '../useProductDefaults': 'export const useProductDefaults=()=>({})',
    '../colourPreviewApi': 'export const useColourPreviews=()=>[],generateColourPreview=0,setReviewStatus=0,deletePreview=0,uploadColourPreview=0,pickGalleryColourPreview=0,markUsable=0,promoteColourImage=0',
  }
  await build({
    stdin: { contents: await readFile(baseline || 'src/pages/RangeForm.jsx', 'utf8'), resolveDir: resolve('src/pages'), loader: 'jsx' },
    outfile: entry, format: 'esm', bundle: true, platform: 'node', packages: 'external', jsx: 'automatic',
    plugins: [{ name: 'category-fixture', setup(b) {
      b.onResolve({ filter: /^real-firestore$/ }, () => ({ path: 'firebase/firestore', external: true }))
      b.onResolve({ filter: /.*/ }, a => {
        if (a.path in mocks || a.path.startsWith('../components/')) return { path: a.path, namespace: 'stub' }
      })
      b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: mocks[a.path] || 'export default ()=>null' }))
    } }],
  })
  const Editor = (await import(entry)).default
  const input = name => document.querySelector('input[list="' + name + '-types"]')
  const values = name => [...document.querySelectorAll('#' + name + '-types option')].map(o => o.value)
  async function settle() { await act(async () => { await Promise.allSettled(pending) }) }
  async function open(id, quick = false) {
    if (root) await act(async () => root.unmount())
    reads = scans = 0
    pending = []
    globalThis.__rangeQA.params = { id }
    globalThis.__rangeQA.search = new URLSearchParams(quick ? 'quick=1' : '')
    root = createRoot(document.getElementById('root'))
    await act(async () => root.render(React.createElement(Editor)))
    await settle()
    console.log(id, { quick, reads, scans })
    assert.equal(reads, Number(id !== 'new') + (baseline ? 319 : 0))
  }
  await open('new', true)
  await open('new')
  await open('0')
  assert.equal(input('design').value, 'Legacy swan')
  assert.equal(input('product').value, 'Custom stand')
  assert.ok(values('design').includes('Butterfly'))
  assert.ok(values('product').includes('Figurine'))
  let release
  gate = new Promise(resolve => { release = resolve })
  await act(async () => {
    Simulate.focus(input('design'))
    Simulate.focus(input('product'))
    Simulate.change(input('design'), { target: { value: 'New design' } })
    Simulate.change(input('product'), { target: { value: 'New product' } })
  })
  assert.equal(scans, 1)
  release()
  await settle()
  await act(async () => Simulate.focus(input('design')))
  assert.equal(scans, 1)
  assert.equal(reads, 320)
  console.log('After both fields', { reads, scans })
  assert.equal(input('design').value, 'New design')
  assert.equal(input('product').value, 'New product')
  assert.ok(values('design').includes('Legacy swan'))
  assert.ok(!values('design').includes('Ignored'))
  assert.equal(values('design').filter(x => x === '星星').length, 1)
  assert.equal(values('product').filter(x => x === 'Custom stand').length, 1)
  // Saving still uses the real family uniqueness check and transaction.
  const saved = new Promise(resolve => { globalThis.__rangeQA.navigate = resolve })
  await act(async () => {
    Simulate.submit(document.querySelector('form'))
  })
  for (let i = 0; i < 100; i++) {
    let done
    await act(async () => {
      done = await Promise.race([saved, new Promise(resolve => setTimeout(resolve, 30))])
    })
    assert.equal(document.querySelector('.bg-red-50')?.textContent, undefined)
    if (done) break
  }
  await open('0')
  assert.equal(input('design').value, 'New design')
  assert.equal(input('product').value, 'New product')
  assert.equal((await fs.getDoc(fs.doc(products, '0'))).data().category, 'Legacy swan')
  if (baseline) return
  await open('1')
  assert.equal(input('design').value, ' 星星 ')
  fail = true
  await act(async () => Simulate.focus(input('product')))
  await settle()
  assert.equal(reads, 1)
  fail = false
  await act(async () => Simulate.focus(input('design')))
  await settle()
  assert.equal(scans, 2)
  assert.equal(reads, 320)
  assert.ok(values('design').includes('New design'))
  assert.ok(values('product').includes('New product'))
})
