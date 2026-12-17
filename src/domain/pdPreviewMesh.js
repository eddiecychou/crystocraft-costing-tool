// Private display geometry only. Never modify a source File or use the result for manufacture.
import {MeshoptSimplifier as simplifier} from 'meshoptimizer/simplifier'

const maxFaces=Math.floor((3_000_000-1-84)/50)
const maxInputFaces=2_000_000
function check(ok){
  if(!ok)throw Error('Cannot safely create a complete 3D preview.')
}

function colour(rgb){
  if(!rgb)return 0
  // OCCT exposes linear RGB. The OC viewer expects VisCAM RGB555.
  const channel=v=>Math.round(31*Math.max(0,Math.min(1,v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)))
  return 32768|(channel(rgb[0])<<10)|(channel(rgb[1])<<5)|channel(rgb[2])
}

export function cadMeshes(occt,bytes,ext){
  const options={linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',
    linearDeflection:.0008,angularDeflection:.38}
  const result=['igs','iges'].includes(ext)?occt.ReadIgesFile(bytes,options):occt.ReadStepFile(bytes,options)
  check(result.success&&result.meshes?.length)
  let total=0
  return result.meshes.map(mesh=>{
    const indices=new Uint32Array(mesh.index.array)
    total+=indices.length/3
    check(total<=maxInputFaces)
    const colours=new Uint16Array(indices.length/3).fill(colour(mesh.color))
    for(const face of mesh.brep_faces||[]){
      if(face.color)colours.fill(colour(face.color),face.first,face.last+1)
    }
    return {positions:new Float32Array(mesh.attributes.position.array),indices,colours}
  })
}

export function stlMesh(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const count=bytes.length>=84?view.getUint32(80,true):0
  if(count&&84+count*50===bytes.length){
    check(count<=maxInputFaces)
    const positions=new Float32Array(count*9),colours=new Uint16Array(count)
    for(let i=0;i<count;i++){
      const offset=84+i*50
      for(let j=0;j<9;j++)positions[i*9+j]=view.getFloat32(offset+12+j*4,true)
      colours[i]=view.getUint16(offset+48,true)
    }
    return {positions,colours}
  }
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  check(/^\s*solid\b/i.test(text)&&/\bendsolid\b/i.test(text))
  const faces=text.match(/\bendfacet\b/gi)?.length
  check(faces&&faces<=maxInputFaces)
  const positions=new Float32Array(faces*9)
  let n=0
  for(const match of text.matchAll(/\bvertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)){
    for(let i=1;i<=3;i++)positions[n++]=Number(match[i])
  }
  check(n===positions.length)
  return {positions,colours:new Uint16Array(faces)}
}

// Keep CAD parts and material patches independent. Weld coincident vertices
// within each mesh so CAD seams and STL triangle soup can be simplified.
function groups(mesh){
  const {positions,indices,colours}=mesh
  check(positions.length%3===0&&positions.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9))
  const length=indices?indices.length:positions.length/3
  check(length&&length===colours.length*3)
  const remap=simplifier.generatePositionRemap(positions,3)
  const byColour=new Map()
  for(let i=0;i<length;i+=3){
    const code=colours[i/3]
    if(!byColour.has(code))byColour.set(code,[])
    const tri=byColour.get(code)
    for(let j=i;j<i+3;j++){
      const v=indices?indices[j]:j
      check(v<remap.length)
      tri.push(remap[v])
    }
  }
  return Array.from(byColour,([code,tri])=>({code,positions,indices:new Uint32Array(tri),faces:tri.length/3}))
}

function simplify(parts){
  const total=parts.reduce((n,p)=>n+p.faces,0)
  if(total<=maxFaces)return parts
  // Reserve small details before assigning the remaining triangles proportionally.
  const reserve=parts.reduce((n,p)=>n+Math.min(128,p.faces),0)
  check(reserve<maxFaces)
  for(const budget of [Math.max(reserve,58_000),Math.max(reserve,48_000)]){
    const ratio=(budget-reserve)/(total-reserve)
    let sum=0
    const reduced=parts.map(part=>{
      const {positions,indices,faces}=part
      const target=128+Math.floor((faces-128)*ratio)
      const result=faces<=128?indices:simplifier.simplify(indices,positions,3,target*3,.008,['Sparse','PreserveFolds'])[0]
      check(result.length)
      sum+=result.length/3
      return {...part,indices:result}
    })
    if(sum<=maxFaces)return reduced
  }
  throw Error('Model too detailed for a preview under 3 MB.')
}

export async function displaySTL(meshes){
  await simplifier.ready
  const parts=simplify(meshes.flatMap(groups))
  const capacity=parts.reduce((n,p)=>n+p.indices.length/3,0)
  check(capacity>0&&capacity<=maxFaces)
  const bytes=new Uint8Array(84+capacity*50),out=new DataView(bytes.buffer)
  bytes.set(new TextEncoder().encode('OC display preview | VisCAM'))
  let count=0
  for(const {positions:p,indices,code} of parts){
    const start=count
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
      const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
      const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2]
      const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x
      const length=Math.hypot(nx,ny,nz)
      if(!length)continue
      const offset=84+count++*50
      out.setFloat32(offset,nx/length,true)
      out.setFloat32(offset+4,ny/length,true)
      out.setFloat32(offset+8,nz/length,true)
      for(let k=0;k<9;k++)out.setFloat32(offset+12+k*4,p[indices[i+Math.floor(k/3)]*3+k%3],true)
      out.setUint16(offset+48,code,true)
    }
    check(count>start)
  }
  out.setUint32(80,count,true)
  return bytes.slice(0,84+count*50)
}
