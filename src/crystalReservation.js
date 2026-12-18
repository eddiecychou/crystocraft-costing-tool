import { crystalRequirement, totalStones } from './crystalBom.js'
import { rangeQuoteChoices } from './rangeQuote.js'

const norm = value => String(value ?? '').trim().toUpperCase()
const valid = qty => Number.isSafeInteger(qty) && qty > 0

export function rangeLink(line) {
  const ref = line.matched_product_ref
  return ref?.collection === 'range_products' && typeof ref.id === 'string' && !ref.id.includes('/') ? ref.id : ''
}

// Compare only exact, linked order SKUs. A design can have several colours
// per finish and a running number after the colour, including on retired SKUs.
export function crystalPlan(lines, products, stock, failures = new Map()) {
  const required = new Map()
  const warnings = []
  const counts = new Map()
  for (const item of stock) counts.set(norm(item.code), (counts.get(norm(item.code)) || 0) + 1)
  for (const line of lines) {
    if (line.line_type === 'non_product') continue
    const sku = norm(line.item_code)
    const id = rangeLink(line)
    if (!id && line.line_type !== 'range' && (line.line_type === 'corp_gift' ||
        (line.line_type === 'ad_hoc' && !sku))) continue
    const warn = reason => warnings.push((sku || 'Line ' + (line.line_no ?? '?')) + ' · ' + reason)
    if (line.match_status === 'unmatched') { warn('Check unmatched product'); continue }
    if (failures.has(id)) { warn(failures.get(id)); continue }
    const product = products.get(id)
    if (!product) { warn('Check Range product link'); continue }
    const qty = Number(line.qty_ordered)
    if (!valid(qty) || !/^(PCS?|PIECES?)$/.test(norm(line.unit))) {
      warn('Check quantity and unit in pieces'); continue
    }
    let result, expected
    try {
      const matches = rangeQuoteChoices(product).filter(c => sku && norm(c.sku) === sku)
      const colors = new Set(matches.map(c => c.colorCode))
      const color = matches[0]?.colorCode
      if (!color || colors.size !== 1) { warn('Check plating and crystal choice'); continue }
      const bom = product.crystal_components
      if (bom?.source === 'erp-rescue') warn('Confirm inferred recipe')
      result = crystalRequirement(bom, color, stock)
      expected = totalStones(bom)
    } catch {
      warn('Cannot calculate this recipe. Check the product BOM.')
      continue
    }
    if (!result.lines.length && !result.unresolved.length) warn('No crystal BOM')
    for (const u of result.unresolved) {
      const detail = u.code || [u.shape, u.size, u.colour].join(' ')
      warn((u.reason === 'mix-not-defined' ? 'Missing recipe ' : 'Missing stock code for ') + detail)
    }
    if (expected && !result.unresolved.length && result.lines.reduce((n, l) => n + l.qty, 0) !== expected) {
      warn('Recipe count differs from BOM positions'); continue
    }
    for (const part of result.lines) {
      const amount = qty * part.qty
      if (!valid(part.qty) || !valid(amount)) { warn('Invalid BOM quantity'); continue }
      if (part.alternatives?.length) {
        warn('Choose ' + amount + ' pcs from ' + [part.crystal, ...part.alternatives].map(c => c.code).join(' / '))
        continue
      }
      const key = part.crystal.id
      if (!key || counts.get(norm(part.code)) !== 1) { warn('Check stock identity for ' + part.code); continue }
      const entry = required.get(key) || { id: key, code: part.code, name: part.crystal.name, qty: 0, sources: [] }
      entry.qty += amount
      entry.sources.push(sku + ' × ' + qty + ' × ' + part.qty)
      required.set(key, entry)
    }
  }
  if (!required.size && !warnings.length) warnings.push('No saved Range lines to compare.')
  return { required, warnings, partial: failures.size > 0 }
}

export function compareCrystals(plan, rows, byId) {
  const entries = new Map([...plan.required].map(([id, part]) => [id, { ...part, actual: 0 }]))
  for (const row of rows) {
    const id = row.crystal_id || row.item_id
    if (!id || !(Number(row.qty) > 0)) continue
    const entry = entries.get(id) || { id, code: row.code || byId[id]?.code || id, name: byId[id]?.name, qty: 0, actual: 0 }
    entry.actual += Number(row.qty)
    entries.set(id, entry)
  }
  return [...entries.values()].map(entry => {
    const delta = entry.actual - entry.qty
    const status = !entry.qty ? (plan.warnings.length ? 'Unverified' : 'Extra')
      : !entry.actual ? 'Missing' : !delta ? (plan.partial ? 'Review' : 'Match') : delta < 0 ? 'Short' : plan.warnings.length ? 'Review' : 'Over'
    return { ...entry, status, delta }
  })
}
