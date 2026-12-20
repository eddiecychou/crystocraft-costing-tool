import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { after, afterEach, test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { totalUnitCostAtQty, DEFAULT_MARKUP } from '../src/pricingCore.js'
import { fixedPublicationFields } from '../src/domain/corporatePublication.js'
import { publishRequest } from '../src/domain/corporatePublishPreview.js'
import React, { act } from 'react'


const dom = new JSDOM('<body><div id="root"></div></body>')
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { createRoot } = await import('react-dom/client')
const { MemoryRouter, Route, Routes } = await import('react-router-dom')

// Render the actual OC editor. Fake the Firestore boundary only.
const substitutes = {
  '../firebase': 'export const db = {}, authHeader = async () => ({ Authorization: "Bearer fictional" })',
  './firebase': 'export const db = {}',
  '../accountPricing': 'export const loadAccountPricing = async () => ({})',
  'firebase/firestore': 'export const { doc, collection, query, orderBy, where, getDoc, getDocFromServer, getDocsFromServer, getDocs, onSnapshot, runTransaction, updateDoc, setDoc, writeBatch, addDoc, deleteDoc, serverTimestamp, deleteField } = globalThis.corporatePricingFixture',
}
const { outputFiles } = await build({
  entryPoints: ['src/pages/PricingTiers.jsx'],
  bundle: true, platform: 'node', write: false, jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-router-dom'],
  plugins: [{ name: 'fictional-corporate-pricing', setup(builder) {
    builder.onResolve({ filter: /.*/ }, ({ path }) =>
      Object.hasOwn(substitutes, path) ? { path, namespace: 'fixture' } : null)
    builder.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({ contents: substitutes[path] }))
  } }],
})

const productPath = 'products/fictional-product'
const tierPath = `${productPath}/pricing_tiers/fictional-tier`
const buyerPricePath = `${productPath}/customer_prices/fictional-buyer`
const agreedQuotePath = 'client_quotes/fictional-existing-quote'
const originalProduct = {
  name: 'Fictional gift', prices_published_at: { seconds: 1760000000 },
  prices_signature: '{}', pricing_summary: [{ quantity: 100, price_hkd: 1499 }],
}
const originalTier = { quantity: 100, price_hkd: 1499, production_lead_time_days: 21 }
const originalBuyerPrice = { tiers: [{ quantity: 100, price_hkd: 1399, lead_time_days: 21 }] }
const agreedQuote = { status: 'sent', quote_currency: 'HKD', rmb_to_hkd: 1.23, usd_to_hkd: 8.25, eur_to_hkd: 9.45 }
const priorPrices = [originalProduct, originalTier, originalBuyerPrice, agreedQuote]

let root, records, writes, userReads, readRates, delayProduct, failGroupRead
const host = document.getElementById('root')
const snapshot = (path, data) => ({
  id: path.split('/').at(-1), exists: () => data != null, data: () => structuredClone(data),
})
const list = path => ({ docs: [...records.entries()]
  .filter(([key]) => key.startsWith(`${path}/`) && !key.slice(path.length + 1).includes('/'))
  .map(([key, data]) => snapshot(key, data)) })
const save = async (path, patch) => {
  writes.push(path)
  records.set(path, { ...records.get(path), ...structuredClone(patch) })
}
const ref = (_db, ...path) => path.join('/')
globalThis.corporatePricingFixture = {
  where: () => null,
  getDocsFromServer: async path => list(path),
  doc: ref, collection: ref, query: path => path, orderBy: () => null,
  getDoc: async path => {
    assert.notEqual(path, 'settings/exchange_rates', 'Publication must use a server read')
    return snapshot(path, records.get(path))
  },
  getDocFromServer: async path => {
    if (path === productPath && delayProduct) await delayProduct
    if (path !== 'settings/exchange_rates') return snapshot(path, records.get(path))
    const rates = await readRates()
    records.set(path, rates)
    return snapshot(path, rates)
  },
  getDocs: async path => {
    if (path === 'users') userReads++
    return list(path)
  },
  onSnapshot(path, next, failed) {
    if (path === 'settings/pricing_groups' && failGroupRead) { failed(); return () => {} }
    next(path === 'settings/pricing_groups' ? snapshot(path, null) : list(path))
    return () => {}
  },
  updateDoc: save, setDoc: save,
  runTransaction: async (_db, work) => {
    const pending = []
    await work({ get: async path => snapshot(path, records.get(path)), update: (...args) => pending.push(args) })
    for (const args of pending) await save(...args)
  },
  writeBatch() {
    const pending = []
    return { set: (...args) => pending.push(args), commit: () => Promise.all(pending.map(args => save(...args))) }
  },
  addDoc: () => assert.fail('Unexpected addition'), deleteDoc: () => assert.fail('Unexpected deletion'),
  serverTimestamp: () => 'fictional server timestamp', deleteField: () => null,
}

const bundled = { exports: {} }
new Function('require', 'module', 'exports', outputFiles[0].text)(createRequire(import.meta.url), bundled, bundled.exports)
const PricingTiers = bundled.exports.default

// Exercise the browser request and reload here. Real transactions run in the emulator suite.
const originalFetch = globalThis.fetch
after(() => { globalThis.fetch = originalFetch })
globalThis.fetch = async (url, init) => {
  assert.equal(url, '/api/publish-corporate-price')
  assert.equal(init.headers.Authorization, 'Bearer fictional')
  const { id, mode, expected } = JSON.parse(init.body)
  const product = { ...records.get(productPath), id }
  const tier = { ...records.get(tierPath), id: tierPath.split('/').at(-1) }
  const source = records.get(productPath + '/components/part/supplier_quotes/source')
  const components = [{ id: 'part', preferred_quote: { ...source, id: 'source' } }]
  const rates = { ...records.get('settings/exchange_rates'), HKD: 1 }
  if (expected !== publishRequest(mode, product, [tier], components, [], rates).expected)
    return Response.json({error: 'The product or price changed.'}, {status: 409})
  let fields
  if (mode === 'fixed') fields = fixedPublicationFields(product, tier)
  else {
    const price_hkd = Math.ceil(totalUnitCostAtQty(components, rates, tier.quantity) * DEFAULT_MARKUP)
    await save(tierPath, { price_hkd })
    fields = { prices_signature: JSON.parse(expected).signature, pricing_summary: [{ quantity: tier.quantity, price_hkd }] }
  }
  await save(productPath, { ...fields, prices_published_at: {seconds: 1800000000} })
  return Response.json({ published: true })
}

async function open(rates, quoteFields = {}, overrides = []) {
  readRates = rates
  writes = []
  userReads = 0
  records = new Map([
    [productPath, originalProduct], [tierPath, originalTier], [buyerPricePath, originalBuyerPrice], [agreedQuotePath, agreedQuote],
    [`${productPath}/components/part`, { name: 'Fictional part', qty_per_product: 1 }],
    [`${productPath}/components/part/supplier_quotes/source`, { is_preferred: true, unit_cost: 100, unit_cost_currency: 'USD', ...quoteFields }],
    ['users/fictional-buyer', { role: 'customer', status: 'approved' }],
    ...overrides,
  ])
  root = createRoot(host)
  await act(async () => root.render(React.createElement(MemoryRouter, {
    initialEntries: [`/${productPath}/pricing`], future: { v7_startTransition: true, v7_relativeSplatPath: true },
  }, React.createElement(Routes, null, React.createElement(Route, {
    path: '/products/:id/pricing', element: React.createElement(PricingTiers),
  })))))
}
afterEach(async () => { await act(async () => root?.unmount()); root = null; delayProduct = null; failGroupRead = false })
after(() => dom.window.close())

const button = (label = /^(Publish prices|Re-publish)$/) => [...host.querySelectorAll('button')].find(b => label.test(b.textContent))
const fixedTier = { quantity: 300, sell_currency: 'HKD', sell_price: 550, price_hkd: 550 }
const fixedRecords = [
  [productPath, {name:'Fictional glass set'}], [tierPath, fixedTier],
  ['users/fictional-new', {role:'customer',status:'approved',base_currency:'HKD'}],
]

test('confirm one fixed price with no preferred supplier, preserving saved prices and agreement', async () => {
  await open(() => null, {is_preferred:false}, fixedRecords)
  assert.equal(button().disabled, true)
  const useFixed = () => button(/^Use fixed price$/)
  window.confirm = () => false
  await act(async () => useFixed().click())
  assert.deepEqual(writes,[])
  window.confirm = text => /HKD 550 at 300/.test(text)
  await act(async () => useFixed().click())
  assert.deepEqual(writes,[productPath])
  assert.equal(userReads,0)
  assert.equal(useFixed(),undefined)
  assert.match(host.textContent,/Fixed price active/)
  await act(async () => button(/^Check coverage$/).click())
  assert.match(host.textContent,/2 of 2 approved customer logins see a price/)
  assert.match(host.textContent,/0 Automatic · 2 Fixed/)
  assert.deepEqual(records.get(buyerPricePath),originalBuyerPrice)
  assert.deepEqual(records.get(tierPath),fixedTier)
  assert.deepEqual(records.get(agreedQuotePath),agreedQuote)
})

test('fixed publication ignores Firestore map key order but rejects changed version order and labels', async () => {
  const ids = ['fictional-product','second'], labels = ['Turquoise','Clear'], title = 'QA set'
  const product = {name:'QA gift',portal_group:{labels,title,ids}}
  await open(() => null, {is_preferred:false}, [...fixedRecords,[productPath,product]])
  window.confirm = () => true
  const enable = () => act(async () => button(/^Use fixed price$/).click())
  for (const portal_group of [null, {title,ids,labels:[...labels].reverse()},
    {title,ids:[...ids].reverse(),labels}, {title:'Other',ids,labels}]) {
    records.set(productPath,{...product,portal_group})
    await enable()
    assert.match(host.textContent,/product or price changed/)
    assert.deepEqual(writes,[])
  }
  records.set(productPath,{...product,portal_group:{title,ids,labels}})
  await enable()
  assert.deepEqual(writes,[productPath])
  assert.match(host.textContent,/Fixed price active/)
  assert.deepEqual(records.get(productPath).portal_group,product.portal_group)
})

test('a changed saved price cannot be enabled from an older tab', async () => {
  await open(() => null, {is_preferred:false}, fixedRecords)
  window.confirm = () => true
  records.set(tierPath,{...fixedTier,price_hkd:600,sell_price:600})
  await act(async () => button(/^Use fixed price$/).click())
  assert.match(host.textContent,/product or price changed/)
  assert.deepEqual(writes,[])
})
async function expectBlocked(message) {
  assert.match(host.querySelector('[role="status"]').textContent, message)
  assert.match(host.textContent, /Last published prices are kept/)
  assert.equal(button().disabled, true)
  await act(async () => button().click())
  assert.equal(userReads, 0)
  assert.deepEqual(writes, [])
  assert.deepEqual([productPath, tierPath, buyerPricePath, agreedQuotePath].map(path => records.get(path)), priorPrices)
}

async function expectPublished(price) {
  assert.equal(button().disabled, false)
  await act(async () => button().click())
  assert.match(host.textContent, /Saved quotations, PIs and invoices are unchanged/)
  assert.deepEqual(writes, [tierPath, productPath])
  assert.deepEqual(records.get(buyerPricePath), originalBuyerPrice)
  assert.equal(userReads, 0)
  assert.equal(records.get(tierPath).price_hkd, price)
  assert.equal(records.get(productPath).pricing_summary[0].price_hkd, price)
  assert.deepEqual(records.get(agreedQuotePath), agreedQuote)
}

test('waiting for a required rate preserves previous prices until an explicit publish', async () => {
  const pending = Promise.withResolvers()
  await open(() => pending.promise)
  await expectBlocked(/Loading exchange rates for USD/)
  await act(async () => pending.resolve({ USD: 8, EUR: '' }))
  assert.deepEqual(writes, [])
  await expectPublished(1600)
})

test('a missing Settings document blocks publication', async () => {
  await open(() => null)
  await expectBlocked(/No exchange rates have been configured.*USD/)
})

for (const [name, value] of Object.entries({ missing: undefined, text: 'invalid', 'numeric text': '8', zero: 0, negative: -8, infinite: Infinity, NaN })) {
  test(`a ${name} required Settings rate blocks publication`, async () => {
    await open(() => ({ RMB: 1.21, USD: value }))
    await expectBlocked(/No valid HKD exchange rate for USD/)
  })
}

test('a failed read can be retried, and CNY tooling requires a configured RMB rate', async () => {
  await open(() => Promise.reject(Error('Fictional Settings failure')), {
    unit_cost_currency: 'HKD', volume_tiers: [{ min_qty: 100, unit_cost: 80 }],
    tooling_sample_cost: 500, tooling_sample_cost_currency: 'CNY',
  })
  await expectBlocked(/Could not load exchange rates.*RMB/)
  const pending = Promise.withResolvers()
  readRates = () => pending.promise
  await act(async () => button(/^Retry rates$/).click())
  await expectBlocked(/Loading exchange rates for RMB/)
  await act(async () => pending.resolve({ RMB: 1.2, HKD: 25 }))
  await expectPublished(172)
})

test('HKD-only quotes can publish while unrelated rates are loading or invalid', async () => {
  const pending = Promise.withResolvers()
  await open(() => pending.promise, { unit_cost_currency: 'HKD' })
  await expectPublished(200)
  await act(async () => pending.resolve({ USD: 8, RMB: 0, HKD: 25 }))
  assert.equal(button().textContent, 'Re-publish')
  assert.match(host.textContent, /Up to date/)
})

test('on-demand pricing coverage uses published prices for all logins and leaves legacy lists untouched', async () => {
  await open(() => ({USD:8}))
  records.set('users/pending',{role:'customer',status:'pending'})
  records.set('users/test',{role:'customer',status:'approved',account_type:'internal'})
  records.set('users/recent',{role:'customer',status:'approved',base_currency:'евро'})
  await act(async () => button(/^Check coverage$/).click())
  assert.match(host.textContent,/0 of 2 approved customer logins see a price/)
  records.set(productPath, {...originalProduct, pricing_summary:null, prices_signature:JSON.stringify({
    cost:[[1,10,'HKD',[],0,'']], tiers:[[100,null]], rates:{HKD:1},
  })})
  await act(async () => button(/^Refresh coverage$/).click())
  assert.match(host.textContent,/2 of 2 approved customer logins see a price/)
  assert.match(host.textContent,/2 Automatic · 0 Fixed/)
  assert.deepEqual(records.get(buyerPricePath),originalBuyerPrice)
  assert.deepEqual(writes,[])
})

async function fillOption(label, value) {
  const input = host.querySelector('input[aria-label="'+label+'"]')
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
}

test('save patterns independently, reload and prevent stale edits without replacing buyer terms', async () => {
  await open(() => ({USD:8}))
  await act(async () => button(/Add pattern/).click())
  await fillOption('Pattern 1','Stars')
  await fillOption('With packaging 1','3.25')
  assert.equal(button().disabled, true)
  await act(async () => button(/^Save options$/).click())
  assert.deepEqual(writes,[productPath])
  const saved = records.get(productPath)
  assert.deepEqual(saved,{...originalProduct, corporate_options:[{pattern:'Stars', without:0, with:3.25}]})
  assert.deepEqual(records.get(buyerPricePath), originalBuyerPrice)
  await act(async () => root.unmount())
  root = createRoot(host)
  await act(async () => root.render(React.createElement(MemoryRouter, {
    initialEntries: ['/'+productPath], future: { v7_startTransition: true, v7_relativeSplatPath: true },
  }, React.createElement(Routes, null, React.createElement(Route, {
    path: '/products/:id', element: React.createElement(PricingTiers),
  })))))
  assert.equal(host.querySelector('input[aria-label="With packaging 1"]').value,'3.25')
  await fillOption('Pattern 1','Stripes')
  records.set(productPath,{...saved, corporate_options:[]})
  await act(async () => button(/^Save options$/).click())
  assert.match(host.textContent,/Another editor/)
  assert.equal(host.querySelector('input[aria-label="Pattern 1"]').value,'Stripes')
  assert.deepEqual(writes,[productPath])
  assert.deepEqual(records.get(agreedQuotePath),agreedQuote)
})

test('a delayed fixed publication cannot be overwritten by ordinary Publish, and Cancel keeps it fixed', async () => {
  const pending = Promise.withResolvers()
  delayProduct = pending.promise
  const product = {name:'Fictional glass set', id:'fictional-product'}
  const fields = fixedPublicationFields(product, {...fixedTier,id:'fictional-tier'})
  await open(() => ({USD:8}), {}, [...fixedRecords, [productPath, {...product,...fields,prices_published_at:{seconds:1760000000}}]])
  assert.equal(button().disabled, true)
  await act(async () => button().click())
  await act(async () => pending.resolve())
  let prompt
  window.confirm = message => { prompt = message; return false }
  await act(async () => button(/^Switch to Automatic/).click())
  assert.match(prompt,/Fictional glass set.*550 at 300/)
  assert.deepEqual(writes, [])
  assert.match(host.textContent,/Fixed price active/)
})

test('failed pricing groups read blocks publishing', async () => {
  failGroupRead = true
  await open(() => ({USD:8}))
  await expectBlocked(/Could not load pricing groups/)
})
