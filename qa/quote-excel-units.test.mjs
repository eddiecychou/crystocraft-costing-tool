import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import ExcelJS from 'exceljs'

const require = createRequire(import.meta.url)
const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://quote.test' })
for (const key of ['window','document','HTMLElement','MouseEvent']) globalThis[key] = dom.window[key]
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true})
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { createRoot } = await import('react-dom/client')
const originalFetch = globalThis.fetch
const originalCreate = URL.createObjectURL, originalRevoke = URL.revokeObjectURL
let scratch, QuoteExport, downloaded, filename
before(async () => {
  scratch = await mkdtemp(join(tmpdir(),'oc-quote-excel-'))
  await build({
    entryPoints:[fileURLToPath(new URL('../src/components/QuoteExport.jsx',import.meta.url))],
    outfile:join(scratch,'export.mjs'),bundle:true,platform:'node',format:'esm',jsx:'automatic',
    plugins:[{name:'offline-excel-boundaries',setup(b){
      b.onResolve({filter:/^(react(?:\/.*)?|exceljs|lucide-react)$/},a=>({path:require.resolve(a.path),external:true}))
      b.onResolve({filter:/^(firebase\/firestore|.*\/firebase|.*\/QuotePDF)$/},a=>({path:a.path,namespace:'mock'}))
      b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const db={};export const doc=()=>{};export const getDoc=()=>{throw Error("Unexpected database read")};export const updateDoc=()=>{throw Error("Export must not write")};export default ()=>null',loader:'js'}))
      b.onResolve({filter:/\.png$/},a=>({path:resolve(a.resolveDir,a.path),namespace:'asset'}))
      b.onLoad({filter:/.*/,namespace:'asset'},()=>({contents:'export default "offline-logo"',loader:'js'}))
    }}],
  })
  QuoteExport=(await import(pathToFileURL(join(scratch,'export.mjs')))).default
  globalThis.fetch=async()=>{throw Error('Offline: no network in workbook tests')}
  URL.createObjectURL=blob=>{downloaded=blob;return 'blob:quote-test'}
  URL.revokeObjectURL=()=>{}
  dom.window.HTMLAnchorElement.prototype.click=function(){filename=this.download}
})
after(async()=>{globalThis.fetch=originalFetch;URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke;dom.window.close();await rm(scratch,{recursive:true,force:true})})
async function exportWorkbook(items, overrides={}){
  downloaded=null
  const host=document.createElement('div');document.body.append(host)
  const root=createRoot(host)
  try {
    await act(async()=>root.render(React.createElement(QuoteExport,{quote:{client_name:'Unit regression',quote_currency:'HKD',quote_date:'2026-10-15',...overrides},items,onClose(){}})))
    const button=[...host.querySelectorAll('button')].find(x=>x.textContent.includes('Download Excel'))
    assert.ok(button,'Actual Excel download button exists')
    await act(async()=>{
      button.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}))
      for(let i=0;i<100&&!downloaded;i++)await new Promise(r=>setTimeout(r,10))
    })
    assert.ok(downloaded,'Actual exporter produced its download')
    const bytes=Buffer.from(await downloaded.arrayBuffer())
    const wb=new ExcelJS.Workbook();await wb.xlsx.load(bytes)
    return {wb,ws:wb.getWorksheet('Quotation'),bytes}
  }finally{await act(async()=>root.unmount());host.remove()}
}
const units=['pcs','set','pair','box','kg','g','m']
test('actual Excel download preserves every selected unit and numeric quantity',async()=>{
  const items=units.map((unit,i)=>({product_name:`Unit ${unit}`,product_unit:unit,is_custom:i%2===0,tiers:[{quantity:80+i,price:90+i}]}))
  const {ws,bytes}=await exportWorkbook(items)
  for(const [i,unit]of units.entries()){
    assert.equal(ws.getCell(`E${9+i}`).value,80+i)
    assert.equal(ws.getCell(`E${9+i}`).numFmt,`General" ${unit}"`)
    assert.equal(ws.getCell(`F${9+i}`).value,90+i)
    assert.equal(ws.getCell(`F${9+i}`).numFmt,'#,##0.00')
  }
  assert.equal(ws.getCell('E8').value,'QTY');assert.equal(ws.getCell('F8').value,'UNIT PRICE (HKD)')
  assert.equal(ws.columnCount,7);assert.equal(ws.pageSetup.orientation,'portrait')
  assert.match(filename,/\.xlsx$/)
  if(process.env.QUOTE_EXCEL_EVIDENCE)await writeFile(process.env.QUOTE_EXCEL_EVIDENCE,bytes)
})
test('all tiers retain the selected unit, decimals, zero and usable arithmetic',async()=>{
  const {ws}=await exportWorkbook([{product_name:'Weight',product_unit:'kg',tiers:[{quantity:1.25,price:20},{quantity:0,price:18},{quantity:10000,price:15}]}])
  for(const [i,qty]of [1.25,0,10000].entries()){
    assert.equal(ws.getCell(`E${9+i}`).value,qty)
    assert.equal(ws.getCell(`E${9+i}`).numFmt,'General" kg"')
  }
  assert.equal(ws.getCell('E9').value*ws.getCell('F9').value,25)
  assert.equal(ws.getCell('E11').value*ws.getCell('F11').value,150000)
})
test('older lines without a unit use pcs without changing stored quantities or prices',async()=>{
  const {ws}=await exportWorkbook([{product_name:'Legacy',tiers:[{quantity:80,price_hkd:90}]},{product_name:'Empty unit',product_unit:'',tiers:[{quantity:20,price:5}]}])
  assert.equal(ws.getCell('E9').value,80);assert.equal(ws.getCell('F9').value,90)
  assert.equal(ws.getCell('E9').numFmt,'General" pcs"');assert.equal(ws.getCell('E10').numFmt,'General" pcs"')
})

const tierRemarks=[
 '1 pair 2 glasses in a gift box',
 '1 pair 2 glasses in single gift box combined with paper sleeve',
]
test('actual Excel download places each tier remark on the matching quantity/price row',async()=>{
 const {ws,bytes}=await exportWorkbook([
  {product_name:'Crystal Spinning Glass Bordeaux Edition',product_unit:'pair',tiers:[{quantity:10,price:800,remarks:tierRemarks[0]},{quantity:10,price:630,remarks:tierRemarks[1]}]},
  {product_name:'Second product',product_unit:'set',tiers:[{quantity:20,price:12,remarks:'Second product tier'}]},
 ])
 assert.equal(ws.getCell('G8').value,'TIER REMARKS')
 for(const[i,price]of [800,630,12].entries()){
  assert.equal(ws.getCell(`G${9+i}`).value,[...tierRemarks,'Second product tier'][i])
  assert.equal(ws.getCell(`E${9+i}`).value,[10,10,20][i]);assert.equal(ws.getCell(`F${9+i}`).value,price)
  assert.equal(ws.getCell(`G${9+i}`).alignment.wrapText,true)
  assert.equal(ws.getCell(`G${9+i}`).isMerged,false)
 }
 assert.equal(ws.getCell('C10').master.address,'C9')
 assert.equal(ws.getCell('E9').value*ws.getCell('F9').value,8000)
 if(process.env.QUOTE_EXCEL_TIER_EVIDENCE)await writeFile(process.env.QUOTE_EXCEL_TIER_EVIDENCE,bytes)
})
test('multiline, long and Chinese remarks retain text and have room to wrap',async()=>{
 const remark='First packaging note\n'+ 'Packaging and customization details for this tier. '.repeat(12)+'\n每對兩個玻璃杯，附禮盒'
 const {ws}=await exportWorkbook([{product_name:'Long remark',product_unit:'pair',tiers:[{quantity:10,price:800,remarks:remark},{quantity:20,price:700,remarks:'=literal text, never an Excel formula'}]}])
 assert.equal(ws.getCell('G9').value,remark)
 assert.ok(ws.getRow(9).height>180)
 assert.equal(ws.getCell('G10').value,'=literal text, never an Excel formula')
 assert.equal(ws.getCell('G10').type,ExcelJS.ValueType.String)
 assert.equal(ws.getCell('F10').value,700)
 const chinese='每對兩個玻璃杯，附禮盒'.repeat(25)
 const {ws:zh}=await exportWorkbook([{product_name:'Chinese remark',tiers:[{quantity:10,price:800,remarks:chinese},{quantity:20,price:700}]}])
 assert.equal(zh.getCell('G9').value,chinese)
 assert.ok(zh.getRow(9).height>180,'Wide Chinese characters need additional row height')
})
test('missing and whitespace-only tier remarks leave blank cells without changing numbers',async()=>{
 const {ws}=await exportWorkbook([{product_name:'Blank remarks',tiers:[{quantity:80,price:90},{quantity:100,price:85,remarks:'  \n  '}]}])
 assert.equal(ws.getCell('G9').value,'');assert.equal(ws.getCell('G10').value,'')
 assert.equal(ws.getCell('E9').value,80);assert.equal(ws.getCell('F10').value,85)
 assert.equal(ws.getCell('E9').numFmt,'General" pcs"')
})

test('quote Excel keeps product text and excludes legacy catalogue category metadata',async()=>{
 const item={product_name:'Crystocraft Range sample',product_description:'Original product description',product_category:'Figurine Gifts',product_collection:'range_products',product_unit:'pair',tiers:[{quantity:10,price:20,remarks:'Original tier remark'}]}
 const {ws}=await exportWorkbook([item])
 assert.equal(ws.getCell('C9').value,item.product_name);assert.equal(ws.getCell('D9').value,item.product_description)
 assert.equal(ws.getCell('E9').value,10);assert.equal(ws.getCell('E9').numFmt,'General" pair"');assert.equal(ws.getCell('F9').value,20);assert.equal(ws.getCell('G9').value,'Original tier remark')
 assert.doesNotMatch(JSON.stringify(ws.model),/Figurine Gifts/)
 assert.equal(item.product_category,'Figurine Gifts')
})

test('separate gift colours keep their own quote workbook rows',async()=>{
  const gift={product_id:'gift',product_name:'Bottle',unit_cost_hkd:12345}
  const {ws,bytes}=await exportWorkbook([{...gift,gift_variation:'Navy',tiers:[{quantity:100,price:4}]},
                                         {...gift,gift_variation:'White',tiers:[{quantity:50,price:5}]}])
  assert.deepEqual(['C9','E9','F9','C10','E10','F10'].map(cell=>ws.getCell(cell).value),
    ['Bottle — Navy',100,4,'Bottle — White',50,5])
  if(process.env.GIFT_QA)await writeFile(join(process.env.GIFT_QA,'quote.xlsx'),bytes)
})

const gift = {product_id:'gift',product_name:'Pencil case',product_description:'Soft PU',
  unit_cost_hkd:98123,gift_choice:'option',product_unit:'pcs'}
const option = (pattern,packaging,price)=>({...gift,
  gift_options:{pattern:{label:pattern,cost:98765},packaging:{label:packaging},colour:{label:'Navy'}},
  tiers:[{quantity:100,price},{quantity:500,price:price-4}]})
const alternatives = [option('Plain','No box',84),option('Stars','No box',90),option('Stars','Gift box',98)]
const selected = [...alternatives.slice(0,2),{...alternatives[2],gift_choice:'selected'}]
const cells = (ws,...addresses)=>addresses.map(c=>ws.getCell(c).value)

test('grouped gift export shows tiers, selection and first-tier total without private fields',async()=>{
  const {ws,bytes}=await exportWorkbook(selected,{show_total:true})
  assert.deepEqual(cells(ws,'A10','B10','C10','D10','E10','F10','G10'),
    ['OPTION','PATTERN','PACKAGING','COLOUR','QTY','UNIT PRICE (HKD)','AMOUNT (HKD)'])
  assert.deepEqual(cells(ws,'A11','A13','A15','B15','C15','D15'),['A','B','C\nSelected','Stars','Gift box','Navy'])
  assert.equal(ws.getCell('A15').fill.fgColor.argb,'FFE6F5ED')
  assert.equal(ws.getCell('F15').font.bold,true)
  assert.ok(!ws.getCell('F16').font.bold)
  assert.deepEqual(cells(ws,'E15','F15','E16','F16'),[100,98,500,94])
  assert.equal(ws.getCell('E15').numFmt,'General" pcs"')
  assert.deepEqual(cells(ws,'G15','G16','G18'),[
    {formula:'E15*F15',result:9800},{formula:'E16*F16',result:47000},{formula:'G15',result:9800}])
  assert.match(ws.getCell('A18').value,/OPTION C +· +100 pcs/)
  assert.equal(ws.getCell('G18').numFmt,'#,##0.00')
  assert.doesNotMatch(JSON.stringify(ws.getSheetValues()),/98123|98765/)
  if(process.env.GIFT_QA)await writeFile(join(process.env.GIFT_QA,'tiers.xlsx'),bytes)
})

test('pending, conflicting and disabled selections never give a combined total',async()=>{
  for (const [items,show_total] of [[alternatives,true],[selected,false],
    [[{...selected[0],gift_choice:'selected'},...selected.slice(1)],true]]) {
    const {ws}=await exportWorkbook(items,{show_total})
    assert.doesNotMatch(JSON.stringify(ws.getSheetValues()),/TOTAL \(HKD\)/)
    if(show_total)assert.match(ws.getCell('A9').value,/choose one option/)
  }
})

test('mixed quote counts ordinary products once and keeps remarks beside their tiers',async()=>{
  const other={product_name:'Delivery',is_custom:true,tiers:[{quantity:1,price:200,remarks:'=literal'}]}
  const {ws}=await exportWorkbook([selected[0],other,...selected.slice(1)],{show_total:true})
  assert.equal(ws.getCell('B19').value,'Delivery')
  assert.equal(ws.getCell('A20').value,'=literal')
  assert.equal(ws.getCell('A20').type,ExcelJS.ValueType.String)
  assert.deepEqual(ws.getCell('G22').value,{formula:'G15+G19',result:10000})
})

test('shared photo fetches once and preserves aspect, unit precision, notes and formulas after reload',async()=>{
  const savedFetch=globalThis.fetch, savedImage=globalThis.Image
  const logo=await readFile(new URL('../src/assets/logo.png',import.meta.url))
  const image=process.env.QUOTE_SAMPLE_IMAGE
    ? Buffer.from((await readFile(process.env.QUOTE_SAMPLE_IMAGE,'utf8')).split(',')[1],'base64') : logo
  let requests=0
  globalThis.Image=class {
    async decode(){this.naturalWidth=image.readUInt32BE(16);this.naturalHeight=image.readUInt32BE(20)}
  }
  globalThis.fetch=async url=>{
    if(url==='offline-logo')return new Response(logo)
    requests++
    assert.equal(url,'/api/brand-gallery-media?company=example&asset=case')
    return new Response(image)
  }
  try {
    const items=selected.map(item=>({...item,hero_image:'/api/brand-gallery-media?company=example&asset=case',
      product_name:'PU Top-Opening Pencil Case',product_description:'Soft PU with zip closure. Size 20 × 8 × 5 cm.'}))
    const {ws,bytes}=await exportWorkbook(items,{client_name:'Example Gifts Ltd (sample only)',contact_name:'Alex Chan',contact_email:'alex@example.com',show_total:true})
    assert.equal(requests,1)
    assert.equal(ws.getImages().length,2)
    const {width,height}=ws.getImages()[1].range.ext
    assert.ok(Math.abs(width/height-image.readUInt32BE(16)/image.readUInt32BE(20))<0.01)
    assert.match(ws.getCell('B8').value,/PU Top-Opening Pencil Case/)
    assert.equal(ws.getCell('G18').result,9800)
    if(process.env.GIFT_QA)await writeFile(join(process.env.GIFT_QA,'Comparison.xlsx'),bytes)
  } finally {
    globalThis.Image=savedImage
    globalThis.fetch=savedFetch
  }
})

test('multiple groups use their own letters, price precision and first tier with separate notes',async()=>{
  const bag={product_id:'bag',product_name:'Canvas tote bag',gift_choice:'selected',gift_variation:'Sage green',
    product_unit:'set',tiers:[{quantity:'200',price:'49.125',remarks:'Signed gift card'},{quantity:500,price:45}]}
  const {ws}=await exportWorkbook([...selected,bag,{...bag,gift_variation:'White',gift_choice:'option'}],{show_total:true})
  assert.equal(ws.getCell('A21').value,'A\nSelected')
  assert.equal(ws.getCell('B21').value,'Sage green')
  assert.equal(ws.getCell('E21').numFmt,'General" set"')
  assert.equal(ws.getCell('F21').value,49.125)
  assert.equal(ws.getCell('A22').value,'Signed gift card')
  assert.equal(ws.getCell('G23').result,22500)
  assert.deepEqual(ws.getCell('G28').value,{formula:'G15+G21',result:19625})
})

test('large groups repeat headers across print breaks and preserve all options',async()=>{
  const items=Array.from({length:27},(_,i)=>({...selected[0],gift_variation:'Sample '+i,gift_choice:i===26?'selected':'option'}))
  const {ws,bytes}=await exportWorkbook(items,{show_total:true})
  const values=ws.getSheetValues().flat()
  assert.ok(values.filter(v=>v==='OPTION').length>1)
  assert.ok(values.includes('AA\nSelected'))
  assert.ok(values.includes('Sample 26'))
  assert.equal(values.filter(v=>v==='TOTAL (HKD)').length,1)
  if(process.env.GIFT_QA)await writeFile(join(process.env.GIFT_QA,'multi.xlsx'),bytes)
})

import { trackerOptions } from './linked-tracker-fixture.mjs'

test('linked tracker workbook uses the chosen record and excludes internal BOM costs', async () => {
  const { ws, bytes } = await exportWorkbook(trackerOptions(), { show_total:true })
  const output = JSON.stringify(ws.getSheetValues())
  for (const label of ['Demo tracker','With PU holder','Tracker only','Selected']) assert.ok(output.includes(label), label)
  assert.doesNotMatch(output, /98765|private-supplier-ref|Kit listing|Device listing/)
  assert.deepEqual(cells(ws,'E11','F11','E12','F12','E13','F13','E14','F14'), [300,58,500,55,1000,52,300,40])
  assert.deepEqual(ws.getCell('G16').value, {formula:'G14',result:12000})
  if (process.env.GIFT_QA) await writeFile(join(process.env.GIFT_QA,'tracker.xlsx'), bytes)
})

test('the export dialog prevents preview, PDF and Excel for unpriced gifts',async()=>{
  const host=document.createElement('div')
  const root=createRoot(host)
  const item={product_id:'folio',product_name:'Folio',tiers:[{quantity:100,price:0}]}
  try {
    await act(async()=>root.render(React.createElement(QuoteExport,{quote:{},items:[item]})))
    assert.match(host.textContent,/Price required for Folio/)
    assert.doesNotMatch(host.textContent,/Download|Preview/)
  } finally {await act(async()=>root.unmount())}
})
