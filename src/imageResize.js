// Shared client-side image downscaler. Phone photos are often 4000px+ and
// several MB each; serving those raw makes the storefront crawl. We shrink to a
// max edge and JPEG-compress under a size budget before uploading to Storage.
//
// Returns { blob, orientation, type }. On any failure (unsupported format,
// missing OffscreenCanvas, etc.) it falls back to the original file so uploads
// never break — callers can upload `blob` with `contentType: type`.

export function detectOrientation(width, height) {
  const ratio = width / height
  if (ratio >= 0.85 && ratio <= 1.18) return 'square'
  return ratio > 1 ? 'landscape' : 'portrait'
}

// Read the GIF logical screen dimensions without rasterizing its animation.
export async function prepareCatalogueImage(file, resizeStill = resizeToJpeg) {
  const header = new Uint8Array(await file.slice(0, 10).arrayBuffer())
  const signature = String.fromCharCode(...header.subarray(0, 6))
  if (header.length === 10 && (signature === 'GIF87a' || signature === 'GIF89a')) {
    const view = new DataView(header.buffer)
    const width = view.getUint16(6, true)
    const height = view.getUint16(8, true)
    if (width && height) {
      return { blob: file, orientation: detectOrientation(width, height), type: 'image/gif' }
    }
  }
  return resizeStill(file)
}

// Load a (possibly remote) image URL, downscale to a max edge, and return a
// base64 JPEG. Used to send a light inline copy to the AI enhance endpoint so
// the edge function doesn't have to fetch the Storage URL itself. Requires the
// source to be CORS-readable (Firebase Storage download URLs are).
export async function urlToResizedBase64(src, maxPx = 1536, quality = 0.9) {
  const img = await new Promise((res, rej) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.onload = () => res(i)
    i.onerror = rej
    i.src = src
  })
  const scale = Math.min(1, maxPx / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * scale))
  const h = Math.max(1, Math.round(img.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  canvas.getContext('2d').drawImage(img, 0, 0, w, h)
  return { base64: canvas.toDataURL('image/jpeg', quality).split(',')[1], mimeType: 'image/jpeg' }
}

export async function resizeToJpeg(file, { maxPx = 1800, maxBytes = 600 * 1024 } = {}) {
  try {
    if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') {
      throw new Error('Canvas image APIs unavailable')
    }
    const bitmap = await createImageBitmap(file)
    const orientation = detectOrientation(bitmap.width, bitmap.height)
    const scale = Math.min(1, maxPx / Math.max(bitmap.width, bitmap.height))
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = new OffscreenCanvas(w, h)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
    bitmap.close()

    for (const q of [0.90, 0.82, 0.72, 0.60, 0.48]) {
      const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: q })
      if (blob.size <= maxBytes) return { blob, orientation, type: 'image/jpeg' }
    }
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.38 })
    return { blob, orientation, type: 'image/jpeg' }
  } catch {
    // Fall back to the original file so an upload never fails on a quirky format.
    return { blob: file, orientation: 'square', type: file.type || 'application/octet-stream' }
  }
}
