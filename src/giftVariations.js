// A variation belongs to one quote line, never the underlying catalogue product.
export const isGiftItem = item => !!item.product_id && !item.is_custom &&
  (!item.product_collection || item.product_collection === 'products')

export const variationKey = text => String(text || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

export function quoteLineName(item) {
  const name = item.product_name || ''
  return isGiftItem(item) && item.gift_variation ? `${name} — ${item.gift_variation}` : name
}
