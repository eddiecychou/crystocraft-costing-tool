import { createHash } from 'node:crypto'
import { LEAD_COUNT, PREVIEW_HEADER, PREVIEW_KEY, previewFor } from '../../../src/domain/homepagePreview.js'
import { portalPublication, portalPrice, publishedBasis, visibleCorporate, visibleCorporateImage } from '../../../src/domain/corporatePublication.js'
import { categoryChoice } from '../../../src/domain/giftCategories.js'
import { buyerGiftLayout } from '../../../src/domain/giftLayout.js'
import { displayPlan, orderForBuyer, catalogueLayout } from '../../../src/domain/corporateDisplay.js'
import { attachVersions, validGroup, sameGroup } from '../../../src/domain/corporateGroup.js'
import { optionPrices } from '../../../src/domain/corporateOptions.js'
import { effectiveMarkup } from '../../../src/pricingCore.js'
import { customerContext, privateJson, validId } from './customerAccess.js'

import { projectRangeProduct, rangeFeaturedItem } from './customerRange.js'
import { isGifImageUrl } from '../../../src/imageDownloadUrl.js'

// Explicit projection, including nested objects. Never spread a Firestore record.
const str = v => typeof v === 'string' ? v : ''
const numeric = v => v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null
export function projectCorporateProduct(p, images, price, viewer) {
  if (!visibleCorporate(p)) return null
  const gallery = images.filter(im => visibleCorporateImage(im, viewer))
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0) || str(a.id).localeCompare(str(b.id)))
    .map(im => ({ id: str(im.id), file_url: str(im.file_url), caption: str(im.caption),
      visibility: im.visibility === 'public' ? 'public' : 'private', is_hero: im.is_hero === true,
      branded_for_customer_id: str(im.branded_for_customer_id) }))
  const hero = gallery.find(im => im.file_url === p.heroImage) || gallery.find(im => im.is_hero) || gallery[0]
  const tiers = (Array.isArray(price?.tiers) ? price.tiers : []).filter(t => numeric(t?.price_hkd) > 0)
    .map(t => ({ quantity: numeric(t.quantity), price_hkd: numeric(t.price_hkd), lead_time_days: numeric(t.lead_time_days) }))
    .sort((a, b) => a.quantity - b.quantity)
  const options = price?.options?.map(o => ({
    pattern: str(o.pattern), packaging: 'set', tiers: o.tiers.map(t => ({
      quantity:numeric(t.quantity), price_hkd:numeric(t.price_hkd), lead_time_days:numeric(t.lead_time_days),
    })),
  })) ?? (p.corporate_options?.length && !portalPublication(p)?.variants
    ? optionPrices(p, tiers, publishedBasis(p), price?.markup) : [])
  return {
    id: str(p.id), name: str(p.name), product_code: str(p.product_code), category: str(p.category),
    ...(categoryChoice(p.gift_category) && {gift_category:categoryChoice(p.gift_category).label}),
    description: str(p.description), marketing_description: str(p.marketing_description),
    status: str(p.status), active: true, is_new: p.is_new === true,
    customizer_type: str(p.customizer_type), customizable: p.customizable === true,
    videos: Array.isArray(p.videos) ? p.videos.filter(v => typeof v === 'string') : [], video_url: str(p.video_url),
    blog_links: Array.isArray(p.blog_links) ? p.blog_links.map(l => ({ url: str(l?.url), label: str(l?.label) })) : [],
    heroImage: hero?.file_url || null, images: gallery,
    tiers,
    ...(options.length ? { options } : {}),
  }
}

const fingerprint = value => createHash('sha256').update(value).digest('hex')

function previewKeys(header) {
  if (!header || header.length > 2 + LEAD_COUNT * 65) return
  const [version, ...keys] = header.split(',')
  if (version === 'v1' && keys.every(key => PREVIEW_KEY.test(key))) return new Set(keys)
}

// Only fixed stage names and elapsed milliseconds leave the handler. These
// sequential spans exclude platform startup, queueing and network transit.
function featuredTiming(deps) {
  const start = performance.now()
  let last = start
  const stages = []
  const mark = name => {
    const now = performance.now()
    stages.push(name + ';dur=' + Math.round(now - last))
    last = now
  }
  const stage = (name, read) => async arg => {
    const result = await read(arg)
    mark(name)
    return result
  }
  return {
    access: {
      verifyToken: stage('auth', deps.verifyToken),
      getProfile: stage('profile', deps.getProfile),
      getCustomer: stage('customer', deps.getCustomer),
    },
    mark,
    finish(response) {
      mark('json')
      stages.push('handler;dur=' + Math.round(last - start))
      response.headers.set('Server-Timing', stages.join(', '))
      return response
    },
  }
}

async function loadFeaturedSelection(deps, ctx, viewer, products, keys, mark) {
  const featured = await deps.loadFeatured()
  mark?.('selection')
  const picks = (Array.isArray(featured?.items) ? featured.items : []).filter(it =>
    it && validId(it.product_id) && typeof it.image_url === 'string' && it.image_url)
  const corporate = new Map()
  const rangeIds = new Set()
  for (const item of picks) {
    if (item.product_type === 'range') rangeIds.add(item.product_id)
    if (!products && item.product_type === 'corp_gift') {
      if (!corporate.has(item.product_id)) corporate.set(item.product_id, new Set())
      corporate.get(item.product_id).add(item.image_url)
    }
  }
  const { corporateProducts, rangeProducts } = corporate.size || rangeIds.size
    ? await deps.loadFeaturedProducts(corporate, rangeIds, ctx.profile, mark)
    : { corporateProducts: [], rangeProducts: new Map() }
  const byId = new Map((products ?? corporateProducts).map(p => [p.id, p]))
  const items = picks.flatMap(pick => {
    const display = products ? {} : {
      ...(pick.highlighted === true && { highlighted: true }),
      ...(isGifImageUrl(pick.image_url) && pick.gif_preview?.source === pick.image_url &&
        str(pick.gif_preview?.url) && { poster_url: pick.gif_preview.url }),
    }
    if (pick.product_type === 'range') {
      const item = rangeFeaturedItem(pick, rangeProducts.get(pick.product_id))
      return item ? [{ ...item, ...display, ...(!products && { resizable_image: true }) }] : []
    }
    const p = byId.get(pick.product_id)
    const image = p?.images.find(im => im.file_url === pick.image_url && visibleCorporateImage(im, viewer))
    if (pick.product_type !== 'corp_gift' || !image) return []
    const item = { id: str(pick.id), product_type: 'corp_gift', product_id: p.id, image_url: pick.image_url }
    return [products ? item : {
      ...item, name: str(p.name), is_new: p.is_new === true, ...display,
      ...(image.visibility === 'public' && !image.branded_for_customer_id && { resizable_image: true }),
    }]
  })
  // Attach a bounded preview only AFTER validating the current product,
  // exact gallery source and viewer. Never include it in priced catalogues.
  if (!products) {
    for (const item of items.slice(0, LEAD_COUNT)) {
      if (!item.resizable_image || isGifImageUrl(item.image_url)) continue
      const preview = previewFor(item, featured?.lead_previews)
      if (!preview) continue
      // A hit only replaces the bytes of an already authorised photo. Include
      // the actual CRM audience and contents so even in-place edits invalidate.
      if (keys) {
        const source = fingerprint(JSON.stringify([ctx.uid, viewer.customerId, viewer.sensitive,
          item.product_type, item.product_id, item.image_url]))
        const key = fingerprint(source + preview)
        if (keys.has(key)) {
          item.preview_key = key
          continue
        }
        item.preview_source = source
      }
      item.card_preview = preview
    }
  }
  return { items, ...(!products && featured?.manual_highlights === true && { manual_highlights: true }) }
}

export function createCustomerCatalogueHandler(deps) {
  return async req => {
    if (req.method !== 'GET') return privateJson({ error: 'Method not allowed.' }, 405)
    try {
      const url = new URL(req.url), id = url.searchParams.get('id')
      const view = url.searchParams.get('view')
      const timing = view === 'featured' ? featuredTiming(deps) : null
      const ctx = await customerContext(req, timing?.access ?? deps)
      if (id !== null && !validId(id)) return privateJson({ error: 'Invalid product.' }, 400)
      const viewer = { customerId: ctx.customerId, sensitive: ctx.customer ? ctx.customer.sensitive === true : ctx.profile.sensitive === true }
      if (view === 'featured') {
        const keys = previewKeys(req.headers.get(PREVIEW_HEADER))
        const featured = await loadFeaturedSelection(deps, ctx, viewer, undefined, keys, timing.mark)
        timing.mark('projection')
        return timing.finish(privateJson({ featured }))
      }
      if (view === 'brand-images') return privateJson({
        images: ctx.customerId ? await deps.loadBrandedImages(ctx.customerId) : [],
      })
      if (view === 'brand-summary') return privateJson({
        hasBrandedImages: !!ctx.customerId && await deps.hasBrandedImages(ctx.customerId),
      })
      if (url.searchParams.get('range') === '1')
        return privateJson({ products: await deps.loadRange(id, ctx.profile) })
      if (view === 'proposal' && !id) return privateJson({ error: 'Choose a product.' }, 400)
      const display = !id && view === 'products' ? await deps.loadDisplay?.() : null
      const plan = displayPlan(display)
      const records = await deps.load(id, ctx.uid, view !== 'proposal', {
        groupDetail: view === 'products', sensitive: viewer.sensitive, ...(plan.order.length ? { plan } : {}),
      })
      let products = records.map(({ product, images, price }) => projectCorporateProduct(product, images, price, viewer))
        .filter(Boolean)
      if (view === 'products') {
        const groups = new Map(records.map(({ product }) => [product.id, product.portal_group]))
        attachVersions(products, groups, viewer.sensitive)
      }
      if (id) products = products.filter(p => p.id === id)
      if (view === 'proposal') return privateJson({ products: products.map(
        ({ id, name, status, active, heroImage, images }) => ({ id, name, status, active, heroImage, images })
      ) })
      if (view === 'products') {
        if (id) return privateJson({ products })
        const positions = new Map(records.filter(r=>r.position != null).map(r=>[r.product.id,r.position]))
        const sorted = orderForBuyer(products, plan, positions)
        const giftLayout = buyerGiftLayout(sorted, display?.categories, viewer.sensitive)
        return privateJson({ products: sorted, ...(plan.order.length && { ordered: true }),
          ...(Object.keys(giftLayout).length ? {giftLayout} : {}) })
      }
      return privateJson({ products, featured: await loadFeaturedSelection(deps, ctx, viewer, products) })
    } catch (e) { return privateJson({ error: e.status ? e.message : 'Catalogue could not load. Please try again.' }, e.status || 503) }
  }
}
const imageFields = ['file_url', 'caption', 'visibility', 'is_hero', 'sort_order', 'branded_for_customer_id']

export async function loadCorporateCatalogue(db, id, uid, priced = true, { groupDetail = true, sensitive = true, plan } = {}) {
  const docs = id ? [await db.doc('products/' + id).get()] : (await db.collection('products').get()).docs
  // Only a direct detail visit needs peers. Never follow chains or use another buyer's prices.
  if (id && groupDetail && priced && docs[0].exists && visibleCorporate(docs[0].data())) {
    const group = docs[0].data().portal_group
    if (validGroup(group, id)) {
      const refs = group.ids.filter(pid => pid !== id).map(pid => db.doc('products/' + pid))
      const peers = await db.getAll(...refs)
      if (peers.length === refs.length && peers.every(d => d.exists &&
          sameGroup(group, d.data().portal_group))) docs.push(...peers)
    }
  }
  const {groups: groupsById, positions} = catalogueLayout(docs, plan)
  const results = []
  const automatic = []
  // Keep gallery reads bounded. Pricing needs only the publication already
  // loaded with each product and, for Automatic, this login's current terms.
  for (let i = 0; i < docs.length; i += 20) {
    const visible = docs.slice(i, i + 20).filter(d => d.exists && visibleCorporate(d.data()))
    const batch = await Promise.all(visible.map(async d => {
      const product = { ...d.data(), id: d.id, portal_group: groupsById.get(d.id) }
      const gallery = id && id !== d.id && !sensitive
        ? { docs: [] } : await d.ref.collection('images').select(...imageFields).get()
      const record = {
        ...(positions.size ? {position:positions.get(d.id)} : {}),
        product, images: gallery.docs.map(im => ({ ...im.data(), id: im.id })), price: undefined,
      }
      const publication = priced && portalPublication(product)
      if (publication?.mode === 'automatic') automatic.push({ record, publication })
      else if (publication) record.price = portalPrice(publication)
      return record
    }))
    results.push(...batch)
  }
  if (automatic.length) {
    const [account, settings] = await Promise.all([
      db.doc('account_pricing/' + uid).get(), db.doc('settings/pricing_groups').get(),
    ])
    const groups = settings.data()?.groups ?? []
    for (const { record, publication } of automatic) {
      record.price = portalPrice(publication, account.data(), groups)
      if (record.price && record.product.corporate_options?.length)
        record.price.markup = effectiveMarkup(account.data(), groups)
    }
  }
  return results
}

// Both brand screens use the same company index as the homepage indicator.
// Never include unrelated galleries, staff-only photos or unpublished products.
export async function loadCorporateBrandedImages(db, customerId) {
  const snapshot = await db.collectionGroup('images').where('branded_for_customer_id', '==', customerId)
    .select(...imageFields).get()
  const groups = new Map()
  const viewer = { customerId, sensitive: true }
  for (const doc of snapshot.docs) {
    const ref = doc.ref.parent.parent
    const image = doc.data()
    if (ref?.parent.path !== 'products' || image.branded_for_customer_id !== customerId ||
        !visibleCorporateImage(image, viewer)) continue
    if (!groups.has(ref.id)) groups.set(ref.id, { ref, images: [] })
    groups.get(ref.id).images.push({ ...image, id: doc.id })
  }
  const refs = Array.from(groups.values(), group => group.ref)
  const result = []
  for (let i = 0; i < refs.length; i += 100) {
    const docs = await db.getAll(...refs.slice(i, i + 100), { fieldMask: ['name', 'active', 'status'] })
    for (const doc of docs) {
      if (!doc.exists) continue
      const product = projectCorporateProduct({ ...doc.data(), id: doc.id }, groups.get(doc.id).images, null, viewer)
      if (product) result.push(...product.images.map(image => ({
        ...image, product_id: product.id, product_name: product.name,
      })))
    }
  }
  return result
}

export async function loadFeaturedProducts(db, corporate, rangeIds, profile, mark) {
  const refs = [
    ...Array.from(corporate.keys(), id => db.doc('products/' + id)),
    ...Array.from(rangeIds, id => db.doc('range_products/' + id)),
  ]
  if (!refs.length) return { corporateProducts: [], rangeProducts: new Map() }
  const docs = await db.getAll(...refs, {
    fieldMask: ['active', 'status', 'name', 'is_new', 'design_code', 'design_name', 'description', 'gallery', 'variants', 'finishes'],
  })
  mark?.('products')
  const rangeProducts = new Map()
  const corporateReads = []
  for (const doc of docs) {
    const product = doc.data()
    if (doc.ref.parent.id === 'range_products') {
      rangeProducts.set(doc.id, projectRangeProduct(doc.id, product, profile))
    } else if (visibleCorporate(product)) {
      corporateReads.push(loadFeaturedPhotos(doc.ref, [...corporate.get(doc.id)])
        .then(images => ({ id: doc.id, name: product.name, is_new: product.is_new, images })))
    }
  }
  const corporateProducts = await Promise.all(corporateReads)
  mark?.('galleries') // wall time for the parallel reads, not their sum
  return { corporateProducts, rangeProducts }
}

async function loadFeaturedPhotos(ref, urls) {
  const gallery = ref.collection('images').select('file_url', 'visibility', 'branded_for_customer_id')
  // Firestore truncates index values above 1,500 bytes. For a long saved URL,
  // compare the selected product's gallery exactly as the priced view does.
  if (urls.some(url => Buffer.byteLength(url) > 1500)) {
    return (await gallery.get()).docs.map(d => d.data())
  }
  const images = []
  // Firestore permits at most 30 values in an `in` query.
  for (let start = 0; start < urls.length; start += 30) {
    const snapshot = await gallery.where('file_url', 'in', urls.slice(start, start + 30)).get()
    images.push(...snapshot.docs.map(d => d.data()))
  }
  return images
}

export async function hasCorporateBrandedImages(db, customerId) {
  const snapshot = await db.collectionGroup('images').where('branded_for_customer_id', '==', customerId)
    .select('file_url', 'visibility').get()
  const refs = new Map()
  for (const image of snapshot.docs) {
    const ref = image.ref.parent.parent
    if (ref?.parent.path === 'products' && visibleCorporateImage(image.data(), { sensitive: false })) refs.set(ref.id, ref)
  }
  for (const ref of refs.values()) {
    if (visibleCorporate((await ref.get()).data())) return true
  }
  return false
}
