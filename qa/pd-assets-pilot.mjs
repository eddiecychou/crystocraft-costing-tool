// Local-only. Use a demo emulator project, an explicit private manifest and
// an ephemeral loopback web server. Never import this fixture into the app.
import {initializeApp} from 'firebase-admin/app'
import {getFirestore} from 'firebase-admin/firestore'
import {getStorage} from 'firebase-admin/storage'
import {build} from 'esbuild'
import {execFileSync} from 'node:child_process'
import {createServer} from 'node:http'
import {resolve,dirname,basename} from 'node:path'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {createAssetsHandler,projectRepo} from '../netlify/functions/lib/pdAssets.js'
import {createCustomerFileObjects} from '../netlify/functions/lib/customerFileObjects.js'
import {designFiles} from '../src/domain/pdAssets.js'
for(const env of ['FIRESTORE_EMULATOR_HOST','FIREBASE_STORAGE_EMULATOR_HOST']){
  assert.match(process.env[env]||'',/^127\.0\.0\.1:\d+$/)
}
const projectId='demo-oc-rose'
const app=initializeApp({projectId,storageBucket:projectId+'.appspot.com'})
const db=getFirestore(app),bucket=getStorage(app).bucket()
assert.equal(bucket.storage.apiEndpoint,'http://'+process.env.FIREBASE_STORAGE_EMULATOR_HOST)
const id='qa_'+randomUUID()
const manifest=resolve(process.argv[2])
const {files,...description}=JSON.parse(await readFile(manifest,'utf8'))
const project={...description,id,links:[],customerId:null,archived:false,eventId:'local'}
await db.doc('pd_projects/'+id).create(project)
const key=randomUUID()
const handler=createAssetsHandler({
  verifyToken:async token=>({uid:token===key?'local-reviewer':'untrusted'}),
  getProfile:async uid=>uid==='local-reviewer'?{role:'staff',modules:['product_design'],name:'Local pilot'}:{role:'customer'},
  repository:pid=>projectRepo(db,pid),objects:createCustomerFileObjects(bucket)
})
const client=designFiles(id,async()=>({Authorization:'Bearer '+key}),(url,init)=>handler(new Request('http://localhost'+url,init)))
async function source(path){
  return new File([await readFile(resolve(dirname(manifest),path))],basename(path))
}
const versions=new Map(),unique=new Set()
let total=0
for(const [asset,title,category,label,note,path,sidecar] of files){
  const original=await source(path),preview=sidecar?await source(sidecar):null
  const row=await client.save('save',asset,{title,category,label,note,original,preview,
    requestId:randomUUID(),expected:versions.get(asset)||0,projectRevision:project.revision})
  versions.set(asset,row.version)
  for(const [kind,file] of Object.entries({original,preview})){
    if(!file)continue
    const data=await client.read(row,kind)
    assert(Buffer.from(data).equals(Buffer.from(await file.arrayBuffer())))
    if(!unique.has(row[kind].sha256))total+=data.length
    unique.add(row[kind].sha256)
    console.log('Verified',file.name,data.length,row[kind].sha256)
  }
}
assert.equal((await client.list()).length,versions.size)
console.log({unique:unique.size,total})
const bundle=await build({stdin:{contents:`
  import {createRoot} from 'react-dom/client'
  import {BrowserRouter,Routes,Route} from 'react-router-dom'
  import {DesignProjectDetail} from './src/pages/pd/Projects'
  import {AccessContext} from './src/access'
  createRoot(document.getElementById('root')).render(<AccessContext.Provider value={{role:'staff',modules:['product_design']}}>
    <BrowserRouter><div className="bg-ivory-dark p-3 text-center text-sm">Local review · Changes are temporary · No production connection</div>
    <Routes><Route path="/design/projects/:id" element={<DesignProjectDetail/>}/></Routes></BrowserRouter>
  </AccessContext.Provider>)`,loader:'jsx',resolveDir:process.cwd()},write:false,bundle:true,jsx:'automatic',plugins:[{
  name:'local-only',setup(b){
    // Match Vite's URL import in the standalone esbuild fixture.
    b.onLoad({filter:/pdf\.worker\.min\.mjs$/},args=>args.suffix==='?url'?{contents:JSON.stringify('pdf.worker.min.mjs'),loader:'json'}:undefined)
    b.onResolve({filter:/\/firebase$|domain\/pdProjects$|firestore\/realCustomers$/},a=>({path:a.path,namespace:'fixture'}))
    b.onLoad({filter:/.*/,namespace:'fixture'},a=>({loader:'js',contents:
      a.path.endsWith('/firebase')?'export const authHeader=async()=>({Authorization:"Bearer '+key+'"})':
      a.path.endsWith('/realCustomers')?'export const listRealCustomers=async()=>[]':
      'export const getDesignProject=async()=>'+JSON.stringify([project])+'[0],listDesignProjects=async()=>[],designProjectHistory=async()=>({items:[]}),saveDesignProject=async()=>{throw Error("Read-only project overview")}'
    }))
  }
}]})
const css=execFileSync(process.execPath,['node_modules/tailwindcss/lib/cli.js','-i','src/index.css'],{stdio:'pipe'})
const host='127.0.0.1:5197',root='http://'+host,page='/design/projects/'+id
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('X-Frame-Options','DENY')
  if(req.headers.host!==host||(req.url!==page&&req.headers['sec-fetch-site']==='cross-site')){res.writeHead(403);return res.end()}
  const send=(type,data)=>{res.setHeader('Content-Type',type);res.end(data)}
  if(req.url===page)return send('text/html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>OC · Local design review</title><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/'+id+'.js"></script>')
  if(req.url==='/'+id+'.js')return send('text/javascript',bundle.outputFiles[0].contents)
  if(req.url==='/style.css')return send('text/css',css)
  if(req.url.startsWith('/api/pd-assets?')){
    const bytes=[]
    for await(const chunk of req)bytes.push(chunk)
    const r=await handler(new Request(root+req.url,{headers:req.headers,method:req.method,body:bytes.length?Buffer.concat(bytes):undefined}))
    res.writeHead(r.status,Object.fromEntries(r.headers));return res.end(Buffer.from(await r.arrayBuffer()))
  }
  res.writeHead(404);res.end()
})
server.listen(5197,'127.0.0.1',()=>console.log(root+page))
