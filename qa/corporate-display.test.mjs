import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogueCards, coverFor, displayGroups, displayPlan } from '../src/domain/corporateDisplay.js'
import { giftDirectory, categoryChoice } from '../src/domain/giftCategories.js'
import { versionCards } from '../src/domain/corporateGroup.js'
import { createCustomerCatalogueHandler, loadCorporateCatalogue } from '../netlify/functions/lib/customerCatalogue.js'

const group = { title:'Wallet', ids:['fabric','rock','plain'], labels:['Fabric','Fine Rock','Plain'] }
const variants = group.ids.map(id=>({id,name:'Wallet '+id,category:'Tech',portal_group:group}))
const plan = displayPlan({ order:['last',...group.ids], pinned:group.ids, covers:['rock'] })
const single = id => ({id,category:'Tech',name:id})
const ids = items => items.map(p=>p.id)

async function visit(products, display=plan, detail='', sensitive=false) {
  const gallery = []
  const docs = products.map(p=>({
    id:p.id, exists:true, data:()=>p,
    ref:{collection:()=>({select:()=>({get:async()=>{
      gallery.push(p.id)
      return {docs:[{id:'image',data:()=>({file_url:p.id+'.jpg',visibility:p.private ? 'internal':'public',branded_for_customer_id:p.brand || ''})}]}
    }})})},
  }))
  const db = { collection:()=>({get:async()=>({docs})}),
    doc:path=>({get:async()=>docs.find(d=>d.id===path.slice(9))}), getAll:(...refs)=>Promise.all(refs.map(r=>r.get())) }
  const handler = createCustomerCatalogueHandler({
    verifyToken:async()=>({uid:'buyer'}), getProfile:async()=>({role:'customer',status:'approved',customer_id:'ours',sensitive}),
    getCustomer:async()=>({sensitive}), loadDisplay:async()=>display,
    load:(...args)=>loadCorporateCatalogue(db,...args),
  })
  const response = await handler(new Request('https://example.test/?view=products'+(detail?'&id='+detail:''),{headers:{Authorization:'Bearer fictional'}}))
  assert.equal(response.status,200)
  const data = await response.json()
  assert.doesNotMatch(JSON.stringify(data),/pinned|covers|position|portal_group|revision|SECRET/)
  return {...data,gallery,cards:versionCards(data.products,data.products)}
}

test('Pinned group leads both lists, distinct cover and version order, new cards after pins',async()=>{
  const rows = [single('last'),single('new'),...variants,{...single('newest'),createdAt:{toMillis:()=>123}}]
  const staff = catalogueCards([rows.at(-1),...rows.slice(0,-1)],plan)
  assert.deepEqual(staff.map(c=>c.rows[0].product.id),['fabric','newest','new','last'])
  assert.equal(coverFor(variants,plan).id,'rock')
  const {cards,ordered} = await visit(rows)
  assert.equal(ordered,true)
  assert.deepEqual(ids(cards),['rock','newest','new','last'])
  assert.deepEqual(ids(cards[0].versions),group.ids)
  assert.equal(cards[0].heroImage,'rock.jpg')
  assert.deepEqual(ids(versionCards([cards[3],cards[0]],cards)),['last','rock'])
})
test('One hidden version retains its staff link and is absent from buyer galleries, list and details',async()=>{
  const rows = variants.map(p=>p.id==='rock' ? {...p,active:false,name:'SECRET'} : p)
  assert.equal(catalogueCards(rows,plan)[0].rows.length,3)
  assert.equal(coverFor(rows,plan).id,'fabric')
  for (const detail of ['','plain','rock']) {
    const page = await visit(rows,plan,detail)
    assert.doesNotMatch(JSON.stringify(page),/rock|Fine Rock/i)
    if (detail==='rock') assert.deepEqual(page.products,[])
    else assert.deepEqual(ids(page.products[0].versions),['fabric','plain'])
  }
})
test('A wallet pair with only Fine Rock visible remains one card and never exposes Fabric',async()=>{
  const pair = {...group,ids:group.ids.slice(0,2),labels:group.labels.slice(0,2)}
  const rows = variants.slice(0,2).map(p=>({...p,portal_group:pair,active:p.id==='rock'}))
  const staff = catalogueCards(rows,plan)
  assert.equal(staff.length,1)
  assert.equal(staff[0].rows.length,2)
  assert.equal(coverFor(rows,plan).id,'rock')
  const page = await visit(rows)
  assert.deepEqual(ids(page.cards),['rock'])
  assert.doesNotMatch(JSON.stringify(page),/fabric|versions/i)
  assert.deepEqual((await visit(rows.map(p=>({...p,active:false})))).products,[])
})
test('No sorting metadata before first save, broken groups split and private covers cannot leak',async()=>{
  assert.equal((await visit(variants,null)).ordered,undefined)
  const rows = variants.map(p=>p.id==='rock'?{...p,private:true}:p)
  const page = await visit(rows)
  assert.equal(page.cards[0].id,'fabric')
  assert.doesNotMatch(JSON.stringify((await visit(rows,plan,'',true)).products),/rock.jpg|cover_id/)
  for (const broken of [variants.slice(1),[{...variants[0],category:'Other'},...variants.slice(1)]]) {
    assert.equal(catalogueCards(broken,plan).length,broken.length)
    assert.equal((await visit(broken)).cards.length,broken.length)
  }
})

test('department order and cover are independent and use only the current buyer projection',async()=>{
  const rows = [single('Desk A'),single('Desk B'),single('Trophy'),single('Desk C')]
  rows.forEach(p=>{p.id=p.id.replace(' ','')})
  const categories = {desk:{order:['DeskA','DeskB'],pinned:['DeskB'],photo:{productId:'DeskA',imageId:'image'}}}
  const result = await visit(rows,{...plan,categories})
  assert.deepEqual(result.giftLayout,{desk:{order:['DeskB','DeskC','DeskA'],photo:'DeskA.jpg'}})
  assert.deepEqual(ids(result.cards),ids((await visit(rows,plan)).cards))
  const hidden = await visit([{...rows[0],private:true},...rows.slice(1)],{...plan,categories},'',true)
  assert.equal(hidden.giftLayout.desk.photo,undefined)
  assert.deepEqual(hidden.giftLayout.desk.order,['DeskB','DeskC'])
  const moved = await visit(rows,{...plan,categories:{awards:categories.desk}})
  assert.equal(moved.giftLayout.awards.photo,undefined)
  assert.equal((await visit(rows,{...plan,categories},'DeskB')).giftLayout,undefined)
})

test('branded primary, optional unbranded fallback and automatic cover resolve per buyer',async()=>{
  const rows = [single('DeskFirst'),{...single('DeskLogo'),brand:'other'},single('DeskBackup')]
  const photo = {productId:'DeskLogo',imageId:'image'}
  const fallback = 'DeskBackup/image'
  const display = {categories:{desk:{order:[],pinned:[],photo,fallback}}}
  const photos = res=>giftDirectory(res.cards,res.giftLayout).categories[0].photos
  const regular = await visit(rows,display)
  assert.deepEqual(photos(regular).slice(0,2),['DeskLogo.jpg','DeskBackup.jpg'])
  const sensitive = await visit(rows,display,'',true)
  assert.equal(photos(sensitive)[0],'DeskBackup.jpg')
  assert.doesNotMatch(JSON.stringify(sensitive.products)+JSON.stringify(sensitive.giftLayout),/DeskLogo.jpg|other/)
  const own = await visit([rows[0],{...rows[1],brand:'ours'},rows[2]],display,'',true)
  assert.equal(photos(own)[0],'DeskLogo.jpg')
  const auto = await visit(rows,{categories:{desk:{photo}}},'',true)
  assert.equal(photos(auto)[0],'DeskFirst.jpg')
  assert.deepEqual(auto.gallery,sensitive.gallery)
  for(const changed of [{brand:'ours'},{private:true},{active:false},{name:'Trophy' }]){
    const result=await visit([rows[0],rows[1],{...rows[2],...changed}],display,'',true)
    assert.equal(result.giftLayout?.desk,undefined)
    assert.equal(photos(result)[0],'DeskFirst.jpg')
  }
  assert.equal(photos(await visit([rows[0],rows[2]],display))[0],'DeskBackup.jpg')
  assert.equal(photos(await visit([rows[0]],display))[0],'DeskFirst.jpg')
})

test('the merged Tech category keeps its own cover and order, subject to buyer image permissions', async()=>{
  const products=[
    {id:'kit',name:'Electric Precision Screwdriver Set',category:'Tech Accessories'},
    {id:'wallet',name:'MagSafe Wallet Stand',category:'Accessories',brand:'another'},
    {id:'fan',name:'Mini Ice Cooling Fan',category:'Tech Accessories'},
  ]
  const display={categories:{
    tech:{order:['wallet','fan'],pinned:['fan'],photo:{productId:'wallet',imageId:'image'},fallback:'fan/image'},
    other:{order:[],pinned:[],photo:{productId:'kit',imageId:'image'}},
  }}
  const groups=displayGroups(catalogueCards(products,plan))
  assert.deepEqual(groups.map(g=>[g.label,g.cards.length]),[['Tech Accessories',3]])
  for (const sensitive of [false,true]) {
    const {cards,giftLayout}=await visit(products,display,'',sensitive)
    const categories=giftDirectory(cards,giftLayout).categories
    assert.deepEqual(categories.map(g=>g.label),['Tech Accessories'])
    assert.equal(categories[0].photos[0],sensitive?'fan.jpg':'wallet.jpg')
    assert.deepEqual(categories[0].order,sensitive?['fan','kit']:['fan','kit','wallet'])
  }
})

test('Display order uses the surviving visible product when a grouped card has one visible version', async()=>{
  const rows=variants.map((v,i)=>({...v,name:'Coffee Mug',category:'Dining & Kitchen',
    active:i===1,portal_group:{...group,title:'Whisky Glass'}}))
  const cards=catalogueCards(rows,plan)
  const buyer=await visit(rows)
  assert.deepEqual(displayGroups(cards).map(g=>g.id),['dining'])
  assert.deepEqual(giftDirectory(buyer.cards).categories.map(g=>g.id),['dining'])
  cards[0].rows[0].active=true
  assert.deepEqual(displayGroups(cards).map(g=>g.id),['glass'])
  cards[0].rows.forEach(r=>{r.active=false})
  assert.deepEqual(displayGroups(cards),[])
})

test('manual and new categories override keywords without publishing empty or private groups',async()=>{
  const custom = 'Client Events'
  const key = categoryChoice(custom).id
  const items = [
    {id:'a',name:'MagSafe Wallet',category:'Tech Accessories',gift_category:custom,brand:'another'},
    {id:'b',name:'Wine Glass',category:'Dining & Kitchen',gift_category:'Travel & Bags'},
    {id:'c',name:'Bluetooth tracker',category:'Accessories',gift_category:'Internal only',active:false},
  ]
  const saved = {categories:{[key]:{order:['a'],pinned:[],photo:{productId:'a',imageId:'image'}}}}
  const admin=displayGroups(catalogueCards(items,plan)).map(g=>g.label)
  assert.deepEqual(admin,['Travel & Bags',custom])
  const buyer = await visit(items,saved)
  const dir = giftDirectory(buyer.cards,buyer.giftLayout)
  assert.deepEqual(dir.categories.map(g=>g.label),admin)
  assert.deepEqual(dir.categories[1].order,['a'])
  assert.equal(dir.categories[1].photos[0],'a.jpg')
  assert(!JSON.stringify(buyer).includes('Internal only'))
  const sensitive = await visit(items,saved,'',true)
  assert(!sensitive.giftLayout?.[key])
  assert.deepEqual(giftDirectory(sensitive.cards.filter(p=>p.heroImage)).categories.map(g=>g.label),['Travel & Bags'])
})
