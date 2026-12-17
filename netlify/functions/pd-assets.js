import {getAuth} from 'firebase-admin/auth'
import {getFirestore} from 'firebase-admin/firestore'
import {getStorage} from 'firebase-admin/storage'
import {initAdminApp} from './lib/firebaseAdmin.js'
import {createCustomerFileObjects} from './lib/customerFileObjects.js'
import {createAssetsHandler,projectRepo} from './lib/pdAssets.js'

export default async req=>{
  try{
    initAdminApp()
    const db=getFirestore(),bucket=process.env.VITE_FIREBASE_STORAGE_BUCKET
    if(!bucket||!/^[a-z0-9.-]+$/.test(bucket))throw Error()
    return await createAssetsHandler({
      verifyToken:token=>getAuth().verifyIdToken(token,true),
      getProfile:async uid=>(await db.collection('users').doc(uid).get()).data(),
      repository:id=>projectRepo(db,id),
      objects:createCustomerFileObjects(getStorage().bucket(bucket))
    })(req)
  }catch{
    return Response.json({error:'Design files unavailable.'},{status:503,headers:{'Cache-Control':'private, no-store'}})
  }
}
export const config={path:'/api/pd-assets'}
