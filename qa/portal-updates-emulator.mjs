import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {collection,doc,getDoc,getDocs,query,where,setDoc,updateDoc,serverTimestamp,deleteDoc,deleteField} from 'firebase/firestore'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
assert.match(process.env.FIRESTORE_EMULATOR_HOST||'',/^127\.0\.0\.1:\d+$/)
const env=await initializeTestEnvironment({projectId:'demo-portal-updates',firestore:{rules:readFileSync('firestore.rules','utf8')}})
try{
 const profiles={admin:{role:'admin'},editor:{role:'staff',modules:['marketing']},staff:{role:'staff',modules:['portal']},buyer:{role:'customer',status:'approved'},pending:{role:'customer',status:'pending'},suspended:{role:'customer',status:'suspended'}}
 await env.withSecurityRulesDisabled(async c=>{
  const db=c.firestore()
  for(const [id,data] of Object.entries(profiles))await setDoc(doc(db,'users',id),data)
 })
 const db=id=>env.authenticatedContext(id).firestore()
 const keyId='qa-'+Date.now()
 const ref=(id,key=keyId)=>doc(db(id),'portal_updates',key)
 const stamp=serverTimestamp()
 const entry={title:'QA',body:'Fictional',category:'notice',pinned:true,audience:'all',status:'draft',created_at:stamp,updated_at:stamp,created_by:'admin',updated_by:'admin',published_at:null}
 await setDoc(ref('admin'),entry)
 await assertFails(getDoc(ref('buyer')))
 await assertFails(setDoc(ref('admin','bad'),{...entry,links:[{label:'test',url:'//example.org'}]}))
 await updateDoc(ref('editor'),{status:'published',published_at:stamp,updated_by:'editor',updated_at:stamp})
 const buyer=db('buyer')
 const published=(await getDoc(ref('buyer'))).data()
 for(const id of ['pending','suspended','staff']) await assertFails(getDoc(ref(id)))
 await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'portal_updates',keyId)))
 await assertFails(getDocs(collection(buyer,'portal_updates')))
 await getDocs(query(collection(buyer,'portal_updates'),where('status','==','published'),where('audience','in',['all','figurine','corporate'])))
 await assertFails(updateDoc(ref('buyer'),{title:'changed',updated_by:'buyer',updated_at:stamp}))
 await assertFails(setDoc(ref('buyer','new'),{...entry,created_by:'buyer',updated_by:'buyer'}))
 const editExpiry = (expiry_date,extra={}) => updateDoc(ref('editor'),{expiry_date,updated_by:'editor',updated_at:stamp,...extra})
 await editExpiry('2027-02-20')
 const saved=(await getDoc(ref('buyer'))).data()
 assert.equal(saved.expiry_date,'2027-02-20')
 assert(saved.published_at.isEqual(published.published_at))
 await assertFails(editExpiry(deleteField()))
 await assertFails(editExpiry('2027-13-01'))
 await assertFails(editExpiry('2027-02-20',{effective_date:'2027-02-21'}))
 await assertFails(updateDoc(ref('buyer'),{expiry_date:''}))
 await editExpiry('')
 const seen={last_seen_update_at:published.published_at}
 await updateDoc(doc(buyer,'users','buyer'),seen)
 await assertFails(updateDoc(doc(buyer,'users','admin'),seen))
 await assertFails(updateDoc(doc(buyer,'users','buyer'),{...seen,role:'admin'}))
 await updateDoc(ref('admin'),{status:'archived',published_at:null,updated_by:'admin',updated_at:stamp})
 await assertFails(getDoc(ref('buyer')))
 await assertFails(deleteDoc(ref('buyer')))
 console.log('Portal rules passed')
}finally{await env.cleanup()}
