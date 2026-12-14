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
