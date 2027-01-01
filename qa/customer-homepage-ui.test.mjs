import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { frontPagePairing } from '../src/frontPagePairing.js'

async function homepageFixture(t) {
  const scratch = await mkdtemp(join(tmpdir(), 'oc-featured-home-'))
  const dom = new JSDOM('<div id="root"></div>', {url:'https://fictional.invalid/shop',pretendToBeVisual:true})
  const require = createRequire(import.meta.url)
  let root
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const observers = new Map()
  window.IntersectionObserver = class {
    constructor(notify, options) {
      this.notify = notify
      assert.equal(options.rootMargin,'200px 0px')
    }
    observe(photo) {
      this.photo = photo
      observers.set(photo,this.notify)
    }
    disconnect() {
      observers.delete(this.photo)
    }
  }
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    dom.window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
    await rm(scratch, {recursive:true,force:true})
  })
  const entry = join(scratch, 'homepage.mjs')
  await build({
    stdin:{contents:`import HomePage from './src/customer/HomePage.jsx'
      export { MemoryRouter } from 'react-router-dom'
      import { HomepagePriority, useHomepagePriority } from './src/customer/HomepagePriority.js'
      import { useEffect } from 'react'
      export function Prioritised({profile}) {
        const gate = useHomepagePriority(JSON.stringify([profile.id,profile.customer_id,profile.sensitive]),true)
        useEffect(() => {
          let alive=true
          gate.check(()=>alive).then(value=>{ if (alive) window.navBrand=value })
          return ()=>{alive=false}
        },[gate])
        return <HomepagePriority.Provider value={gate}><HomePage profile={profile}/></HomepagePriority.Provider>
      }
      export default HomePage`,resolveDir:resolve('.'),loader:'jsx'},
    bundle:true,platform:'node',format:'esm',jsx:'automatic',outfile:entry,
    loader:{'.webp':'dataurl'},
    plugins:[{name:'fictional-buyer',setup(b) {
      const stubs = {
        firebase: 'export const db={}; export const authedUser = async () => ({uid:window.buyer, getIdToken:async()=>"demo-token"})',
        customerProposal:'export const loadProposal=async()=>window.proposal||null',
        store:'export const useCart=()=>({count:0}); export const useFavourites=()=>({count:0});',
      }
      b.onResolve({filter:/^(react(?:\/.*)?|react-router-dom|firebase\/firestore|lucide-react)$/}, a=>({path:require.resolve(a.path),external:true}))
      b.onResolve({filter:/^\.\.?\/(?:firebase|customerProposal|store)$/}, a=>({path:a.path.split('/').at(-1),namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'}, a=>({contents:stubs[a.path],loader:'js'}))
    }}],
  })
  const {default:HomePage,MemoryRouter,Prioritised} = await import(pathToFileURL(entry))
  const {createRoot} = await import('react-dom/client')
  root = createRoot(document.getElementById('root'))
  async function render(profile, prioritise=false) {
    window.buyer = profile.id
    await act(async()=>root.render(React.createElement(MemoryRouter,{initialEntries:['/shop'],
      future:{v7_relativeSplatPath:true,v7_startTransition:true}},
    React.createElement(prioritise?Prioritised:HomePage,{profile}))))
  }
  return {render, observers}
}

test('the buyer homepage opens featured tiles and only refreshes on a stale return', async t => {
  const {render, observers} = await homepageFixture(t)
  const calls = []
  let now = Date.now(), hidden = false, manualHighlights = false
  t.mock.method(Date, 'now', () => now)
  Object.defineProperty(document, 'hidden', {get:()=>hidden})
  t.mock.method(globalThis, 'setInterval', () => assert.fail('The homepage must not start a polling timer'))
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url)
    assert.equal(options.headers.Authorization,'Bearer demo-token')
    assert.equal(options.cache,'no-store')
    if (url.endsWith('view=brand-summary')) return {ok:true,json:async()=>({hasBrandedImages:true})}
    assert.equal(url,'/api/customer-catalogue?view=featured')
    return {ok:true,json:async()=>({featured:{manual_highlights:manualHighlights,items:[
      {id:'g',product_id:'gift',product_type:'corp_gift',image_url:'gift.jpg',name:'Fictional Gift',is_new:true},
      {id:'r',product_id:'range',product_type:'range',image_url:'range.gif',poster_url:'range-preview.webp',name:'Fictional Range',highlighted:true},
      {id:'s',product_id:'swan',product_type:'range',image_url:'swan.jpg',name:'Fictional Swan'},
      {id:'t',product_id:'trophy',product_type:'corp_gift',image_url:'trophy.gif',name:'Fictional Trophy',highlighted:true},
    ]}})}
  })
  await render({id:'demo-buyer',customer_id:'demo-company'})
  assert.match(document.querySelector('a[href="/shop/corporate/gift"]').textContent,/Fictional Gift/)
  assert.match(document.querySelector('a[href="/shop/figurine/range"]').textContent,/Fictional Range/)
  assert.ok(document.querySelector('a[href="/shop/brand-portal"]'))
  assert.match(document.querySelector('a[href="/shop/corporate/gift"]').textContent,/View product/)
  const gifTile = document.querySelector('a[href="/shop/figurine/range"]')
  const poster = gifTile.querySelector('img')
  assert.equal(poster.getAttribute('src'),'range-preview.webp')
  assert.equal(gifTile.querySelectorAll('img').length,1)
  const photo = gifTile.querySelector('.homepage-product-photo')
  const legacyGif = document.querySelector('a[href="/shop/corporate/trophy"] .homepage-product-photo')
  await act(async()=>poster.dispatchEvent(new window.Event('load')))
  assert.equal(gifTile.querySelector('img[src="range.gif"]'),null,'An offscreen card must only load its poster')
  await act(async()=>observers.get(photo)([{isIntersecting:false}]))
  assert.equal(gifTile.querySelector('img[src="range.gif"]'),null)
  assert.equal(legacyGif.querySelector('img'),null,'A legacy GIF without a poster must also wait')
  await act(async()=>observers.get(legacyGif)([{isIntersecting:true}]))
  assert.equal(legacyGif.querySelector('img').getAttribute('src'),'trophy.gif')
  await act(async()=>observers.get(photo)([{isIntersecting:true}]))
  const animation = gifTile.querySelector('img[src="range.gif"]')
  assert.ok(animation.classList.contains('opacity-0'))
  await act(async()=>animation.dispatchEvent(new window.Event('load')))
  assert.ok(animation.classList.contains('opacity-100'))
  assert.ok(poster.classList.contains('invisible'))
  assert.equal(document.querySelector('picture img').getAttribute('fetchpriority'),'high')
  assert.equal(calls.length,2)
  await act(async()=>window.dispatchEvent(new window.Event('focus')))
  assert.equal(calls.length,2)
  now += 300_000
  hidden = true
  await act(async()=>document.dispatchEvent(new window.Event('visibilitychange')))
  assert.equal(calls.length,2)
  hidden = false
  manualHighlights = true
  await act(async()=>{
    document.dispatchEvent(new window.Event('visibilitychange'))
    window.dispatchEvent(new window.Event('focus'))
  })
  assert.doesNotMatch(document.querySelector('a[href="/shop/corporate/gift"]').textContent,/View product/)
  const cards = [...document.querySelectorAll('.homepage-products > a')]
  assert.deepEqual(cards.map(card => card.getAttribute('href')), [
    '/shop/corporate/gift','/shop/figurine/range','/shop/figurine/swan','/shop/corporate/trophy',
  ])
  assert.deepEqual(cards.map(card => card.classList.contains('homepage-product-featured')), [false,true,false,true])
  for (const href of ['/shop/figurine/range','/shop/corporate/trophy']) {
    assert.match(document.querySelector(`a[href="${href}"]`).textContent,/View product/)
  }
  assert.deepEqual(calls,[
    '/api/customer-catalogue?view=featured','/api/customer-catalogue?view=brand-summary','/api/customer-catalogue?view=featured',
  ])
})

test('prioritises three featured previews and defers distant stills and video posters without changing order', async t => {
  const {render,observers} = await homepageFixture(t)
  const motion = 'https://firebasestorage.googleapis.com/v0/b/demo/o/flower.gif?alt=media&token=fictional'
  const preview = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
  const items = ['a.jpg','b.jpg','c.jpg','d.jpg',motion].map((image_url,i)=>({
    id:String(i), product_type:'corp_gift', product_id:'p'+i, image_url,
    ...(i===4 && {poster_url:'approved.webp'}),
    ...(i===1 && {card_preview:preview}),
  }))
  const motionCalls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/product-motion') {
      motionCalls.push(JSON.parse(options.body).url)
      return {status:200,json:async()=>({src:'flower.mp4',poster:'second.jpg',expires:Date.now()+900000})}
    }
    return {ok:true,json:async()=>({featured:{items}})}
  })
  const videoObservers = new Map()
  class VideoObserver {
    constructor(cb) { this.cb=cb }
    observe(node) { videoObservers.set(node,this.cb) }
    disconnect() {}
  }
  const original = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = VideoObserver
  t.after(()=>{
    if (original) globalThis.IntersectionObserver=original
    else delete globalThis.IntersectionObserver
  })
  t.mock.method(window.HTMLMediaElement.prototype,'play',async()=>{})
  t.mock.method(window.HTMLMediaElement.prototype,'pause',()=>{})
  await render({id:'demo-buyer'})
  const photos=[...document.querySelectorAll('.homepage-product-photo')]
  assert.equal(photos.length,5)
  for (const [index,photo] of photos.slice(0,3).entries()) {
    const img=photo.querySelector('img')
    assert.equal(img.getAttribute('src'), index===1 ? preview : items[index].image_url)
    if (index===1) {
      await act(async()=>img.dispatchEvent(new window.Event('error')))
      assert.equal(img.getAttribute('src'),items[index].image_url)
    }
    assert.equal(img.getAttribute('loading'),'eager')
    assert.equal(img.getAttribute('fetchpriority'),'high')
  }
  assert.equal(photos[3].querySelector('img'),null)
  assert.equal(photos[4].querySelector('video'),null)
  const near = async node => act(async()=>observers.get(node)([{isIntersecting:true}]))
  await near(photos[4])
  const video=photos[4].querySelector('video')
  assert.equal(video.getAttribute('poster'),'approved.webp')
  assert.equal(video.getAttribute('src'),null)
  assert.deepEqual(motionCalls,[])
  await act(async()=>videoObservers.get(video)([{isIntersecting:true}]))
  assert.deepEqual(motionCalls,[motion])
  assert.equal(video.getAttribute('src'),'flower.mp4')
  assert.equal(video.getAttribute('poster'),'approved.webp')
  await near(photos[3])
  assert.equal(photos[3].querySelector('img').getAttribute('src'),'d.jpg')
  assert.deepEqual([...document.querySelectorAll('.homepage-products > a')].map(a=>a.getAttribute('href')),
    items.map(item=>'/shop/corporate/'+item.product_id))
})

test('inline video poster stays visible while playback is authorised with the original source', async t => {
  const {render} = await homepageFixture(t)
  const source = 'https://firebasestorage.googleapis.com/v0/b/demo/o/flower.video.jpg?alt=media&token=fictional'
  const poster = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/product-motion') {
      calls.push(JSON.parse(options.body).url)
      return {status:200,json:async()=>({src:'authorised.mp4',poster:source,expires:Date.now()+900000})}
    }
    const item = {id:'video',product_type:'corp_gift',product_id:'p',image_url:source,card_preview:poster}
    return {ok:true,json:async()=>({featured:{items:[item]}})}
  })
  let show
  const previous = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = class {
    constructor(cb) { show=cb }
    observe() {}
    disconnect() {}
  }
  t.after(()=>{
    if (previous) globalThis.IntersectionObserver=previous
    else delete globalThis.IntersectionObserver
  })
  t.mock.method(window.HTMLMediaElement.prototype,'play',async()=>{})
  t.mock.method(window.HTMLMediaElement.prototype,'pause',()=>{})
  await render({id:'fictional-video-buyer'})
  const video=document.querySelector('.homepage-product-photo video')
  assert.equal(video.getAttribute('poster'),poster)
  assert.equal(video.getAttribute('src'),null)
  assert.deepEqual(calls,[])
  await act(async()=>show([{isIntersecting:true}]))
  assert.deepEqual(calls,[source])
  assert.equal(video.getAttribute('poster'),poster)
  assert.equal(video.getAttribute('src'),'authorised.mp4')
})

async function recoveryFixture(t, respond) {
  const {render} = await homepageFixture(t)
  const calls = []
  t.mock.timers.enable({apis:['setTimeout','Date'], now:10000})
  t.mock.method(globalThis, 'fetch', async (url, {signal}) => {
    calls.push({url, signal, uid:window.buyer})
    return respond(calls.length)
  })
  const tick = ms => act(async () => { t.mock.timers.tick(ms) })
  const event = type => act(async () => {
    const target = type === 'visibilitychange' ? document : window
    target.dispatchEvent(new window.Event(type))
  })
  const retry = () => document.querySelector('[role="status"] button')
  const status = () => document.querySelector('[role="status"]')?.textContent
  t.after(() => {
    for (const call of calls) assert.equal(call.url, '/api/customer-catalogue?view=featured')
  })
  return {render, calls, tick, event, retry, status}
}

function selection(name) {
  const items = name ? [{id:'g', product_id:'gift', product_type:'corp_gift', image_url:'gift.jpg', name}] : []
  return {ok:true, json:async()=>({featured:{items}})}
}

test('featured recovery pauses offline or hidden, respects backoff and stops after two retries', async t => {
  const {render,calls,tick,event,retry,status} = await recoveryFixture(t, n => {
    if (n === 1) throw new TypeError('Network disconnected')
    if (n <= 3) return {ok:false,status:503}
    return selection('Recovered gift')
  })
  let online = false, hidden = false
  Object.defineProperty(window.navigator,'onLine',{get:()=>online})
  Object.defineProperty(document,'hidden',{get:()=>hidden})
  await render({id:'a'})
  assert.match(status(),/back online/)
  assert.equal(calls.length,0)
  online = true
  await event('online')
  assert.match(status(),/Reconnecting/)
  await tick(1999)
  await event('focus')
  assert.equal(calls.length,1)
  hidden = true
  await tick(1)
  assert.equal(calls.length,1)
  hidden = false
  await event('visibilitychange')
  assert.equal(calls.length,2)
  await tick(7999)
  assert.equal(calls.length,2)
  await tick(1)
  assert.equal(calls.length,3)
  assert.equal(retry().textContent,'Retry featured products')
  await tick(600000)
  await event('focus')
  await event('online')
  assert.equal(calls.length,3)
  await act(async()=>retry().click())
  assert.equal(status(),undefined)
  assert.match(document.body.textContent,/Recovered gift/)
  await event('focus')
  assert.equal(calls.length,4)
})

test('a slow featured load stays single, expires and cannot overwrite a successful retry', async t => {
  let finish
  const {render,calls,tick,event,status} = await recoveryFixture(t, n =>
    n === 1 ? new Promise(resolve => { finish = resolve }) : selection('New card'))
  await render({id:'a'})
  await tick(5000)
  assert.match(status(),/Loading featured/)
  await event('focus')
  await event('online')
  assert.equal(calls.length,1)
  await tick(25000)
  assert.ok(calls[0].signal.aborted)
  await tick(2000)
  assert.equal(calls.length,2)
  await act(async()=>finish(selection('Late card')))
  assert.match(document.body.textContent,/New card/)
  assert.doesNotMatch(document.body.textContent,/Late card/)
})

test('switching buyers discards late cards and cancels scheduled retries, empty success stays quiet', async t => {
  let finish
  const {render,calls,tick,event,status} = await recoveryFixture(t,n=>{
    if (n === 1) return new Promise(resolve=>{ finish = resolve })
    if (n === 2) return {ok:false,status:502}
    return selection()
  })
  await render({id:'a'})
  await render({id:'b'})
  assert.match(status(),/Reconnecting/)
  await render({id:'c',sensitive:true})
  await act(async()=>finish(selection('Private card')))
  await tick(30000)
  await event('focus')
  assert.equal(status(),undefined)
  assert.doesNotMatch(document.body.textContent,/Private card/)
  assert.deepEqual(calls.map(c=>c.uid),['a','b','c'])
})

test('access failures and rate limits require manual retry and clear stale cards', async t => {
  const {render,calls,tick,event,retry} = await recoveryFixture(t, n =>
    n === 1 ? selection('Old card') : {ok:false,status:[401,403,429][n-2]})
  await render({id:'a'})
  assert.match(document.body.textContent,/Old card/)
  await tick(300000)
  await event('focus')
  for (let n = 2; n <= 4; n++) {
    await tick(300000)
    await event('online')
    await event('focus')
    assert.doesNotMatch(document.body.textContent,/Old card/)
    assert.equal(calls.length,n)
    assert.ok(retry())
    if (n < 4) await act(async()=>retry().click())
  }
})

test('Marketing pairs only consecutive standard cards and flags the last card of each odd run', () => {
  const items = [...'sssffssssfsf'].map((kind, i) => Object.freeze({ id: String(i), highlighted: kind === 'f' }))
  const { cards, leadingCount } = frontPagePairing(Object.freeze(items), true)
  const first = { featured: false, position: 1, unpaired: false }
  const second = { featured: false, position: 2, unpaired: false }
  const single = { featured: false, position: 1, unpaired: true }
  assert.equal(leadingCount, 3)
  assert.deepEqual(cards, [
    first, second, single, { featured: true, count: 0 }, { featured: true, count: 4 },
    first, second, first, second, { featured: true, count: 1 }, single, { featured: true, count: 0 },
  ])
})

test('Marketing re-pairs after moves and feature changes, including automatic first and no features', () => {
  const a = { id: 'a' }, b = { id: 'b' }, c = { id: 'c' }, f = { id: 'f', highlighted: true }
  const labels = (items, manual = true) => frontPagePairing(items, manual).cards.map(card =>
    card.featured ? 'after:' + card.count : card.unpaired ? 'unpaired' : card.position)
  assert.deepEqual(labels([]), [])
  assert.deepEqual(labels([a, b, c], false), ['after:2', 1, 2])
  assert.deepEqual(labels([a, b, c]), [1, 2, 'unpaired'])
  assert.deepEqual(labels([a, b, f, c]), [1, 2, 'after:1', 'unpaired'])
  assert.deepEqual(labels([a, f, b, c]), ['unpaired', 'after:2', 1, 2])
  assert.deepEqual(labels([a, { ...f, highlighted: false }, b, c]), [1, 2, 1, 2])
})

test('front page reordering compares GIF preview values and still rejects stale edits', async t => {
  const scratch = await mkdtemp(join(tmpdir(), 'oc-front-page-order-'))
  const entry = join(scratch, 'front-page.mjs')
  const require = createRequire(import.meta.url)
  const animated = {
    id:'animated', product_id:'fictional-gift', product_type:'corp_gift',
    image_url:'gift.gif', highlighted:true, gif_preview:{ source:'gift.gif', url:'gift-first.webp' },
  }
  const still = { id:'still', product_id:'fictional-range', product_type:'range', image_url:'range.webp' }
  const fixture = { current:{ manual_highlights:true, items:[animated, still] }, writes:[] }
  globalThis.__ocFrontPageOrderFixture = fixture
  t.after(async () => {
    delete globalThis.__ocFrontPageOrderFixture
    await rm(scratch, {recursive:true,force:true})
  })

  await build({
    stdin:{
      contents:"export { getFrontPageFeaturedOnce, saveFrontPageFeatured, saveLeadPreviews } from './src/frontPageFeatured.js'",
      resolveDir:resolve('.'),
    },
    bundle:true, platform:'node', format:'esm', outfile:entry,
    plugins:[{name:'fictional-front-page-record', setup(b) {
      b.onResolve({filter:/^(react|lucide-react)$/}, args=>({path:require.resolve(args.path),external:true}))
      b.onResolve({filter:/^\.\/firebase$|^firebase\/firestore$/}, args=>({path:args.path,namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'}, args=>({contents:args.path==='./firebase' ? 'export const db = {}' : `
        const fixture = globalThis.__ocFrontPageOrderFixture
        function unexpected() { throw Error('Unexpected Firestore operation') }
        export { unexpected as collection, unexpected as getDocs, unexpected as onSnapshot, unexpected as orderBy, unexpected as query }
        export const doc = (_, ...keys) => keys.join('/')
        export const getDoc = async () => ({ exists: () => true, data: () => structuredClone(fixture.current) })
        export const runTransaction = async (_, save) => save({
          get: async () => ({ data: () => ({
            ...fixture.current,
            items: fixture.current.items.map(item => item.gif_preview ? {
              ...item,
              gif_preview: Object.fromEntries(Object.entries(item.gif_preview).reverse()),
            } : item),
          }) }),
          update: (path, fields) => { fixture.current = {...fixture.current,...fields} },
          set: (path, fields, options) => {
            fixture.writes.push({path,fields,options})
            fixture.current = {...fixture.current,...fields}
          },
        })
      `,loader:'js'}))
    }}],
  })

  const {getFrontPageFeaturedOnce, saveFrontPageFeatured, saveLeadPreviews} = await import(pathToFileURL(entry))
  for (const expected of [[still, animated], [animated, still]]) {
    const baseline = await getFrontPageFeaturedOnce()
    await saveFrontPageFeatured([...baseline.items].reverse(), baseline)
    assert.deepEqual(fixture.current,{manual_highlights:true,items:expected})
    assert.deepEqual(fixture.writes.at(-1),{path:'settings/front_page',fields:{items:expected},options:{merge:true}})
  }

  const baseline = await getFrontPageFeaturedOnce()
  fixture.current = {
    ...fixture.current,
    items:[{...animated,gif_preview:{source:'gift.gif',url:'newer-first-frame.webp'}},still],
  }
  await assert.rejects(saveFrontPageFeatured([...baseline.items].reverse(), baseline), /The front page changed/)
  assert.equal(fixture.writes.length,2)
  assert.equal(fixture.current.items[0].gif_preview.url,'newer-first-frame.webp')

  const latest = await getFrontPageFeaturedOnce()
  const preview = {...still, data:'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'}
  await saveLeadPreviews(latest.items, [preview,preview])
  await saveFrontPageFeatured([...latest.items].reverse(),latest)
  assert.equal(fixture.current.lead_previews.length,1)
  assert.equal(fixture.current.lead_previews[0].data,preview.data)
  await assert.rejects(saveLeadPreviews(latest.items,[preview]),/first cards changed/)
  const moved = await getFrontPageFeaturedOnce()
  await saveFrontPageFeatured([{...still,image_url:'replacement.webp'},moved.items[1]],moved)
  assert.deepEqual(fixture.current.lead_previews,[])
})

async function catalogueFixture(t) {
  const { outputFiles } = await build({
    entryPoints:['src/customerCatalogueApi.js'], bundle:true, platform:'node', format:'esm', write:false,
    plugins:[{name:'fictional-logins',setup(b) {
      b.onResolve({filter:/^\.\/firebase$/},()=>({path:'firebase',namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const authedUser=async()=>globalThis.__fictionalBuyer'}))
    }}],
  })
  t.after(()=>{delete globalThis.__fictionalBuyer})
  return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
}

test('concurrent featured requests share a timeout and a late token cannot start a new read', async t => {
  const api = await catalogueFixture(t)
  t.mock.timers.enable({apis:['setTimeout']})
  const {promise, resolve} = Promise.withResolvers()
  globalThis.__fictionalBuyer = {uid:'a', getIdToken:()=>promise}
  const fetch = t.mock.method(globalThis,'fetch',async()=>selection())
  const load = () => api.loadCustomerFeatured('a','company')
  const first = load()
  assert.equal(load(),first)
  await Promise.resolve()
  t.mock.timers.tick(30000)
  await assert.rejects(first, {retryable:true})
  globalThis.__fictionalBuyer = {uid:'b', getIdToken:async()=>'b'}
  await assert.rejects(load(), /sign in/)
  resolve('late token')
  await Promise.resolve()
  assert.equal(fetch.mock.callCount(),0)
  globalThis.__fictionalBuyer = {uid:'a', getIdToken:async()=>'a'}
  await Promise.all([load(),load()])
  assert.equal(fetch.mock.callCount(),1)
})

test('catalogue client separates buyer prices, proposal photos and the linked company across logins', async t => {
  const api = await catalogueFixture(t)
  const calls=[]
  const login=uid=>{globalThis.__fictionalBuyer={uid,getIdToken:async()=>uid}}
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push(url)
    assert.equal(options.cache,'no-store')
    const buyer=options.headers.Authorization.slice(7)
    const view=new URL(url,'https://example.invalid').searchParams.get('view')
    if(view==='brand-images')return {ok:true,json:async()=>({images:[{id:'photo',branded_for_customer_id:buyer}]})}
    const products=[{id:'gift',...(view==='products'&&{tiers:[{price_hkd:buyer==='a'?10:20}]})}]
    return {ok:true,json:async()=>({products})}
  })
  login('a')
  const [priced,proposal]=await Promise.all([api.loadCustomerCatalogue('gift'),api.loadCustomerProduct('gift')])
  assert.equal(priced.products[0].tiers[0].price_hkd,10)
  assert.deepEqual(proposal,{id:'gift'})
  assert.equal((await api.loadCustomerBrandedImages('a')).length,1)
  login('b')
  assert.deepEqual(await api.loadCustomerBrandedImages('a'),[])
  assert.equal((await api.loadCustomerCatalogue('gift')).products[0].tiers[0].price_hkd,20)
  await api.loadCustomerCatalogue()
  await api.loadCustomerCatalogue('range',true)
  assert.deepEqual(calls.map(url=>url.split('?')[1]),[
    'id=gift&view=products','id=gift&view=proposal','view=brand-images','view=brand-images',
    'id=gift&view=products','view=products','range=1&id=range',
  ])
})

async function previewFixture(t) {
  const { createCustomerCatalogueHandler } = await import('../netlify/functions/lib/customerCatalogue.js')
  const api = await catalogueFixture(t)
  const dom = new JSDOM('', {url:'https://fictional.invalid/shop'})
  globalThis.window = dom.window
  Object.defineProperty(window.crypto, 'subtle', {value:globalThis.crypto.subtle})
  t.after(() => { dom.window.close(); delete globalThis.window })
  const data = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
  const items = ['one','two','three','four'].map(id => ({
    id, product_type:'corp_gift', product_id:'gift', image_url:id+'.jpg?token=SECRET',
  }))
  const config = {items, lead_previews:items.map(item=>({...item,data}))}
  const images = items.map(item => ({file_url:item.image_url, visibility:'public'}))
  const buyer = {uid:'a', getIdToken:async()=>buyer.uid}
  globalThis.__fictionalBuyer = buyer
  const profile = {role:'customer',status:'approved',customer_id:'first'}
  const company = {sensitive:false}
  const calls = []
  const handler = createCustomerCatalogueHandler({
    verifyToken:async uid=>({uid}),getProfile:async()=>profile,getCustomer:async()=>company,
    loadFeatured:async()=>config,
    loadFeaturedProducts:async()=>({corporateProducts:[{id:'gift',name:'Fictional',images}],rangeProducts:new Map()}),
  })
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const response = await handler(new Request(new URL(url,'https://fictional.invalid'),options))
    assert.match(response.headers.get('cache-control'),/no-store/)
    calls.push({sent:options.headers['X-OC-Preview-Keys'], ...await response.clone().json()})
    return response
  })
  const load = async () => (await api.loadCustomerFeatured(buyer.uid, JSON.stringify([buyer.uid,profile.customer_id,profile.sensitive]))).featured.items
  return {data, config, images, buyer, profile, company, calls, load, store:window.sessionStorage}
}

test('repeat visits reuse only freshly authorised first-row bytes and refresh changed photos individually', async t => {
  const {load,calls,data,config,store} = await previewFixture(t)
  const first = await load()
  assert.equal(calls[0].sent,'v1')
  assert.deepEqual(first.map(x=>x.card_preview),[data,data,data,undefined])
  assert.doesNotMatch(store.getItem(store.key(0)), /SECRET|image_url|gift|Fictional|first|token/)
  config.items.reverse()
  const moved = await load()
  assert.deepEqual(moved.map(x=>x.id),['four','three','two','one'])
  assert.deepEqual(calls[1].featured.items.map(x=>!!x.preview_key),[false,true,true,false])
  assert.deepEqual(moved.map(x=>x.card_preview),[data,data,data,undefined])
  const changed = data.slice(0,-1)+'B'
  config.lead_previews[2].data = changed
  assert.deepEqual((await load()).map(x=>x.card_preview),[data,changed,data,undefined])
  assert.deepEqual(calls[2].featured.items.map(x=>x.card_preview),[undefined,changed,undefined,undefined])
  config.lead_previews = []
  assert.ok((await load()).every(x=>!x.card_preview))
  assert.equal(store.length,0)
})

test('cache cannot cross buyers, companies, changed visibility or revoked approval',async t=>{
  const {load,images,buyer,profile,company,calls,store} = await previewFixture(t)
  await load()
  await load()
  assert.equal(calls.at(-1).featured.items.filter(x=>x.preview_key).length,3)
  buyer.uid = 'b'
  await load()
  assert.equal(calls.at(-1).sent,'v1')
  profile.customer_id = 'second'
  await load()
  assert.equal(calls.at(-1).sent,'v1')
  company.sensitive = true
  images[0].branded_for_customer_id = 'first'
  images[1].visibility = 'internal'
  images[2].visibility = 'private'
  const visible = await load()
  assert.deepEqual(visible.map(x=>x.id),['three','four'])
  assert.equal(visible[0].card_preview,undefined)
  assert.ok(calls.at(-1).featured.items.every(x=>!x.preview_key))
  assert.equal(store.length,1)
  profile.status = 'suspended'
  await assert.rejects(load(),{retryable:false})
  assert.equal(store.length,0)
  profile.status = 'pending'
  await assert.rejects(load(),{retryable:false})
  assert.equal(calls.length,7)
})

test('corrupt or blocked preview storage falls back to inline images without a second request', async t=>{
  const {load,store,calls,data} = await previewFixture(t)
  await load()
  const key = store.key(0)
  const entry = JSON.parse(store.getItem(key))
  entry.photos[0].data = data.slice(0,-1)+'B'
  store.setItem(key, JSON.stringify(entry))
  assert.equal((await load())[0].card_preview,data)
  assert.equal(calls.at(-1).featured.items[0].card_preview,data)
  store.setItem(key,'bad json')
  assert.equal((await load())[0].card_preview,data)
  Object.defineProperty(window,'sessionStorage',{get(){throw Error('disabled')}})
  assert.equal((await load())[0].card_preview,data)
  assert.equal(calls.length,4)
})

test('homepage defers both brand callers until featured settles, releases on 503 and retries only featured', async t => {
  const {render} = await homepageFixture(t)
  t.mock.timers.enable({apis:['setTimeout','Date'], now:10000})
  const calls = []
  let finish
  t.mock.method(globalThis,'fetch',async url=>{
    const view = url.split('view=')[1]
    calls.push(view)
    if (view==='brand-summary') return {ok:true,json:async()=>({hasBrandedImages:true})}
    if (calls.length===1) return new Promise(resolve=>{finish=resolve})
    return selection('Recovered')
  })
  await render({id:'a',customer_id:'ours'},true)
  assert.deepEqual(calls,['featured'])
  await act(async()=>finish({ok:false,status:503}))
  assert.deepEqual(calls,['featured','brand-summary'])
  assert.equal(window.navBrand,true)
  assert.match(document.body.textContent,/Explore your curated brand collection/)
  await act(async()=>t.mock.timers.tick(2000))
  assert.deepEqual(calls,['featured','brand-summary','featured'])
  assert.match(document.body.textContent,/Recovered/)
})

test('a hung homepage cannot starve brand discovery, delay a proposal or leak results across customers', async t => {
  const {render} = await homepageFixture(t)
  t.mock.timers.enable({apis:['setTimeout','Date'], now:10000})
  const calls = []
  let late
  t.mock.method(globalThis,'fetch',async url=>{
    const view = url.split('view=')[1]
    calls.push(window.buyer + ':' + view)
    if (view==='featured') return window.buyer==='b' ? selection('Approved') : new Promise(()=>{})
    if (window.buyer==='a') return new Promise(resolve=>{late=resolve})
    return {ok:true,json:async()=>({hasBrandedImages:false})}
  })
  await render({id:'abandoned',customer_id:'first'},true)
  window.proposal = {status:'published'}
  await render({id:'a',customer_id:'ours'},true)
  assert.match(document.body.textContent,/Your proposal is ready/)
  await act(async()=>t.mock.timers.tick(2999))
  assert.deepEqual(calls,['abandoned:featured','a:featured'])
  await act(async()=>t.mock.timers.tick(1))
  assert.equal(calls.at(-1),'a:brand-summary')
  window.proposal=null
  await render({id:'b',customer_id:'theirs',sensitive:true},true)
  await act(async()=>late({ok:true,json:async()=>({hasBrandedImages:true})}))
  assert.deepEqual(calls,['abandoned:featured','a:featured','a:brand-summary','b:featured','b:brand-summary'])
  assert.equal(window.navBrand,false)
  assert.doesNotMatch(document.body.textContent,/Your proposal is ready|Explore your curated brand collection/)
})

test('shop startup hints cover only static dependencies on the exact homepage', async () => {
  const { portalAssets } = await import('../scripts/portal-assets.mjs')
  const chunk = (name, imports = [], extra = {}) => ({
    type: 'chunk', fileName: 'assets/' + name + '-abcD1234.js',
    facadeModuleId: '/repo/src/customer/' + name + '.jsx', imports, ...extra,
  })
  const entry = chunk('index', [], { isEntry: true })
  const detail = chunk('CorporateDetail')
  const shared = chunk('ProductMedia', [entry.fileName])
  const home = chunk('HomePage', [shared.fileName])
  const style = 'assets/Storefront-12345678.css'
  const shop = chunk('Storefront', [shared.fileName], {
    dynamicImports: [detail.fileName], viteMetadata: { importedCss: new Set([style]) },
  })
  const bundle = Object.fromEntries([entry, detail, shared, home, shop].map(c => [c.fileName, c]))
  const local = portalAssets().transformIndexHtml.handler('', { bundle })
  assert.deepEqual(local.map(t => t.tag), ['script'])
  const tags = portalAssets({ preconnect: true }).transformIndexHtml.handler('', { bundle })
  const script = tags.find(t => t.tag === 'script')
  assert.deepEqual(tags.filter(t => t.tag === 'link'), [
    { tag: 'link', injectTo: 'head-prepend', attrs: { rel: 'preconnect', href: 'https://identitytoolkit.googleapis.com', crossorigin: 'anonymous' } },
    { tag: 'link', injectTo: 'head-prepend', attrs: { rel: 'preconnect', href: 'https://firestore.googleapis.com' } },
  ])
  for (const path of ['/shop', '/shop/?a=1', '/shop/invoice/123', '/login', '/dashboard', '/shop/corporate']) {
    const dom = new JSDOM('', { url: 'https://fictional.invalid' + path, runScripts: 'outside-only' })
    dom.window.eval(script.children)
    const links = [...dom.window.document.head.querySelectorAll('link')]
    assert.deepEqual(links.map(link => link.getAttribute('href')), ['/shop', '/shop/?a=1'].includes(path)
      ? [home.fileName, shared.fileName, shop.fileName, style].map(name => '/' + name) : [])
    assert.ok(links.every(link => link.rel === (link.href.endsWith('.css') ? 'preload' : 'modulepreload')))
    dom.window.close()
  }
})

test('immutable headers are exact, limited to emitted fingerprinted static assets', async () => {
  const { assetHeaders } = await import('../scripts/portal-assets.mjs')
  const files = ['assets/index-G_j-iD56.js', 'assets/Storefront-12345678.css', 'assets/hero-AbCD12xy.webp']
  const skipped = ['index.html', 'assets/image.webp', 'assets/index.js', 'assets/app-12345678.js.map',
    'assets/admin-12345678.json', 'api/customer-catalogue', 'assets/*.js', 'shop', 'private/file-12345678.png']
  assert.equal(assetHeaders(Object.fromEntries([...files, ...skipped].map(file => [file, {}]))),
    files.sort().map(file => '/' + file + '\n  Cache-Control: public, max-age=31536000, immutable\n').join(''))
})
