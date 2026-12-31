import { isGifImageUrl } from '../imageDownloadUrl.js'

// Shared navigation for OC and the buyer portal. The original product type stays
// intact for catalogue imports, version grouping and manual collections.
const groups = [
  ['glass', 'Glassware & Barware', [
    ['Bar Accessories', /cocktail tools|ice ball|cooler sleeve|wine charm/i],
    ['Baijiu Sets', /bai(jiu|ju)/i],
    ['Wine & Champagne', /wine|champagne|decanter|stemware|bordeaux/i],
    ['Whisky & Tumblers', /whiske?y|crystal.*tumbler|tumbler.*crystal|spinning glass/i],
  ]],
  ['tech', 'Tech Accessories', [
    ['Trackers & NFC', /bluetooth tracker|card tracker|nfc/i],
    ['Charging & USB', /charging|power bank|usb|port hub|travel adapt[oe]r/i],
    ['Phone Accessories', /magsafe|phone (strap|stand)|pop socket/i],
    ['Cameras', /camera/i],
    ['Tools & Accessories', null],
  ]],
  ['dining', 'Drinkware & Dining', [
    ['Bottles & Sleeves', /water bottle|flask/i],
    ['Mugs & Tumblers', /mug|tumbler/i],
    ['Lunch Boxes & Coolers', /lunch box|food basket|camping cooler/i],
    ['Cutlery & Tableware', /cutlery|utensil|stainless steel straw|chopstick|fruit pick|menu stand/i],
  ]],
  ['travel', 'Travel & Bags', [
    ['Toiletry Bags', /toiletry|tolietry/i],
    ['Totes & Gym Bags', /tote|gym bag|tyvek bag|draw ?string bag|shopping bag/i],
    ['Travel Pillows', /travel.*pillow/i],
    ['Umbrellas', /umbrella/i],
    ['Passport & Luggage', /passport|luggage|compression storage bag/i],
  ]],
  ['desk', 'Desk & Décor', [
    ['Music Boxes', /music box/i],
    ['Ornaments & Keepsakes', /ornament|souvenir|snow globe/i],
    ['Stationery & Desk', /bookend|pencil|desk|tray/i],
  ]],
  ['awards', 'Awards & Recognition', [
    ['Trophies', /troph(y|ies)|award/i],
  ]],
  ['accessories', 'Card Holders & Pins', [
    ['Card Holders', /card ?holder/i],
    ['Keyrings & Charms', /key ?(ring|chain|charm)/i],
    ['Pins & Jewellery', /\bpin\b|brooch|bracelet|jewellery/i],
  ]],
  ['sport', 'Sport & Wellness', [
    ['Towels & Fitness', /towel|resistance band/i],
    ['Massage & Relaxation', /massag/i],
    ['Socks', /socks/i],
  ]],
  ['games', 'Games & Leisure', [
    ['Board Game Pieces', /chess/i],
    ['Mahjong, Cards & Dice', /mahjong|poker|dice/i],
    ['3D Puzzles', /puzzle/i],
  ]],
  ['other', 'Other Gifts', []],
]
const defaults = new Map([
  ['Dining & Kitchen','dining'], ['Drinkware','dining'], ['Tech Accessories','tech'], ['Travel Accessories','travel'],
  ['Stationery','desk'], ['Decor Objects','desk'], ['Trophy & Award','awards'],
  ['Accessories','accessories'], ['Apparel & Wearables','sport'], ['Fitness & Wellness','sport'],
  ['Games & Leisure','games'],
])
const shortcuts = [
  ['Trackers', /smarttag|tracker|airtag/i],
  ['MagSafe', /magsafe/i], ['Spinning', /spinning/i], ['ESG', /\besg\b/i],
]

export const giftGroups = groups.map(([id,label])=>({id,label}))

const labels = new Map(giftGroups.map(({id,label})=>[id,label]))
// Keep old type keys usable for imports, manual collections and version links.
const legacyTypes = new Map()
for (const [type,id] of defaults) if (!legacyTypes.has(id)) legacyTypes.set(id,type)
export const productTypeFor = group => legacyTypes.get(group.id) || (group.id==='glass' ? 'Dining & Kitchen' : group.label)
export const cleanGiftLabel = label => typeof label === 'string' ? label.normalize('NFKC').trim().replace(/\s+/g,' ') : ''
export function categoryChoice(value) {
  const label = cleanGiftLabel(value)
  if (!label || label.length>48 || /[\/\\<>\p{Cc}\p{Cf}]/u.test(label)) return null
  const lower = label.toLowerCase()
  const known = giftGroups.find(g=>g.label.toLowerCase()===lower)
  if (known) return known
  if (['all','all gifts','all categories','tech & gadgets','other'].includes(lower)) return null
  return {id:'custom-'+lower,label}
}

export function availableGiftGroups(extra) {
  const added = new Map()
  for (const g of extra) if (g?.id.startsWith('custom-')) added.set(g.id,g)
  return [...giftGroups,...[...added.values()].sort((a,b)=>a.id.localeCompare(b.id,'en'))]
}

export function withCustomLayouts(display, docs) {
  const categories = {...display.categories}
  for (const doc of docs) {
    const {label,layout} = doc.data()
    if (layout && doc.id.startsWith('custom-') && categoryChoice(label)?.id===doc.id) categories[doc.id]=layout
  }
  return {...display,categories}
}

// Only translate an old filter when its destination is unambiguous. Split
// categories (e.g. Dining & Kitchen) reopen at All instead of hiding matches.
export function giftFilterLabel(value, options = []) {
  if (options.includes(value)) return value
  if (value === 'Tech & Gadgets') return labels.get('tech')
  if (['Dining & Kitchen','Apparel & Wearables','Fitness & Wellness','ESG & Sustainable Gifts'].includes(value)) return ''
  return labels.get(defaults.get(value)) || value
}

export function giftCategory(card) {
  const explicit = categoryChoice(card.gift_category)
  if (explicit) return explicit
  const [id] = classifyGift(card)
  return giftGroups.find(group=>group.id===id)
}

export function classifyGift(card) {
  const name = card.group_title || card.name || ''
  const explicit = categoryChoice(card.gift_category)
  for (const [id,,sections] of groups) {
    if (explicit && id!==explicit.id) continue
    const match = sections.find(([,pattern]) => pattern?.test(name))
    if (match) return [id,match[0]]
  }
  if (explicit) return [explicit.id, explicit.id==='tech' ? 'Tools & Accessories' : 'Other']
  const id = defaults.get(card.category) || giftGroups.find(g=>g.label===card.category)?.id || 'other'
  return [id, id === 'tech' ? 'Tools & Accessories' : card.category || 'Other']
}

// Fall back to unbranded stills, preferring heroes. Never load a GIF for a tile.
function coverPhotos(members, layout) {
  const photos = members.flatMap(({card}) => (card.images || [])
    .filter(im => im.file_url && !isGifImageUrl(im.file_url))
    .map(im => ({
      url: im.file_url,
      rank: Number(!!im.branded_for_customer_id)*2 + Number(im.file_url !== card.heroImage),
    })))
  return [...new Set([layout?.photo, layout?.fallback, ...photos.sort((a,b)=>a.rank-b.rank).map(photo=>photo.url)].filter(Boolean))]
}

export function giftDirectory(cards, layouts = {}) {
  const entries = cards.map(card => {
    const [group,section] = classifyGift(card)
    const terms = [card.name, card.group_title, card.product_code, card.category,
      ...(card.versions || []).flatMap(v=>[v.name,v.label]), ...(card.options || []).map(o=>o.pattern)].filter(Boolean).join(' ')
    const topics = shortcuts.filter(([label,re])=>re.test(terms) ||
      (label==='Trackers' && /airtag pocket/i.test(card.description))).map(([label])=>label)
    return {card,group,section,topics,terms}
  })
  const used = new Set()
  const categories = []
  for (const {id,label} of availableGiftGroups(cards.map(giftCategory))) {
    const members = entries.filter(entry=>entry.group===id)
    if (!members.length) continue
    const photos = coverPhotos(members,layouts[id]).filter(url=>!used.has(url))
    if (photos.length) used.add(photos[0])
    const sections = [...new Set(members.map(m=>m.section))].sort()
    categories.push({id,label,count:members.length,sections,photos,order:layouts[id]?.order})
    for (const m of members) m.search = [m.terms,label,m.section,...m.topics].join(' ').toLowerCase()
  }
  // A failed thumbnail must not fall back to another tile’s chosen cover.
  for (const group of categories) {
    group.photos = group.photos.filter((url,index)=>index===0 || !used.has(url)).slice(0,4)
  }
  const topics = shortcuts.map(([label])=>label).filter(t=>entries.some(e=>e.topics.includes(t)))
  return {categories,topics,entries}
}
