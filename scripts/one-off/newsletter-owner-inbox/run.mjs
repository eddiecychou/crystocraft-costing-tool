import { createHash, timingSafeEqual } from 'node:crypto'
import { sendPortalMail } from '../../../netlify/functions/lib/portalMail.js'
import { prepare, validUnsubscribe } from './message.mjs'

const siteId = '4a234708-a213-477f-91a5-97cdc939c1db'
const claim = 'owner-inbox-test'
const result = 'owner-inbox-result'
export const hash = text => createHash('sha256').update(text).digest('hex')
const matches = (value, digest) => /^[a-f0-9]{64}$/.test(digest) &&
  timingSafeEqual(Buffer.from(hash(value), 'hex'), Buffer.from(digest, 'hex'))
const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
})

export function ownerInbox({ gate, openStore, env = process.env, now = Date.now, fetchImpl = fetch }) {
  return async (req, context) => {
    const url = new URL(req.url)
    const deploy = context.deploy
    const deployId = deploy?.id
    if (context.site?.id !== siteId || deploy?.context !== 'deploy-preview' || deploy.published !== false ||
      !/^[a-f0-9]{24}$/.test(deployId || '') ||
      url.origin !== 'https://' + deployId + '--ua-product-manager.netlify.app' ||
      now() >= gate.expires || !['GET', 'POST'].includes(req.method) ||
      !matches(req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] || '', gate.tokenHash))
      return json({ status: 'not_found' }, 404)

    const apiKey = env.RESEND_API_KEY
    if (!apiKey || !/^re_[A-Za-z0-9_-]+$/.test(apiKey)) return json({ status: 'no_provider' }, 503)
    const store = openStore()
    if (req.method === 'GET') {
      const read = key => store.get(key, { type: 'json', consistency: 'strong' })
      const previous = await read(result)
      if (!previous) return json({ status: (await read(claim)) ? 'attempted' : 'ready' })
      const providerStatus = { ...previous }
      if (previous.status === 'accepted') {
        try {
          const delivery = await fetchImpl('https://api.resend.com/emails/' + previous.id, {
            headers: { Authorization: 'Bearer ' + apiKey }, signal: AbortSignal.timeout(6000),
          })
          if (delivery.ok) {
            const mail = await delivery.json()
            if (typeof mail.last_event === 'string' && /^[a-z_]{1,32}$/.test(mail.last_event))
              providerStatus.event = mail.last_event
          }
        } catch {
          // Provider reads are optional. An accepted request cannot be attempted again.
        }
      }
      return json(providerStatus)
    }
    const link = (await req.json().catch(() => null))?.unsubscribe
    if (!validUnsubscribe(link) || !matches(link, gate.linkHash)) return json({ status: 'invalid_link' }, 400)
    const packet = prepare(link)
    const time = new Date(now()).toISOString()
    if (!(await store.setJSON(claim, { time }, { onlyIfNew: true })).modified)
      return json({ status: 'attempted' }, 409)
    const receipt = await sendPortalMail(packet, 'owner-inbox-test/' + gate.tokenHash, {
      apiKey, fetchImpl, timeoutMs: 12000,
    })
    const accepted = receipt.status === 'sent' && /^[a-f0-9-]{36}$/.test(receipt.provider_id)
    const record = { time, status: accepted ? 'accepted' : receipt.status === 'failed' ? 'rejected' : 'unknown',
      ...(accepted ? { id: receipt.provider_id } : {}) }
    await store.setJSON(result, record)
    return json(record)
  }
}
