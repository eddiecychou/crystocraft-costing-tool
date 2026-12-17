import {extension,validateFile} from '../pdAssetModel.js'

export const modelSources=['step','stp','iges','igs','stl']

export function previewSource(original,manual){
  const file=manual||original
  return file&&modelSources.includes(extension(file.name))?file:null
}

// One worker per selection. Terminating it also releases the CAD kernel's memory.
export function makePreview(source,signal){
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    validateFile(source)
    const worker=new Worker(new URL('./pdPreview.worker.js',import.meta.url),{type:'module'})
    const fail=()=>finish(null,new Error('3D preview conversion failed.'))
    const cancel=()=>finish(null,signal.reason)
    const timer=setTimeout(fail,120000)
    function finish(result,error){
      clearTimeout(timer)
      signal.removeEventListener('abort',cancel)
      worker.terminate()
      if(error)reject(error)
      else resolve(result)
    }
    signal.addEventListener('abort',cancel,{once:true})
    worker.onerror=fail
    worker.onmessageerror=fail
    worker.onmessage=({data})=>{
      const bytes=data?.output
      if(!(bytes instanceof Uint8Array)||bytes.length<134||bytes.length>=3_000_000)return fail()
      if(new DataView(bytes.buffer,bytes.byteOffset).getUint32(80,true)*50+84!==bytes.length)return fail()
      const name=source.name.replace(/\.[^.]+$/,'').slice(0,180)+'-preview.stl'
      const file=data.unchanged?source:new File([bytes],name,{type:'model/stl'})
      finish({source,file,bytes})
    }
    try{worker.postMessage({source,ext:extension(source.name)})}catch{fail()}
  })
}
