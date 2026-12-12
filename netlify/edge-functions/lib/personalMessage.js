import { buildResendTags } from './resendTags.js'

export function personalSender(get) {
  return { FROM: get('MAIL_PERSONAL_FROM'), REPLY_TO: get('MAIL_REPLY_TO') || get('MAIL_ADMIN') || '' }
}

const escHtml = s => String(s ?? '').replace(/[&<>"]/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
))

// Plain paragraphs + up to 2 images + any number of links — deliberately NOT
// a styled template (no brand colors/header/footer like send-campaign.js's
// Unlayer output). The whole point of this feature is a personal note, not
// something that reads as a marketing email; images/links are just appended
// plainly below the text.
function buildHtml(text, imageUrls, links) {
  const paragraphs = text.split(/\n{2,}/).map(p =>
    `<p style="margin:0 0 1em;">${escHtml(p).replace(/\n/g, '<br>')}</p>`
  ).join('')
  const images = (imageUrls || []).slice(0, 2).map(url =>
    `<img src="${escHtml(url)}" alt="" style="max-width:420px;width:100%;height:auto;display:block;margin:0 0 12px;">`
  ).join('')
  const linkList = (links || []).map(l =>
    `<p style="margin:6px 0 0;"><a href="${escHtml(l.url)}">${escHtml(l.title || l.url)}</a></p>`
  ).join('')
  return `<div style="font-family:Helvetica,Arial,sans-serif;font-size:14px;color:#222;">${paragraphs}${images}${linkList}</div>`
}

function buildTextFallback(text, links) {
  if (!(links || []).length) return text
  const linkLines = links.map(l => `${l.title || ''}\n${l.url}`.trim()).join('\n\n')
  return `${text}\n\n${linkLines}`.trim()
}

export function personalMessage({ FROM, REPLY_TO }, { customerEmail, subject, text, imageUrls, links, draftId, recipientId, recipientKind }) {
  const tags = buildResendTags([
    { name:'draft_id', value:draftId, prefix:'draft' },
    { name:recipientKind === 'contact' ? 'mc_id' : 'customer_id', value:recipientId,
      prefix:recipientKind === 'contact' ? 'mc' : 'customer' },
  ])
  const payload = {
    from:FROM, to:customerEmail, subject, text:buildTextFallback(text, links), html:buildHtml(text,imageUrls,links),
    ...(REPLY_TO ? {reply_to:REPLY_TO} : {}), ...(tags.length ? {tags} : {}),
  }
  return payload
}
