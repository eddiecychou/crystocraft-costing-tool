import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {designFiles} from '../src/domain/pdAssets.js'
import {PART} from '../src/pdAssetModel.js'

const bytes=Buffer.alloc(3*PART+90)
for(let i=0;i<4;i++)bytes[i*PART]=i
const row={id:'example',version:1,preview:{size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}}
const make=transport=>designFiles('fixture',async()=>({}),transport)
const chunk=index=>new Response(bytes.subarray(index*PART,(index+1)*PART))

test('3D preview loads at most three chunks and verifies out-of-order assembly',async()=>{
  const pending=[],progress=[]
  const api=make(url=>new Promise(resolve=>{
    const index=Number(new URL(url,'http://localhost').searchParams.get('index'))
    pending[index]=()=>resolve(chunk(index))
  }))
  const read=api.read(row,'preview',undefined,n=>progress.push(n))
  const tick=()=>new Promise(resolve=>setImmediate(resolve))
  await tick()
  assert.equal(pending.length,3)
  pending[2]()
  await tick()
  assert.equal(pending.length,4)
  pending[3]();pending[0]();pending[1]()
  assert.deepEqual(Buffer.from(await read),bytes)
  assert.deepEqual(progress,[PART,PART+90,2*PART+90,bytes.length])
})
test('close aborts outstanding reads without scheduling further chunks',async()=>{
  const control=new AbortController()
  let started=0,stopped=0
  const read=make((url,{signal})=>new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>{stopped++;reject(signal.reason)})
    if(++started===3)control.abort()
  })).read(row,'preview',control.signal,()=>assert.fail('cancelled preview advanced'))
  await assert.rejects(read,{name:'AbortError'})
  assert.equal(started,3)
  assert.equal(stopped,3)
})
test('a bad digest cannot be displayed and a failed chunk cancels its siblings',async()=>{
  const api=make(url=>chunk(Number(new URL(url,'http://localhost').searchParams.get('index'))))
  await assert.rejects(api.read({...row,preview:{...row.preview,sha256:'0'.repeat(64)}},'preview',undefined,()=>{}),/checksum mismatch/)
  let siblings=0
  const failing=make((url,{signal})=>url.includes('index=0')?new Response(null,{status:503}):new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>{siblings++;reject(signal.reason)})
  }))
  await assert.rejects(failing.read(row,'preview',undefined,()=>{}),/File request failed/)
  assert.equal(siblings,2)
})

test('thumbnails share work, limit concurrency, skip cancelled jobs and evict old previews',async()=>{
  const {thumbnailQueue}=await import('../src/domain/pdThumbnailQueue.js')
  const queue=thumbnailQueue(1,1),calls=[],results=[]
  const tick=()=>new Promise(resolve=>setImmediate(resolve))
  const add=k=>queue(k,async()=>{calls.push(k);return k},value=>results.push(value))
  add('a')
  add('a')
  add('cancelled')()
  add('b')
  await tick()
  assert.deepEqual(calls,['a','b'])
  assert.deepEqual(results,['a','a','b'])
  add('b')
  add('a')
  await tick()
  assert.deepEqual(calls,['a','b','a'])
  assert.deepEqual(results,['a','a','b','b','a'])
})
