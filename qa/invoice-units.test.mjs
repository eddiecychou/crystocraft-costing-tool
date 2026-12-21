import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,basename} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
import {JSDOM} from 'jsdom'
import React,{act} from 'react'
import ExcelJS from 'exceljs'
import {customerOcDocument} from '../netlify/functions/lib/customerOcInvoices.js'
import {orderSi} from '../src/shippingModel.js'
import {quoteItemToOrderLine} from '../src/rangeQuote.js'
import { documentIssuerContact, hongKongDocumentIssuer } from '../src/domain/documentIssuer.js'

test('Hong Kong issuer revisions use the issue date and retain the legacy fallback', () => {
  const original = hongKongDocumentIssuer()
  const future = {
    ...original,
    effectiveFrom: '2030-04-01',
    address: 'Fictional future address',
  }
  const revisions = [future, original]
  for (const issuedOn of [null, '', 'unknown', '2030-02-30', '2030-03-31', '2030-03-31T15:59:59Z']) {
    assert.equal(hongKongDocumentIssuer(issuedOn, revisions), original)
  }
  for (const issuedOn of ['2030-04-01', '2030-03-31T16:00:00Z', new Date('2030-04-01T00:00:00+08:00')]) {
    assert.equal(hongKongDocumentIssuer(issuedOn, revisions), future)
  }
  assert.equal(original.name, 'United Art Metals Factory Limited')
  assert.equal(documentIssuerContact(original), 'WhatsApp: +852 4608 3219   |   Email: sales@uart.com.hk')
  assert.equal(documentIssuerContact(original, ' | '), 'WhatsApp: +852 4608 3219 | Email: sales@uart.com.hk')
})
const require=createRequire(import.meta.url),rootDir=fileURLToPath(new URL('../',import.meta.url))
const dom=new JSDOM('<!doctype html><body></body>',{url:'http://invoice.test'})
for(const k of ['window','document','HTMLElement','MouseEvent'])globalThis[k]=dom.window[k]
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true})
globalThis.IS_REACT_ACT_ENVIRONMENT=true
const {createRoot}=await import('react-dom/client')
const {Simulate}=await import('react-dom/test-utils')
let scratch,pages,downloaded,downloadName,printed=0
const originalCreate=URL.createObjectURL,originalRevoke=URL.revokeObjectURL
const units=['pcs','set','pair','box','kg','g','m']
const fixture={order:{customer_id:'qa-customer',customer_name:'QA invoice units',erp_so_no:'SO-QA',erp_si_no:'SI-QA',uc_no:'UC-QA',currency:'HKD',status:'confirmed',order_date:'2026-10-15',discount_amount:10},lines:[
 ...units.map((unit,i)=>({id:`line${i}`,line_no:i+1,item_code:`QA-${i}`,description:`Unit ${unit}`,qty_ordered:i===4?1.25:80+i,unit,unit_price:10,line_type:'ad_hoc',supplier_name:'PRIVATE-SUPPLIER',unit_cost_hkd:999})),
 {id:'legacy',line_no:8,item_code:'LEGACY',description:'Legacy default',qty_ordered:25,unit_price:2},
 {id:'freight',line_no:9,item_code:'FREIGHT',description:'Freight',qty_ordered:null,unit_price:30,line_type:'charge'},
]}
globalThis.__invoiceFixture=fixture
const stubs={
 documentVoids:`export async function documentVoidAction(action, body) {
   const f = globalThis.__invoiceFixture;
   if (action === 'pi_status') return {current: {no:f.order.erp_so_no, revision:f.order.pi_revision??0},version:'fixture',history:f.piVoids||[]};
   if (action === 'void_pi') {
     const entry = {...body.target, reason: body.reason};
     f.piVoids = [...(f.piVoids||[]), entry];
     return {void:entry};
   }
   if (action === 'si_status') return {status:body.no===f.voidedSi?'void':'issued'};
   throw Error('Unexpected fictional document request');
 }`,
 firebase:'export const authedUser=async()=>null;export const db={},storage={};export const authHeader=async()=>{throw Error("No live requests")}',
 firestore:`const f=()=>globalThis.__invoiceFixture;export const doc=(...a)=>Object.assign(a,{id:typeof a.at(-1)==='string'?a.at(-1):'qa-new-line'});export const collection=(...a)=>a;export const query=(...a)=>a;export const orderBy=()=>{};export const where=()=>{};
 export {getDocs as getDocsFromServer};export const getDoc=async p=>({id:'qa-order',exists:()=>p.includes('orders')&&!f().missingOrder,data:()=>f().order});
 export const getDocFromServer=async p=>{const snap=await getDoc(p);const value=f().serverOrders?.length?f().serverOrders.shift():snap.data();return{...snap,data:()=>value}};
 export const getDocs=async p=>{const lines=JSON.stringify(p).includes('"orders"');if(lines&&f().orderLineReads!=null)f().orderLineReads++;return {docs:lines?f().lines.map(l=>({id:l.id,ref:l.id,data:()=>l})):[]}};
 const fail=()=>{throw Error('Forbidden database write')};export {fail as addDoc,fail as deleteDoc,fail as runTransaction};
 export const onSnapshot=()=>()=>{};export const serverTimestamp=()=> 'QA timestamp';
 export const updateDoc=async(p,data)=>{if(!f().allowSave)fail();f().writes.push(structuredClone(data));f().order={...f().order,...data}};
 export const writeBatch=()=>{const headers=[];return{
   update(p,data){if(!f().allowSave)fail();headers.push(structuredClone(data))},
   set(){if(!f().allowSave)fail()},delete:fail,
   commit:async()=>{for(const data of headers){f().writes.push(data);f().order={...f().order,...data}}}
 }};`,
 customer:'export const loadCustomers=async()=>[];export const useCustomers=()=>({customers:[]});export const primaryContact=()=>null;export const contactAddress=()=>"";export const saveCustomer=async()=>{throw Error("No customer creation")}',
 bankAccounts:`export {accountForCurrency,formatBankDetails} from 'real-bank-helpers'
 export async function listBankAccounts(opts){
   const f=globalThis.__invoiceFixture
   if(f.bankError) throw Error('Unavailable')
   return f.banks?.(opts) || []
 }`,
 criticalComponents:'export const buildProductIndex=()=>({});export const matchProductCode=()=>null',
 customerOrderHistoryApi:'export const myOcInvoiceDetail=(id,no)=>globalThis.__customerInvoice(id,no); export const myInvoiceDetail=async code=>({header:{code,amount:code==="RETURN"?-10:code==="ADJUSTED"?8:10,currency:"USD",status:code==="VOID"?"VOID":"CONFIRMED"},lines:[{item_code:"ERP",description:"Historical unit unavailable",qty:code==="RETURN"?-5:5,unit_price:2,amount:code==="RETURN"?-10:10}]})',
 router:`import React from 'react';export const useParams=()=>globalThis.__invoiceParams;export const useNavigate=()=>to=>globalThis.__invoiceFixture.destination=to;export const useSearchParams=()=>[new URLSearchParams(globalThis.__invoiceParams.search)];export const Link=({to,children,...props})=>React.createElement('a',{href:to,...props},children)`,
 CustomerAccounts:'export const CustomerPicker=()=>null',
 erpApi:'export const erpLines=async()=>({rows:[]});export const erpLookup=async()=>[]',
 ContactPicker:'export default ()=>null',ConfirmDialog:'export default ()=>null',LineImagePicker:'export default ()=>null',
 PackingListEditor:'export default ()=>null',FreightComparison:'export default ()=>null',OrderStockIssue:'export default ()=>null',OrderInventoryIssue:'export default ()=>null',
 crystals:'export const crystalInventory={}',packaging:'export const packagingInventory={}',orderStock:'export const metalOrderConfig={}',
 orderStockStatus:'export const orderStockStatus=()=>null;export const stockStatusDetail=()=>"";export const STOCK_STATUS_LABEL={},STOCK_STATUS_STYLE={}',
 erpSoImport:'const fail=()=>{throw Error("No ERP requests")};export{fail as fetchErpSoLines,fail as diffLines,fail as adoptErpLineUnits}',
 ucRegistry:'export const allocateInvoice=async()=>{throw Error("No invoice allocation")};export const allocateOrderUc=async()=>{throw Error("No UC allocation")};export const updateUcInvoice=async()=>{throw Error("No UC changes")};export const upsertInvoice=async data=>globalThis.__invoiceFixture.accountingWrite=data;export const UC_SOURCES=["Wholesale"],UC_CURRENCIES=["HKD"],ucSource=s=>s||"";export const useUcList=()=>({rows:globalThis.__invoiceFixture.registry||[],loading:false});export const listUc=async()=>[],listAppInvoices=async()=>[],createUcInvoice=allocateInvoice',
 storage:'export const ref=()=>{};export const uploadBytes=async()=>{throw Error("No uploads")};export const getDownloadURL=async()=>{throw Error("No uploads")}',
}
before(async()=>{
 scratch=await mkdtemp(join(tmpdir(),'oc-invoice-units-'))
 await build({stdin:{contents:`export {default as pi} from './src/pages/ProformaInvoicePrint.jsx';export {default as sales} from './src/pages/SalesInvoicePrint.jsx';export {default as registry} from './src/pages/UcRegistry.jsx';export {default as customer} from './src/customer/CustomerInvoicePrint.jsx';export {default as form} from './src/pages/ShipmentForm.jsx';export {LINE_TYPES,lineTypeOf,isPackable,normOrder,validateOrder,computeOrderTotals} from './src/shipping.js';export {invoicePaymentTotals} from './src/invoicePayments.js'`,resolveDir:rootDir},outfile:join(scratch,'pages.mjs'),bundle:true,platform:'node',format:'esm',jsx:'automatic',plugins:[{name:'invoice-network-boundaries',setup(b){
  b.onResolve({filter:/^(react(?:\/.*)?|exceljs|lucide-react)$/},a=>({path:require.resolve(a.path),external:true}))
  b.onResolve({filter:/^real-bank-helpers$/},()=>({path:join(rootDir,'src/bankAccounts.js')}))
  b.onResolve({filter:/react-router-dom/},()=>({path:'router',namespace:'mock'}))
  b.onResolve({filter:/firebase\/firestore/},()=>({path:'firestore',namespace:'mock'}))
  b.onResolve({filter:/firebase\/storage/},()=>({path:'storage',namespace:'mock'}))
  b.onResolve({filter:/^\.\.?\//},a=>{const n=basename(a.path).replace(/\.jsx?$/,'');if(n in stubs)return{path:n,namespace:'mock'}})
  b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:stubs[a.path],loader:'js'}))
  b.onResolve({filter:/\.png$/},()=>({path:'logo',namespace:'asset'}))
  b.onLoad({filter:/.*/,namespace:'asset'},()=>({contents:'export default ""',loader:'js'}))
 }}]})
 pages=await import(pathToFileURL(join(scratch,'pages.mjs')))
 URL.createObjectURL=blob=>{downloaded=blob;return'blob:invoice-test'};URL.revokeObjectURL=()=>{}
 dom.window.HTMLAnchorElement.prototype.click=function(){downloadName=this.download}
 dom.window.print=()=>{printed++}
})
after(async()=>{URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke;delete globalThis.__invoiceFixture;dom.window.close();await rm(scratch,{recursive:true,force:true})})
async function withPage(kind,fn,{customer='qa-customer',key='app-qa-order',search}={}){
 if(search===undefined)search=kind==='customer'?new URLSearchParams({si:orderSi(fixture.order).trim()}).toString():''
 globalThis.__customerInvoice=(id,no)=>{
   const order=fixture.serverOrders?.at(-1) || fixture.order
   if(order.customer_id!==customer || order.status==='draft' || !order.status || !/^SI/i.test(no))throw Error('Invoice not found.')
   return customerOcDocument(order,fixture.lines,no,customer)
 }
 globalThis.__invoiceParams={id:'qa-order',key,search};downloaded=null;downloadName=null
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host)
 try{
  await act(async()=>root.render(React.createElement(pages[kind],{profile:{customer_id:customer,company_name:'QA fixture'}})))
  await act(async()=>{await new Promise(r=>setTimeout(r,0))})
  await fn(host)
 }finally{await act(async()=>root.unmount());host.remove()}
}
async function workbook(host){
 const button=[...host.querySelectorAll('button')].find(x=>x.textContent==='Download Excel');assert.ok(button)
 await act(async()=>{button.click();for(let i=0;i<100&&!downloaded;i++)await new Promise(r=>setTimeout(r,10))})
 assert.ok(downloaded);const bytes=Buffer.from(await downloaded.arrayBuffer());const w=new ExcelJS.Workbook();await w.xlsx.load(bytes);return{ws:w.getWorksheet('Invoice'),bytes}
}
for(const kind of ['pi','sales','customer']){
 test(`${kind}: real print/PDF table shows all saved units and legacy pcs; charges stay blank`,async()=>withPage(kind,async host=>{
  const rows=[...host.querySelectorAll('table.'+(kind==='pi'?'pi':'si')+'-lines tbody tr')]
  assert.equal(rows.length,9)
  for(const[i,unit]of units.entries())assert.match(rows[i].children[3].textContent,new RegExp(` ${unit}$`))
  assert.match(rows[7].children[3].textContent,/25 pcs/);assert.equal(rows[8].children[3].textContent,'')
  assert.equal(rows[8].children[5].textContent,'30.00')
  const button=[...host.querySelectorAll('button')].find(x=>x.textContent==='Print / Save as PDF');const before=printed;await act(async()=>button.click());assert.equal(printed,before+1)
  if(process.env.INVOICE_EVIDENCE_DIR)await writeFile(join(process.env.INVOICE_EVIDENCE_DIR,`${kind}-units.html`),`<!doctype html><meta charset="utf-8">${host.innerHTML}`)
 }))
 test(`${kind}: actual Excel download retains units, numeric values and charge semantics`,async()=>withPage(kind,async host=>{
  const {ws,bytes}=await workbook(host)
  assert.equal(ws.getCell('D6').value,'Unit')
  assert.doesNotMatch(JSON.stringify(ws.model),/PRIVATE-SUPPLIER|unit_cost_hkd/)
  for(const[i,unit]of units.entries()){
   assert.equal(ws.getCell('D'+(7+i)).value,unit);assert.equal(ws.getCell('C'+(7+i)).value,i===4?1.25:80+i)
   assert.equal(ws.getCell('E'+(7+i)).value,10)
  }
  assert.equal(ws.getCell('D14').value,'pcs');assert.equal(ws.getCell('C15').value,null);assert.equal(ws.getCell('D15').value,'');assert.equal(ws.getCell('F15').value,30)
  const totalRow=ws.getRows(1,ws.rowCount).find(r=>r.getCell(5).value==='Total')
  assert.equal(totalRow.getCell(6).value,5052.5)
  if(process.env.INVOICE_EVIDENCE_DIR)await writeFile(join(process.env.INVOICE_EVIDENCE_DIR,`${kind}-units.xlsx`),bytes)
 }))
}
test('quote conversion preserves selected units into order lines',()=>{
 for(const unit of units)assert.equal(quoteItemToOrderLine({product_unit:unit,tiers:[{quantity:80,price:10}]},0).unit,unit)
})

test('Void PI requires a reason, reopens as VOID, and leaves the next revision printable', async () => {
 const original = fixture.order
 fixture.order = { ...original, erp_so_no: 'SO992001', pi_revision: 2 }
 try {
  await withPage('pi', async host => {
   const open = [...host.querySelectorAll('button')].find(button => button.textContent === 'Void PI')
   await act(async () => open.click())
   const dialog = host.querySelector('[role=dialog]')
   const confirm = dialog.querySelector('button[type=submit]')
   assert.equal(confirm.disabled, true)
   await act(async () => {
    const input = dialog.querySelector('textarea')
    input.value = 'Fictional PI replaced'
    Simulate.change(input)
   })
   assert.equal(confirm.disabled, false)
   await act(async () => confirm.click())
   assert.match(host.textContent, /PI SO992001 · Rev 2 · VOID/)
   assert.match(host.textContent, /Fictional PI replaced/)
   assert.equal(host.querySelectorAll('button').length, 0)
  })
  await withPage('pi', async host => assert.match(host.textContent, /SO992001 · Rev 2 · VOID/))
  fixture.order.pi_revision = 3
  await withPage('pi', async host => {
   assert.match(host.textContent, /PROFORMA INVOICE — REV 3/)
   assert.match(host.textContent, /SO992001 · Rev 2 · Fictional PI replaced/)
   const before = printed
   await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Print / Save as PDF').click())
   assert.equal(printed, before + 1)
  })
 } finally { fixture.order = original; delete fixture.piVoids }
})

test('An SI voided in another tab loses its Excel and print actions and reopens as VOID', async () => {
 const original = fixture.order
 fixture.order = { ...original, erp_si_no: 'SI992001' }
 try {
  await withPage('sales', async host => {
   const print = [...host.querySelectorAll('button')].find(button => button.textContent === 'Print / Save as PDF')
   const before = printed
   fixture.voidedSi = 'SI992001'
   await act(async () => print.click())
   assert.equal(printed, before)
   assert.match(host.textContent, /Invoice SI992001 · VOID/)
   assert.equal(host.querySelectorAll('button').length, 0)
  })
  await withPage('sales', async host => {
   assert.match(host.textContent, /Invoice SI992001 · VOID/)
   assert.equal(host.querySelector('table.si-lines'), null)
  }, { search: 'si=SI992001' })
 } finally { fixture.order = original; delete fixture.voidedSi }
})

test('customer cannot export another customer invoice',async()=>withPage('customer',async host=>{assert.match(host.textContent,/Invoice not found|Original unavailable/);assert.equal(host.querySelectorAll('button').length,0)},{customer:'other-customer'}))

test('customer draft and uninvoiced links stop before reading commercial lines',async()=>{
 const original=fixture.order
 fixture.orderLineReads=0
 try {
  for(const patch of [{status:'draft'},{erp_si_no:'',erp_so_no:'SO260050'},{erp_si_no:'SO260050'},{status:undefined}]){
   fixture.order={...original,...patch}
   await withPage('customer',host=>{assert.match(host.textContent,/Invoice not found|Original unavailable/);assert.equal(host.querySelectorAll('button').length,0)})
  }
  assert.equal(fixture.orderLineReads,0)
 } finally {fixture.order=original;delete fixture.orderLineReads}
})

test('customer invoice removed from issuance during line load stays unavailable',async()=>{
 fixture.serverOrders=[fixture.order,{...fixture.order,status:'draft'}]
 try {
  await withPage('customer',host=>{assert.match(host.textContent,/Invoice not found|Original unavailable/);assert.equal(host.querySelectorAll('button').length,0)})
 } finally {delete fixture.serverOrders}
})

test('own issued legacy SI in the SO field prints and downloads with the same number',async()=>{
 const original=fixture.order
 fixture.order={...original,erp_si_no:'',erp_so_no:' SI260071 '}
 try {
  await withPage('customer',async host=>{
   assert.equal(host.querySelector('.si-code').textContent,'SI260071')
   const before=printed
   await act(async()=>[...host.querySelectorAll('button')].find(x=>x.textContent==='Print / Save as PDF').click())
   assert.equal(printed,before+1)
   assert.match(String((await workbook(host)).ws.getCell('B1').value),/SI260071/)
  })
 } finally {fixture.order=original}
})

test('void legacy ERP response cannot offer print or Excel',async()=>withPage('customer',host=>{
 assert.match(host.textContent,/Invoice not found|Original unavailable/)
 assert.equal(host.querySelectorAll('button').length,0)
},{key:'erp-VOID'}))
test('legacy ERP invoices without unit evidence remain unspecified rather than inventing pcs',async()=>withPage('customer',async host=>{
 const {ws}=await workbook(host);assert.equal(ws.getCell('C7').value,5);assert.equal(ws.getCell('D7').value,'')
},{key:'erp-ERP-QA'}))

test('old OC links and replaced invoice numbers never enable print or download',async()=>{
 for(const search of ['', 'si=SI990099'])await withPage('customer',host=>{
   assert.match(host.textContent,/Original unavailable/)
   assert.equal(host.querySelector('button'),null)
 },{search})
})

test('a reissue after opening the invoice blocks the existing export button',async()=>withPage('customer',async host=>{
 const original=fixture.order
 try{
   fixture.order={...fixture.order,erp_si_no:'SI990999'}
   await act(async()=>[...host.querySelectorAll('button')].find(b=>b.textContent==='Download Excel').click())
   assert.match(host.textContent,/Original unavailable/)
   assert.equal(downloaded,null)
 }finally{fixture.order=original}
}))

test('historical JES export preserves the issued total and shows the difference from lines',async()=>withPage('customer',async host=>{
 const {ws}=await workbook(host)
 const values=ws.getSheetValues().filter(Array.isArray)
 assert.ok(values.some(row=>row.includes('Total') && row.includes(8)))
 assert.match(host.querySelector('.si-totals').textContent,/Invoice difference.*8.00/)
},{key:'erp-ADJUSTED'}))

test('legacy SI in the SO field identifies the staff print and Excel document', async () => {
 const original = fixture.order
 fixture.order = { ...original, erp_si_no: '', erp_so_no: 'SI260071', source: 'imported_pi' }
 try {
  await withPage('sales', async host => {
   assert.equal(host.querySelector('.si-kv .big').textContent, 'SI260071')
   assert.doesNotMatch(host.textContent, /no invoice number|Doc No\./)
   assert.match(document.title, /^SI260071\b/)
   assert.equal((await workbook(host)).ws.getCell('B1').value, 'SI260071')
   assert.match(downloadName, /^SI260071\b.*\.xlsx$/)
  }, { search: 'si=SI260071' })
  await withPage('pi', async host => assert.equal((await workbook(host)).ws.getCell('B1').value, 'SI260071'))
 } finally { fixture.order = original }
})

for (const [purpose, earlier, current] of [['split', 'SI260071', 'SI260099'], ['reissue', 'SI260099', 'SI260100']]) {
 test(`UC Registry links after a ${purpose} distinguish historical and current invoice numbers`, async () => {
  const original = fixture.order
  const originalOpen = window.open
  fixture.order = { ...original, erp_si_no: current, erp_so_no: 'SO260050' }
  fixture.registry = [earlier, current].map(jes_si => ({ id: jes_si, jes_si, invoice_location: 'app', app_order_id: 'qa-order' }))
  const registryBefore = structuredClone(fixture.registry)
  const orderBefore = structuredClone(fixture.order)
  const destinations = []
  window.open = (...params) => destinations.push(params)
  try {
   await withPage('registry', async host => {
    for (const si of [earlier, current]) {
     const button = [...host.querySelectorAll('button')].find(el => el.textContent === si)
     assert.ok(button)
     await act(async () => button.click())
    }
   })
   assert.deepEqual(destinations, [earlier, current].map(si => [`/shipments/qa-order/invoice?si=${si}`, '_blank', 'noopener']))
   await withPage('sales', async host => {
    assert.match(host.querySelector('[role=alert]').textContent, new RegExp(`original invoice ${earlier} is unavailable`))
    assert.doesNotMatch(host.textContent, new RegExp(current))
    assert.equal(host.querySelector('button, table'), null)
   }, { search: destinations[0][0].split('?')[1] })
   for (const search of [destinations[1][0].split('?')[1], '']) {
    await withPage('sales', async host => {
     assert.equal(host.querySelector('.si-kv .big').textContent, current)
     assert.match(host.textContent, /SO No\.SO260050/)
     assert.equal((await workbook(host)).ws.getCell('B1').value, current)
    }, { search })
   }
   assert.deepEqual(fixture.registry, registryBefore)
   assert.deepEqual(fixture.order, orderBefore)
  } finally { window.open = originalOpen; fixture.order = original; delete fixture.registry }
 })
}

test('a missing order cannot render a Registry invoice or export its contents', async () => {
 fixture.missingOrder = true
 try {
  await withPage('sales', async host => {
   assert.match(host.querySelector('[role=alert]').textContent, /original invoice SI260071 is unavailable/)
   assert.equal(host.querySelector('button, table'), null)
  }, { search: 'si=SI260071' })
  await withPage('sales', async host => assert.match(host.textContent, /Order not found/))
 } finally { delete fixture.missingOrder }
})

test('a Registry link checks the server version if a reissue lands during loading', async () => {
 const old = { ...fixture.order, erp_si_no: 'SI260071' }
 const current = { ...old, erp_si_no: 'SI260099' }
 fixture.serverOrders = [old, current, current, current]
 try {
  await withPage('sales', async host => {
   assert.match(host.querySelector('[role=alert]').textContent, /original invoice SI260071 is unavailable/)
   assert.equal(host.querySelector('button, table'), null)
   assert.equal(fixture.serverOrders.length, 0)
  }, { search: 'si=SI260071' })
 } finally { delete fixture.serverOrders }
})

test('an order with an SO but no invoice still warns and never uses its SO as the Excel SI', async () => {
 const original = fixture.order
 fixture.order = { ...original, erp_si_no: '', erp_so_no: 'SO260050' }
 try {
  await withPage('sales', async host => {
   assert.match(host.textContent, /no invoice number/)
   assert.equal((await workbook(host)).ws.getCell('B1').value || '', '')
  })
  await withPage('sales', async host => {
   assert.match(host.querySelector('[role=alert]').textContent, /original invoice is unavailable/)
   assert.equal(host.querySelector('button, table'), null)
  }, { search: 'si=' })
 } finally { fixture.order = original }
})

for(const priced of [true,false])test(`PI CSV keeps units with prices=${priced}`,async()=>withPage('pi',async host=>{
 const label=priced?'Export CSV':'Export CSV — no prices'
 const button=[...host.querySelectorAll('button')].find(x=>x.textContent===label);assert.ok(button);await act(async()=>button.click())
 const csv=await downloaded.text();assert.match(csv, /"Unit"/)
 for(const unit of units)assert.ok(csv.includes(`"${unit}"`),unit)
 assert.equal(csv.includes('Unit Price'),priced)
}))
test('sales Excel preserves the displayed accounting adjustment and amount payable',async()=>{
 fixture.order.adjustment=0.5;fixture.order.accounting_total=5053
 try{await withPage('sales',async host=>{
  const {ws}=await workbook(host)
  const rows=ws.getRows(1,ws.rowCount)
  assert.equal(rows.find(r=>r.getCell(5).value==='Adjustment').getCell(6).value,0.5)
  assert.equal(rows.find(r=>r.getCell(5).value==='Amount Payable').getCell(6).value,5053)
 })}finally{delete fixture.order.adjustment;delete fixture.order.accounting_total}
})

test('historical negative quantities and amounts remain visible and numeric',async()=>withPage('customer',async host=>{
 const row=host.querySelector('table.si-lines tbody tr');assert.equal(row.children[3].textContent,'-5')
 const {ws}=await workbook(host);assert.equal(ws.getCell('C7').value,-5);assert.equal(ws.getCell('F7').value,-10)
},{key:'erp-RETURN'}))

const tierNote='1 pair 2 glasses in a gift box\n獨立禮盒及紙套'
for (const kind of ['pi', 'sales']) test(`${kind}: saved order remarks and quantity visibility reach the print page`, async () => {
 const original = fixture.order
 const notes = 'Deliver to the side entrance\n請從側門交貨'
 const quantityRow = host => [...host.querySelectorAll('tr')].find(row => row.cells[0]?.textContent === 'Total Qty')
 try {
  fixture.order = { ...original, notes, hide_total_qty: true }
  await withPage(kind, async host => {
   assert.equal(host.querySelector(kind === 'pi' ? '.pi-notes' : '.si-notes')?.textContent, 'Remarks' + notes)
   assert.equal(quantityRow(host), undefined)
   assert.equal(host.querySelectorAll(kind === 'pi' ? '.pi-lines tbody tr' : '.si-lines tbody tr').length, 9)
  })
  fixture.order = { ...original, notes: '', hide_total_qty: false }
  await withPage(kind, async host => {
   assert.ok(quantityRow(host))
   assert.equal(host.querySelector(kind === 'pi' ? '.pi-notes' : '.si-notes'), null)
  })
 } finally {
  fixture.order = original
 }
})
for(const kind of ['pi','sales','customer'])test(`${kind}: quote tier remark survives normalization into PDF and Excel beside the correct amount`,async()=>{
 const original=fixture.lines
 const converted=quoteItemToOrderLine({product_name:'Gift glasses',product_unit:'pair',remarks:'PRODUCT NOTE',tiers:[{quantity:10,price:800,remarks:tierNote},{quantity:20,price:630,remarks:'ALTERNATIVE TIER'}]},0)
 fixture.lines=[{id:'converted',...converted,supplier_name:'PRIVATE-SUPPLIER',unit_cost_hkd:999},
  {id:'blank',line_no:2,description:'Blank remark',qty_ordered:5,unit:'set',unit_price:2,tier_remarks:'  '}]
 try{await withPage(kind,async host=>{
  const rows=host.querySelectorAll('tbody tr');assert.equal(rows[0].querySelector('.tier-remarks').textContent,tierNote)
  assert.match(rows[0].textContent,/10 pair/);assert.match(rows[0].textContent,/8,000.00/)
  assert.equal(rows[1].querySelector('.tier-remarks'),null)
  assert.doesNotMatch(host.textContent,/ALTERNATIVE TIER|PRODUCT NOTE|PRIVATE-SUPPLIER/)
  const {ws,bytes}=await workbook(host);assert.equal(ws.getCell('G6').value,'Tier remarks');assert.equal(ws.getCell('G7').value,tierNote)
  assert.equal(ws.getCell('G7').alignment.wrapText,true);assert.equal(ws.getCell('G8').value,'')
  assert.equal(ws.getCell('C7').value,10);assert.equal(ws.getCell('D7').value,'pair');assert.equal(ws.getCell('E7').value,800);assert.equal(ws.getCell('F7').value,8000)
  assert.doesNotMatch(JSON.stringify(ws.model),/ALTERNATIVE TIER|PRODUCT NOTE|PRIVATE-SUPPLIER|unit_cost_hkd/)
  if(process.env.INVOICE_EVIDENCE_DIR){await writeFile(join(process.env.INVOICE_EVIDENCE_DIR,`${kind}-tier-remarks.xlsx`),bytes);await writeFile(join(process.env.INVOICE_EVIDENCE_DIR,`${kind}-tier-remarks.html`),`<!doctype html><meta charset="utf-8">${host.innerHTML}`)}
 })}finally{fixture.lines=original}
})
test('quote conversion copies only the chosen first tier remark, never other tiers or product remarks',()=>{
 for(const item of [{is_custom:true},{product_id:'corp'},{product_id:'range',product_collection:'range_products'}]){
  assert.equal(quoteItemToOrderLine({...item,remarks:'product note',tiers:[{quantity:1,price:2,remarks:'chosen'},{quantity:4,price:6,remarks:'alternative'}]},0).tier_remarks,'chosen')
  assert.equal(quoteItemToOrderLine({...item,remarks:'product note',tiers:[{quantity:1,price:2}]},0).tier_remarks,'')
 }
})
for(const kind of ['pi','sales'])test(`${kind}: long tier remarks wrap and formula-like text stays literal`,async()=>{
 const original=fixture.lines;const note='=HYPERLINK("https://example.invalid")\n'+('獨立禮盒及紙套 '.repeat(40)).trim()
 fixture.lines=[{id:'long',line_no:1,description:'Long remarks',qty_ordered:2,unit:'pair',unit_price:20,tier_remarks:note}]
 try{await withPage(kind,async host=>{assert.equal(host.querySelector('.tier-remarks').textContent,note);const {ws}=await workbook(host);assert.equal(ws.getCell('G7').value,note);assert.equal(typeof ws.getCell('G7').value,'string');assert.ok(ws.getRow(7).height>180);assert.equal(ws.getCell('F7').value,40)})}finally{fixture.lines=original}
})

for(const kind of ['pi','sales','customer'])test(`${kind}: PDF and Excel exclude legacy catalogue metadata and preserve product text`,async()=>{
 const original=fixture.lines
 fixture.lines=[{id:'range-name',line_no:1,item_code:'D0009-001-C',description:'Crystocraft Range sample',product_category:'Figurine Gifts',catalogue:'Gift Range',line_type:'range',qty_ordered:10,unit:'pair',unit_price:20,tier_remarks:'Original tier remark'}]
 try{await withPage(kind,async host=>{
  assert.match(host.textContent,/Crystocraft Range sample/);assert.doesNotMatch(host.textContent,/Figurine Gifts|Gift Range/)
  const {ws}=await workbook(host)
  assert.equal(ws.getCell('B7').value,'Crystocraft Range sample');assert.equal(ws.getCell('C7').value,10);assert.equal(ws.getCell('D7').value,'pair');assert.equal(ws.getCell('F7').value,200);assert.equal(ws.getCell('G7').value,'Original tier remark')
  assert.doesNotMatch(JSON.stringify(ws.model),/Figurine Gifts|Gift Range/)
 })}finally{fixture.lines=original}
})

test('invoice classification uses Crystocraft Range without changing saved type or packing behavior',()=>{
 assert.equal(pages.lineTypeOf('range').label,'Crystocraft Range')
 assert.equal(pages.lineTypeOf('range').value,'range')
 assert.equal(pages.isPackable('range'),true)
 assert.equal(pages.isPackable('non_product'),false)
})

const summaryRows = host => [...host.querySelectorAll('.si-totals tr')].map(r=>[r.cells[0].textContent,r.cells[1].textContent])
const excelSummary = ws => Object.fromEntries(ws.getRows(1,ws.rowCount).filter(r=>r.getCell(5).value).map(r=>[r.getCell(5).value,r.getCell(6).value]))

for(const kind of ['sales','customer']) {
 for(const deposit of [undefined,null,0]) test(`${kind}: empty/zero deposit adds no deposit or outstanding rows to PDF/Excel (${deposit})`,async()=>{
  const original=fixture.order;fixture.order={...original,deposit_paid:deposit}
  try{await withPage(kind,async host=>{
   assert.doesNotMatch(host.querySelector('.si-totals').textContent,/Deposit paid|Total outstanding/)
   const {ws}=await workbook(host);const summary=excelSummary(ws)
   assert.equal(summary['Deposit paid'],undefined);assert.equal(summary['Total outstanding'],undefined)
   assert.equal(summary.Total,5052.5)
  })}finally{fixture.order=original}
 })
 for(const [label,extra,expected] of [
  ['partial',{deposit_paid:102.5},4950],
  ['full',{deposit_paid:5052.5},0],
  ['adjusted',{deposit_paid:1000,accounting_total:5000,adjustment:-52.5,adjustment_reason:'Approved accounting adjustment'},4000],
 ])test(`${kind}: ${label} deposit agrees across PDF, amount in words and real Excel download`,async()=>{
  const original=fixture.order;fixture.order={...original,...extra}
  try{await withPage(kind,async host=>{
   const rows=Object.fromEntries(summaryRows(host))
   assert.equal(rows['Deposit paid'],`− HKD ${extra.deposit_paid.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}`)
   assert.equal(rows['Total outstanding'],`HKD ${expected.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}`)
   assert.match(host.querySelector('.si-words').textContent,new RegExp(expected===0?'ZERO':expected===4000?'FOUR THOUSAND':'FOUR THOUSAND NINE HUNDRED'))
   const {ws}=await workbook(host),summary=excelSummary(ws)
   assert.equal(summary.Total,5052.5);assert.equal(summary['Deposit paid'],-extra.deposit_paid);assert.equal(summary['Total outstanding'],expected)
   assert.equal(fixture.order.deposit_paid,extra.deposit_paid)
   if(label==='partial' && process.env.INVOICE_EVIDENCE_DIR)await writeFile(join(process.env.INVOICE_EVIDENCE_DIR,`${kind}-deposit.html`),`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8">${host.innerHTML}`)
  })}finally{fixture.order=original}
 })
}

test('deposit survives canonical normalization without changing invoice/accounting values',()=>{
 const o=pages.normOrder({...fixture.order,deposit_paid:'102.50',total_amount:5052.5,accounting_total:5000})
 assert.equal(o.deposit_paid,102.5);assert.equal(o.total_amount,5052.5);assert.equal(o.accounting_total,5000)
 assert.equal(pages.normOrder({}).deposit_paid,null)
})
test('negative, malformed or excessive deposits are refused before saving; blank and fully paid are valid',()=>{
 for(const value of [-1,'not an amount',Infinity,5052.51])assert.ok(pages.validateOrder({...fixture.order,deposit_paid:value},fixture.lines).errors.some(e=>e.field==='deposit_paid'))
 for(const value of ['',null,0,5052.5])assert.equal(pages.validateOrder({...fixture.order,deposit_paid:value},fixture.lines).ok,true)
})

test('real invoice editor saves, reopens and clears deposit while preserving full accounting export and invoice details',async()=>{
 const original=fixture.order
 fixture.order={...original,notes:'Original invoice remarks',payment_terms:'30% Deposit, 70% Before Shipment',accounting_total:5052.5}
 fixture.allowSave=true;fixture.writes=[]
 try{
  await withPage('form',async host=>{
   const input=host.querySelector('#deposit-paid');assert.ok(input);assert.equal(input.value,'')
   assert.doesNotMatch(host.textContent,/Total outstanding/)
   await act(async()=>Simulate.change(input,{target:{value:'102.50'}}))
   assert.match(host.textContent,/Total outstandingHKD 4,950.00/)
   if(process.env.INVOICE_EVIDENCE_DIR)await writeFile(join(process.env.INVOICE_EVIDENCE_DIR,'form-deposit.html'),`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><link rel="stylesheet" href="/invoice-deposit.css"><div class="p-4">${host.innerHTML}</div>`)
   await act(async()=>host.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true})))
   assert.equal(fixture.destination,'/shipments',host.textContent);assert.equal(fixture.writes.length,1)
   assert.equal(fixture.order.deposit_paid,102.5);assert.equal(fixture.order.total_amount,5052.5);assert.equal(fixture.order.accounting_total,5052.5)
   assert.equal(fixture.accountingWrite.total,5052.5);assert.equal(fixture.accountingWrite.accounting_total,5052.5)
   assert.equal(fixture.order.notes,'Original invoice remarks');assert.equal(fixture.order.payment_terms,'30% Deposit, 70% Before Shipment')
   assert.equal(fixture.order.erp_si_no,original.erp_si_no);assert.equal(fixture.order.uc_no,original.uc_no)
  })
  await withPage('form',async host=>{
   const input=host.querySelector('#deposit-paid');assert.equal(input.value,'102.5')
   assert.match(host.textContent,/Total outstandingHKD 4,950.00/)
   await act(async()=>Simulate.change(input,{target:{value:''}}))
   assert.doesNotMatch(host.textContent,/Total outstanding/)
   await act(async()=>host.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true})))
   assert.equal(fixture.order.deposit_paid,null);assert.equal(fixture.order.total_amount,5052.5)
  })
  await withPage('form',async host=>{assert.equal(host.querySelector('#deposit-paid').value,'');assert.doesNotMatch(host.textContent,/Total outstanding/)})
 }finally{fixture.order=original;delete fixture.allowSave;delete fixture.writes;delete fixture.accountingWrite;delete fixture.destination}
})

test('balances use currency cents without floating point residue; a payment never changes PI totals',async()=>{
 assert.equal(pages.invoicePaymentTotals({deposit_paid:0.1},0.3).outstanding,0.2)
 assert.equal(pages.invoicePaymentTotals({deposit_paid:2000},7613.94).outstanding,5613.94)
 const original=fixture.order;fixture.order={...original,deposit_paid:102.5}
 try{await withPage('pi',async host=>{
  assert.doesNotMatch(host.textContent,/Deposit paid|Total outstanding/)
  const {ws}=await workbook(host);assert.equal(excelSummary(ws).Total,5052.5)
 })}finally{fixture.order=original}
})

test('USD invoice editor shows the requested total and balance; invalid deposit saves stay blocked',async()=>{
 const original=fixture.order,originalLines=fixture.lines
 fixture.order={...original,currency:'USD',discount_amount:null,accounting_total:7613.94,deposit_paid:2000}
 fixture.lines=[{id:'example',line_no:1,item_code:'QA-EXAMPLE',description:'Fictional invoice example',qty_ordered:1,unit:'pcs',unit_price:7613.94,line_type:'ad_hoc'}]
 fixture.allowSave=true;fixture.writes=[]
 try{await withPage('form',async host=>{
  assert.match(host.textContent,/Total AmountUSD 7,613.94/)
  assert.match(host.textContent,/Total outstandingUSD 5,613.94/)
  if(process.env.INVOICE_EVIDENCE_DIR)await writeFile(join(process.env.INVOICE_EVIDENCE_DIR,'form-deposit.html'),`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><link rel="stylesheet" href="/invoice-deposit.css"><div class="p-4">${host.innerHTML}</div>`)
  const input=host.querySelector('#deposit-paid')
  for(const value of ['-1','7613.95']) {
   await act(async()=>Simulate.change(input,{target:{value}}))
   assert.equal(input.getAttribute('aria-invalid'),'true');assert.ok(host.querySelector('#deposit-paid-error'))
   await act(async()=>host.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true})))
   assert.equal(fixture.writes.length,0);assert.equal(fixture.destination,undefined)
  }
 })}finally{fixture.order=original;fixture.lines=originalLines;delete fixture.allowSave;delete fixture.writes}
})

// SH-03: approved payable is independent of deposit visibility in customer exports.
const payableCases=[
 {name:'adjusted-absent',accounting:1200},
 {name:'adjusted-null',accounting:1200,deposit:null},
 {name:'adjusted-blank',accounting:1200,deposit:''},
 {name:'adjusted-zero',accounting:1200,deposit:0},
 {name:'adjusted-partial',accounting:1200,deposit:200},
 {name:'adjusted-full',accounting:1200,deposit:1200},
 {name:'unadjusted-zero',accounting:1222,deposit:0},
 {name:'unadjusted-partial',accounting:1222,deposit:200},
 {name:'unadjusted-full',accounting:1222,deposit:1222},
 {name:'accounting-zero',accounting:0,deposit:0},
 {name:'accounting-absent',deposit:null},
 {name:'accounting-null',accounting:null,deposit:0},
 {name:'accounting-blank',accounting:'',deposit:0},
]
const expectedWords={0:'ZERO',1000:'ONE THOUSAND',1022:'ONE THOUSAND TWENTY TWO',1200:'ONE THOUSAND TWO HUNDRED',1222:'ONE THOUSAND TWO HUNDRED TWENTY TWO'}
for(const kind of ['sales','customer'])for(const c of payableCases)test(`${kind}: approved payable PDF/words/Excel parity for ${c.name}`,async()=>{
 const original=fixture.order,originalLines=fixture.lines
 const invoice=c.accounting==null||c.accounting===''?1222:c.accounting,hasDeposit=Number(c.deposit)>0,outstanding=invoice-(Number(c.deposit)||0)
 fixture.order={customer_id:'qa-customer',customer_name:'Fictional accounting export',erp_so_no:'SO-SH03-QA',erp_si_no:'SI-SH03-QA',uc_no:'UC-SH03-QA',currency:'USD',status:'confirmed',order_date:'2026-11-07',total_amount:1222,accounting_total:c.accounting,adjustment:invoice-1222,adjustment_reason:'PRIVATE-ADJUSTMENT-REASON',deposit_paid:c.deposit}
 fixture.lines=[{id:'qa-line',line_no:1,item_code:'SH03-QA',description:'Fictional product',qty_ordered:1000,unit:'pcs',unit_price:1.222,line_type:'ad_hoc',supplier_name:'PRIVATE-SUPPLIER',unit_cost_hkd:999}]
 const before=structuredClone(fixture)
 try{await withPage(kind,async host=>{
  const rows=Object.fromEntries(summaryRows(host)),{ws,bytes}=await workbook(host),summary=excelSummary(ws),fmt=n=>'USD '+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  assert.equal(rows[kind==='sales'?'Total Due':'Total']??rows['Total Amount'],fmt(1222))
  assert.equal(rows['Amount Payable'],invoice===1222?undefined:fmt(invoice))
  assert.equal(summary.Total,1222);assert.equal(summary['Amount Payable'],invoice===1222?undefined:invoice)
  assert.equal(rows['Deposit paid'],hasDeposit?'− '+fmt(Number(c.deposit)):undefined)
  assert.equal(rows['Total outstanding'],hasDeposit?fmt(outstanding):undefined)
  assert.equal(summary['Deposit paid'],hasDeposit?-Number(c.deposit):undefined)
  assert.equal(summary['Total outstanding'],hasDeposit?outstanding:undefined)
  assert.equal(host.querySelector('.si-words').textContent,'SAY US DOLLARS '+expectedWords[hasDeposit?outstanding:invoice]+' ONLY')
  assert.equal(ws.getCell('E7').value,1.222);assert.equal(ws.getCell('C7').value,1000)
  if(kind==='customer'){assert.doesNotMatch(host.textContent,/PRIVATE-ADJUSTMENT-REASON|PRIVATE-SUPPLIER|unit_cost_hkd/);assert.doesNotMatch(JSON.stringify(ws.model),/PRIVATE-ADJUSTMENT-REASON|PRIVATE-SUPPLIER|unit_cost_hkd/)}
  assert.deepEqual(fixture.order,before.order);assert.deepEqual(fixture.lines,before.lines)
  if(process.env.INVOICE_EVIDENCE_DIR){const stem=join(process.env.INVOICE_EVIDENCE_DIR,`${kind}-payable-${c.name}`);await writeFile(stem+'.html','<!doctype html><meta charset="utf-8">'+host.innerHTML);await writeFile(stem+'.xlsx',bytes)}
 })}finally{fixture.order=original;fixture.lines=originalLines}
})

test('PI print and Excel keep same-product colour rows and amounts separate',async()=>{
 const saved=fixture.lines
 const gift={product_id:'gift',product_name:'Bottle',product_collection:'products'}
 fixture.lines=[{...gift,gift_variation:'Navy',tiers:[{quantity:100,price:4}]},
                {...gift,gift_variation:'White',tiers:[{quantity:50,price:5}]}].map(quoteItemToOrderLine)
 try {
  await withPage('pi',async host=>{
   const rows=[...host.querySelectorAll('table.pi-lines tbody tr')]
   assert.equal(rows.length,2)
   assert.match(rows[0].textContent,/Bottle — Navy.*100 pcs.*400\.00/)
   assert.match(rows[1].textContent,/Bottle — White.*50 pcs.*250\.00/)
   const {ws,bytes}=await workbook(host)
   assert.deepEqual(['B7','C7','E7','F7','B8','C8','E8','F8'].map(cell=>ws.getCell(cell).value),
    ['Bottle — Navy',100,4,400,'Bottle — White',50,5,250])
   assert.equal(ws.getCell('B7').alignment.wrapText,true)
   if(process.env.GIFT_QA){
    await writeFile(join(process.env.GIFT_QA,'pi.html'),'<!doctype html><meta charset="utf-8">'+host.innerHTML)
    await writeFile(join(process.env.GIFT_QA,'pi.xlsx'),bytes)
   }
  })
 }finally{fixture.lines=saved}
})

test('PI print and Excel show only the chosen gift configuration and its final unit price', async()=>{
 const {configureGift,setGiftMode,includedInPI}=await import('../src/giftVariations.js')
 const saved=fixture.lines
 const gift={id:'plain',product_id:'gift',product_name:'Pouch',product_collection:'products',tiers:[{quantity:100,price:84}]}
 const choices=configureGift([gift],gift,{alternatives:true,newId:'printed',options:{
  pattern:{label:'Stars',price:6,cost:3.71},packaging:{label:'Gift box',price:8,cost:4.21}
 }})
 fixture.lines=setGiftMode(choices,gift,true,'printed').filter(includedInPI).map(quoteItemToOrderLine)
 try {
  await withPage('pi',async host=>{
   const rows=[...host.querySelectorAll('table.pi-lines tbody tr')]
   assert.equal(rows.length,1)
   assert.match(rows[0].textContent,/Pouch — Stars · Gift box.*100 pcs.*9,800\.00/)
   assert.doesNotMatch(rows[0].textContent,/3\.71|4\.21|Selected|Alternative/)
   const {ws}=await workbook(host)
   assert.deepEqual(['B7','C7','E7','F7'].map(cell=>ws.getCell(cell).value),['Pouch — Stars · Gift box',100,98,9800])
   assert.notEqual(ws.getCell('B8').value,'Pouch')
  })
 }finally{fixture.lines=saved}
})

for (const [kind, prefix] of [['sales','si'], ['pi','pi']]) {
test(kind + ' print options switch the entire remittance block and reset on reopen', async () => {
 const original = structuredClone(fixture.order)
 const requests = []
 const base = {active:true, currency:'HKD', bank_name:'Example Bank', notes:'Private QA'}
 fixture.banks = opts => {
  requests.push(opts)
  return [
   {...base,id:1,account_no:'QA-838',reference_note:'Quote invoice number'},
   {...base,id:2,account_no:'QA-111',is_default:true,payment_methods:'FPS'},
   {...base,id:3,account_no:'QA-222',currency:'USD'},
   {...base,id:4,account_no:'QA-333',active:false},
  ]
 }
 try {
  await withPage(kind, async host => {
   const select = host.querySelector('#'+prefix+'-bank')
   const receipt = host.querySelector('.si-receipt input')
   const totals = host.querySelector('.'+prefix+'-totals').textContent
   assert.deepEqual(requests,[{currency:'HKD',activeOnly:true}])
   assert.equal(select.value,'2')
   assert.equal(select.options.length,2)
   assert.match(host.querySelector('.'+prefix+'-bank').textContent,/QA-111.*FPS/s)
   assert.match(host.textContent,kind==='sales' ? /RECEIVED BY/ : /CONFIRMED BY/)
   await act(async()=>{
    select.value='1'
    select.dispatchEvent(new dom.window.Event('change',{bubbles:true}))
    if (kind==='sales') receipt.click()
   })
   assert.match(host.querySelector('.'+prefix+'-bank').textContent,/QA-838.*Quote invoice number/s)
   assert.doesNotMatch(host.querySelector('.'+prefix+'-bank').textContent,/QA-111|FPS|Private QA/)
   assert.doesNotMatch(host.textContent,/RECEIVED BY/)
   if (kind==='pi') {
    assert.equal(receipt,null)
    assert.match(host.textContent,/CONFIRMED BY/)
   }
   assert.match(host.textContent,/ISSUED BY/)
   assert.equal(host.querySelector('.'+prefix+'-totals').textContent,totals)
   const before = printed
   await act(async()=>host.querySelector('.print-btn').click())
   assert.equal(printed,before+1)
  })
  await withPage(kind,async host=>{
   assert.equal(host.querySelector('#'+prefix+'-bank').value,'2')
   assert.match(host.textContent,kind==='sales' ? /RECEIVED BY/ : /CONFIRMED BY/)
  })
  assert.deepEqual(fixture.order,original)
 } finally { delete fixture.banks }
})

test(kind + ' print warns when bank details are absent or unavailable', async () => {
 try {
  for(const failed of [false,true]){
   fixture.bankError=failed
   await withPage(kind,async host=>{
    assert.ok(host.querySelector('#'+prefix+'-bank').disabled)
    assert.match(host.textContent,failed ? /Bank details unavailable/ : /No active account/)
    assert.equal(host.querySelector('.'+prefix+'-bank'),null)
    assert.match(host.textContent,/print without bank details/)
   })
  }
 } finally { delete fixture.bankError }
})
}
