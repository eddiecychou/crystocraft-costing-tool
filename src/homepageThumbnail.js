import { ref, getBlob, uploadBytes, deleteObject } from 'firebase/storage'
import { imageDownloadUrl } from './imageDownloadUrl.js'
import { MAX_PREVIEW_BYTES } from './domain/homepagePreview.js'

// A private sibling for OC gallery uploads. No derivative download URL is
// created or returned to the portal. The original path stays authoritative.
const galleryPhoto = /^(?:products\/[^/]+\/images|range_products\/[^/]+)\/[^/]+\.(?:jpe?g|webp|png)$/i
const thumbnail = path => path + '.home.webp'

export async function encodeThumbnail(blob) {
  const frame = await createImageBitmap(blob)
  try {
    const canvas = document.createElement('canvas')
    for (const [edge, quality] of [[800, 0.84], [640, 0.8], [480, 0.76], [400, 0.7]]) {
      const ratio = Math.min(1, edge / Math.max(frame.width, frame.height))
      canvas.width = Math.max(1, Math.round(frame.width * ratio))
      canvas.height = Math.max(1, Math.round(frame.height * ratio))
      canvas.getContext('2d').drawImage(frame, 0, 0, canvas.width, canvas.height)
      const webp = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality))
      if (webp?.type !== 'image/webp') return null
      if (webp.size && webp.size <= MAX_PREVIEW_BYTES) return webp
    }
    return null
  } finally {
    frame.close()
  }
}

// Uploads use unique paths. A failed optimisation must never lose an original.
export async function saveThumbnail(storage, path, blob) {
  if (!galleryPhoto.test(path)) return
  try {
    const webp = await encodeThumbnail(blob)
    if (webp) await uploadBytes(ref(storage, thumbnail(path)), webp, {
      contentType: 'image/webp', cacheControl: 'private, max-age=86400',
    })
  } catch { /* The front page editor can regenerate from the selected photo. */ }
}

export async function removeThumbnail(storage, path) {
  if (galleryPhoto.test(path)) await deleteObject(ref(storage, thumbnail(path))).catch(() => {})
}

// Read only a selected gallery file in this app's bucket. Legacy files may
// predate thumbnails. Never use a different product's preview.
export async function prepareThumbnail(storage, item, readBlob = getBlob) {
  const url = new URL(item.image_url)
  const prefix = '/v0/b/' + ref(storage).bucket + '/o/'
  if (url.username || url.password || url.origin !== 'https://firebasestorage.googleapis.com' || !url.pathname.startsWith(prefix)) return null
  const source = ref(storage, decodeURIComponent(url.pathname.slice(prefix.length)))
  const folder = item.product_type === 'range' ? 'range_products/' + item.product_id : 'products/' + item.product_id + '/images'
  if (source.bucket !== ref(storage).bucket || !source.fullPath.startsWith(folder + '/') ||
      !galleryPhoto.test(source.fullPath)) return null
  let webp
  try {
    // Firebase slices bounded downloads, which clears Blob.type. Verify
    // the actual WebP signature and decode it before restoring the MIME.
    const file = await readBlob(ref(storage, thumbnail(source.fullPath)), MAX_PREVIEW_BYTES + 1)
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
    if (file.size <= MAX_PREVIEW_BYTES && String.fromCharCode(...header.slice(0, 4)) === 'RIFF' &&
        String.fromCharCode(...header.slice(8)) === 'WEBP') {
      const bitmap = await createImageBitmap(file)
      bitmap.close()
      webp = file.slice(0, file.size, 'image/webp')
    }
  } catch (error) {
    if (error?.code === 'storage/unauthorized' || error?.code === 'storage/unauthenticated') return null
    // Missing or damaged previews can be regenerated from the original.
  }
  if (!webp) {
    const limit = 20 * 1024 * 1024
    // Legacy download URLs display in <img> but Storage can block cross-origin
    // reads of their bytes. Use OC's existing bucket-checked download route
    // only for the validated gallery URL. Never send a private sibling URL.
    let original
    if (url.searchParams.get('token')) {
      const response = await fetch(imageDownloadUrl(item.image_url), {
        credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(25000),
      })
      if (!response.ok || Number(response.headers.get('Content-Length')) > limit) return null
      original = await response.blob()
    } else {
      original = await readBlob(source, limit + 1)
    }
    if (original.size > limit) return null
    webp = await encodeThumbnail(original)
  }
  if (!webp) return null
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(webp)
  })
  return { ...item, data }
}
