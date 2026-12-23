import test from 'node:test'
import assert from 'node:assert/strict'
import omggif from 'omggif'
import {encodeMotion} from '../netlify/functions/lib/encodeMotion.js'
import {motionLinks,motionPath,saveMotion,pendingMotion} from '../netlify/functions/lib/productMotion.js'

const name='range_products/fake/demo.gif'
const key=motionPath(name,'12')
const source={name,metadata:{generation:'12',size:500}}
test('real GIF encoder preserves pauses, makes a JPEG and moves the index to the front', async()=>{
  const b=Buffer.alloc(4096)
  const gif=new omggif.GifWriter(b,31,31,{palette:[0xffffff,0x552233]})
  for(const [i,delay] of [15,160,7].entries()) gif.addFrame(0,0,31,31,new Uint8Array(961).fill(i%2),{delay,disposal:2})
  const {video,poster}=await encodeMotion(b.subarray(0,gif.end()))
  assert.equal(poster.readUInt16BE(0),0xffd8)
  assert.ok(video.indexOf('moov')<video.indexOf('mdat'))
  const p=video.indexOf('stts')
  assert.deepEqual([0,1,2].map(i=>video.readUInt32BE(p+16+i*8)),[13500,144000,6300])
  assert.equal(video.readUInt32BE(video.indexOf('mvhd')+20),182*900)
})
test('requires a current token for the precise product source, rejects private non-product paths', async()=>{
  const bucket={name:'example',file:path=>({
    getMetadata:async()=>[{generation:'12',metadata:{firebaseStorageDownloadTokens:'current'}}],
    exists:async()=>[path===key+'.mp4'],getSignedUrl:async opts=>{assert.equal(opts.action,'read');return [path]}
  })}
  const url='https://firebasestorage.googleapis.com/v0/b/example/o/'+encodeURIComponent(name)+'?token=current'
  assert.equal((await motionLinks(bucket,url)).src,key+'.mp4')
  for(const bad of [url.replace('current','old'),url.replace('range_products','supplier_quotes'),url.replace('example','other'),url.replace('googleapis','test')])
    assert.equal(await motionLinks(bucket,bad),null)
  assert.notEqual(key,motionPath(name,'13'))
})
test('retries only create missing objects, preserve source and never expose an unfinished pair',async()=>{
  const store=new Map()
  const bucket={getFiles:async({prefix})=>[prefix ? Array.from(store.keys(),name=>({name})) : [source]],
    file:(path,opts)=>({
      download:async()=>{assert.equal(path,name);assert.equal(opts.generation,'12');return [Buffer.from('gif')]},
      save:async(data,options)=>{
        assert.equal(options.preconditionOpts.ifGenerationMatch,0)
        if(store.has(path)) throw Object.assign(Error(),{code:412})
        store.set(path,data)
      }
    })}
  assert.equal((await pendingMotion(bucket)).length,1)
  store.set(key+'.jpg','old')
  const encode=async()=>({poster:'new',video:'movie'})
  await saveMotion(bucket,source,encode)
  await saveMotion(bucket,source,encode)
  assert.equal(store.get(key+'.jpg'),'old')
  assert.equal(store.size,2)
  assert.equal((await pendingMotion(bucket)).length,0)
})
