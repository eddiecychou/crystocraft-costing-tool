// Required GitHub browser regression. No live credentials, project or outbound calls.
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { createHash, randomUUID } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { chromium } from 'playwright-core'
import { createPortalEmulatorServer, localPortalEmulators } from './portal-browser-emulators.mjs'

const projectId = 'demo-oc-login-recovery'
const emulators = localPortalEmulators(projectId)
const app = initializeApp({ projectId })
const server = await createPortalEmulatorServer(emulators)
const cases = [
  { role: 'customer', width: 390, cold: true },
  { role: 'customer', width: 1280 },
  { role: 'staff', width: 820, modules: ['dashboard', 'products'] },
  { role: 'admin', width: 1280 },
]

async function verify(browser, origin, { role, width, modules = [], cold = false }) {
  const email = role + '-' + randomUUID() + '@example.test'
  const password = randomUUID()
  const { uid } = await getAuth(app).createUser({ email, password })
  const ref = getFirestore(app).doc('users/' + uid)
  const company = 'Fictional Gifts'
  // Cover both a linked buyer with brand-only content and an unlinked buyer.
  const linked = role === 'customer' && !cold
  if (linked) await getFirestore(app).doc('customers/' + uid).set({ company_name: company })
  await ref.set({ ...(linked && { customer_id: uid }), email, role, status: 'approved', modules, company_name: company, base_currency: 'EUR' })

  // Activity is intentionally asynchronous. Verify the server record before
  // navigating away and make sure the interrupted listener never stamps twice.
  let logins = 0
  async function checkActivity() {
    ++logins
    const deadline = Date.now() + 8000
    let record
    do {
      record = (await ref.get()).data()
      if (record.login_count >= logins) break
      await sleep(100)
    } while (Date.now() < deadline)
    assert.equal(record.login_count, logins)
    assert.ok(record.last_login_at.toMillis() > 0)
    assert.equal(record.role, role)
    assert.deepEqual(record.modules, modules)
  }

  const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' })
  let interrupted = false, dropped = 0, featuredAttempts = 0
  const errors = []
  const heroes = []
  const catalogue = []
  const preview = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
  const source = createHash('sha256').update(uid).digest('hex')
  const key = createHash('sha256').update(source + preview).digest('hex')
  let hits = 0, stampGate
  try {
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (stampGate && url.host === emulators.storeHost && url.pathname.endsWith(':commit')
          && route.request().method() === 'POST' && route.request().postData()?.includes('last_login_at')) {
        return stampGate.then(() => route.continue())
      }
      if (url.origin === origin && url.pathname.includes('/hero-corporate') && route.request().resourceType() === 'image') {
        heroes.push(url.pathname)
      }
      if (url.host === emulators.storeHost && interrupted && url.pathname.includes('/Listen/')) {
        dropped++
        return route.abort('internetdisconnected')
      }
      if (url.origin === origin && url.pathname === '/api/customer-catalogue') {
        const view = url.searchParams.get('view')
        catalogue.push(view)
        if (view === 'brand-summary') {
          if (interrupted || !linked) errors.push('Brand check without verified linked customer')
          return route.fulfill({ json: { hasBrandedImages: true } })
        }
      }
      if (url.origin === origin && url.pathname === '/api/customer-catalogue' && url.searchParams.get('view') === 'featured') {
        if (interrupted) errors.push('Requested protected cards before profile recovery')
        if (++featuredAttempts === 1) return route.fulfill({ status: 503, body: 'Temporarily unavailable' })
        const card = { id: 'pick', product_id: 'gift', product_type: 'corp_gift', name: 'Fictional Gift', image_url: '/gift.jpg' }
        card.resizable_image = true
        if (route.request().headers()['x-oc-preview-keys'] === 'v1,' + key) {
          hits++
          card.preview_key = key
        } else {
          card.preview_source = source
          card.card_preview = preview
        }
        return route.fulfill({ json: { featured: { items: [card] } } })
      }
      if (url.origin === origin && url.pathname.startsWith('/api/')) return route.fulfill({ json: { products: [] } })
      if (url.origin === origin || url.host === emulators.storeHost || url.host === emulators.authHost) return route.continue()
      return route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(45000)
    page.on('pageerror', error => errors.push(error.message))
    // Catch even a transient false approval screen, including during startup.
    await page.addInitScript(() => {
      window.sawPending = false
      new MutationObserver(() => {
        if (document.body?.textContent.includes('Awaiting approval')) window.sawPending = true
      }).observe(document, { subtree: true, childList: true, characterData: true })
    })
    const path = role === 'customer' ? '/shop' : '/dashboard'
    const home = role === 'customer'
      ? page.getByText('Welcome back, ' + company, { exact: true })
      : page.getByRole('heading', { name: 'Dashboard', exact: true }).first()
    const retry = page.getByText('Could not verify your access', { exact: true })
    const checkHome = async () => {
      await page.waitForURL(origin + path)
      await home.waitFor()
      if (role === 'customer') {
        await page.locator('.homepage-products a[href="/shop/corporate/gift"]').waitFor()
        assert.equal(await page.locator('.homepage-products a[href="/shop/corporate/gift"] img').getAttribute('src'), preview)
        assert.ok(featuredAttempts >= 2, 'Homepage did not retry the interrupted featured request')
      } else await page.getByText(email, { exact: true }).first().waitFor()
      assert.equal(await page.evaluate(() => window.sawPending), false, role + ' saw false pending')
      assert.equal(await retry.count(), 0)
      assert.equal(await page.locator('a[href="/inventory"]').count() > 0, role === 'admin')
    }

    await page.goto(origin + '/login')
    await page.locator('input[type=email]').fill(email)
    await page.locator('input[type=password]').fill(password)
    // Interrupt the first profile read on mobile and a warm-cache reload
    // elsewhere. Auth and the shell stay reachable in both cases.
    assert.equal(heroes.length, 0, 'Login must not preload the shop hero')
    interrupted = cold
    await page.locator('form button[type=submit]').click()
    if (!cold) {
      await checkHome()
      await checkActivity()
      heroes.length = 0
      interrupted = true
      await page.reload({ waitUntil: 'domcontentloaded' })
    }
    if (role === 'customer' && !cold) {
      await page.locator('.buyer-checking').waitFor()
      assert.equal(await page.locator('a, button, .buyer-home, .buyer-shop, .homepage-products').count(), 0)
      assert.ok(await page.locator('.buyer-hero').evaluate(el => !!window.getComputedStyle(el).getPropertyValue('--oc-deep')))
      assert.ok(!await page.getByText(company, { exact: false }).count())
      assert.ok(!await page.getByText(email, { exact: false }).count())
    }
    await retry.or(home).or(page.getByText('Awaiting approval', { exact: true })).first().waitFor()
    assert.ok(await retry.isVisible(), role + ' must show the recoverable connection state')
    assert.equal(await page.locator('.buyer-checking').count(), 0, 'Recovery must replace the public shell')
    assert.ok(dropped > 0, role + ' never lost the Firestore connection')
    assert.equal(await home.count(), 0, role + ' admitted on cache alone')
    assert.equal(await page.locator('.homepage-products a').count(), 0, 'Cached previews must wait for live approval')
    assert.equal(await page.evaluate(() => window.sawPending), false)
    // Only the public hero can start during a direct shop reload. A cold
    // sign-in is still on the login path until the profile is confirmed.
    assert.equal(heroes.length, role === 'customer' && !cold ? 1 : 0)
    const documentStart = await page.evaluate(() => performance.timeOrigin)
    assert.equal((await ref.get()).data().login_count ?? 0, logins, 'No stamp before verification')
    interrupted = false
    await checkHome()
    await checkActivity()
    if (role === 'customer') {
      assert.equal(heroes.length, 1, 'Preload and picture must share a single request')
      assert.equal(heroes[0].includes('-mobile'), width < 640)
    } else assert.equal(heroes.length, 0)
    assert.equal(await page.evaluate(() => performance.timeOrigin), documentStart, 'Recovery required a reload')
    const previousHits = hits
    // A delayed activity write must not block the next verified homepage.
    let releaseStamp
    stampGate = new Promise(resolve => { releaseStamp = resolve })
    try {
      await page.reload({ waitUntil: 'domcontentloaded' })
      await checkHome()
      assert.equal((await ref.get()).data().login_count, logins, 'Home should open before activity commits')
    } finally {
      stampGate = undefined
      releaseStamp()
    }
    await checkActivity()
    assert.equal(hits - previousHits, role === 'customer' ? 1 : 0, 'Only an approved repeat visit can reuse a preview')
    const saved = (await ref.get()).data()
    assert.equal(saved.status, 'approved')
    assert.equal(saved.role, role)
    if (role === 'customer') {
      if (linked) {
        await page.getByText('Explore your curated brand collection', { exact: true }).waitFor()
        await page.getByRole('link', { name: 'Brand Portal', exact: true }).first().waitFor()
        assert.deepEqual(catalogue, [
          'featured', 'brand-summary', 'featured', // first request 503, then recovery
          'featured', 'brand-summary', // profile recovery
          'featured', 'brand-summary', // repeat
        ])
      } else assert.ok(!catalogue.includes('brand-summary'))
      const hasPreviews = () => Object.keys(sessionStorage).some(key => key.startsWith('oc:homepage-previews:'))
      assert.equal(await page.evaluate(hasPreviews), true)
      await page.getByRole('button', { name: 'Sign out', exact: true }).click()
      await page.waitForURL(origin + '/login')
      await page.locator('input[type=email]').waitFor()
      assert.equal(await page.evaluate(hasPreviews), false, 'Signing out must discard cached thumbnails')

      // A previously approved session must not make the public shell a way
      // back into the catalogue if access changes before the next sign-in.
      const requests = catalogue.length
      const status = cold ? 'pending' : 'suspended'
      const blocked = page.getByText(cold ? 'Awaiting approval' : 'Account suspended', { exact: true })
      await ref.update({ status })
      await page.locator('input[type=email]').fill(email)
      await page.locator('input[type=password]').fill(password)
      await page.locator('form button[type=submit]').click()
      await blocked.waitFor()
      await checkActivity()
      await page.goto(origin + '/shop')
      await blocked.waitFor()
      await checkActivity()
      assert.equal(await page.locator('.buyer-checking, .buyer-shop, .buyer-home').count(), 0)
      assert.equal(catalogue.length, requests, status + ' buyer requested catalogue data')
    }
    assert.deepEqual(errors, [])
    console.log('PASS', role, width, 'fresh login, interruption, automatic recovery and refresh')
  } finally {
    await context.close()
  }
}

let browser
try {
  await server.listen()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = await Promise.allSettled(cases.map(item => verify(browser, origin, item)))
  const failures = results.flatMap((result, i) => result.status === 'rejected'
    ? [new Error(cases[i].role + ' at ' + cases[i].width + 'px login recovery failed', { cause: result.reason })] : [])
  if (failures.length) throw new AggregateError(failures, 'Login recovery failed')
} finally {
  await browser?.close()
  await server.close()
  await deleteApp(app)
}
