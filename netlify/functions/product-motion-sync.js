import { getStorage } from 'firebase-admin/storage'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { motionPath, pendingMotion, saveMotion } from './lib/productMotion.js'
import { encodeMotion } from './lib/encodeMotion.js'

export default async function handler(_request,context) {
  if (context?.deploy?.context==='production' && context.deploy.published===true) {
    initAdminApp()
    const bucket=getStorage().bucket(process.env.VITE_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET)
    const [source]=await pendingMotion(bucket)
    if (source) {
      const key=motionPath(source.name,source.metadata.generation)
      // Mark before starting so even a hard timeout cannot starve later files.
      await bucket.file(key+'.retry').save('pending',{resumable:false})
      console.log('Product motion',await saveMotion(bucket,source,encodeMotion))
      await bucket.file(key+'.retry').delete({ignoreNotFound:true})
    }
  }
  return new Response(null,{status:204})
}
export const config={schedule:'*/10 * * * *'}
