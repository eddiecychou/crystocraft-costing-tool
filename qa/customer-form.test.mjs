import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { after, afterEach, test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { isDashboardB2B } from '../src/dashboardWorkbench.js'

const dom = new JSDOM('<div id="root"></div>')
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { createRoot } = await import('react-dom/client')
const { Simulate } = await import('react-dom/test-utils')
const host = document.getElementById('root')
let root, saved

globalThis.customerFormFixture = {
  async addDoc(path, payload) {
    assert.equal(path, 'customers')
    assert.equal(saved, undefined)
    saved = { id: 'fictional-customer', ...payload }
    return { id: saved.id }
  },
  async getDoc(path) {
    assert.equal(path, `customers/${saved.id}`)
    return { exists: () => true, data: () => saved }
  },
  async getDocs(path) {
    assert.ok(['customers', 'users'].includes(path))
    return { docs: [], empty: true }
  },
}
const stubs = {
  '../firebase': 'export const db = {}; export const authedUser = async () => null; export const authHeader = async () => ({})',
  'firebase/firestore': `export const {addDoc, getDoc, getDocs} = globalThis.customerFormFixture;
    const ref = (_db, ...path) => path.join('/'); export {ref as collection, ref as doc};
    export const serverTimestamp = () => 'fictional timestamp', query = path => path, where = () => {};
    const unexpected = () => { throw Error('Unexpected Firestore operation in customer form fixture') };
    export {unexpected as updateDoc, unexpected as deleteDoc, unexpected as onSnapshot, unexpected as writeBatch};`,
}
const { outputFiles } = await build({
  entryPoints: ['src/pages/CustomerForm.jsx'], bundle: true, platform: 'node', write: false, jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-router-dom'],
  plugins: [{ name: 'fictional-customer-firestore', setup(builder) {
    builder.onResolve({ filter: /.*/ }, ({ path }) => Object.hasOwn(stubs, path) ? { path, namespace: 'fixture' } : null)
    builder.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({ contents: stubs[path] }))
  } }],
})
const bundled = { exports: {} }
new Function('require', 'module', 'exports', outputFiles[0].text)(createRequire(import.meta.url), bundled, bundled.exports)
const CustomerForm = bundled.exports.default
const button = text => [...host.querySelectorAll('button')].find(node => node.textContent.trim() === text)
const retailPressed = () => button('Retail Customer').getAttribute('aria-pressed')
const change = (element, value) => act(async () => Simulate.change(element, { target: { value } }))
const submit = () => act(async () => Simulate.submit(host.querySelector('form')))

async function open(editing = false) {
  if (root) await act(async () => root.unmount())
  root = createRoot(host)
  await act(async () => root.render(React.createElement(MemoryRouter, {
    initialEntries: [editing ? `/customers/${saved.id}/edit` : '/customers/new'],
    future: { v7_startTransition: true, v7_relativeSplatPath: true },
  }, React.createElement(Routes, null,
    React.createElement(Route, { path: '/customers/new', element: React.createElement(CustomerForm) }),
    React.createElement(Route, { path: '/customers/:id/edit', element: React.createElement(CustomerForm) }),
    React.createElement(Route, { path: '/customers/:id', element: React.createElement('p', null, 'Customer saved') }),
  ))))
  if (!editing) await change(host.querySelector('input[placeholder="e.g. Manulife HK"]'), 'Fictional Buyer')
}

afterEach(async () => { await act(async () => root?.unmount()); root = null; saved = undefined })
after(() => { delete globalThis.customerFormFixture; dom.window.close() })

for (const source of ['', 'Direct', 'Website']) {
  test(`a new customer with ${source || 'no'} source saves without a retail tag when Tags is blank`, async () => {
    await open()
    const select = [...host.querySelectorAll('select')].find(node => [...node.options].some(option => option.value === 'Website'))
    await change(select, source)
    assert.equal(retailPressed(), 'false')
    await submit()
    assert.equal(saved.source, source)
    assert.deepEqual(saved.tags, [])
    assert.equal(isDashboardB2B(saved), true)
    assert.equal(host.textContent, 'Customer saved')
  })
}

test('the explicit retail choice still saves and reloads alongside a trade category', async () => {
  await open()
  await act(async () => button('Distributor').click())
  await act(async () => button('Retail Customer').click())
  assert.equal(retailPressed(), 'true')
  await submit()
  assert.deepEqual(saved.tags, ['Retail Customer'])
  assert.equal(saved.crm_category, 'Distributor')
  await open(true)
  assert.equal(retailPressed(), 'true')
})
