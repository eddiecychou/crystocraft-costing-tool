import {PART,validateFile} from '../pdAssetModel.js'

export function latestModified(a,b){
  return Date.parse(b.modifiedAt||b.at)-Date.parse(a.modifiedAt||a.at)||Date.parse(b.at)-Date.parse(a.at)
}

async function hash(data){
  const bytes=await crypto.subtle.digest('SHA-256',data)
  return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
}
export function designFiles(project,authHeader,transport=fetch){
  async function request(op,params={},body,signal){
    const binary=body instanceof Uint8Array
    const response=await transport('/api/pd-assets?'+new URLSearchParams({project,op,...params}),{
      method:binary?'PUT':body?'POST':'GET',
      headers:{...await authHeader(),'Content-Type':binary?'application/octet-stream':'application/json'},
      body:binary?body:JSON.stringify(body),cache:'no-store',
      signal:AbortSignal.any([AbortSignal.timeout(90000),...(signal?[signal]:[])])
    })
    if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'File request failed. Please retry.')
    return op==='read'?response.arrayBuffer():response.json()
  }
  async function upload(file,preview,progress,signal){
    validateFile(file,preview)
    const {name,size}=file,bytes=new Uint8Array(await file.arrayBuffer()),parts=[]
    for(let i=0;i<size;i+=PART){
      const part=bytes.subarray(i,i+PART),key=await hash(part)
      await request('part',{hash:key},part,signal)
      parts.push(key)
      progress('Uploading '+name+' · '+Math.round(100*(i+part.length)/size)+'%')
    }
    return {name,size,parts,sha256:await hash(bytes)}
  }
  return {
    deleted:signal=>request('deleted',{},undefined,signal),
    list:(id,signal)=>request('list',id?{id}:{},undefined,signal),
    async save(op,id,data,progress=()=>{},signal){
      if(op==='save'){
        validateFile(data.original)
        if(data.preview)validateFile(data.preview,true)
        const original=await upload(data.original,false,progress,signal)
        const preview=data.preview?await upload(data.preview,true,progress,signal):null
        const modifiedAt=data.original.lastModified
        data={...data,original,preview}
        if(Number.isSafeInteger(modifiedAt)&&modifiedAt>0&&modifiedAt<=Date.now())data.modifiedAt=modifiedAt
      }
      progress('Verifying files and saving revision…')
      return request(op,{id},data,signal)
    },
    async read(row,kind,signal,onProgress){
      const {size,sha256}=row[kind],bytes=new Uint8Array(size)
      const stop=new AbortController()
      const active=signal?AbortSignal.any([stop.signal,signal]):stop.signal
      let next=0,loaded=0
      async function worker(){
        while(next<size){
          active.throwIfAborted()
          const offset=next
          next+=PART
          const chunk=await request('read',{id:row.id,v:row.version,index:offset/PART,kind},undefined,active)
          active.throwIfAborted()
          if(chunk.byteLength!==Math.min(PART,size-offset))throw Error('Incomplete download. Retry.')
          bytes.set(new Uint8Array(chunk),offset)
          loaded+=chunk.byteLength
          onProgress?.(loaded)
        }
      }
      try{
        // Only the interactive preview opts into parallel reads.
        const limit=onProgress?Math.min(3,Math.ceil(size/PART)):1
        await Promise.all(Array.from({length:limit},worker))
        if(await hash(bytes)!==sha256)throw Error('File checksum mismatch. Retry.')
        active.throwIfAborted()
      }catch(error){
        stop.abort()
        throw error
      }
      return bytes
    }
  }
}
