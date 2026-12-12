import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { storage } from './firebase'

const MAX_GIF_BYTES = 20 * 1024 * 1024

async function loadGif(url) {
  let response
  try { response = await fetch(url, { credentials: 'omit' }) } catch { /* Storage can block cross-origin fetches. */ }
  if (!response?.ok) response = await fetch('/api/download-image?url=' + encodeURIComponent(url))
  if (!response.ok) throw Error('Could not read this GIF to make its preview.')
  if (Number(response.headers.get('Content-Length')) > MAX_GIF_BYTES) throw Error('The GIF is too large to prepare a preview.')
  const gif = await response.blob()
  if (gif.size > MAX_GIF_BYTES) throw Error('The GIF is too large to prepare a preview.')
  return gif
}

export async function firstGifFrame(gif) {
  // Decoding an animated image Blob as an ImageBitmap selects its first frame.
  const frame = await createImageBitmap(gif)
  try {
    const scale = Math.min(1, 640 / Math.max(frame.width, frame.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(frame.width * scale))
    canvas.height = Math.max(1, Math.round(frame.height * scale))
    canvas.getContext('2d').drawImage(frame, 0, 0, canvas.width, canvas.height)
    const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.84))
    if (!image || image.type !== 'image/webp') throw Error('Could not encode the first GIF frame.')
    return image
  } finally {
    frame.close()
  }
}

export async function prepareFrontPageGifPoster(url) {
  const gif = await loadGif(url)
  const image = await firstGifFrame(gif)
  const digest = await crypto.subtle.digest('SHA-256', await gif.arrayBuffer())
  const key = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')
  const poster = ref(storage, 'settings/front-page-posters/' + key + '.webp')
  await uploadBytes(poster, image, { contentType: 'image/webp', cacheControl: 'private, max-age=86400' })
  return getDownloadURL(poster)
}
