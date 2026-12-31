// Only the ordering, shared title and labels are copied. Each product owns its prices and media.
export const MAX_VERSIONS = 8
export const validGroupId = id => typeof id === 'string' && /^[\w-]{1,200}$/.test(id)
const validText = (v, max) => typeof v === 'string' && !!v.trim() && v.length <= max

export function validGroup(group, member) {
  const { ids, labels, title } = group || {}
  return validText(title, 120) && Array.isArray(ids) && Array.isArray(labels) &&
    ids.length >= 2 && ids.length <= MAX_VERSIONS && ids.length === labels.length &&
    ids.includes(member) && ids.every(validGroupId) && new Set(ids).size === ids.length &&
    labels.every(v => validText(v, 60)) &&
    new Set(labels.map(v => v.trim().toLowerCase())).size === ids.length
}

export function sameGroup(a, b) {
  return !!a && !!b && a.title === b.title && a.ids.length === b.ids?.length &&
    a.labels.length === b.labels?.length && a.ids.every((id, i) => id === b.ids[i] && a.labels[i] === b.labels[i])
}

function versionSummary(p, label) {
  const tiers = p.options?.length ? p.options.flatMap(o => o.tiers) : p.tiers
  const lowest = tiers.filter(t => t.price_hkd > 0)
    .sort((a,b) => a.price_hkd - b.price_hkd || a.quantity - b.quantity)[0]
  return { id: p.id, name: p.name, label, ...(p.options?.[0]?.packaging==='set' && {unit:'set'}), price_hkd: lowest?.price_hkd ?? null, quantity: lowest?.quantity ?? null }
}

// Only collapse complete, reciprocal groups in the current set of visible products.
export function* completeGroups(products, groups, sensitive = false) {
  const byId = new Map(products.map(p => [p.id, p]))
  for (const base of products) {
    const group = groups.get(base.id)
    if (group?.ids?.[0] !== base.id || !validGroup(group, base.id) || !base.category) continue
    const members = group.ids.map(id => byId.get(id))
    if (!members.every(p => p && p.category === base.category && (!sensitive || p.heroImage) &&
        sameGroup(group, groups.get(p.id)))) continue
    yield { group, members }
  }
}

// Group only after projection. Do not expose a hidden product's name, ID, label or price.
export function attachVersions(products, groups, sensitive) {
  for (const { group, members } of completeGroups(products, groups, sensitive)) {
    const versions = members.map((p, i) => versionSummary(p, group.labels[i]))
    for (const p of members) {
      p.versions = versions
      p.group_title = group.title
      if (members[0].gift_category) p.gift_category = members[0].gift_category
      else delete p.gift_category
    }
  }
}

// Keep manual collections referencing any member, in the order of their first occurrence.
export function versionCards(items, products) {
  const bases = new Map(products.map(p => [p.id, p]))
  return [...new Set(items.map(p => bases.get(p.cover_id || p.versions?.[0]?.id) || p))]
}
