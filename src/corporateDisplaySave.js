import { doc, runTransaction } from 'firebase/firestore'
import { visibleCorporate, visibleCorporateImage } from './domain/corporatePublication.js'
import { isGifImageUrl } from './imageDownloadUrl.js'
import { fallbackPhoto } from './domain/giftLayout.js'
import { sameGroup } from './domain/corporateGroup.js'

export function saveDisplay(db, cards, revision, drafts = {}, updateDefault = true) {
  const ref = doc(db, 'catalogue_display', 'corporate')
  const order = [], pinned = [], covers = [], changes = []
  for (const card of cards) {
    if (card.cover) covers.push(card.cover)
    for (const { product, active } of card.rows) {
      order.push(product.id)
      if (card.pinned) pinned.push(product.id)
      if (active !== (product.active !== false)) changes.push({ product, active })
    }
  }
  if (changes.length > 450) throw Error('Change visibility for up to 450 products at a time.')
  return runTransaction(db, async tx => {
    const saved = await tx.get(ref)
    if ((saved.data()?.revision ?? 0) !== revision) throw Error('Display order changed. Reopen this page to review.')
    const previous = saved.data()
    // A category save must not initialise or reorder the All gifts list.
    const base = updateDefault ? {order,pinned,covers} : {
      order:previous?.order || [], pinned:previous?.pinned || [], covers:previous?.covers || [],
    }
    const categories = {...previous?.categories}
    const custom = new Map()
    async function checkCover(pick, before, unbranded = false) {
      if (!pick || (before?.productId===pick.productId && before?.imageId===pick.imageId)) return
      const row = cards.flatMap(c=>c.rows).find(r=>r.product.id===pick.productId)
      const product = doc(db,'products',pick.productId)
      const live = (await tx.get(product)).data()
      const image = (await tx.get(doc(db,'products',pick.productId,'images',pick.imageId))).data()
      if (!row?.active || !live || !visibleCorporate({...live,active:row.active}) ||
        live.active!==row.product.active || live.name!==row.product.name || live.category!==row.product.category ||
        live.gift_category!==row.product.gift_category ||
        ((live.portal_group || row.product.portal_group) && !sameGroup(live.portal_group,row.product.portal_group)) ||
        !image || !visibleCorporateImage(image,{sensitive:false}) || isGifImageUrl(image.file_url))
        throw Error('This cover is no longer available. Choose another photo.')
      if (unbranded && image.branded_for_customer_id)
        throw Error('The fallback is now branded. Choose an unbranded photo or use Automatic.')
    }
    for (const [key, draft] of Object.entries(drafts)) {
      let before = previous?.categories?.[key]
      if (key.startsWith('custom-')) {
        const target = doc(db,'catalogue_display','corporate','custom',key)
        const saved = (await tx.get(target)).data()
        if (!saved) throw Error('Category changed. Reopen Display order.')
        before = saved.layout
        custom.set(key,target)
      }
      categories[key] = draft
      if (draft.fallback === null) {
        categories[key] = {...draft}
        delete categories[key].fallback
      }
      await checkCover(draft.photo, before?.photo)
      await checkCover(fallbackPhoto(draft.fallback), fallbackPhoto(before?.fallback), true)
    }
    const refs = changes.map(({ product }) => doc(db, 'products', product.id))
    const snapshots = await Promise.all(refs.map(r => tx.get(r)))
    snapshots.forEach((snap, i) => {
      const live = snap.data(), { product, active } = changes[i]
      if (!live || live.gift_category !== product.gift_category || live.active !== product.active || live.status !== product.status || live.name !== product.name ||
          ((product.portal_group || live.portal_group) && !sameGroup(product.portal_group, live.portal_group)))
        throw Error('A version changed. Reopen this page to review.')
      tx.update(refs[i], { active })
    })
    for (const [key,target] of custom) {
      tx.update(target,{layout:categories[key]})
      delete categories[key]
    }
    if (custom.size || previous?.custom_layouts) base.custom_layouts = true
    tx.set(ref, { ...base, ...(Object.keys(categories).length && {categories}), revision:revision + 1 })
  })
}
