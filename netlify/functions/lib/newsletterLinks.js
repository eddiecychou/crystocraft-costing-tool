import { createHmac } from 'node:crypto'

export function newsletterToken(secret, action, email, nonce) {
  return createHmac('sha256', secret).update(JSON.stringify([action, email, nonce])).digest('hex')
}

export function newsletterLink(config, action, email, nonce) {
  const url = new URL('/api/newsletter-' + action, config.base)
  url.search = new URLSearchParams({ email, t: newsletterToken(config.secret, action, email, nonce) }).toString()
  return url.href
}
