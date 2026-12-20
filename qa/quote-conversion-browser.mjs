// Isolated native Chrome, actual pages/Web SDK/Admin endpoint and demo emulator.
// No production credentials, real counters, customer email or owner browser.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { basename, resolve } from 'node:path'
import { build } from 'esbuild'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { createQuoteDuplicateHandler } from '../netlify/functions/lib/quoteDuplicate.js'
import { seedGiftPairs } from './linked-gift-groups.mjs'
import { createQuoteConversionRepository } from '../netlify/functions/lib/quoteConversionRepository.js'
import { createQuoteConversionHandler } from '../netlify/functions/lib/quoteConversionHandler.js'
const out = 'qa/out/quote-conversion-recovery',
  projectId = 'demo-quote-conversion-browser'
assert.match(process.env.FIRESTORE_EMULATOR_HOST || '', /^127\.0\.0\.1:\d+$/)
await mkdir(out, { recursive: true })
const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':'),
  app = initializeApp({ projectId }, 'conversion-browser'),
  db = getFirestore(app)
const env = await initializeTestEnvironment({
  projectId,
  firestore: { rules: await readFile('firestore.rules', 'utf8') }
})
const repo = createQuoteConversionRepository(db, () => FieldValue.serverTimestamp())
let failCommit = false,
  loseCommit = false,
  losePrepare = false,
  server,
  browser
const verifyToken = async t => {
  if (t !== 'fictional-browser-admin') throw Error()
  return { uid: 'admin' }
}
const copyHandler = createQuoteDuplicateHandler(db, verifyToken)
const handler = createQuoteConversionHandler({
  verifyToken,
  getProfile: async (uid) => (await db.doc('users/' + uid).get()).data(),
  repo: {
    ...repo,
    async prepare(...args) {
      const result = await repo.prepare(...args)
      if (losePrepare) {
        losePrepare = false
        throw Error('Fictional prepared response lost')
      }
      return result
    },
    async commit(...args) {
      if (failCommit) throw Error('Fictional commit unavailable')
      const result = await repo.commit(...args)
      if (loseCommit) {
        loseCommit = false
        throw Error('Fictional committed response lost')
      }
      return result
    }
  }
})
const firebase = `import{initializeApp}from'firebase/app';import{getFirestore,connectFirestoreEmulator}from'firebase/firestore';export const db=getFirestore(initializeApp({projectId:'${projectId}',apiKey:'fictional-api',appId:'fictional-app'}));connectFirestoreEmulator(db,'${host}',${Number(port)},{mockUserToken:{sub:'admin'}});export const storage={};export const authHeader=async()=>({Authorization:'Bearer fictional-browser-admin'});`
const stubs = {
  firebase,
  customer: `export const loadCustomers=async()=>[{id:'fictional-customer',company_name:'Fictional 中文 Buyer'}];export const getCustomer=async()=>null;export const primaryContact=()=>null;export const saveCustomer=()=>{throw Error('No customer write')};`,
  criticalComponents:
    'export const buildProductIndex=()=>new Map();export const matchProductCode=()=>null;',
  bankAccounts:
    'export const listBankAccounts=async()=>[];export const accountForCurrency=()=>null;export const formatBankDetails=()=>"";',
  customerAssets:
    'export const loadCustomerAssets=async()=>[];export const TYPE_LABEL={},CATEGORIES=[],CATEGORY_LABEL={};',
  QuoteExport: 'export default()=>null;',
  brandGallerySession: 'export const gallerySession=async()=>{throw Error("No private gallery in this fixture")}',
  ConfirmDialog: 'export default()=>null;',
  LineImagePicker: 'export default()=>null;',
  PackingListEditor: 'export default()=>null;',
  FreightComparison: 'export default()=>null;',
  OrderStockIssue: 'export default()=>null;',
  OrderInventoryIssue: 'export default()=>null;',
  crystals:
    'export const crystalInventory={order:{reserved:"crystals_reserved",committed:"crystals_committed"}};',
  packaging:
    'export const packagingInventory={order:{reserved:"packaging_reserved",committed:"packaging_committed"}};',
  orderStock:
    'export const metalOrderConfig={order:{reserved:"metal_reserved",committed:"metal_committed"}};',
  invoiceRecovery:
    'export const invoiceAction=async(_id,action)=>{if(action!=="status")throw Error("No invoice allocation allowed");return{operation:null,history:[]}};',
  ucRegistry:
    'const fail=()=>{throw Error("No financial calls allowed")};export{fail as upsertInvoice,fail as allocateOrderUc,fail as allocateInvoice,fail as updateUcInvoice};',
  erpSoImport:
    'const fail=()=>{throw Error("No ERP calls allowed")};export{fail as fetchErpSoLines,fail as diffLines,fail as adoptErpLineUnits};'
}
const entry = `import React from'react';import{createRoot}from'react-dom/client';import{BrowserRouter,Routes,Route,Link}from'react-router-dom';import Page from'./src/pages/ShipmentForm.jsx';import Quote from'./src/pages/QuoteDetail.jsx';createRoot(document.getElementById('root')).render(<BrowserRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><main className="p-4 max-w-6xl mx-auto"><p className="text-sm mb-4">FICTIONAL CONVERSION QA · isolated demo</p><Link className="btn-secondary mb-4" to="/elsewhere">Fictional other page</Link><Routes><Route path="/shipments/new" element={<Page/>}/><Route path="/shipments/:id" element={<Page/>}/><Route path="/quotes/:id" element={<Quote uid="admin"/>}/><Route path="/elsewhere" element={<p>Fictional other page</p>}/></Routes></main></BrowserRouter>);`
await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
  outfile: out + '/browser.js',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  plugins: [
    {
      name: 'fictional-browser-io',
      setup(b) {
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
  ]
})
const index = await readFile('dist/index.html', 'utf8'),
  cssPath = index.match(/href="([^" ]+\.css)"/)?.[1]
assert.ok(cssPath, 'Actual built CSS required')
const css = await readFile(resolve('dist', '.' + cssPath)),
  reports = []
const quote = {
  quote_no: 'FICTIONAL-QUOTE',
  quote_type: 'built',
  customer_id: 'fictional-customer',
  client_name: 'Fictional 中文 Buyer',
  quote_currency: 'USD',
  notes: 'Keep original 中文 notes',
  attachments: [
    { name: '原件 & evidence.pdf', url: 'https://example.invalid/original.pdf' }
  ],
  quote_date: '2026-11-08'
}
const item = {
  is_custom: true,
  product_name: 'Fictional Rosaline pear crystal — original drawing and application',
  product_unit: 'pcs',
  tiers: [
    { quantity: 1000, price: 1.222, remarks: 'Keep original tier notes 中文' },
    { quantity: 2000, price: 1.111 }
  ]
}
const reset = async () => {
  failCommit = loseCommit = losePrepare = false
  await env.clearFirestore()
  await db.doc('users/admin').set({ role: 'admin', status: 'approved' })
  await db.doc('client_quotes/fictional-quote').set(quote)
  await db
    .doc('client_quotes/fictional-quote/items/item')
    .set({ ...item, createdAt: FieldValue.serverTimestamp() })
  await db
    .doc('counters/so_' + String(new Date().getUTCFullYear()).slice(-2))
    .set({ last: 100, kind: 'so' })
}
const orderCount = async () => (await db.collection('orders').get()).size
try {
  server = createServer(async (req, res) => {
    try {
      if (['/api/quote-duplicate','/api/quote-order-conversion'].includes(req.url)) {
        const endpoint = req.url === '/api/quote-duplicate' ? copyHandler : handler
        const chunks = []
        for await (const c of req) chunks.push(c)
        const response = await endpoint(
          new Request('http://127.0.0.1' + req.url, {
            method: req.method,
            headers: req.headers,
            body: Buffer.concat(chunks)
          })
        )
        res.writeHead(response.status, Object.fromEntries(response.headers))
        res.end(await response.text())
        return
      }
      if (req.url === '/browser.js') {
        res.setHeader('Content-Type', 'text/javascript')
        res.end(await readFile(out + '/browser.js'))
        return
      }
      if (req.url === '/style.css') {
        res.setHeader('Content-Type', 'text/css')
        res.end(css)
        return
      }
      res.setHeader('Content-Type', 'text/html')
      res.end(
        '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="root"></div><script type="module" src="/browser.js"></script>'
      )
    } catch {
      res.writeHead(500)
      res.end('Fictional QA server error')
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const origin = 'http://127.0.0.1:' + server.address().port
  const require = createRequire(
      new URL('../.qa-playwright/package.json', import.meta.url)
    ),
    { chromium } = require('playwright-core')
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  for (const width of [1280, 375]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } }),
      page = await context.newPage(),
      errors = []
    page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => errors.push(e.message))
    const start = async () => {
      await page.goto(origin + '/shipments/new?from_quote=fictional-quote')
      await page.getByRole('button', { name: 'Create Order', exact: true }).waitFor()
    }
    const snap = async (name) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth
      )
      assert.equal(overflow, false, name + ' horizontal overflow')
      await page.screenshot({ path: `${out}/${width}-${name}.png`, fullPage: true })
    }
    const save = async () => {
      await page.getByRole('button', { name: 'Create Order', exact: true }).click()
      await page.waitForURL(/\/shipments\/[A-Za-z0-9_-]+$/)
    }
    const button = (name, tab = page) => tab.getByRole('button', { name, exact: true })
    // Drop a real committed response, reload, check and deliberately repeat.
    await reset()
    const copySource = db.doc('client_quotes/fictional-quote')
    const sourceUrl = origin + '/quotes/fictional-quote'
    await copySource.update({ item_count: 2, show_total: true, usd_to_hkd: 7.92 })
    const colours = copySource.collection('items')
    for (const [index, colour] of ['Navy','White'].entries()) {
      await colours.doc(index ? 'white' : 'item').set({
        product_id: 'pencil-case', product_name: 'Fictional pencil case', gift_variation: colour,
        item_remarks: colour + ' finish', product_unit: 'pcs', sort_order: index,
        createdAt: FieldValue.serverTimestamp(),
        tiers: [{ quantity: index ? 50 : 100, price: index ? 5 : 4, remarks: colour + ' tier' }],
      })
    }
    await page.goto(sourceUrl)
    await page.route('**/api/quote-duplicate', async route => {
      const saved = await route.fetch()
      assert.equal((await saved.json()).state, 'confirmed')
      await route.abort()
    }, { times: 1 })
    await button('Duplicate').click()
    await button('Check copy').waitFor()
    assert.ok(await button('Delete').isDisabled())
    await snap('copy-interrupted')
    const destinations = async () => (await db.collection('client_quotes').get()).docs.filter(d => d.id !== copySource.id)
    const [copiedHeader] = await destinations()
    await page.reload()
    await button('Check copy').click()
    await page.waitForURL(origin + '/quotes/' + copiedHeader.id)
    await page.getByText('USD 650.00', { exact: true }).waitFor()
    await button('Navy · Edit').waitFor()
    await button('White · Edit').waitFor()
    assert.equal((await destinations()).length, 1)
    await page.getByText(/No saved order yet/).waitFor()
    await snap('copy-confirmed')
    await page.goto(sourceUrl)
    await button('Duplicate').click()
    await page.waitForURL(u => u.pathname.startsWith('/quotes/') && u.href !== sourceUrl)
    assert.equal((await destinations()).length, 2)
    await page.goto(sourceUrl)
    await button('Duplicate').waitFor()
    await page.getByText(/No saved order yet/).waitFor()
    await colours.doc('white').update({ tiers: [{ quantity: 50, price: 8 }] })
    await button('Duplicate').click()
    await page.getByText(/Reload and review it/).waitFor()
    assert.equal((await destinations()).length, 2)
    assert.equal(await orderCount(), 0)
    reports.push({width, case:'Lost quotation copy, reload, confirmed colours, intentional repeat and stale price', pass:true})
    // Inspect the tier cells themselves. A scrollable wrapper can hide a
    // clipped subtotal even when the page has no horizontal overflow.
    await reset()
    const mixed = db.collection('client_quotes/fictional-quote/items')
    await mixed.parent.update({ show_total: true })
    await mixed.doc('item').update({
      product_name: 'Fictional pencil case — Navy', unit_cost_hkd: 15.56, sort_order: 0,
      tiers: [{ quantity: 100, price: 4 }, { quantity: 200, price: 3 }],
    })
    await mixed.doc('white').set({
      ...item, product_name: 'Fictional pencil case — White', sort_order: 1,
      tiers: [{ quantity: 50, price: 5 }], createdAt: FieldValue.serverTimestamp(),
    })
    await page.goto(origin + '/quotes/fictional-quote')
    await page.getByText('Tier 1 total · 150 pcs combined', { exact: true }).waitFor()
    await page.getByText('USD 650.00', { exact: true }).waitFor()
    await page.getByText('Tier 2 total · 200 pcs (1/2 items)', { exact: true }).waitFor()
    await snap('mixed-tiers')
    const pricing = page.locator('.quote-tiers')
    assert.equal(await pricing.count(), 2)
    assert.ok(await pricing.evaluateAll(tables => tables.every(table => {
      const bounds = table.getBoundingClientRect()
      return table.scrollWidth <= table.clientWidth + 1 &&
        [...table.querySelectorAll('td[data-label], input, select, button')].every(cell => {
          const box = cell.getBoundingClientRect()
          return box.width > 0 && box.left >= bounds.left - 1 && box.right <= bounds.right + 1
        })
    })), 'Each tier fits its product card')
    if (width < 640) {
      assert.ok(await pricing.locator('input, select').evaluateAll(fields =>
        fields.every(field => parseFloat(getComputedStyle(field).fontSize) >= 16)))
      assert.equal(await button('Remove tier 2').evaluate(b => getComputedStyle(b).opacity), '1')
    }
    await button('Remove tier 2').click()
    await page.getByText('Total · 150 pcs combined', { exact: true }).waitFor()
    await page.getByLabel('Quantity for tier 1').last().fill('100')
    await page.getByText('Total · 100 pcs each', { exact: true }).waitFor()
    await page.getByLabel('Product unit').last().selectOption('box')
    await page.getByText('Total · mixed units', { exact: true }).waitFor()
    await button('Save Changes').click()
    await page.getByText(/All changes saved/).waitFor()
    await page.reload()
    await page.getByText('Total · mixed units', { exact: true }).waitFor()
    await page.getByText('USD 900.00', { exact: true }).waitFor()
    await page.getByText(/No saved order yet/).waitFor()
    reports.push({ width, case: 'Mixed quantities, units, partial tiers, responsive cells and reload', pass: true })
    // Standalone gift uses volume costs. A cleared price may be saved and
    // reloaded as a draft, but the buyer export and conversion stay blocked.
    await reset()
    await copySource.update({quote_currency:'HKD',item_count:0})
    await colours.doc('item').delete()
    const folio = db.doc('products/folio')
    const fixed = {kind:'fixed-hkd-v1',product_id:folio.id,quantity:500,price_hkd:80,lead_time_days:null}
    await folio.set({name:'Fictional folio',active:true,prices_published_at:new Date(),
      prices_signature:JSON.stringify(fixed),pricing_summary:[{quantity:500,price_hkd:80}]})
    // The editable break no longer matches the publication.
    await folio.collection('pricing_tiers').doc('bulk').set({quantity:100})
    const part = folio.collection('components').doc('cover')
    await part.set({qty_per_product:1})
    await part.collection('supplier_quotes').doc('preferred').set({
      is_preferred:true,unit_cost:50,unit_cost_currency:'HKD',moq:300,volume_tiers:[{min_qty:500,unit_cost:40}],
    })
    await page.goto(sourceUrl)
    await button('+ Add Products').click()
    await page.getByRole('button',{name:/Fictional folio/}).click()
    await button('Add 1 Product').click()
    const folioPrice=page.getByLabel('Unit price (HKD) for tier 1',{exact:true})
    await folioPrice.waitFor()
    assert.equal(await folioPrice.inputValue(),'80')
    const folioQuantity = page.getByLabel('Quantity for tier 1',{exact:true})
    assert.equal(await folioQuantity.inputValue(),'500')
    await folioQuantity.fill('')
    await page.getByText(/Quantity required for Fictional folio/).waitFor()
    await folioQuantity.fill('500')
    assert.equal(await page.locator('td[data-label="Margin"]').innerText(),'50.0%')
    await folioPrice.fill('')
    await button('Save Changes').click()
    await button('Save Changes').waitFor({state:'hidden'})
    await page.reload()
    await page.getByText(/Price required for Fictional folio/).waitFor()
    assert.equal(await folioPrice.inputValue(),'')
    assert.equal(await button('Export').isDisabled(),true)
    assert.equal(await page.getByRole('link',{name:'Convert to PI',exact:true}).count(),0)
    await snap('incomplete-gift')
    await folioPrice.fill('87.25')
    await button('Save Changes').click()
    await button('Save Changes').waitFor({state:'hidden'})
    await page.getByRole('link',{name:'Convert to PI',exact:true}).waitFor()
    assert.equal(await button('Export').isEnabled(),true)
    assert.equal(await folioPrice.inputValue(),'87.25')
    reports.push({width,case:'Standalone margin and incomplete quote save, reload and correction',pass:true})
    // Two linked products, distinct BOMs, saved options and one PI line.
    await reset()
    await copySource.update({ quote_currency: 'HKD', item_count: 0, show_total: true })
    await colours.doc('item').delete()
    await db.doc('settings/exchange_rates').set({ RMB: 1.1 })
    const portal_group = { title:'Demo tracker', ids:['kit','solo'], labels:['With PU holder','Tracker only'] }
    for (const id of portal_group.ids) {
      const ref = db.doc('products/' + id)
      await ref.set({ name:'Fictional tracker ' + id, category:'Electronics', active:true, portal_group })
      const tiers = id === 'kit' ? [[300,58],[500,55],[1000,52]] : [[300,40]]
      for (const [quantity,price_hkd] of tiers)
        await ref.collection('pricing_tiers').doc(String(quantity)).set({quantity,price_hkd})
      const component = async (name, data) => {
        const part = ref.collection('components').doc(name)
        await part.set({qty_per_product:1})
        await part.collection('supplier_quotes').doc('preferred').set({
          unit_cost_currency:'RMB',is_preferred:true,...data,
        })
      }
      await component('tracker',{unit_cost:16.8,moq:300,volume_tiers:[{min_qty:500,unit_cost:16},{min_qty:1000,unit_cost:15.5}]})
      if(id === 'kit') await component('holder',{unit_cost:6.55,moq:500,tooling_sample_cost:340,
        tooling_sample_cost_currency:'RMB',volume_tiers:[{min_qty:1000,unit_cost:6.2}]})
    }
    await page.goto(sourceUrl)
    await button('+ Add Products').click()
    for (const id of ['solo','kit']) await page.getByRole('button',{name:new RegExp('Fictional tracker '+id)}).click()
    await button('Quote as alternatives').waitFor()
    await snap('tracker-picker')
    await button('Quote as alternatives').click()
    const choices = page.getByRole('radio',{name:/select.*PI/i})
    await choices.nth(1).waitFor()
    assert.deepEqual(await page.locator('td[data-label="All-in cost"]').allTextContents(),['≈ 26.93','25.55','24.24','18.48'])
    assert.deepEqual(await page.locator('td[data-label="Margin"]').allTextContents(),['≈ 53.6%','53.5%','53.4%','53.8%'])
    const index = width === 1280 ? 0 : 1
    await choices.nth(index).check()
    await button('Save Changes').click()
    await button('Save Changes').waitFor({state:'hidden'})
    await page.reload()
    await page.getByText('Selected for PI',{exact:true}).waitFor()
    assert.ok(await choices.nth(index).isChecked())
    await snap('tracker-quote')
    await page.getByRole('link',{name:'Convert to PI',exact:true}).click()
    await button('Create Order').waitFor()
    await page.getByPlaceholder('Description',{exact:true}).first().waitFor()
    assert.deepEqual(await page.getByPlaceholder('Description',{exact:true}).allTextContents(),
      ['Demo tracker — '+portal_group.labels[index]])
    await save()
    const order = (await db.collection('orders').get()).docs[0]
    const transferred = await order.ref.collection('lines').get()
    assert.equal(transferred.size,1)
    assert.equal(transferred.docs[0].data().matched_product_ref.id,portal_group.ids[index])
    assert.equal(transferred.docs[0].data().qty_ordered,300)
    assert.equal(transferred.docs[0].data().unit_price,index === 0 ? 58 : 40)
    reports.push({width, case:'Linked tracker BOM costs, selection, saved PI and reload',pass:true})
    // Quote nine independent comparisons together. Reverse all choices at
    // the second width, including pairs whose buyer labels are identical.
    await reset()
    await copySource.update({quote_currency:'HKD',item_count:0,show_total:true})
    await colours.doc('item').delete()
    const pairs = await seedGiftPairs(db)
    await page.goto(sourceUrl)
    const chosen = []
    for (const [i,{title,versions}] of pairs.entries()) {
      await button('+ Add Products').click()
      const search = page.getByPlaceholder('Search products…')
      await search.fill(i===0 ? 'A sample 0' : title)
      const group = page.getByRole('region',{name:title,exact:true})
      await group.waitFor()
      if (i===0) await snap('linked-gift-search')
      await group.getByRole('button',{name:'Quote as alternatives'}).click()
      await choices.nth(i*2+1).waitFor()
      const pick = (i+index)%2
      await choices.nth(i*2+pick).check()
      chosen.push(versions[pick])
    }
    const expectedTiers = pairs.flatMap(p=>p.versions.flatMap(v=>v.tiers))
    const checkMargins = async () => {
      assert.deepEqual(await page.locator('td[data-label="All-in cost"]').allTextContents(),
        expectedTiers.map(t=>t.cost.toFixed(2)))
      assert.deepEqual(await page.locator('td[data-label="Margin"]').allTextContents(),
        expectedTiers.map(t=>t.margin.toFixed(1)+'%'))
    }
    await checkMargins()
    await button('Save Changes').click()
    await page.getByText(/All changes saved/).waitFor()
    await page.reload()
    await choices.nth(17).waitFor()
    await checkMargins()
    assert.equal((await colours.get()).size,18)
    await page.getByRole('link',{name:'Convert to PI',exact:true}).click()
    await page.getByPlaceholder('Description',{exact:true}).nth(8).waitFor()
    await save()
    const orders = await db.collection('orders').get()
    assert.equal(orders.size,1)
    const pi = await orders.docs[0].ref.collection('lines').get()
    assert.equal(pi.size,9)
    for (const {id,description,unit,tiers} of chosen) {
      const line = pi.docs.find(d=>d.data().matched_product_ref.id===id)?.data()
      assert.ok(line,id)
      assert.deepEqual([line.description,line.unit,line.qty_ordered,line.unit_price],
        [description,unit,tiers[0].quantity,tiers[0].price])
      assert.doesNotMatch(JSON.stringify(line),/quote_cost_breaks|tooling_cost_hkd|preferredId|gift_pair/)
    }
    reports.push({width,case:'Nine linked pairs, 22 margins before and after reload, nine selected PI records',pass:true})
    // Same product, two prices. Close the losing tab and recover its own draft.
    await reset()
    const lines = db.collection('client_quotes/fictional-quote/items')
    await lines.doc('item').delete()
    const product = db.doc('products/fictional-pencil')
    await product.set({ name: 'Fictional pencil case', category: 'Stationery', status: 'active' })
    await product.collection('pricing_tiers').doc('base').set({quantity:100,sell_currency:'USD',sell_price:4})
    await page.goto(origin + '/quotes/fictional-quote')
    await button('+ Add Products').click()
    await page.getByRole('button', { name: /Fictional pencil case/ }).click()
    await button('Add 1 Product').click()
    await button('+ Add variation').click()
    await page.getByLabel('Current colour or variation').fill('Black')
    await page.getByLabel('New colour or variation').fill('Dark Blue')
    await button('Add line').click()
    const price = tab => tab.locator('input[step="0.01"]').last()
    await price(page).fill('5')
    await page.getByPlaceholder('Client name').fill('Fictional new header')
    assert.equal((await lines.get()).size, 0)
    assert.ok(await button('Export').isDisabled())
    assert.equal(await page.getByRole('link',{ name: 'Convert to PI' }).count(), 0)
    page.once('dialog', d => d.dismiss())
    await page.getByText('Fictional other page').click()
    assert.ok(page.url().includes('/quotes/'))
    page.once('dialog', d => d.accept())
    await page.reload()
    await button('Restore draft').click()
    assert.equal(await price(page).inputValue(), '5')
    await button('Save Changes').click()
    await page.getByText(/All changes saved/).waitFor()
    assert.equal((await lines.get()).size, 2)
    assert.equal((await lines.parent.get()).data().client_name, 'Fictional new header')
    const other = await context.newPage()
    await other.goto(page.url())
    await price(other).fill('91')
    await price(page).fill('6')
    await button('Save Changes').click()
    await page.getByText(/All changes saved/).waitFor()
    await button('Save Changes', other).click()
    await other.getByText(/saved quotation changed/).waitFor()
    await other.close()
    await page.reload()
    await button('Restore draft').click()
    await page.getByText(/saved quotation changed/).waitFor()
    assert.equal(await price(page).inputValue(), '91')
    assert.ok(await button('Save Changes').isDisabled())
    await snap('conflict')
    page.once('dialog', d => d.accept())
    await button('Discard changes').click()
    await button('Save Changes').waitFor({ state: 'hidden' })
    assert.equal(await price(page).inputValue(), '6')
    await page.getByRole('link', { name: 'Convert to PI', exact: true }).click()
    await page.getByRole('button', { name: 'Create Order', exact: true }).waitFor()
    assert.deepEqual(await page.getByPlaceholder('Description', { exact:true }).allTextContents(),
      ['Fictional pencil case — Black', 'Fictional pencil case — Dark Blue'])
    reports.push({ width, case: 'Local colour drafts, explicit save, close and restore, two-tab conflict, discard and PI', pass:true })
    await reset()
    await start()
    await snap('new')
    await save()
    assert.equal(await orderCount(), 1)
    const first = await db.collection('orders').get(),
      firstId = first.docs[0].id,
      original = first.docs[0].data()
    await page.goBack()
    await page.getByRole('link', { name: 'Open order', exact: true }).waitFor()
    assert.equal(
      await page.getByRole('button', { name: 'Create Order', exact: true }).count(),
      0
    )
    await snap('existing')
    await page
      .getByRole('button', { name: 'Create additional order', exact: true })
      .click()
    await page
      .getByLabel('Reason for an additional order')
      .fill('Reviewed second 500 pieces · 中文')
    await page
      .getByRole('button', { name: 'Review additional order', exact: true })
      .click()
    await page.getByPlaceholder('Qty', { exact: true }).fill('500')
    await page.getByPlaceholder('e.g. 56909', { exact: true }).fill('Fictional partial B')
    await snap('additional')
    await save()
    assert.equal(await orderCount(), 2)
    assert.deepEqual((await db.doc('orders/' + firstId).get()).data(), original)
    await page.goBack()
    await page.getByRole('link', { name: 'Open order', exact: true }).first().waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Open order', exact: true }).count(),
      2
    )
    reports.push({
      width,
      case: 'Back/default Open and explicit additional partial order',
      pass: true,
      orders: 2
    })
    await reset()
    await start()
    losePrepare = true
    await page.getByRole('button', { name: 'Create Order', exact: true }).click()
    await page
      .getByRole('button', { name: 'Resume saved conversion', exact: true })
      .waitFor()
    assert.equal(await orderCount(), 0)
    await snap('prepared')
    await page.reload()
    await page
      .getByRole('button', { name: 'Resume saved conversion', exact: true })
      .click()
    await page.waitForURL(/\/shipments\/[A-Za-z0-9_-]+$/)
    assert.equal(await orderCount(), 1)
    reports.push({
      width,
      case: 'Lost prepare response and reload/Resume',
      pass: true,
      orders: 1
    })
    await reset()
    await start()
    loseCommit = true
    await page.getByRole('button', { name: 'Create Order', exact: true }).click()
    await page.getByRole('link', { name: 'Open order', exact: true }).waitFor()
    assert.equal(await orderCount(), 1)
    assert.equal(
      await page.getByRole('button', { name: 'Create Order', exact: true }).count(),
      0
    )
    await snap('lost-commit')
    reports.push({
      width,
      case: 'Lost commit response opens existing result',
      pass: true,
      orders: 1
    })
    await reset()
    await start()
    failCommit = true
    await page.getByRole('button', { name: 'Create Order', exact: true }).click()
    await page
      .getByRole('button', { name: 'Resume saved conversion', exact: true })
      .waitFor()
    await db
      .doc('client_quotes/fictional-quote/items/item')
      .update({ product_name: 'Changed source' })
    failCommit = false
    await page
      .getByRole('button', { name: 'Resume saved conversion', exact: true })
      .click()
    await page
      .getByRole('alert')
      .filter({ hasText: 'quote or its items changed' })
      .waitFor()
    assert.equal(await orderCount(), 0)
    await page
      .getByRole('button', { name: 'Cancel uncommitted request', exact: true })
      .click()
    await page.getByLabel('Cancellation reason').fill('Review updated source')
    await page
      .getByRole('button', { name: 'Confirm request cancellation', exact: true })
      .click()
    await page.getByRole('button', { name: 'Create Order', exact: true }).waitFor()
    await save()
    assert.equal(await orderCount(), 1)
    reports.push({
      width,
      case: 'Source conflict, explicit cancellation and fresh review',
      pass: true,
      orders: 1
    })
    await reset()
    await start()
    failCommit = true
    await page.getByRole('button', { name: 'Create Order', exact: true }).click()
    await page
      .getByRole('button', { name: 'Resume saved conversion', exact: true })
      .waitFor()
    await db.doc('client_quotes/fictional-quote').update({ quote_type: 'uploaded' })
    await page.goto(origin + '/quotes/fictional-quote')
    await page.getByRole('link', { name: 'Resume saved conversion', exact: true }).click()
    await page
      .getByRole('button', { name: 'Resume saved conversion', exact: true })
      .waitFor()
    await page.getByRole('alert').filter({ hasText: 'uploaded document' }).waitFor()
    assert.equal(
      await page.getByRole('button', { name: 'Create Order', exact: true }).count(),
      0
    )
    await page
      .getByRole('button', { name: 'Cancel uncommitted request', exact: true })
      .click()
    await page.getByLabel('Cancellation reason').fill('Review changed document type')
    await page
      .getByRole('button', { name: 'Confirm request cancellation', exact: true })
      .click()
    await page.getByRole('button', { name: 'Retry', exact: true }).waitFor()
    await db.doc('client_quotes/fictional-quote').update({ quote_type: 'built' })
    failCommit = false
    await page.getByRole('button', { name: 'Retry', exact: true }).click()
    await page.getByRole('button', { name: 'Create Order', exact: true }).waitFor()
    await save()
    await db
      .doc('client_quotes/fictional-quote/items/item')
      .update({ product_name: 'Changed source' })
    reports.push({
      width,
      case: 'Uploaded-source recovery remains accessible; new Create stays blocked until source review',
      pass: true,
      orders: 1
    })
    await page.goto(origin + '/quotes/fictional-quote')
    await page.locator('input[value="Changed source"]').waitFor()
    await page.getByRole('button', { name: 'Duplicate', exact: true }).click()
    await page.waitForURL(
      (u) => u.pathname.startsWith('/quotes/') && u.pathname !== '/quotes/fictional-quote'
    )
    await page.getByRole('link', { name: 'Convert to PI', exact: true }).waitFor()
    const copiedId = new URL(page.url()).pathname.split('/').at(-1),
      copy = (await db.doc('client_quotes/' + copiedId).get()).data()
    assert.equal(copy.converted_order_id, undefined)
    assert.deepEqual(copy.attachments, quote.attachments)
    assert.equal(
      (await db.collection('client_quotes/' + copiedId + '/items').get()).size,
      1
    )
    reports.push({
      width,
      case: 'Actual quote Duplicate retains original files/items and no old conversion link',
      pass: true
    })
    assert.deepEqual(errors, [])
    await context.close()
  }
  // Independent browser tabs loaded before the first result share one intent.
  await reset()
  const context = await browser.newContext(),
    a = await context.newPage(),
    b = await context.newPage()
  for (const page of [a, b]) {
    page.setDefaultTimeout(20000)
    await page.goto(origin + '/shipments/new?from_quote=fictional-quote')
    await page.getByRole('button', { name: 'Create Order', exact: true }).waitFor()
  }
  await Promise.all([
    a.getByRole('button', { name: 'Create Order', exact: true }).click(),
    b.getByRole('button', { name: 'Create Order', exact: true }).click()
  ])
  for (const page of [a, b]) {
    await page.waitForFunction(
      () =>
        (location.pathname.startsWith('/shipments/') &&
          location.pathname !== '/shipments/new') ||
        [...document.querySelectorAll('a')].some((a) => a.textContent === 'Open order')
    )
    if (new URL(page.url()).pathname === '/shipments/new') {
      await page.getByRole('link', { name: 'Open order', exact: true }).click()
      await page.waitForURL(
        (u) => u.pathname.startsWith('/shipments/') && u.pathname !== '/shipments/new'
      )
    }
  }
  assert.equal(a.url(), b.url())
  assert.equal(await orderCount(), 1)
  await context.close()
  reports.push({
    case: 'Two actual Chrome tabs/same reviewed draft',
    pass: true,
    orders: 1
  })
  await writeFile(
    out + '/browser-evidence.json',
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        projectId,
        method:
          'Actual current pages, native Web SDK source hashes, real Node conversion handler/Admin transactions, unchanged test accounts and loopback emulator; actual dist CSS. Isolated headless Chrome.',
        cases: reports
      },
      null,
      2
    ) + '\n'
  )
  console.log(JSON.stringify({ passed: reports.length, out }))
} finally {
  await browser?.close()
  if (server) await new Promise((resolve) => server.close(resolve))
  await env.cleanup()
  await db.terminate()
  await deleteApp(app)
}
