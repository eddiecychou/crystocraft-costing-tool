// Local smoke test. Use firebase.login-qa.json with --project demo-range-mcp.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { chromium } from 'playwright-core'
import { localPortalEmulators, createPortalEmulatorServer } from './portal-browser-emulators.mjs'
import { rosePair, roseColours } from './range-upload-fixtures.mjs'
import { enumerateRangeSkus } from '../src/rangeSku.js'

const projectId = 'demo-range-mcp'
const emulators = localPortalEmulators(projectId)
const app = initializeApp({ projectId })
const db = getFirestore(app)
const server = await createPortalEmulatorServer(emulators)
let browser, page
try {
  const email = randomUUID() + '@example.test', password = randomUUID()
  const { uid } = await getAuth(app).createUser({ email, password })
  await db.doc('users/' + uid).set({ email, role: 'admin', status: 'approved' })
  const [rose, plaque] = rosePair()
  rose.data.variants[0].description = 'Bohemia, Chrome'
  for (const row of [rose, plaque]) await db.doc('range_products/' + row.id).set(row.data)
  await db.doc('settings/crystal_colors').set({ colors: roseColours.map(code => ({ code, name: code, hex: '#aaaacc' })) })
  await db.doc('range_family_claims/0605-001').set({ range_id: plaque.id })
  await server.listen()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  page = await browser.newPage({ viewport: { width: 1360, height: 1800 } })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === origin && url.pathname.startsWith('/api/')) return route.fulfill({ json: { products: [] } })
    if (url.origin === origin || [emulators.authHost, emulators.storeHost].includes(url.host)) return route.continue()
    return route.abort()
  })
  await page.goto(origin + '/login')
  await page.locator('input[type=email]').fill(email)
  await page.locator('input[type=password]').fill(password)
  await page.locator('form button[type=submit]').click()
  await page.waitForURL('**/dashboard')
  await page.goto(origin + '/range/standard')
  const add = page.getByRole('button', { name: '+ Add variation', exact: true })
  const save = page.getByRole('button', { name: 'Save changes', exact: true })
  const caption = page.getByPlaceholder(/^Caption/)
  await caption.fill('Rose in Chrome')
  await save.click()
  await page.waitForURL(origin + '/range')
  rose.data.gallery[0].caption = 'Rose in Chrome'
  const savedGallery = (await db.doc('range_products/standard').get()).data()
  const { updatedAt: galleryTime, ...afterGallery } = savedGallery
  assert.ok(galleryTime)
  assert.deepEqual(afterGallery, rose.data)
  await page.goto(origin + '/range/standard')
  assert.equal(await caption.inputValue(), 'Rose in Chrome')
  await add.click()
  const finishes = page.locator('input[list=platings]')
  const prices = page.locator('label:text-is("WS Price USD") + input')
  await finishes.nth(1).fill('G')
  await prices.nth(1).fill('5.70')
  await page.getByText('Copy to all variations', { exact: false }).first().click()
  await save.click()
  await page.waitForURL(origin + '/range')
  await page.goto(origin + '/range/standard')
  await finishes.nth(1).waitFor()
  assert.deepEqual(await finishes.evaluateAll(rows => rows.map(r => r.value)), ['C', 'G'])
  assert.deepEqual(await prices.evaluateAll(rows => rows.map(r => Number(r.value))), [5.30, 5.70])
  const saved = (await db.doc('range_products/standard').get()).data()
  const { updatedAt, variants, ...rest } = saved
  assert.ok(updatedAt)
  assert.deepEqual({ ...rest, variants: [variants[0]] }, rose.data)
  assert.deepEqual(variants.map(v => v.sku), ['D0605-001-C','D0605-001-G'])
  assert.deepEqual(enumerateRangeSkus(saved).map(v => [v.sku, v.price]),
    [['C',5.30],['G',5.70]].flatMap(([p,price]) => roseColours.map(c => ['D0605-001-' + p + c,price])))
  assert.deepEqual((await db.doc('range_products/plaque').get()).data(), plaque.data)
  assert.deepEqual(errors, [])
  if (process.env.RANGE_SCREENSHOT) {
    await add.evaluate(el => el.scrollIntoView({ block: 'start' }))
    await add.locator('../..').screenshot({ path: process.env.RANGE_SCREENSHOT })
  }
  console.log('PASS gallery, editor save and reload, both finishes, 12 priced colour SKUs, sibling unchanged')
} catch (error) {
  if (page) console.error(page.url(), (await page.locator('body').innerText()).slice(-600))
  throw error
} finally {
  await browser?.close()
  await server.close()
  await deleteApp(app)
}
