import { collection, doc, documentId, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from './firebase'
import { eligibleFrontPagePhoto, rangeFrontPagePhotos } from './frontPageFeatured'
import { normGallery } from './constants'

const collections = { range: 'range_products', corp_gift: 'products' }

function isActive(type, p) {
  return p.active !== false && p.status !== 'retired' && (type === 'range' || p.status !== 'discontinued')
}

// Range gallery loading already checks the current parent. Corporate galleries
// live in a subcollection, which can survive retirement or deletion.
export async function checkPickerProduct({ type, id }) {
  if (type !== 'corp_gift') return
  const current = await getDoc(doc(db, collections[type], id))
  if (!current.exists() || !isActive(type, current.data())) {
    throw Error('Product unavailable')
  }
}

function product(type, snapshot) {
  const p = snapshot.data()
  const range = type === 'range'
  return {
    id: snapshot.id, type,
    name: range ? p.design_name || p.description || p.design_code || snapshot.id : p.name || snapshot.id,
    cat: (range && p.design_type) || p.category || '',
    image: range ? normGallery(p.gallery)[0]?.url || '' : p.heroImage || '',
    active: isActive(type, p),
    photoUrls: range ? new Set(rangeFrontPagePhotos(p).map(photo => photo.url)) : null,
  }
}

// One editor visit. Never cache galleries or use catalogue order for the cards.
export function createFrontPageProducts() {
  const byKey = new Map()
  const lists = new Map()
  const checks = new Map()
  const publicPhotos = new Set()
  const photoKey = item => JSON.stringify([item.product_id, item.image_url])
  const canPreview = item => item.product_type === 'range' || publicPhotos.has(photoKey(item))

  async function warningFor(item, meta) {
    if (!meta) return 'Product not found. Choose another product.'
    if (!meta.active) return 'Product unavailable. Review its catalogue status.'
    const url = item.image_url
    const outdated = 'Outdated image. Choose a current photo with Change image.'
    if (meta.photoUrls) return meta.photoUrls.has(url) ? null : outdated

    // Corporate photos are separate documents. Only query the selected URL,
    // except for URLs longer than Firestore's indexed value limit.
    const key = photoKey(item)
    if (!checks.has(key)) {
      const images = collection(db, 'products', item.product_id, 'images')
      const target = new TextEncoder().encode(url).length > 1500
        ? images : query(images, where('file_url', '==', url))
      checks.set(key, getDocs(target).then(snapshot => {
        const matches = snapshot.docs.map(d => d.data()).filter(photo => photo.file_url === url)
        if (!matches.length) return outdated
        if (matches.some(photo => photo.visibility === 'public' && eligibleFrontPagePhoto(photo))) publicPhotos.add(key)
        return matches.some(eligibleFrontPagePhoto) ? null : 'Image restricted. Choose an unbranded storefront photo.'
      }).catch(() => 'Couldn’t verify this image. Recheck images to try again.'))
    }
    return checks.get(key)
  }

  async function namesFor(items) {
    const requests = []
    for (const [type, path] of Object.entries(collections)) {
      const missing = new Set()
      for (const { product_type, product_id } of items) {
        if (product_type === type && !byKey.has(type + ':' + product_id) && !product_id.includes('/'))
          missing.add(product_id)
      }
      const ids = [...missing]
      // Firestore accepts at most 30 values per in query.
      for (let i = 0; i < ids.length; i += 30) {
        const batch = ids.slice(i, i + 30)
        const request = getDocs(query(collection(db, path), where(documentId(), 'in', batch)))
          .then(snapshot => {
            const found = new Map(snapshot.docs.map(doc => [doc.id, product(type, doc)]))
            for (const id of batch) byKey.set(type + ':' + id, found.get(id))
          })
        requests.push(request)
      }
    }
    await Promise.all(requests)
    const display = {}
    for (const item of items) {
      const key = item.product_type + ':' + item.product_id
      display[key] = byKey.get(key)
    }
    return display
  }

  async function picker(refresh = false) {
    if (refresh) lists.clear()
    const groups = await Promise.all(Object.entries(collections).map(([type, path]) => {
      if (!lists.has(type)) {
        const request = getDocs(collection(db, path)).then(snapshot => {
          const rows = snapshot.docs.map(doc => product(type, doc))
          if (lists.get(type) === request) {
            for (const row of rows) byKey.set(type + ':' + row.id, row)
          }
          return rows.filter(row => row.active)
        }).catch(error => {
          if (lists.get(type) === request) lists.delete(type)
          throw error
        })
        lists.set(type, request)
      }
      return lists.get(type)
    }))
    return groups.flat()
  }

  return { namesFor, picker, warningFor, canPreview }
}
