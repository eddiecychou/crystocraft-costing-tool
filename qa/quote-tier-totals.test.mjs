import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quoteTierTotals } from '../src/quotes.js'

const gift = (quantity, price, product_unit = 'pcs') => ({
  product_id: 'fictional-pencil-case', product_unit, tiers: [{ quantity, price }],
})

test('two colours with different quantities show combined pieces and sum independent prices', () => {
  const items = [gift(100, 4), gift(50, 5)]
  for (const rows of [items, [...items].reverse()]) {
    assert.deepEqual(quoteTierTotals(rows), [{ label: 'Total · 150 pcs combined', total: 650 }])
  }
})

test('each requires multiple lines, matching units and numerically equal quantities', () => {
  assert.deepEqual(quoteTierTotals([gift('100', 4), gift(100, 5)]), [{ label: 'Total · 100 pcs each', total: 900 }])
  assert.deepEqual(quoteTierTotals([gift(100, 4, 'box'), gift(100, 5)]), [{ label: 'Total · mixed units', total: 900 }])
  assert.deepEqual(quoteTierTotals([gift(1.25, 20, 'kg')]), [{ label: 'Total · 1.25 kg', total: 25 }])
  assert.deepEqual(quoteTierTotals([gift(.1, 10, 'kg'), gift(.2, 20, 'kg')]), [{ label: 'Total · 0.3 kg combined', total: 5 }])
})

test('partial tiers retain their actual position, units and coverage', () => {
  const line = gift(100, 4, 'pair')
  line.tiers.push({ quantity: 200, price: 0 }, { quantity: 300, price: 3 })
  assert.deepEqual(quoteTierTotals([line, gift(100, 5, 'pair')]), [
    { label: 'Tier 1 total · 100 pair each', total: 900 },
    { label: 'Tier 3 total · 300 pair (1/2 items)', total: 900 },
  ])
})

test('legacy prices and untiered lines match the primary PDF total without changing records', () => {
  const rows = [{ quantity: 20, price_hkd: 2 }, { tiers: [{ quantity: 30, price_hkd: 4 }] }]
  const before = structuredClone(rows)
  assert.deepEqual(quoteTierTotals(rows), [{ label: 'Total · 50 pcs combined', total: 160 }])
  assert.deepEqual(rows, before)
  assert.deepEqual(quoteTierTotals([]), [])
  assert.deepEqual(quoteTierTotals([gift('', 5), gift(5, 0)]), [])
})

test('gift options apply only the price difference and separate alternative totals from combined orders',async()=>{
  const {configureGift,setGiftMode,selectionIssue,optionAdjustment} = await import('../src/giftVariations.js')
  const gift = {id:'original', product_id:'gift', product_name:'Case', unit_cost_hkd:35, tiers:[
    {quantity:100,price:84},{quantity:200,price:75,remarks:'Bulk'}]}
  const options = {pattern:{label:'Printed',price:6,cost:3},packaging:{label:'Box',price:8,cost:4}}
  const pair = configureGift([gift],gift,{alternatives:true,newId:'second',options})
  assert.deepEqual(pair[1].tiers,[{quantity:100,price:98},{quantity:200,price:89,remarks:'Bulk'}])
  assert.equal(optionAdjustment(pair[1].gift_options,'cost'),7)
  assert.match(selectionIssue(pair),/Choose one/)
  assert.deepEqual(quoteTierTotals(pair),[])
  assert.deepEqual(quoteTierTotals(setGiftMode(pair,gift,true,'second')).map(r=>r.total),[9800,17800])
  assert.equal(quoteTierTotals(setGiftMode(pair,gift,false))[0].total,18200)
  pair[1].tiers[0].price=97.125
  const changed=configureGift(pair,pair[1],{options:{pattern:options.pattern},alternatives:true})
  assert.deepEqual(changed[1].tiers.map(t=>t.price),[89.125,81])
  assert.equal(gift.tiers[0].price,84)
  assert.throws(()=>configureGift(pair,gift,{options,newId:'third'}),/already/)
  assert.throws(()=>configureGift(pair,gift,{options:{pattern:{price:6}}}),/option name/)
})

import { trackerOptions } from './linked-tracker-fixture.mjs'
import { captureCostBreaks, linkedQuotePair, tierCost } from '../src/quoteGiftPair.js'

test('linked gifts leave independent products in the total and require one priced choice', () => {
  const [a,b] = trackerOptions()
  const both = [a,b,gift(100,5)]
  assert.equal(quoteTierTotals(both)[0].total,12500)
  assert.deepEqual(quoteTierTotals([{...a,gift_choice:'selected'},b]),[])
  assert.deepEqual(quoteTierTotals([a,{...b,gift_choice:'option'}]),[])
  assert.deepEqual(quoteTierTotals([a,{...b,tiers:[{quantity:300,price:0}]}]),[])
  assert.deepEqual(quoteTierTotals([b]),[])
})

test('only a complete visible reciprocal group can use the comparison action', () => {
  const portal_group = {title:'Demo',ids:['kit','solo'],labels:['Kit','Device']}
  const [a,b] = portal_group.ids.map(id => ({id,source:'products',category:'Tech',portal_group}))
  assert.deepEqual(linkedQuotePair([b,a]).members, [a,b])
  for (const wrong of [{active:false},{category:'Other'},{portal_group:null},{source:'range_products'},
      {portal_group:{...portal_group,title:'New'}}]) assert.equal(linkedQuotePair([a,{...b,...wrong}]),null)
})

test('cost breaks reject incomplete inputs and keep quote adjustments in quote currency', () => {
  const q = {unit_cost:20,unit_cost_currency:'RMB',volume_tiers:[{min_qty:500,unit_cost:16}]}
  const part = {qty:1,preferredId:'p',componentId:'c',preferred:q}
  const capture = (data,rates={RMB:1.1}) => captureCostBreaks([data],rates,'Tracker')
  assert.throws(() => capture(part, {}))
  for (const invalid of [{qty:0},{preferredId:null},{preferred:{...q,moq:'none'}},
    {preferred:{...q,volume_tiers:[...q.volume_tiers,...q.volume_tiers]}}]) assert.throws(() => capture({...part,...invalid}))
  const line = {quote_cost_breaks:capture(part),tooling_cost_hkd:200,gift_options:{pattern:{cost:1}}}
  assert.equal(tierCost(line,500,8,10).cost,(16*1.1+200/500)/8+1)
})

import { configureGift } from '../src/giftVariations.js'
import { giftPriceIssue, giftOrderPriceIssue } from '../src/quoteGiftPricing.js'
import { quoteItemToOrderLine } from '../src/rangeQuote.js'

test('all exported breaks need prices, while PI reviews the first included break only',()=>{
  const selected={...gift(300,25),gift_choice:'selected'}
  const option={...gift(300,''),gift_choice:'option'}
  for (const value of [null,'',0,'0',-1,Infinity,NaN,0.001]) {
    const line={...selected,tiers:[...selected.tiers,{quantity:500,price:value}]}
    assert.match(giftPriceIssue([line]),/Price required.*tier 2/)
    assert.equal(giftPriceIssue([line],true),'')
    assert.match(giftPriceIssue([gift(200,value)],true),/Price required/)
  }
  assert.match(giftPriceIssue([selected,option]),/Price required/)
  assert.equal(giftPriceIssue([selected,option],true),'')
  assert.match(giftPriceIssue([gift(0,1)]),/Quantity required/)
  assert.equal(giftPriceIssue([{is_custom:true,tiers:[{quantity:1,price:0}]}]),'')
  assert.match(giftOrderPriceIssue([{line_type:'corp_gift',qty_ordered:200,unit_price:0}]),/PI line 1/)
  assert.equal(giftOrderPriceIssue([{line_type:'ad_hoc',unit_price:0}]),'')
})

test('positive legacy gift prices carry over and options cannot supply the entire missing base',()=>{
  for(const legacy of [{quantity:10,price_hkd:5.25},{tiers:[{quantity:10,price_hkd:5.25}]}]){
    const line={product_id:'legacy',...legacy}
    assert.equal(giftPriceIssue([line]),'')
    assert.equal(quoteItemToOrderLine(line,0).unit_price,5.25)
  }
  const item=gift(100,'')
  const [boxed]=configureGift([item],item,{options:{packaging:{label:'Box',price:3}},alternatives:false})
  assert.match(giftPriceIssue([boxed]),/Price required/)
})
