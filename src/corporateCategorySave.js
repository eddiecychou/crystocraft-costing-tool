import { collection, doc, getDoc, getDocs, runTransaction, serverTimestamp } from 'firebase/firestore'
import { categoryChoice, cleanGiftLabel, giftCategory, productTypeFor } from './domain/giftCategories.js'
import { sameGroup, validGroup } from './domain/corporateGroup.js'
import { displayCategory } from './domain/corporateDisplay.js'
import { productFormPatch } from './productFormFields.js'

const registry = ['catalogue_display','corporate','custom']
const stale = () => Error('This category or product group changed. Your draft has been kept. Review the latest products before retrying.')

export async function loadGiftChoices(db) {
  const snapshot = await getDocs(collection(db,...registry))
  return snapshot.docs.map(d=>{
    const choice = categoryChoice(d.data().label)
    return choice?.id===d.id ? choice : null
  }).filter(Boolean)
}

// Match the visible card even when editing a hidden or secondary version.
export async function loadCategoryCard(db, id, record, read = getDoc) {
  const group = record.portal_group
  const single = {rows:[{product:{...record,id}}]}
  if (!validGroup(group,id)) return single
  const rows = await Promise.all(group.ids.map(async key=>{
    const p = key===id ? record : (await read(doc(db,'products',key))).data()
    return p && p.category===record.category && sameGroup(group,p.portal_group) ? {product:{...p,id:key}} : null
  }))
  return rows.every(Boolean) ? {title:group.title,rows} : single
}

export function newGiftChoice(text, choices) {
  const label = cleanGiftLabel(text)
  const choice = categoryChoice(label)
  if (!choice) throw Error('Enter a category of up to 48 characters without slashes, angle brackets or reserved names.')
  if (!choice.id.startsWith('custom-') || choices.some(g=>g.id===choice.id))
    throw Error('This category already exists. Select it from the list.')
  return choice
}

export async function saveGiftProduct(db, {id,card,baseline,payload,choice,register}) {
  const ref = id ? doc(db,'products',id) : doc(collection(db,'products'))
  await runTransaction(db, async tx=>{
    const live = id ? (await tx.get(ref)).data() : null
    const patch = id ? productFormPatch(baseline,payload,live) : {...payload,category:productTypeFor(choice),heroImage:null,createdAt:serverTimestamp()}
    const moved = !id || displayCategory(card).id!==choice.id
    // Preserve the selected category when an old name-based match is renamed.
    const assign = moved || (patch.name && !live?.gift_category && card?.rows.length===1 && giftCategory({...live,name:patch.name}).id!==choice.id)
    const peers = []
    if (id && assign) {
      const original = card.rows.find(r=>r.product.id===id).product
      if ((original.portal_group || live.portal_group) && !sameGroup(original.portal_group,live.portal_group)) throw stale()
      const current = await loadCategoryCard(db,id,live,r=>tx.get(r))
      if (current.rows.length!==card.rows.length) throw stale()
      current.rows.forEach(({product:p},i)=>{
        const old = card.rows[i].product
        if (p.id!==old.id || p.gift_category!==old.gift_category || p.category!==old.category ||
            p.active!==old.active || p.status!==old.status || p.name!==old.name) throw stale()
        if (p.id!==id) peers.push(doc(db,'products',p.id))
      })
    }
    if (assign && choice.id.startsWith('custom-')) {
      const category = doc(db,...registry,choice.id)
      const existing = (await tx.get(category)).data()
      if (existing && existing.label!==choice.label) throw Error('A matching category already exists. Use “'+existing.label+'” instead.')
      if (!existing) {
        if (!register) throw stale()
        tx.set(category,{label:choice.label})
      }
    }
    if (assign) patch.gift_category = choice.label
    for (const peer of peers) tx.update(peer,{gift_category:choice.label,updatedAt:serverTimestamp()})
    if (Object.keys(patch).length) {
      const fields = {...patch,updatedAt:serverTimestamp()}
      if (id) tx.update(ref,fields)
      else tx.set(ref,fields)
    }
  })
  return ref.id
}
