// Run with the local Firestore emulator and repository rules. Never uses production.
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing'
import { setDoc, updateDoc, getDocFromServer, doc } from 'firebase/firestore'
import assert from 'node:assert/strict'
import { readDraft, setSources, saveSetDraft } from '../src/setCostingStore.js'
import { reviewSets } from '../src/domain/setCosting.js'
import { readFileSync } from 'node:fs'
const env = await initializeTestEnvironment({ projectId:'demo-oc-sets',
  firestore:{host:'127.0.0.1', port:18137, rules:readFileSync('firestore.rules','utf8')} })
const product = {id:crypto.randomUUID(),name:'Test product', active:false, pricing_summary:[{quantity:10,price_hkd:100}]}
const path = 'products/'+product.id
const rates = {RMB:1.2,HKD:1}
const quotes = [2,4].map(n=>({id:'q'+n,unit_cost:n,unit_cost_currency:'RMB',is_preferred:n===2}))
const parts = [{id:'part',name:'Test',quotes}]
const draft = {quantities:[10], variants:quotes.map(q=>({label:q.id, lines:[{part:'part',quote:q.id,qty:1}]}))}
const target = path+'/set_costing/draft'
const admin = env.authenticatedContext('admin').firestore()
try {
  await env.withSecurityRulesDisabled(async ctx=>{
    const db = ctx.firestore()
    for (const role of ['admin','staff','customer']) await setDoc(doc(db,'users',role),{role,modules:['products','pricing']})
    await setDoc(doc(db,path),product)
    await setDoc(doc(db,'settings/exchange_rates'),rates)
    await setDoc(doc(db,path+'/components/part'),{name:'Test'})
    for (const q of quotes) await setDoc(doc(db,path+'/components/part/supplier_quotes/'+q.id),q)
  })
  const revision = await saveSetDraft(admin,product,draft,parts,rates)
  const saved = (await getDocFromServer(doc(admin,path))).data()
  assert.deepEqual(saved,{...product,set_costing_revision:revision})
  const reloaded = await readDraft(admin,saved)
  assert.deepEqual(reloaded,{...draft,revision})
  const fresh = await setSources(admin,product.id,reloaded,getDocFromServer)
  assert.deepEqual(reviewSets(reloaded,fresh,rates).map(r=>r.prices[0].totals.RMB),[2,4])
  await assert.rejects(saveSetDraft(admin,product,draft,parts,rates),/Product changed/)
  for (const role of ['staff','customer']) {
    const db = env.authenticatedContext(role).firestore()
    await assertFails(getDocFromServer(doc(db,target)))
    await assertFails(updateDoc(doc(db,target),{variants:[]}))
    await assertFails(updateDoc(doc(db,path),{set_costing_revision:null}))
  }
  await assertFails(updateDoc(doc(admin,path),{set_costing_revision:crypto.randomUUID()}))
  await assertFails(updateDoc(doc(admin,target),{quantities:[200]}))
  await updateDoc(doc(admin,path+'/components/part/supplier_quotes/q4'),{unit_cost:5})
  await assert.rejects(saveSetDraft(admin,saved,draft,parts,rates),/Costs changed/)
  await updateDoc(doc(admin,path+'/components/part/supplier_quotes/q4'),{unit_cost:4})
  await updateDoc(doc(admin,'settings/exchange_rates'),{RMB:1.5})
  await assert.rejects(saveSetDraft(admin,saved,draft,parts,rates),/Costs changed/)
  await saveSetDraft(admin,saved,null,parts,rates)
  assert.equal((await getDocFromServer(doc(admin,target))).exists(),false)
  assert.deepEqual((await getDocFromServer(doc(admin,path))).data(),{...product,set_costing_revision:null})
  console.log('PASS save, reload, independent quotes, roles, revision, quote and rate conflicts, clear')
} finally { await env.cleanup() }
