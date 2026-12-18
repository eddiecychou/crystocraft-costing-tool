import test from 'node:test'
import assert from 'node:assert/strict'
import {latestModified,designFiles} from '../src/domain/pdAssets.js'
import {createAssetsHandler,projectRepo} from '../netlify/functions/lib/pdAssets.js'

test('file dates take priority over upload order with OC fallback',()=>{
 const rows=[{at:'2026-12-17',modifiedAt:'2026-01-01'},{at:'2026-11-01'},{at:'2026-12-01',modifiedAt:'2026-11-30'}]
 assert.deepEqual(rows.sort(latestModified).map(r=>r.at),['2026-12-01','2026-11-01','2026-12-17'])
})

test('admin date sync only updates matching active head metadata',async()=>{
 const sha256='a'.repeat(64),modifiedAt=1735700000000
 const row={version:4,status:'Draft',original:{sha256},at:'2026-12-01'}
 const head={},project={get:async()=>({data:()=>({})}),collection:()=>({doc:()=>head})}
 const repository=id=>projectRepo({collection:()=>({doc:()=>project}),runTransaction:fn=>fn({
  get:key=>({data:()=>key===project?{}:row}),
  update:(key,data)=>{assert.equal(key,head);assert.deepEqual(Object.keys(data),['modifiedAt']);Object.assign(row,data)}
 })},id)
 const handler=createAssetsHandler({repository,verifyToken:async token=>({uid:token}),getProfile:async role=>({role,modules:['product_design']})})
 const api=role=>designFiles('rose',async()=>({Authorization:'Bearer '+role}),(path,opts)=>handler(new Request('https://test.invalid'+path,opts)))
 const update=(role='admin',extra={})=>api(role).save('date','model',{expected:4,sha256,modifiedAt,...extra})
 await assert.rejects(update('staff'),/Admin/)
 await assert.rejects(update('admin',{expected:3}),/changed/)
 await assert.rejects(update('admin',{sha256:'b'.repeat(64)}),/changed/)
 await update()
 assert.equal(Date.parse(row.modifiedAt),modifiedAt)
 assert.equal(row.version,4)
 assert.equal(row.at,'2026-12-01')
 row.status='Deleted'
 await assert.rejects(update(),/changed/)
})
