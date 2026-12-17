// Run only against isolated local demo emulators. No live SDK config or accounts.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {randomUUID,createHash} from 'node:crypto'
import {initializeApp} from 'firebase-admin/app'
import {getFirestore} from 'firebase-admin/firestore'
import {getStorage} from 'firebase-admin/storage'
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {createAssetsHandler,projectRepo} from '../netlify/functions/lib/pdAssets.js'
import {createCustomerFileObjects} from '../netlify/functions/lib/customerFileObjects.js'
import {designFiles} from '../src/domain/pdAssets.js'
import {PART,MAX_BYTES,validateFile} from '../src/pdAssetModel.js'
import {readFile} from 'node:fs/promises'

for(const key of ['FIRESTORE_EMULATOR_HOST','FIREBASE_STORAGE_EMULATOR_HOST'])assert.match(process.env[key]||'',/^127\.0\.0\.1:\d+$/)
const projectId='demo-oc-rose',app=initializeApp({projectId,storageBucket:projectId+'.appspot.com'})
const db=getFirestore(app),bucket=getStorage(app).bucket()
assert.equal(bucket.storage.apiEndpoint,'http://'+process.env.FIREBASE_STORAGE_EMULATOR_HOST)
const project='test_'+randomUUID(),original=new File([new Uint8Array(PART+15)],'pilot.step')
const preview=new File(['preview'],'pilot.png')
const head=db.doc('pd_projects/'+project)
const profiles={designer:{role:'staff',modules:['product_design']},admin:{role:'admin'},customer:{role:'customer',modules:['product_design']},sales:{role:'staff',modules:['customers']},'mcp-range-upload-service':{role:'admin'}}
const handler=createAssetsHandler({
  verifyToken:async token=>({uid:token}),getProfile:async uid=>profiles[uid],
  repository:id=>projectRepo(db,id),objects:createCustomerFileObjects(bucket)
})
const dispatch=(url,init)=>handler(new Request('http://localhost'+url,init))
const auth=(who='designer')=>async()=>who?{Authorization:'Bearer '+who}:{}
const client=designFiles(project,auth(),dispatch),admin=designFiles(project,auth('admin'),dispatch)
const input=(extra={})=>({expected:0,projectRevision:6,category:'3D models',label:'V1',title:'Pilot',note:'Test',requestId:randomUUID(),original,preview,...extra})
await head.set({revision:6,eventId:'event',archived:false})

test('scoped, authenticated and project-bound requests',async()=>{
  for(const who of [null,'missing','customer','sales','mcp-range-upload-service']){
    const unauthorized=designFiles(project,auth(who),dispatch)
    await assert.rejects(unauthorized.list(),/sign in|denied/)
    await assert.rejects(unauthorized.save('save','a',input()),/sign in|denied/)
  }
  await assert.rejects(designFiles('../x',auth(),dispatch).list(),/Invalid/)
  await assert.rejects(designFiles('missing_'+project,auth(),dispatch).list(),/not found/)
  assert.throws(()=>validateFile({name:'../x.step',size:1}))
  assert.throws(()=>validateFile({name:'x.html',size:1}))
  assert.throws(()=>validateFile({name:'x.step',size:MAX_BYTES+1}))
  assert.throws(()=>validateFile({name:'x.svg',size:12},true))
})
test('partial transfer never appears, same file retry, checksum verification and immutable versions',async()=>{
  const form=input()
  let n=0
  const broken=designFiles(project,auth(),(url,init)=>{
    if(++n===2)throw Error('offline')
    return dispatch(url,init)
  })
  await assert.rejects(broken.save('save','a',form),/offline/)
  assert.deepEqual(await client.list(),[])
  const row=await client.save('save','a',form)
  assert.equal(row.version,1)
  assert.equal(row.eventId,'event')
  assert.equal(row.original.parts,undefined)
  assert.equal(row.actor,'designer')
  assert.deepEqual(await client.save('save','a',form),row)
  assert.equal((await client.list('a')).length,1)
  assert.deepEqual(await client.read(row,'original'),new Uint8Array(await original.arrayBuffer()))
  assert.equal(Buffer.from(await client.read(row,'preview')).toString(),'preview')
  const corrupt=designFiles(project,auth(),async(url,init)=>{
    if(init.method==='POST'){
      const obj=JSON.parse(init.body)
      obj.original.sha256='a'.repeat(64)
      init.body=JSON.stringify(obj)
    }
    return dispatch(url,init)
  })
  await assert.rejects(corrupt.save('save','bad',input()),/verification failed/)
  const fake=designFiles(project,auth(),async()=>new Response('invalid'))
  await assert.rejects(fake.read(row,'preview'),/checksum mismatch/)
  await assert.rejects(client.save('save','a',input({expected:1,projectRevision:5})),/Refresh/)
  const writes=await Promise.allSettled([1,2].map(()=>client.save('save','a',input({expected:1,original:new File(['second'],'new.step'),label:'V2'}))))
  assert.equal(writes.filter(w=>w.status==='fulfilled').length,1)
  assert.match(writes.find(w=>w.status==='rejected').reason.message,/changed/)
  await assert.rejects(client.save('approve','a',{...input(),source:2,expected:2}),/Admin/)
  const approved=await admin.save('approve','a',{...input(),source:2,expected:2})
  assert.equal(approved.status,'Approved')
  const restored=await client.save('restore','a',{...input(),source:1,expected:3})
  assert.equal(restored.status,'Draft')
  assert.equal(restored.original.sha256,row.original.sha256)
  assert.deepEqual((await client.list('a')).map(r=>r.version),[4,3,2,1])
  assert.equal((await client.list()).length,1)
  const remove={source:4,expected:4,projectRevision:6,requestId:randomUUID(),note:'Duplicate'}
  await assert.rejects(client.save('delete','a',remove),/Admin/)
  await assert.rejects(client.deleted(),/Admin/)
  await assert.rejects(admin.save('delete','a',{...remove,source:3,expected:3}),/status/)
  await assert.rejects(admin.save('delete','a',{...remove,source:2,expected:2}),/changed/)
  const other=await client.save('save','b',input())
  const gone=await admin.save('delete','a',remove)
  assert.equal(gone.status,'Deleted')
  assert.equal((await admin.save('delete','a',remove)).version,5)
  assert.deepEqual((await client.list()).map(r=>r.id),['b'])
  assert.deepEqual((await admin.deleted()).map(r=>r.id),['a'])
  await assert.rejects(client.list('a'),/not found/)
  await assert.rejects(client.read(restored,'original'),/not found/)
  await assert.rejects(client.save('save','a',input({expected:5})),/deleted/)
  assert.equal((await client.read(other,'original')).length||other.original.size,original.size)
  const recover={...remove,source:5,expected:5,requestId:randomUUID()}
  await assert.rejects(client.save('recover','a',recover),/Admin/)
  const back=await admin.save('recover','a',recover)
  assert.equal(back.status,'Draft')
  assert.equal(back.original.sha256,restored.original.sha256)
  assert.equal((await admin.deleted()).length,0)
  assert.deepEqual((await client.list('a')).map(r=>r.version),[6,5,4,3,2,1])
  await head.update({archived:true})
  await assert.rejects(admin.save('delete','b',{...remove,source:1,expected:1}),/archived/)
  await assert.rejects(client.save('save','a',input({expected:6})),/archived/)
  assert.equal((await client.list()).length,2)
  await assert.rejects(designFiles(project,auth('customer'),dispatch).read(row,'preview'),/denied/)
})
test('direct client access to server-owned manifests and bytes is denied',async()=>{
  const env=await initializeTestEnvironment({projectId,firestore:{rules:await readFile('firestore.rules','utf8')},storage:{rules:await readFile('storage.rules','utf8')}})
  const name='tester_'+randomUUID()
  await db.doc('users/'+name).set(profiles.admin)
  try{
    const context=env.authenticatedContext(name)
    const doc=context.firestore().doc('pd_projects/'+project+'/assets/a')
    await assertFails(doc.get())
    await assertFails(doc.set({version:101}))
    const hash=createHash('sha256').update('preview').digest('hex')
    const path='pd_private_assets/'+project+'/parts/'+hash
    assert.equal((await bucket.file(path).exists())[0],true)
    const ref=context.storage('gs://'+projectId+'.appspot.com').ref(path)
    await assertFails(ref.getMetadata())
    await assertFails(ref.put(new Uint8Array([1])))
  }finally{await env.cleanup()}
})
