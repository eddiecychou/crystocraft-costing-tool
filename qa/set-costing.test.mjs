import test from 'node:test'
import assert from 'node:assert/strict'
import { reviewSets, suggestSets } from '../src/domain/setCosting.js'

const rates = { RMB:1.1686, HKD:1 }
const source = (id,price,tiers=[],notes='',preferred=true) => ({
  id,unit_cost_currency:'RMB',unit_cost:price,notes,is_preferred:preferred,
  volume_tiers:tiers.map(([min_qty,unit_cost])=>({min_qty,unit_cost}))
})
const component = (id,qty_per_product,...quotes) => ({id,name:id,qty_per_product,quotes})
const parts = [
  component('glass',2,source('cup',6)),
  component('mould',2,source('ice',1.33,[[50000,1.14],[1000,1.33],[2000,1.33],[3000,1.27],[10000,1.2]])),
  component('box',1,source('four',20.57,[[500,20.57],[1000,15.74],[3000,12.65]],'SET OF 4 · alternative',false),
    source('two',13.01,[[500,13.01],[1000,9.73],[3000,7.58]],'SET OF 2 · base')),
]
const product = { corporate_options:[{pattern:'Set of 2',with:0},{pattern:'Set of 4',with:25.966}] }
const draft = () => suggestSets(product,parts,[500].map(quantity=>({quantity})))
test('independent set costs pick volume prices by actual piece count and one carton',()=>{
  const [a,b]=reviewSets(draft(),parts,rates)
  assert.deepEqual([a,b].map(r=>r.prices.map(p=>p.totals.RMB.toFixed(2))),[['27.67','24.39','22.12'],['49.89','44.82','41.45']])
  assert.deepEqual([a,b].map(r=>r.prices.map(p=>p.estimated)),[[false,false,true],[false,true,true]])
  assert.deepEqual(b.prices[0].items.map(i=>i.pieces),[2000,2000,500])
  assert.deepEqual([a,b].map(r=>r.prices[0].standardHKD),[65,117])
  assert.equal(b.prices[2].items[1].unit,1.2)
  assert.equal(parts[2].quotes[1].is_preferred,true)
})
test('excluded parts, independent packaging, currency conversion and tooling once per order',()=>{
  const copy=structuredClone(parts), d=draft()
  d.variants[0].lines[2].qty=0
  Object.assign(copy[0].quotes[0],{unit_cost_currency:'HKD',tooling_sample_cost:500,tooling_sample_cost_currency:'CNY'})
  const p=reviewSets(d,copy,rates)[0].prices[0]
  assert.deepEqual(p.totals,{HKD:12,RMB:3.66})
  assert.equal(p.items.length,2)
})
test('fail closed for missing sources, stale IDs, currency, malformed breaks and orders',()=>{
  for (const change of [p=>p.pop(), p=>p[2].quotes.shift(),p=>p[0].quotes[0].moq=1500,
    p=>p[0].quotes[0].unit_cost=null,p=>p[0].quotes[0].unit_cost_currency='USD',
    p=>p[2].quotes[1].volume_tiers.push({min_qty:500,unit_cost:1})]){
    const copy=structuredClone(parts)
    change(copy)
    assert.throws(()=>reviewSets(draft(),copy,rates))
  }
  for (const change of [d=>d.variants[1].lines[2].quote='two',d=>d.quantities=[100],d=>d.quantities=[500,500],d=>d.variants[0].lines[1].qty=0.5,
    d=>d.variants[1].label='SET   OF 2',d=>d.variants[0].lines.push(d.variants[0].lines[0])]){
    const d=draft()
    change(d)
    assert.throws(()=>reviewSets(d,parts,rates))
  }
})

import { withSetTerms, setPublicationPreview } from '../src/domain/setPublication.js'
import { portalPrice, portalPublication, standardQuoteTiers } from '../src/domain/corporatePublication.js'
import { setChoices, setQuoteLine } from '../src/domain/setQuote.js'
import { optionKey } from '../src/domain/corporateOptions.js'
import { setAmount } from '../src/domain/setSelection.js'
import { quoteItemKey, quoteItemToOrderLine } from '../src/rangeQuote.js'
import { tierCost } from '../src/quoteGiftPair.js'
import { projectCorporateProduct } from '../netlify/functions/lib/customerCatalogue.js'
import { portalPriceList } from '../src/customer/portalPriceList.js'

const item={...product,id:'sample',name:'Test set',set_costing_revision:'r1'}
const groups=[{id:'trade',markup:1.5}]
const terms=()=>withSetTerms({...draft(),revision:'r1'},[{quantity:500,production_lead_time_days:30}])
const preview=(d=terms(),p=parts,fx=rates)=>setPublicationPreview(item,d,p,fx,groups)
const published=async d=>({...item,...(await preview(d)).fields,prices_published_at:true})
test('sets reprice every tier for a group and an override and leave fixed tiers unchanged',async()=>{
  const d=terms()
  d.variants[1].mode='fixed'
  await assert.rejects(preview(d),/positive HKD/)
  d.variants[1].terms.forEach((t,i)=>{ t.fixed_hkd=120-i; t.lead_time_days=32+i })
  const product=await published(d)
  const snapshot=portalPublication(product)
  assert.deepEqual(standardQuoteTiers(product),[])
  for(const [buyer,expected] of [[{},65],[{pricing_group:'trade'},49],[{pricing_group:'trade',corp_markup_override:3},98]]){
    const price=portalPrice(snapshot,buyer,groups)
    const view=projectCorporateProduct(product,[],price,{})
    assert.equal(view.options[0].tiers[0].price_hkd,expected)
    assert.equal(view.options[0].tiers[0].lead_time_days,30)
    assert.deepEqual(view.options[1].tiers.map(t=>[t.price_hkd,t.lead_time_days]),[[120,32],[119,33],[118,34]])
    assert.doesNotMatch(JSON.stringify(view),/estimated|cost|markup|quote|supplier|source|fixed|signature|delta|revision|notes/i)
    const list=portalPriceList({products:[view],cards:[view],profile:{base_currency:'HKD'},rates})
    assert.equal(list.rows.length,6)
    assert.equal(list.rows[4].setSize,'Set of 4')
    assert.deepEqual(list.rows.map(r=>r.leadDays),[30,null,null,32,33,34])
    assert.ok(list.rows.every(r=>!r.pattern && !r.packaging))
    assert.equal(list.rows[4].price,119)
    assert.deepEqual(setAmount(view.options[1].tiers,1000,{base_currency:'USD'}, {USD:7.8}),{unit_price:15.26,line_total:15260})
  }
  assert.equal(portalPublication({...product,id:'copy'}),null)
  assert.equal(portalPublication({...product,pricing_summary:product.pricing_summary.slice(1)}),null)
  assert.equal(projectCorporateProduct({...product,active:false},[],{},{}),null)
})
test('review binds saved revision, quantity, pinned supplier breaks, rates, leads and prior publication',async()=>{
  const first=await preview()
  assert.equal(first.estimated,true)
  for (const mutate of [
    (d,p)=>p[0].qty_per_product++, (d,p)=>p[2].quotes[0].volume_tiers[2].unit_cost+=0.0001,
    (d,p,r)=>r.RMB+=0.001, d=>d.variants[0].terms[0].lead_time_days++,d=>d.variants[1].lines[0].qty++,
  ]){
    const args=[terms(),structuredClone(parts),{...rates}]
    mutate(...args)
    const next=await preview(...args)
    assert.notEqual(next.request.expected,first.request.expected)
    assert.notEqual(next.fields.prices_signature,first.fields.prices_signature)
  }
  await assert.rejects(preview({...terms(),revision:'old'}),/Reload/)
  await assert.rejects(preview(terms(),parts,{}),/rates/)
  const product=await published(terms())
  assert.notEqual((await setPublicationPreview(product,terms(),parts,rates,groups)).request.expected,first.request.expected)
})
test('distinct set keys and frozen quote costs, names, units, totals and PI tier',async()=>{
  const product=await published(terms())
  const choices=setChoices(product,{key:'products:sample'})
  const lines=choices.map(choice=>setQuoteLine(choice,{product_id:'sample',product_name:'Test set',
    tiers:choice.referenceTiers.map(t=>({quantity:t.quantity,price:t.price_hkd}))}))
  assert.deepEqual(lines.map(quoteItemKey),choices.map(c=>c.key))
  assert.equal(new Set(lines.map(quoteItemKey)).size,2)
  const options=portalPrice(portalPublication(product),null,[]).options
  assert.deepEqual(options.map(optionKey),lines.map(l=>l.set_key))
  assert.equal(tierCost(lines[1],1000,1,105).cost.toFixed(4),(44.82*rates.RMB).toFixed(4))
  const order=quoteItemToOrderLine({...lines[1],tiers:lines[1].tiers.slice(1)},0)
  assert.equal(order.description,'Test set — Set of 4')
  assert.equal(order.unit,'set')
  assert.equal(order.qty_ordered*order.unit_price,105000)
  assert.equal(order.matched_product_ref.id,'sample')
  assert.deepEqual(setChoices({}, {id:'old'}),[{id:'old'}])
})
