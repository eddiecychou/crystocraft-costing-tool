import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { after, afterEach, test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { isDashboardB2B } from '../src/dashboardWorkbench.js'

const dom = new JSDOM('<div id="root"></div>', { url: 'https://oc.example.test/' })
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.localStorage = dom.window.localStorage
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { createRoot } = await import('react-dom/client')
const { Simulate } = await import('react-dom/test-utils')
const host = document.getElementById('root')
let root, saved, listed = []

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
    if (globalThis.customerFormFixture.failure) throw Error("offline")
    return { docs: [], empty: true, metadata:{fromCache:!!globalThis.customerFormFixture.cached} }
  },
  onSnapshot(path, next) {
    assert.equal(path, 'customers')
    next({ docs: listed.map(customer => ({ id: customer.id, data: () => customer })) })
    return () => {}
  },
}
const stubs = {
  '../firebase': 'export const db = {}; export const authedUser = async () => null; export const authHeader = async () => ({})',
  'firebase/firestore': `export const {addDoc, getDoc, getDocs, onSnapshot} = globalThis.customerFormFixture;
    const ref = (_db, ...path) => path.join('/'); export {ref as collection, ref as doc};
    export const serverTimestamp = () => 'fictional timestamp', query = path => path, where = () => {};
    const unexpected = () => { throw Error('Unexpected Firestore operation in customer form fixture') };
    export {unexpected as runTransaction, unexpected as updateDoc, unexpected as deleteDoc, unexpected as writeBatch};`,
}
const { outputFiles } = await build({
  stdin: { contents: `export { loadCustomers } from './src/domain/customer.js';
    export { default as CustomerForm } from './src/pages/CustomerForm.jsx';
    export { default as Customers } from './src/pages/Customers.jsx';`, resolveDir: process.cwd() },
  bundle: true, platform: 'node', write: false, jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-router-dom'],
  plugins: [{ name: 'fictional-customer-firestore', setup(builder) {
    builder.onResolve({ filter: /.*/ }, ({ path }) => Object.hasOwn(stubs, path) ? { path, namespace: 'fixture' } : null)
    builder.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({ contents: stubs[path] }))
  } }],
})
const bundled = { exports: {} }
new Function('require', 'module', 'exports', outputFiles[0].text)(createRequire(import.meta.url), bundled, bundled.exports)
const { CustomerForm, Customers } = bundled.exports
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

afterEach(async () => { await act(async () => root?.unmount()); root = null; saved = undefined; listed = []; localStorage.clear() })
after(() => { delete globalThis.customerFormFixture; delete globalThis.localStorage; dom.window.close() })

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

test('new Crystal Components selections save with the compatible key and reopen selected', async () => {
  await open()
  assert.equal(button('Crystal Fabric'), undefined)
  await act(async () => button('Crystal Components').click())
  await submit()
  assert.equal(saved.crm_category, 'Crystal Fabric')
  await open(true)
  assert.equal(button('Crystal Components').getAttribute('aria-pressed'), 'true')
})

test('the renamed Customers tab includes legacy records and restores the previously saved filter', async () => {
  listed = [
    { id: 'crystal', company_name: 'Fictional Chandelier Buyer', crm_category: 'Crystal Fabric', tags: ['Lighting'] },
    { id: 'gift', company_name: 'Fictional Gift Buyer', crm_category: 'Gift / OEM' },
  ]
  localStorage.setItem('customers.viewState', JSON.stringify({ filterCategory: 'Crystal Fabric' }))
  root = createRoot(host)
  await act(async () => root.render(React.createElement(MemoryRouter, {
    future: { v7_startTransition: true, v7_relativeSplatPath: true },
  }, React.createElement(Customers))))
  assert.equal(button('Crystal Components 1').getAttribute('aria-pressed'), 'true')
  const crystalRow = host.querySelector('a[href="/customers/crystal"]')
  assert.match(crystalRow.textContent, /Crystal Components/)
  assert.match(crystalRow.textContent, /Lighting/)
  assert.equal(host.querySelector('a[href="/customers/gift"]'), null)
  assert.equal(JSON.parse(localStorage.getItem('customers.viewState')).filterCategory, 'Crystal Fabric')
  await act(async () => button('All B2B 2').click())
  assert.ok(host.querySelector('a[href="/customers/gift"]'))
})

test('strict customer reads distinguish verified empty results from offline cache and errors',async()=>{
  const { loadCustomers }=bundled.exports
  const fixture=globalThis.customerFormFixture
  try {
    assert.deepEqual(await loadCustomers({requireServer:true}),[])
    fixture.cached=true
    await assert.rejects(loadCustomers({requireServer:true}),/offline/)
    fixture.failure=true
    await assert.rejects(loadCustomers({requireServer:true}),/offline/)
    assert.deepEqual(await loadCustomers(),[])
  } finally {
    delete fixture.failure
    delete fixture.cached
  }
})
