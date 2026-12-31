import { test } from 'node:test'
import assert from 'node:assert/strict'
import { projectCorporateProduct, createCustomerCatalogueHandler, loadFeaturedProducts } from '../netlify/functions/lib/customerCatalogue.js'
import { createCustomerOrderHistoryHandler } from '../netlify/functions/lib/customerOrderHistory.js'
import { productFormFields, productFormPatch } from '../src/productFormFields.js'
import { pricingMigrationPlan } from '../netlify/functions/lib/accountPricingMigration.js'
import { projectCustomerActivity } from '../netlify/functions/lib/customerWorkbench.js'
import { quietCustomerIds } from '../src/dashboardWorkbench.js'
const req = (method='GET', body) => new Request('https://fictional.test/api/test', { method, headers: { Authorization:'Bearer fictional', 'Content-Type':'application/json' }, ...(body ? { body:JSON.stringify(body) } : {}) })
const context = { verifyToken:async()=>({uid:'buyer'}), getProfile:async()=>({role:'customer',status:'approved',customer_id:'ours',erp_code:'ATTACK',sensitive:false}), getCustomer:async()=>({erp_code:'OUR_CODE',sensitive:true}) }
const product = { id:'p', name:'Fictional 玻璃 & Gift', active:true, description:'Specs', heroImage:'SECRET_URL', assembly_notes:'SECRET_NOTES', prices_signature:'SECRET_COSTS', arbitrary_private:'SECRET_DATA', videos:['https://youtube.com/watch?v=fictional'], blog_links:[{url:'https://example.test/story',label:'Story',private:'SECRET_LINK'}] }
const images = [{id:'private',visibility:'internal',file_url:'SECRET_URL'},{id:'other',visibility:'public',file_url:'SECRET_BRAND',branded_for_customer_id:'theirs'},{id:'ours',visibility:'private',file_url:'https://example.test/our.jpg',branded_for_customer_id:'ours',prompt:'SECRET_PROMPT'},{id:'generic',file_url:'https://example.test/generic.jpg',is_hero:true}]
const price = {markup:2.375,cost:99,tiers:[{quantity:100,price_hkd:12.345,lead_time_days:30,cost:5},{quantity:200,price_hkd:0}]}
test('catalogue projection omits internal fields, ineligible images and every markup while preserving precise selling price',()=>{
 const p=projectCorporateProduct(product,images,price,{customerId:'ours',sensitive:true})
 assert.deepEqual(p.images.map(im=>im.id),['generic','ours']);assert.equal(p.heroImage,'https://example.test/generic.jpg')
 assert.deepEqual(p.tiers,[{quantity:100,price_hkd:12.345,lead_time_days:30}]);assert.doesNotMatch(JSON.stringify(p),/SECRET|markup|storage_path|prices_signature/)
 assert.equal(projectCorporateProduct({...product,active:false},images,price,{}),null)
 assert.equal(projectCorporateProduct({...product,status:'discontinued'},images,price,{}),null)
 assert.equal(projectCorporateProduct({...product,heroImage:'SECRET_URL'},[],null,{}).heroImage,null)
 assert.equal(projectCorporateProduct(product,images,price,{sensitive:false}).images.length,3,'ordinary viewers retain eligible branded photos')
})
test('API verifies identity/status, derives sensitivity from company, serves only own pricing and filters featured photos',async()=>{
 let readUid
 const deps={...context,load:async(id,uid)=>{readUid=uid;return [{product,images,price}]},loadFeatured:async()=>({items:[{id:'f',product_id:'p',product_type:'corp_gift',image_url:'SECRET_URL'},{id:'g',product_id:'p',product_type:'corp_gift',image_url:images[2].file_url}]})}
 const response=await createCustomerCatalogueHandler(deps)(req());assert.equal(response.status,200);assert.equal(readUid,'buyer');assert.match(response.headers.get('cache-control'),/no-store/)
 const data=await response.json();assert.deepEqual(data.featured.items.map(i=>i.id),['g']);assert.doesNotMatch(JSON.stringify(data),/SECRET|markup/)
 for(const profile of [null,{role:'customer',status:'pending'},{role:'customer',status:'suspended'},{role:'staff',modules:[]},{role:'admin'}]){
  const r=await createCustomerCatalogueHandler({...deps,getProfile:async()=>profile,load:async()=>assert.fail('Denied reader reached data')})(req());assert.equal(r.status,403)
 }
 assert.equal((await createCustomerCatalogueHandler({...deps,verifyToken:async()=>{throw Error('private')}})(req())).status,401)
 assert.equal((await createCustomerCatalogueHandler(deps)(new Request('https://fictional.test'))).status,401)
 assert.equal((await createCustomerCatalogueHandler(deps)(req('POST'))).status,405)
 assert.equal((await createCustomerCatalogueHandler({...deps,load:async()=>{throw Error('SECRET')}})(req())).status,503)
})
test('featured view only loads configured products and photos and keeps the saved card order', async () => {
 const calls = []
 const picks = [
  {id:'r',product_id:'range',product_type:'range',image_url:'range.gif',highlighted:true,
   gif_preview:{source:'range.gif',url:'https://example.test/range-preview.webp'}},
  {id:'stale',product_id:'range',product_type:'range',image_url:'new.gif',
   gif_preview:{source:'old.gif',url:'https://example.test/old-preview.webp'}},
  ...images.map(im=>({id:im.id,product_id:'p',product_type:'corp_gift',image_url:im.file_url})),
 ]
 const records = {
  'products/p': {...product,is_new:true},
  'range_products/range': {design_name:'Featured Range design',gallery:['range.gif','new.gif']},
 }
 const db = {
  doc(path) {
   const [collection,id] = path.split('/')
   return { path, id, parent:{id:collection}, collection(name) {
    assert.equal(path,'products/p')
    assert.equal(name,'images')
    return { select: () => ({ where: (field,op,urls) => {
     assert.equal(field,'file_url')
     assert.equal(op,'in')
     calls.push(['images',urls])
     const selected = images.filter(im=>urls.includes(im.file_url))
      .map(im=>im.id==='generic'?{...im,visibility:'public'}:im)
     return {get:async()=>({docs:selected.map(im=>({data:()=>im}))})}
    } }) }
   } }
  },
  async getAll(...args) {
   const options = args.pop()
   assert.ok(options.fieldMask.includes('active'))
   assert.ok(options.fieldMask.includes('gallery'))
   calls.push(['product batch',args.map(ref=>ref.path)])
   return args.reverse().map(ref=>({ref,id:ref.id,data:()=>records[ref.path]}))
  },
 }
 const handler = createCustomerCatalogueHandler({
  ...context,
  load: () => assert.fail('Featured cards triggered a full catalogue or price lookup'),
  loadFeatured: async () => ({items:picks,manual_highlights:true}),
  loadFeaturedProducts: (...args) => loadFeaturedProducts(db,...args),
  loadRange: () => assert.fail('Featured cards triggered a separate Range lookup'),
 })
 const response = await handler(new Request('https://fictional.test/api/customer-catalogue?view=featured', {headers:{Authorization:'Bearer fictional'}}))
 const body = await response.json()
 assert.equal(response.headers.get('cache-control'),'private, no-store')
 assert.match(response.headers.get('server-timing'), /^auth;dur=\d+, profile;dur=\d+, customer;dur=\d+, selection;dur=\d+, products;dur=\d+, galleries;dur=\d+, projection;dur=\d+, json;dur=\d+, handler;dur=\d+$/)
 const denied = await handler(new Request('https://fictional.test/api/customer-catalogue?view=featured'))
 assert.equal(denied.status,401)
 assert.equal(denied.headers.has('server-timing'),false)
 assert.deepEqual(calls,[
  ['product batch',['products/p','range_products/range']],['images',images.map(im=>im.file_url)],
 ])
 assert.deepEqual(Object.keys(body),['featured'])
 assert.equal(body.featured.manual_highlights,true)
 assert.deepEqual(body.featured.items.map(x=>x.id),['r','stale','ours','generic'])
 assert.equal(body.featured.items[0].highlighted,true)
 assert.equal(body.featured.items[0].poster_url,'https://example.test/range-preview.webp')
 assert.equal(body.featured.items[1].poster_url,undefined)
 assert.equal(body.featured.items[2].resizable_image,undefined)
 assert.deepEqual(body.featured.items.at(-1),{
  id:'generic',product_type:'corp_gift',product_id:'p',image_url:images[3].file_url,name:product.name,is_new:true,resizable_image:true,
 })
 assert.doesNotMatch(JSON.stringify(body),/SECRET|markup|tiers|price_hkd/)
 assert.match(response.headers.get('cache-control'),/private, no-store/)
})
test('ERP history never trusts mirrored profile code and blocks arbitrary invoice ownership',async()=>{
 const urls=[];const deps={...context,SUPABASE_URL:'https://erp.test',SERVICE_KEY:'fictional',fetcher:async url=>{urls.push(url);return Response.json(url.includes('code=eq.')&&!url.includes('customer_code')?[{customer_code:'OTHER'}]:[])}}
 const history=await createCustomerOrderHistoryHandler(deps)(req('POST'));assert.equal(history.status,200);assert.match(urls[0],/customer_code=eq.OUR_CODE/);assert.doesNotMatch(urls[0],/ATTACK/)
 urls.length=0
 const lines=await createCustomerOrderHistoryHandler({...deps,fetcher:async url=>{urls.push(url);return Response.json([{code:'FOREIGN',status:'CONFIRMED',customer_code:'OTHER'}])}})(req('POST',{action:'lines',code:'FOREIGN'}))
 assert.equal(lines.status,404);assert.equal(urls.length,1)
 for(const customer of [null,{}, {erp_code:'SHARED',erp_code_shared:true}]){
  const result=await createCustomerOrderHistoryHandler({...deps,getCustomer:async()=>customer,fetcher:()=>assert.fail('Unlinked/shared must not query ERP')})(req('POST'))
  assert.equal(result.status,200);assert.deepEqual((await result.json()).rows,[])
 }
 const fail=await createCustomerOrderHistoryHandler({...deps,fetcher:async()=>new Response('private',{status:500})})(req('POST'));assert.equal(fail.status,503)
})
test('JES invoice detail reads lines only for the owner of an exact confirmed invoice',async()=>{
 const code='SI250900'
 const request=req('POST',{action:'lines',code})
 for(const [header,status] of [
  [{code,status:'VOID',customer_code:'OUR_CODE'},404],
  [{code,status:'DRAFT',customer_code:'OUR_CODE'},404],
  [{code,status:null,customer_code:'OUR_CODE'},404],
  [{code:'SI250901',status:'CONFIRMED',customer_code:'OUR_CODE'},404],
  [{code,status:' confirmed ',customer_code:'OUR_CODE'},200],
 ]){
  const urls=[]
  const deps={...context,SUPABASE_URL:'https://erp.test',SERVICE_KEY:'fictional',fetcher:async url=>{
   urls.push(url)
   const line=url.includes('erp_sales_invoice_line?')
   return Response.json(line?[{description:'Fictional historic item',qty:2,unit_price:4,amount:8}]:[header])
  }}
  const response=await createCustomerOrderHistoryHandler(deps)(request.clone())
  assert.equal(response.status,status)
  assert.equal(urls.length,status===200?2:1)
  assert.match(response.headers.get('cache-control'),/no-store/)
  if(status===200){
   const data=await response.json()
   assert.equal(data.header.code,code)
   assert.equal(Object.hasOwn(data.header,'customer_code'),false)
   assert.equal(data.lines[0].amount,8)
  }
 }
})
test('changed-field product save preserves gallery/publication updates and refuses same-field conflicts without modifying draft',()=>{
 const original={...product,active:true,name:'Original',status:'concept',video_url:'https://youtu.be/abcdef'}
 const baseline=productFormFields(original),draft={...baseline,name:'My draft'}
 const current={...original,active:false,heroImage:'New internal hero',prices_signature:'NEW',assembly_notes:'Updated by another operator'}
 assert.deepEqual(productFormPatch(baseline,draft,current),{name:'My draft'})
 assert.throws(()=>productFormPatch(baseline,draft,{...current,name:'Someone else'}),/draft has been kept/)
 assert.equal(draft.name,'My draft');assert.equal(current.heroImage,'New internal hero')
 assert.deepEqual(productFormPatch(baseline,draft,{...current,name:'My draft'}),{name:'My draft'})
 assert.throws(()=>productFormPatch(baseline,draft,null),/no longer exists/)
 assert.deepEqual(productFormPatch(baseline,baseline,current),{})
 assert.ok(!Object.hasOwn(productFormFields(original),'assembly_cost'))
})
test('pricing migration preserves exact settings, is idempotent and refuses divergent destinations',()=>{
 assert.deepEqual(pricingMigrationPlan({corp_markup_override:1.2345,pricing_group:'group-a',email:'preserved'}),{corp_markup_override:1.2345,pricing_group:'group-a'})
 assert.deepEqual(pricingMigrationPlan({}, {corp_markup_override:1.2345}),{})
 assert.throws(()=>pricingMigrationPlan({corp_markup_override:2},{corp_markup_override:3}),/Conflicting/)
})
test('linked lead communications update recent work and exclude quiet90; duplicate links and unrelated/private dates do not',()=>{
 const now=Date.parse('2026-11-12T00:00:00Z'),ago=d=>new Date(now-d*86400000).toISOString()
 const customers=[{id:'c',last_contacted:ago(120),linked_marketing_contact_ids:['lead','lead']}]
 const record={path:'marketing_contacts/lead/whatsapp_threads/one',date_range:[ago(2),ago(1)]}
 const records=[{path:'marketing_contacts/lead'},record,record,{path:'marketing_contacts/not-linked/email_threads/ignored',date_range:[ago(0),ago(0)]},{path:'marketing_contacts/lead/enquiries/note',channel:'Internal',date:ago(0)}]
 const rows=projectCustomerActivity(customers,records,now);assert.equal(rows[0].lastContactAt,ago(1));assert.equal(rows[0].historyState,'known');assert.equal(quietCustomerIds(rows,90,now).size,0)
 const missing=projectCustomerActivity(customers,[],now);assert.equal(missing[0].historyState,'partial');assert.equal(quietCustomerIds(missing,90,now).size,0)
 assert.equal(projectCustomerActivity(customers,[{path:'marketing_contacts/lead',lastOutreachAt:ago(3)}],now)[0].lastContactAt,ago(3))
})

test('paired gifts expose only reciprocal, visible versions and the signed-in buyer’s prices', async () => {
  const pair = {title:'Demo',ids:['set','solo'],labels:['With PU holder','Tracker only']}
  const base = { product:{ ...product,id:'set',category:'Tech',portal_group:pair },
    images:[{file_url:'set.jpg'}], price:{tiers:[{quantity:300,price_hkd:58},{quantity:1000,price_hkd:52}]} }
  const solo = { product:{ ...product,id:'solo',name:'Tracker only',category:'Tech',portal_group:pair },
    images:[{file_url:'solo.jpg'}], price:{tiers:[{quantity:200,price_hkd:40}],markup:5} }
  const handler = createCustomerCatalogueHandler({ ...context, load:async (_,uid)=>{
    assert.equal(uid,'buyer')
    return [solo,base]
  } })
  async function visit(id='') {
    const response = await handler(new Request('https://fictional.test/?view=products'+(id?'&id='+id:''),{headers:req().headers}))
    assert.equal(response.status,200)
    const {products} = await response.json()
    assert.doesNotMatch(JSON.stringify(products),/SECRET|markup|portal_group|prices_signature/)
    return products
  }
  const {versionCards} = await import('../src/domain/corporateGroup.js')
  const list = await visit()
  assert.deepEqual(versionCards(list,list).map(p=>p.id),['set'])
  assert.deepEqual(versionCards([list[0]],list).map(p=>p.id),['set'])
  const detail = await visit('solo')
  assert.deepEqual(detail.map(p=>p.id),['solo'])
  assert.deepEqual(detail[0].versions.map(v=>[v.id,v.price_hkd,v.quantity]),[['set',52,1000],['solo',40,200]])
  assert.equal(detail[0].heroImage,'solo.jpg')
  solo.price.tiers = []
  assert.equal((await visit('set'))[0].versions[1].price_hkd,null)
  solo.images[0].branded_for_customer_id = 'other'
  assert.equal((await visit('set'))[0].versions,undefined)
  solo.images[0].branded_for_customer_id = 'ours'
  solo.product.portal_group = { ...pair,labels:['With PU holder','Different'] }
  assert.ok((await visit()).every(p=>!p.versions))
  solo.product.portal_group = pair
  solo.product.active = false
  assert.deepEqual(await visit('solo'),[])
  assert.equal((await visit('set'))[0].versions,undefined)
})

test('eight ordered versions share one card and reject unsafe or stale group metadata',async()=>{
  const {attachVersions,validGroup,versionCards}=await import('../src/domain/corporateGroup.js')
  const ids=Array.from({length:8},(_,i)=>'gift-'+i)
  const group={title:'Gift',ids,labels:ids.map((_,i)=>'Version '+i)}
  assert.equal(validGroup(group,ids[7]),true)
  for(const bad of [
    {ids:[...ids,'extra'],labels:[...group.labels,'Extra']},
    {ids:[...ids.slice(0,-1),'bad/id']}, {ids:[...ids.slice(0,-1),ids[0]]},
    {labels:[...group.labels.slice(0,-1),' VERSION 0 ']}, {title:' '},
  ]) assert.equal(validGroup({...group,...bad},ids[0]),false)
  const groups=new Map(ids.map(id=>[id,group]))
  const products=ids.map(id=>({id,name:id,category:'Demo',heroImage:id+'.png',tiers:[]})).reverse()
  products[0].options=[{tiers:[{quantity:200,price_hkd:55}]},{tiers:[{quantity:100,price_hkd:42}]}]
  attachVersions(products,groups,true)
  assert.deepEqual(versionCards(products,products).map(p=>p.id),[ids[0]])
  assert.deepEqual(products[0].versions.map(v=>v.id),ids)
  assert.equal(products[0].versions[7].price_hkd,42)
  const fresh=products.map(({id,heroImage,category,tiers})=>({id,heroImage,category,tiers}))
  fresh[0].category='Other'
  attachVersions(fresh,groups,true)
  assert.equal(versionCards(fresh,fresh).length,8)
})

test('lead previews follow the exact approved photo, never a product position or hidden asset', async () => {
 const data = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
 const card = (id, image_url, product_type='corp_gift') => ({id,product_type,product_id:'p',image_url})
 const cards = [card('main','photo.jpg'),card('vid','globe.video.jpg'),card('r','range.jpg','range'),card('four','more.jpg')]
 const hidden = card('hidden','unavailable.jpg')
 const photos = [...cards,hidden].map(it=>({file_url:it.image_url,visibility:'public'}))
 photos.at(-1).visibility='internal'
 const view = async (previews, items=cards, sensitive=true) => {
  const handler=createCustomerCatalogueHandler({
   ...context,getCustomer:async()=>({sensitive}),
   loadFeatured:async()=>({items,lead_previews:previews}),
   loadFeaturedProducts:async()=>({corporateProducts:[{...product,images:photos}],
     rangeProducts:new Map([['p',{id:'p',gallery:[{url:'range.jpg'}],variants:[]}]])}),
  })
  const response=await handler(new Request('https://fictional.test/?view=featured',{headers:{Authorization:'Bearer fictional'}}))
  assert.equal(response.status,200)
  assert.match(response.headers.get('cache-control'),/no-store/)
  const payload=await response.json()
  assert.doesNotMatch(JSON.stringify(payload),/lead_previews|SECRET|unavailable/)
  return payload.featured.items
 }
 const previews=cards.map(it=>({...it,data,internal:'SECRET'}))
 assert.deepEqual((await view(previews)).map(it=>it.card_preview),[data,data,data,undefined])
 const wrong=previews.slice(0,3).map((it,i)=>({...it,...[{product_id:'other'},{image_url:'old.jpg'},{product_type:'corp_gift'}][i]}))
 assert.ok((await view(wrong)).every(it=>!it.card_preview))
 for(const invalid of ['https://example.test/private.jpg','data:image/svg+xml;base64,UklGR',data.replace('XRUJQ','AAAAA'), data+'A'.repeat(32770)]){
  assert.equal((await view([{...cards[0],data:invalid}]))[0].card_preview,undefined)
 }
 photos[0].branded_for_customer_id='other'
 photos[1].visibility='private'
 const restricted=[{...hidden,data},...previews.slice(0,2)]
 const items=[hidden,...cards]
 assert.deepEqual((await view(restricted,items)).map(it=>it.id),['vid','r','four'])
 assert.ok((await view(restricted,items,false)).every(it=>!it.card_preview))
})

test('legacy homepage originals use the same-origin download only after gallery checks', async t => {
  const { initializeApp, deleteApp } = await import('firebase/app')
  const { getStorage } = await import('firebase/storage')
  const { prepareThumbnail } = await import('../src/homepageThumbnail.js')
  const app = initializeApp({ projectId:'demo-preview', storageBucket:'demo-preview.appspot.com' }, 'demo-preview')
  t.after(() => deleteApp(app))
  const storage = getStorage(app)
  const item = {
    product_type:'range', product_id:'p1',
    image_url:'https://firebasestorage.googleapis.com/v0/b/demo-preview.appspot.com/o/range_products%2Fp1%2Fglass.video.jpg?alt=media&token=fictional',
  }
  const calls = []
  let response = new Response('missing', {status:404})
  t.mock.method(globalThis,'fetch',async (path,options) => {
    calls.push(path)
    assert.equal(options.credentials,'omit')
    assert.equal(options.redirect,'error')
    return response
  })
  const missing = async ref => {
    assert.equal(ref.fullPath,'range_products/p1/glass.video.jpg.home.webp')
    throw Object.assign(Error('missing'),{code:'storage/object-not-found'})
  }
  for (const source of [{...item,product_id:'p2'}, {...item,product_type:'corp_gift'},
    {...item,image_url:item.image_url.replace('demo-preview','other')},
    {...item,image_url:item.image_url.replace('glass.video.jpg','quote.pdf')}]) {
    assert.equal(await prepareThumbnail(storage,source,missing),null)
  }
  const denied = async () => { throw Object.assign(Error('denied'),{code:'storage/unauthorized'}) }
  assert.equal(await prepareThumbnail(storage,item,denied),null)
  assert.equal(calls.length,0)
  assert.equal(await prepareThumbnail(storage,item,missing),null)
  assert.equal(calls.length,1)
  const url = new URL(calls[0],'https://fictional.test')
  assert.equal(url.origin+url.pathname,'https://fictional.test/api/download-image')
  assert.equal(url.searchParams.get('url'),item.image_url)
  response = new Response('oversize',{headers:{'Content-Length':String(21*1024*1024)}})
  assert.equal(await prepareThumbnail(storage,item,missing),null)
  assert.equal(response.bodyUsed,false)
  response = new Response('fictional JPEG')
  const prev=globalThis.createImageBitmap
  t.after(()=>{ if(prev)globalThis.createImageBitmap=prev;else delete globalThis.createImageBitmap })
  globalThis.createImageBitmap=async blob=>{
    assert.equal(await blob.text(),'fictional JPEG')
    throw Error('Reached decoder')
  }
  await assert.rejects(prepareThumbnail(storage,item,missing),/Reached decoder/)
})
