import { newsletterQuotaDay } from '../../../newsletter/manualLimits.js'

const basePath = project => 'projects/' + project + '/databases/(default)/documents'
const api = 'https://firestore.googleapis.com/v1/'
const validId = value => typeof value === 'string' && value.length > 0 && value.length <= 220 && !value.includes('/')
const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
const quote = String.fromCharCode(96)
const field = key => quote + key.replaceAll('\\','\\\\').replaceAll(quote,'\\'+quote) + quote

export async function queuedMailId(kind, referenceId, recipientId) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([kind,referenceId,recipientId])))
  return 'oc-approved-' + Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2,'0')).join('')
}

async function read(root, headers, collection, id, request) {
  const res = await request(api + root + '/' + collection + '/' + encodeURIComponent(id),{headers})
  if (res.status === 404) return null
  if (!res.ok) throw Error('Could not check the scheduled email.')
  return res.json()
}

export async function hasQueuedMail(project,token,id,request=fetch) {
  const record = await read(basePath(project),{Authorization:'Bearer ' + token},'oc_mail_queue',id,request)
  return !!record
}

export async function enqueueOcMail({project,token,kind,referenceId,recipientId,recipientKind,uid,payload,
  request=fetch,now=Date.now}) {
  if (!validId(referenceId) || !validId(recipientId) || !validId(uid) || !['daily-draft','campaign'].includes(kind)) {
    throw Error('Reload the saved item before scheduling it.')
  }
  const email = normalize(payload.to)
  if (!/^[^@/\s]+@[^@/\s]+\.[^@/\s]+$/.test(email)) throw Error('The saved recipient is invalid.')
  const root = basePath(project)
  const headers = {Authorization:'Bearer ' + token,'Content-Type':'application/json'}
  const id = await queuedMailId(kind,referenceId,recipientId)
  const daily = kind === 'daily-draft'
  const collection = daily ? 'outreach_drafts' : 'marketing_campaigns'
  const [existing,parent] = await Promise.all([
    read(root, headers, 'oc_mail_queue', id, request), read(root,headers,collection,referenceId,request),
  ])
  const t = now(), nextAt = Date.parse(newsletterQuotaDay(t) + 'T00:00:00Z') + 86400000
  if (existing) {
    const state = existing.fields?.state?.stringValue
    if (['queued','sending','sent'].includes(state)) return {queued:true,nextAt:Number(existing.fields?.nextAt?.integerValue || nextAt)}
    throw Error('This scheduled email needs review in OC.')
  }
  const data = parent?.fields
  const get = key => data?.[key]?.stringValue
  if (daily) {
    if (get('status') !== 'pending_review' || normalize(get('customerEmail')) !== email ||
        get('customerId') !== recipientId || (get('source') || 'customer') !== recipientKind) {
      throw Error('The saved Daily Draft no longer matches this send.')
    }
  } else if (get('status') !== 'active' || data.segment?.mapValue?.fields?.source?.stringValue === 'newsletter') {
    throw Error('The campaign is unavailable for scheduling.')
  }
  const parentUpdate = daily ? {
    fields:{status:{stringValue:'scheduled'},queuedMailId:{stringValue:id},queuedSubject:{stringValue:payload.subject}},
    fieldPaths:['status','queuedMailId','queuedSubject'],
  } : {
    fields:{queued:{mapValue:{fields:{[recipientId]:{stringValue:new Date(nextAt).toISOString()}}}}},
    fieldPaths:['queued.' + field(recipientId)],
  }
  const values = { kind, referenceId, recipientId, recipientKind, authorizedBy:uid, email,
    payload:JSON.stringify(payload), state:'queued' }
  const commit = await request(api + root + ':commit',{method:'POST', headers, body:JSON.stringify({writes:[
    { update:{name:root+'/oc_mail_queue/'+id, fields:{
      ...Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{stringValue:value}])),
      nextAt:{integerValue:String(nextAt)}, authorizedAt:{timestampValue:new Date(t).toISOString()},
    }},currentDocument:{exists:false}},
    { update:{name:root+'/'+collection+'/'+referenceId,fields:parentUpdate.fields},
      updateMask:{fieldPaths:parentUpdate.fieldPaths},
      currentDocument:daily ? {updateTime:parent.updateTime} : {exists:true} },
  ]})})
  if (commit.ok) return {queued:true,nextAt}
  const saved = await read(root,headers,'oc_mail_queue',id,request)
  if (saved && ['queued','sending','sent'].includes(saved.fields?.state?.stringValue)) return {queued:true,nextAt}
  throw Error('Could not queue this email. It remains unsent.')
}
