import init from 'occt-import-js'
import wasmURL from 'occt-import-js/dist/occt-import-js.wasm?url'
import {cadMeshes,displaySTL,stlMesh} from './pdPreviewMesh.js'

// Dedicated, disposable worker. The only network resource is the bundled CAD engine.
self.onmessage=async({data:{source,ext}})=>{
  try{
    const bytes=new Uint8Array(await source.arrayBuffer())
    if(ext==='stl'&&bytes.length>=134&&bytes.length<3_000_000){
      const input=new DataView(bytes.buffer)
      const n=input.getUint32(80,true)
      if(84+n*50===bytes.length){
        for(let i=0;i<n;i++)for(let k=0;k<12;k++){
          const value=input.getFloat32(84+i*50+k*4,true)
          if(!Number.isFinite(value)||Math.abs(value)>1e9)throw Error()
        }
        self.postMessage({output:bytes,unchanged:true},[bytes.buffer])
        return
      }
    }
    const meshes=ext==='stl'?[stlMesh(bytes)]:cadMeshes(await init({locateFile:()=>wasmURL}),bytes,ext)
    const output=await displaySTL(meshes)
    self.postMessage({output},[output.buffer])
  }catch{
    self.postMessage({failed:true})
  }
}
