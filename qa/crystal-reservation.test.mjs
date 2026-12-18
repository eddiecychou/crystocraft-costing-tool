import { loadCrystalPreview } from '../src/crystalPreview.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crystalPlan, compareCrystals } from '../src/crystalReservation.js'

const stock = ['18','32','26'].map(size => ({ id:size, code:'C01-1028-'+size+'-999', colour:'AB' }))
const product = {
  id:'fictional', design_no:'9999', format_code:'001', status:'retired',
  variants:['C','G'].map(plating_code => ({brand_code:'D', plating_code, running_no:'2', crystal_colors:['MX','AB','M1']})),
  crystal_components:{
    positions:['18','32'].map(size => ({size,shape:'chaton',qty:1})),
    mixes:{MX:stock.slice(0,2).map(c => ({code:c.code,qty:1}))},
  },
}
const line = (suffix, qty_ordered) => ({item_code:'D9999-001-'+suffix, qty_ordered, unit:'pcs',
  matched_product_ref:{collection:'range_products',id:'fictional'}})
const build = (lines, items=stock, p=product) => crystalPlan(lines,new Map([[p.id,p]]),items)
const plan = build([line('CMX2',5),line('GMX2',7)])
test('retired Chrome and Gold mix with running number adds shared stones once', () => {
  assert.deepEqual(plan.warnings,[])
  assert.deepEqual([...plan.required.values()].map(e=>e.qty),[12,12])
})
test('duplicate entries, manual substitution and quantity differences remain visible', () => {
  const compare = qty => compareCrystals(plan,[{item_id:'18',qty:5},{item_id:'18',qty},{item_id:'26',qty:12}],{})
  assert.deepEqual(compare(7).map(e=>e.status),['Match','Missing','Extra'])
  assert.equal(compare(4)[0].delta,-3)
  assert.equal(compare(4)[0].status,'Short')
  assert.equal(compare(8)[0].status,'Over')
  assert.deepEqual(compareCrystals(plan,[{crystal_id:'18',qty:12}],{}).map(e=>e.actual),[12,0])
})
test('mono colours must be unique, ambiguous suppliers require staff choice', () => {
  assert.equal(build([line('CAB2',4)]).required.size,2)
  const partial = build([line('CAB2',4)], [...stock,{...stock[0],id:'other',code:'C01-1088-18-888'}])
  assert.match(partial.warnings[0],/Choose 4/)
  assert.equal(partial.required.size,1)
  assert.equal(compareCrystals(partial,[{item_id:'other',qty:4}],{}).at(-1).status,'Unverified')
})
test('missing link, wrong SKU, undefined recipe, missing stock, non-piece units and bad counts never silently match', () => {
  for(const l of [line('CM12',1),line('XMX2',1),line('CMX2',0),{...line('CMX2',5),unit:'ctn'},
    {...line('CMX2',1),matched_product_ref:null}]) {
    const result = build([l])
    assert.equal(result.required.size,0)
    assert.ok(result.warnings.length)
  }
  assert.match(build([line('CMX2',2)],stock.slice(1)).warnings[0],/Missing stock/)
  assert.match(build([line('CMX2',2)],stock,{...product,crystal_components:{...product.crystal_components,
    mixes:{MX:[{code:stock[0].code,qty:1}]}}}).warnings[0],/count differs/)
})

const mixed = [line('CMX2',5),line('GMX2',7),{
  ...line('CMX2',3), matched_product_ref:{collection:'range_products',id:'other'},
}]
async function preview(options) {
  const states = []
  await loadCrystalPreview({
    readLines: async () => mixed, readProduct: async () => product,
    active: () => true, publish: state => states.push(state),
    timeoutMs: 30, pauseMs: 0, ...options,
  })
  return states
}
const calculate = s => crystalPlan(s.lines,s.products,stock,s.failures)

test('retry order and temporary product failures once without repeating successful product reads', async () => {
  let attempts = 0
  const calls = []
  const states = await preview({
    readLines: async () => {
      if (!attempts++) throw {code:'unavailable'}
      return mixed
    },
    readProduct: async id => {
      calls.push(id)
      if (id === 'other' && calls.length === 2) throw {code:'aborted'}
      return product
    },
  })
  assert.equal(attempts,2)
  assert.deepEqual(calls,['fictional','other','other'])
  assert.deepEqual(states.map(s=>s.retrying),[true,true,false])
  assert.equal(calculate(states[1]).required.get('18').qty,12)
  assert.equal(calculate(states[2]).required.get('18').qty,15)
  assert.deepEqual(calculate(states[2]).warnings,[])
})

test('timed out product leaves partial BOM, late results and comparisons cannot change manual selections', async () => {
  const late = []
  const states = await preview({readProduct: id => id === 'other' ? new Promise(resolve=>late.push(resolve)) : product})
  assert.equal(late.length,2)
  late.forEach(resolve=>resolve(product))
  await new Promise(resolve=>setTimeout(resolve,0))
  assert.equal(states.length,2)
  const partial = calculate(states.at(-1))
  assert.match(partial.warnings[0],/D9999-001-CMX2.*timed out/)
  const rows = Object.freeze([Object.freeze({item_id:'18',qty:12}),Object.freeze({item_id:'26',qty:21})])
  assert.deepEqual(compareCrystals(partial,rows,{}).map(e=>e.status),['Review','Missing','Unverified'])
  const recovered = calculate((await preview()).at(-1))
  assert.deepEqual(compareCrystals(recovered,rows,{}).map(e=>e.status),['Short','Missing','Extra'])
  assert.equal(rows[1].qty,21)
})

test('missing and denied products give distinct warnings without automatic retries', async () => {
  let calls = 0
  const states = await preview({readProduct: async id => {
    calls++
    if (id === 'other') throw {code:'permission-denied'}
  }})
  assert.equal(calls,2)
  const result = calculate(states[0])
  assert.match(result.warnings[0],/not found/)
  assert.match(result.warnings.at(-1),/access denied/)
  assert.equal(result.required.size,0)
})

test('failed line reads stop before products and stale previews never publish', async () => {
  let calls = 0, active = true
  const failed = await preview({readLines: async () => {calls++; throw {code:'unavailable'}}})
  assert.equal(calls,2)
  assert.match(failed.at(-1).error,/Order lines unavailable/)
  const denied = await preview({readLines: async () => {throw {code:'permission-denied'}}})
  assert.equal(denied.length,1)
  assert.match(denied[0].error,/access denied/)
  assert.deepEqual(await preview({active:()=>active,readProduct:()=>{active=false;return product}}),[])
})

test('a malformed recipe does not discard other resolved requirements',async () => {
  const states = await preview({readProduct: id => id === 'other' ? {...product,variants:[null]} : product})
  const result = calculate(states[0])
  assert.equal(result.required.get('18').qty,12)
  assert.ok(result.warnings.length)
})
