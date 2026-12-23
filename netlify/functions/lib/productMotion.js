import { createHash, timingSafeEqual } from 'node:crypto'

const sourcePath = /^(?:range_products|products|crystal-products)\/[^/]+\/.+\.[gG][iI][fF]$/
const nativePoster = /^(?:range_products\/[^/]+|products\/[^/]+\/images)\/[a-f0-9-]{36}\.video\.jpg$/
const prefix = 'private-product-motion/v1/'
export function motionPath(name,generation) {
  if (!sourcePath.test(name) || !/^\d+$/.test(generation)) throw Error('Invalid source')
  return prefix+createHash('sha256').update(name+'\n'+generation).digest('hex')
}

export async function motionLinks(bucket, original) {
  const url = new URL(original)
  const base = '/v0/b/'+bucket.name+'/o/'
  const token = url.searchParams.get('token')
  if (url.origin!=='https://firebasestorage.googleapis.com' || !url.pathname.startsWith(base) || !token) return null
  const name = decodeURIComponent(url.pathname.slice(base.length))
  const native = nativePoster.test(name)
  if (!native && !sourcePath.test(name)) return null
  // Never grant access by product ID. Require the original's current download capability.
  const [source] = await bucket.file(name).getMetadata()
  const valid = (source.metadata?.firebaseStorageDownloadTokens || '').split(',').some(t=>
    t && Buffer.byteLength(t)===Buffer.byteLength(token) && timingSafeEqual(Buffer.from(t),Buffer.from(token)))
  if (!valid) return null
  if (native) {
    const generation = source.metadata?.videoGeneration
    if (source.contentType !== 'image/jpeg' || !/^\d+$/.test(generation || '')) return null
    const video = bucket.file(name.slice(0,-4)+'.mp4')
    const [meta] = await video.getMetadata()
    if (meta.contentType !== 'video/mp4' || meta.generation !== generation) return null
    const expires = Date.now()+15*60_000
    const [src] = await video.getSignedUrl({version:'v4',action:'read',expires,queryParams:{generation}})
    return {src,poster:original,expires}
  }
  const key = motionPath(name,source.generation)
  const video = bucket.file(key+'.mp4')
  if (!(await video.exists())[0]) return null
  const expires = Date.now()+15*60_000
  const sign = async file=>(await file.getSignedUrl({version:'v4', action:'read', expires}))[0]
  const [src,poster] = await Promise.all([sign(video),sign(bucket.file(key+'.jpg'))])
  return {src,poster,expires}
}

export async function pendingMotion(bucket) {
  const fields='nextPageToken,items(kind,name,generation,size,updated,contentType)'
  const [[sources],[outputs]] = await Promise.all([
    bucket.getFiles({matchGlob:'{range_products,products,crystal-products}/**.[gG][iI][fF]', fields}),
    bucket.getFiles({prefix,fields}),
  ])
  const known=new Map(outputs.map(f=>[f.name,f.metadata || f]))
  return sources.map(f=>({name:f.name,metadata:f.metadata || f})).filter(f=>{
    if (f.metadata.contentType==='image/jpeg' || !sourcePath.test(f.name) || +f.metadata.size>25*1024*1024) return false
    const key=motionPath(f.name,f.metadata.generation)
    if (known.has(key+'.mp4') && known.has(key+'.jpg')) return false
    return !(Date.parse(known.get(key+'.retry')?.updated)>Date.now()-86400000)
  })
}

export async function saveMotion(bucket,source,encode) {
  const generation=source.metadata.generation
  const key=motionPath(source.name,generation)
  const [bytes]=await bucket.file(source.name,{generation}).download()
  const {poster,video}=await encode(bytes)
  async function create(ext,data,contentType) {
    try {
      await bucket.file(key+ext).save(data,{resumable:false,preconditionOpts:{ifGenerationMatch:0},
        metadata:{contentType,cacheControl:'private,max-age=600'}})
    } catch(e) { if (+e.code!==412) throw e }
  }
  await create('.jpg',poster,'image/jpeg')
  await create('.mp4',video,'video/mp4')
  return {original:bytes.length,video:video.length}
}
