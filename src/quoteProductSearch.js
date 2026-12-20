import { linkedQuotePairs } from './quoteGiftPair.js'

// Old Crystocraft Range lines without a variant index only identify a SKU. Keep them
// excluded conservatively; indexed lines exclude only the exact source variant.
export function isQuoteChoiceSaved(choice, existingKeys) {
  return existingKeys.has(choice.key) || existingKeys.has(choice.legacyKey)
}

export function filterQuoteChoices(choices, search, existingKeys = []) {
  const existing = new Set(existingKeys)
  const term = String(search || '').trim().toLowerCase()
  return choices.filter(p => !isQuoteChoiceSaved(p, existing) && matches(p, term))
}

function matches(p, term) {
  return !term || [p.name, p.category, p.sku, p.detail, p.design_code]
    .some(value => String(value || '').toLowerCase().includes(term))
}

// Check membership before searching. A single matching name or label should
// reveal the comparison, but never bring back an already quoted product.
export function quotePickerRows(choices, search, existingKeys) {
  const available = filterQuoteChoices(choices, '', existingKeys)
  const term = String(search || '').trim().toLowerCase()
  const pairs = new Map()
  for (const pair of linkedQuotePairs(available)) {
    for (const member of pair.members) pairs.set(member, pair)
  }
  const rows = new Map()
  for (const choice of available) {
    const pair = pairs.get(choice)
    if (pair) {
      const { title, labels } = pair.group
      if (matches(choice, term) || [title, ...labels].some(text => text.toLowerCase().includes(term))) {
        rows.set(pair, pair)
      }
    } else if (matches(choice, term)) {
      const key = choice.group || choice.key
      if (!rows.has(key)) rows.set(key, { members: [] })
      rows.get(key).members.push(choice)
    }
  }
  return [...rows.values()]
}
