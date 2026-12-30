import { costToHKD, normalizeCostCurrency } from '../costCurrency.js'
import { DEFAULT_MARKUP } from '../pricingCore.js'

const positive = n => Number.isSafeInteger(n) && n > 0
const amount = x => (typeof x === 'number' || (typeof x === 'string' && x.trim())) &&
  Number.isFinite(Number(x)) && Number(x) >= 0

// A recipe only pins references and usage. Never embed a supplier record in a product.
export function setRecipe(label, parts, uses = 1, base = 1) {
  return { label, lines: parts.map(part => {
    const quotes = part.quotes || []
    const matches = quotes.filter(q => q.notes?.trim().toLowerCase().split(/\s*·\s*/)[0] === label.toLowerCase())
    const specific = quotes.some(q => /^set of \d+\s*·/i.test(q.notes || ''))
    const quote = specific ? (matches.length === 1 ? matches[0] : null) : quotes.find(q => q.is_preferred)
    const count = Number(part.qty_per_product ?? 1)
    return { part: part.id, qty: specific ? 1 : (count === base ? uses : count), quote: quote?.id || '' }
  }) }
}

// Only propose a starting draft. An admin must check each use and explicitly save it.
export function suggestSets(product, parts, tiers) {
  const options = product.corporate_options || []
  const rows = options.filter(o => /^Set of [1-9]\d*$/i.test(o.pattern) && o.with != null)
  const count = row => Number(row.pattern.split(' ').at(-1))
  const base = rows.find(r => r.with === 0)
  const variants = base && rows.length > 1
    ? rows.map(row => setRecipe(row.pattern, parts, count(row), count(base)))
    : []
  const orders = new Set(tiers.map(t => t.quantity))
  // Offer shared price breaks for set-specific packaging sold one per set.
  if (variants.length) for (const part of parts) {
    const breaks = variants.map(v => {
      const line = v.lines.find(l => l.part === part.id)
      const quote = part.quotes?.find(q => q.id === line?.quote)
      if (line?.qty !== 1 || !/^SET OF \d+\s*·/i.test(quote?.notes || '') || !Array.isArray(quote.volume_tiers)) return []
      return quote.volume_tiers.map(t => Number(t.min_qty)).filter(positive)
    })
    for (const n of breaks[0]) if (breaks.every(b => b.includes(n)) && orders.size < 30) orders.add(n)
  }
  return { quantities: [...orders].sort((a,b) => a-b), variants }
}

export function costSet(recipe, sets, parts, rates) {
  if (!positive(sets)) throw Error('Enter a whole number of sets.')
  if (!Array.isArray(recipe.lines) || !recipe.lines.length ||
      new Set(recipe.lines.map(l => l.part)).size !== recipe.lines.length) throw Error('Check the components.')
  const items = []
  let costHKD = 0
  const totals = {}
  function add(currency, value) {
    const code = normalizeCostCurrency(currency)
    const converted = costToHKD(value, code, rates)
    if (converted == null) throw Error('Check exchange rates for ' + (code || 'a missing currency') + '.')
    costHKD += converted
    totals[code] = (totals[code] || 0) + value
  }
  for (const line of recipe.lines) {
    if (line.qty === 0) continue
    const part = parts.find(p => p.id === line.part)
    if (!part) throw Error('Component removed. Review this set.')
    const q = part.quotes?.find(q => q.id === line.quote)
    const pieces = line.qty * sets
    if (!positive(line.qty) || !positive(pieces)) throw Error('Check quantity for ' + part.name)
    if (!q) throw Error('Choose a quote for ' + part.name)
    const pack = q.notes?.trim().match(/^set of (\d+)\s*·/i)
    const size = recipe.label.trim().match(/^set of (\d+)$/i)
    if (pack && size && pack[1] !== size[1]) throw Error('Choose the matching Set of ' + size[1] + ' quote.')
    if (q.moq != null && Number(q.moq) > pieces) throw Error(part.name + ' requires at least ' + q.moq + ' units.')
    const breaks = q.volume_tiers ?? []
    if (!Array.isArray(breaks) || breaks.some(t => !positive(Number(t.min_qty)) || !amount(t.unit_cost)) ||
        new Set(breaks.map(t => Number(t.min_qty))).size !== breaks.length) throw Error('Check volume prices for ' + part.name)
    const match = breaks.filter(t => Number(t.min_qty) <= pieces).sort((a,b) => b.min_qty - a.min_qty)[0]
    if (breaks.length && !match) throw Error('Below first quoted quantity for ' + part.name)
    const unit = match ? match.unit_cost : q.unit_cost
    if (!amount(unit) || (q.tooling_sample_cost != null && !amount(q.tooling_sample_cost))) throw Error('Check price for ' + part.name)
    add(q.unit_cost_currency, Number(unit) * line.qty)
    if (Number(q.tooling_sample_cost)) add(q.tooling_sample_cost_currency, Number(q.tooling_sample_cost) / sets)
    items.push({ name: part.name, option: q.notes?.match(/^SET OF \d+/i)?.[0] || '', qty: line.qty, pieces, currency: normalizeCostCurrency(q.unit_cost_currency),
      unit: Number(unit), estimated: !!match && Number(match.min_qty) !== pieces })
  }
  if (!items.length || !(costHKD > 0) || !Number.isFinite(costHKD)) throw Error('Include at least one priced component.')
  return { sets, items, totals, costHKD, estimated: items.some(i => i.estimated),
    standardHKD: Math.ceil(Number((costHKD * DEFAULT_MARKUP).toFixed(8))) }
}

export function reviewSets(draft, parts, rates) {
  const { variants, quantities } = draft
  if (!Array.isArray(quantities) || !quantities.length || quantities.length > 30 ||
      quantities.some(q => !positive(q)) || new Set(quantities).size !== quantities.length)
    throw Error('Enter 1–30 different whole order quantities.')
  if (!Array.isArray(variants) || !variants.length || variants.length > 12) throw Error('Add 1–12 set variations.')
  const labels = variants.map(r => r.label.trim().replace(/\s+/g,' '))
  if (labels.some(l => !l || l.length > 60) || new Set(labels.map(l => l.toLowerCase())).size !== labels.length)
    throw Error('Give each variation a unique name.')
  return variants.map((v,i) => ({ label: labels[i], prices: [...quantities].sort((a,b)=>a-b).map(n => {
    try { return costSet(v,n,parts,rates) }
    catch (e) { throw Error(labels[i] + ' · ' + n + ' sets · ' + e.message) }
  }) }))
}
