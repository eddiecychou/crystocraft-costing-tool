import {loadOutreachActivity} from './outreachActivity.js'
import {isDashboardB2B,contactTime} from '../../../src/dashboardWorkbench.js'

const headers={'Content-Type':'application/json','Cache-Control':'private, no-store','Netlify-CDN-Cache-Control':'no-store',Vary:'Authorization','X-Content-Type-Options':'nosniff'}
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers})
const CHANNELS=new Set(['Email','WhatsApp Business','Personal WhatsApp','WhatsApp','Alibaba','Phone','Call','Meeting','WeChat'])
export function projectCustomerActivity(customers,records,now=Date.now()) {
  const result=new Map(customers.filter(isDashboardB2B).map(c=>[c.id,{customerId:c.id,lastContactAt:null,historyState:'unknown'}]))
  const add=(id,value)=>{
    const row=result.get(id);if(!row)return
    const date=contactTime(value,now)
    if(date===null){row.partial=true;return}
    if(!row.lastContactAt||date>Date.parse(row.lastContactAt))row.lastContactAt=new Date(date).toISOString()
  }
  const owners = new Map()
  for (const c of customers) {
    for (const field of ['last_contacted','lastOutreachAt']) if (c[field]) add(c.id,c[field])
    for (const id of new Set(Array.isArray(c.linked_marketing_contact_ids) ? c.linked_marketing_contact_ids : [])) {
      if (typeof id !== 'string' || !id || id.includes('/')) { if(result.has(c.id)) result.get(c.id).partial=true; continue }
      if (!owners.has(id)) owners.set(id,new Set())
      owners.get(id).add(c.id)
    }
  }
  const foundLeads = new Set(), seen = new Set()
  for(const record of records){
    if (!record.path || seen.has(record.path)) continue
    seen.add(record.path)
    const lead = record.path.match(/^marketing_contacts\/([^/]+)$/)
    if (lead && owners.has(lead[1])) {
      if (record.missing) continue
      foundLeads.add(lead[1])
      for (const id of owners.get(lead[1])) for (const field of ['last_contacted','lastOutreachAt']) if(record[field]) add(id,record[field])
      continue
    }
    const match=record.path.match(/^(customers|marketing_contacts)\/([^/]+)\/(email_threads|whatsapp_threads|alibaba_threads|enquiries)\/[^/]+$/)
    if(!match || record.migrated_to)continue
    const ids = match[1]==='customers' ? [match[2]] : [...(owners.get(match[2]) || [])]
    for (const id of ids) {
      if (!result.has(id)) continue
      if(match[3]==='enquiries'){
        if(CHANNELS.has(record.channel))add(id,record.date)
        else if(!['Internal','Note','Reference note','Draft'].includes(record.channel))result.get(id).partial=true
      }else add(id,record.date_range?.[1] || record.last_message_at)
    }
  }
  for (const [leadId,ids] of owners) if (!foundLeads.has(leadId)) for (const id of ids) if(result.has(id))result.get(id).partial=true
  return [...result.values()].map(({partial,...row})=>({...row,historyState:partial?'partial':row.lastContactAt?'known':'unknown'}))
}
export function createCustomerWorkbenchHandler({verifyToken,getProfile,load,now=()=>Date.now()}) {
  return async req=>{
    if(req.method!=='GET')return json({error:'Method not allowed.'},405)
    const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
    if(!token||token.length>8192)return json({error:'Please sign in.'},401)
    let uid
    try{uid=(await verifyToken(token)).uid;if(!uid||uid==='mcp-range-upload-service')throw Error()}catch{return json({error:'Please sign in again.'},401)}
    try{
      const profile=await getProfile(uid)
      if(!(profile?.role==='admin'||profile?.role==='staff'&&Array.isArray(profile.modules)&&profile.modules.includes('customers')))return json({error:'Access denied.'},403)
      const {customers,records}=await load(), checkedAt=now()
      return json({checkedAt:new Date(checkedAt).toISOString(),customers:projectCustomerActivity(customers,records,checkedAt)})
    }catch{return json({error:'Contact history could not load. Try again; no quiet-customer selection was made.'},503)}
  }
}
// Selected header fields only: message bodies and attachments never enter this service.
export async function loadCustomerActivity(db,documentId, outreach) {
  // Outreach requests opt into extra sources. Ordinary Dashboard requests
  // never load message text, financial history or project metadata.
  if (outreach) {
    // Only generation needs the six-message excerpt. Safety and queue checks
    // reuse the thread headers, even without a generated WhatsApp summary.
    return loadOutreachActivity(db,{...outreach,context:outreach.context===true && !outreach.newsletter})
  }
  async function pages(target){
    const rows=[];let cursor
    for(let page=0;page<100;page++){
      const query=cursor?target.orderBy(documentId()).startAfter(cursor).limit(500):target.orderBy(documentId()).limit(500)
      const snap=await query.get()
      rows.push(...snap.docs.map(d=>({...d.data(),id:d.id,path:d.ref.path})))
      if(snap.size<500)return rows
      cursor=snap.docs.at(-1)
    }
    throw Error('Contact history is too large for one review.')
  }
  const customers=await pages(db.collection('customers').select('customer_type','tags','last_contacted','lastOutreachAt','linked_marketing_contact_ids'))
  const leadIds = [...new Set(customers.filter(isDashboardB2B).flatMap(c => Array.isArray(c.linked_marketing_contact_ids) ? c.linked_marketing_contact_ids : []))]
    .filter(id => typeof id==='string' && id && !id.includes('/'))
  // Only customers and linked marketing_contacts contribute to the projection.
  // Firestore orders __name__ by path segments. Every customers/... path
  // precedes d/0, regardless of the customer ID. Other early roots are
  // harmless and still rejected by the exact path checks above.
  const fields=['date_range','last_message_at','migrated_to','channel','date']
  const groups=['email_threads','whatsapp_threads','alibaba_threads','enquiries']
  const sources=groups.map(name=>db.collectionGroup(name).select(...fields))
  // Bound fan-out if many leads become linked. The original scan handles
  // that case without a separate request per lead and channel.
  if(leadIds.length<=4){
    const end=db.doc('d/0')
    for(const [i,name] of groups.entries()){
      sources[i]=sources[i].where(documentId(),'<',end)
      for(const id of leadIds){
        sources.push(db.collection('marketing_contacts/'+id+'/'+name).select(...fields))
      }
    }
  }
  const [histories,leads]=await Promise.all([Promise.all(sources.map(pages)),loadLeads()])
  return {customers,records:[...leads,...histories.flat()]}

  async function loadLeads(){
    const leads = []
    for (let i=0;i<leadIds.length;i+=100) {
      const snaps = await db.getAll(...leadIds.slice(i,i+100).map(id=>db.doc('marketing_contacts/'+id)), {fieldMask:['last_contacted','lastOutreachAt']})
      leads.push(...snaps.map(d=>({...d.data(),path:d.ref.path,missing:!d.exists})))
    }
    return leads
  }
}
