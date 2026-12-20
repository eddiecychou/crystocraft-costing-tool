import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quoteItemToOrderLine, rangeQuoteChoices, rangeQuoteItem, quoteItemKey } from '../src/rangeQuote.js'
import { filterQuoteChoices, quotePickerRows } from '../src/quoteProductSearch.js'

const variants = rangeQuoteChoices({ id: 'r1', design_name: 'Butterfly', design_code: '0002', variants: [
  { sku: 'D0002-C', brand_name: 'Bohemia', ws_price_usd: 4.11 },
  { sku: 'D0002-C', brand_name: 'Asfour', ws_price_usd: 3.61 },
  { ws_price_usd: 2 },
] })
const ballerina = rangeQuoteChoices({ id: 'r2', description: 'Ballerina', design_code: '0327', variants: [{ sku: 'D0327-C' }] })
const choices = [...variants, ...ballerina]

test('duplicate SKU rows have independent identities and preserve exact price snapshots', () => {
  assert.equal(new Set(choices.map(p => p.key)).size, choices.length)
  const lines = variants.map(p => rangeQuoteItem(p, 'USD', { USD: 7.8 }))
  assert.deepEqual(lines.map(quoteItemKey), variants.map(p => p.key))
  assert.deepEqual(lines.map(p => p.tiers[0].price), [4.11, 3.61, 2])
  assert.deepEqual(lines.map(p => p.product_variant_index), [0, 1, 2])
  assert.ok(lines.every(p => p.unit_cost_hkd === null))
})
test('search matches name, design code, SKU and variant details; trims and ignores case', () => {
  for (const term of ['ball', ' BALL ', '0327', 'd0327-c']) assert.deepEqual(filterQuoteChoices(choices, term), ballerina)
  assert.deepEqual(filterQuoteChoices(choices, 'asfour'), [variants[1]])
  assert.deepEqual(filterQuoteChoices(choices, 'no such product'), [])
  assert.deepEqual(filterQuoteChoices(choices, ''), choices)
})
test('existing indexed quote line hides only its exact variant, including older snapshots', () => {
  const oldLine = { product_id: 'r1', product_collection: 'range_products', product_variant_sku: 'D0002-C', product_variant_index: 0 }
  assert.deepEqual(filterQuoteChoices(choices, '', [quoteItemKey(oldLine)]), choices.slice(1))
})
test('legacy SKU-only lines remain excluded without guessing a price variant', () => {
  const legacyLine = { product_id: 'r1', product_collection: 'range_products', product_variant_sku: 'D0002-C' }
  assert.deepEqual(filterQuoteChoices(choices, '', [quoteItemKey(legacyLine)]), choices.slice(2))
  const design = rangeQuoteChoices({ id: 'empty' })[0]
  assert.equal(quoteItemKey(rangeQuoteItem(design, 'USD', { USD: 7.8 })), design.key)
})
test('corporate gifts retain search and existing-product exclusion', () => {
  const p = { key: 'products:p1', name: 'Desk Clock', category: 'Accessories' }
  assert.deepEqual(filterQuoteChoices([p], 'CLOCK'), [p])
  assert.deepEqual(filterQuoteChoices([p], '', [p.key]), [])
})

test('Range variations keep plating prices and crystal SKUs through quote and PI', () => {
  const product = {id:'fictional', design_no:'0040', format_code:'231', moq:24, variants:[
    {brand_code:'D', plating_code:'C', plating_name:'Chrome', crystal_colors:['M1','RE','RE'], ws_price_usd:5},
    {brand_code:'D', plating_code:'G', plating_name:'Gold', crystal_colors:['RE'], running_no:'2', ws_price_usd:6},
  ]}
  const rows = rangeQuoteChoices(product, new Map([['M1','Ruby + Rosaline'],['RE','Ruby']]))
  const lines = rows.map(row => rangeQuoteItem(row,'HKD',{USD:7.8}))
  assert.deepEqual(lines.map(quoteItemKey),rows.map(p=>p.key))
  assert.deepEqual(lines.map(l=>l.tiers[0].price),[39,39,46.8])
  const order = lines.map(quoteItemToOrderLine)
  assert.deepEqual(order.map(l=>l.item_code),['D0040-231-CM1','D0040-231-CRE','D0040-231-GRE2'])
  assert.match(order[0].description,/Chrome · Ruby \+ Rosaline/)
  assert.match(order[2].description,/Gold · Ruby/)
  assert.deepEqual(filterQuoteChoices(rows,'ruby',[quoteItemKey(lines[0])]),rows.slice(1))
})

test('a linked pair is searchable by shared title, either label or product name in saved order', () => {
  const portal_group = {title:'Demo luggage strap',ids:['a','b'],labels:['Buckle','TSA lock']}
  const [a,b] = portal_group.ids.map((id,i) => ({ id, key:'products:'+id, source:'products',
    category:'Travel', name:i?'Original locking belt':'Travel band', portal_group }))
  for (const term of ['', '  LUGGAGE strap ', 'TSA', 'band', 'original locking']) {
    assert.deepEqual(quotePickerRows([b,a],term),[{group:portal_group,members:[a,b]}])
  }
  assert.deepEqual(quotePickerRows([b,a],'band',[a.key]),[])
  assert.deepEqual(quotePickerRows([b,a],'',[a.key]),[{members:[b]}])
  for (const other of [{...b,active:false},{...b,category:'Different'},
    {...b,portal_group:{...portal_group,labels:['New','Old']}},{...b,portal_group:null}]) {
    assert.deepEqual(quotePickerRows([a,other],'band'),[{members:[a]}])
  }
  const large = {...portal_group,ids:['a','b','c'],labels:['Buckle','TSA','Other']}
  const rows = [a,b,{...a,id:'c',key:'products:c'}].map(p=>({...p,portal_group:large}))
  assert.deepEqual(quotePickerRows(rows,''),rows.map(p=>({members:[p]})))
  assert.deepEqual(quotePickerRows(variants,'asfour'),[{members:[variants[1]]}])
})
