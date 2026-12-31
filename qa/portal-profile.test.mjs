// The actual account listener and restricted screen, without network or any write API.
import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'

const require = createRequire(import.meta.url)
const dom = new JSDOM('<body><main></main></body>', {url:'https://example.invalid/'})
globalThis.window = dom.window
globalThis.document = window.document
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { createRoot } = await import('react-dom/client')
const host = document.querySelector('main')
const stubs = {
  '../firebase': 'export const auth={currentUser:null}, db={}',
  'firebase/auth': 'export const signOut=()=>{throw Error("unexpected sign-out")}',
  'firebase/firestore': `export const doc=(_,collection,uid)=>[collection,uid]
    export const onSnapshot=(...args)=>globalThis.watchProfile(...args)`,
  '../portalInviteApi': 'export const applyForAccountGoogle=()=>{throw Error("unexpected application")}, VERIFIED_GOOGLE_MESSAGE="verify google"',
  '../currency': 'export const CUSTOMER_CURRENCIES=["USD"]',
  'react-router-dom': 'export const useNavigate=()=>()=>{}',
  'lucide-react': 'export const Clock=()=>null',
}
let Profile
before(async()=>{
  const bundle = await build({
    stdin:{contents:`
      import {useProfile,isApproved,isStaff} from './src/hooks/useProfile'
      import Pending from './src/customer/PendingScreen'
      export default function Profile({user}){
        const {profile,loading,retry}=useProfile(user)
        if(loading) return 'Checking'
        if(!user) return 'Signed out'
        if(isStaff(profile)||isApproved(profile)) return profile.role
        return <Pending profile={profile} onRetry={retry}/>
      }`,loader:'jsx',resolveDir:process.cwd()},
    bundle:true, write:false, format:'cjs', platform:'node', jsx:'automatic', external:['react'],
    loader:{'.png':'empty'},
    plugins:[{name:'fictional-login',setup(b){
      b.onResolve({filter:/.*/},a=>Object.hasOwn(stubs,a.path)?{path:a.path,namespace:'mock'}:undefined)
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:stubs[a.path]}))
    }}],
  })
  const module = {exports:{}}
  new Function('module','require',bundle.outputFiles[0].text)(module,require)
  Profile=module.exports.default
})
after(()=>{dom.window.close();delete globalThis.watchProfile})

const buyer={role:'customer',status:'approved'}
const pending={role:'customer',status:'pending'}
const identity=(uid='buyer')=>({uid,getIdToken:async()=> 'fictional'})
async function fixture(t,user=identity()){
  t.mock.timers.enable({apis:['setTimeout']})
  const root=createRoot(host), subscriptions=[]
  t.after(async()=>{await act(async()=>root.unmount());t.mock.timers.reset()})
  globalThis.watchProfile=([collection,uid],options,next,error)=>{
    assert.equal(collection,'users')
    assert.equal(options.includeMetadataChanges,true)
    const sub={uid,next,error,stopped:false}
    subscriptions.push(sub)
    return ()=>{sub.stopped=true}
  }
  const render=u=>act(async()=>root.render(React.createElement(Profile,{user:u})))
  await render(user)
  return {
    render,subscriptions,
    tick:ms=>act(async()=>t.mock.timers.tick(ms)),
    fail:()=>act(async()=>subscriptions.at(-1).error({code:'permission-denied'})),
    emit:(data,metadata={},sub=subscriptions.at(-1))=>act(async()=>sub.next({
      id:sub.uid,exists:()=>!!data,data:()=>({...data}),metadata:{fromCache:false,hasPendingWrites:false,...metadata},
    })),
  }
}
const screen=()=>host.textContent

test('stale pending, missing and approved cache entries cannot decide access',async t=>{
  const f=await fixture(t)
  for(const cached of [pending,null,buyer,{role:'admin'}]){
    await f.emit(cached,{fromCache:true})
    assert.equal(screen(),'Checking')
  }
  await f.emit(pending,{hasPendingWrites:true})
  assert.equal(screen(),'Checking')
  await f.emit(buyer)
  assert.equal(screen(),'customer')
  await f.emit(pending,{fromCache:true})
  assert.equal(screen(),'customer')
  await f.emit(pending)
  assert.match(screen(),/Awaiting approval/)
  await f.emit(buyer)
  assert.equal(screen(),'customer')
})

test('token and listener failures retry, then allow a manual retry without a new login',async t=>{
  const requests=[]
  const f=await fixture(t,{uid:'admin',getIdToken:async force=>{
    requests.push(force)
    if(requests.length===1) throw Error('offline')
  }})
  await f.tick(600)
  await f.fail()
  await f.tick(1800)
  await f.fail()
  await f.tick(30000)
  assert.deepEqual(requests,[false,false,true])
  assert.match(screen(),/Could not verify/)
  assert.doesNotMatch(screen(),/Awaiting approval/)
  await act(async()=>host.querySelector('button').click())
  assert.equal(requests.at(-1),true)
  await f.emit({role:'admin'})
  assert.equal(screen(),'admin')
})

test('slow server can recover after the timeout and a stopped listener reconnects',async t=>{
  const f=await fixture(t)
  await f.tick(12000)
  assert.match(screen(),/Try again/)
  await f.emit({role:'staff'})
  assert.equal(screen(),'staff')
  await f.fail()
  assert.equal(screen(),'Checking')
  await f.tick(600)
  assert.equal(f.subscriptions.length,2)
  await f.emit({role:'staff'})
  assert.equal(screen(),'staff')
})

test('only an explicit pending buyer sees the approval screen',async t=>{
  const f=await fixture(t)
  for(const data of [null,{role:'customer'},{role:'unknown',status:'pending'}]){
    await f.emit(data)
    assert.match(screen(),/Try again/)
    assert.doesNotMatch(screen(),/Awaiting approval/)
  }
  await f.emit({role:'customer',status:'suspended'})
  assert.match(screen(),/Account suspended/)
  assert.doesNotMatch(screen(),/Awaiting approval|Try again/)
  await f.emit(pending)
  assert.match(screen(),/Awaiting approval/)
})

test('switching users and signing out cancel stale listeners and delayed retries',async t=>{
  const f=await fixture(t,identity('old'))
  await f.emit({role:'admin'})
  const old=f.subscriptions[0]
  await f.render(identity('new'))
  assert.ok(old.stopped)
  await f.emit({role:'admin'},{},old)
  assert.equal(screen(),'Checking')
  assert.equal(f.subscriptions.at(-1).uid,'new')
  await f.emit(buyer)
  assert.equal(screen(),'customer')
  await f.fail()
  await f.render(null)
  await f.tick(30000)
  assert.equal(screen(),'Signed out')
  assert.equal(f.subscriptions.length,2)
})
