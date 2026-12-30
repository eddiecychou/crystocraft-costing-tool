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
