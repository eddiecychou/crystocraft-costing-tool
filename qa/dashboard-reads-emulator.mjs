import test from 'node:test'
import assert from 'node:assert/strict'
import {initializeApp,deleteApp} from 'firebase-admin/app'
import {FieldPath,getFirestore} from 'firebase-admin/firestore'
import {loadCustomerActivity,projectCustomerActivity} from '../netlify/functions/lib/customerWorkbench.js'

test('workbench reads only relevant history and preserves the full scan projection',async()=>{
  assert.match(process.env.FIRESTORE_EMULATOR_HOST||'',/^127\.0\.0\.1:\d+$/)
  const app=initializeApp({projectId:'demo-dashboard-read-test'})
  const db=getFirestore(app)
  try {
    const date='2026-01-01', now=Date.parse('2026-02-01')
    const seed={
      'customers/中文':{linked_marketing_contact_ids:['linked','linked','missing']},
      'customers/other':{linked_marketing_contact_ids:['linked']},
      'customers/shop':{customer_type:'retail',linked_marketing_contact_ids:['irrelevant']},
      'marketing_contacts/linked':{last_contacted:date},
      'marketing_contacts/linked/alibaba_threads/a':{last_message_at:'2026-01-23'},
      'marketing_contacts/linked/whatsapp_threads/w':{date_range:[date,'2026-01-22']},
      'marketing_contacts/linked/email_threads/e':{last_message_at:date},
      'marketing_contacts/linked/enquiries/n':{date,channel:'Call'},
      'customers/中文/enquiries/a':{channel:'Phone',date},
      'customers/other/email_threads/bad':{migrated_to:'elsewhere'},
      'customers/other/whatsapp_threads/w':{last_message_at:date},
      'customers/other/alibaba_threads/a':{last_message_at:date},
    }
    for(let i=0;i<501;i++)seed['customers/中文/email_threads/'+i]={last_message_at:date}
    for(let i=0;i<800;i++)seed['marketing_contacts/irrelevant/email_threads/'+i]={last_message_at:date}
    const writer=db.bulkWriter()
    const writes=Object.entries(seed).map(([path,data])=>writer.set(db.doc(path),data))
    await Promise.all([...writes,writer.close()])
    const names=['email_threads','whatsapp_threads','alibaba_threads','enquiries']
    const load=()=>loadCustomerActivity(db,()=>FieldPath.documentId())
    async function compare(linkedCount){
      const full=(await Promise.all(names.map(n=>db.collectionGroup(n).get()))).flatMap(s=>s.docs.map(d=>({...d.data(),path:d.ref.path})))
      const {customers,records}=await load()
      const leads=records.slice(0,linkedCount)
      const expected=projectCustomerActivity(customers,[...leads,...full],now)
      const actual=projectCustomerActivity(customers,records,now)
      assert.deepEqual(actual,expected)
      assert.equal(actual.length,2)
      assert.equal(actual.find(r=>r.customerId==='other').lastContactAt,'2026-01-23T00:00:00.000Z')
      assert.equal(actual.find(r=>r.customerId==='中文').historyState,'partial')
      return [full.length,records.length-linkedCount]
    }
    const [before,after]=await compare(2)
    assert.equal(before-after,800)
    console.log({before,after})
    await db.doc('customers/other').update({linked_marketing_contact_ids:['linked','a','b','c']})
    const [all,fallback]=await compare(5)
    assert.equal(fallback,all)
  } finally {await deleteApp(app)}
})
