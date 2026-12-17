// ImageBitmap decodes the first frame of an animated GIF. Flatten transparency
// onto the white page before JPEG encoding. Never alter the stored gallery.
export async function rangeImageStill(blob, maxEdge, quality) {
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

export async function rangePdfImage(buffer, url) {
  const bytes = new Uint8Array(buffer)
  // Storage links can lack a file extension. A 100 pt photo needs about
  // 417 pixels at 300 dpi. Keep some headroom without embedding the animation.
  const signature = String.fromCharCode(...bytes.subarray(0, 6))
  if (signature === 'GIF87a' || signature === 'GIF89a') {
    const still = await rangeImageStill(new Blob([buffer], { type: 'image/gif' }), 640, 0.94)
    return still?.data ?? null
  }
  const mime = url.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg'
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return `data:${mime};base64,${btoa(binary)}`
}
