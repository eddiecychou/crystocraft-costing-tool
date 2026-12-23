import { getStorage } from 'firebase-admin/storage'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { motionLinks } from './lib/productMotion.js'

export default async function handler(request) {
  const headers={'Cache-Control':'private, no-store'}
  if (request.method!=='POST') return new Response(null,{status:405,headers})
  try {
    const {url}=await request.json()
    if (typeof url==='string' && url.length<=4096) {
      initAdminApp()
      const bucket=getStorage().bucket(process.env.VITE_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET)
      const links=await motionLinks(bucket,url)
      if (links) return Response.json(links,{headers})
    }
  } catch { /* Missing, invalid and revoked sources have identical responses. */ }
  return new Response(null,{status:204,headers})
}
export const config={path:'/api/product-motion',rateLimit:{windowSize:60,windowLimit:120,aggregateBy:['ip','domain']}}
