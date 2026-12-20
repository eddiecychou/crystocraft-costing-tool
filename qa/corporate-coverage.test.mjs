import test from 'node:test'
import assert from 'node:assert/strict'
import { corporateCardRange } from '../src/customer/corporateCardRange.js'
import { validateOptions, optionPrices, optionKey } from '../src/domain/corporateOptions.js'
import { fixedPriceFromPublication, fixedPublicationFields, priceFromPublication, publishedBasis } from '../src/domain/corporatePublication.js'
import { countCorporateCoverage, coverageLabel } from '../src/domain/corporateCoverage.js'
import { customerCurrency, convertFromHKD } from '../src/domain/customerCurrency.js'

const snapshot = { tiers: [[100, 20], [500, null]], rates: { RMB: 1.1, USD: 8, HKD: 1 },
  cost: [[2, 8, 'RMB', [{ min_qty: 500, unit_cost: 6 }], 100, 'USD'], [1, 2, 'HKD', [], 0, '']] }
const published = (patch = {}) => ({ prices_published_at: { toMillis: () => 2 }, prices_signature: JSON.stringify({ ...snapshot, ...patch }) })
const product = published()
const groups = [{ id: 'trade', markup: 1.5 }]

test('fixed publication requires an explicit matching HKD tier and stays bound to that product', () => {
  const item = {id:'fictional-clear'}
  const tier = {id:'tier-1',quantity:300,price_hkd:550,sell_price:550,sell_currency:'HKD'}
  const fields = fixedPublicationFields(item,tier)
  const active = {...item,...fields,prices_published_at:{toMillis:()=>2}}
  assert.equal(coverageLabel(active),'Published pricing')
  assert.equal(publishedBasis(active),null)
  assert.deepEqual(fixedPriceFromPublication(active),{tiers:[{quantity:300,price_hkd:550,lead_time_days:null}]})
  for(const patch of [{quantity:0},{sell_currency:'USD'},{sell_price:555},{price_hkd:0,sell_price:0},
    {production_lead_time_days:-1},{price_hkd:NaN},{quantity:1.5}]) {
    assert.equal(fixedPublicationFields(item,{...tier,...patch}),null)
  }
  for(const patch of [{id:'other'}, {prices_published_at:null}, {createdAt:{toMillis:()=>3}},
    {pricing_summary:[{quantity:300,price_hkd:500}]}, {prices_signature:'broken'}, {corporate_options:[{}]}]){
    assert.equal(fixedPriceFromPublication({...active,...patch}),null)
  }
  assert.equal(fixedPublicationFields(active,tier),null)
  assert.equal(fixedPublicationFields({...item,active:false},tier),null)
  assert.equal(fixedPriceFromPublication({...item,pricing_summary:fields.pricing_summary}),null)
})

test('locked publication with quantity tiers, tooling and private group/override precedence', () => {
  const basis = publishedBasis(product)
  const price = account => priceFromPublication(basis, account, groups).tiers
  assert.deepEqual(price({ pricing_group: 'trade' }), [
    { quantity: 100, price_hkd: 42, lead_time_days: 20 },
    { quantity: 500, price_hkd: 26, lead_time_days: null },
  ])
  assert.equal(price({ corp_markup_override: 3, pricing_group: 'trade' })[0].price_hkd, 83)
  assert.equal(price(undefined)[0].price_hkd, 56)
  assert.equal(coverageLabel(product), 'Published pricing')
})

test('no recovery from a copy, draft, corrupt, incomplete, inconsistent or rate-less publication', () => {
  for (const p of [{}, { ...product, prices_signature: '{' }, { ...product, createdAt: { toMillis: () => 3 } },
    { ...product, pricing_summary: [{ quantity: 100, price_hkd: 1 }] }, published({ rates: { USD: 8 } }),
    published({ cost: [[1, null]] }), published({ tiers: [[10, null], [10, null]] }), published({ tiers: [] }), published({ cost: [[1, 0, 'USD', [], 0, '']] })]) {
    assert.equal(publishedBasis(p), null)
  }
  assert.equal(coverageLabel({ ...product, active: false }), 'Hidden from portal')
  assert.equal(coverageLabel({ ...product, status: 'retired' }), 'Hidden from portal')
})

test('localized euro maps to EUR and respects fixed rates without relabelling unknown currencies', () => {
  assert.equal(customerCurrency(' Евро '), 'EUR')
  assert.equal(customerCurrency('eur'), 'EUR')
  assert.equal(convertFromHKD(860, {base_currency:'евро'}, {EUR:8.6}), 100)
  assert.equal(convertFromHKD(800, {base_currency:'евро',fx_rate:0.9}, {USD:8,EUR:8.6}), 90)
  assert.equal(convertFromHKD(860, {base_currency:'unknown'}, {EUR:8.6}), null)
})

test('counts only visible external logins and separates saved, automatic, empty and currency gaps', () => {
  const buyer = (id, fields) => ({ id, status:'approved',role:'customer',...fields })
  const buyers = [buyer('new'), buyer('negotiated'), buyer('empty'), buyer('currency',{base_currency:'CAD'}),
    buyer('staff',{role:'staff'}), buyer('qa',{account_type:'internal'}), buyer('pending',{status:'pending'}),
    buyer('screened',{sensitive:true,customer_id:'other'}), buyer('own',{sensitive:true,customer_id:'own'})]
  const input = { product, buyers, companies:new Map([['own',{sensitive:true}]]),
    images:[{file_url:'safe',visibility:'private',branded_for_customer_id:'own'}],
    prices:new Map([['negotiated',{tiers:[{price_hkd:12}]}],['empty',{tiers:[]}]]),
    accounts:new Map(), groups, rates:{USD:8} }
  assert.deepEqual(countCorporateCoverage(input), {visible:5,saved:1,automatic:2,enquiry:2,currency:1})
  assert.deepEqual(countCorporateCoverage({...input,product:{}}), {visible:5,saved:1,automatic:0,enquiry:4,currency:0})
})

test('optional combinations, negative packaging differences and validation at every quantity', () => {
  const rows = [{pattern:' Stars ',with:0,without:-2},{pattern:'Dots',with:1.25,without:null}]
  const basis = [{quantity:100,costHKD:12},{quantity:500,costHKD:8}]
  const clean = validateOptions(rows,basis)
  assert.equal(clean[0].pattern,'Stars')
  const tiers = [{quantity:100,price_hkd:24},{quantity:500,price_hkd:16}]
  const options = optionPrices({corporate_options:clean},tiers,basis,2)
  assert.deepEqual(options.map(o=>o.tiers.map(t=>t.price_hkd)),[[20,12],[24,16],[27,19]])
  assert.equal(new Set(options.map(optionKey)).size,3)
  assert.throws(()=>validateOptions([...rows,{...rows[0],pattern:'stars'}]),/distinct/)
  for (const without of [-8,Infinity,0.1234,'12',undefined]) {
    assert.throws(()=>validateOptions([{...rows[0],without}],basis))
  }
  assert.throws(()=>validateOptions([{...rows[0],with:null}]),/base cost/)
  assert.throws(()=>validateOptions([{...rows[0],with:null,without:null}]),/one amount/)
  assert.deepEqual(validateOptions([]),[])
})

test('no price guesses for unavailable publications, missing tiers or empty buyer terms', () => {
  const gift={corporate_options:[{pattern:'Stars',without:0,with:2}]}
  const basis=[{quantity:100,costHKD:12}]
  const tiers=[{quantity:100,price_hkd:21.25},{quantity:250,price_hkd:18.25}]
  const prices=(terms,costs,mk)=>optionPrices(gift,terms,costs,mk).map(o=>o.tiers)
  assert.deepEqual(prices([],basis,2),[[],[]])
  assert.deepEqual(prices(tiers,null,2),[tiers,[]])
  assert.deepEqual(prices(tiers,basis,null),[tiers,[]])
  assert.deepEqual(prices(tiers,basis,2),[tiers,[{quantity:100,price_hkd:25.25}]])
})

test('portal card includes all available version breaks and only selectable option prices', () => {
  const tier = (quantity, price_hkd) => ({quantity, price_hkd})
  const cover = {versions:[{id:'kit'}, {id:'device'}]}
  const members = new Map([
    ['kit',{tiers:[tier(300,58),tier(1000,52)]}],
    ['device',{tiers:[tier(200,99)],options:[{tiers:[tier(200,40)]},{tiers:[tier(200,48)]}]}],
  ])
  const profile = {base_currency:'USD'}
  const range = () => corporateCardRange(cover, members, profile, {USD:8})
  assert.deepEqual(range(), {count:3, price:'USD 5.00–7.25', caption:'Varies by quantity'})
  members.get('device').options[0].tiers = []
  assert.deepEqual(range(), {count:3, price:'USD 6.00–7.25', caption:'Some prices on request'})
  members.delete('device')
  assert.equal(range().price,'USD 6.50–7.25')
  members.clear()
  assert.equal(range().price,null)
})

test('buyer card honours locked FX, collapses identical displayed prices and never substitutes HKD', () => {
  const p = {tiers:[{quantity:100,price_hkd:80},{quantity:100,price_hkd:80.001}]}
  const view = profile => corporateCardRange(p, new Map(), profile, {USD:8})
  assert.deepEqual(view({base_currency:'EUR',fx_rate:0.92}),{count:1,price:'EUR 9.20',caption:'At 100 pcs'})
  assert.equal(view({base_currency:'GBP'}).price,null)
  assert.equal(view({base_currency:'HKD'}).price,'HKD 80')
  p.tiers = [{price_hkd:0},{price_hkd:NaN}]
  assert.equal(view({base_currency:'USD'}).price,null)
})
