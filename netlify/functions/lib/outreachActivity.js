import { isDashboardB2B } from '../../../src/dashboardWorkbench.js'
import { address, activityTime, classifyOutreach, historyFailure, threadChannels } from '../../../src/outreachSafety.js'
import { isSuppressed } from './newsletterSuppression.js'

const fields = ['email','customer_type','tags','outreach_manual_only','last_contacted','lastOutreachAt','blockOutreachUntil',
  'email_bounced','email_complained','unsubscribed','unsubscribed_at','unsubscribedAt','suppressed','bounced','status']
const validId = id => typeof id === 'string' && id && !id.includes('/')
const unique = values => [...new Set(values.filter(validId))]
const leadsFor = row => Array.isArray(row.linked_marketing_contact_ids) ? row.linked_marketing_contact_ids : []
const customerFor = row => row.linked_customer_id || row.possible_customer_match?.customer_id
const emails = row => [row.email,row.contact_email,...(Array.isArray(row.contact_emails)?row.contact_emails:[]),...(Array.isArray(row.contacts)?row.contacts:[]).map(c=>c?.email)].map(address)
const data = d => ({...d.data(),id:d.id})
const channels = [...Object.keys(threadChannels),'enquiries']
const dates = ['customer_id','status','cancelled','cancelled_at','createdAt','updatedAt','created_at','updated_at','shippedAt','shipped_at',
  'shipped_date','actual_ship_date','order_date','quote_date','date']

// Match exact ERP codes only. Never use a substring search for correspondence.
export async function erpActivity(code, fetcher=fetch, env=process.env) {
  const key=env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY
  if (!key || !env.SUPABASE_URL) throw Error('ERP lookup unavailable')
  return (await Promise.all(['erp_sales_invoice','erp_sales_order'].map(async type=>{
    const params=new URLSearchParams({select:'date,customer_code,status',customer_code:'eq.'+code,order:'date.desc.nullslast',limit:'1'})
    const res=await fetcher(env.SUPABASE_URL+'/rest/v1/'+type+'?'+params,{headers:{apikey:key,Authorization:'Bearer '+key},
      signal:AbortSignal.timeout(5000),redirect:'error'})
    if (!res.ok) throw Error('ERP history unavailable')
    const rows=await res.json()
    if (!Array.isArray(rows) || rows.some(r=>address(r.customer_code)!==address(code))) throw Error('Invalid ERP history')
    return rows.map(row=>({type,date:row.date}))
  }))).flat()
}

function clean(value, length=200) {
  return String(value || '').replace(/<[^>]*>/g,' ').replace(/https?:\/\/\S+/gi,'[link]')
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,length)
}
const byDate = (a,b) => b.time-a.time
// Reuse the safety scan. A summary can lag the latest import by months.
// Never use a group, another contact's conversation or a migrated copy as prompt text.
const threadTime = r => Math.max(activityTime(r.last_message_at)||0, activityTime(r.date_range?.[1])||0)
export function whatsappRecommendation(records, person, target) {
  const contacts=Array.isArray(person.contacts) ? person.contacts : []
  const matches=contacts.filter(c=>address(c.email)===target)
  const contact=matches.length===1 ? matches[0] : contacts.length<=1 ? contacts[0] || person : {}
  const ambiguous=contacts.length>1 && matches.length!==1
  const threads=records.filter(r=>r.type==='whatsapp_threads' && !r.migrated_to && !r.is_group && r.thread_type!=='group' && !r.group_name &&
    (!r.contact_id || !contacts.length || r.contact_id===(contact.id || contact.contact_id)))
    .sort((a,b)=>threadTime(b)-threadTime(a))
  const latest=threads[0]
  if (!latest) return {}
  const time=threadTime(latest)
  const account=['business','personal'].includes(latest.account) ? latest.account : 'unknown'
  // An unattributed archive on a multi-contact company is a reason to
  // avoid email automation, never evidence for personalizing a message.
  const privateMatch=!ambiguous && (contacts.length<=1 || !!latest.contact_id)
  return { latest, privateMatch, metadata:{recommendedChannel:'whatsapp',
    whatsappLatest:{date:time ? new Date(time).toISOString() : '',account,topic:privateMatch ? clean(latest.topic || latest.subject,80) : ''},
    whatsappNumbers:{primaryPhone:contact.phone || (!contacts.length && person.contact_phone) || '',whatsapp_personal:contact.whatsapp_personal || '',
      whatsapp_business:contact.whatsapp_business || '',whatsapp:contact.whatsapp || (!contacts.length && person.contact_whatsapps?.[0]) || ''}} }
}

export async function whatsappExcerpt(row,read) {
  const thread=await read(row.ref)
  if(!thread || thread.migrated_to || threadTime(thread)!==threadTime(row) || thread.contact_id!==row.contact_id ||
    thread.account!==row.account || thread.group_name || thread.is_group || thread.thread_type==='group') throw Error('Conversation changed')
  return (thread.messages || []).map((m,i)=>({m,i,time:activityTime(m.date)||0}))
    .sort((a,b)=>a.time-b.time || a.i-b.i).slice(-6)
    .map(({m})=>[clean(m.body_text || m.text || m.transcript,240),clean(m.attachment_filename,90)].filter(Boolean).join(' ')).filter(Boolean)
}

export async function liveContext(records, read) {
  const latest = type => records.filter(r=>r.type===type && !r.migrated_to)
    .map(row=>({row,time:activityTime(row.date_range?.[1] || row.last_message_at || row.date)}))
    .filter(r=>r.time).sort(byDate).slice(0,3)
  const emailThreads=await Promise.all(latest('email_threads').map(async({row,time})=>{
    const thread=await read(row.ref)
    if (!thread || thread.migrated_to || activityTime(thread.date_range?.[1] || thread.last_message_at)!==time)
      throw Error('Thread changed')
    const message=(thread.messages || []).map(m=>({m,time:activityTime(m.date)})).sort(byDate)[0]
    if (message?.time>time) throw Error('Thread timestamps disagree')
    const m=message?.m || {}
    const body=String(m.body_text || m.text || '').split(/\r?\n(?:>|On .+ wrote:|--+|From:)/i)[0]
    return {date:new Date(message?.time || time).toISOString(),subject:clean(m.subject || thread.subject,120),
      participants:clean([m.from,m.to].filter(Boolean).join(' → ') || thread.participants,140),snippet:clean(body,240)}
  }))
  const enquiries=latest('enquiries').map(({row,time})=>({date:new Date(time).toISOString(),channel:clean(row.channel,40),
    description:clean(row.description),outcome:clean(row.outcome_notes || row.outcome)}))
  return {emailThreads,enquiries}
}

// One address directory per transaction/batch. Older OC records store secondary
// addresses only inside contacts[] maps. An array-contains query misses those.
// No directory, thread or decision is cached between approval and dispatch.
export async function loadOutreachActivity(db,{tx,recipients,now,requireStandaloneContact=false,newsletter=false,reviewedGreeting=false,context=false,erp=erpActivity}) {
  const get = ref => tx ? tx.get(ref) : ref.get()
  const all = refs => refs.length ? (tx || db).getAll(...refs) : []
  const query = async (name,key,values,projection) => {
    const docs=[]
    const ids=unique(values)
    for(let i=0;i<ids.length;i+=30) {
      const q=db.collection(name).where(key,'in',ids.slice(i,i+30)).select(...projection)
      docs.push(...(await get(q)).docs.map(data))
    }
    return docs
  }
  const targets=unique(recipients.map(r=>address(r.email)))
  const leadFields=[...fields,...(newsletter?[]:['phone','whatsapp','whatsapp_business','whatsapp_personal']),'linked_customer_id','possible_customer_match','emailable','source_import','audiences']
  const [directory,byEmail,other]=await Promise.all([
    get(db.collection('customers').select(...fields,...(newsletter?[]:['contact_phone','contact_whatsapps']),'contact_email','contact_emails','contacts','linked_marketing_contact_ids','erp_code','erp_code_shared')),
    query('marketing_contacts','email',targets,leadFields),
    all(targets.flatMap(e=>[db.doc('website_newsletter/'+e),db.doc('contacts/'+e)])),
  ])
  const customers=directory.docs.map(data)
  const others=new Map(other.map(d=>[d.ref.path,d.data()]))
  const leads=new Map(byEmail.map(l=>[l.id,l]))
  async function loadLeads(ids) {
    const missing=unique(ids).filter(id=>!leads.has(id))
    for(let i=0;i<missing.length;i+=100){
      const refs=missing.slice(i,i+100).map(id=>db.doc('marketing_contacts/'+id))
      for(const d of await (tx || db).getAll(...refs,{fieldMask:leadFields})) if(d.exists) leads.set(d.id,data(d))
    }
  }
  await loadLeads([...targets,...recipients.filter(r=>r.source==='contact').map(r=>r.id)])
  const matches=recipients.map(({email,id,source})=>{
    const target=address(email)
    const direct=[...leads.values()].filter(l=>address(l.email || l.id)===target || (source==='contact' && l.id===id))
    const companies=customers.filter(c=>emails(c).includes(target) || (source==='customer' && c.id===id) ||
      direct.some(l=>customerFor(l)===c.id || leadsFor(c).includes(l.id)))
    return {target,source,id,direct,companies}
  })
  const ids=unique(matches.flatMap(m=>m.companies.map(c=>c.id)))
  await loadLeads(matches.flatMap(m=>m.companies.flatMap(leadsFor)))
  for (const key of ['linked_customer_id','possible_customer_match.customer_id']) {
    for(const l of await query('marketing_contacts',key,ids,leadFields)) leads.set(l.id,l)
  }
  // A reviewed greeting still checks every linked subscription and suppression.
  // Personal sales timing, project history and manual-pitch preferences do not apply.
  const greeting = newsletter && reviewedGreeting
  const [orders,quotes,projects]=greeting ? [[],[],[]] : await Promise.all([
    query('orders','customer_id',ids,dates),query('client_quotes','customer_id',ids,dates),
    query('pd_prompt_templates','customerId',ids,['customerId','status','archived','active']),
  ])
  const cache=new Map()
  function history(path){
    if(!cache.has(path)) cache.set(path,Promise.all(channels.map(async type=>{
      const fields=type==='enquiries'?['date','channel','migrated_to','status','todo_text','todo_status',...(context?['description','outcome_notes','outcome']:[])]:['date_range','last_message_at','migrated_to',...(type==='whatsapp_threads'&&!newsletter?['account','contact_id','thread_type','group_name','is_group','topic','subject']:[])]
      const snap=await get(db.collection(path+'/'+type).select(...fields))
      return snap.docs.map(d=>({...d.data(),type,ref:d.ref}))
    })).then(groups=>groups.flat()))
    return cache.get(path)
  }
  const result=[]
  // Bound parallel reads, particularly for customers with many historical leads.
  for(let i=0;i<matches.length;i+=8) result.push(...await Promise.all(matches.slice(i,i+8).map(async m=>{
    const {target,source,id,direct,companies}=m
    try {
      const linked=[...leads.values()].filter(l=>direct.some(d=>d.id===l.id) ||
        companies.some(c=>leadsFor(c).includes(l.id) || customerFor(l)===c.id))
      const customer=companies.find(c=>c.id===id && emails(c).includes(target))
      const lead=direct.find(l=>l.id===id && address(l.email)===target)
      if (!target || (source==='customer' && !customer) || (source==='contact' && !lead))
        return historyFailure('Saved recipient has changed')
      if (requireStandaloneContact && source==='contact' && (companies.length || direct.length !== 1))
        return historyFailure('Check for a matching customer or duplicate marketing contact before drafting')
      if (!newsletter && source==='contact' && (lead.source_import==='wordpress_signup' || !lead.emailable ||
          (lead.status && lead.status!=='subscribed') || !lead.audiences?.includes('trade') || customerFor(lead) || lead.possible_customer_match))
        return historyFailure('Choose the linked customer or an eligible trade contact')
      const people=[...companies,...linked]
      if (greeting) {
        // A missing historical CRM link is not an opt-out. Failed reads still block.
        const related=[...people,others.get('website_newsletter/'+target),others.get('contacts/'+target)]
        const blocked=related.some(row=>isSuppressed(row) || row?.suppressed || row?.bounced)
        return blocked ? historyFailure('Suppressed, unsubscribed or bounced') : {gate:'green',gateReasons:[]}
      }
      const partial=companies.some(c=>(c.linked_marketing_contact_ids!=null && !Array.isArray(c.linked_marketing_contact_ids)) ||
        leadsFor(c).some(l=>!leads.has(l))) ||
        linked.some(l=>customerFor(l) && !companies.some(c=>c.id===customerFor(l)))
      const rows=await Promise.all([...companies.map(c=>history('customers/'+c.id)),...linked.map(l=>history('marketing_contacts/'+l.id)),
        ...[...new Set(companies.map(c=>c.erp_code?.trim()).filter(Boolean))].map(code=>{
          if(!cache.has('erp:'+code)) cache.set('erp:'+code,erp(code))
          return cache.get('erp:'+code)
        })])
      const owned = row => companies.some(c=>c.id===(row.customer_id || row.customerId))
      const records=[...rows.flat(),...orders.filter(owned).map(r=>({...r,type:'orders'})),
        ...quotes.filter(owned).map(r=>({...r,type:'client_quotes'})),...projects.filter(owned).map(r=>({...r,type:'pd_prompt_templates'}))]
      const suppressed=[...people,others.get('website_newsletter/'+target),others.get('contacts/'+target)].some(isSuppressed)
      const gate=classifyOutreach({people,records,now,partial,suppressed,strict:!newsletter || companies.some(isDashboardB2B)})
      // A shared mailbox must pass every company's checks independently.
      // An old conversation with A cannot establish a history for B.
      if (companies.length>1 && gate.gate==='green') {
        for(const c of companies) {
          const related=linked.filter(l=>leadsFor(c).includes(l.id) || customerFor(l)===c.id)
          const paths=new Set(['customers/'+c.id,...related.map(l=>'marketing_contacts/'+l.id)])
          const one=classifyOutreach({people:[c,...related],now,strict:!newsletter || isDashboardB2B(c),
            records:records.filter(r=>r.ref && paths.has(r.ref.path.split('/').slice(0,2).join('/')))})
          if (one.gate!=='green') return one
        }
      }
      if (!newsletter && (customer || lead)) {
        const person=source==='customer'?customer:lead
        const prefix=(source==='customer'?'customers/':'marketing_contacts/')+id+'/'
        const own=records.filter(r=>r.ref?.path.startsWith(prefix) || (source==='customer' && linked.some(l=>
          address(l.email)===target && (leadsFor(person).includes(l.id)||customerFor(l)===id) &&
          r.ref?.path.startsWith('marketing_contacts/'+l.id+'/'))))
        const {latest,metadata,privateMatch}=whatsappRecommendation(own,person,target)
        if (latest) {
          Object.assign(gate,metadata)
          if (context && privateMatch && gate.gate==='green') gate.whatsappMessages=await whatsappExcerpt(latest,async ref=>(await get(ref)).data())
        }
      }
      if (context && gate.gate==='green') {
        // Never mix two companies' snippets just because they share an address.
        if (!customer && companies.length>1) return historyFailure('Multiple matching companies')
        const owner=customer || companies[0]
        const own=records.filter(r=>r.ref && (r.ref.path.startsWith('customers/'+owner?.id+'/') ||
          linked.some(l=>r.ref.path.startsWith('marketing_contacts/'+l.id+'/') &&
            (owner?(leadsFor(owner).includes(l.id) || customerFor(l)===owner.id):l.id===id))))
        Object.assign(gate,await liveContext(own,async ref=>(await get(ref)).data()),{erp_code:owner && !owner.erp_code_shared ? owner.erp_code || '' : ''})
      }
      return gate
    } catch {
      console.error('Outreach safety check failed for a recipient. Delivery blocked.')
      return historyFailure()
    }
  })))
  return result
}
