import {createHash} from 'node:crypto'
import {PART,CATEGORIES,validateFile} from '../../../src/pdAssetModel.js'

const headers={'Cache-Control':'private, no-store','Netlify-CDN-Cache-Control':'no-store',Vary:'Authorization','X-Content-Type-Options':'nosniff'}
const json=(data,status=200)=>Response.json(data,{status,headers})
const validId=id=>typeof id==='string' && /^[\w-]{1,128}$/.test(id) && !/^__.*__$/.test(id)
const digest=s=>typeof s==='string' && /^[a-f0-9]{64}$/.test(s)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
class Problem extends Error {
  constructor(message,status){super(message);this.status=status}
}
function check(ok,message='Invalid file request.',status=400){
  if(!ok)throw new Problem(message,status)
}
function field(value,max){
  check(typeof value==='string' && value.trim() && value.length<=max,'Complete the title, design revision and change note.')
  return value.trim()
}
const describe=({name,size,sha256})=>({name,size,sha256})
function visible(v){
  return {...v,original:describe(v.original),preview:v.preview?describe(v.preview):null}
}
// Each part is immutable and content-addressed within one project. Server-only
// manifests bind the exact ordered parts to an original and its optional preview.
async function verify(objects,prefix,file,isPreview){
  try{validateFile(file,isPreview)}catch{throw new Problem('Unsupported file or size.',400)}
  const {size,parts,sha256}=file
  check(digest(sha256)&&Array.isArray(parts)&&parts.length===Math.ceil(size/PART)&&parts.every(digest))
  const full=createHash('sha256')
  // Keep memory bounded while overlapping cross-region storage reads.
  for(let offset=0;offset<parts.length;offset+=4){
    const batch=await Promise.all(parts.slice(offset,offset+4).map(key=>objects.read(prefix+key)))
    batch.forEach((bytes,j)=>{
      const i=offset+j
      check(bytes.length===Math.min(PART,size-i*PART)&&sha(bytes)===parts[i],'Incomplete upload. Please retry.',409)
      full.update(bytes)
    })
  }
  check(full.digest('hex')===sha256,'File verification failed. Please retry.',409)
  return {...describe(file),parts}
}

export function projectRepo(db,id){
  const project=db.collection('pd_projects').doc(id),assets=project.collection('assets')
  const versions=key=>assets.doc(key).collection('versions')
  return {
    project:async()=>(await project.get()).data(),
    current:async key=>(await assets.doc(key).get()).data(),
    list:async key=>(await (key?versions(key).orderBy('version','desc'):assets.orderBy('at','desc')).get()).docs.map(doc=>doc.data()),
    get:async(key,n)=>(await versions(key).doc(String(n)).get()).data(),
    date:(key,expected,hash,modifiedAt)=>db.runTransaction(async tx=>{
      const head=assets.doc(key)
      const p=(await tx.get(project)).data(),row=(await tx.get(head)).data()
      check(p&&!p.archived&&row&&row.status!=='Deleted'&&row.version===expected&&row.original.sha256===hash,
        'File changed. Refresh before updating the date.',409)
      if(row.modifiedAt!==modifiedAt)tx.update(head,{modifiedAt})
      return {modifiedAt}
    }),
    append:(entry,expected)=>db.runTransaction(async tx=>{
      const head=assets.doc(entry.id)
      const p=(await tx.get(project)).data(),last=(await tx.get(head)).data()
      if(last?.requestId===entry.requestId && last.actor===entry.actor)return last
      check(p && !p.archived && p.revision===entry.projectRevision && (last?.version||0)===expected,
        'The project or file changed. Refresh before saving.',409)
      // Version check and deletion state must be enforced in the same transaction.
      if(entry.action==='delete')check(last?.status==='Draft','Only a current draft can be deleted.',409)
      check((last?.status==='Deleted')===(entry.action==='recover'),'File was deleted or restored. Refresh the library.',409)
      const saved={...entry,version:expected+1,at:new Date().toISOString()}
      if(entry.action!=='save'&&last?.modifiedAt&&last.original.sha256===entry.original.sha256)
        saved.modifiedAt=last.modifiedAt
      tx.create(versions(entry.id).doc(String(saved.version)),saved)
      tx.set(head,saved)
      return saved
    })
  }
}

export function createAssetsHandler({verifyToken,getProfile,repository,objects}){
  return async req=>{
    const token=req.headers.get('authorization')?.match(/^Bearer (\S{1,8192})$/i)?.[1]
    let uid
    if(token)try{uid=(await verifyToken(token)).uid}catch{}
    if(!uid||uid.startsWith('mcp-'))return json({error:'Please sign in.'},401)
    try{
      const user=await getProfile(uid)
      check(user?.role==='admin'||(user?.role==='staff'&&Array.isArray(user.modules)&&user.modules.includes('product_design')),'Access denied.',403)
      const q=new URL(req.url).searchParams,project=q.get('project'),id=q.get('id'),op=q.get('op')
      check(validId(project)&&(!q.has('id')||validId(id)))
      const repo=repository(project),p=await repo.project()
      check(p,'Project not found.',404)
      const prefix='pd_private_assets/'+project+'/parts/'
      if(req.method==='GET'&&op==='deleted'){
        check(user.role==='admin'&&!id,'Admin access required.',403)
        return json((await repo.list()).filter(row=>row.status==='Deleted').map(visible))
      }
      if(req.method==='GET'&&id&&user.role!=='admin'){
        check((await repo.current(id))?.status!=='Deleted','File not found.',404)
      }
      if(req.method==='GET'&&op==='list'){
        const rows=await repo.list(id)
        return json(rows.filter(row=>id||row.status!=='Deleted').map(visible))
      }
      if(req.method==='GET'&&op==='read'){
        const v=Number(q.get('v')),index=Number(q.get('index'))
        check(validId(id)&&Number.isSafeInteger(v)&&v>0&&Number.isInteger(index)&&index>=0)
        const row=await repo.get(id,v)
        const file=q.get('kind')==='preview'?row?.preview:row?.original
        check(file && index<file.parts.length,'File not found.',404)
        const part=await objects.read(prefix+file.parts[index])
        check(sha(part)===file.parts[index],'Storage verification failed.',409)
        return new Response(part,{headers:{...headers,'Content-Type':'application/octet-stream','Content-Disposition':'attachment'}})
      }
      check(!p.archived,'This project is archived.',409)
      if(req.method==='PUT'&&op==='part'){
        const key=q.get('hash')
        check(digest(key)&&Number(req.headers.get('content-length'))<=PART)
        const bytes=Buffer.from(await req.arrayBuffer())
        check(bytes.length>0&&bytes.length<=PART&&sha(bytes)===key,'Upload checksum mismatch.')
        await objects.put(prefix+key,bytes,'application/octet-stream')
        return json({ok:true})
      }
      check(req.method==='POST'&&validId(id)&&['date','save','restore','approve','delete','recover'].includes(op))
      const raw=await req.text()
      check(raw.length<=16384)
      let data
      try{data=JSON.parse(raw)}catch{throw new Problem('Invalid request.',400)}
      if(data?.modifiedAt!==undefined||op==='date'){
        check(Number.isSafeInteger(data?.modifiedAt)&&data.modifiedAt>0&&data.modifiedAt<=Date.now()+300000)
        if(op==='date'){
          check(user.role==='admin','Admin access required.',403)
          check(digest(data.sha256)&&Number.isSafeInteger(data.expected))
          return json(await repo.date(id,data.expected,data.sha256,new Date(data.modifiedAt).toISOString()))
        }
      }
      check(data&&validId(data.requestId)&&Number.isSafeInteger(data.expected)&&data.expected>=0)
      check(data.projectRevision===p.revision,'Refresh the project before uploading.',409)
      const entry={id,requestId:data.requestId,actor:uid,actorLabel:user.displayName||user.name||user.email||uid,
        note:field(data.note,500),projectRevision:p.revision,eventId:p.eventId||null,action:op,status:op==='approve'?'Approved':'Draft'}
      if(op==='save'){
        check(CATEGORIES.includes(data.category),'Choose a file category.')
        entry.title=field(data.title,120)
        entry.label=field(data.label,48)
        entry.category=data.category
        if(data.modifiedAt)entry.modifiedAt=new Date(data.modifiedAt).toISOString()
        entry.original=await verify(objects,prefix,data.original,false)
        entry.preview=data.preview?await verify(objects,prefix,data.preview,true):null
      }else{
        if(op!=='restore')check(user.role==='admin','Admin access required.',403)
        if(op==='delete')entry.status='Deleted'
        check(Number.isSafeInteger(data.source)&&data.source>0&&(op==='restore'?data.source<data.expected:data.source===data.expected))
        const source=await repo.get(id,data.source)
        check(source,'Version not found.',404)
        check(op==='restore'?source.status!=='Deleted':source.status===(op==='recover'?'Deleted':'Draft'),
          'The file status does not allow this action.',409)
        if(source.modifiedAt)entry.modifiedAt=source.modifiedAt
        const {title,label,category,original,preview}=source
        Object.assign(entry,{title,label,category,original,preview,source:data.source})
      }
      return json(visible(await repo.append(entry,data.expected)))
    }catch(e){
      return e instanceof Problem?json({error:e.message},e.status):json({error:'Design files unavailable. Retry with the same file.'},503)
    }
  }
}
