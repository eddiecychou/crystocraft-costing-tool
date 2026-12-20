import { galleryDisplayUrl, galleryEndpoint } from './brandGalleryUrls.js'

// ImageBitmap decodes the first frame of an animated GIF. Flatten transparency
// onto the white page before JPEG encoding. Never alter the stored gallery.
export async function exportImageStill(blob, maxEdge, quality) {
  const bitmap = await createImageBitmap(blob)
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) return null
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return { data: canvas.toDataURL('image/jpeg', quality), width: canvas.width, height: canvas.height }
  } finally {
    bitmap.close()
  }
}

// react-pdf accepts JPEG and PNG. Inspect the bytes because signed URLs,
// custom photos and private gallery routes may have no useful extension.
export async function pdfImageFromBytes(buffer) {
  const bytes = new Uint8Array(buffer)
  const header = String.fromCharCode(...bytes.subarray(0, 12))
  const gif = header.startsWith('GIF87a') || header.startsWith('GIF89a')
  const webp = header.startsWith('RIFF') && header.endsWith('WEBP')
  if (gif || webp) {
    const type = gif ? 'image/gif' : 'image/webp'
    const still = await exportImageStill(new Blob([buffer], { type }), 640, 0.94)
    return still?.data ?? null
  }
  let mime
  if (header.startsWith('\x89PNG\r\n\x1a\n')) mime = 'image/png'
  else if (header.startsWith('\xff\xd8\xff')) mime = 'image/jpeg'
  else return null

  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return `data:${mime};base64,${btoa(binary)}`
}

async function readImage(url, signal, timeout) {
  const timer = AbortSignal.timeout(timeout)
  const response = await fetch(url, {signal: signal ? AbortSignal.any([signal, timer]) : timer})
  if (!response.ok) throw new Error('Image unavailable')
  return response
}

async function exportPhotoResponse(url, signal) {
  // Company-scoped media must stay on the authenticated route, even on failure.
  const source = galleryDisplayUrl(url)
  if (source.startsWith(galleryEndpoint + '?')) return readImage(source, signal, 15000)
  try {
    return await readImage('/api/download-image?url=' + encodeURIComponent(url), signal, 15000)
  } catch (error) {
    if (signal?.aborted) throw error
    return readImage(url, signal, 10000)
  }
}

// Limit memory when a price list includes hundreds of high resolution photos.
export async function readCataloguePhoto(url, signal, maxEdge = 180) {
  if (!url) return null
  try {
    const response = await exportPhotoResponse(url, signal)
    return await exportImageStill(await response.blob(), maxEdge, 0.85)
  } catch (error) {
    if (signal?.aborted) throw error
    return null
  }
}

export async function pdfImageDataUrl(url) {
  if (!url) return null
  try {
    const response = await exportPhotoResponse(url)
    return await pdfImageFromBytes(await response.arrayBuffer())
  } catch {
    // An unavailable photo must not prevent the rest of the export.
    return null
  }
}
