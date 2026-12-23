// Dry run by default. Optional reviewed 600px product masters are matched
// by the complete SHA-256 of the source GIF, never filename or product name.
import { initializeApp,cert } from 'firebase-admin/app'
import { getStorage } from 'firebase-admin/storage'
import { pendingMotion,saveMotion,motionPath } from '../netlify/functions/lib/productMotion.js'
import { encodeMotion } from '../netlify/functions/lib/encodeMotion.js'
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const apply=process.argv.includes('--apply')
const masters=process.env.OC_MOTION_MASTERS
const sa=JSON.parse(readFileSync(process.env.SA_KEY_PATH,'utf8'))
if(sa.project_id!=='crystocraft-costing') throw Error('Unexpected project')
initializeApp({credential:cert(sa)})
const bucket=getStorage().bucket(sa.project_id+'.firebasestorage.app')
const pending=await pendingMotion(bucket)
console.log({apply,pending:pending.length})
for (const source of pending) {
  const id=motionPath(source.name,source.metadata.generation).slice(-12)
  try {
    const encode=async bytes=>{
      const hash=createHash('sha256').update(bytes).digest('hex')
      const path=masters && join(masters,hash+'.mp4')
      const result=await encodeMotion(bytes)
      if(path && existsSync(path)) {
        const master=readFileSync(path)
        if(master.toString('ascii',4,8)!=='ftyp' || !master.includes('avc1') || master.length>bytes.length)
          throw Error('Check master format and size')
        result.video=master
        console.log(id,'reviewed master')
      }
      console.log(id,hash,bytes.length,result.video.length,result.poster.length)
      return result
    }
    if (apply) await saveMotion(bucket,source,encode)
    else {
      const [bytes]=await bucket.file(source.name,{generation:source.metadata.generation}).download()
      await encode(bytes)
    }
  } catch(e) { console.error('failed',id,e.code || e.name); process.exitCode=1 }
}
