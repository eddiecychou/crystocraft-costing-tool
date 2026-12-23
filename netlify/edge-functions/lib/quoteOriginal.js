export const MAX_ORIGINAL = 4 * 1024 * 1024
const types = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', pdf: 'application/pdf' }

export function originalType(name, size, bytes) {
  if (typeof name !== 'string' || !/^[^.][^/\\]*\.(png|jpe?g|webp|pdf)$/i.test(name)
      || /[/\\\p{Cc}\p{Cf}]/u.test(name) || new TextEncoder().encode(name).length > 255)
    throw new Error('Use an original PNG, JPEG, WebP or PDF filename')
  if (!Number.isSafeInteger(size) || size < 1 || size > MAX_ORIGINAL) throw new Error('Original must be between 1 byte and 4 MiB')
  const type = types[name.split('.').pop().toLowerCase()]
  if (bytes) {
    const start = String.fromCharCode(...bytes.slice(0, 12))
    const valid = {
      'image/png': start.startsWith('\x89PNG\r\n\x1a\n'),
      'image/jpeg': start.startsWith('\xff\xd8\xff'),
      'application/pdf': start.startsWith('%PDF-'),
      'image/webp': start.startsWith('RIFF') && start.slice(8) === 'WEBP',
    }
    if (bytes.length !== size || !valid[type]) throw new Error('Original size or signature mismatch')
  }
  return type
}

export async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
}

export async function readOriginal(message, size) {
  const reader = message.body?.getReader()
  if (!reader) throw new Error('Missing original')
  const bytes = new Uint8Array(size)
  let offset = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (offset + value.length > size) {
      await reader.cancel()
      throw new Error('Oversized original')
    }
    bytes.set(value, offset)
    offset += value.length
  }
  if (offset !== size) throw new Error('Incomplete original')
  return bytes
}

// Storage paths are built by the endpoint. Never fetch a user-supplied URL.
export function quoteStorage(bucket, path, token, fetchImpl, input) {
  const base = 'https://firebasestorage.googleapis.com/v0/b/' + encodeURIComponent(bucket) + '/o'
  const object = base + '/' + encodeURIComponent(path)
  const headers = { Authorization: token.replace(/^Bearer /i, 'Firebase ') }
  const mime = originalType(input.file_name, input.file_size)

  async function verify(url) {
    const parsed = new URL(url)
    if (parsed.origin + parsed.pathname !== object || parsed.searchParams.get('alt') !== 'media'
        || !parsed.searchParams.get('token') || parsed.username || parsed.password) throw new Error('Unexpected attachment link')
    const response = await fetchImpl(url, { redirect: 'error' })
    if (!response.ok || await digest(await readOriginal(response, input.file_size)) !== input.sha256)
      throw new Error('Download verification failed')
  }

  async function ensure(bytes) {
    let response = await fetchImpl(object, { headers })
    if (response.status === 404) {
      const boundary = crypto.randomUUID()
      const meta = JSON.stringify({ name: path, contentType: mime })
      const body = new Blob(['--' + boundary + '\r\nContent-Type: application/json; charset=utf-8\r\n\r\n',
        meta, '\r\n--' + boundary + '\r\nContent-Type: ' + mime + '\r\n\r\n', bytes, '\r\n--' + boundary + '--\r\n'])
      response = await fetchImpl(base + '?name=' + encodeURIComponent(path) + '&ifGenerationMatch=0', {
        method: 'POST', body, headers: { ...headers, 'X-Goog-Upload-Protocol': 'multipart',
          'Content-Type': 'multipart/related; boundary=' + boundary },
      })
    }
    if (!response.ok) throw new Error('Storage unavailable')
    const metadata = await response.json()
    const key = metadata.downloadTokens?.split(',')[0]
    if (metadata.name !== path || metadata.contentType !== mime || !key) throw new Error('Incomplete Storage metadata')
    const url = object + '?alt=media&token=' + encodeURIComponent(key)
    await verify(url)
    return url
  }
  return { ensure, verify }
}
