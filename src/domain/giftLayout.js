import { classifyGift, giftGroups } from './giftCategories.js'
import { versionCards, validGroupId } from './corporateGroup.js'
import { sortDisplay } from './corporateDisplay.js'
import { isGifImageUrl } from '../imageDownloadUrl.js'

// The private layout contains product and image IDs only. Resolve it after
// permission filtering, including the photos of secondary versions.
export function buyerGiftLayout(products, layouts, sensitive) {
  if (!layouts) return {}
  const byId = new Map(products.map(p=>[p.id,p]))
  const cards = versionCards(products,products).filter(p=>!sensitive || p.heroImage)
  const result = {}
  for (const {id} of giftGroups) {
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
    const pick = config.photo
    if (validGroupId(pick?.productId) && validGroupId(pick.imageId) && members.some(p=>base(p).includes(pick.productId))) {
      const image = byId.get(pick.productId)?.images.find(im=>im.id===pick.imageId)
      if (image && !isGifImageUrl(image.file_url)) projected.photo = image.file_url
    }
    if (projected.order || projected.photo) result[id] = projected
  }
  return result
}
