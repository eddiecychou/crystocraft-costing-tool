import test, { after, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, getDocsFromServer, setDoc, updateDoc } from 'firebase/firestore'
import { rangeQuoteChoices } from '../src/rangeQuote.js'

const emulator = /^(127\.0\.0\.1|localhost):(\d+)$/.exec(process.env.FIRESTORE_EMULATOR_HOST || '')
assert.ok(emulator, 'A loopback Firestore emulator is required')
const quotePath = 'client_quotes/fixture-quote'
const itemPath = `${quotePath}/items`
const ratePath = 'settings/exchange_rates'
const header = { quote_currency: 'EUR', usd_to_hkd: '8.25', eur_to_hkd: 9.45, item_count: 99, notes: 'Keep these terms' }
const original = { is_custom: true, product_id: null, tiers: [{ quantity: 20, price: 12.34, currency: 'EUR' }] }
const corporate = { id: 'fixture-gift', key: 'products:fixture-gift', name: 'Fictional gift', category: 'Gifts', status: 'active', source: 'products' }
const [red, blue, manual] = rangeQuoteChoices({ id: 'fixture-range', design_name: 'Fictional Range', moq: 100,
  variants: [{ sku: 'SAME', ws_price_usd: 10 }, { sku: 'SAME', ws_price_usd: 12 }, { sku: 'MANUAL' }],
})
let env, scratch, writerA, writerB, restricted, dbA, dbB

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-quote-item-saves',
    firestore: { host: emulator[1], port: Number(emulator[2]), rules: await readFile('firestore.rules', 'utf8') },
  })
  await mkdir('qa/out', { recursive: true })
  scratch = await mkdtemp(resolve('qa/out/quote-items-tx-'))
  const bundle = join(scratch, 'writer.mjs')
  await build({ stdin: {contents: "export * from './src/quoteItems.js';export * from './src/quoteDocument.js'", resolveDir:process.cwd()}, outfile: bundle, bundle: true, platform: 'node', format: 'esm',
    plugins: [{ name: 'quote-item-test-boundary', setup(builder) {
      builder.onResolve({ filter: /^\.\/firebase$/ }, () => ({ path: 'db', namespace: 'fixture' }))
      builder.onResolve({ filter: /^firebase\/firestore$/ }, args => args.namespace === 'fixture'
        ? { path: args.path, external: true } : { path: 'firestore', namespace: 'fixture' })
      builder.onLoad({ filter: /^db$/, namespace: 'fixture' }, () => ({ contents: 'export const db = globalThis.quoteItemsTestDb' }))
      builder.onLoad({ filter: /^firestore$/, namespace: 'fixture' }, () => ({ contents: `
        import { runTransaction as run, getDocFromServer as read } from 'firebase/firestore'
        export * from 'firebase/firestore'
        export async function getDocFromServer(ref) {
          await globalThis.quoteItemsTestRead?.(ref.path)
          return read(ref)
        }
        export async function runTransaction(db, work) {
          const result = await run(db, async tx => {
            const count = await work(tx)
            await globalThis.quoteItemsTestStaged?.(db)
            return count
          })
          await globalThis.quoteItemsTestCommitted?.(db)
          return result
        }`,
      }))
    } }],
  })
  dbA = env.authenticatedContext('quote-editor-a').firestore()
  dbB = env.authenticatedContext('quote-editor-b').firestore()
  globalThis.quoteItemsTestDb = dbA
  writerA = await import(pathToFileURL(bundle).href + '?a')
  globalThis.quoteItemsTestDb = dbB
  writerB = await import(pathToFileURL(bundle).href + '?b')
  globalThis.quoteItemsTestDb = env.authenticatedContext('quote-editor-restricted').firestore()
  restricted = await import(pathToFileURL(bundle).href + '?restricted')
}, { timeout: 30000 })

const faultHooks = ['quoteItemsTestRead', 'quoteItemsTestStaged', 'quoteItemsTestCommitted']
const asAdmin = work => env.withSecurityRulesDisabled(context => work(context.firestore()))
beforeEach(async () => {
  for (const key of faultHooks) delete globalThis[key]
  await env.clearFirestore()
  await asAdmin(async db => {
    await Promise.all([
      setDoc(doc(db, 'users/quote-editor-a'), { role: 'staff', modules: ['quotes', 'supply'] }),
      setDoc(doc(db, 'users/quote-editor-b'), { role: 'staff', modules: ['quotes', 'supply'] }),
      setDoc(doc(db, 'users/quote-editor-restricted'), { role: 'staff', modules: ['quotes'] }),
      setDoc(doc(db, quotePath), header), setDoc(doc(db, itemPath, 'original'), original),
      setDoc(doc(db, ratePath), { USD: 9.1, EUR: 12 }),
      setDoc(doc(db, 'products/fixture-gift'), {name: corporate.name}),
      setDoc(doc(db, 'products/fixture-gift/pricing_tiers/tier'), { quantity: 100, price_hkd: 94.5 }),
      setDoc(doc(db, 'products/fixture-gift/components/part'), { qty_per_product: 2 }),
      setDoc(doc(db, 'products/fixture-gift/components/part/supplier_quotes/vendor'), {
        is_preferred: true, unit_cost: 10, unit_cost_currency: 'USD', tooling_sample_cost: 5, tooling_sample_cost_currency: 'USD',
      }),
    ])
  })
})

after(async () => {
  for (const key of [...faultHooks, 'quoteItemsTestDb']) delete globalThis[key]
  await env?.cleanup()
  if (scratch) await rm(scratch, { force: true, recursive: true })
})

async function loadQuote() {
  const [savedHeader, savedLines] = await Promise.all([
    getDocFromServer(doc(dbB, quotePath)), getDocsFromServer(collection(dbB, itemPath)),
  ])
  return { saved: savedHeader.data(), lines: Object.fromEntries(savedLines.docs.map(line => [line.id, line.data()])) }
}
const save = (writer, choices, quote = header) => writer.addQuoteProducts('fixture-quote', quote, choices)

test('mixed add uses agreed sale prices, current supplier rates and one truthful count', { timeout: 20000 }, async () => {
  let rateReads = 0
  globalThis.quoteItemsTestRead = path => { if (path === ratePath) rateReads++ }
  assert.equal(await save(writerA, [corporate, red, blue]), 4)
  const { saved, lines } = await loadQuote()
  assert.deepEqual({ ...saved, updatedAt: undefined }, { ...header, item_count: 4, updatedAt: undefined })
  assert.deepEqual(lines.original, original)
  const gift = Object.values(lines).find(line => line.product_collection === 'products')
  assert.deepEqual([gift.tiers[0].price, gift.unit_cost_hkd, gift.tooling_cost_hkd], [10, 182, 45.5])
  const variants = Object.values(lines).filter(line => line.product_collection === 'range_products')
    .sort((a, b) => a.product_variant_index - b.product_variant_index)
  assert.deepEqual(variants.map(line => [line.product_variant_sku, line.product_variant_index, line.tiers[0].price]),
    [['SAME', 0, 8.73], ['SAME', 1, 10.48]])
  assert.equal(rateReads, 1)
})

test('missing agreed or supplier rates prevent all mixed writes', { timeout: 20000 }, async () => {
  const legacy = { ...header, eur_to_hkd: null }
  await setDoc(doc(dbA, quotePath), legacy)
  await assert.rejects(save(writerA, [corporate, red], legacy), /agreed EUR/)
  assert.deepEqual(await loadQuote(), { saved: legacy, lines: { original } })
  await setDoc(doc(dbA, quotePath), header)
  await asAdmin(db => setDoc(doc(db, ratePath), { USD: '9.10' }))
  await assert.rejects(save(writerA, [corporate, red]), /supplier cost and HKD rate for USD/)
  assert.deepEqual(await loadQuote(), { saved: header, lines: { original } })
})

test('a change to agreed rates during preparation leaves all existing lines intact', { timeout: 20000 }, async () => {
  globalThis.quoteItemsTestRead = async path => {
    if (path === ratePath) await updateDoc(doc(dbB, quotePath), { eur_to_hkd: 9.75 })
  }
  await assert.rejects(save(writerA, [corporate, red]), /currency or agreed rates changed/)
  assert.deepEqual(await loadQuote(), { saved: { ...header, eur_to_hkd: 9.75 }, lines: { original } })
})

test('a server rejection after staging commits neither lines nor the header', { timeout: 20000 }, async () => {
  globalThis.quoteItemsTestStaged = async () => {
    await asAdmin(db => updateDoc(doc(db, 'users/quote-editor-a'), { modules: [] }))
  }
  await assert.rejects(save(writerA, [corporate, red]), { code: 'permission-denied' })
  assert.deepEqual(await loadQuote(), { saved: header, lines: { original } })
})

test('lost confirmation retries recognize saved choices even when Settings becomes unavailable', { timeout: 20000 }, async () => {
  globalThis.quoteItemsTestCommitted = () => { throw Error('Fictional response lost after commit') }
  await assert.rejects(save(writerA, [corporate, red]), /response lost/)
  const beforeRetry = await loadQuote()
  assert.equal(beforeRetry.saved.item_count, 3)
  assert.equal(Object.keys(beforeRetry.lines).length, 3)
  delete globalThis.quoteItemsTestCommitted
  globalThis.quoteItemsTestRead = () => { throw Error('Unexpected Settings read on committed retry') }
  assert.equal(await save(writerA, [corporate, red]), 3)
  assert.deepEqual(await loadQuote(), beforeRetry)
})

test('two editors adding overlapping selections contend on the same header', { timeout: 20000 }, async () => {
  const staged = new Set()
  const barrier = Promise.withResolvers()
  globalThis.quoteItemsTestStaged = async db => {
    staged.add(db)
    if (staged.size === 2) barrier.resolve()
    await barrier.promise
  }
  await Promise.all([save(writerA, [corporate, red]), save(writerB, [corporate, blue])])
  const { saved, lines } = await loadQuote()
  assert.equal(saved.item_count, 4)
  assert.equal(Object.keys(lines).length, 4)
  assert.equal(Object.values(lines).filter(line => line.product_collection === 'products').length, 1)
  assert.deepEqual(lines.original, original)
})

test('custom line and removal saves use the same count and permit intentional re-add', { timeout: 20000 }, async () => {
  await Promise.all([save(writerA, [red]), writerB.addCustomQuoteItem('fixture-quote')])
  let state = await loadQuote()
  assert.equal(state.saved.item_count, 3)
  const catalogueId = Object.keys(state.lines).find(id => state.lines[id].product_collection === 'range_products')
  await Promise.all([writerA.removeQuoteItem('fixture-quote', catalogueId), save(writerB, [blue])])
  state = await loadQuote()
  assert.equal(state.saved.item_count, 3)
  assert.equal(state.lines[catalogueId], undefined)
  await save(writerA, [red])
  assert.equal((await loadQuote()).saved.item_count, 4)
})

test('legacy SKU-only lines keep their price and conservatively cover matching choices', { timeout: 20000 }, async () => {
  const legacy = { product_id: red.productId, product_collection: 'range_products', product_variant_sku: red.sku,
    tiers: [{ quantity: 200, price: 71, currency: 'EUR' }] }
  await setDoc(doc(dbA, itemPath, 'legacy-random-id'), legacy)
  assert.equal(await save(writerA, [red, blue, manual]), 3)
  const { saved, lines } = await loadQuote()
  assert.equal(saved.item_count, 3)
  assert.deepEqual(lines['legacy-random-id'], legacy)
  assert.equal(Object.values(lines).find(line => line.product_variant_index === manual.variantIndex).tiers[0].price, '')
})

test('quotes-only staff retain Range access and get a safe error for a mixed supplier-cost read', { timeout: 20000 }, async () => {
  await assert.rejects(save(restricted, [corporate, red]), /pricing tiers or supplier costs could not be loaded/)
  assert.deepEqual(await loadQuote(), { saved: header, lines: { original } })
  assert.equal(await save(restricted, [red]), 2)
  assert.equal((await loadQuote()).saved.item_count, 2)
})

test('intentional gift variation is atomic, retryable, independently editable and removable', { timeout: 20000 }, async () => {
  await save(writerA, [corporate])
  const before = await loadQuote()
  const id = Object.keys(before.lines).find(key => key !== 'original')
  const source = { id, ...before.lines[id] }
  const values = { current: 'Navy', next: 'White', requestId: 'second-colour' }
  const add = () => writerA.saveGiftVariation('fixture-quote', source, values)
  globalThis.quoteItemsTestStaged = () => { throw Error('Save failed') }
  await assert.rejects(add(), /Save failed/)
  assert.deepEqual(await loadQuote(), before)
  delete globalThis.quoteItemsTestStaged
  globalThis.quoteItemsTestCommitted = () => { throw Error('Response lost') }
  await assert.rejects(add(), /Response lost/)
  delete globalThis.quoteItemsTestCommitted
  assert.equal(await add(), 3)
  const { saved, lines } = await loadQuote()
  assert.equal(saved.item_count, 3)
  assert.deepEqual(lines[id], { ...before.lines[id], gift_variation: 'Navy' })
  const white = lines[values.requestId]
  assert.equal(white.gift_variation, 'White')
  for (const key of ['tiers', 'unit_cost_hkd', 'tooling_cost_hkd', 'product_id']) assert.deepEqual(white[key], source[key])
  await updateDoc(doc(dbA, itemPath, values.requestId), { tiers: [{quantity: 45, price: 8.22, currency: 'EUR'}], custom_image: 'white.jpg' })
  await writerA.saveGiftVariation('fixture-quote', {id:values.requestId, ...white}, {current:'Ivory'})
  assert.equal(await save(writerA, [corporate]), 3)
  const edited = await loadQuote()
  assert.deepEqual(edited.lines[id], lines[id])
  assert.equal(edited.lines[values.requestId].gift_variation, 'Ivory')
  assert.equal(edited.lines[values.requestId].tiers[0].price, 8.22)
  assert.equal(edited.lines[values.requestId].custom_image, 'white.jpg')
  assert.equal(await writerA.removeQuoteItem('fixture-quote', id), 2)
  assert.equal(await save(writerA, [corporate]), 2)
  assert.deepEqual((await loadQuote()).lines[values.requestId], edited.lines[values.requestId])
})

test('two staff cannot add the same colour or overwrite another label, including on legacy gifts', { timeout: 20000 }, async () => {
  const source = { product_id: corporate.id, product_name: 'Fictional gift', gift_variation: 'Red' }
  await setDoc(doc(dbA, itemPath, 'gift'), source)
  const change = (writer, current, next, requestId) =>
    writer.saveGiftVariation('fixture-quote', { ...source, id: 'gift' }, {current, next, requestId})
  const results = await Promise.allSettled([change(writerA, 'Red', 'Light Blue', 'a'), change(writerB, 'Red', ' light  BLUE ', 'b')])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  assert.match(results.find(result => result.status === 'rejected').reason.message, /already on this quote/)
  await assert.rejects(change(writerA, 'Light blue'), /already on this quote/)
  await change(writerA, 'Crimson')
  await assert.rejects(change(writerB, 'Rose'), /changed/)
  const { saved, lines } = await loadQuote()
  assert.equal(saved.item_count, 3)
  assert.equal(lines.gift.gift_variation, 'Crimson')
  assert.deepEqual(lines.original, original)
})

test('draft pricing, variations, removal and order stay local until one complete commit', async () => {
  const base = await writerA.loadQuoteDocument('fixture-quote')
  const [gift, range] = await writerA.prepareQuoteDraftProducts(base.quote, base.items, [corporate, red, corporate])
  const items = writerA.editGiftLines([range, gift], gift, {current:'Black', next:'Dark Blue', requestId:'second'})
  items[2].tiers = [{quantity:100,price:84,remarks:'Keep this price'}]
  items[2].custom_image = 'fixture-photo'
  const draft = { quote: {...base.quote, notes:'Revised', status:'sent', usd_to_hkd:999}, items }
  const restored = writerA.restoreDocument(base, JSON.parse(JSON.stringify(writerA.recoveryData(draft, base))))
  assert.equal(restored.quote.usd_to_hkd, '8.25')
  assert.equal((await loadQuote()).saved.notes, header.notes)
  globalThis.quoteItemsTestStaged = () => { throw Error('Interrupted') }
  await assert.rejects(writerA.commitQuoteDocument(base, restored), /Interrupted/)
  assert.deepEqual(await loadQuote(), {saved:header, lines:{original}})
  delete globalThis.quoteItemsTestStaged
  globalThis.quoteItemsTestCommitted = () => { throw Error('Lost acknowledgement') }
  await assert.rejects(writerA.commitQuoteDocument(base, restored), /Lost acknowledgement/)
  delete globalThis.quoteItemsTestCommitted
  await writerA.commitQuoteDocument(base, restored)
  const saved = await writerB.loadQuoteDocument('fixture-quote')
  assert.equal(saved.quote.item_count, 3)
  assert.equal(saved.quote.notes, 'Revised')
  assert.equal(saved.quote.usd_to_hkd, '8.25')
  assert.deepEqual(saved.items.map(r => r.id), [range.id,gift.id,'second'])
  assert.equal(saved.items[2].custom_image, 'fixture-photo')
  assert.deepEqual(saved.items[2].tiers, items[2].tiers)
  assert.equal(saved.items[1].gift_variation, 'Black')
  assert.equal(saved.items[2].gift_variation, 'Dark Blue')
})

test('competing editors cannot overwrite the winner, even on different fields', async () => {
  const [a,b] = await Promise.all([writerA.loadQuoteDocument('fixture-quote'), writerB.loadQuoteDocument('fixture-quote')])
  const results = await Promise.allSettled([writerA.commitQuoteDocument(a,{...a,quote:{...a.quote,notes:'A'}}),
    writerB.commitQuoteDocument(b,{...b,items:[{...b.items[0], product_name:'B'}]})])
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(results.find(x=>x.status==='rejected').reason.code,'quote-conflict')
  const {saved,lines}=await loadQuote()
  assert.notEqual(saved.notes==='A',lines.original.product_name==='B')
})

test('legacy line-only edits and conversion history changes both stop a stale draft',async()=>{
  for(const path of [itemPath+'/original', quotePath]) {
    const base = await writerA.loadQuoteDocument('fixture-quote')
    await asAdmin(db=>updateDoc(doc(db,path),path===quotePath?{order_conversion_version:2}:{tiers:[{price:74}]}))
    await assert.rejects(writerA.commitQuoteDocument(base,{...base,items:[]}),{code:'quote-conflict'})
    assert.equal((await loadQuote()).lines.original.tiers[0].price,74)
  }
})

const uploadedOriginal = { name: 'Fictional.pdf', url: 'https://example.invalid/a', path: 'client_quotes/fixture-quote/a' }
async function uploadedBase() {
  await asAdmin(db => updateDoc(doc(db, quotePath), {
    quote_type: 'uploaded', attachments: [uploadedOriginal], amount: 0, order_conversion_version: 2
  }))
  return (await writerA.loadQuoteDocument('fixture-quote')).quote
}

test('uploaded quote saves files and fields together, recovers removal and tolerates lost acknowledgement', async () => {
  const base = await uploadedBase()
  const next = { ...base, amount: 12.345, quote_currency: 'USD', notes: 'Edited', attachments: [],
    removed_attachments: [uploadedOriginal], order_conversion_version: 999 }
  const pdf = { ...uploadedOriginal, path: 'client_quotes/fixture-quote/b', url: 'https://example.invalid/b' }
  let ready = false
  const files = [{ ready: () => ready, upload: async () => { ready = true; return pdf } }]
  const commit = () => writerA.commitUploadedQuote(base, next, files)
  globalThis.quoteItemsTestStaged = () => { throw Error('Interrupted') }
  await assert.rejects(commit(), /Interrupted/)
  assert.deepEqual((await writerB.loadQuoteDocument(base.id)).quote, base)
  delete globalThis.quoteItemsTestStaged
  globalThis.quoteItemsTestCommitted = () => { throw Error('Lost acknowledgement') }
  await assert.rejects(commit(), /Lost acknowledgement/)
  delete globalThis.quoteItemsTestCommitted
  const saved = (await writerB.loadQuoteDocument(base.id)).quote
  await commit()
  assert.deepEqual((await writerB.loadQuoteDocument(base.id)).quote, saved)
  assert.deepEqual(saved.attachments, [pdf])
  assert.deepEqual(saved.removed_attachments, [uploadedOriginal])
  assert.equal(saved.amount, 12.345)
  assert.equal(saved.notes, 'Edited')
  assert.equal(saved.quote_currency, 'USD')
  assert.equal(saved.order_conversion_version, 2)
  await writerA.commitUploadedQuote(saved, { ...saved, removed_attachments: [], attachments: [pdf, uploadedOriginal] })
  const { saved: restored, lines } = await loadQuote()
  assert.deepEqual(restored.attachments, [pdf, uploadedOriginal])
  assert.deepEqual(restored.removed_attachments, [])
  assert.deepEqual(lines, { original })
})

test('uploaded quote competing writers cannot replace the winner or upload a known stale draft', async () => {
  const base = await uploadedBase()
  const results = await Promise.allSettled([writerA.commitUploadedQuote(base, { ...base, notes: 'Tab A' }),
    writerB.commitUploadedQuote(base, { ...base, attachments: [], removed_attachments: [uploadedOriginal] })])
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal(results.find(r => r.status === 'rejected').reason.code, 'quote-conflict')
  const before = await loadQuote()
  await assert.rejects(writerA.commitUploadedQuote(base, base, [{
    ready: () => false, upload: () => assert.fail('stale upload')
  }]), { code: 'quote-conflict' })
  assert.deepEqual(await loadQuote(), before)
})

test('uploaded quote rechecks the header after a slow upload', async () => {
  const base = await uploadedBase()
  await assert.rejects(writerA.commitUploadedQuote(base, { ...base, status: 'sent' }, [{
    ready: () => false, upload: async () => {
      await writerB.commitUploadedQuote(base, { ...base, notes: 'Other editor' })
      return { name: 'Fictional 2.pdf', url: 'https://example.invalid/b' }
    }
  }]), { code: 'quote-conflict' })
  const { saved } = await loadQuote()
  assert.equal(saved.notes, 'Other editor')
  assert.deepEqual(saved.attachments, [uploadedOriginal])
  assert.equal(saved.status, undefined)
})

test('uploaded quote deletion rejects stale versions and respects conversion locks', async () => {
  const locked = await uploadedBase()
  await assert.rejects(writerA.deleteUploadedQuote(locked), { code: 'permission-denied' })
  await asAdmin(db => setDoc(doc(db, quotePath), { ...header, quote_type: 'uploaded' }))
  const base = (await writerA.loadQuoteDocument('fixture-quote')).quote
  await writerB.commitUploadedQuote(base, { ...base, notes: 'Recent edit' })
  await assert.rejects(writerA.deleteUploadedQuote(base), { code: 'quote-conflict' })
  const current = (await writerA.loadQuoteDocument(base.id)).quote
  assert.equal(current.notes, 'Recent edit')
  await writerA.deleteUploadedQuote(current)
  assert.equal((await getDocFromServer(doc(dbB, quotePath))).exists(), false)
})

const newUpload = { client_name: ' Fictional Buyer ', quote_date: '2026-12-15',
  amount: '0', notes: ' Original terms ', status: 'sent', quote_currency: 'HKD' }

test('initial upload commits files together and recovers a lost acknowledgement without duplicating', async () => {
  const id = 'fictional-new'
  const ref = doc(dbB, 'client_quotes', id)
  const files = ['one', 'two'].map(key => ({ name: '同名.pdf', path: 'client_quotes/' + id + '/' + key, url: 'https://example.invalid/' + key }))
  const create = () => writerA.createUploadedQuote(id, newUpload, 'customer-a', files)
  globalThis.quoteItemsTestStaged = () => { throw Error('Interrupted') }
  await assert.rejects(create(), /Interrupted/)
  assert.equal((await getDocFromServer(ref)).exists(), false)
  delete globalThis.quoteItemsTestStaged
  globalThis.quoteItemsTestCommitted = () => { throw Error('Lost acknowledgement') }
  await assert.rejects(create(), /Lost acknowledgement/)
  delete globalThis.quoteItemsTestCommitted
  const saved = (await getDocFromServer(ref)).data()
  assert.deepEqual(saved.attachments, files)
  assert.equal(saved.customer_id, 'customer-a')
  assert.equal(saved.amount, 0)
  assert.equal(saved.notes, 'Original terms')
  assert.equal(saved.client_name, 'Fictional Buyer')
  await create()
  assert.deepEqual((await getDocFromServer(ref)).data(), saved)
  await updateDoc(ref, { notes: 'New terms' })
  await assert.rejects(create(), { code: 'quote-conflict' })
  assert.equal((await getDocFromServer(ref)).data().notes, 'New terms')
})

test('initial upload serializes competing submissions and permits deliberate separate quotes with no files', async () => {
  const submit = (writer, name, id) => writer.createUploadedQuote(id, { ...newUpload, client_name: name, amount: '' }, '', [])
  const results = await Promise.allSettled([submit(writerA, 'A', 'same'), submit(writerB, 'B', 'same')])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(results.find(result => result.status === 'rejected').reason.code, 'quote-conflict')
  const first = (await getDocFromServer(doc(dbB, 'client_quotes', 'same'))).data()
  assert.equal(first.amount, null)
  assert.equal(first.customer_id, null)
  assert.deepEqual(first.attachments, [])
  await submit(writerB, first.client_name, 'another')
  assert.ok((await getDocFromServer(doc(dbA, 'client_quotes', 'another'))).exists())
})

test('configured gift costs and alternative selection survive draft recovery and cross-client reload', async () => {
  const {configureGift,setGiftMode} = await import('../src/giftVariations.js')
  const base = await writerA.loadQuoteDocument('fixture-quote')
  const [gift] = await writerA.prepareQuoteDraftProducts(base.quote, base.items, [corporate])
  const first = {...base,items:[gift]}
  await writerA.commitQuoteDocument(base, first)
  const saved = await writerB.loadQuoteDocument('fixture-quote')
  const plain = configureGift(saved.items,gift,{options:{packaging:{label:'No box'}},alternatives:true})
  const pair = configureGift(plain,gift,{options:{pattern:{label:'Stars',price:3,cost:1},
    packaging:{label:'Box',price:2,cost:0.5}},newId:'boxed',alternatives:true})
  const draft = {...saved,items:setGiftMode(pair,gift,true,'boxed')}
  const restored = writerB.restoreDocument(saved,JSON.parse(JSON.stringify(writerB.recoveryData(draft,saved))))
  await writerB.commitQuoteDocument(saved,restored)
  const {items} = await writerA.loadQuoteDocument('fixture-quote')
  assert.deepEqual(items.map(r=>r.gift_choice),['option','selected'])
  assert.deepEqual(items.map(r=>r.gift_options.packaging.label),['No box','Box'])
  assert.equal(items[1].gift_options.pattern.cost,1)
  assert.equal(items[1].tiers[0].price,items[0].tiers[0].price+5)
  assert.equal(items[0].unit_cost_hkd,items[1].unit_cost_hkd)
})

test('linked tracker comparison freezes two BOMs, quantity breaks and the explicit PI choice',async()=>{
  const {tierCost}=await import('../src/quoteGiftPair.js')
  const {setGiftMode,selectionIssue,includedInPI,removeGiftLine}=await import('../src/giftVariations.js')
  const group={title:'Fictional tracker',ids:['kit','solo'],labels:['With holder','Tracker only']}
  const choices=group.ids.map(id=>({...corporate,id,key:'products:'+id,name:'Demo '+id,portal_group:group}))
  const supplier='products/kit/components/holder/supplier_quotes/first'
  await asAdmin(async db=>{
    await updateDoc(doc(db,quotePath),{quote_currency:'HKD',item_count:1})
    await updateDoc(doc(db,ratePath),{RMB:1.1})
    for(const id of group.ids){
      await setDoc(doc(db,'products/'+id),{name:'Demo '+id,portal_group:group})
      await setDoc(doc(db,'products/'+id+'/pricing_tiers/one'),{quantity:300,price_hkd:id==='kit'?58:40})
      await setDoc(doc(db,'products/'+id+'/components/device'),{qty_per_product:1})
      await setDoc(doc(db,'products/'+id+'/components/device/supplier_quotes/vendor'),{
        is_preferred:true,unit_cost:16.8,unit_cost_currency:'RMB',moq:300,
        volume_tiers:[{min_qty:1000,unit_cost:15.5},{min_qty:500,unit_cost:16}],notes:'Supplier private',
      })
    }
    await setDoc(doc(db,'products/kit/components/holder'),{qty_per_product:1})
    await setDoc(doc(db,supplier),{is_preferred:true,unit_cost:6.55,unit_cost_currency:'RMB',moq:500,
      tooling_sample_cost:340,tooling_sample_cost_currency:'RMB',volume_tiers:[{min_qty:1000,unit_cost:6.2}]})
  })
  const base=await writerA.loadQuoteDocument('fixture-quote')
  const prepare=()=>writerA.prepareQuoteDraftProducts(base.quote,base.items,[...choices].reverse(),true)
  const independent=await writerA.prepareQuoteDraftProducts(base.quote,base.items,choices)
  assert.ok(independent.every(r=>!r.gift_pair&&includedInPI(r)))
  const rows=await prepare()
  assert.deepEqual(rows.map(r=>r.product_id),group.ids)
  assert.deepEqual(independent.map(r=>r.quote_cost_breaks),rows.map(r=>r.quote_cost_breaks))
  for(const [i,line] of independent.entries()){
    for(const qty of [200,300,500,1000]){
      assert.deepEqual(tierCost(line,qty,1,56),tierCost(rows[i],qty,1,56))
    }
  }
  assert.match(selectionIssue(rows),/Choose one/)
  assert.doesNotMatch(JSON.stringify(rows),/Supplier private/)
  const items=[...base.items,...setGiftMode(rows,rows[0],true,rows[0].id)]
  const draft=writerA.restoreDocument(base,JSON.parse(JSON.stringify(writerA.recoveryData({...base,items},base))))
  await writerA.commitQuoteDocument(base,draft)
  await writerA.commitQuoteDocument(base,draft)
  await asAdmin(async db=>{
    await updateDoc(doc(db,supplier),{is_preferred:false})
    await updateDoc(doc(db,ratePath),{RMB:2})
  })
  await assert.rejects(prepare(),/preferred supplier/)
  const saved=await writerB.loadQuoteDocument('fixture-quote')
  assert.equal(saved.quote.item_count,3)
  const [,kit,solo]=saved.items
  assert.equal(selectionIssue(saved.items),'')
  for(const [line,qty,sell,unit,tooling,estimate] of [
    [kit,300,58,23.35,340,true],[kit,500,55,22.55,340,false],[kit,1000,52,21.7,340,false],
    [solo,300,40,16.8,0,false],[solo,500,40,16,0,false],[solo,1000,40,15.5,0,false]]){
    const {cost,margin,belowMinimum}=tierCost(line,qty,1,sell)
    const expected=(unit+tooling/qty)*1.1
    assert.ok(Math.abs(cost-expected)<1e-8)
    assert.ok(Math.abs(margin-(sell-expected)*100/sell)<1e-8)
    assert.equal(belowMinimum,estimate)
  }
  assert.equal(kit.quote_cost_breaks.sources.length,2)
  assert.equal(solo.quote_cost_breaks.sources.length,1)
  const switched=setGiftMode(saved.items,solo,true,solo.id)
  await writerB.commitQuoteDocument(saved,{...saved,items:switched})
  const reloaded=await writerA.loadQuoteDocument('fixture-quote')
  assert.deepEqual(reloaded.items.filter(includedInPI).map(i=>i.product_id),[null,'solo'])
  const survivor=removeGiftLine(reloaded.items,solo)
  assert.equal(survivor[1].gift_pair,null)
  assert.equal(includedInPI(survivor[1]),false)
  assert.match(selectionIssue(survivor),/Choose one/)
  assert.equal(selectionIssue(removeGiftLine(reloaded.items,kit)),'')
  await writerA.commitQuoteDocument(reloaded,{...reloaded,items:survivor})
  const single=await writerB.loadQuoteDocument('fixture-quote')
  assert.match(selectionIssue(single.items),/Choose one/)
  assert.deepEqual(single.items[1].quote_cost_breaks,kit.quote_cost_breaks)
  await assert.rejects(writerA.prepareQuoteDraftProducts(reloaded.quote,reloaded.items,choices,true),/reselect/)
})

test('ordinary gift uses published quantities, saved prices and quantity-specific margins after reloading',async()=>{
  const {tierCost}=await import('../src/quoteGiftPair.js')
  const {costSignature}=await import('../src/domain/corporatePublishPreview.js')
  const {giftPriceIssue}=await import('../src/quoteGiftPricing.js')
  const supplier={is_preferred:true,unit_cost:50,unit_cost_currency:'HKD',moq:300,
    volume_tiers:[{min_qty:500,unit_cost:40}]}
  const reference=[{quantity:300},{quantity:500}]
  const publish={prices_published_at:new Date(),prices_signature:costSignature(reference,
    [{qty_per_product:1,preferred_quote:supplier}],[],{HKD:1}),
    pricing_summary:[{quantity:300,price_hkd:100},{quantity:500,price_hkd:80}]}
  const path='products/fixture-gift'
  await asAdmin(async db=>{
    await updateDoc(doc(db,quotePath),{quote_currency:'HKD'})
    await updateDoc(doc(db,path),publish)
    await setDoc(doc(db,path+'/pricing_tiers/tier'),{quantity:100})
    await setDoc(doc(db,path+'/components/part'),{qty_per_product:1})
    await setDoc(doc(db,path+'/components/part/supplier_quotes/vendor'),supplier)
  })
  const base=await writerA.loadQuoteDocument('fixture-quote')
  const prepare=async()=> (await writerA.prepareQuoteDraftProducts(base.quote,[],[corporate]))[0]
  const line=await prepare()
  assert.deepEqual(line.tiers.map(t=>[t.quantity,t.price]),[[300,100],[500,80]])
  assert.equal(giftPriceIssue([line]),'')
  assert.equal(tierCost(line,500,1,80).margin,50)
  assert.equal(tierCost(line,299,1,100).belowMinimum,true)
  assert.equal(tierCost(line,300,1,100).belowMinimum,false)
  line.tiers[0].price=87.25
  await writerA.commitQuoteDocument(base,{...base,items:[line]})
  await asAdmin(async db=>{
    const fixed={kind:'fixed-hkd-v1',product_id:corporate.id,quantity:200,price_hkd:90,lead_time_days:null}
    await updateDoc(doc(db,path),{prices_signature:JSON.stringify(fixed),pricing_summary:[{quantity:200,price_hkd:90}]})
    await updateDoc(doc(db,path+'/components/part/supplier_quotes/vendor'),{unit_cost:65,volume_tiers:[]})
  })
  assert.deepEqual((await prepare()).tiers,[{quantity:200,price:90,currency:'HKD'}])
  const [saved]=(await writerB.loadQuoteDocument('fixture-quote')).items
  assert.equal(saved.tiers[0].price,87.25)
  assert.equal(tierCost(saved,500,1,80).margin,50)
  await asAdmin(db=>updateDoc(doc(db,path),{prices_signature:'invalid'}))
  assert.equal((await prepare()).tiers[0].price,'')
})

test('incomplete gift stays editable and blank, with no margin on a partial BOM',async()=>{
  const {giftPriceIssue}=await import('../src/quoteGiftPricing.js')
  const {tierCost}=await import('../src/quoteGiftPair.js')
  await asAdmin(async db=>{
    await setDoc(doc(db,'products/fixture-gift/pricing_tiers/tier'),{quantity:300})
    await setDoc(doc(db,'products/fixture-gift/components/missing'),{qty_per_product:1})
  })
  const base=await writerA.loadQuoteDocument('fixture-quote')
  const [line]=await writerA.prepareQuoteDraftProducts(base.quote,[],[corporate])
  assert.equal(line.quote_cost_incomplete,true)
  assert.equal(tierCost(line,300,9.45,80).margin,null)
  await writerA.commitQuoteDocument(base,{...base,items:[line]})
  const saved=await writerB.loadQuoteDocument('fixture-quote')
  assert.equal(saved.items[0].tiers[0].price,'')
  assert.match(giftPriceIssue(saved.items),/Price required/)
  const draft=structuredClone(saved)
  draft.items[0].tiers[0].price=17.25
  await writerB.commitQuoteDocument(saved,draft)
  assert.equal(giftPriceIssue((await writerA.loadQuoteDocument('fixture-quote')).items),'')
})
