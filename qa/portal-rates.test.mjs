import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { afterEach, test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { convertFromHKD, convertFromUSD } from '../src/domain/customerCurrency.js'
import { setAmount } from '../src/domain/setSelection.js'

const dom = new JSDOM('<div id="root"></div>')
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { createRoot } = await import('react-dom/client')
const host = document.querySelector('#root')
let root
const stubs = {
  './firebase': 'export const db = {}',
  'firebase/firestore': `export const doc=(_db,...parts)=>parts.join('/')
    export async function getDocFromServer(path){
      const rates=await globalThis.readPortalRates(path)
      return {exists:()=>!!rates,data:()=>rates}
    }`,
}
const { outputFiles } = await build({
  entryPoints:['src/customer/PortalRates.jsx'], bundle:true, platform:'node', write:false, jsx:'automatic',
  external:['react','react/jsx-runtime'],
  plugins:[{name:'fictional-rates',setup(builder){
    builder.onResolve({filter:/.*/},({path})=>Object.hasOwn(stubs,path)?{path,namespace:'fixture'}:null)
    builder.onLoad({filter:/.*/,namespace:'fixture'},({path})=>({contents:stubs[path]}))
  }}],
})
const bundled = {exports:{}}
new Function('require','module','exports',outputFiles[0].text)(createRequire(import.meta.url),bundled,bundled.exports)
const { usePortalRates, RateNotice } = bundled.exports
const h = React.createElement
function Sample({profile,gifts,range}){
  const fx=usePortalRates(profile,{gifts,range})
  const amounts=setAmount([{quantity:1000,price_hkd:60}],1000,profile,fx.rates)
  return h('div',null,h(RateNotice,{fx}),gifts && amounts.line_total,range && convertFromUSD(10,profile,fx.rates),fx.ready && ' ready')
}
const show=(base_currency='USD',gifts=true,range=false,fx_rate=null)=>act(async()=>{
  root ??= createRoot(host)
  root.render(h(Sample,{profile:{id:'fictional-'+base_currency,base_currency,fx_rate},gifts,range}))
})
afterEach(async()=>{
  await act(async()=>root?.unmount())
  root=null
  delete globalThis.readPortalRates
})

test('slow Settings never displays the default set price or a partial total',async()=>{
  let resolve
  globalThis.readPortalRates=path=>{
    assert.equal(path,'settings/exchange_rates')
    return new Promise(done=>{resolve=done})
  }
  await show()
  assert.equal(host.textContent,'Loading prices…')
  await act(async()=>resolve({USD:7.8482}))
  assert.equal(host.textContent,'7650 ready')
})

test('missing, rejected, malformed and zero rates stay unavailable until a successful retry',async()=>{
  const reads=[undefined,{USD:'7.8'},{USD:0},{USD:Infinity},{USD:-1},{EUR:9},{USD:8}]
  globalThis.readPortalRates=async()=>{throw Error('offline')}
  await show()
  globalThis.readPortalRates=async()=>reads.shift()
  while(reads.length){
    assert.match(host.textContent,/unavailable.*Retry prices/)
    assert.doesNotMatch(host.textContent,/\d/)
    await act(async()=>host.querySelector('button').click())
  }
  assert.equal(host.textContent,'7500 ready')
})

test('account change ignores a late response and mixed enquiries need both conversions',async()=>{
  let old
  globalThis.readPortalRates=()=>new Promise(done=>{old=done})
  await show()
  globalThis.readPortalRates=async()=>({EUR:10})
  await show('EUR',true,true)
  assert.match(host.textContent,/unavailable/)
  await act(async()=>old({USD:7.9}))
  assert.match(host.textContent,/unavailable/)
  globalThis.readPortalRates=async()=>({EUR:10,USD:8})
  await act(async()=>host.querySelector('button').click())
  assert.equal(host.textContent,'60008 ready')
})

test('direct prices and agreed USD rates need no Settings read, fixed HKD conversion still needs the USD pivot',async()=>{
  let reads=0
  globalThis.readPortalRates=async()=>{reads++;return {USD:8}}
  await show('HKD')
  assert.equal(host.textContent,'60000 ready')
  await show('USD',false,true)
  assert.equal(host.textContent,'10 ready')
  await show('EUR',false,true,0.9)
  assert.equal(host.textContent,'9 ready')
  assert.equal(reads,0)
  assert.equal(convertFromHKD(60,{base_currency:'EUR',fx_rate:0.9},{}),null)
  assert.equal(convertFromUSD(10,{base_currency:'HKD'},{}),null)
  await show('EUR',true,false,0.9)
  assert.equal(host.textContent,'6750 ready')
  assert.equal(reads,1)
})
