import { NEWSLETTER_DAILY_LIMIT, newsletterQuotaDay } from '../../../newsletter/manualLimits.js'
import { manualSendCount } from '../../../newsletter/sharedQuota.js'

function unpack(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key,value]) => [
    key, value.mapValue ? unpack(value.mapValue.fields) : value.stringValue,
  ]))
}

async function previousManualSends(root, headers, day, request) {
  const since = day + 'T00:00:00Z'
  async function select(collectionId, timestamp, paths) {
    const result = await request(root + ':runQuery', {
      method:'POST', headers, body:JSON.stringify({structuredQuery:{
        from:[{collectionId}], select:{fields:paths.map(fieldPath => ({fieldPath}))},
        where:{fieldFilter:{field:{fieldPath:timestamp},op:'GREATER_THAN_OR_EQUAL',value:{timestampValue:since}}},
      }}),
    })
    if (!result.ok) throw Error('Could not check earlier OC email sends.')
    const rows = await result.json()
    if (rows.some(row => row.error)) throw Error('Could not check earlier OC email sends.')
    return rows.filter(row => row.document)
  }
  const [drafts, campaigns] = await Promise.all([
    select('outreach_drafts','sentAt',['sentAt']),
    select('marketing_campaigns','updated_at',['segment','sent']),
  ])
  return manualSendCount(drafts.length,campaigns.map(row => unpack(row.document.fields)),day)
}

async function changeQuota(project, token, day, change, request) {
  const root = 'https://firestore.googleapis.com/v1/projects/' + project + '/databases/(default)/documents'
  const url = root + '/newsletter_send_quota/' + day
  const headers = { Authorization:'Bearer ' + token, 'Content-Type':'application/json' }
  let manualCount
  for (let attempt = 0; attempt < 8; attempt++) {
    const read = await request(url,{headers})
    const record = read.ok ? await read.json() : null
    if (!read.ok && read.status !== 404) throw Error('Could not read the OC email allowance.')
    const initialized = record?.fields?.includesManualHistory?.booleanValue === true
    if (!initialized) manualCount ??= await previousManualSends(root,headers,day,request)
    const current = Number(record?.fields?.reserved?.integerValue || 0) + (initialized ? 0 : manualCount)
    const reserved = change(current)
    if (reserved === current && initialized) return 0
    const currentDocument = record?.updateTime ? { updateTime:record.updateTime } : { exists:false }
    const written = await request(root + ':commit', {
      method:'POST', headers, body:JSON.stringify({writes:[{
        update:{ name:'projects/' + project + '/databases/(default)/documents/newsletter_send_quota/' + day,
          fields:{ reserved:{integerValue:String(reserved)}, includesManualHistory:{booleanValue:true} } },
        updateMask:{fieldPaths:['reserved','includesManualHistory']}, currentDocument,
      }]}),
    })
    if (written.ok) return reserved - current
    const error = (await written.json().catch(() => ({}))).error?.status
    if (!['ABORTED','FAILED_PRECONDITION','ALREADY_EXISTS'].includes(error) && ![409,412].includes(written.status)) {
      throw Error('Could not reserve the OC email allowance.')
    }
  }
  throw Error('The OC email allowance is busy. Try again shortly.')
}

export async function reserveOcEmail(project, token, count, { now = Date.now, request = fetch } = {}) {
  const day = newsletterQuotaDay(now())
  const slots = await changeQuota(project,token,day,current => current +
    Math.max(0, Math.min(count, NEWSLETTER_DAILY_LIMIT - current)),request)
  return { slots, day }
}

export async function releaseOcEmail(project, token, day, count, request = fetch) {
  if (count) await changeQuota(project,token,day,current => Math.max(0,current-count),request)
}

export const rejectedWithoutSend = status => status >= 400 && status < 500 && ![408,409].includes(status)
