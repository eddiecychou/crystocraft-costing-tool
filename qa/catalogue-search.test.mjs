import { test, before, after, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import * as fixtures from './fixtures/catalogue-search.mjs'

// Render the real four page components. Only network-backed dependencies and
// unrelated image/export widgets are replaced; matching, keys, filters,
// visibility, URL constraints, storage and pagination run production code.
const rootDir = fileURLToPath(new URL('../', import.meta.url))
const require = createRequire(import.meta.url)
const fixturePath = fileURLToPath(new URL('./fixtures/catalogue-search.mjs', import.meta.url))
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://catalogue.test' })
for (const key of ['window', 'document', 'sessionStorage', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent']) globalThis[key] = dom.window[key]
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
globalThis.IS_REACT_ACT_ENVIRONMENT = true
dom.window.HTMLElement.prototype.scrollIntoView = () => {}
dom.window.scrollTo = () => {}
const originalFetch = globalThis.fetch
globalThis.fetch = () => { throw Error('Network is forbidden in catalogue search tests') }
const { createRoot } = await import('react-dom/client')
let scratch, pages, Router, root, host, errors, originalError
const empty = 'export default function Empty(){return null}'
const stubs = {
  configuredExchangeRates: 'export const HKD_ONLY={HKD:1};export const loadConfiguredExchangeRates=async()=>({rates:{USD:7.8,HKD:1}})',
  firebase: 'export const db={}; export const auth={currentUser:null}',
  useCustomerCatalogue: `import {useState,useEffect} from 'react';
    import {onSnapshot,getDocs} from '${fixturePath}';
    import {projectCorporateProduct} from '${rootDir}netlify/functions/lib/customerCatalogue.js';
    import {projectRangeProduct} from '${rootDir}netlify/functions/lib/customerRange.js';
    export function useCustomerCatalogue(profile,id,range){
      const [state,setState]=useState({data:null,loading:true,error:''});
      useEffect(()=>{let alive=true;const unsub=onSnapshot(range?'range_products':'products',async snap=>{
        const products=range?snap.docs.map(d=>projectRangeProduct(d.id,d.data(),profile)):await Promise.all(snap.docs.map(async d=>projectCorporateProduct({id:d.id,...d.data()},(await getDocs('products/'+d.id+'/images')).docs.map(i=>({id:i.id,...i.data()})),null,{customerId:profile.customer_id,sensitive:profile.sensitive})));
        if(alive)setState({data:{products:products.filter(Boolean)},loading:false,error:''});
      });return()=>{alive=false;unsub()};},[profile.customer_id,profile.sensitive,range]);return {...state,retry:()=>{}};
    }`,
  criticalComponents: 'const components=[]; export const useComponents=()=>({components}); export const buildableFromComponents=()=>({qty:0,byPlating:{}})',
  crystalColors: `const colors=[
    {code:'M1',name:'Mix Config M1'}, {code:'M2',name:'Mix Config M2'},
    {code:'C1',name:'Clear',swatch:'#eeeeee'}, {code:'RE',name:'Ruby',swatch:'#d8400e'},
    {code:'PI',name:'Rosaline',swatch:'#f3e5ea'},
  ];export const useCrystalColors=()=>({colors});export const colorMap=entries=>Object.fromEntries(entries.map(c=>[c.code,c]))`,
  currency: 'const rates={USD:7.8,HKD:1};export const useRates=()=>rates;export const wsPriceFactor=()=>1;export const convertFromUSD=x=>x;export const convertFromHKD=x=>x;export const fmtMoney=x=>String(x??"—")',
  formatMoq: 'export const useFormatMoq=()=>({labels:{},moq:{}})',
  useInViewOnce: 'export default ()=>[null,false]',
  CardImageCarousel: empty, ErpProductImport: empty, RangeCatalogueExport: empty,
  LoadingBar: empty, CollectionBand: empty, FavHeart: empty,
}
before(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'oc-catalogue-search-'))
  await build({
    stdin: { contents: `export {default as adminRange} from './src/pages/Range.jsx';export {default as adminCorp} from './src/pages/Products.jsx';export {default as customerRange} from './src/customer/FigurineShop.jsx';export {default as customerCorp} from './src/customer/CorporateShop.jsx';export {AccessContext} from './src/access.js';export {MemoryRouter} from 'react-router-dom'`, resolveDir: rootDir },
    loader: { '.png': 'dataurl', '.ttf': 'dataurl' },
    bundle: true, platform: 'node', mainFields: ['module', 'main'], format: 'esm', jsx: 'automatic', outfile: join(scratch, 'pages.mjs'),
    plugins: [{ name: 'offline-catalogue-boundaries', setup(b) {
      b.onResolve({ filter: /^\//, namespace: 'catalogue-mock' }, args => ({ path: args.path, external: true }))
      b.onResolve({ filter: /^react(?:-dom)?(?:\/.*)?$/ }, args => ({ path: require.resolve(args.path), external: true }))
      b.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: fixturePath, external: true }))
      b.onResolve({ filter: /^\.\.?\// }, args => {
        const name = basename(args.path).replace(/\.(jsx?|tsx?)$/, '')
        if (Object.hasOwn(stubs, name)) return { path: name, namespace: 'catalogue-mock' }
      })
      b.onLoad({ filter: /.*/, namespace: 'catalogue-mock' }, args => ({ contents: stubs[args.path], loader: 'js' }))
    } }],
  })
  pages = await import(pathToFileURL(join(scratch, 'pages.mjs')))
  Router = pages.MemoryRouter
})
after(async () => { globalThis.fetch = originalFetch; dom.window.close(); await rm(scratch, { recursive: true, force: true }) })
beforeEach(() => {
  sessionStorage.clear(); fixtures.reset(fixtures.catalogueData())
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
  errors = []; originalError = console.error; console.error = (...args) => errors.push(args.join(' '))
})
afterEach(async () => {
  try { await act(async () => root.unmount()) }
  finally { host.remove(); console.error = originalError }
  assert.deepEqual(errors, [], 'React errors/duplicate row keys must fail the test')
})
const surfaces = [
  { name: 'admin figurine', page: 'adminRange', prefix: 'rf', card: 'range-card-', term: 'ball', match: ['ball-1','ball-2','ball-late','hidden','retired'], category: 'Musical', categoryMatch: ['ball-1','ball-late','hidden','retired'] },
  { name: 'admin corporate', page: 'adminCorp', prefix: 'pf', card: 'product-card-', term: 'bottle', match: ['bottle-1','bottle-2','bottle-late','hidden','retired'], category: 'Card Holders & Pins', categoryMatch: ['bottle-1','bottle-late','hidden','retired'] },
  { name: 'customer figurine', page: 'customerRange', prefix: 'fs', card: 'fig-card-', term: 'ball', match: ['ball-1','ball-2','ball-late'], category: 'Musical', categoryMatch: ['ball-1','ball-late'] },
  { name: 'customer corporate', page: 'customerCorp', prefix: 'cs', card: 'corp-card-', term: 'bottle', match: ['bottle-1','bottle-2','bottle-late'], category: 'Card Holders & Pins', categoryMatch: ['bottle-1','bottle-late'] },
]
async function mount(s, route = '/', profile = {}, access = {role:'admin', modules:[]}) {
  await act(async () => root.render(React.createElement(Router, { initialEntries: [route], future: { v7_startTransition: true, v7_relativeSplatPath: true } },
    React.createElement(pages.AccessContext.Provider, {value:access}, React.createElement(pages[s.page], { profile: { base_currency:'USD', ...profile } })))))
}
const cards = s => [...host.querySelectorAll(`a[id^="${s.card}"]`)]
const ids = s => cards(s).map(el => el.id.slice(s.card.length)).sort()
async function search(value) {
  const input = [...host.querySelectorAll('input')].find(el => el.placeholder.startsWith('Search'))
  assert.ok(input, 'real catalogue search field must be present')
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value)
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
  })
}
async function click(label) {
  const button = [...host.querySelectorAll('button')].find(el => el.textContent.trim().startsWith(label))
  assert.ok(button, `missing button ${label}`)
  await act(async () => button.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })))
}
for (const s of surfaces) {
  test(`${s.name}: repeated search, case, no match and clear reconcile exact rows`, async () => {
    await mount(s)
    if (s.page==='customerCorp') await click('View all')
    const initial = ids(s); assert.equal(initial.length, 24)
    for (const query of [s.term, s.term.toUpperCase(), 'no-such-product-xyz', s.term, '']) {
      await search(query)
      assert.deepEqual(ids(s), query === '' ? initial : query === 'no-such-product-xyz' ? [] : [...s.match].sort())
      assert.equal(new Set(cards(s).map(el => el.id)).size, cards(s).length)
    }
  })
  test(`${s.name}: searches beyond first page and resets expanded pagination`, async () => {
    await mount(s)
    if (s.page==='customerCorp') await click('View all')
    await click('Load more'); assert.ok(ids(s).length > 24)
    await search(s.term); assert.ok(ids(s).includes(s.match.find(id => id.endsWith('late'))))
    await search(''); assert.equal(ids(s).length, 24)
  })
  test(`${s.name}: valid saved category/search survive loading and remount`, async () => {
    sessionStorage.setItem(`${s.prefix}-cat`, s.category); sessionStorage.setItem(`${s.prefix}-search`, s.term)
    fixtures.reset(fixtures.catalogueData(), { ready: false }); await mount(s)
    assert.equal(sessionStorage.getItem(`${s.prefix}-cat`), s.category)
    await act(async () => fixtures.publish())
    assert.deepEqual(ids(s), [...s.categoryMatch].sort())
    await act(async () => root.unmount()); root = createRoot(host); await mount(s)
    assert.deepEqual(ids(s), [...s.categoryMatch].sort())
  })
  test(`${s.name}: obsolete saved category cannot silently empty search results`, async () => {
    sessionStorage.setItem(`${s.prefix}-cat`, 'Deleted category'); await mount(s); await search(s.term)
    assert.equal(sessionStorage.getItem(`${s.prefix}-cat`), '')
    assert.deepEqual(ids(s), [...s.match].sort())
  })
  test(`${s.name}: new snapshot products join the current search without reload`, async () => {
    await mount(s); await search(s.term)
    const next = fixtures.catalogueData(), collection = s.page.endsWith('Range') ? 'range_products' : 'products'
    next[collection].push({ ...next[collection].find(p => p.id === s.match[0]), id: 'new-match' })
    await act(async () => fixtures.publish(next))
    assert.deepEqual(ids(s), [...s.match, 'new-match'].sort())
  })
}
for (const s of surfaces.filter(s => s.page !== 'customerCorp')) {
  test(`${s.name}: saved availability status still intersects with text search`, async () => {
    sessionStorage.setItem(`${s.prefix}-status`, 'concept')
    await mount(s); await search(s.term)
    assert.deepEqual(ids(s), [s.page === 'adminCorp' ? 'bottle-2' : 'ball-2'])
    await search('no-such-product-xyz'); assert.deepEqual(ids(s), [])
    await search(s.term.toUpperCase()); assert.deepEqual(ids(s), [s.page === 'adminCorp' ? 'bottle-2' : 'ball-2'])
  })
}
for (const s of surfaces.filter(s => s.page.endsWith('Range'))) {
  test(`${s.name}: design-code search works with repeated variant SKUs`, async () => {
    await mount(s); await search('D0327-001'); assert.deepEqual(ids(s), ['ball-1','ball-2'])
    if (s.page === 'adminRange') { await search('d0327-001-c'); assert.deepEqual(ids(s), ['ball-1','ball-2']) }
  })
}
test('customer figurine: URL design/format constraints still narrow text search', async () => {
  const s = surfaces[2]; await mount(s, '/?design=0327&format=001'); await search('ball')
  assert.deepEqual(ids(s), ['ball-1','ball-2']); await search('Zebra'); assert.deepEqual(ids(s), [])
})

function mixCardFixture() {
  const data = fixtures.catalogueData()
  const product = data.range_products.find(p => p.id === 'ball-1')
  product.variants[0].crystal_colors = ['M1', 'M2', 'M3', 'M4', 'AX', 'C1']
  product.crystal_components = { mixes: {
    M1: [{ code:'QA-RUBY', qty:1 }, { code:'QA-PINK', qty:1 }],
    M2: [{ code:'QA-NOT-FOUND', qty:1 }],
    M3: [{ code:'QA-RUBY', qty:1 }, { code:'QA-NOT-FOUND', qty:1 }],
    GX: [{ code:'QA-RUBY', qty:1 }],
  } }
  product.crystal_mixes = { M1:['C1'], M2:['RE'], AX:['C1','PI'] }
  data.crystals = [
    {id:'qa-ruby', code:'QA-RUBY', colour:'RE'},
    {id:'qa-pink', code:'QA-PINK', colour:'PI'},
  ]
  fixtures.reset(data)
}

test('admin Range card shows complete and partial recipes, legacy mixes and missing recipe status', async () => {
  mixCardFixture()
  await mount(surfaces[0])
  await search('D0327-001')
  const card = host.querySelector('#range-card-ball-1')
  const swatches = card.querySelectorAll('[title="Crystal colours"] [role="img"]')
  assert.equal(swatches.length,6, 'An unselected recipe must not add a swatch')
  const [m1,m2,m3,m4,ax,clear] = swatches
  assert.equal(m1.title, 'M1 (mix) · Ruby, Rosaline')
  assert.equal(m1.style.background, 'conic-gradient(#d8400e 0% 50%, #f3e5ea 50% 100%)')
  assert.match(m2.style.background, /^repeating-conic-gradient/, 'Unknown stock keeps the assorted swatch')
  assert.equal(m2.title, 'M2 (mix) · Recipe colours unavailable')
  assert.equal(m3.style.background, 'conic-gradient(#d8400e 0% 50%, #bbb 50% 100%)')
  assert.equal(m3.title, 'M3 (mix) · Ruby · Some colours unavailable')
  assert.match(m4.style.background, /^repeating-conic-gradient/)
  assert.equal(m4.title, 'M4 (mix) · No recipe saved')
  assert.equal(ax.style.background, 'conic-gradient(#eeeeee 0% 50%, #f3e5ea 50% 100%)')
  assert.equal(clear.style.background, 'rgb(238, 238, 238)')
  // One targeted lookup, then one compatibility read for the missing code.
  assert.deepEqual(fixtures.crystalQueries, [['QA-NOT-FOUND','QA-PINK','QA-RUBY'], 'full'])
  await search('')
  await search('D0327-001')
  assert.equal(fixtures.crystalQueries.length, 2)
})

test('Range-only staff retain the selected mix swatch without reading Crystal Stock', async () => {
  mixCardFixture()
  await mount(surfaces[0], '/', {}, { role:'staff', modules:['figurine'] })
  await search('D0327-001')
  const m1 = host.querySelector('#range-card-ball-1 [title="M1 — Mix Config M1"]')
  assert.ok(m1)
  assert.match(m1.style.background, /^repeating-conic-gradient/)
  assert.ok(!fixtures.reads.includes('crystals'))
})

test('customer corporate: search cannot restore a photo blocked for a sensitive customer', async () => {
  const data = fixtures.catalogueData()
  data['products/bottle-1/images'] = [{ id:'private', file_url:'https://example.test/private.jpg', visibility:'public', branded_for_customer_id:'other-client' }]
  data['products/bottle-2/images'] = [{ id:'safe', file_url:'https://example.test/safe.jpg', visibility:'public', branded_for_customer_id:'our-client' }]
  fixtures.reset(data); const s = surfaces[3]; await mount(s, '/', { sensitive:true, customer_id:'our-client' }); await search('bottle')
  assert.deepEqual(ids(s), ['bottle-2'])
  assert.ok(!host.innerHTML.includes('private.jpg'))
})

test('Range swatches only read shown recipes, reuse colours and refresh new codes', async () => {
  const data = fixtures.catalogueData()
  const line = (code, qty = 1) => ({ code, qty })
  const setRecipe = (index, lines) => {
    const product = data.range_products[index]
    product.variants[0].crystal_colors = ['MX']
    product.crystal_components = { mixes: { MX: lines } }
  }
  setRecipe(0, [line(' qa-red '), line('QA-RED'), line('IGNORED', 0)])
  setRecipe(1, [line('QA-RED')])
  setRecipe(2, [line('HIDDEN')])
  data.range_products[2].variants[0].crystal_colors.unshift(...Array.from({length:12}, (_, i) => 'C' + i))
  setRecipe(24, [line('QA-RED'), line('QA-PINK')])
  data.crystals = [
    {id:'a', code:'QA-RED', colour:'re'}, {id:'b', code:'QA-PINK', colour:'PI'},
    {id:'c', code:'QA-CLEAR', colour:'C1'},
  ]
  fixtures.reset(data)
  await mount(surfaces[0])
  assert.deepEqual(fixtures.crystalQueries, [['QA-RED']])
  await click('Load more')
  assert.ok(host.querySelector('#range-card-r-24 [title="MX (mix) · Ruby, Rosaline"]'))
  await search('Desk figurine 24')
  await search('')
  assert.deepEqual(fixtures.crystalQueries, [['QA-RED'], ['QA-PINK']])
  setRecipe(0, [line('QA-CLEAR')])
  await act(async () => fixtures.publish(data))
  assert.ok(host.querySelector('#range-card-r-0 [title="MX (mix) · Clear"]'))
  assert.deepEqual(fixtures.crystalQueries.at(-1), ['QA-CLEAR'])
  await mount(surfaces[0], '/', {}, { role:'staff', modules:['figurine'] })
  assert.equal(host.querySelectorAll('[title*="(mix) · Clear"]').length,0)
  assert.equal(fixtures.crystalQueries.length,3)
})

test('OC collapses only complete groups and keeps exact version links, filters and terms', async () => {
  const s = surfaces.find(s => s.page === 'adminCorp')
  const group = { title:'City finder', ids:['kit','solo','case'], labels:['With holder','Tracker only','With case'] }
  const products = group.ids.map((id,i) => ({
    id, name:'Fictional '+id, category:'Accessories', portal_group:group, status:i ? 'concept' : 'sampled',
    pricing_summary:[{quantity:100+i,price_hkd:4+i}],
  }))
  Object.assign(products[0], {
    prices_published_at: 1,
    prices_signature: JSON.stringify({ tiers:[[100,7]], cost:[[1,2,'HKD',[],0,'']], rates:{HKD:1} }),
  })
  products[1].pricing_summary.unshift({quantity:300,price_hkd:3.5})
  const data = { products: [products[1],products[0],products[2]] }
  fixtures.reset(data)
  await mount(s)
  assert.deepEqual(ids(s), ['kit'])
  assert.match(host.textContent, /City finder/)
  const links = () => [...host.querySelectorAll('article a')]
  assert.deepEqual(links().map(a => a.getAttribute('href')), group.ids.map(id => '/products/'+id))
  assert.match(links()[1].textContent, /Tracker only.*HKD 5 at 101 pcs.*HKD 3.5 at 300 pcs/)
  await search('CITY FINDER')
  assert.equal(links().length,3)
  for (const query of ['tracker only','fictional solo']) {
    await search(query)
    assert.deepEqual(ids(s),['solo'])
    assert.equal(links().length,1)
    assert.equal(links()[0].getAttribute('href'),'/products/solo')
  }
  await search('')
  await click('Needs pricing review')
  assert.deepEqual(links().map(a => a.getAttribute('href')), ['/products/solo','/products/case'])
  await click('Needs pricing review')
  for (const change of [{active:false},{status:'retired'}]) {
    await act(async()=>fixtures.publish({products:[{...products[0],...change},products[1],products[2]]}))
    assert.deepEqual(ids(s),['solo'])
    assert.equal(links().length,3)
    assert.match(host.textContent,/Hidden from portal/)
  }
  for (const change of [{category:'Other'},
    {portal_group:{...group,title:'Another'}},{portal_group:null}]) {
    await act(async()=>fixtures.publish({products:[products[0],products[1],{...products[2],...change}]}))
    assert.deepEqual(ids(s),['case','kit','solo'])
  }
  await act(async()=>fixtures.publish({products:products.slice(0,2)}))
  assert.deepEqual(ids(s),['kit','solo'])
  await act(async()=>fixtures.publish(data))
  assert.deepEqual(ids(s),['kit'])
  assert.deepEqual(fixtures.reads,['products','catalogue_display/corporate'])
})

test('Corporate pricing review intersects search, excludes hidden items and reads no private roster', async () => {
  const s = surfaces.find(s => s.page === 'adminCorp')
  await mount(s)
  const data = fixtures.catalogueData()
  Object.assign(data.products.find(p => p.id === 'bottle-1'), {
    prices_published_at: 1, pricing_summary: [{quantity:100,price_hkd:4}],
    prices_signature: JSON.stringify({ tiers: [[100, 7]], cost: [[1, 2, 'HKD', [], 0, '']], rates: { HKD: 1 } }),
  })
  await act(async () => fixtures.publish(data))
  await search('bottle')
  await click('Needs pricing review')
  assert.deepEqual(ids(s), ['bottle-2', 'bottle-late'])
  await click('Needs pricing review')
  assert.deepEqual(ids(s), [...s.match].sort())
  assert.equal(fixtures.reads.some(path => /users|customer_prices|account_pricing/.test(path)), false)
})
test('product editors without pricing rights do not see the coverage filter', async () => {
  const s = surfaces.find(s => s.page === 'adminCorp')
  await mount(s, '/', {}, { role: 'staff', modules: ['products'] })
  assert.doesNotMatch(host.textContent, /Needs pricing review|Portal pricing/)
})

for (const s of surfaces.filter(s => s.page.startsWith('customer'))) {
  test(`${s.name}: pending catalogue never reports an empty result`, async () => {
    fixtures.reset(fixtures.catalogueData(), { ready: false })
    await mount(s)
    assert.match(host.textContent, /Loading catalogue/)
    assert.doesNotMatch(host.textContent, /No matches|0 products|0 designs|No items/)
    await act(async () => fixtures.publish())
    if (s.page==='customerCorp') await click('View all')
    assert.equal(ids(s).length, 24)
  })

  test(`${s.name}: mobile category and trimmed search persist until reset`, async () => {
    await mount(s)
    if (s.page==='customerCorp') await click('View all')
    const picker = host.querySelector('label select')
    await act(async () => {
      picker.value = [...picker.options].find(option => option.textContent === s.category).value
      picker.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    })
    await search('  ' + s.term.toUpperCase() + '  ')
    assert.deepEqual(ids(s), [...s.categoryMatch].sort())
    assert.equal(sessionStorage.getItem(s.prefix + '-cat'), s.category)
    await search('no-such-product-xyz')
    await click('Clear search and filters')
    assert.equal(ids(s).length, 24)
    assert.equal(sessionStorage.getItem(s.prefix + '-cat'), '')
    assert.equal(sessionStorage.getItem(s.prefix + '-search'), null)
  })
}

test('Display order previews pins, version visibility and covers, cancels without writing and rejects a stale tab',async()=>{
  const s=surfaces.find(s=>s.page==='adminCorp')
  const group={title:'Wallet',ids:['fabric','rock'],labels:['Fabric','Rock']}
  const products=[{id:'other',name:'Other'},...group.ids.map(id=>({id,name:id,category:'Tech',portal_group:group,heroImage:id+'.jpg'}))]
  fixtures.reset({products})
  await mount(s)
  await click('Display order')
  await act(async()=>{
    const scope=host.querySelector('[aria-label="Display category"]')
    scope.value=''
    scope.dispatchEvent(new Event('change',{bubbles:true}))
  })
  const press=async label=>act(async()=>host.querySelector('button[aria-label="'+label+'"]').click())
  const first=()=>host.querySelector('li').textContent
  assert.match(first(),/Other/)
  await press('Move Wallet up')
  assert.match(first(),/Wallet/)
  await press('Move Wallet down')
  await press('Pin Wallet')
  assert.match(first(),/Wallet/)
  await act(async()=>{
    const cover=host.querySelector('li select')
    cover.value='rock'
    cover.dispatchEvent(new Event('change',{bubbles:true}))
  })
  assert.equal(host.querySelector('li img').getAttribute('src'),'rock.jpg')
  await act(async()=>host.querySelectorAll('li input')[1].click())
  assert.equal(host.querySelector('li img').getAttribute('src'),'fabric.jpg')
  await act(async()=>fixtures.publish({products,display:{revision:2,order:['other','fabric','rock'],covers:['rock']}}))
  assert.match(host.querySelector('[role="alert"]').textContent,/Catalogue changed/)
  assert.ok([...host.querySelectorAll('button')].find(el=>el.textContent==='Save changes').disabled)
  await click('Cancel')
  assert.deepEqual(cards(s).map(el=>el.id),['product-card-other','product-card-rock'])
  await mount(s,'/',{},{role:'staff',modules:['products']})
  assert.doesNotMatch(host.textContent,/Display order/)
})

const buyerGifts = surfaces.find(s=>s.page==='customerCorp')

test('gift directory counts projected cards once and supports category, section, topic and global search', async()=>{
  const products = [
    ['wine','Wine Decanter'], ['glass','Spinning Whiskey Tumbler Sets'],
    ['wallet','MagSafe Card Holder'], ['tote','ESG Tote Bag'], ['new','Unclassified Sample'],
  ].map(([id,name])=>({id,name,status:'active'}))
  fixtures.reset({products:[...products, {id:'off',name:'Trophy',active:false}]})
  await mount(buyerGifts,'/shop/corporate',{role:'customer',status:'approved'})
  assert.deepEqual(ids(buyerGifts),[])
  assert.deepEqual([...host.querySelectorAll('.gift-copy .gift-count')].map(el=>el.textContent),
    ['2 products','1 product','1 product','1 product'])
  assert.doesNotMatch(host.textContent,/Awards & Recognition/)
  assert.match(host.querySelector('details').textContent,/Download PDF/)
  const reads = fixtures.reads.length
  await click('Glassware & Barware')
  assert.deepEqual(ids(buyerGifts),['glass','wine'])
  await click('Whisky & Tumblers')
  assert.deepEqual(ids(buyerGifts),['glass'])
  await search('wine')
  assert.deepEqual(ids(buyerGifts),[])
  await click('All categories')
  await click('ESG')
  assert.deepEqual(ids(buyerGifts),['tote'])
  await click('All categories')
  await search('holder magsafe')
  assert.deepEqual(ids(buyerGifts),['wallet'])
  await search('')
  await click('Other Gifts')
  assert.deepEqual(ids(buyerGifts),['new'])
  assert.equal(fixtures.reads.length, reads)
})

test('gift tiles use only eligible images and omit empty categories for a sensitive buyer',async()=>{
  const products=[['desk','Desk Lamp'],['gold','Gold Trophy'],['silver','Silver Trophy'],['bag','Tote Bag']]
    .map(([id,name])=>({id,name,status:'active'}))
  const photo=(id,brand)=>({id,file_url:'https://example.test/'+id+'.jpg',visibility:'private',branded_for_customer_id:brand})
  fixtures.reset({products,
    'products/desk/images':[photo('desk')],
    'products/gold/images':[photo('other-brand','another')],
    'products/silver/images':[photo('own','buyer')],
    'products/bag/images':[photo('hidden','another')],
  })
  await mount(buyerGifts,'/shop/corporate',{customer_id:'buyer',sensitive:true})
  assert.deepEqual([...host.querySelectorAll('.gift-art img')].map(im=>im.src),
    ['https://example.test/desk.jpg','https://example.test/own.jpg'])
  assert.doesNotMatch(host.textContent,/Travel & Bags/)
  await click('Awards & Recognition')
  assert.deepEqual(ids(buyerGifts),['silver'])
  await click('All categories')
  await click('View all')
  assert.deepEqual(ids(buyerGifts),['desk','silver'])
})

test('admin can choose an eligible photo independently of order, switch categories and cancel',async()=>{
  const data = {
    products:[{id:'a',name:'Desk A'},{id:'b',name:'Desk B'},{id:'c',name:'Trophy C'}],
    'products/a/images':[
      {id:'front',visibility:'private',file_url:'angle.jpg'},
      {id:'hidden',visibility:'internal',file_url:'cost.jpg'},
    ],
  }
  fixtures.reset(data)
  await mount(surfaces.find(s=>s.page==='adminCorp'))
  await click('Display order')
  const select=async value=>act(async()=>{
    const menu=host.querySelector('[aria-label="Display category"]')
    menu.value=value
    menu.dispatchEvent(new Event('change',{bubbles:true}))
  })
  const press=async label=>act(async()=>host.querySelector('button[aria-label="'+label+'"]').click())
  const rows=()=>[...host.querySelectorAll('li .font-medium')].map(el=>el.textContent)
  assert.deepEqual(rows(),['Desk A','Desk B'])
  await click('Choose photo')
  assert.equal(host.querySelectorAll('[aria-label^="Use photo"]').length,1)
  await press('Use photo 1 of Desk A')
  await press('Pin Desk B')
  await select('awards')
  assert.deepEqual(rows(),['Trophy C'])
  await select('desk')
  assert.deepEqual(rows(),['Desk B','Desk A'])
  assert.equal(host.querySelector('[alt="Selected category cover"]').getAttribute('src'),'angle.jpg')
  await click('Use automatic')
  assert.equal(host.querySelector('[alt="Selected category cover"]'),null)
  await select('')
  assert.deepEqual(rows(),['Desk A','Desk B','Trophy C'])
  await click('Cancel')
  await click('Display order')
  assert.deepEqual(rows(),['Desk A','Desk B'])
})

test('admin fallback only lists unbranded stills, survives category changes and resets independently',async()=>{
  fixtures.reset({
    products:[{id:'desk',name:'Desk A'},{id:'t',name:'Trophy'}],
    'products/desk/images':[
      {id:'logo',file_url:'logo.jpg',branded_for_customer_id:'customer'},
      {id:'plain',file_url:'plain.jpg',visibility:'private'},
      {id:'internal',file_url:'private.jpg',visibility:'internal'},
      {id:'animated',file_url:'animation.gif'},
    ],
  })
  await mount(surfaces.find(s=>s.page==='adminCorp'))
  await click('Display order')
  await click('Choose photo')
  await click('Branded')
  await click('Choose fallback')
  const picks=host.querySelectorAll('[aria-label^="Use fallback photo"]')
  assert.equal(picks.length,1)
  assert.equal(picks[0].querySelector('img').getAttribute('src'),'plain.jpg')
  await act(async()=>picks[0].click())
  for(const key of ['awards','desk'])await act(async()=>{
    const menu=host.querySelector('[aria-label="Display category"]')
    menu.value=key
    menu.dispatchEvent(new Event('change',{bubbles:true}))
  })
  const cover=key=>host.querySelector('[alt="Selected '+key+' cover"]')?.getAttribute('src')
  assert.equal(cover('fallback'),'plain.jpg')
  await click('Automatic fallback')
  assert.equal(cover('fallback'),undefined)
  assert.equal(cover('category'),'logo.jpg')
  await click('Cancel')
})

test('OC category filter, Display order, portal tiles and buyer filters agree on names and membership', async()=>{
  const data={products:[
    ...['Silicone Small Organizing Pouch','Mini Ice Cooling Fan','Tech Accessories Pouch','62-in-1 Electric Precision Screwdriver Set']
      .map((name,i)=>({id:'tool'+i,name,category:'Tech Accessories'})),
    {id:'wallet',name:'MagSafe Wallet Stand',category:'Accessories'},
    {id:'cup',name:'Coffee Mug',category:'Dining & Kitchen'},
    {id:'wine',name:'Wine Glass',category:'Dining & Kitchen'},
  ]}
  fixtures.reset(data)
  const admin=surfaces.find(s=>s.page==='adminCorp')
  await mount(admin)
  const labels=['Glassware & Barware','Tech Accessories','Drinkware & Dining']
  const tools=['tool0','tool1','tool2','tool3','wallet']
  const select=async (el,label)=>act(async()=>{
    el.value=[...el.options].find(o=>o.textContent===label).value
    el.dispatchEvent(new dom.window.Event('change',{bubbles:true}))
  })
  const options=el=>[...el.options].slice(1).map(o=>o.textContent)
  const filter=host.querySelector('select[aria-label="Category"]')
  assert.deepEqual(options(filter),labels)
  await select(filter,'Tech Accessories')
  assert.deepEqual(ids(admin),tools)
  await click('Display order')
  const scope=host.querySelector('[aria-label="Display category"]')
  assert.deepEqual([...scope.options].slice(0,-1).map(o=>o.textContent.replace(/ \(\d+\)$/,'')),labels)
  assert.equal(scope.value,'tech')
  assert.deepEqual([...host.querySelectorAll('li .font-medium')].map(e=>e.textContent).sort(),data.products.slice(0,5).map(p=>p.name).sort())
  await click('Cancel')
  await act(async()=>root.unmount())
  root=createRoot(host)
  await mount(buyerGifts,'/shop/corporate')
  assert.deepEqual([...host.querySelectorAll('.gift-tile:not(.gift-all) .gift-title')].map(el=>el.textContent),labels)
  await click('Tech Accessories')
  assert.deepEqual(ids(buyerGifts),tools)
  await click('All categories')
  await click('View all')
  const mobile=host.querySelector('label select')
  assert.deepEqual(options(mobile),labels)
  await select(mobile,'Tech Accessories')
  assert.deepEqual(ids(buyerGifts),tools)
  await click('Glassware & Barware')
  assert.deepEqual(ids(buyerGifts),['wine'])
  await click('Drinkware & Dining')
  assert.deepEqual(ids(buyerGifts),['cup'])
})

test('old Accessories selection reopens the matching shared category',async()=>{
  sessionStorage.setItem('cs-cat','Accessories')
  sessionStorage.setItem('cs-search','bottle')
  await mount(buyerGifts)
  assert.equal(sessionStorage.getItem('cs-cat'),'Card Holders & Pins')
  assert.deepEqual(ids(buyerGifts),['bottle-1','bottle-late'])
})

test('custom category deep links, Display order and buyer filters use the same identity', async()=>{
  const label='Client Events'
  fixtures.reset({products:[
    {id:'demo',name:'USB hub',category:'Tech Accessories',gift_category:label},
    {id:'ordinary',name:'Wine glass',category:'Dining & Kitchen'},
  ]})
  const admin=surfaces.find(s=>s.page==='adminCorp')
  await mount(admin)
  const filter=host.querySelector('select[aria-label="Category"]')
  await act(async()=>{filter.value=label;filter.dispatchEvent(new dom.window.Event('change',{bubbles:true}))})
  assert.deepEqual(ids(admin),['demo'])
  await click('Display order')
  assert.equal(host.querySelector('[aria-label="Display category"]').value,'custom-client events')
  await act(async()=>root.unmount())
  root=createRoot(host)
  await mount(buyerGifts,'/shop/corporate?gift=custom-client+events')
  assert.deepEqual(ids(buyerGifts),['demo'])
  assert.equal(host.querySelector('h1').textContent,label)
})
