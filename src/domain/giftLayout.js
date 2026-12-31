import { classifyGift, giftCategory, availableGiftGroups } from './giftCategories.js'
import { versionCards, validGroupId } from './corporateGroup.js'
import { sortDisplay } from './corporateDisplay.js'
import { isGifImageUrl } from '../imageDownloadUrl.js'

export function fallbackPhoto(ref) {
  if (typeof ref !== 'string') return null
  const parts = ref.split('/')
  return parts.length === 2 && parts.every(validGroupId) ? {productId:parts[0],imageId:parts[1]} : null
}

// The private layout contains product and image IDs only. Resolve it after
// permission filtering, including the photos of secondary versions.
export function buyerGiftLayout(products, layouts, sensitive) {
  if (!layouts) return {}
  const byId = new Map(products.map(p=>[p.id,p]))
  const cards = versionCards(products,products).filter(p=>!sensitive || p.heroImage)
  const result = {}
  for (const {id} of availableGiftGroups(cards.map(giftCategory))) {
    const config = layouts[id]
    if (!config) continue
    const members = cards.filter(p=>classifyGift(p)[0]===id)
    if (!members.length) continue
    const projected = {}
    const base = p=>p.versions?.map(v=>v.id) || [p.id]
    if (Array.isArray(config.order) && config.order.length && Array.isArray(config.pinned)) {
      const ranked = new Set(config.order)
      projected.order = sortDisplay(members, config, p=>base(p).find(key=>ranked.has(key)) || p.id).map(p=>p.id)
    }
    // Always resolve against this buyer's filtered images, including after a re-tag.
    function resolve(pick) {
      if (!validGroupId(pick?.productId) || !validGroupId(pick.imageId) ||
          !members.some(p=>base(p).includes(pick.productId))) return
      const image = byId.get(pick.productId)?.images.find(im=>im.id===pick.imageId)
      if (image && !isGifImageUrl(image.file_url)) return image
    }
    const primary = resolve(config.photo)
    const alternative = config.photo && resolve(fallbackPhoto(config.fallback))
    const fallback = alternative && !alternative.branded_for_customer_id && alternative.file_url
    if (primary) projected.photo = primary.file_url
    if (fallback && fallback !== projected.photo) {
      if (primary) projected.fallback = fallback // also recover from a broken primary URL
      else projected.photo = fallback
    }
    if (projected.order || projected.photo) result[id] = projected
  }
  return result
}
