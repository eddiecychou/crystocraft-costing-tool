import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {cadMeshes,displaySTL,stlMesh} from '../src/domain/pdPreviewMesh.js'
import {makePreview,previewSource} from '../src/domain/pdAutoPreview.js'
import {designFiles} from '../src/domain/pdAssets.js'

const sha=b=>createHash('sha256').update(b).digest('hex')
const triangle=new TextEncoder().encode(`solid triangle
 facet normal 0 0 1
  outer loop
    vertex 0 0 0
    vertex 1 0 0
    vertex 0 1 0
  endloop
 endfacet
endsolid triangle`)

test('select the actual CAD source, never infer a native assembly or override a supplied image',()=>{
  for(const type of ['STEP','stp','IGS','iges','stl']){
    const file=new File([triangle],'fixture.'+type)
    assert.equal(previewSource(file),file)
    assert.equal(previewSource({name:'design.shapr'},file),file)
    assert.equal(previewSource(file,{name:'drawing.png'}),null)
  }
  for(const type of ['shapr','blend','pdf'])assert.equal(previewSource({name:'fixture.'+type}),null)
})

test('ASCII and binary STL round trip vertices, normals and colours without mutating the source',async()=>{
  const raw=await displaySTL([stlMesh(triangle)])
  assert.equal(raw.length,134)
  const view=new DataView(raw.buffer)
  assert.equal(view.getFloat32(92,true),1)
  view.setUint16(132,0x801f,true)
  const before=sha(raw)
  const out=await displaySTL([stlMesh(raw)])
  assert.equal(sha(raw),before)
  assert.deepEqual(out,raw)
  assert.throws(()=>stlMesh(raw.slice(0,130)))
  view.setFloat32(96,NaN,true)
  await assert.rejects(displaySTL([stlMesh(raw)]))
  await assert.rejects(displaySTL([]))
})

test('STEP and IGES preserve distinct parts, face colours and millimetres',async()=>{
  let parser
  const parse=(kind,options)=>{
    parser=kind
    assert.equal(options.linearUnit,'millimeter')
    return {success:true,meshes:[0,1].map(z=>({
      color:[1,0,0],attributes:{position:{array:[0,0,z,1,0,z,0,1,z]}},index:{array:[0,1,2]},
      brep_faces:z?[{first:0,last:0,color:[0,1,0]}]:[]
    }))}
  }
  const engine={ReadStepFile:(_,p)=>parse('step',p),ReadIgesFile:(_,p)=>parse('iges',p)}
  for(const ext of ['step','stp','igs','iges']){
    const bytes=await displaySTL(cadMeshes(engine,triangle,ext))
    assert.equal(parser,ext.startsWith('i')?'iges':'step')
    const mesh=stlMesh(bytes)
    assert.deepEqual([...mesh.colours],[0xfc00,0x83e0])
    assert.equal(mesh.positions[11],1)
  }
  assert.throws(()=>cadMeshes({ReadStepFile:()=>({success:false})},triangle,'stp'))
})

test('dense geometry gets a single sub-3 MB preview and retains a small separate detail',async()=>{
  const n=200,side=n+1,indices=[],positions=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    positions.push(i,j,0)
    if(i<n&&j<n){
      const k=i*side+j
      indices.push(k,k+side,k+1,k+1,k+side,k+side+1)
    }
  }
  const grid={positions:Float32Array.from(positions),indices:Uint32Array.from(indices),colours:new Uint16Array(indices.length/3)}
  const before=sha(grid.positions)
  const small=stlMesh(triangle)
  small.colours.fill(0x801f)
  const out=await displaySTL([grid,small])
  assert(out.length>134&&out.length<3_000_000)
  assert.equal(sha(grid.positions),before)
  assert.equal(stlMesh(out).colours.at(-1),0x801f)
})

test('reject oversize, malformed or stale worker responses and terminate cancelled conversions',async t=>{
  let worker
  const previous=globalThis.Worker
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker})
  globalThis.Worker=class {
    constructor(){worker=this}
    terminate(){this.closed=true}
    postMessage(){}
  }
  const source=new File([triangle],'test.stl')
  const controller=new AbortController()
  for(const output of [new Uint8Array(3_000_000),new Uint8Array(134),null]){
    const pending=makePreview(source,controller.signal)
    worker.onmessage({data:{output}})
    await assert.rejects(pending)
    assert(worker.closed)
  }
  const pending=makePreview(source,controller.signal)
  controller.abort()
  assert(worker.closed)
  await assert.rejects(pending,{name:'AbortError'})
})

test('upload and readback keep the full original and separate generated preview byte-identical',async()=>{
  const parts=new Map()
  const client=designFiles('local',async()=>({}),async(url,init)=>{
    const q=new URL(url,'http://localhost').searchParams
    if(q.get('op')==='part'){
      assert.equal(sha(init.body),q.get('hash'))
      parts.set(q.get('hash'),init.body)
    }
    if(q.get('op')==='save')return new Response(init.body)
    if(q.get('op')==='read')return new Response(parts.get(row[q.get('kind')].parts[q.get('index')]))
    return Response.json({})
  })
  const original=new File([new Uint8Array(3_200_000)],'full.shapr')
  const preview=new File([await displaySTL([stlMesh(triangle)])],'sample-preview.stl')
  const row=await client.save('save','id',{original,preview})
  assert.equal(row.preview.parts.length,1)
  assert.equal(row.original.parts.length,2)
  for(const [kind,file] of Object.entries({original,preview})){
    assert.equal(row[kind].name,file.name)
    assert.equal(sha(await client.read(row,kind)),sha(new Uint8Array(await file.arrayBuffer())))
  }
})
