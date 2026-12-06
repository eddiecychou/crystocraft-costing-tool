import { escapeHtml, renderNewsletterEmail } from '../../../newsletter/content.js'

export const recipient = 'eddie@uart.com.hk'
export const sender = 'Crystocraft <news@crystocraft.com>'
export const subject = 'What would you like to see from Crystocraft?'
export const body = `Hi there,

Thanks for subscribing to Crystocraft. We make crystal gifts and keepsakes, from figurines and music boxes to spinning whisky glasses. We also work with retailers and businesses on wholesale and custom gifts.

Are you shopping for yourself or for a gift, looking for products for your business, or a bit of both? Just reply and tell me what caught your eye. I’d be happy to point you to the right range.

Best regards,
Eddie
Crystocraft`
const address = 'United Art Metals Factory Limited, 11A Seabright Plaza, 9–23 Shell Road, Causeway Bay, Hong Kong'
const label = 'Private inbox test'
export const stage = 'https://native-qa--cc-newsletter-oc-stage.netlify.app'

export function validUnsubscribe(link) {
  if (typeof link !== 'string' || link.length > 350) return false
  try {
    const url = new URL(link)
    return url.origin === stage && !url.username && !url.password && !url.hash &&
      url.pathname === '/api/newsletter-unsubscribe' &&
      [...url.searchParams.keys()].join(',') === 'email,t' &&
      /^qa-footer-owner-inbox-[a-f0-9]{20}@example\.invalid$/.test(url.searchParams.get('email') || '') &&
      /^[a-f0-9]{64}$/.test(url.searchParams.get('t') || '')
  } catch {
    return false
  }
}

export function prepare(link) {
  if (!validUnsubscribe(link)) throw new Error('A signed staging-only opt-out is required')
  const shell = renderNewsletterEmail('confirmation', 'en', { unsubscribe: link }).html
  const first = shell.indexOf('<h1 ')
  const footer = shell.indexOf('<p style="margin:0;padding-top:16px;border-top:')
  if (first < 0 || footer < first) throw new Error('The shared OC email layout changed')
  const paragraphs = body.split('\n\n').map(block =>
    '<p style="margin:20px 0;font:16px/1.6 Arial,Helvetica,sans-serif">' +
    escapeHtml(block).replaceAll('\n', '<br>') + '</p>').join('\n')
  const prefix = shell.slice(0, first).replace(/<title>[^<]+<\/title>/, '<title>' + escapeHtml(subject) + '</title>')
  const caption = '<p style="margin:14px 0;color:#615950;font:13px Arial,Helvetica,sans-serif">' + label + '</p>'
  const html = prefix + caption + paragraphs + shell.slice(footer).replace(/<\/p>/,
    '<br>' + escapeHtml(address) + '</p>')
  return {
    from: sender, to: [recipient], reply_to: recipient, subject, html,
    text: [label, body, address, 'Unsubscribe\n' + link].join('\n\n'),
    headers: { 'List-Unsubscribe': '<' + link + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    tags: [{ name: 'stream', value: 'owner_inbox_test' }],
  }
}
