import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'
import { rangeEditor } from './range-editor-fixture.mjs'

test('Range recipe subscriptions, picker, recovery and MX save', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-range-mx' })
  const db = fs.initializeFirestore(app, { ignoreUndefinedProperties: true })
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const dom = new JSDOM('<div id="root"></div>')
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true })
  const dialog = window.HTMLDialogElement.prototype
  dialog.showModal = function () { this.open = true }
  dialog.close = function () { this.open = false }
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  await mkdir('qa/out', { recursive: true })
  const scratch = await mkdtemp(resolve('qa/out/mx-'))
  let root, pending, counts, fail = false, saved = false
  const listeners = new Set()
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    await deleteApp(app)
    dom.window.close()
    for (const key of ['window','document','IS_REACT_ACT_ENVIRONMENT','__rangeQA']) delete globalThis[key]
    await rm(scratch, { recursive: true, force: true })
  })
  const stock = i => fs.doc(db, 'crystals', 'sku-' + i)
  const product = id => fs.doc(db, 'range_products', id)
  const batch = fs.writeBatch(db)
  const size = 200
  const line = (i, qty = 1) => ({ code: 'QA-' + i, qty })
  for (let i = 0; i < size; i++) {
    batch.set(stock(i), { code: i === 99 ? ' qa-99 ' : line(i).code, name: 'Stone ' + i, stock_qty: 100 })
  }
  const mx = { MX: [line(1, 3), line(2, 2)], M1: [line(1, 5)] }
  for (const [id, mixes] of Object.entries({
    mono: {}, mixed: mx, empty: { MX: [] }, legacy: { MX: [line(99)] },
    missing: { MX: [line(1), line(999)] }, large: { MX: Array.from({ length: 32 }, (_, i) => line(i)) },
  })) {
    batch.set(product(id), { design_no: '9012', format_code: id === 'mixed' ? '001' : '002',
      crystal_components: { positions: [{ shape: 'octagon 2h', size: '14', qty: 5 }], mixes, source: 'erp' } })
  }
  await batch.commit()
  globalThis.__rangeQA = {
    db, navigate() { saved = true },
    getDoc(ref) { return pending = fs.getDoc(ref) },
    getDocs: fs.getDocs,
    onSnapshot(q, ...args) {
      const [next, error] = args.slice(-2)
      if (fail) { queueMicrotask(() => error(Error('fictional failure'))); return () => {} }
      const log = counts
      const index = log.push(null) - 1
      // Count initial server-confirmed documents per listener, excluding cache
      // events, metadata-only changes and subsequent live updates.
      const stop = fs.onSnapshot(q, { includeMetadataChanges: true }, snap => {
        if (!snap.metadata.fromCache && log[index] == null) log[index] = snap.size
        next(snap)
      }, error)
      listeners.add(stop)
      return () => { stop(); listeners.delete(stop) }
    },
  }
  const baseline = process.env.RANGE_MX_BASELINE
  const Editor = await rangeEditor(scratch, { baseline, withRecipes: true })
  const body = () => document.body.textContent
  const click = el => act(async () => Simulate.click(el))
  const change = (el, value) => act(async () => Simulate.change(el, { target: { value } }))
  async function until(fn) {
    for (let i = 0; i < 200 && !fn(); i++) await act(async () => delay(15))
    assert.ok(fn(), String(fn) + ' ' + JSON.stringify(counts))
  }
  async function open(id, expected, quick = false) {
    if (root) await act(async () => root.unmount())
    assert.equal(listeners.size, 0)
    counts = []
    pending = null
    globalThis.__rangeQA.params = { id }
    globalThis.__rangeQA.search = new URLSearchParams(quick ? 'quick=1' : '')
    root = createRoot(document.getElementById('root'))
    await act(async () => root.render(React.createElement(Editor)))
    await act(async () => { await pending })
    const target = baseline ? [size] : expected
    await until(() => counts.length >= target.length && !counts.includes(null))
    assert.deepEqual(counts, target)
    console.log(id, quick ? 'quick' : '', counts)
  }
  await open('new', [], true)
  await open('new', [])
  await open('mono', [])
  await open('empty', [])
  await click([...document.querySelectorAll('button')].find(el => el.textContent.includes('Add crystal')))
  await until(() => counts[0] === size && document.querySelector('dialog li button'))
  assert.deepEqual(counts, [size])
  await open('large', [30, 2])
  await until(() => body().includes('Stone 31'))
  await open('legacy', [0, size])
  await until(() => body().includes('Stone 99'))
  await open('missing', [1, size])
  await until(() => body().includes('Not found in Crystal Stock'))
  await open('mixed', [2])
  await until(() => body().includes('Stone 2'))
  const qty = document.querySelector('[aria-label="MX crystal 1 quantity per unit"]')
  await change(qty, '4')
  assert.ok(body().includes("doesn't add up"))
  await change(qty, '3')
  await act(async () => fs.updateDoc(stock(2), { name: 'Updated stone', stock_qty: 70 }))
  await until(() => body().includes('Updated stone'))
  assert.equal(counts.length, 1)
  await act(async () => Simulate.submit(document.querySelector('form')))
  await until(() => saved)
  assert.deepEqual((await fs.getDoc(product('mixed'))).data().crystal_components.mixes, mx)
  await open('mixed', [2])
  await click(document.querySelector('button[aria-haspopup="dialog"]'))
  await until(() => counts.at(-1) === size && document.querySelector('dialog li button'))
  assert.equal(listeners.size, 1)
  const search = document.querySelector('dialog input[type=search]')
  await change(search, 'Stone 157')
  await click(document.querySelector('dialog li button'))
  assert.ok(body().includes('Stone 157'))
  await click([...document.querySelectorAll('button')].find(el => el.textContent.includes('Add crystal')))
  await click(document.querySelector('dialog button[aria-label="Close crystal picker"]'))
  assert.deepEqual(counts, baseline ? [size] : [2, size])
  console.log('MX including picker and reopen', counts)
  if (!baseline) {
    await open('mixed', [2])
    await act(async () => fs.deleteDoc(stock(2)))
    await until(() => body().includes('Not found in Crystal Stock'))
    assert.equal(listeners.size, 1)
    await act(async () => fs.setDoc(stock(2), { code: 'QA-2', name: 'Restored stone', stock_qty: 15 }))
    await until(() => body().includes('Restored stone'))
    fail = true
    await open('mixed', [])
    await until(() => body().includes('Crystal Stock unavailable'))
    assert.ok(!body().includes('Not found in Crystal Stock'))
  }
})
