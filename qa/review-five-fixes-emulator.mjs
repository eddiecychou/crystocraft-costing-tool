import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, runTransaction } from 'firebase/firestore'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, FieldValue, FieldPath } from 'firebase-admin/firestore'
import { saveCustomerEnquiry } from '../netlify/functions/lib/customerEnquiry.js'
import { optionKey } from '../src/domain/corporateOptions.js'
import { migrateAccountPricing } from '../netlify/functions/lib/accountPricingMigration.js'
import { approveClaimed } from '../netlify/functions/lib/portalApproval.js'
import { approveLegacyAccount } from '../netlify/functions/lib/approveLegacyAccount.js'
import { createCustomerCatalogueHandler, hasCorporateBrandedImages, loadCorporateBrandedImages, loadCorporateCatalogue, loadFeaturedProducts, projectCorporateProduct } from '../netlify/functions/lib/customerCatalogue.js'
import { customerDependencies } from '../netlify/functions/lib/customerAccess.js'
import { loadCustomerRange } from '../netlify/functions/lib/customerRange.js'
import { loadCustomerActivity, projectCustomerActivity } from '../netlify/functions/lib/customerWorkbench.js'
import { productFormFields, productFormPatch } from '../src/productFormFields.js'
import { publishCorporatePrice } from '../netlify/functions/lib/corporatePublish.js'
import { quoteItemToOrderLine } from '../src/rangeQuote.js'
import { quoteTierTotals } from '../src/quotes.js'
import { computeOrderTotals } from '../src/shippingModel.js'
import { orderInvoiceLines } from '../src/domain/orderInvoiceLines.js'
import { publishRequest } from '../src/domain/corporatePublishPreview.js'
import { versionCards } from '../src/domain/corporateGroup.js'
import { corporateCardRange } from '../src/customer/corporateCardRange.js'
assert.match(process.env.FIRESTORE_EMULATOR_HOST || '',/^(127\.0\.0\.1|localhost):\d+$/,'Loopback emulator required; live writes forbidden')
const projectId='crystocraft-rbac-test',id='five-fixes-qa',app=initializeApp({projectId},id),db=getFirestore(app)
let env
before(async()=>{
 env=await initializeTestEnvironment({projectId,firestore:{rules:readFileSync('firestore.rules','utf8')}})
 await db.doc('users/'+id).set({role:'customer',status:'approved',customer_id:id,ws_discount_pct:0})
 await db.doc('users/'+id+'-admin').set({role:'admin'})
 await db.doc('customers/'+id).set({company_name:'Fictional company',erp_code:'SAFE',sensitive:true,linked_marketing_contact_ids:[id+'-lead',id+'-lead']})
 await db.doc('products/'+id).set({name:'Fictional gift',status:'concept',active:true,assembly_notes:'PRIVATE-NOTES',heroImage:'PRIVATE-IMAGE'})
 await db.doc(`products/${id}/images/internal`).set({file_url:'PRIVATE-IMAGE',visibility:'internal'})
 await db.doc(`products/${id}/images/public`).set({file_url:'https://example.test/fictional.jpg',visibility:'public'})
 await db.doc(`products/${id}/customer_prices/${id}`).set({markup:2.2345,tiers:[{quantity:100,price_hkd:13.37,lead_time_days:30}]})
 await db.doc('products/'+id).update({prices_published_at:FieldValue.serverTimestamp(),
   prices_signature:JSON.stringify({tiers:[[100,30]],cost:[[1,10,'HKD',[],0,'']],rates:{HKD:1}})})
 await db.doc('account_pricing/'+id).set({corp_markup_override:2.2345})
})
after(async()=>{await env?.cleanup();await db.terminate();await deleteApp(app)})
test('real rules deny signup identity injection, invitation bypass, raw product/image/price access and private account pricing',async()=>{
 const user=env.authenticatedContext(id).firestore(), pending=env.authenticatedContext(id+'-new').firestore()
 const safe={role:'customer',status:'pending',ws_discount_pct:0,company_name:'Fictional'}
 for(const patch of [{erp_code:'FOREIGN'},{erp_code_shared:false},{customer_id:'foreign'},{account_type:'internal'},{invitation_id:'forged'},{modules:['pricing']},{corp_markup_override:1.5},{pricing_group:'privileged'},{status:'approved'}])await assertFails(setDoc(doc(pending,'users',id+'-new'),{...safe,...patch}))
 await assertSucceeds(setDoc(doc(pending,'users',id+'-new'),safe))
 for(const patch of [{status:'approved'},{invitation_id:'forged'},{account_type:'internal'},{customer_id:'foreign'},{erp_code:'foreign'},{corp_markup_override:1.5}])await assertFails(updateDoc(doc(pending,'users',id+'-new'),patch))
 await assertSucceeds(updateDoc(doc(user,'users',id),{login_count:1,last_login_at:new Date()}))
 for(const path of [`products/${id}`,`products/${id}/images/internal`,`products/${id}/images/public`,`products/${id}/customer_prices/${id}`,`products/${id}/pricing_tiers/any`,`account_pricing/${id}`,'settings/front_page'])await assertFails(getDoc(doc(user,path)))
 await assertFails(getDocs(collection(user,'products')))
 const admin=env.authenticatedContext(id+'-admin').firestore()
 await assertSucceeds(getDoc(doc(admin,'products',id)));await assertSucceeds(getDoc(doc(admin,'account_pricing',id)))
 const records=await loadCorporateCatalogue(db,id,id),p=projectCorporateProduct(records[0].product,records[0].images,records[0].price,{customerId:id,sensitive:true})
 assert.doesNotMatch(JSON.stringify(p),/PRIVATE|markup/);assert.equal(p.tiers[0].price_hkd,23);assert.equal(p.images.length,1)
})
test('buyer Range reads use the projection while catalogue staff retain raw costing access', async () => {
 const path = 'range_products/fictional-range'
 await db.doc(path).set({design_code:'QA42', active:true, costing:{markup:2}})
 await db.doc(path + '/history/one').set({note:'internal'})
 await db.doc('users/range-staff').set({role:'staff',modules:['figurine']})
 const buyer = env.authenticatedContext(id).firestore()
 await assertFails(getDoc(doc(buyer,path)))
 await assertFails(getDocs(collection(buyer,'range_products')))
 await assertFails(getDoc(doc(buyer,path + '/history/one')))
 const staff = env.authenticatedContext('range-staff').firestore()
 assert.equal((await assertSucceeds(getDoc(doc(staff,path)))).data().costing.markup,2)
})
test('approved buyers get featured tiles and their own prices through separate views; brand summary is company scoped', async () => {
 const buyerB = id+'-buyer-b', companyB = id+'-company-b', pending = id+'-applicant'
 const selected = 'https://example.test/fictional.jpg', owned = 'https://example.test/owned.jpg'
 const other = 'https://example.test/other.jpg', fixed = 'https://example.test/range.jpg'
 await Promise.all([
  db.doc('users/'+buyerB).set({role:'customer',status:'approved',customer_id:companyB,ws_discount_pct:80}),
  db.doc('customers/'+companyB).set({sensitive:true}),
  db.doc('users/'+pending).set({role:'customer',status:'pending',customer_id:id}),
  db.doc('users/'+id).update({ws_discount_pct:125}),
  db.doc(`products/${id}/customer_prices/${buyerB}`).set({tiers:[{quantity:100,price_hkd:27.75}]}),
  db.doc(`products/${id}/images/owned`).set({file_url:owned,visibility:'private',branded_for_customer_id:id}),
  db.doc(`products/${id}/images/other`).set({file_url:other,visibility:'internal',branded_for_customer_id:companyB}),
  db.doc(`suppliers/${id}/images/other`).set({file_url:other,visibility:'public',branded_for_customer_id:companyB}),
  db.doc('products/'+id+'-hidden').set({name:'PRIVATE hidden',active:false}),
  db.doc(`products/${id}-hidden/images/other`).set({file_url:other,visibility:'public',branded_for_customer_id:companyB}),
  db.doc('range_products/'+id).set({design_name:'Fictional Range design',active:true,gallery:[{url:fixed}],
    variants:[{sku:'QA-C',ws_price_usd:10}],costing:{markup:2}}),
  db.doc('settings/front_page').set({items:[
   {id:'public',product_id:id,product_type:'corp_gift',image_url:selected},
   {id:'owned',product_id:id,product_type:'corp_gift',image_url:owned},
   {id:'private',product_id:id,product_type:'corp_gift',image_url:'PRIVATE-IMAGE'},
   {id:'stale',product_id:id,product_type:'corp_gift',image_url:'https://example.test/missing.jpg'},
   {id:'hidden',product_id:id+'-hidden',product_type:'corp_gift',image_url:other},
   {id:'range',product_id:id,product_type:'range',image_url:fixed},
  ]}),
 ])
 const reads = []
 const featuredDb = {
  doc: path => db.doc(path),
  getAll: (...args) => {
   reads.push(['featured batch',args.slice(0,-1).map(ref=>ref.path)])
   return db.getAll(...args)
  },
 }
 const handler = createCustomerCatalogueHandler({
  ...customerDependencies(db, {verifyIdToken:async (uid,checkRevoked) => {
   assert.equal(checkRevoked,true)
   return {uid}
  }}),
  load: (product,uid,priced) => { reads.push([priced?'priced':'unpriced',product,uid]); return loadCorporateCatalogue(db,product,uid,priced) },
  loadBrandedImages: company => loadCorporateBrandedImages(db,company),
  loadFeaturedProducts: (corporate,rangeIds,profile) => loadFeaturedProducts(featuredDb,corporate,rangeIds,profile),
  loadRange: (product,profile) => loadCustomerRange(db,product,profile),
  loadFeatured: async () => (await db.doc('settings/front_page').get()).data(),
  hasBrandedImages: customer => hasCorporateBrandedImages(db,customer),
 })
 const call = (uid,params) => handler(new Request('https://fictional.invalid/api/customer-catalogue?'+params, {headers:{Authorization:'Bearer '+uid}}))
 assert.equal((await call(pending,'view=featured')).status,403)
 assert.deepEqual(reads,[])
 const a = await (await call(id,'view=featured')).json()
 const b = await (await call(buyerB,'view=featured&uid='+id)).json()
 assert.deepEqual(a.featured.items.map(x=>x.id),['public','owned','range'])
 assert.deepEqual(b.featured.items.map(x=>x.id),['public','range'])
 assert.doesNotMatch(JSON.stringify([a,b]),/PRIVATE|markup|tiers|customer_price|ws_price/)
 const featuredPaths = ['products/'+id,'products/'+id+'-hidden','range_products/'+id]
 assert.deepEqual(reads,[['featured batch',featuredPaths],['featured batch',featuredPaths]])
 assert.deepEqual(await (await call(id,'view=brand-summary')).json(),{hasBrandedImages:true})
 assert.deepEqual(await (await call(buyerB,'view=brand-summary&customerId='+id)).json(),{hasBrandedImages:false})
 const gallery=await call(id,'view=brand-images&customerId='+companyB)
 assert.match(gallery.headers.get('cache-control'),/no-store/)
 const photos=await gallery.json()
 assert.deepEqual(photos.images.map(im=>[im.product_id,im.product_name,im.id,im.file_url]),[[id,'Fictional gift','owned',owned]])
 assert.deepEqual(await (await call(buyerB,'view=brand-images&customerId='+id)).json(),{images:[]})
 assert.equal(reads.length,2,'Company galleries must skip priced and featured reads')
 assert.equal((await call(pending,'view=brand-images')).status,403)
 assert.equal((await call(id,'view=proposal')).status,400)
 const proposal=await (await call(id,'view=proposal&id='+id)).json()
 assert.deepEqual(reads.at(-1),['unpriced',id,id])
 assert.equal(proposal.products[0].name,'Fictional gift')
 assert.doesNotMatch(JSON.stringify(proposal),/PRIVATE|tiers|markup|price_hkd|featured/)
 for (const [uid,price,rangePrice] of [[id,23,12.5],[buyerB,20,8]]) {
  const list = await (await call(uid,'view=products&uid='+buyerB)).json()
  assert.deepEqual(Object.keys(list),['products'])
  const gift = await (await call(uid,'view=products&id='+id)).json()
  assert.deepEqual(list.products.find(p=>p.id===id),gift.products[0])
  assert.equal(list.products.some(p=>p.id===id+'-hidden'),false)
  assert.equal(gift.products[0].tiers[0].price_hkd,price)
  assert.doesNotMatch(JSON.stringify(gift),/PRIVATE|markup/)
  assert.equal((await (await call(uid,'range=1&id='+id)).json()).products[0].variants[0].customer_price_usd,rangePrice)
 }
 await approveLegacyAccount(db,pending,id)
 assert.equal((await call(pending,'view=featured')).status,200)
 await db.doc('users/'+pending).update({status:'suspended'})
 assert.equal((await call(pending,'view=featured')).status,403)
 assert.equal((await call(pending,'view=brand-summary')).status,403)
 for (const view of ['products','brand-images','proposal&id='+id]) assert.equal((await call(pending,'view='+view)).status,403)
 await db.doc('users/'+buyerB).update({customer_id:'missing-company'})
 assert.deepEqual(await (await call(buyerB,'view=brand-images&customerId='+id)).json(),{images:[]})
})
test('legacy approval replaces forged mirrored ERP identity, retains unrelated fields and supports unlinked existing accounts',async()=>{
 const uid=id+'-legacy',ref=db.doc('users/'+uid)
 await ref.set({role:'customer',status:'pending',erp_code:'FOREIGN',sensitive:false,contact_name:'Preserved'})
 await approveLegacyAccount(db,uid,id)
 assert.equal((await ref.get()).data().erp_code,'SAFE');assert.equal((await ref.get()).data().contact_name,'Preserved')
 await approveLegacyAccount(db,uid,null)
 assert.equal((await ref.get()).data().erp_code,'');assert.equal((await ref.get()).data().status,'approved')
 await ref.update({invitation_id:'claimed',status:'pending'})
 await assert.rejects(approveLegacyAccount(db,uid,id),/invitation/)
})
test('pricing migration copies exact values atomically, leaves other fields intact, is idempotent and refuses conflicts',async()=>{
 const uid=id+'-migration',ref=db.doc('users/'+uid),target=db.doc('account_pricing/'+uid)
 const original={role:'customer',status:'approved',corp_markup_override:1.23456,pricing_group:'group_02',notes:'Preserved',contact_id:'unchanged'}
 await ref.set(original)
 assert.equal(await migrateAccountPricing(db,uid),true);assert.deepEqual((await ref.get()).data(),original);assert.equal((await target.get()).exists,false)
 const options={apply:true,deleteField:()=>FieldValue.delete(),timestamp:()=>FieldValue.serverTimestamp()}
 assert.equal(await migrateAccountPricing(db,uid,options),true)
 const data=(await ref.get()).data();assert.deepEqual(data,{role:'customer',status:'approved',notes:'Preserved',contact_id:'unchanged'})
 const privateData=(await target.get()).data();assert.equal(privateData.corp_markup_override,1.23456);assert.equal(privateData.pricing_group,'group_02');assert.deepEqual(privateData.legacy_profile_pricing,{corp_markup_override:1.23456,pricing_group:'group_02'})
 assert.equal(await migrateAccountPricing(db,uid,options),false)
 await ref.update({corp_markup_override:99});await assert.rejects(migrateAccountPricing(db,uid,options),/Conflicting/);assert.equal((await ref.get()).data().corp_markup_override,99)
})
test('real SDK product transaction preserves publication/gallery and refuses a conflicting draft',async()=>{
 const client=env.authenticatedContext(id+'-admin').firestore(),ref=doc(client,'products',id),baseline=productFormFields((await getDoc(ref)).data()),draft={...baseline,name:'New draft name'}
 await db.doc('products/'+id).update({active:false,heroImage:'Internal new image',heroImage_visibility:'internal'})
 async function save(form){await runTransaction(client,async tx=>{const s=await tx.get(ref);tx.update(ref,productFormPatch(baseline,form,s.data()))})}
 await save(draft);let stored=(await getDoc(ref)).data();assert.equal(stored.active,false);assert.equal(stored.heroImage,'Internal new image');assert.equal(stored.assembly_notes,'PRIVATE-NOTES')
 await assert.rejects(save({...draft,name:'Different draft'}),/draft has been kept/);stored=(await getDoc(ref)).data();assert.equal(stored.name,'New draft name')
})
test('metadata loader reads explicitly linked lead dates without bodies, including repeated link IDs',async()=>{
 await db.doc('marketing_contacts/'+id+'-lead').set({last_contacted:'2026-11-01',messages:'PRIVATE'})
 await db.doc(`marketing_contacts/${id}-lead/whatsapp_threads/t`).set({date_range:['2026-11-10','2026-11-11'],messages:'PRIVATE'})
 const all=await loadCustomerActivity(db,()=>FieldPath.documentId())
 assert.doesNotMatch(JSON.stringify(all),/PRIVATE/)
 const row=projectCustomerActivity(all.customers,all.records,Date.parse('2026-11-12')).find(r=>r.customerId===id)
 assert.equal(row.lastContactAt,'2026-11-11T00:00:00.000Z');assert.equal(row.historyState,'known')
})

test('portal invoices use a projected consistent document and deny direct headers and lines',async()=>{
 const {customerOcSource}=await import('../netlify/functions/lib/customerOcInvoices.js')
 const user=env.authenticatedContext(id).firestore(), staff=env.authenticatedContext(id+'-admin').firestore()
 const oc=customerOcSource(db,async()=>[])
 for(const [suffix,owner,status] of [['a',id,'confirmed'],['b',id,'draft'],['c','other','confirmed']]){
   const path='orders/'+id+suffix, no='SI98000'+({a:1,b:2,c:3}[suffix])
   await db.doc(path).set({customer_id:owner,status,erp_so_no:no,notes:'PRIVATE',currency:'USD'})
   await db.doc(path+'/lines/item').set({line_no:1,supplier:'PRIVATE',item_code:'FICTIONAL',qty_ordered:2,unit_price:12})
   await db.doc(path+'/internal/file').set({note:'PRIVATE'})
   for(const raw of [path,path+'/lines/item',path+'/internal/file']){await assertFails(getDoc(doc(user,raw)));await assertSucceeds(getDoc(doc(staff,raw)))}
   if(suffix!=='a')await assert.rejects(oc.detail(id,id+suffix,no),/Original unavailable/)
 }
 const rows=await oc.history(id);assert.deepEqual(rows.map(r=>r.no),['SI980001'])
 const detail=await oc.detail(id,id+'a','SI980001');assert.equal(detail.totals.total,24);assert.doesNotMatch(JSON.stringify(detail),/PRIVATE|supplier|notes|customer_id/)
 await assert.rejects(oc.detail(id,id+'a','SI980099'),/Original unavailable/)
})

test('catalogue never queries old buyer lists, including multiple batches and unpublished products',async()=>{
 const batch=db.batch()
 for(let i=0;i<24;i++){
  const product=db.doc('products/batch-'+i)
  batch.set(product,{name:'Gift '+i,active:true,...(i%2?{
    prices_published_at:FieldValue.serverTimestamp(),
    prices_signature:JSON.stringify({tiers:[[10,20]],cost:[[1,i,'HKD',[],0,'']],rates:{HKD:1}})
  }:{})})
  if(i%3)batch.set(product.collection('customer_prices').doc(id),{tiers:[{quantity:10,price_hkd:i+0.125}],markup:'PRIVATE'})
  for(let j=0;j<4;j++)batch.set(product.collection('images').doc('photo-'+j),{
    file_url:'https://example.test/'+i+'-'+j,visibility:'public',sort_order:4-j,
    branded_for_customer_id:i===0&&j===0?'batch-company':'',prompt:'PRIVATE',
  })
 }
 await batch.commit()
 const batches=[]
 const traced={
  collection: name=>db.collection(name),
  collectionGroup: name=>db.collectionGroup(name),
  doc: path=>db.doc(path),
  getAll:async(...args)=>{
   batches.push(args.slice(0,-1).map(ref=>ref.path))
   return (await db.getAll(...args)).reverse()
  },
 }
 const records=await loadCorporateCatalogue(traced,null,id)
 assert.deepEqual(batches,[])
 const gifts=records.filter(r=>r.product.id.startsWith('batch-'))
 assert.equal(gifts.length,24)
 for(const r of gifts){
  const i=Number(r.product.id.slice(6))
  assert.equal(r.price?.tiers[0].price_hkd,i%2?Math.ceil(i*2.2345):undefined)
  assert.equal(r.images.length,4)
  assert.doesNotMatch(JSON.stringify(r),/PRIVATE/)
 }
 batches.length=0
 const proposal=await loadCorporateCatalogue(traced,'batch-1',id,false)
 assert.equal(proposal[0].price,undefined)
 assert.equal(batches.length,0)
 const brand=await loadCorporateBrandedImages(traced,'batch-company')
 assert.deepEqual(batches,[['products/batch-0']])
 const oldPhotos=gifts.flatMap(r=>projectCorporateProduct(r.product,r.images,r.price,{sensitive:false}).images
  .filter(im=>im.branded_for_customer_id==='batch-company').map(im=>({...im,product_id:r.product.id,product_name:r.product.name})))
 assert.deepEqual(brand,oldPhotos)
 assert.equal(brand.length,1)
})

test('fixed grouped prices appear on approval without copying buyer terms, costs or draft prices', async () => {
 const uid='qa-fixed-new', previous='qa-fixed-previous'
 const group={title:'Fictional gift set',ids:['fixture-a','fixture-b'],labels:['Turquoise','Clear']}
 const admin=id+'-admin'
 const products=group.ids.map(key=>db.doc('products/'+key))
 const buyer=db.doc('users/'+uid), invite=db.doc('portal_invitations/'+uid)
 const existing=[{tiers:[{quantity:120,price_hkd:435}],notes:'PRIVATE'},{tiers:[]}]
 await buyer.set({role:'customer',status:'pending',invitation_id:uid})
 await db.doc('users/'+previous).set({role:'customer',status:'approved'})
 await invite.set({status:'claimed',claimed_uid:uid,customer_id:id,contact_email:'fixed@example.invalid'})
 for(const [i,ref] of products.entries()){
  const p={name:'Fictional gift',category:'Fixture',portal_group:group,active:true}
  const amount=[780,550][i]
  const tier={quantity:300,price_hkd:amount,sell_price:amount,sell_currency:'HKD'}
  await ref.set(p)
  const source=ref.collection('pricing_tiers').doc('first')
  await source.set(tier)
  await ref.collection('customer_prices').doc(previous).set(existing[i])
  await ref.collection('images').doc('hero').set({file_url:'fixture.jpg',visibility:'public'})
  const publish=uid=>publishCorporatePrice(db,uid,publishRequest('fixed',{...p,id:ref.id},[{...tier,id:source.id}]))
  await assert.rejects(publish(previous),{status:403})
  await publish(admin)
  await assert.rejects(publish(admin),/changed/)
  await source.update({price_hkd:9999})
 }
 const handler=createCustomerCatalogueHandler({
  ...customerDependencies(db,{verifyIdToken:async token=>({uid:token})}),
  load:(pid,login,priced,options)=>loadCorporateCatalogue(db,pid,login,priced,options),
 })
 async function visit(login, key, status=200){
  const res=await handler(new Request('https://example.test/api/customer-catalogue?view=products'+(key?'&id='+key:''),{headers:{Authorization:'Bearer '+login}}))
  assert.equal(res.status,status)
  if(status!==200)return
  const list=(await res.json()).products.filter(p=>group.ids.includes(p.id))
  assert.doesNotMatch(JSON.stringify(list),/PRIVATE|markup|costHKD|signature|pricing_group|9999|fixed-hkd/)
  return list
 }
 await visit(uid,group.ids[0],403)
 assert.equal((await approveClaimed(invite,id,'qa-admin',{expectedUid:uid,pricing:{base_currency:'HKD'}})).status,'approved')
 await db.doc('account_pricing/'+uid).set({corp_markup_override:2.5})
 const cards=await visit(uid)
 assert.equal(versionCards(cards,cards).length,1)
 assert.equal(corporateCardRange(cards[0],new Map(cards.map(p=>[p.id,p])),{base_currency:'HKD'},{}).price,'HKD 550–780')
 for(const [i,ref] of products.entries()){
  const [detail]=await visit(uid,ref.id)
  assert.deepEqual(detail.versions.map(v=>[v.label,v.quantity,v.price_hkd]),[['Turquoise',300,780],['Clear',300,550]])
  assert.equal(detail.tiers[0].price_hkd,[780,550][i])
  assert.deepEqual((await visit(previous,ref.id))[0].tiers.map(t=>t.price_hkd),[[780,550][i]])
  assert.deepEqual((await ref.collection('customer_prices').doc(previous).get()).data(),existing[i])
  assert.equal((await ref.collection('customer_prices').doc(uid).get()).exists,false)
  assert.equal((await loadCorporateCatalogue(db,ref.id,uid,false))[0].price,undefined)
 }
 await buyer.update({status:'suspended'})
 await visit(uid,null,403)
})

test('Corporate Gifts uses the same published basis for old and new buyers on approval', async () => {
 const uid='qa-price-new', existing='qa-price-agreed', productId='qa-covered-gift'
 const product=db.doc('products/'+productId)
 const published={
  prices_published_at:FieldValue.serverTimestamp(),name:'Fictional box',active:true,
  prices_signature:JSON.stringify({tiers:[[100,15],[500,30]],cost:[[2,10,'USD',[{min_qty:500,unit_cost:8}],100,'HKD']],groups:[],rates:{HKD:1,USD:8}}),
 }
 const negotiated={tiers:[{quantity:50,price_hkd:99.55}],markup:3.234,notes:'PRIVATE'}
 const saved=product.collection('customer_prices').doc(existing)
 const unset=product.collection('customer_prices').doc(uid)
 const profile=db.doc('users/'+uid)
 const invite=db.doc('portal_invitations/'+uid)
 const approved={role:'customer',status:'approved'}
 await Promise.all([
  product.set(published), saved.set(negotiated),
  product.collection('pricing_tiers').doc('draft').set({quantity:900,price_hkd:90000}),
  profile.set({...approved,status:'pending',invitation_id:uid}), db.doc('users/'+existing).set(approved),
  invite.set({status:'claimed',claimed_uid:uid,customer_id:id,contact_email:'fictional@example.invalid'}),
  db.doc('account_pricing/'+uid).set({pricing_group:'trade'}),
  db.doc('settings/pricing_groups').set({groups:[{id:'trade',markup:1.5}]}),
 ])
 const handler=createCustomerCatalogueHandler({
  ...customerDependencies(db,{verifyIdToken:async token=>({uid:token})}),
  load:(pid,login,priced)=>loadCorporateCatalogue(db,pid,login,priced),
 })
 const visit=async (login,status=200,detail=true)=>{
  const response=await handler(new Request('https://example.test/api/customer-catalogue?view=products'+(detail?'&id='+productId:''),{headers:{Authorization:'Bearer '+login}}))
  assert.equal(response.status,status)
  if(status!==200)return
  const item=(await response.json()).products.find(p=>p.id===productId)
  assert.doesNotMatch(JSON.stringify(item),/PRIVATE|markup|costHKD|signature|pricing_group|rates|90000/)
  return item.tiers
 }
 await visit(uid,403)
 const approve=()=>approveClaimed(invite,id,'qa-admin',{expectedUid:uid,pricing:{base_currency:'EUR'}})
 assert.equal((await approve()).status,'approved')
 assert.equal((await approve()).status,409)
 assert.equal((await profile.get()).get('base_currency'),'EUR')
 const expected=[{quantity:100,price_hkd:242,lead_time_days:15},{quantity:500,price_hkd:193,lead_time_days:30}]
 assert.deepEqual(await visit(uid),expected)
 assert.deepEqual(await visit(uid,200,false),expected)
 assert.deepEqual((await visit(existing)).map(t=>t.price_hkd),[322,257])
 assert.deepEqual((await saved.get()).data(),negotiated)
 assert.equal((await unset.get()).exists,false)
 await db.doc('account_pricing/'+uid).update({corp_markup_override:2.5})
 assert.equal((await visit(uid))[0].price_hkd,403)
 await unset.set({tiers:[]})
 assert.deepEqual((await visit(uid)).map(t=>t.price_hkd),[403,321])
 await profile.update({status:'suspended'})
 await visit(uid,403)
})

test('configured gifts keep buyer prices private and validate distinct selections on enquiry and retry',async()=>{
 const product=db.doc('products/fictional-configured'), uid='option-buyer'
 const profile={role:'customer',status:'approved',base_currency:'евро'}
 const gift={name:'Fictional pen',active:true,prices_published_at:FieldValue.serverTimestamp(),
   prices_signature:JSON.stringify({tiers:[[100,20],[500,30]],cost:[[1,20,'HKD',[{min_qty:500,unit_cost:15}],0,'']],rates:{HKD:1}}),
   corporate_options:[{pattern:'Stars',without:0,with:3},{pattern:'Dots',without:null,with:5}]}
 const negotiated={tiers:[{quantity:100,price_hkd:29.75}],markup:1.5,notes:'PRIVATE'}
 const saved=product.collection('customer_prices').doc(uid)
 await Promise.all([product.set(gift), saved.set(negotiated), db.doc('users/'+uid).set(profile)])
 async function read(buyer,pid){
   const {product:p,images,price}=(await loadCorporateCatalogue(db,pid,buyer)).find(r=>r.product.id===product.id)
   return projectCorporateProduct(p,images,price,{sensitive:false})
 }
 const result=await read(uid,product.id)
 assert.deepEqual(result,await read(uid,null))
 assert.deepEqual(result.options.map(o=>o.tiers.map(t=>t.price_hkd)),[[40,30],[46,36],[50,40]])
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE|cost|signature|markup|delta|corporate_options/)
 const fresh='option-new'
 await db.doc('account_pricing/'+fresh).set({corp_markup_override:2})
 assert.deepEqual((await read(fresh,product.id)).options.map(o=>o.tiers.map(t=>t.price_hkd)),[[40,30],[46,36],[50,40]])
 assert.deepEqual((await saved.get()).data(), negotiated)
 const legacy = product.collection('customer_prices').doc('option-legacy')
 await legacy.set({tiers:negotiated.tiers})
 await db.doc('account_pricing/option-legacy').set({corp_markup_override:1.5})
 assert.deepEqual((await read('option-legacy',product.id)).options.map(o=>o.tiers.map(t=>t.price_hkd)),[[30,23],[35,27],[38,30]])
 await legacy.set({tiers:[]})
 assert.deepEqual((await read('option-legacy',product.id)).options.map(o=>o.tiers.map(t=>t.price_hkd)),[[30,23],[35,27],[38,30]])
 assert.equal((await product.collection('customer_prices').doc(fresh).get()).exists,false)
 const request={enquiryId:'fictional-configured-enquiry',enquiry:{uid,currency:'EUR',attachments:[],message:'',
   items:result.options.slice(0,2).map(o=>({type:'corporate',id:product.id,qty:100,option_key:optionKey(o),name:'Spoof',unit_price:1}))}}
 assert.equal((await saveCustomerEnquiry(db,uid,request)).created,true)
 const lines=(await db.doc('enquiries/'+request.enquiryId).get()).data().items
 assert.deepEqual(lines.map(l=>l.name),['Fictional pen · Stars · Without packaging','Fictional pen · Stars · With packaging'])
 assert.ok(lines.every(l=>l.unit_price===null))
 await product.update({corporate_options:[]})
 assert.equal((await saveCustomerEnquiry(db,uid,request)).created,false)
 await assert.rejects(saveCustomerEnquiry(db,uid,{...request,enquiryId:'stale-options'}),/no longer available/)
 assert.equal((await db.doc('enquiries/stale-options').get()).exists,false)
})
test('protected publication preserves every saved ladder, blocks stale tabs and commits once', async () => {
  const ref = db.doc('products/fictional-protected')
  const admin = id + '-admin'
  const group = { id: 'qa-group', markup: 1.5 }
  const groups = db.doc('settings/pricing_groups')
  const part = ref.collection('components').doc('part')
  const source = part.collection('supplier_quotes').doc('quote')
  const tier = ref.collection('pricing_tiers').doc('first')
  const extra = ref.collection('pricing_tiers').doc('second')
  const price = key => ref.collection('customer_prices').doc(key)
  const incoming = 'fictional-auto'
  const customers = ['deal','blank','partial', incoming]
  const terms = [
    { tiers: [{quantity:100,price_hkd:73},{quantity:200,price_hkd:68}], markup:1.33, note:'private' },
    { tiers:[] }, { tiers:[{quantity:200,price_hkd:80}] },
  ]
  const original = (await groups.get()).data()
  await groups.set({groups:[group]})
  await ref.set({name:'Fictional box',active:true})
  await part.set({sort_order:0,qty_per_product:1})
  await source.set({is_preferred:true,unit_cost:60,unit_cost_currency:'HKD'})
  await tier.set({quantity:100,price_hkd:150,sell_price:150,sell_currency:'HKD'})
  for (const [i, uid] of customers.entries()) {
    await db.doc('users/'+uid).set({role:'customer',status:'approved'})
    if (terms[i]) await price(uid).set(terms[i])
  }
  await db.doc('account_pricing/'+incoming).set({corp_markup_override:1.25})
  const saved = await Promise.all(customers.slice(0,3).map(uid => price(uid).get()))
  const verify = async expected => {
    for (const [i, snap] of saved.entries()) {
      const current = await snap.ref.get()
      assert.ok(current.updateTime.isEqual(snap.updateTime))
      assert.deepEqual(current.data(), terms[i])
      assert.deepEqual((await loadCorporateCatalogue(db,ref.id,snap.id))[0].price.tiers.map(t=>t.price_hkd),expected)
    }
  }
  const automatic = async () => (await loadCorporateCatalogue(db,ref.id,incoming))[0].price.tiers.map(t=>t.price_hkd)
  const snapRow = snap => ({...snap.data(),id:snap.id})
  const preview = async mode => publishRequest(mode,snapRow(await ref.get()),
    (await ref.collection('pricing_tiers').orderBy('quantity').get()).docs.map(snapRow),
    [{...snapRow(await part.get()),preferred_quote:snapRow(await source.get())}], [group], {HKD:1})
  const submit = input => publishCorporatePrice(db,admin,input)
  const fixed = await preview('fixed')
  const staleCost = await preview('cost')
  await extra.set({quantity:200,price_hkd:135})
  await assert.rejects(submit(fixed),{status:409})
  await extra.delete()
  await submit(fixed)
  assert.deepEqual(await automatic(),[150])
  const oldTab = env.authenticatedContext(admin).firestore()
  await assertFails(updateDoc(doc(oldTab,ref.path), {corporate_options:[{pattern:'Stale',without:0,with:2}]}))
  await assert.rejects(submit(staleCost),{status:409})
  await assert.rejects(submit(await preview('cost')),{status:409})
  await assert.rejects(submit(fixed),{status:409})
  await verify([150])

  await extra.set({quantity:200,price_hkd:135})
  const change = await preview('switch')
  const staff = db.doc('users/test-publisher')
  await staff.set({role:'staff',modules:['pricing','portal','supply','products']})
  await assert.rejects(publishCorporatePrice(db,staff.id,change),{status:403})
  await source.update({unit_cost:80})
  await assert.rejects(submit(change),{status:409})
  await source.update({unit_cost:60})
  await groups.update({groups:[{...group,markup:1.75}]})
  await assert.rejects(submit(change),{status:409})
  await groups.update({groups:[group]})
  await extra.update({quantity:100})
  await assert.rejects(submit(await preview('switch')),{status:409})
  await extra.update({quantity:200})
  // Abort after staging every write and before Firestore commits.
  const aborted = {doc:path=>db.doc(path),runTransaction:work=>db.runTransaction(async tx=>{
    await work(tx)
    throw Error('simulated interruption')
  })}
  await assert.rejects(publishCorporatePrice(aborted,admin,change),/interruption/)
  assert.deepEqual(await automatic(),[150])
  assert.equal((await extra.get()).get('price_hkd'),135)
  assert.equal((await tier.get()).get('price_hkd'),150)
  await verify([150])
  const both = await Promise.allSettled([submit(change),submit(change)])
  assert.equal(both.filter(r=>r.status==='fulfilled').length,1)
  assert.equal(both.find(r=>r.status==='rejected').reason.status,409)
  assert.deepEqual(await automatic(),[75,75])
  assert.equal((await price(incoming).get()).exists,false)
  assert.equal((await tier.get()).get('price_hkd'),120)
  assert.equal((await extra.get()).get('price_hkd'),120)
  await verify([120,120])

  await source.update({unit_cost:80})
  const next = await preview('cost')
  await publishCorporatePrice(db,staff.id,next)
  assert.deepEqual(await automatic(),[100,100])
  const revision = (await ref.get()).updateTime
  const later = {tiers:[{quantity:100,price_hkd:71}], note:'new agreement'}
  await price(incoming).set(later)
  await assert.rejects(submit(next),{status:409})
  assert.ok((await ref.get()).updateTime.isEqual(revision))
  assert.deepEqual((await price(incoming).get()).data(),later)
  assert.deepEqual(await automatic(),[100,100])
  await ref.update({corporate_options:[{pattern:'Stars',with:3.5,without:0}]})
  await source.update({unit_cost:80.2})
  await submit(await preview('cost'))
  await verify([161,161])
  if (original) await groups.set(original)
  else await groups.delete()
})
test('Automatic follows the publication, Fixed bypasses nine overrides, saved documents retain agreed amounts', async () => {
  const gift = db.doc('products/qa-mode-demo')
  const actor = id + '-admin'
  const part = gift.collection('components').doc('body')
  const quote = part.collection('supplier_quotes').doc('source')
  const line = gift.collection('pricing_tiers').doc('first')
  const groupDoc = db.doc('settings/pricing_groups')
  const groups = (await groupDoc.get()).data()?.groups || []
  const markups = [2.2,2.3,2.3,2.3,2.3,2.5,2.5,2.5,2.5]
  const accounts = markups.map((_,i) => 'fictional-mode-'+i)
  await gift.set({name:'Fictional case',active:true})
  await line.set({quantity:100,production_lead_time_days:14})
  await part.set({sort_order:0,qty_per_product:1})
  await quote.set({unit_cost:50,unit_cost_currency:'HKD',is_preferred:true})
  const refs = accounts.map(uid=>db.doc('account_pricing/'+uid))
  await Promise.all(accounts.map(async (uid,i)=>{
    await db.doc('users/'+uid).set({role:'customer',status:'approved'})
    await refs[i].set({corp_markup_override:markups[i]})
    await gift.collection('customer_prices').doc(uid).set({tiers:[{quantity:100,price_hkd:80}]})
  }))
  const originals = await db.getAll(...refs)
  const read = async r => ({...(await r.get()).data(),id:r.id})
  const preview = async (mode,amount) => publishRequest(mode,await read(gift),[await read(line)],
    [{...await read(part),preferred_quote:await read(quote)}],groups,{HKD:1},amount)
  const submit = request => publishCorporatePrice(db,actor,request)
  const check = async expected => {
    const got = await Promise.all(accounts.map(async uid => {
      const [record] = await loadCorporateCatalogue(db,gift.id,uid)
      const view = projectCorporateProduct(record.product,record.images,record.price,{sensitive:false})
      assert.doesNotMatch(JSON.stringify(view),/markup|signature|override|unit_cost|costHKD/)
      return view.tiers[0].price_hkd
    }))
    assert.deepEqual(got,expected)
  }
  await submit(await preview('cost'))
  await check(markups.map(m=>Math.ceil(50*m)))
  const item = {product_id:gift.id,product_name:'Fictional case',tiers:[{price:89.25,quantity:100}]}
  const pi = quoteItemToOrderLine(item,0)
  const invoice = orderInvoiceLines([pi])
  const documents = [db.doc('client_quotes/qa-mode-agreement'),db.doc('qa_documents/mode-pi'),db.doc('qa_documents/mode-invoice')]
  await Promise.all([documents[0].set(item),documents[1].set(pi),documents[2].set({lines:invoice})])
  const previous = await db.getAll(...documents)
  const outdated = await preview('set-fixed',330)
  await quote.update({unit_cost:60})
  await check(markups.map(m=>Math.ceil(50*m)))
  await submit(await preview('cost'))
  await check(markups.map(m=>Math.ceil(60*m)))
  await assert.rejects(submit(outdated),{status:409})
  const set = await preview('set-fixed',330)
  await assert.rejects(publishCorporatePrice(db,accounts[0],set),{status:403})
  await assert.rejects(submit({...set,amount:1}),{status:409})
  await assert.rejects(submit(await preview('set-fixed',0)),{status:409})
  await submit(set)
  await assert.rejects(submit(set),{status:409})
  await assert.rejects(submit(await preview('cost')),{status:409})
  await check(markups.map(()=>330))
  assert.equal((await line.get()).get('price_hkd'),330)
  await submit(await preview('switch'))
  await check(markups.map(m=>Math.ceil(60*m)))
  const current = await db.getAll(...documents)
  current.forEach((snap,i)=>assert.ok(snap.updateTime.isEqual(previous[i].updateTime)))
  assert.equal(quoteTierTotals([current[0].data()])[0].total,8925)
  assert.equal(quoteItemToOrderLine(current[0].data(),0).unit_price,89.25)
  assert.equal(computeOrderTotals({},[current[1].data()]).total,8925)
  assert.deepEqual(orderInvoiceLines([current[1].data()]),current[2].data().lines)
  assert.equal(current[2].data().lines[0].unit_price,89.25)
  const final = await db.getAll(...refs)
  final.forEach((snap,i)=>assert.ok(snap.updateTime.isEqual(originals[i].updateTime)))
})
