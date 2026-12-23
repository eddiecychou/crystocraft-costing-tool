import { isGalleryStorageUrl } from './lib/brandGallery.js'
// Forces a "Save As" download for a file already in THIS app's own Firebase
// Storage bucket (a plain <a href=".." download> is silently ignored by most
// browsers for a cross-origin URL — Firebase Storage is — so without this it
// just opens the file instead of saving it; see ImageGallery.jsx /
// CustomerBrandGallery.jsx / BrandGalleryPage.jsx). Called from a plain
// anchor click (see those callers), which cannot attach an Authorization
// header — so this is not, and cannot be, gated behind Firebase sign-in the
// way the JSON-API edge functions are. What it CAN and must do is refuse to
// fetch anywhere except this app's own bucket.
//
// FIXED (bug-fix pack A-02, 2026-08-17): this used to accept ANY `url` and
// fetch it server-side with no restriction — an open proxy / SSRF primitive
// (an attacker could point it at cloud metadata endpoints, internal
// services, or arbitrary internet hosts and read the response back through
// this app's own domain). Every real caller only ever passes a
// getDownloadURL() result from this project's own bucket, so pinning the
// allowed host+bucket closes the hole without breaking any of them. No
// Content-Type allowlist: brand-gallery assets are deliberately non-image
// too (.ai/.eps/.pdf/.pptx — see customerAssets.js's cannotRenderAsImage).
//
// FIXED (2026-09-21): that allowlist missed a real, existing caller —
// RangeForm.jsx's "+ URL" lets a figurine gallery photo point at our own
// WordPress site (crystocraft.com/wp-content/…, imported from the
// catalogue blog), which image-proxy.js has allowed for the same reason
// since before this file's own SSRF fix. Eddie: "I can't download the
// images from the figurine range product" — every such photo 403'd here
// even though it displays fine, because this file's allowlist was never
// extended to match. Added the same crystocraft.com carve-out image-proxy.js
// already uses; it's a fixed, known first-party host, not user-controlled,
// so it doesn't reopen the SSRF hole the bucket-scoping closed.

const ALLOWED_STORAGE_HOSTS = new Set(['firebasestorage.googleapis.com', 'storage.googleapis.com'])
const MAX_BYTES = 50 * 1024 * 1024   // 50MB — comfortably above any real asset here
const FETCH_TIMEOUT_MS = 20000

function attachmentDisposition(rawFilename) {
  // HTTP headers cannot contain arbitrary Unicode. Keep an ASCII fallback for
  // older clients and encode the real name with RFC 5987 (e.g. em dashes/CJK).
  // URLSearchParams supplies well-formed Unicode; truncate by code point so an
  // emoji at the limit cannot be split into an unencodable surrogate.
  const filename = Array.from(rawFilename.replace(/[/\\\u0000-\u001f\u007f]/g, '_').trim()).slice(0, 200).join('') || 'image.jpg'
  const fallback = filename.replace(/[^\x20-\x7e]|["\\]/g, '_')
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`
}

function isAllowedStorageUrl(u, bucket) {
  if (u.protocol !== 'https:') return false
  if (u.hostname === 'crystocraft.com' || u.hostname.endsWith('.crystocraft.com')) return true
  if (!ALLOWED_STORAGE_HOSTS.has(u.hostname)) return false
  if (!bucket) return true   // bucket env var not set — host allowlist alone still blocks SSRF
  // firebasestorage.googleapis.com/v0/b/<bucket>/o/...  or  storage.googleapis.com/<bucket>/...
  return u.pathname.includes(`/b/${bucket}/`) || u.pathname.startsWith(`/${bucket}/`)
}

// Some managed Chrome profiles run downloaded files through enterprise
// content scanning. A handful of otherwise-valid gallery JPEGs have been
// false-positive blocked when their original bytes are served unchanged.
// For Firebase/Google Storage images, ask Netlify Image CDN to decode and
// re-encode the image before returning it. This is deliberately opt-in so
// non-image brand assets and the WordPress fallback keep their original bytes.
export function normalizedImageUrl(requestUrl, target, normalize) {
  const format = { jpeg: 'jpg', jpg: 'jpg', png: 'png', webp: 'webp', gif: 'gif' }[normalize]
  if (!format || !ALLOWED_STORAGE_HOSTS.has(target.hostname)) return target
  const transformed = new URL('/.netlify/images', requestUrl)
  transformed.searchParams.set('url', target.toString())
  transformed.searchParams.set('fm', format)
  transformed.searchParams.set('q', '95')
  return transformed
}

export default async function handler(req) {
  const params = new URL(req.url).searchParams
  const rawUrl = params.get('url')
  const filename = params.get('filename') || 'image.jpg'

  if (!rawUrl) return new Response('Missing url param', { status: 400 })

  let target
  try { target = new URL(rawUrl) } catch { return new Response('Bad url param', { status: 400 }) }

  if (isGalleryStorageUrl(rawUrl)) return new Response('Use Brand Gallery to access this file.', { status: 403, headers: { 'Cache-Control':'private, no-store' } })
  const bucket = Deno.env.get('VITE_FIREBASE_STORAGE_BUCKET') || Deno.env.get('FIREBASE_STORAGE_BUCKET') || ''
  if (!isAllowedStorageUrl(target, bucket)) {
    return new Response('URL not allowed — only this app\'s own Storage bucket or crystocraft.com may be downloaded through this endpoint', { status: 403 })
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  let res
  try {
    const source = normalizedImageUrl(req.url, target, params.get('normalize'))
    res = await fetch(source, { signal: controller.signal, redirect: 'error' })
  } catch {
    return new Response('Failed to fetch image', { status: 502 })
  } finally {
    clearTimeout(timeout)
  }
  if (!res.ok) return new Response('Failed to fetch image', { status: 502 })

  const declaredLength = Number(res.headers.get('Content-Length') || 0)
  if (declaredLength > MAX_BYTES) return new Response('File too large', { status: 413 })

  const blob = await res.arrayBuffer()
  if (blob.byteLength > MAX_BYTES) return new Response('File too large', { status: 413 })

  return new Response(blob, {
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Disposition': attachmentDisposition(res.headers.get('Content-Type')?.startsWith('image/jpeg') ? filename.replace(/\.gif$/i, '.jpg') : filename),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600',
    },
  })
}

export const config = { path: '/api/download-image' }
