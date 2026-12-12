import { asOcDate } from './ocTime.js'
import { outreachDaysAgo, COOLDOWN_DAYS } from './outreachTiming.js'

export function outreachHold(record) {
  return Array.isArray(record?.tags) && record.tags.some(tag => /^outreach (strategy pending|hold)$/i.test(String(tag).trim()))
    ? 'Outreach on hold. Check the customer’s tags before drafting.' : ''
}

export function draftFields(d) {
  return { subject: d.draftSubject, body: d.draftBody, imageUrls: d.imageUrls || [],
    links: d.links || (d.blogLink ? [d.blogLink] : []) }
}

export function reviewSnapshot(d, fields = draftFields(d)) {
  return [d.customerId, d.source || 'customer', d.customerEmail, fields.subject, fields.body,
    fields.imageUrls, fields.links.map(link => [link.title || '', link.url])]
}

export function greetingWarning(email, name) {
  const local = String(email || '').toLowerCase().split(/[@+]/)[0]
  if (/^(info|sales|purchasing|purchase|orders?|enquir(?:y|ies)|inquir(?:y|ies)|admin|office|team|contact|support|hello|marketing|service|reception|accounts|procurement|buying|customerservice|general|mail)([._-]|\d|$)/.test(local)) {
    return 'Shared inbox · check the greeting'
  }
  const tokens = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().split(/[^a-z]+/).filter(word => word.length > 1)
  const names = tokens(name)
  if (names.length && tokens(local).length >= 2 && !names.some(word => tokens(local).includes(word))) {
    return 'Name and email differ · check the greeting'
  }
  return ''
}

export function recentVisitor(portal, activity, now = Date.now()) {
  // Invalid cooldown history is treated as zero days old. A login needs
  // positive evidence instead, so never interpret an invalid date as today.
  const days = (now - asOcDate(portal?.lastLoginAt).getTime()) / 86400000
  return portal?.portalStatus === 'active' && days >= 0 && days <= 60 &&
    activity?.historyState === 'known' && !!activity.lastContactAt &&
    outreachDaysAgo(activity.lastContactAt, now) >= COOLDOWN_DAYS
}

// Consider only the latest message to this saved address. Never use an older
// open to re-target a recipient whose more recent message has a reply.
export function engagementWindow(sent, now = Date.now()) {
  const latest = new Map()
  for (const d of sent) {
    const email = d.customerEmail?.trim().toLowerCase()
    if (!email || d.status !== 'sent') continue
    const prev = latest.get(email)
    if (!prev || outreachDaysAgo(d.sentAt, now) < outreachDaysAgo(prev.sentAt, now)) latest.set(email, d)
  }
  const eligible = new Map()
  for (const [email, d] of latest) {
    if (!d.sentAt || d.repliedAt || outreachDaysAgo(d.sentAt, now) < COOLDOWN_DAYS) continue
    const times = [d.engagement?.openedAt, d.engagement?.clickedAt].filter(Boolean).map(t => asOcDate(t).getTime())
    const at = Math.max(...times)
    const days = (now - at) / 86400000
    if (days >= 7 && days <= 21 && at >= asOcDate(d.sentAt).getTime()) eligible.set(email, d)
  }
  return eligible
}
