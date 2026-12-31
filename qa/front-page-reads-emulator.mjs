import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('Front Page editor reads only displayed products and shares the picker across additions', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-front-page' })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const scratch = await mkdtemp(join(tmpdir(), 'featured-'))
  const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true, url: 'https://fictional.invalid/' })
  const { window } = dom
  const { document } = window
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
  window.HTMLDialogElement.prototype.close = function () { this.open = false }
  Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true })
  let root
  t.after(async () => {
    if (root) await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const key of ['window','document','HTMLElement','IS_REACT_ACT_ENVIRONMENT','__featured']) delete globalThis[key]
    await rm(scratch, { recursive: true, force: true })
  })

  const config = fs.doc(db, 'settings/front_page')
  const batch = fs.writeBatch(db)
  const items = []
  for (const [path, size] of [['range_products',319], ['products',160]]) {
    for (let i = 0; i < size; i++) {
      const range = path === 'range_products'
      batch.set(fs.doc(db, path, String(i)), {
        ...(range ? { design_name: 'Range ' + i, gallery: ['range.jpg','second.jpg'] } : { name: 'Gift ' + i }),
        active: i !== 110, status: i === 111 ? 'retired' : 'active',
      })
      if (i < (range ? 31 : 2)) items.push({
        id: 'card' + items.length, product_id: String(i), product_type: range ? 'range' : 'corp_gift',
        highlighted: items.length % 6 === 0, image_url: 'display.jpg',
      })
    }
  }
  items[0].image_url = 'demo.gif'
  items[0].gif_preview = { source: 'demo.gif', url: 'poster.jpg' }
  batch.set(config,{ manual_highlights:true, items })
  for (const [i, fields] of [{visibility:'public'}, {visibility:'internal'}, {visibility:'public', branded_for_customer_id:'fictional'}].entries()) {
    batch.set(fs.doc(db,'products/159/images/'+i), { ...fields, sort_order:i, file_url:'photo'+i+'.jpg' })
  }
  await batch.commit()

  const reads = { headers: 0, gallery: 0, checks: 0 }
  const checks = new WeakSet()
  let offline = false
  let failNext = false
  globalThis.__featured = { ...fs, db,
    query(ref, ...clauses) {
      const q = fs.query(ref, ...clauses)
      if (ref.id === 'images' && clauses[0]?.type === 'where') checks.add(q)
      return q
    },
    async getDocs(q) {
      if (checks.has(q)) {
        reads.checks++
        if (offline) throw Error('unavailable')
        return fs.getDocs(q)
      }
      if (failNext && q.id === 'products') {
        failNext = false
        throw Error('fictional failure')
      }
      const snap = await fs.getDocs(q)
      reads[snap.docs[0]?.ref.parent.id === 'images' ? 'gallery' : 'headers'] += snap.size
      return snap
    },
    async getDoc(ref) {
      const snap = await fs.getDoc(ref)
      reads.gallery += Number(snap.exists())
      return snap
    },
  }
  const require = createRequire(import.meta.url)
  const entry = join(scratch, 'page.mjs')
  const baseline = process.env.FRONT_PAGE_BASELINE
  await build({
    entryPoints: ['src/pages/FrontPageConfig.jsx'], outfile: entry, bundle:true, platform:'node', format:'esm', jsx:'automatic',
    plugins:[{name:'fictional-products', setup(b) {
      if (baseline) b.onLoad({filter:/\/(FrontPageConfig|FrontPageProductPicker)\.jsx$/}, async a => ({
        contents: await readFile(join(baseline,a.path.slice(resolve('.').length)), 'utf8'), loader:'jsx',
      }))
      b.onResolve({filter:/^(react(?:\/.*)?|react-dom|@dnd-kit\/.*|lucide-react)$/}, a=>({path:require.resolve(a.path), external:true}))
      b.onResolve({filter:/^firebase\/firestore$|^\.\.?\/(firebase|frontPageGifPoster|homepageThumbnail|i18n)$/}, a=>({path:a.path,namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'}, ()=>({contents:`
        export const {db, collection, documentId, doc, getDoc, getDocs, onSnapshot, orderBy, query, runTransaction, where} = globalThis.__featured
        export const storage = {}
        export const prepareThumbnail=async (_,item)=> {
          globalThis.__featured.previews.push(item.image_url)
          return {...item,data:'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'}
        }
        export const prepareFrontPageGifPoster=async url=>{if(url!=='latest.gif')throw Error('unexpected upload');return 'latest.webp'}
        export const useT=()=>text=>text
      `}))
    }}],
  })
  const { default: Editor } = await import(pathToFileURL(entry))
  const { createRoot } = await import('react-dom/client')
  const { Simulate } = await import('react-dom/test-utils')
  const all = selector => [...document.querySelectorAll(selector)]
  const button = name => all('button').find(b => b.textContent.trim() === name)
  const cards = () => all('.card p[title]').map(p => p.title)
  async function until(check) {
    for (let n=0; n<150; n++) {
      if (check()) return
      await act(async () => { await delay(20) })
    }
    assert.fail(String(check) + ' ' + document.querySelector('[role="alert"]')?.textContent)
  }
  const click = el => act(async () => el.click())
  const mount = async () => {
    root = createRoot(document.getElementById('root'))
    await act(async () => root.render(React.createElement(Editor)))
  }
  const record = label => console.log(label, JSON.stringify(reads))
  await mount()
  await until(() => cards().length === 33)
  assert.equal(cards()[31], 'Gift 0')
  assert.equal(document.querySelector('.card img').getAttribute('src'), 'poster.jpg')
  assert.match(document.body.textContent,/5 cards follow · 1 unpaired/)
  record('open')
  assert.equal(reads.headers, baseline ? 479 : 33)
  await click(all('[title="Move later"]')[1])
  await until(() => cards()[1] === 'Range 2')
  const expected = items.map(it=>it.id)
  ;[expected[1],expected[2]] = [expected[2],expected[1]]
  assert.deepEqual((await fs.getDoc(config)).data().items.map(it=>it.id),expected)
  record('reorder')
  assert.equal(reads.headers, baseline ? 479 : 33)
  for (const [index, name] of ['Gift 159','Range 318'].entries()) {
    await click(button('Add product'))
    const find = text => all('dialog button').find(b=>b.firstElementChild && b.querySelector('p')?.textContent===text)
    await until(() => find(name))
    assert.ok(!find('Gift 110') && !find('Range 111'))
    await act(async () => Simulate.change(document.querySelector('dialog input'), { target:{ value:name } }))
    await click(find(name))
    await until(() => document.querySelector('dialog button[aria-label="Photo 1"]'))
    if (!index) assert.equal(all('dialog button[aria-pressed]').length,1)
    await act(async () => Simulate.change(document.querySelector('dialog select'), {target:{ value:'after:card0' }}))
    await click(document.querySelector('dialog button[aria-label="Photo 1"]'))
    await until(() => cards()[1] === name && !document.querySelector('dialog'))
    record('add '+name)
    assert.equal(reads.headers,baseline ? 479*(index+2) : 512)
  }
  const saved = (await fs.getDoc(config)).data().items
  assert.deepEqual(saved.slice(1,3).map(it=>it.product_id),['318','159'])
  assert.deepEqual(saved.filter(it=>it.id.startsWith('card')).map(it=>it.id),expected)
  assert.deepEqual(saved.filter(it=>it.highlighted).map(it=>it.id),items.filter(it=>it.highlighted).map(it=>it.id))
  assert.deepEqual(saved[0].gif_preview,items[0].gif_preview)
  const order = cards()
  await act(async () => root.unmount())
  await mount()
  await until(() => cards().length === 35)
  assert.deepEqual(cards(),order)
  record('reload')
  assert.equal(reads.headers, baseline ? 1916 : 547)

  assert.equal(reads.gallery, baseline ? 4 : 5)
  if (baseline) return

  // Gallery edits must not load the directory.
  await click(all('[aria-label="Change display image for Range 318"]')[0])
  await until(() => document.querySelector('dialog button[aria-label="Photo 2"]'))
  await click(document.querySelector('dialog button[aria-label="Photo 2"]'))
  await click(button('Save image'))
  await until(() => !document.querySelector('dialog'))
  assert.deepEqual(cards(),order)
  assert.equal(reads.headers,547)
  assert.equal((await fs.getDoc(config)).data().items[1].image_url,'second.jpg')

  failNext = true
  await click(button('Add product'))
  await until(() => document.querySelector('dialog [role="alert"]'))
  await click(document.querySelector('[aria-label="Close picker"]'))
  await click(button('Add product'))
  const gift = () => all('dialog button').find(b=>b.querySelector('p')?.textContent==='Gift 159')
  await until(gift)
  assert.equal(reads.headers,547+479)
  await fs.updateDoc(fs.doc(db,'products/159'),{status:'discontinued'})
  await click(gift())
  await until(() => document.querySelector('dialog [role="alert"]'))
  assert.equal(all('dialog button[aria-pressed]').length,0)
  await click(button('← Back to products'))
  await click(button('Refresh'))
  await until(() => all('dialog button').length > 100)
  assert.ok(!gift())
  await click(document.querySelector('[aria-label="Close picker"]'))
  assert.deepEqual(cards(),order)

  const latest = (await fs.getDoc(config)).data().items
  await act(async () => root.unmount())
  await fs.updateDoc(config, { items: [...latest, {...latest[0], id:'another-card'}] })
  const count = reads.headers
  await mount()
  await until(() => cards().length === 36)
  assert.deepEqual(cards(),[...order, order[0]])
  assert.equal(reads.headers - count,35)

  const originalCount = reads.checks
  // A renamed GIF must be checked against its actual product, not its poster.
  await act(async () => root.unmount())
  const layout = Array.from({length:24}, (_, i) => ({ ...items[i], image_url:'range.jpg' }))
  layout[23] = { ...layout[23], image_url:'old.gif', highlighted:true, gif_preview:{source:'old.gif',url:'old.webp'} }
  layout[1].image_url = 'chip.jpg'
  layout[2] = { ...items[31], product_id:'159', image_url:'photo2.jpg' }
  layout[3] = { ...items[32], product_id:'159', image_url:'photo0.jpg' }
  await fs.updateDoc(fs.doc(db,'products/159'),{status:'active'})
  await fs.updateDoc(fs.doc(db,'range_products/23'),{gallery:['latest.gif']})
  await fs.updateDoc(fs.doc(db,'range_products/1'),{variants:[{crystal_colors:['red'],colour_images:{red:'chip.jpg'}}]})
  await fs.setDoc(config,{items:layout,manual_highlights:true})
  await mount()
  const card = n => all('.card')[n-1]
  await until(() => card(24)?.textContent.includes('Outdated image'))
  assert.equal(reads.checks-originalCount,2)
  assert.match(card(3).textContent,/Image restricted/)
  assert.doesNotMatch(card(2).textContent+card(4).textContent,/Outdated|restricted/)
  assert.deepEqual(all('section[aria-label="Review display images"] button').map(el => el.getAttribute('aria-label')),
    ['Change image at position 3 for Gift 159', 'Change image at position 24 for Range 23'])
  await click(document.querySelector('button[aria-label^="Change image at position 24 "]'))
  await until(() => document.querySelector('dialog button[aria-label="Photo 1"]'))
  await click(document.querySelector('dialog button[aria-label="Photo 1"]'))
  await click(button('Save image'))
  await until(() => !document.querySelector('dialog') && !card(24).textContent.includes('Outdated image'))
  layout[23].image_url='latest.gif'
  layout[23].gif_preview={source:'latest.gif',url:'latest.webp'}
  assert.deepEqual((await fs.getDoc(config)).data(),{items:layout,manual_highlights:true})
  offline = true
  await click(button('Recheck images'))
  await until(() => card(4).textContent.includes('Couldn’t verify'))
  assert.doesNotMatch(card(4).textContent,/Outdated/)
  offline = false
  await click(button('Recheck images'))
  await until(() => card(3).textContent.includes('Image restricted'))
  assert.doesNotMatch(card(4).textContent,/Couldn’t verify/)
  await act(async () => root.unmount())
  await mount()
  await until(() => card(3)?.textContent.includes('Image restricted'))
  assert.equal(card(24).querySelector('img').getAttribute('src'),'latest.webp')
  assert.doesNotMatch(card(24).textContent,/Outdated/)

  // Duplicate placements can opt into replacement. The same URL on a
  // different product, and other photos for this product, stay untouched.
  const pair = [layout[23],{...layout[23],id:'duplicate',highlighted:false},
    {...layout[0],image_url:'latest.gif'}, {...layout[23],id:'other-photo',image_url:'still.jpg'}]
  await act(async () => root.unmount())
  await fs.updateDoc(fs.doc(db,'range_products/23'),{gallery:['still.jpg']})
  async function openDuplicate() {
    await fs.setDoc(config,{items:pair,manual_highlights:true})
    await mount()
    await until(() => document.querySelector('button[aria-label^="Change image at position 1 "]'))
    await click(document.querySelector('button[aria-label^="Change image at position 1 "]'))
    await until(() => document.querySelector('dialog button[aria-label="Photo 1"]'))
    await click(document.querySelector('dialog button[aria-label="Photo 1"]'))
    assert.match(document.querySelector('dialog').textContent,/Replace all matching cards \(2\)/)
    const box = document.querySelector('dialog input[type=checkbox]')
    assert.equal(box.checked,false)
    return box
  }
  const savedUrls = async () => (await fs.getDoc(config)).data().items.map(it=>it.image_url)
  await openDuplicate()
  await click(button('Save image'))
  await until(() => !document.querySelector('dialog'))
  assert.deepEqual(await savedUrls(),['still.jpg','latest.gif','latest.gif','still.jpg'])
  await act(async () => root.unmount())
  await click(await openDuplicate())
  await act(async()=>fs.updateDoc(config,{items:[...pair,{...pair[1],id:'another'}]}))
  await click(button('Save image'))
  await until(() => document.querySelector('dialog [role="alert"]'))
  assert.match(document.querySelector('dialog').textContent,/Matching cards changed/)
  assert.deepEqual(await savedUrls(),['latest.gif','latest.gif','latest.gif','still.jpg','latest.gif'])
  await act(async () => root.unmount())
  await click(await openDuplicate())
  await click(button('Save image'))
  await until(() => !document.querySelector('dialog'))
  assert.deepEqual((await fs.getDoc(config)).data().items, pair.map((it,i)=>i<2 ? {...it,image_url:'still.jpg',gif_preview:null} : it))

  // Existing galleries must never write on page load. Prepare just the
  // distinct public lead photo, leaving the private photo and all cards alone.
  await act(async () => root.unmount())
  globalThis.__featured.previews=[]
  const url='https://firebasestorage.googleapis.com/v0/b/demo/o/products%2F159%2Fimages%2F'
  const lead=['first.jpg','first.jpg','private.jpg','last.jpg'].map((file,i)=>({
    id:'lead-'+i, product_id:'159', product_type:'corp_gift', image_url:url+file,
  }))
  for (const i of [0,2,3]) {
    await fs.setDoc(fs.doc(db,'products/159/images/lead-'+i),{
      file_url:lead[i].image_url,visibility:i===2?'private':'public',sort_order:i+10,
    })
  }
  await fs.setDoc(config,{items:lead})
  await mount()
  await until(()=>button('Prepare homepage previews (1)'))
  assert.deepEqual(globalThis.__featured.previews,[])
  await click(button('Prepare homepage previews (1)'))
  await until(()=>document.body.textContent.includes('Homepage previews ready.') && !button('Prepare homepage previews (1)'))
  const prepared=(await fs.getDoc(config)).data()
  assert.deepEqual(prepared.items,lead)
  assert.deepEqual(prepared.lead_previews.map(it=>it.image_url),[lead[0].image_url])
  assert.deepEqual(globalThis.__featured.previews,[lead[0].image_url])
})
