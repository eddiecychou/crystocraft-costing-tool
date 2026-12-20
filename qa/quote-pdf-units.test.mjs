import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import React from 'react'
import { Text, renderToBuffer } from '@react-pdf/renderer'

const require = createRequire(import.meta.url)
let dir, QuotePDF
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'oc-quote-units-'))
  await build({
    entryPoints: [fileURLToPath(new URL('../src/components/QuotePDF.jsx', import.meta.url))],
    outfile: join(dir, 'quote.mjs'), bundle: true, platform: 'node', format: 'esm', jsx: 'automatic',
    plugins: [{ name:'local-pdf-runtime', setup(b) {
      b.onResolve({ filter:/^(react(?:\/.*)?|@react-pdf\/renderer)$/ }, a => ({path:require.resolve(a.path),external:true}))
      b.onResolve({ filter:/\.(ttf|png)$/ }, a => ({path:resolve(a.resolveDir,a.path),namespace:'local-asset'}))
      b.onLoad({filter:/.*/,namespace:'local-asset'}, a => ({contents:`export default ${JSON.stringify(a.path)}`,loader:'js'}))
    } }],
  })
  QuotePDF = (await import(pathToFileURL(join(dir,'quote.mjs')))).default
})
after(async () => rm(dir,{recursive:true,force:true}))
const quote = {client_name:'Unit regression sample',quote_currency:'HKD',quote_date:'2026-10-15'}
function texts(node) {
  if (!node || typeof node !== 'object') return []
  if (Array.isArray(node)) return node.flatMap(texts)
  const content = node.props?.children
  return [...(node.type === Text ? [React.Children.toArray(content).filter(x=>typeof x==='string'||typeof x==='number').join('')] : []), ...texts(content)]
}
const items = ['pcs','set','pair','box','kg','g','m'].map((unit,i)=>({
  product_name:`Unit ${unit} sample`,product_description:'Selected unit must accompany every quantity.',
  product_unit:unit,is_custom:i%2===0,product_collection:i%2===0?'products':'range_products',tiers:[{quantity:80+i,price:90}],
}))
test('PDF quantity cells include every selectable unit, including custom and catalogue lines', () => {
  const output=texts(QuotePDF({quote,items}))
  for(const [i,unit] of ['pcs','set','pair','box','kg','g','m'].entries()) assert.ok(output.includes(`${80+i} ${unit}`),`Missing quantity/unit: ${unit}`)
})
test('every price tier carries the item unit; prices and amounts remain numeric', () => {
  const output=texts(QuotePDF({quote,items:[{product_name:'Set',product_unit:'set',tiers:[{quantity:100,price:30},{quantity:200,price:25},{quantity:1000,price:18}]}]}))
  for(const label of ['100 set','200 set','1000 set','30.00','25.00','18.00','3,000.00','5,000.00','18,000.00']) assert.ok(output.includes(label),label)
})
test('older quote lines without a saved unit retain the editor default pcs', () => {
  const output=texts(QuotePDF({quote,items:[{product_name:'Legacy',quantity:25,price_hkd:10}]}))
  assert.ok(output.includes('25 pcs'));assert.ok(output.includes('250.00'))
})
test('unit display does not change the primary-tier grand total', () => {
  const output=texts(QuotePDF({quote,items:[{product_name:'Pairs',product_unit:'pair',tiers:[{quantity:80,price:90},{quantity:100,price:85}]}],includeTotal:true}))
  assert.ok(output.includes('80 pair'));assert.ok(output.includes('100 pair'))
  assert.equal(output.filter(t=>t==='7,200.00').length,2) // line amount and primary-tier total
})
test('real renderer produces the mixed-unit PDF, including a large multi-tier quantity', async () => {
  const pdfItems=[...items,{product_name:'Multi-tier pairs',product_unit:'pair',tiers:[{quantity:1000,price:2},{quantity:10000,price:1.5}]}]
  const buffer=await renderToBuffer(React.createElement(QuotePDF,{quote,items:pdfItems,includeTotal:true}))
  assert.equal(buffer.subarray(0,5).toString(),'%PDF-')
  assert.ok(buffer.length>1000)
  if(process.env.QUOTE_PDF_EVIDENCE)await writeFile(process.env.QUOTE_PDF_EVIDENCE,buffer)
})

function nodes(node) {
  if(!node || typeof node!=='object')return []
  if(Array.isArray(node))return node.flatMap(nodes)
  return [node,...nodes(node.props?.children)]
}
const remarkedItem={product_name:'Crystal Spinning Glass Bordeaux Edition',product_description:'Crystal glass with spinning base.',product_unit:'pair',item_remarks:'Product-level customization stays separate.',tiers:[
 {quantity:10,price:800,remarks:'1 pair 2 glasses in a gift box'},
 {quantity:10,price:630,remarks:'1 pair 2 glasses in single gift box combined with paper sleeve'},
]}
test('a single tier remark appears with the description, alongside any product remark', () => {
  const [tier] = remarkedItem.tiers
  const item = { ...remarkedItem, tiers: [tier] }
  const tree = QuotePDF({ quote, items: [item] })
  const description = nodes(tree).find(node => {
    const content = texts(node)
    return content.includes(item.product_description) && content.includes(tier.remarks) && !content.includes('10 pair')
  })
  assert.ok(description)
  assert.deepEqual(texts(description), [item.product_description, item.item_remarks, tier.remarks])
  assert.equal(texts(tree).filter(value => value === tier.remarks).length, 1)
  const priceGroup = nodes(tree).find(node => node.props?.wrap === false && texts(node)[0] === '10 pair')
  assert.deepEqual(texts(priceGroup), ['10 pair', '800.00', '8,000.00'])
})
test('each tier remark shares a group with its own quantity, price and amount',()=>{
 const tree=QuotePDF({quote,items:[remarkedItem]})
 for(const [remark,price,amount]of [[remarkedItem.tiers[0].remarks,'800.00','8,000.00'],[remarkedItem.tiers[1].remarks,'630.00','6,300.00']]){
  const group=nodes(tree).find(n=>n.props?.wrap===false && texts(n).includes(remark) && !texts(n).includes(remark===remarkedItem.tiers[0].remarks?remarkedItem.tiers[1].remarks:remarkedItem.tiers[0].remarks))
  assert.ok(group,'Each remark has a dedicated tier group')
  assert.deepEqual(texts(group),['10 pair',price,amount,remark])
 }
 assert.ok(texts(tree).includes(remarkedItem.item_remarks))
})
test('blank tier remarks add no remark text, and quote notes stay separate',()=>{
 const tree=QuotePDF({quote:{...quote,notes:'Quote-wide delivery note'},items:[{...remarkedItem,tiers:[{quantity:10,price:800},{quantity:20,price:700,remarks:'  \n '}]}]})
 assert.ok(texts(tree).includes('20 pair'));assert.ok(texts(tree).includes('14,000.00'))
 assert.ok(texts(tree).includes('Quote-wide delivery note'))
 assert.ok(!texts(tree).includes('  \n '))
})
test('Chinese tier remarks select the existing Chinese fallback font',()=>{
 const remark='每對兩個玻璃杯，附禮盒'
 const node=nodes(QuotePDF({quote,items:[{...remarkedItem,tiers:[{quantity:10,price:800,remarks:remark}]}]})).find(n=>n.type===Text&&texts(n)[0]===remark)
 assert.ok(node);assert.ok(node.props.style.some(s=>s?.fontFamily==='Noto Sans TC'))
})
test('Chinese table text has invisible break opportunities without changing words or punctuation', () => {
  const description = '可用於展示、包裝及零售。'
  const itemRemark = '需要預留2個樣板作測試（包括印字測試）。\n請另備2-3個後補。'
  const tierRemark = '單面UV打印公司標誌及獨立名字。'
  const item = {
    ...remarkedItem,
    product_description: description,
    item_remarks: itemRemark,
    tiers: [{ quantity: 300, price: 40, remarks: tierRemark }],
  }
  const tree = QuotePDF({ quote, items: [item] })
  for (const value of [description, itemRemark, tierRemark]) {
    const node = nodes(tree).find(node => node.type === Text && texts(node)[0] === value)
    assert.ok(node)
    const breaks = node.props.children.filter(child => typeof child !== 'string')
    assert.ok(breaks.length > 0)
    assert.ok(breaks.every(child => child.props.children === ' ' && child.props.style.fontSize < 0.1))
  }
  for (const value of ['300 pair', '40.00', '12,000.00']) assert.ok(texts(tree).includes(value))
})
test('real PDF renderer wraps multiline and long tier remarks across a multipage quote',async()=>{
 const fixtures=Array.from({length:8},(_,i)=>({...remarkedItem,product_name:`Tier remark layout sample ${i+1}`,tiers:[remarkedItem.tiers[0],{...remarkedItem.tiers[1],remarks:remarkedItem.tiers[1].remarks+'\n'+ 'Packaging and customization details must remain attached to this price tier. '.repeat(3)}]}))
 const buffer=await renderToBuffer(React.createElement(QuotePDF,{quote,items:fixtures,includeTotal:true}))
 assert.equal(buffer.subarray(0,5).toString(),'%PDF-');assert.ok(buffer.length>1000)
 if(process.env.QUOTE_TIER_REMARKS_EVIDENCE)await writeFile(process.env.QUOTE_TIER_REMARKS_EVIDENCE,buffer)
})

test('quote PDF keeps product text and excludes legacy catalogue category metadata',()=>{
 const item={product_name:'Crystocraft Range sample',product_description:'Original product description',product_category:'Figurine Gifts',product_collection:'range_products',product_unit:'pair',tiers:[{quantity:10,price:20,remarks:'Original tier remark'}]}
 const output=texts(QuotePDF({quote,items:[item]}))
 for(const value of [item.product_name,item.product_description,'10 pair','20.00','200.00','Original tier remark'])assert.ok(output.includes(value),value)
 assert.ok(!output.includes('Figurine Gifts'))
 assert.equal(item.product_category,'Figurine Gifts','Export must not mutate the saved snapshot')
})

test('two colours of one Corporate Gift render separately and sum independently',async()=>{
  const gift={product_id:'gift',product_name:'Bottle',unit_cost_hkd:12345}
  const items=[{...gift,gift_variation:'Navy',tiers:[{quantity:100,price:4}]},
               {...gift,gift_variation:'White',tiers:[{quantity:50,price:5}]}]
  const props={quote,items,includeTotal:true}
  const output=texts(QuotePDF(props))
  for(const value of ['Bottle — Navy','Bottle — White','400.00','250.00','650.00'])assert.ok(output.includes(value),value)
  assert.ok(!output.join('').includes('12345'))
  const bytes=await renderToBuffer(React.createElement(QuotePDF,props))
  assert.ok(bytes.length>1000)
  if(process.env.GIFT_QA)await writeFile(join(process.env.GIFT_QA,'quote.pdf'),bytes)
})

test('Range PDF keeps the SKU, prints plating and crystal once and preserves unique details', () => {
  const item = {
    product_collection: 'range_products', product_variant_sku: 'D0026-001-CRE',
    product_name: 'Swan · D0026-001-CRE · Chrome · Ruby',
    product_description: 'Bohemia · Chrome · Chrome · Ruby', tiers: [{ quantity: 24, price: 5 }],
  }
  const output = row => texts(QuotePDF({ quote, items: [row] }))
  const values = output(item)
  assert.ok(values.includes('Swan · D0026-001-CRE'))
  assert.ok(values.includes('Bohemia · Chrome · Ruby'))
  for (const label of ['Chrome','Ruby']) assert.equal(values.join(' ').split(label).length, 2)
  assert.ok(output({...item, product_description:'Gift box'}).includes(item.product_name))
  assert.ok(output({...item, product_collection:'products'}).includes(item.product_name))
})

test('alternative PDF shows both designs, omits pending totals and counts only the chosen price',async()=>{
  const base={product_name:'Bag',product_id:'bag',gift_choice:'option',tiers:[{quantity:100,price:84}]}
  const print={...base,gift_options:{pattern:{label:'Printed',cost:98765},packaging:{label:'Box'}},tiers:[{quantity:100,price:98}]}
  const output=choice=>texts(QuotePDF({quote,items:[base,{...print,gift_choice:choice}],includeTotal:true}))
  assert.equal(output('option').filter(x=>x==='9,800.00').length,1)
  const selected=output('selected')
  assert.equal(selected.filter(x=>x==='9,800.00').length,2)
  assert.match(selected.join(' '),/B Selected Printed Box/)
  assert.match(selected.join(' '),/OPTION B +· +100 pcs/)
  assert.match(output('option').join(' '),/Please choose one option/)
  assert.ok(!output('option').includes('TOTAL (HKD)'))
  assert.doesNotMatch(selected.join(' '),/98765|18,200/)
  const buffer=await renderToBuffer(React.createElement(QuotePDF,{quote,items:[base,{...print,gift_choice:'selected'}],includeTotal:true}))
  assert.equal(buffer.subarray(0,5).toString(),'%PDF-')
})

test('grouped gifts compare tiers and keep each option and ordinary line distinct',async()=>{
  const base={product_name:'Navy pouch',product_description:'Shared specifications',product_id:'bag',
    product_collection:'products',gift_choice:'option',unit_cost_hkd:99123,
    tiers:[{quantity:100,price:84},{quantity:500,price:80,remarks:'Plain bulk packing'}]}
  const stars={...base,gift_choice:'selected',gift_variation:'Limited edition',item_remarks:'Foil print',
    gift_options:{pattern:{label:'Stars',cost:87654},packaging:{label:'Gift box'},colour:{label:'Navy'}},
    tiers:[{quantity:100,price:98},{quantity:500,price:94,remarks:'Bulk discount'}]}
  const delivery={is_custom:true,product_name:'Delivery',tiers:[{quantity:1,price:200}]}
  const second={...base,product_id:'other',product_name:'Tote',product_description:'Canvas',gift_choice:'selected',gift_variation:'Stripes'}
  const props={quote,items:[base,delivery,stars,second],includeTotal:true}
  const copy=structuredClone(props)
  const output=texts(QuotePDF(props))
  for(const label of ['Navy pouch','Shared specifications','Delivery','Tote','PATTERN','PACKAGING','COLOUR',
    'Plain bulk packing','Bulk discount','47,000.00','18,400.00','Stripes']){
    assert.equal(output.filter(t=>t===label).length,label==='Plain bulk packing'?2:1,label)
  }
  assert.match(output.join(' '),/Stars Gift box Navy Limited edition\s+Foil print/)
  assert.doesNotMatch(output.join(' '),/99123|87654/)
  assert.equal(output.filter(t=>t==='Selected').length,2)
  assert.ok(!texts(QuotePDF({...props,includeTotal:false})).includes('TOTAL (HKD)'))
  assert.ok((await renderToBuffer(React.createElement(QuotePDF,props))).length>1000)
  assert.deepEqual(props,copy)
})

test('long alternative lists continue past Z without dropping tiers',async()=>{
  const items=Array.from({length:27},(_,i)=>({product_id:'gift',product_name:'Bottle',
    gift_choice:i===26?'selected':'option',gift_variation:'Pattern '+(i+1),
    tiers:Array.from({length:i===26?7:1},(_,k)=>({quantity:(k+1)*100,price:12-k}))}))
  const props={quote,items,includeTotal:true}
  const output=texts(QuotePDF(props))
  assert.ok(output.includes('Z'))
  assert.ok(output.includes('AA'))
  assert.ok(output.includes('700 pcs'))
  assert.equal(output.filter(t=>t==='1,200.00').length,28)
  assert.ok((await renderToBuffer(React.createElement(QuotePDF,props))).length>1000)
})

import { trackerOptions } from './linked-tracker-fixture.mjs'

test('two linked listings export one tracker comparison and only the selected total', async () => {
  const props = { quote, items: trackerOptions(), includeTotal: true }
  const values = texts(QuotePDF(props))
  for (const value of ['Demo tracker','With PU holder','Tracker only','300 pcs','500 pcs','1000 pcs','58.00','55.00','52.00','40.00'])
    assert.ok(values.includes(value), value)
  assert.equal(values.filter(v => v === '12,000.00').length, 2)
  assert.match(values.join(' '), /OPTION B +· +300 pcs/)
  assert.doesNotMatch(values.join(' '), /98765|private-supplier-ref|29,400|Kit listing|Device listing/)
  const bytes = await renderToBuffer(React.createElement(QuotePDF, props))
  assert.equal(bytes.subarray(0,5).toString(), '%PDF-')
  if (process.env.GIFT_QA) await writeFile(join(process.env.GIFT_QA,'tracker.pdf'), bytes)
})

test('PDF refuses a zero even on the second quantity of a Corporate Gift',()=>{
  const item={product_id:'folio',product_name:'Folio',tiers:[{quantity:300,price:100},{quantity:500,price:0}]}
  assert.throws(()=>QuotePDF({quote,items:[item]}),/Price required for Folio, tier 2/)
})
