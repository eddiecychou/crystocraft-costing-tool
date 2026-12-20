import { outreachHold } from './dailyDraftReview.js'
import { asOcDate } from './ocTime.js'
import { COOLDOWN_DAYS, outreachBlocked, outreachDaysAgo } from './outreachTiming.js'

export const address = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
export const historyFailure = reason => ({
  gate:'red', historyState:'partial', gateReasons:[reason || 'Contact history unavailable'], lastEmail:null, lastOrder:null,
})
export function activityTime(value) {
  if (!value) return null
  const t = asOcDate(value).getTime()
  return Number.isFinite(t) && t > 0 ? t : null
}
export const threadChannels = {email_threads:'Email',whatsapp_threads:'WhatsApp',alibaba_threads:'Alibaba'}
const contactChannels = new Set(['Email','WhatsApp Business','Personal WhatsApp','WhatsApp','Alibaba','Phone','Call','Meeting','WeChat'])
const iso = value => value ? new Date(value).toISOString() : null

// The strict history rule applies to personal outreach and matched B2B records.
// Consent-only newsletter recipients still pass through the subscription checks.
export function classifyOutreach({ people=[], records=[], strict=true, suppressed=false, partial=false,
  historyState, now=Date.now() }) {
  const red = new Set(), yellow = new Set()
  let lastEmail=0, lastOrder=0, lastContact=0
  const recent = t => t && now-t <= 30*86400000
  if (suppressed) red.add('Suppressed, unsubscribed or bounced')
  for (const p of people) {
    if (p.outreach_manual_only === true) yellow.add('VIP · manual outreach only')
    if (outreachHold(p)) red.add('Outreach hold tag')
    if (outreachBlocked(p.blockOutreachUntil,now)) red.add('Outreach paused')
    if (outreachDaysAgo(p.lastOutreachAt,now)<COOLDOWN_DAYS) red.add('14-day outreach cooldown')
    if (p.suppressed || p.bounced || p.email_bounced || p.email_complained || p.unsubscribed ||
        p.unsubscribedAt || p.unsubscribed_at || ['bounced','cleaned','unsubscribed','suppressed','complained'].includes(p.status))
      red.add('Suppressed, unsubscribed or bounced')
    for (const raw of [p.last_contacted,p.lastOutreachAt]) if (raw) {
      const time=activityTime(raw)
      if (!time || time>now) partial=true
      else lastContact=Math.max(lastContact,time)
    }
  }
  for (const row of records) {
    if (row.migrated_to) continue
    const type=row.type
    if (type==='pd_prompt_templates') {
      if (!row.archived && row.active!==false && !['archived','cancelled','canceled','closed','completed','on hold','inactive'].includes(address(row.status)))
        yellow.add('Active Product Design project')
      continue
    }
    if (type==='enquiries') {
      if (row.status==='Open') red.add('Open enquiry')
      if (row.todo_text?.trim() && row.todo_status!=='done') red.add('Unresolved follow-up task')
      if (contactChannels.has(row.channel)) {
        const t=activityTime(row.date)
        if (!t || t>now) partial=true
        else lastContact=Math.max(lastContact,t)
      } else if (!['Internal','Note','Reference note','Draft'].includes(row.channel)) partial=true
      continue
    }
    if (Object.hasOwn(threadChannels,type)) {
      const times = [row.date_range?.[1],row.last_message_at,...(row.messages || []).map(m=>m.date || m.timestamp)].filter(Boolean).map(activityTime)
      if (!times.length || times.some(t=>!t || t>now)) partial=true
      for (const t of times) if (t && t<=now) {
        lastContact=Math.max(lastContact,t)
        if (type==='email_threads') lastEmail=Math.max(lastEmail,t)
        if (recent(t)) red.add(threadChannels[type]+' message within 30 days')
      }
      continue
    }
    const label=({orders:'OC order',client_quotes:'OC quotation',erp_sales_order:'ERP order',erp_sales_invoice:'ERP invoice'})[type]
    if (!label) continue
    if (type!=='client_quotes' && (row.cancelled || row.cancelled_at || ['cancelled','canceled','voided','void'].includes(address(row.status)))) continue
    const times=[row.createdAt,row.updatedAt,row.created_at,row.updated_at,row.shippedAt,row.shipped_at,row.shipped_date,row.actual_ship_date,row.order_date,row.quote_date,row.date].filter(Boolean).map(activityTime)
    if (!times.length || times.some(t=>!t)) partial=true
    const t=Math.max(0,...times)
    if (t>now) partial=true
    if (type!=='client_quotes') lastOrder=Math.max(lastOrder,t)
    if (recent(t)) red.add(label+' within 30 days')
  }
  const state=partial || historyState==='partial' ? 'partial' : historyState || (lastContact?'known':'unknown')
  if (state==='partial' || (strict && state!=='known')) red.add(state==='partial'?'Incomplete contact history':'Unknown contact history')
  return {gate:red.size?'red':yellow.size?'yellow':'green',gateReasons:[...red,...yellow].sort(),
    historyState:state,lastEmail:iso(lastEmail),lastOrder:iso(lastOrder)}
}
