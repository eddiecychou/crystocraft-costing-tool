// A variation belongs to one quote line, never the underlying catalogue product.
export const isGiftItem = item => !!item.product_id && !item.is_custom &&
  (!item.product_collection || item.product_collection === 'products')

export const variationKey = text => String(text || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

export function quoteLineName(item) {
  const name = item.product_name || ''
  if (!isGiftItem(item)) return name
  const details = [item.gift_variation, ...optionFields.map(k => item.gift_options?.[k]?.label)].filter(Boolean)
  return details.length ? name + ' — ' + details.join(' · ') : name
}

export const optionFields = ['pattern', 'packaging', 'colour']
export const sameGift = (a,b) => isGiftItem(a) && isGiftItem(b) && a.product_id === b.product_id
export const isAlternative = item => isGiftItem(item) && !!item.gift_choice
export const includedInPI = item => !isAlternative(item) || item.gift_choice === 'selected'

export function selectionIssue(items) {
  const groups = new Map()
  for (const row of items.filter(isGiftItem)) {
    if (!groups.has(row.product_id)) groups.set(row.product_id, [])
    groups.get(row.product_id).push(row)
  }
  for (const group of groups.values()) {
    if (!group.some(isAlternative)) continue
    if (!group.every(isAlternative) || group.filter(includedInPI).length !== 1)
      return 'Choose one option for ' + group[0].product_name + ' and save before converting to PI.'
  }
  return ''
}

export function setGiftMode(items, source, alternatives, selectedId) {
  return items.map(row => sameGift(row,source)
    ? { ...row, gift_choice: alternatives ? (row.id === selectedId ? 'selected' : 'option') : null }
    : row)
}

export function quoteOptionName(item) {
  const name = quoteLineName(item)
  if (!isAlternative(item)) return name
  return name + (includedInPI(item) ? ' (Selected)' : ' (Alternative)')
}

export function optionAdjustment(options, field) {
  return optionFields.reduce((sum,key) => sum + Number(options?.[key]?.[field] || 0), 0)
}

// Each saved tier already includes the adjustments. Reapply only the difference,
// retaining manual selling-price edits and the original supplier cost snapshot.
export function configuredTiers(item, options) {
  const delta = optionAdjustment(options,'price') - optionAdjustment(item.gift_options,'price')
  const tiers = item.tiers?.length ? item.tiers : [{quantity:item.quantity || 200,price:item.price_hkd || 0}]
  return tiers.map(tier => {
    const saved = Number(tier.price ?? tier.price_hkd ?? 0)
    const price = delta === 0 ? saved : Number((saved + delta).toFixed(6))
    if (!Number.isFinite(price) || price < 0) throw new Error('Check the adjustments. A tier price would be invalid.')
    return { ...tier, price }
  })
}

export function configureGift(items, source, {options, alternatives, newId}) {
  const row = items.find(i => i.id === source.id)
  if (!row || !isGiftItem(row)) throw new Error('Reopen the product line.')
  const clean = {}
  for (const key of optionFields) {
    const entry = options[key] || {}
    const label = (entry.label || '').trim()
    const price = Number(entry.price || 0), cost = Number(entry.cost || 0)
    if (!label && !price && !cost) continue
    if (!label || label.length > 50 || !Number.isFinite(price) || !Number.isFinite(cost))
      throw new Error('Enter an option name and valid adjustments for ' + key + '.')
    clean[key] = { label, price, cost }
  }
  const updated = { ...row, gift_options: clean, tiers: configuredTiers(row,clean) }
  const peers = items.filter(i => sameGift(row,i))
  if (peers.some(i => (newId || i.id !== row.id) && variationKey(quoteLineName(i)) === variationKey(quoteLineName(updated))))
    throw new Error('This option is already on the quotation. Change its pattern, packaging or colour.')
  let next
  if (newId) {
    const {createdAt, updatedAt, ...copy} = updated
    next = items.flatMap(i => i === row ? [i, {...copy,id:newId}] : [i])
  } else {
    next = items.map(i => i === row ? updated : i)
  }
  const selected = peers.find(i => i.gift_choice === 'selected')
  return setGiftMode(next, row, alternatives, selected?.id)
}
