// Current form/QuoteDetail/Router and commercial mapping; fictional service I/O.
// Actual server transaction/rules proof lives in quote-conversion-emulator.mjs.
import { test as nodeTest, before, after, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { join, resolve, basename } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import {
  referenceFixtureQuoteAction,
  fixtureSourceToken
} from './quote-conversion-page-fixture.mjs'
const test = (name, fn) => nodeTest(name, { timeout: 10000 }, fn)
const require = createRequire(import.meta.url)
const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://fictional.test' })
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'Event',
  'MouseEvent',
  'localStorage',
  'FileReader'
])
  globalThis[key] = dom.window[key]
dom.window.HTMLElement.prototype.scrollIntoView = function () {}
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { MemoryRouter, Routes, Route, useNavigate, useLocation } = await import(
  'react-router-dom'
)
const { createRoot } = await import('react-dom/client'),
  { Simulate } = await import('react-dom/test-utils')
let scratch, Page, QuotePage, UploadModal, f, active, originalFetch, originalError, errors
const contexts = []
const deferred = () => {
  let resolve, reject
  const promise = new Promise((a, b) => {
    resolve = a
    reject = b
  })
  return { promise, resolve, reject }
}
const fixtureSource = await readFile('qa/shipment-references.test.mjs', 'utf8')
const stubs = Function(
  'return (' +
    fixtureSource.slice(
      fixtureSource.indexOf('const stubs=') + 'const stubs='.length,
      fixtureSource.indexOf('\nbefore(async()=>{')
    ) +
    ')'
)()
delete stubs.router
delete stubs.soNumber
stubs.quoteConversionModel =
  'export const conversionCanonical=JSON.stringify;export const quoteSourceToken=async(...a)=>globalThis.__shipmentReferences.sourceToken(...a);export const validConversionId=v=>typeof v==="string" && /^[a-z0-9-]+$/i.test(v)'
stubs.firebase = 'export const db={},storage={},authHeader=async()=>({Authorization:"Bearer fixture"})'
stubs.firestore = `const f=()=>globalThis.__shipmentReferences;
export const collection=(...p)=>p.flat();export const doc=(...p)=>{const parts=p.flat().filter(x=>typeof x==='string');if(parts.length%2)parts.push('fictional-'+(++f().ids));return{id:parts.at(-1),path:parts.join('/'),parts}};
export const query=(...p)=>p.flat(),orderBy=()=>{},where=()=>{},limit=()=>{},serverTimestamp=()=> 'FICTIONAL timestamp';
const data=path=>path.startsWith('client_quotes/')?f().quotes.get(path.split('/')[1]):f().records.get(path);
export {getDoc as getDocFromServer,getDocs as getDocsFromServer};export const getDoc=async ref=>{f().reads.push(ref.path);if(f().quoteReadFailure&&ref.path.startsWith('client_quotes/'))throw Error('Fictional quote read failure');const value=data(ref.path);return{id:ref.id,exists:()=>value!=null,data:()=>structuredClone(value)}};
export const getDocs=async raw=>{const path=raw.flat().filter(x=>typeof x==='string').join('/');if(path==='range_products')return{docs:[]};if(path.includes('client_quotes/'))return{docs:(f().visibleItems||f().quoteItems).map((item,i)=>({id:'quote-item-'+i,data:()=>structuredClone(item)}))};return{docs:[...f().records].filter(([key])=>key.startsWith(path+'/')&&key.split('/').length===path.split('/').length+1).map(([key,value])=>({id:key.split('/').at(-1),ref:{path:key},data:()=>structuredClone(value)}))}};
export const onSnapshot=(raw,next)=>{const path=raw.path||raw.flat().filter(x=>typeof x==='string').join('/');if(path.startsWith('client_quotes/'))next({docs:(f().visibleItems||[]).map((item,i)=>({id:'line-'+i,data:()=>structuredClone(item)}))});return()=>{}};
const forbidden=()=>{throw Error('Legacy client conversion write forbidden')};export const runTransaction=(_db,work)=>f().transaction ? f().transaction(work,getDoc) : forbidden();export{forbidden as updateDoc};
export const addDoc=async(raw,value)=>{const ref=doc(raw);if(ref.path.split('/').length===2&&ref.path.startsWith('client_quotes/')){f().quotes.set(ref.id,structuredClone(value));f().addedQuotes.push({id:ref.id,data:structuredClone(value)});return ref};f().records.set(ref.path,structuredClone(value));return ref};
const fail=()=>{throw Error('Unexpected independent mutation')};export{fail as writeBatch,fail as deleteDoc,fail as setDoc,fail as increment};`
stubs.storage =
  `export const ref=(_,path)=>path,uploadBytes=(path,file)=>globalThis.__shipmentReferences.upload(path,file),
    uploadBytesResumable=(path,file)=>globalThis.__shipmentReferences.transfer(path,file),
    getDownloadURL=path=>globalThis.__shipmentReferences.url?.(path) ?? 'https://example.invalid/'+path,deleteObject=()=>{throw Error("Unexpected delete")}`
stubs.bankAccounts =
  'export const listBankAccounts=async()=>[];export const accountForCurrency=()=>null;export const formatBankDetails=()=>""'
stubs.brandGallerySession = 'export const gallerySession=async()=>{}'
stubs.customerAssets =
  `export const loadCustomerAssets=id=>globalThis.__shipmentReferences.loadGallery(id)
   export const TYPE_LABEL={},CATEGORIES=['brand_asset','product_gallery'],
     CATEGORY_LABEL={brand_asset:'Brand Assets',product_gallery:'Product Gallery'}`
stubs.QuoteExport = 'export default()=>null'
stubs.QuoteProductPicker = 'export default()=>null'
function Bridge({ context }) {
  context.navigate = useNavigate()
  context.route = useLocation().pathname
  return null
}
const flush = async () =>
  act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
async function mount(path) {
  const ctx = { host: document.createElement('div') }
  document.body.append(ctx.host)
  ctx.root = createRoot(ctx.host)
  contexts.push(ctx)
  active = ctx
  await act(async () =>
    ctx.root.render(
      React.createElement(
        MemoryRouter,
        {
          initialEntries: [path],
          future: { v7_startTransition: true, v7_relativeSplatPath: true }
        },
        React.createElement(Bridge, { context: ctx }),
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: '/shipments/new',
            element: React.createElement(Page)
          }),
          React.createElement(Route, {
            path: '/shipments/:id',
            element: React.createElement(Page)
          }),
          React.createElement(Route, {
            path: '/quotes/:id',
            element: React.createElement(QuotePage, { uid: f.uid })
          }),
          React.createElement(Route, {
            path: '/elsewhere',
            element: React.createElement('p', null, 'Fictional other page')
          })
        )
      )
    )
  )
  await flush()
  if (path.startsWith('/quotes/')) await act(async () => {
    await crypto.subtle.digest('SHA-256', new Uint8Array(1))
    await new Promise(resolve => setTimeout(resolve, 10))
  })
  return ctx
}
const go = async (path) => {
  await act(async () => active.navigate(path))
  await flush()
}
const button = (label) =>
  [...active.host.querySelectorAll('button')].find((b) => b.textContent.trim() === label)
const click = async (el) => {
  assert.ok(Boolean(el))
  await act(async () => el.click())
  await flush()
}
const fill = async (el, value) => {
  assert.ok(Boolean(el))
  await act(async () => {
    el.value = value
    Simulate.change(el, { target: { value } })
  })
}
const submit = () => active.host.querySelector('button[type="submit"]')
const alerts = () =>
  [...active.host.querySelectorAll('[role=alert]')].map((x) => x.textContent)
const orders = () =>
  [...f.records]
    .filter(([p]) => /^orders\/[^/]+$/.test(p))
    .map(([path, data]) => ({ id: path.split('/')[1], ...data }))
const prepare = () => mount('/shipments/new?from_quote=qa-quote')
before(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'oc-conversion-ui-'))
  const plugin = {
    name: 'fictional-conversion-review',
    setup(b) {
      b.onResolve(
        {
          filter:
            /^(react(?:\/.*)?|react-dom(?:\/.*)?|react-router-dom|lucide-react|@dnd-kit\/.*)$/
        },
        (a) => ({ path: require.resolve(a.path), external: true })
      )
      b.onResolve({ filter: /^firebase\/(firestore|storage)$/ }, (a) => ({
        path: a.path.split('/')[1],
        namespace: 'fixture'
      }))
      b.onResolve({ filter: /^\.\.?\// }, (a) => {
        const name = basename(a.path).replace(/\.jsx?$/, '')
        if (name in stubs) return { path: name, namespace: 'fixture' }
      })
      b.onLoad({ filter: /.*/, namespace: 'fixture' }, (a) => ({
        contents: stubs[a.path],
        loader: 'js',
        resolveDir: process.cwd()
      }))
    }
  }
  for (const [name, path] of [
    ['form', 'src/pages/ShipmentForm.jsx'],
    ['upload', 'src/components/UploadQuoteModal.jsx'],
    ['quote', 'src/pages/QuoteDetail.jsx']
  ])
    await build({
      entryPoints: [resolve(path)],
      outfile: join(scratch, name + '.mjs'),
      bundle: true,
      platform: 'node',
      format: 'esm',
      jsx: 'automatic',
      plugins: [plugin]
    })
  Page = (await import(pathToFileURL(join(scratch, 'form.mjs')))).default
  UploadModal = (await import(pathToFileURL(join(scratch, 'upload.mjs')))).default
  QuotePage = (await import(pathToFileURL(join(scratch, 'quote.mjs')))).default
  originalFetch = globalThis.fetch
  globalThis.fetch = async (url, opts) => {
    if (url === '/api/quote-duplicate' && f.copy) {
      const request = JSON.parse(opts.body)
      f.requests.push(request)
      return Response.json(await f.copy(request))
    }
    throw Error('Network forbidden')
  }
})
beforeEach(() => {
  f = {
    ids: 0,
    records: new Map(),
    quotes: new Map([
      [
        'qa-quote',
        {
          quote_type: 'built',
          customer_id: 'qa-customer',
          client_name: 'Fictional Buyer',
          quote_currency: 'USD',
          quote_no: 'FICTIONAL-QUOTE',
          status: 'draft'
        }
      ]
    ]),
    quoteItems: [
      {
        is_custom: true,
        product_name: 'Fictional quoted item',
        product_unit: 'pcs',
        tiers: [
          { quantity: 1000, price: 1.222 },
          { quantity: 2000, price: 1.111 }
        ]
      }
    ],
    transactions: [],
    updates: [],
    reads: [],
    addedQuotes: [],
    customers: [{ id: 'qa-customer', company_name: 'Fictional Buyer' }]
  }
  localStorage.clear()
  f.uid = 'qa-operator'
  f.requests = []
  f.multipleOrders = true
  f.quoteSequence = 0
  f.quote = f.quotes.get('qa-quote')
  f.sourceToken = fixtureSourceToken
  f.quoteAction = (...args) => referenceFixtureQuoteAction(f, ...args)
  f.persistCreated = (op) => {
    f.records.set('orders/' + op.order_id, {
      ...op.payload.order,
      client_quote_id: op.quote_id,
      quote_conversion_id: op.id
    })
    op.payload.lines.forEach((line, i) =>
      f.records.set('orders/' + op.order_id + '/lines/line-' + i, line)
    )
  }
  f.invoiceAction = async () => ({ operation: null, history: [] })
  f.createdRecords = []
  f.createAttempts = 0
  f.allowCreate = true
  globalThis.__shipmentReferences = f
  errors = []
  originalError = console.error
  console.error = (...args) => errors.push(args.map(String).join(' '))
})
afterEach(async () => {
  try {
    for (const ctx of contexts) await act(async () => ctx.root.unmount())
    assert.deepEqual(errors, [])
  } finally {
    console.error = originalError
    for (const ctx of contexts.splice(0)) ctx.host.remove()
    delete globalThis.__shipmentReferences
  }
})
after(async () => {
  globalThis.fetch = originalFetch
  dom.window.close()
  if (scratch) await rm(scratch, { recursive: true, force: true })
})

test('actual Back re-entry after success shows saved order and blocks ordinary Create', async () => {
  await prepare()
  assert.equal(active.host.querySelector('h1').textContent, 'Quote orders')
  await click(submit())
  assert.equal(orders().length, 1)
  assert.equal(active.route, '/shipments/fictional-order-1')
  await go(-1)
  assert.equal(active.route, '/shipments/new')
  assert.equal(Boolean(submit()), false)
  assert.equal(
    Boolean(active.host.querySelector('a[href="/shipments/fictional-order-1"]')),
    true
  )
  assert.equal(f.createAttempts, 1)
})
test('two loaded editors do not turn the second ordinary Create into an additional order', async () => {
  const a = await prepare(),
    b = await prepare()
  active = a
  await click(submit())
  active = b
  await click(submit())
  assert.equal(orders().length, 1)
  assert.equal(f.createAttempts, 1)
  assert.equal(Boolean(submit()), false)
  assert.match(active.host.textContent, /Create additional order/)
})
test('lost prepare response exposes saved request; reopen and Resume commit once', async () => {
  await prepare()
  f.lostPrepare = true
  await click(submit())
  assert.equal(orders().length, 0)
  assert.equal(Boolean(submit()), false)
  assert.match(alerts().join(' '), /prepared response lost/)
  await go('/elsewhere')
  await go('/shipments/new?from_quote=qa-quote')
  await click(button('Resume saved conversion'))
  assert.equal(orders().length, 1)
  assert.equal(f.createAttempts, 1)
  assert.equal(active.route, '/shipments/fictional-order-1')
})
test('lost commit response shows existing order with no fresh Create or second request', async () => {
  await prepare()
  f.lostCommit = true
  await click(submit())
  assert.equal(orders().length, 1)
  assert.equal(Boolean(submit()), false)
  assert.match(alerts().join(' '), /committed response lost/)
  await click(active.host.querySelector('a[href="/shipments/fictional-order-1"]'))
  assert.equal(active.route, '/shipments/fictional-order-1')
  assert.equal(f.createAttempts, 1)
})
test('uncertain response with failed status blocks Create until saved-state check succeeds', async () => {
  await prepare()
  f.lostPrepare = true
  f.statusFailure = true
  await click(submit())
  assert.equal(Boolean(submit()), false)
  assert.equal(orders().length, 0)
  delete f.statusFailure
  await click(button('Check saved requests'))
  assert.equal(Boolean(button('Resume saved conversion')), true)
  await click(button('Resume saved conversion'))
  assert.equal(orders().length, 1)
  assert.equal(f.createAttempts, 1)
})
test('intentional additional order requires a reason and preserves first order and separate edited quantities', async () => {
  await prepare()
  await click(submit())
  const original = structuredClone(orders()[0])
  await go(-1)
  await click(button('Create additional order'))
  assert.equal(button('Review additional order').disabled, true)
  await fill(
    active.host.querySelector('textarea[maxlength="500"]'),
    'Reviewed second partial order'
  )
  await click(button('Review additional order'))
  assert.equal(Boolean(submit()), true)
  await fill(active.host.querySelector('[placeholder="Qty"]'), '500')
  await fill(active.host.querySelector('[placeholder="e.g. 56909"]'), 'Fictional PO B')
  await click(submit())
  assert.equal(orders().length, 2)
  assert.deepEqual(orders()[0], original)
  assert.equal(orders()[1].total_amount, 611)
  assert.equal(orders()[1].customer_po, 'Fictional PO B')
  const request = f.quoteRequests.filter((r) => r.action === 'prepare').at(-1)
  assert.equal(request.details.kind, 'additional')
  assert.equal(request.details.reason, 'Reviewed second partial order')
  assert.equal(f.updates.length, 0, 'no independent client quote-link write')
})
test('pending response after leaving does not hijack navigation; returning recovers the committed order', async () => {
  await prepare()
  f.prepareGate = deferred()
  await click(submit())
  assert.equal(submit().disabled, true)
  await go('/elsewhere')
  await act(async () => f.prepareGate.resolve())
  await flush()
  assert.equal(active.route, '/elsewhere')
  assert.equal(orders().length, 1)
  await go('/shipments/new?from_quote=qa-quote')
  assert.equal(Boolean(submit()), false)
  assert.equal(f.createAttempts, 1)
})
test('saved prepared quantities and Unicode notes remain readable on Resume UI', async () => {
  await prepare()
  await fill(active.host.querySelector('[placeholder="Qty"]'), '500')
  f.commitFailure = true
  await click(submit())
  assert.equal(Boolean(submit()), false)
  assert.match(active.host.textContent, /500 pcs/)
  assert.match(active.host.textContent, /Fictional quoted item/)
  assert.equal(orders().length, 0)
  delete f.commitFailure
  await click(button('Resume saved conversion'))
  const line = [...f.records].find(([p]) => p.includes('/lines/'))[1]
  assert.equal(line.qty_ordered, 500)
  assert.equal(line.unit_price, 1.222)
})
test('legacy additional order needs explicit legacy acknowledgment as well as a reason', async () => {
  f.quoteLegacy = {
    order_id: 'legacy',
    order_no: 'SO-FICTIONAL-LEGACY',
    missing: false,
    customer_matches: true,
    review_token: 'fictional-review',
    verified: false
  }
  await prepare()
  assert.equal(Boolean(submit()), false)
  await click(button('Create additional order'))
  await fill(
    active.host.querySelector('textarea[maxlength="500"]'),
    'Reviewed legacy link'
  )
  assert.equal(button('Review additional order').disabled, true)
  await click(active.host.querySelector('input[type="checkbox"]'))
  await click(button('Review additional order'))
  assert.equal(Boolean(submit()), true)
  await click(submit())
  const request = f.quoteRequests.find((r) => r.action === 'prepare')
  assert.deepEqual(request.details.legacy_review, {
    order_id: 'legacy',
    review_token: 'fictional-review'
  })
})
test('Duplicate coalesces rapid clicks, stores only identity and checks the same request after interruption', async () => {
  const late = deferred()
  f.copy = () => late.promise
  await mount('/quotes/qa-quote')
  const copy = button('Duplicate')
  assert.equal(copy.disabled, false)
  await act(async () => { copy.click(); copy.click() })
  assert.equal(f.requests.length, 1)
  const first = f.requests[0]
  assert.equal(first.action, 'copy')
  assert.deepEqual(Object.keys(first).sort(), ['action','quote_id','request_id','source_version'])
  assert.equal(first.source_version.length, 64)
  const pending = JSON.parse(localStorage.getItem(localStorage.key(0)))
  assert.deepEqual(pending, { request_id:first.request_id, source_version:first.source_version })
  await go('/elsewhere')
  await act(async () => late.resolve({ state:'confirmed', copy_id:'saved-copy' }))
  assert.equal(active.route, '/elsewhere')
  f.uid = 'second-operator'
  await mount('/quotes/qa-quote')
  assert.ok(button('Duplicate'))
  f.uid = 'qa-operator'
  await mount('/quotes/qa-quote')
  f.quotes.set('saved-copy', { ...f.quote })
  f.copy = () => ({ state:'confirmed', copy_id:'saved-copy' })
  await click(button('Check copy'))
  assert.deepEqual(f.requests[1], { ...first, action:'check' })
  assert.equal(active.route, '/quotes/saved-copy')
  assert.equal(localStorage.length, 0)
  assert.equal(f.addedQuotes.length, 0)
})

test('lost request offers a read-only check before retry and protects a changed destination', async () => {
  await mount('/quotes/qa-quote')
  f.copy = () => { throw Error('timeout') }
  await click(button('Duplicate'))
  assert.match(alerts().join(' '), /Could not confirm/)
  assert.equal(button('Delete').disabled, true)
  f.copy = () => ({ state:'absent' })
  await click(button('Check copy'))
  f.copy = () => ({ state:'review', copy_id:'changed' })
  await click(button('Retry copy'))
  assert.deepEqual(f.requests.map(r=>r.action), ['copy','check','copy'])
  assert.deepEqual(f.requests[0], f.requests[2])
  assert.equal(active.route, '/quotes/qa-quote')
  assert.ok(button('Dismiss after review'))
  assert.equal(button('Duplicate'), undefined)
  assert.match(alerts().join(' '), /missing, changed/)
  assert.equal(f.addedQuotes.length, 0)
})

test('stale source reports a reload, dirty drafts cannot start a copy', async () => {
  await mount('/quotes/qa-quote')
  f.copy = () => ({ state:'stale' })
  await click(button('Duplicate'))
  assert.match(alerts().join(' '), /Reload and review/)
  assert.equal(localStorage.length, 0)
  assert.equal(button('Delete').disabled, false)
  await fill(active.host.querySelector('input[placeholder="Client name"]'), 'Changed')
  assert.equal(button('Duplicate').disabled, true)
  assert.equal(f.requests.length, 1)
})

test('storage failure stops the copy before any request is sent', async () => {
  await mount('/quotes/qa-quote')
  const prototype = Object.getPrototypeOf(localStorage)
  const original = prototype.setItem
  try {
    prototype.setItem = () => { throw Error('Storage full') }
    f.copy = () => ({ state: 'absent' })
    await click(button('Duplicate'))
    assert.match(alerts().join(' '), /browser storage/)
    assert.equal(f.requests.length, 0)
    assert.equal(localStorage.length, 0)
  } finally {
    prototype.setItem = original
  }
})

test('invalid source prices on re-entry keep committed history accessible without a new Create', async () => {
  await prepare()
  await click(submit())
  Object.assign(f.quoteItems[0], {
    product_collection: 'range_products',
    product_id: 'fictional-range',
    is_custom: false,
    tiers: [{ quantity: 1000, price: 0 }]
  })
  await go(-1)
  assert.equal(Boolean(submit()), false)
  assert.equal(
    Boolean(active.host.querySelector('a[href="/shipments/fictional-order-1"]')),
    true
  )
  assert.match(alerts().join(' '), /no quantity or positive price/)
  assert.equal(Boolean(button('Create additional order')), false)
})
test('source becoming an uploaded document still exposes the saved request and cancellation controls', async () => {
  await prepare()
  f.commitFailure = true
  await click(submit())
  f.quote.quote_type = 'uploaded'
  await go('/elsewhere')
  await go('/shipments/new?from_quote=qa-quote')
  assert.equal(Boolean(submit()), false)
  assert.equal(Boolean(button('Resume saved conversion')), true)
  assert.equal(Boolean(button('Cancel uncommitted request')), true)
  assert.match(alerts().join(' '), /uploaded document/)
})

test('two colours convert in quote order, and PI Add variation makes an independent third line', async () => {
  const gift = { product_id: 'one-gift', product_name: 'Bottle', product_collection: 'products', product_unit: 'pcs' }
  f.quoteItems = [
    { ...gift, gift_variation:'White', sort_order:1, tiers:[{quantity:50,price:5}] },
    { ...gift, gift_variation:'Navy', sort_order:0, tiers:[{quantity:100,price:4}] }
  ]
  const proto = dom.window.HTMLDialogElement.prototype
  proto.showModal = function () { this.open = true }
  proto.close = function () { this.open = false }
  await prepare()
  const descriptions = () => [...active.host.querySelectorAll('textarea[placeholder="Description"]')].map(x=>x.value)
  assert.deepEqual(descriptions(), ['Bottle — Navy', 'Bottle — White'])
  await click(button('+ Add variation'))
  const dialog = active.host.querySelector('dialog')
  await fill(dialog.querySelectorAll('textarea')[1], 'Bottle — Rose')
  await click(dialog.querySelector('.btn-primary'))
  assert.deepEqual(descriptions(), ['Bottle — Navy', 'Bottle — White', 'Bottle — Rose'])
  assert.equal(f.createAttempts,0)
  await fill(active.host.querySelectorAll('input[placeholder="Qty"]')[2], '20')
  await click(submit())
  assert.equal(orders().length, 1)
  const lines = f.quoteLatest.payload.lines
  assert.deepEqual(lines.map(l=>[l.line_no,l.description,l.qty_ordered,l.unit_price,l.matched_product_ref.id]),[
    [1,'Bottle — Navy',100,4,'one-gift'], [2,'Bottle — White',50,5,'one-gift'], [3,'Bottle — Rose',20,4,'one-gift']
  ])
  assert.equal(f.quoteLatest.payload.order.total_amount,730)
})

test('Quote Detail offers Add variation only on gifts and keeps the fields after a duplicate entry', async () => {
  const gift = { product_id: 'gift', product_name: 'Bottle', product_unit: 'pcs', tiers: [{ quantity: 100, price: 4 }] }
  f.visibleItems = [gift, { ...gift, product_collection: 'range_products' }, { ...gift, is_custom: true }]
  const proto = dom.window.HTMLDialogElement.prototype
  proto.showModal = function () { this.open = true }
  proto.close = function () { this.open = false }
  await mount('/quotes/qa-quote')
  assert.equal([...active.host.querySelectorAll('button')].filter(b=>b.textContent === '+ Add variation').length, 1)
  await click(button('+ Add variation'))
  const dialog = active.host.querySelector('dialog')
  const inputs = dialog.querySelectorAll('input')
  await fill(inputs[0], 'Navy')
  await fill(inputs[1], ' navy ')
  await click(dialog.querySelector('.btn-primary'))
  assert.match(dialog.textContent,/two different variations/)
  assert.equal(inputs[0].value,'Navy')
  await click(dialog.querySelector('.btn-secondary'))
  assert.equal(active.host.querySelector('dialog'),null)
})


async function openQuoteGallery() {
  const requests = []
  f.loadGallery = id => {
    const request = deferred()
    requests.push({ id, ...request })
    return request.promise
  }
  await mount('/quotes/qa-quote')
  await click([...active.host.querySelectorAll('span')].find(el => el.textContent === 'change'))
  assert.equal(requests.length, 0)
  await click(button('Customer brand images'))
  assert.deepEqual(requests.map(r => r.id), ['qa-customer'])
  return requests
}

test('quote gallery loads once across tab changes, including an empty result', async () => {
  const requests = await openQuoteGallery()
  await click(button('Product images'))
  await click(button('Customer brand images'))
  assert.equal(requests.length, 1)
  await act(async () => requests[0].resolve([]))
  await click(button('Product images'))
  await click(button('Customer brand images'))
  assert.equal(requests.length, 1)
  assert.match(active.host.textContent, /No product gallery for this customer/)
})

test('quote gallery failure waits for explicit retry and still allows logo selection', async () => {
  const requests = await openQuoteGallery()
  await act(async () => requests[0].reject(new Error('Fictional outage')))
  await click(button('Product images'))
  await click(button('Customer brand images'))
  assert.equal(requests.length, 1)
  assert.match(active.host.textContent, /Fictional outage/)
  await click(button('Retry'))
  assert.equal(requests.length, 2)
  assert.ok(!button('Retry'))
  const logo = { id: 'logo', category: 'brand_asset', title: 'Fictional logo', file_url: '/fictional-logo.png' }
  await act(async () => requests[1].resolve([logo]))
  await click(active.host.querySelector('img[alt="Fictional logo"]'))
  assert.ok(active.host.querySelector('img[src="/fictional-logo.png"]'))
  assert.equal(requests.length, 2)
  assert.deepEqual(f.updates, [])
})

test('quote gallery ignores late results after closing and reopening the picker', async () => {
  const requests = await openQuoteGallery()
  await click(button('×'))
  await click([...active.host.querySelectorAll('span')].find(el => el.textContent === 'change'))
  await click(button('Customer brand images'))
  assert.equal(requests.length, 2)
  await act(async () => requests[1].resolve([]))
  await act(async () => requests[0].resolve([
    { id: 'old', category: 'product_gallery', title: 'Old photo', file_url: '/old.png' }
  ]))
  assert.match(active.host.textContent, /No product gallery for this customer/)
  assert.ok(!active.host.querySelector('img[src="/old.png"]'))
  assert.equal(requests.length, 2)
})

// The editor fingerprints the reloaded snapshot via asynchronous Web Crypto.
async function finishUploadedEdit(label) {
  await click(button(label))
  for (let i = 0; i < 100 && active.host.querySelector('fieldset:disabled'); i++) {
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)) })
  }
  assert.equal(active.host.querySelector('fieldset:disabled'), null)
}

async function openUploaded() {
  Object.assign(f.quote, { quote_type: 'uploaded', amount: 0, attachments: [
    { name: 'Original.pdf', url: 'https://example.invalid/original', path: 'client_quotes/qa-quote/original' }
  ] })
  f.uploads = []
  f.upload = async (path, file) => {
    f.uploads.push({ path, file })
    if (f.uploads.length === 2) throw Error('Interrupted second upload')
  }
  f.transaction = async (work, get) => {
    await work({ get, update(ref, patch) {
      assert.equal(ref.path, 'client_quotes/qa-quote')
      f.updates.push(patch)
      Object.assign(f.quote, patch)
    } })
  }
  await mount('/quotes/qa-quote')
}

test('uploaded quote waits for Save Changes, retains files on failure and restores a removed PDF', async () => {
  await openUploaded()
  const amount = active.host.querySelector('input[type=number]')
  assert.equal(amount.value, '0')
  await fill(amount, '123.45')
  await fill(active.host.querySelector('textarea'), 'Keep my changes')
  await click(button('sent'))
  await click(active.host.querySelector('[aria-label="Remove Original.pdf"]'))
  const input = active.host.querySelector('input[type=file]')
  const files = ['A', 'B'].map(letter => new window.File(['%PDF-1.4 ' + letter], '同名.pdf', {type:'application/pdf'}))
  await act(async () => Simulate.change(input, { target: { files } }))
  assert.equal(f.uploads.length, 0)
  assert.equal(f.updates.length, 0)
  assert.equal(button('Delete this quote').disabled, true)
  await finishUploadedEdit('Save Changes')
  assert.match(alerts().join(' '), /still here/)
  assert.equal(f.quote.attachments[0].name, 'Original.pdf')
  assert.equal(f.updates.length, 0)
  assert.equal(f.uploads.length, 2)
  assert.equal(active.host.querySelector('textarea').value, 'Keep my changes')
  await finishUploadedEdit('Save Changes')
  assert.equal(f.uploads.length, 3)
  assert.equal(f.uploads[1].path, f.uploads[2].path)
  assert.notEqual(f.uploads[0].path, f.uploads[1].path)
  assert.equal(f.updates.length, 1)
  assert.equal(f.quote.amount, 123.45)
  assert.equal(f.quote.status, 'sent')
  assert.equal(f.quote.attachments.length, 2)
  assert.equal(f.quote.removed_attachments[0].name, 'Original.pdf')
  assert.match(active.host.textContent, /All changes saved/)
  await click(button('Restore'))
  await finishUploadedEdit('Save Changes')
  assert.equal(f.quote.attachments[2].url, 'https://example.invalid/original')
  assert.deepEqual(f.quote.removed_attachments, [])
})

test('uploaded quote conflict keeps the losing draft until explicit discard reloads the winner', async () => {
  await openUploaded()
  await fill(active.host.querySelector('textarea'), 'Losing notes')
  f.quote.notes = 'Other tab'
  await finishUploadedEdit('Save Changes')
  assert.match(alerts().join(' '), /quotation changed/)
  assert.equal(active.host.querySelector('textarea').value, 'Losing notes')
  assert.equal(button('Save Changes').disabled, true)
  assert.equal(f.updates.length, 0)
  const confirm = window.confirm
  try {
    window.confirm = () => true
    await finishUploadedEdit('Discard changes')
    assert.equal(active.host.querySelector('textarea').value, 'Other tab')
    assert.ok(!button('Save Changes'))
  } finally { window.confirm = confirm }
})

async function openUploadModal() {
  const host = document.createElement('div')
  document.body.append(host)
  active = { host, root: createRoot(host) }
  contexts.push(active)
  f.closed = 0
  f.created = []
  f.transaction = async (work, get) => work({ get, set(ref, value) {
    assert.equal(ref.parts[0], 'client_quotes')
    f.quotes.set(ref.id, value)
  } })
  await act(async () => active.root.render(React.createElement(UploadModal, {
    onClose: () => f.closed++, onCreated: id => f.created.push(id)
  })))
  await fill(host.querySelector('input[required]'), 'Fixture')
  const files = ['one','two'].map(text => new window.File(['%PDF-1.4 ' + text], 'Twin.pdf', {type:'application/pdf'}))
  await act(async () => Simulate.change(host.querySelector('input[type=file]'), {target:{files}}))
}

function transferTask(promise) {
  return Object.assign(promise, { on(event, progress) {
    assert.equal(event, 'state_changed')
    progress({ bytesTransferred: 5, totalBytes: 10 })
    return () => {}
  } })
}

test('new upload prevents double submit and closure, retries only failed file with same path', async () => {
  await openUploadModal()
  const wait = deferred()
  const paths = []
  f.transfer = path => {
    paths.push(path)
    return transferTask(paths.length === 1 ? wait.promise : paths.length === 2 ? Promise.reject(Error('offline')) : Promise.resolve())
  }
  await click(submit())
  await act(async () => Simulate.submit(active.host.querySelector('form')))
  assert.match(active.host.textContent, /50%/)
  assert.equal(paths.length, 1)
  assert.ok(button('Cancel').disabled)
  assert.ok(button('×').disabled)
  await click(active.host.querySelector('.absolute'))
  assert.equal(f.closed, 0)
  assert.equal(window.dispatchEvent(new Event('beforeunload', { cancelable: true })), false)
  await act(async () => wait.resolve())
  assert.equal(f.quotes.size, 1) // Only the fixture from beforeEach.
  assert.match(alerts().join(' '), /Twin.pdf/)
  assert.notEqual(paths[0], paths[1])
  await click(button('Retry'))
  assert.equal(paths.length, 3)
  assert.equal(paths[1], paths[2])
  assert.equal(f.created.length, 1)
  assert.equal(f.closed, 1)
  const saved = f.quotes.get(f.created[0])
  assert.deepEqual(saved.attachments.map(a => a.path), paths.slice(0,2))
  assert.ok(paths.every(path => path.startsWith('client_quotes/' + f.created[0] + '/')))
})

test('new upload retries URL lookup and lost save response without resending completed files', async () => {
  await openUploadModal()
  let transfers = 0, urls = 0, responses = 0
  f.transfer = () => { transfers++; return transferTask(Promise.resolve()) }
  f.url = path => {
    if (++urls === 1) throw Error('URL unavailable')
    return 'https://example.invalid/' + path
  }
  const write = f.transaction
  f.transaction = async (...args) => {
    await write(...args)
    if (++responses === 1) throw Error('Lost response')
  }
  await click(submit())
  assert.equal(f.quotes.size, 1)
  await click(button('Retry'))
  assert.equal(f.quotes.size, 2)
  assert.match(alerts().join(' '), /confirm the save/)
  assert.equal(f.closed, 0)
  await click(button('Retry'))
  assert.equal(f.quotes.size, 2)
  assert.equal(f.created.length, 1)
  assert.equal(transfers, 2)
  assert.equal(urls, 3)
  assert.equal(f.closed, 1)
})

test('Configure keeps the original and selects just one packaging and pattern option', async()=>{
  f.visibleItems=[{product_id:'bag',product_name:'Bag',product_unit:'pcs',unit_cost_hkd:30,tiers:[{quantity:100,price:84}]}]
  const proto=dom.window.HTMLDialogElement.prototype
  proto.showModal=function(){this.open=true}
  proto.close=function(){this.open=false}
  await mount('/quotes/qa-quote')
  await click(button('Configure'))
  const dialog=active.host.querySelector('dialog')
  await fill(dialog.querySelector('[placeholder="Plain or printed"]'),'Printed')
  await fill(dialog.querySelector('[aria-label="Pattern price"]'),'6')
  await fill(dialog.querySelector('[placeholder="No box or gift box"]'),'Box')
  await fill(dialog.querySelector('[aria-label="Packaging price"]'),'8')
  await fill(dialog.querySelector('select'),'one')
  await click(button('+ Add as variation'))
  assert.match(active.host.textContent,/Choose one option/)
  const radios=active.host.querySelectorAll('input[type=radio]')
  assert.equal(radios.length,2)
  await click(radios[1])
  assert.doesNotMatch(active.host.textContent,/Choose one option/)
  assert.match(active.host.textContent,/Printed · Box/)
  assert.ok(radios[1].checked)
})

test('PI starts with just the chosen pattern and packaging plus ordinary items',async()=>{
  const gift={product_id:'bag',product_name:'Bag',product_collection:'products',product_unit:'pcs'}
  f.quoteItems=[
    {...gift,gift_choice:'option',gift_options:{pattern:{label:'Plain'}},tiers:[{quantity:100,price:84}]},
    {...gift,gift_choice:'selected',gift_options:{pattern:{label:'Printed'},packaging:{label:'Box',cost:98765}},tiers:[{quantity:100,price:98}]},
    {is_custom:true,product_name:'Shipping',tiers:[{quantity:1,price:20}]},
  ]
  await prepare()
  await click(submit())
  const {lines,order}=f.quoteLatest.payload
  assert.deepEqual(lines.map(l=>[l.line_no,l.description,l.unit_price]),[[1,'Bag — Printed · Box',98],[2,'Shipping',20]])
  assert.equal(order.total_amount,9820)
  assert.doesNotMatch(JSON.stringify(lines),/98765|Plain|gift_options/)
})

test('an unpriced gift can be edited and saved, while export waits for a positive price',async()=>{
  f.visibleItems=[{product_id:'folio',product_name:'Folio',tiers:[{quantity:100,price:''}]}]
  await mount('/quotes/qa-quote')
  assert.equal(button('Export').disabled,true)
  assert.match(active.host.textContent,/Price required for Folio/)
  const price=active.host.querySelector('[aria-label^="Unit price"]')
  assert.equal(price.getAttribute('aria-invalid'),'true')
  await fill(price,'0')
  assert.equal(button('Save Changes').disabled,false)
  await fill(price,'87.25')
  assert.doesNotMatch(active.host.textContent,/Price required/)
  assert.equal(button('Export').disabled,true) // normal unsaved-edit guard
})
test('direct PI navigation refuses an unpriced corporate product',async()=>{
  f.quoteItems=[{product_id:'folio',product_name:'Folio',tiers:[{quantity:100,price:0}]}]
  await prepare()
  assert.equal(Boolean(submit()),false)
  assert.match(active.host.textContent,/Price required for Folio/)
  assert.equal(orders().length,0)
})
