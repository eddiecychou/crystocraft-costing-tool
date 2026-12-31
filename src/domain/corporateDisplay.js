import { giftCategory, availableGiftGroups } from './giftCategories.js'
import { completeGroups } from './corporateGroup.js'
import { visibleCorporate } from './corporatePublication.js'

// Only internal records and the server see the saved ID lists.
export function displayPlan(data) {
  const list = field => Array.isArray(data?.[field]) ? [...new Set(data[field].filter(id => typeof id === 'string' && id))] : []
  return { order: list('order'), pinned: list('pinned'), covers: list('covers') }
}

export function sortDisplay(items, plan, idOf) {
  const ranks = new Map(plan.order.map((id, i) => [id, i]))
  const pinned = new Set(plan.pinned)
  // Stable order for new products. They follow pins and precede manually ordered items.
  return [...items].sort((a,b) => Number(pinned.has(idOf(b))) - Number(pinned.has(idOf(a))) ||
    (ranks.get(idOf(a)) ?? -1) - (ranks.get(idOf(b)) ?? -1))
}

export function coverFor(members, plan) {
  const visible = members.filter(visibleCorporate)
  return visible.find(p => plan.covers.includes(p.id)) || visible[0] || members[0]
}

// Use the same title and product type the buyer sees. In Display order the
// row's unsaved visibility takes precedence over the stored active flag.
export function displayCategory({title,rows}) {
  const visible = rows.filter(({product,active=product.active})=>visibleCorporate({...product,active}))
  const members = visible.length ? visible : rows
  const {name,category,gift_category} = members[0].product
  return {...giftCategory({name,category,gift_category,group_title:members.length>1 ? title : undefined}),visible:!!visible.length}
}

export function displayGroups(cards) {
  const groups = new Map()
  for (const card of cards) {
    const {id,label,visible} = displayCategory(card)
    if (!visible) continue
    if (!groups.has(id)) groups.set(id,{id,label,cards:[]})
    groups.get(id).cards.push(card)
  }
  return availableGiftGroups(groups.values()).map(g=>groups.get(g.id)).filter(Boolean)
}

// The admin keeps hidden versions accessible, even when only one is for sale.
// Never collapse broken links, missing records or cross-category groups.
export function catalogueCards(products, plan) {
  const groups = new Map(products.map(p => [p.id, p.portal_group]))
  const byMember = new Map()
  for (const { group, members } of completeGroups(products, groups)) {
    const card = { title: group.title, rows: members.map((product,i) => ({ product, label: group.labels[i] })) }
    for (const member of members) byMember.set(member.id,card)
  }
  const cards = [...new Set(products.map(product => byMember.get(product.id) || { rows: [{ product }] }))]
  return sortDisplay(cards, plan, c => c.rows[0].product.id)
}

// Verify the entire original group before reducing it to its visible subset.
// This runs only inside the server, before unavailable records are discarded.
export function catalogueLayout(docs, plan) {
  const products = docs.filter(d => d.exists).map(d => {
    const p = d.data()
    return { id:d.id, created:p.createdAt?.toMillis?.() || 0, category:p.category, active:p.active, status:p.status, portal_group:p.portal_group }
  })
  const groups = new Map(products.map(p => [p.id, p.portal_group]))
  const result = new Map()
  for (const { group, members } of completeGroups(products, groups)) {
    const ids = [], labels = []
    members.forEach((p,i) => { if (visibleCorporate(p)) { ids.push(p.id); labels.push(group.labels[i]) } })
    if (ids.length > 1) for (const id of ids) result.set(id, { title:group.title, ids, labels })
  }
  // Firestore lists are returned in document ID order on the server. Match
  // the staff creation-date query for new cards, including newly linked groups.
  const positions = new Map()
  if (plan?.order.length) {
    products.sort((a,b)=>b.created-a.created || (a.id < b.id ? 1 : -1))
    catalogueCards(products,plan).forEach((card,i)=>{
      for (const {product} of card.rows) positions.set(product.id,i)
    })
  }
  return { groups: result, positions }
}

// The API sends only the order of already projected products. No hidden IDs,
// saved ranks, pin lists, or private images are added to the response.
export function orderForBuyer(products, plan, positions) {
  const byId = new Map(products.map(p => [p.id,p]))
  for (const p of products) {
    if (!p.versions) continue
    const eligible = p.versions.map(v => byId.get(v.id)).filter(v => v?.heroImage)
    if (eligible.length) {
      const cover = coverFor(eligible,plan)
      if (cover.id !== p.versions[0].id) p.cover_id = cover.id
    }
  }
  return positions?.size
    ? [...products].sort((a,b)=>positions.get(a.id)-positions.get(b.id))
    : sortDisplay(products, plan, p => p.id)
}
