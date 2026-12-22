import { catalogueStoragePath } from './catalogueImagePolicy.js'

// Public, price-free references checked against the product photos. Never
// construct URLs from AI output or reuse links from another customer's email.
const photo = (file, title) => ({ url: 'https://www.crystocraft.com/wp-content/uploads/' + file, title })
const wine = photo('2024/10/Crystal-Spinning-Glass-Silver1.jpg', 'View the Bordeaux spinning wine glass in silver')
const whisky = photo('2019/12/UC019-C13-CC1.jpg', 'View the spinning whisky glass')
const references = [
  [/\bcool mountain\b/i, photo('2019/12/ChilledWhiskeyGlass_1000x1000.jpg', 'View the Cool Mountain whisky glass'),
    photo('2019/12/Chilled-Whiskey-Glass-1.jpg', 'See the stainless steel mountain base up close')],
  [/\bcrystal fabric roses?\b/i, photo('2026/12/d0605-rhinestone-00-hero.webp', 'See the Crystal Fabric Rose colours')],
  [/\bchampagne flutes?\b/i, photo('2026/10/1CcxwwIMbghcFNmEWWkS.jpg', 'View a champagne flute design for reference')],
  [/\b(?:spinning (?:crystal )?wine glass|bordeaux (?:edition|(?:spinning )?(?:wine )?glass))/i, wine,
    photo('2024/10/Crystal-Spinning-Glass-Rose1.jpg', 'View the Bordeaux spinning wine glass in rose gold')],
  [/\bspinning whisk(?:e)?y glass/i, whisky],
]

function fromText(text) {
  const matches = references.filter(([pattern]) => pattern.test(text))
  if (/\bspinning (?:glass|wine and whisk|whiske?y and wine)/i.test(text)) {
    if (/\brose[ -]gold\b/i.test(text) && /\balumini?um\b/i.test(text))
      return [{ ...whisky, title: 'View the silver-tone spinning glass for reference' },
        photo('2019/12/SmoothSpinWhiskeyGlass_3.jpg', 'View the rose gold finish up close')]
    if (/\bwine\b/i.test(text) && /\bwhisk(?:e)?y\b/i.test(text)) return [whisky, wine]
  }
  if (matches.length === 1 && matches[0][1] === whisky && /\b(?:packaging|gift box)\b/i.test(text))
    return [whisky, photo('2019/12/SmoothSpinPackaging.jpg', 'View the standard Crystocraft-branded gift box')]
  // Prefer one photo per design before adding a second view.
  return [...matches.map(m => m[1]), ...matches.map(m => m[2]).filter(Boolean)]
}

function publicPhoto(image, product, bucket) {
  if (image.branded_for_customer_id || image.autoPhotoBlocked ||
      (image.type && !['hero', 'product_detail', 'lifestyle', 'packaging'].includes(image.type))) return false
  const range = product.source === 'range'
  if (image.visibility !== 'public' && !(range && image.visibility == null)) return false
  try {
    const url = new URL(image.file_url)
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return false
    if (url.hostname === 'www.crystocraft.com' && !url.search)
      return /^\/wp-content\/uploads\/\d{4}\/\d{2}\/[\w.-]+\.(?:jpe?g|png|gif|webp)$/i.test(url.pathname)
    const path = bucket && catalogueStoragePath(url.href, bucket, range ? 'range_products' : 'products', product.id)
    return path && /\.(?:jpe?g|png|gif|webp)$/i.test(path) && url.searchParams.get('alt') === 'media' && url.searchParams.get('token')
  } catch { return false }
}

export function draftPhotoLinks({ product, images = [], bucket, subject = '', body = '', links = [], imageUrls = [] }) {
  const text = subject + '\n' + body
  if (product && (product.active === false || product.status === 'hidden' || !product.id)) return []
  const key = url => String(url || '').split(/[?#]/)[0]
  const existing = [...links.map(link => link.url), ...imageUrls]
  const used = new Set(existing.map(key))
  const limit = Math.min(30 - links.length, 2 - imageUrls.length - links.filter(l => /\.(?:jpe?g|png|gif|webp)$/i.test(key(l.url))).length)
  if (limit <= 0) return []
  const choices = product ? images.filter(img => publicPhoto(img, product, bucket))
    .sort((a,b) => Number(!!b.is_hero) - Number(!!a.is_hero))
    .map(img => ({ url: img.file_url })) : fromText(text)
  const result = []
  for (const {url, title} of choices) {
    if (used.has(key(url)) || text.includes(key(url))) continue
    used.add(key(url))
    result.push({url, title: title || 'View ' + product.name + (result.length ? ' · another view' : '')})
    if (result.length === limit) break
  }
  return result
}
