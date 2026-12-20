import { giftGroupKey, isAlternative, optionFields, selectionIssue, includedInPI } from './giftVariations.js'

// Alternatives share a product number or a saved linked pair.
// Ordinary lines (including order-together variations) keep their own rows.
export function quoteRows(items) {
  const groups = new Map()
  const rows = []
  for (const item of items) {
    if (!isAlternative(item)) {
      rows.push({ item })
      continue
    }
    const key = giftGroupKey(item)
    if (!groups.has(key)) {
      const options = []
      groups.set(key, options)
      rows.push({ options })
    }
    groups.get(key).push(item)
  }
  return rows
}

export function optionLetter(index) {
  let label = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    label = String.fromCharCode(65 + ((n - 1) % 26)) + label
  }
  return label
}

// Only the first tier of an included line contributes to the total.
export const firstTier = (item) =>
  (item.tiers?.length
    ? item.tiers
    : [{ quantity: item.quantity ?? '', price: item.price ?? item.price_hkd ?? '' }])[0]
export const tierAmount = (t) => (Number(t?.quantity) || 0) * (Number(t?.price ?? t?.price_hkd) || 0)

export const quantityLabel = (item, tier) => `${tier.quantity ?? ''} ${item.product_unit || 'pcs'}`

export function comparisonDetails(options) {
  const first = options[0].gift_pair
    ? { ...options[0], product_name: options[0].gift_pair.title } : options[0]
  const common = (key) => options.every((o) => o[key] === first[key])
  const sharedPhoto = common('_imageData') && first._imageData
  const sharedSpec = common('product_description') && first.product_description
  const sharedRemark = common('item_remarks') && first.item_remarks
  const fields = optionFields.filter((key) => options.some((o) => o.gift_options?.[key]?.label))
  const columns = fields.length ? fields : ['variation']
  const chosen = selectionIssue(options) ? null : options.find(includedInPI)
  const hasTiers = options.some((o) => o.tiers?.length > 1)
  const label = chosen
    ? 'Option ' + optionLetter(options.indexOf(chosen)) + ' selected'
    : 'Please choose one option'
  const instruction =
    label + (hasTiers ? '   ·   Each quantity is priced separately.' : '   ·   Prices are per option.')
  const notesFor = (item) =>
    [
      !first.gift_pair && item.product_name !== first.product_name && item.product_name,
      fields.length && item.gift_variation,
      !sharedSpec && item.product_description,
      !sharedRemark && item.item_remarks,
    ]
      .filter(Boolean)
      .join('\n')
  return { first, sharedPhoto, sharedSpec, sharedRemark, columns, chosen, instruction, notesFor }
}

export function totalCaption(rows, items) {
  const group = rows.length === 1 && rows[0].options
  if (group) {
    const selected = group.find(includedInPI)
    return selected
      ? `OPTION ${optionLetter(group.indexOf(selected))}   ·   ${quantityLabel(selected, firstTier(selected))}`
      : ''
  }
  return rows.some((row) => row.options) && items.some((item) => includedInPI(item) && item.tiers?.length > 1)
    ? 'Based on the first quantity shown for each included item'
    : ''
}
