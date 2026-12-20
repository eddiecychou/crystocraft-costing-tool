// A variation belongs to one quote line, never the underlying catalogue product.
export const isGiftItem = item => !!item.product_id && !item.is_custom &&
  (!item.product_collection || item.product_collection === 'products')

export const variationKey = text => String(text || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

export function quoteLineName(item) {
  const name = item.gift_pair?.title || item.product_name || ''
  if (!isGiftItem(item)) return name
  const details = [item.gift_variation, ...optionFields.map(k => item.gift_options?.[k]?.label)].filter(Boolean)
  return details.length ? name + ' — ' + details.join(' · ') : name
}

export const optionFields = ['pattern', 'packaging', 'colour']
// Quoting linked versions is explicit. Ordinary quotes group only within one
// product as before, regardless of later changes to the storefront.
export const giftGroupKey = row => row.gift_pair
  ? 'pair:' + JSON.stringify(row.gift_pair.ids) : 'product:' + row.product_id
export const sameGift = (a,b) => isGiftItem(a) && isGiftItem(b) && giftGroupKey(a) === giftGroupKey(b)

export function removeGiftLine(items, item) {
  return items.filter(row => row.id !== item.id).map(row => item.gift_pair && sameGift(row, item)
    // Removing the selected version must not silently select its alternative.
    ? { ...row, gift_pair: null, gift_choice: includedInPI(row) ? null : 'option' } : row)
}
export const isAlternative = item => isGiftItem(item) && !!item.gift_choice
export const includedInPI = item => !isAlternative(item) || item.gift_choice === 'selected'

export function selectionIssue(items) {
  const groups = new Map()
  for (const row of items.filter(isGiftItem)) {
    const key = giftGroupKey(row)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  for (const group of groups.values()) {
    const pair = group[0].gift_pair
    if (pair && (group.length !== 2 || !Array.isArray(pair.ids) || pair.ids.length !== 2 ||
        new Set(pair.ids).size !== 2 || !pair.ids.every(id => group.some(row => row.product_id === id)) ||
        !group.every(row => row.gift_pair.title === pair.title && ['option','selected'].includes(row.gift_choice)))) {
      return 'Review both linked versions before converting to PI.'
    }
    if (!group.some(isAlternative)) continue
    if (!group.every(isAlternative) || group.filter(includedInPI).length !== 1)
      return 'Choose one option for ' + (pair?.title || group[0].product_name) + ' and save before converting to PI.'
    if (pair) {
      const tier = group.find(includedInPI).tiers?.[0]
      if (![tier?.quantity, tier?.price].every(n => Number.isFinite(Number(n)) && Number(n) > 0))
        return 'Enter the selected quantity and price for ' + pair.title + ' before converting to PI.'
    }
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
  const tiers = item.tiers?.length ? item.tiers : [{quantity:item.quantity ?? '',price:item.price ?? item.price_hkd ?? ''}]
  return tiers.map(tier => {
    const saved = Number(tier.price ?? tier.price_hkd ?? 0)
    // A packaging surcharge alone is not a selling price for an unpriced gift.
    if (saved === 0) return { ...tier }
    const price = delta === 0 ? saved : Number((saved + delta).toFixed(6))
    if (!Number.isFinite(price) || price < 0) throw new Error('Check the adjustments. A tier price would be invalid.')
    return { ...tier, price }
  })
}

export function configureGift(items, source, {options, alternatives, newId}) {
  const row = items.find(i => i.id === source.id)
  if (!row || !isGiftItem(row)) throw new Error('Reopen the product line.')
  if (row.gift_pair && (newId || !alternatives)) throw Error('Edit this version on its own quote line.')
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
