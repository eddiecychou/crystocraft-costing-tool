import { useState, useEffect } from 'react'
import { collection, doc, getDoc, getDocs, onSnapshot, orderBy, query, runTransaction } from 'firebase/firestore'
import { db } from './firebase'
import { LEAD_COUNT, leadPreviews, matchesPhoto } from './domain/homepagePreview.js'
import { normGallery } from './constants'

// Front page "Featured Products" — hand-picked showcase cards on the
// customer portal homepage (/shop), each a specific product AND a specific
// one of its own gallery photos, not just whatever the product's default
// hero image happens to be (owner, 2026-08-11: "I can manually enter the 8
// products... and select the hero image for each to display").
//
// settings/front_page is edited through existing settings access. Buyers
// receive the eligible card projection through the authenticated catalogue API.
// manual_highlights enables explicit selections, including an empty selection.

const cfgDoc = () => doc(db, 'settings', 'front_page')
const newId = () => 'fp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

function normItem(it) {
  const preview = it.gif_preview
  return {
    id: it.id || newId(),
    product_id: String(it.product_id || ''),
    product_type: it.product_type === 'corp_gift' ? 'corp_gift' : 'range',
    image_url: String(it.image_url || ''),
    ...(it.highlighted === true && { highlighted: true }),
    // Firestore map keys can arrive in a different order from the listener and transaction.
    ...(preview?.source === it.image_url && typeof preview?.url === 'string' && preview.url && {
      gif_preview: { source: preview.source, url: preview.url },
    }),
  }
}

function normConfig(d) {
  return {
    lead_previews: Array.isArray(d?.lead_previews) ? d.lead_previews.slice(0, LEAD_COUNT) : [],
    manual_highlights: d?.manual_highlights === true,
    items: Array.isArray(d?.items) ? d.items.map(it => ({
      ...normItem(it), hasStoredId: Boolean(it.id),
    })).filter(x => x.product_id && x.image_url) : [],
  }
}

// null while loading.
export function useFrontPageFeatured() {
  const [cfg, setCfg] = useState(null)
  useEffect(() => onSnapshot(cfgDoc(),
    s => setCfg(normConfig(s.exists() ? s.data() : {})),
    () => setCfg(normConfig({}))), [])
  return cfg
}

// Resolve against the transaction snapshot, not the editor's cached previews.
// An unrelated reorder must not revert a concurrent optimisation.
function previewPatch(items, current, prepared) {
  const previous = Array.isArray(current) ? current : []
  if (!prepared.length && !previous.length) return {}
  const lead_previews = leadPreviews(items, [...prepared, ...previous])
  return { lead_previews }
}

export async function saveLeadPreviews(original, prepared) {
  await runTransaction(db, async tx => {
    const ref = cfgDoc()
    const current = (await tx.get(ref)).data()
    const lead = current?.items?.slice(0, LEAD_COUNT) || []
    if (lead.length !== original.length || lead.some((item,i) => !matchesPhoto(item, original[i])))
      throw Error('The first cards changed. Review the updated list and try again.')
    tx.update(ref, previewPatch(lead, current.lead_previews, prepared))
  })
}

export async function saveFrontPageFeatured(items, baseline, prepared = []) {
  await runTransaction(db, async tx => {
    const ref = cfgDoc()
    const current = normConfig((await tx.get(ref)).data())
    const comparable = ({ items, manual_highlights }) => ({
      manual_highlights,
      items: items.map(item => ({ ...item, id: item.hasStoredId ? item.id : '' })),
    })
    if (JSON.stringify(comparable(current)) !== JSON.stringify(comparable(baseline)))
      throw Error('The front page changed. Review the updated list and try again.')
    tx.set(ref, { items: items.map(normItem), ...previewPatch(items, current.lead_previews, prepared) }, { merge: true })
  })
}

export async function getFrontPageFeaturedOnce() {
  const snap = await getDoc(cfgDoc())
  return normConfig(snap.exists() ? snap.data() : {})
}

export function matchingPhotoCards(items, original) {
  return items.filter(it => it.product_id === original.product_id &&
    (it.product_type === 'corp_gift' ? 'corp_gift' : 'range') === original.product_type &&
    it.image_url === original.image_url)
}

// Only change the selected photo fields, preserving the latest positions,
// highlights and other edits. Legacy cards may not yet have a stored ID.
export async function replaceMatchingPhotos(original, selection, expected, prepared = []) {
  if (original.product_type !== selection.product_type || original.product_id !== selection.product_id)
    throw Error('Replace matching photos only for the same product.')
  const ids = cards => cards.map(card => card.hasStoredId === false ? '' : card.id || '').sort()
  await runTransaction(db, async tx => {
    const ref = cfgDoc()
    const current = (await tx.get(ref)).data()
    const items = current?.items || []
    const matches = matchingPhotoCards(items, original)
    if (expected.length < 2 || JSON.stringify(ids(matches)) !== JSON.stringify(ids(expected)))
      throw Error('Matching cards changed. Review the updated list before replacing photos.')
    const targets = new Set(matches)
    const next = items.map(it => targets.has(it)
      ? { ...it, image_url: selection.image_url, gif_preview: selection.gif_preview } : it)
    tx.update(ref, { items: next, ...previewPatch(next, current.lead_previews, prepared) })
  })
}

// Update the chosen card against the latest list, preserving moves, additions
// and edits to other cards by a second editor.
export async function replaceFrontPageFeatured(original, selection, manualHighlights = false, prepared = []) {
  await runTransaction(db, async tx => {
    const ref = cfgDoc()
    const current = (await tx.get(ref)).data()
    const items = current?.items || []
    const matches = items.filter(it =>
      (original.hasStoredId === false ? !it.id : it.id === original.id) && it.product_id === original.product_id &&
      (it.product_type === 'corp_gift' ? 'corp_gift' : 'range') === original.product_type &&
      it.image_url === original.image_url)
    if (matches.length !== 1) throw Error('This front page card changed. Review the updated card and try again.')
    const next = items.map(it => it === matches[0] ? {...it, id: original.id, ...selection} : it)
    tx.update(ref, {
      items: next, ...previewPatch(next, current.lead_previews, prepared),
      ...(manualHighlights && { manual_highlights: true }),
    })
  })
}

export function eligibleFrontPagePhoto(im) {
  return !!im.file_url && (!im.visibility || ['public', 'private'].includes(im.visibility)) && !im.branded_for_customer_id
}

export async function loadFrontPageProductImages(chosen) {
  if (chosen.type === 'corp_gift') {
    const snap = await getDocs(query(collection(db, 'products', chosen.id, 'images'), orderBy('sort_order')))
    return snap.docs.map(d => d.data()).filter(eligibleFrontPagePhoto)
      .map(im => ({url: im.file_url, caption: im.caption, publicImage: im.visibility === 'public'}))
  }
  return rangeFrontPagePhotos((await getDoc(doc(db, 'range_products', chosen.id))).data())
}

export function rangeFrontPagePhotos(p) {
  if (!p || p.active === false || p.status === 'retired') return []
  const variants = p.variants?.length ? p.variants : p.finishes || []
  return [...normGallery(p.gallery), ...variants.flatMap(v => [
    {url: v?.image, caption: v?.plating_name || v?.finish_name},
    ...(v?.crystal_colors || []).map(c => ({url: v.colour_images?.[c], caption: c})),
  ])].filter(im => im.url)
}
