// RBAC rules test (V8.14 flat-staff model) — proves that a `staff` account is
// granted EXACTLY the collections its users/{uid}.modules[] list implies, is
// denied everything else, cannot self-escalate, and that admin + customer are
// unchanged. Covers both firestore.rules and storage.rules. Needs a real JRE
// on PATH (the macOS /usr/bin/java stub is not enough) and the test deps in a
// scratch dir, then:
//
//   npm i @firebase/rules-unit-testing firebase   # in a scratch dir
//   npx firebase-tools emulators:exec --only firestore,storage \
//     --project crystocraft-rbac-test "node qa/rbac-rules.test.mjs"
//
// (run from a dir whose firebase.json points firestore.rules / storage.rules
// at this repo's files). Deliberately not a project dependency — same posture
// as qa/eslint.no-undef.mjs.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {
  initializeTestEnvironment, assertSucceeds, assertFails,
} from '@firebase/rules-unit-testing'
import {
  doc, getDoc, getDocs, collection, collectionGroup, setDoc, deleteDoc, deleteField, updateDoc, serverTimestamp, writeBatch,
} from 'firebase/firestore'
import { ref as storageRef, uploadString } from 'firebase/storage'
import { loadGiftChoices, saveGiftProduct, loadCategoryCard } from '../src/corporateCategorySave.js'
import { productFormFields } from '../src/productFormFields.js'
import { categoryChoice, withCustomLayouts } from '../src/domain/giftCategories.js'
import { saveDisplay } from '../src/corporateDisplaySave.js'
import { publishRangeCosting, setRangeCostingHold } from '../src/rangePersistence.js'

const PROJECT = process.env.FIREBASE_TEST_PROJECT || 'crystocraft-rbac-test'
let pass = 0, fail = 0
const ok = (label, p) => p.then(() => { pass++; console.log('ok   ' + label) })
  .catch(e => { fail++; console.log('FAIL ' + label + '  — ' + (e?.message || e)) })

const env = await initializeTestEnvironment({
  projectId: PROJECT,
  firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  storage: { rules: readFileSync(new URL('../storage.rules', import.meta.url), 'utf8') },
})

// The two live staff shapes we actually migrated (2026-09-02):
//   supply  = pack5@uart.com.hk    (ex-production, minus erp/pricing)
//   broad   = 2647939198@qq.com    (ex-sales + full catalogue + pricing + supply)
const SUPPLY_MODS = ['dashboard', 'supply', 'products', 'figurine', 'swatch', 'catalogues']
const BROAD_MODS = ['dashboard', 'products', 'figurine', 'swatch', 'catalogues', 'pricing',
  'customers', 'quotes', 'marketing', 'portal', 'shipping', 'invoices', 'credit_notes', 'supply']

await env.withSecurityRulesDisabled(async ctx => {
  const d = ctx.firestore()
  await setDoc(doc(d, 'users/admin1'),   { role: 'admin' })
  await setDoc(doc(d, 'users/supply1'),  { role: 'staff', status: 'approved', modules: SUPPLY_MODS })
  await setDoc(doc(d, 'users/broad1'),   { role: 'staff', status: 'approved', modules: BROAD_MODS })
  await setDoc(doc(d, 'users/none1'),    { role: 'staff', status: 'approved', modules: [] })
  await setDoc(doc(d, 'users/cust1'),    { role: 'customer', status: 'approved', customer_id: 'c1' })

  await setDoc(doc(d, 'customers/c1'),   { company_name: 'ACME', sensitive: false })
  await setDoc(doc(d, 'products/p1'),    { name: 'Widget' })
  await setDoc(doc(d, 'products/p1/images/i1'), { branded_for_customer_id: '' })
  await setDoc(doc(d, 'products/p1/pricing_tiers/t0'), { price: 1 })
  await setDoc(doc(d, 'products/p1/customer_prices/cust1'), { price: 1 })
  await setDoc(doc(d, 'range_products/rp1'), { name: 'Crystal Bear' })
  await setDoc(doc(d, 'range_products/costing-hold'), {
    design_no: '9980', format_code: '001', active: true, variants: [{ ws_price_usd: 12 }],
  })
  await setDoc(doc(d, 'range_products/legacy-b0016'), {
    design_no: '0016', format_code: '000', active: false, status: 'concept',
    variants: [{ ws_price_usd: null }],
  })
  await setDoc(doc(d, 'suppliers/s1'),   { name: 'Foundry' })
  await setDoc(doc(d, 'sourcing_captures/sc1'), { captured_by_uid: 'supply1', status: 'needs_review' })
  await setDoc(doc(d, 'purchase_orders/po1'), { supplier_id: 's1' })
  await setDoc(doc(d, 'range_components/rc1'), { code: 'RC1' })
  await setDoc(doc(d, 'crystals/x1'),    { colour: 'red' })
  await setDoc(doc(d, 'b2c_stock/b1'),   { category: 'gift' })
  await setDoc(doc(d, 'catalogues/cat1'), { title: 'C' })
  await setDoc(doc(d, 'client_quotes/q1'), { customer_name: 'ACME' })
  await setDoc(doc(d, 'orders/o1'),      { customer_id: 'c1' })
  await setDoc(doc(d, 'credit_notes/cn1'), { amount: 1 })
  await setDoc(doc(d, 'uc_invoices/ui1'), { uc_no: 'UC1' })
  await setDoc(doc(d, 'marketing_contacts/m1'), { email: 'x@y.z' })
  await setDoc(doc(d, 'whatsapp_archive_inbox/archive1'), {
    file: 'WhatsApp Chat - Mandy.zip', archive_key: 'business:WhatsApp Chat - Mandy.zip',
    account: 'business', suggested_name: 'Mandy', message_count: 18, status: 'pending',
  })
  await setDoc(doc(d, 'woo_cache/orders'), { rows: [] })
  await setDoc(doc(d, 'seo_batches/b1'), { status: 'draft' })
  await setDoc(doc(d, 'portal_invitations/inv1'), { email: 'x@y.z' })
  await setDoc(doc(d, 'counters/pu_26'), { seq: 1 })
  await setDoc(doc(d, 'counters/so_26'), { seq: 1 })
  await setDoc(doc(d, 'settings/pricing_groups'), { groups: [] })
  await setDoc(doc(d, 'settings/quote_branding'), { stamp: '' })
  await setDoc(doc(d, 'crystal_swatch_notes/n1'), { note: 'x' })
})

await env.withSecurityRulesDisabled(async ctx => {
  const s = ctx.storage()
  await uploadString(storageRef(s, 'products/p1/a.png'), 'x')
  await uploadString(storageRef(s, 'suppliers/s1/a.png'), 'x')
  await uploadString(storageRef(s, 'range_products/rp1/a.png'), 'x')
  await uploadString(storageRef(s, 'customers/c1/a.png'), 'x')
  await uploadString(storageRef(s, 'client_quotes/a.png'), 'x')
  await uploadString(storageRef(s, 'daily_draft_images/a.png'), 'x')
})

const admin  = env.authenticatedContext('admin1').firestore()
const supply = env.authenticatedContext('supply1').firestore()
const broad  = env.authenticatedContext('broad1').firestore()
const none   = env.authenticatedContext('none1').firestore()
const cust   = env.authenticatedContext('cust1').firestore()
const supplyS = env.authenticatedContext('supply1').storage()
const broadS  = env.authenticatedContext('broad1').storage()

await ok('buyer enquiries require the checked submission service', assertFails(setDoc(doc(cust, 'enquiries/unchecked'), {uid:'cust1', items:[]})))

// ---- admin: unchanged, sees everything ------------------------------------
await ok('admin read customers',       assertSucceeds(getDoc(doc(admin, 'customers/c1'))))
await ok('admin write settings/pricing_groups', assertSucceeds(setDoc(doc(admin, 'settings/pricing_groups'), { groups: [1] })))
await ok('admin create marketing backup', assertSucceeds(setDoc(doc(admin, 'product_marketing_history/run_p1'), { product_id: 'p1', previous_description: 'Old copy' })))
await ok('admin read marketing backup', assertSucceeds(getDoc(doc(admin, 'product_marketing_history/run_p1'))))
await ok('admin DENIED overwrite marketing backup', assertFails(setDoc(doc(admin, 'product_marketing_history/run_p1'), { previous_description: 'Changed' })))

const cardPath = 'catalogue_display/corporate'
const cardPlan = { order:['a','b'], pinned:['a'], covers:['b'], revision:1 }
await ok('admin sets display order', assertSucceeds(setDoc(doc(admin,cardPath),cardPlan)))
await ok('stale display revision rejected', assertFails(setDoc(doc(admin,cardPath),cardPlan)))
await ok('reject unknown pins', assertFails(updateDoc(doc(admin,cardPath),{revision:2,pinned:['c']})))
await ok('reject duplicate IDs', assertFails(updateDoc(doc(admin,cardPath),{revision:2,order:['a','a','b']})))
await ok('staff reads order', assertSucceeds(getDoc(doc(supply,cardPath))))
await ok('staff cannot sort', assertFails(updateDoc(doc(supply,cardPath),{revision:2})))
await ok('customer cannot read raw IDs', assertFails(getDoc(doc(cust,cardPath))))
await ok('admin reorders', assertSucceeds(updateDoc(doc(admin,cardPath),{revision:2,order:['b','a']})))

const walletGroup = { title:'Wallet', ids:['fabric','rock'], labels:['Fabric','Rock'] }
const wallets = walletGroup.ids.map(id=>({id,name:id,category:'Accessories',active:true,portal_group:walletGroup}))
for (const {id,...data} of wallets) await setDoc(doc(admin,'products',id),data)
const layout = [{pinned:true,cover:'rock',rows:wallets.map(product=>({product,active:product.id==='rock'}))}]
await ok('save linked visibility and order together', assertSucceeds(saveDisplay(admin,layout,2)))
await ok('preserves original grouping and hides only Fabric', (async()=>{
  const {id,...old} = wallets[0]
  assert.deepEqual((await getDoc(doc(admin,'products',id))).data(),{...old,active:false})
  assert.equal((await getDoc(doc(admin,'products','rock'))).data().active,true)
  assert.deepEqual((await getDoc(doc(admin,cardPath))).data(),{revision:3,order:['fabric','rock'],pinned:['fabric','rock'],covers:['rock']})
})())
await ok('reject stale display editor',assert.rejects(saveDisplay(admin,layout,2),/order changed/))
await ok('reject stale visibility and preserve order',assert.rejects(saveDisplay(admin,layout,3),/version changed/))
await ok('customer cannot update order',assertFails(updateDoc(doc(cust,cardPath),{revision:4})))
const sample={id:'demo',name:'Wine glass',category:'Dining & Kitchen',active:true}
const demoCards=[{rows:[{product:sample,active:true}]}]
const categoryLayout={order:['demo'],pinned:['demo'],photo:{productId:'demo',imageId:'front'}}
await setDoc(doc(admin,'products/demo'),sample)
const demoPhoto=doc(admin,'products/demo/images/front')
await setDoc(demoPhoto,{visibility:'public',file_url:'front.jpg'})
await ok('save category and cover without changing global order',assertSucceeds(saveDisplay(admin,demoCards,3,{glass:categoryLayout},false)))
const afterCover=(await getDoc(doc(admin,cardPath))).data()
assert.deepEqual(afterCover.order,['fabric','rock'])
assert.deepEqual(afterCover.categories.glass,categoryLayout)
await ok('stale category save blocked',assert.rejects(saveDisplay(admin,demoCards,3,{glass:categoryLayout},false),/order changed/))
await ok('legacy writes cannot drop categories',assertFails(setDoc(doc(admin,cardPath),{...cardPlan,revision:5})))
const editCategories=(db,glass)=>updateDoc(doc(db,cardPath),{categories:{glass},revision:5})
await ok('customer cannot choose covers',assertFails(editCategories(cust,categoryLayout)))
await ok('staff cannot choose covers',assertFails(editCategories(supply,categoryLayout)))
await ok('reject external URL',assertFails(editCategories(admin,{...categoryLayout,photo:'https://example.test'})))
const spare=doc(admin,'products/demo/images/spare')
const fallbackLayout={...categoryLayout,fallback:'demo/spare'}
await ok('reject fallback URL',assertFails(editCategories(admin,{...categoryLayout,fallback:'https://example.test'})))
await ok('reject path traversal in fallback',assertFails(editCategories(admin,{...categoryLayout,fallback:'demo/../private'})))
await ok('reject malformed fallback',assertFails(editCategories(admin,{...categoryLayout,fallback:categoryLayout.photo})))
await ok('reject fallback without a primary',assertFails(editCategories(admin,{...fallbackLayout,photo:null})))
await ok('customer cannot set fallback',assertFails(editCategories(cust,fallbackLayout)))
await ok('staff cannot set fallback',assertFails(editCategories(supply,fallbackLayout)))
await setDoc(spare,{visibility:'public',file_url:'spare.jpg',branded_for_customer_id:'other'})
await ok('reject newly branded fallback without changing primary',assert.rejects(saveDisplay(admin,demoCards,4,{glass:fallbackLayout},false),/unbranded/))
assert.deepEqual((await getDoc(doc(admin,cardPath))).data(),afterCover)
await ok('reject unexpected keys',assertFails(editCategories(admin,{...categoryLayout,internal:true})))
await ok('reject invalid category pins',assertFails(editCategories(admin,{...categoryLayout,pinned:['outside']})))
await ok('reject repeated IDs',assertFails(editCategories(admin,{...categoryLayout,order:['demo','demo']})))
await ok('save default preserving category overrides',assertSucceeds(saveDisplay(admin,demoCards,4)))
assert.deepEqual((await getDoc(doc(admin,cardPath))).data().categories.glass,categoryLayout)
await updateDoc(demoPhoto,{visibility:'internal'})
await ok('recheck selected photo in transaction',assert.rejects(saveDisplay(admin,demoCards,5,{dining:categoryLayout},false),/no longer available/))
const allScopes=Object.fromEntries(['glass','tech','dining','travel','desk','awards','accessories','sport','games','other'].map(key=>[key,fallbackLayout]))
await ok('all categories fit in one rules evaluation',assertSucceeds(updateDoc(doc(admin,cardPath),{categories:allScopes,revision:6})))
await updateDoc(spare,{branded_for_customer_id:''})
await ok('clear fallback to Automatic',assertSucceeds(saveDisplay(admin,demoCards,6,{glass:{...categoryLayout,fallback:null}},false)))
assert.deepEqual((await getDoc(doc(admin,cardPath))).data().categories.glass,categoryLayout)
await ok('choose an unbranded fallback',assertSucceeds(saveDisplay(admin,demoCards,7,{glass:fallbackLayout},false)))
const restored=(await getDoc(doc(admin,cardPath))).data()
assert.deepEqual(restored.categories.glass,fallbackLayout)
assert.deepEqual(restored.order,['demo']) // default order saved at revision 5
const choice = categoryChoice('Business Travel')
const customPath = cardPath+'/custom/'+choice.id
const input = {choice,register:true,payload:productFormFields({name:'Fictional Wine Glass'})}
await ok('staff cannot register a category',assertFails(saveGiftProduct(supply,input)))
await ok('buyer cannot see custom layouts',assertFails(getDoc(doc(cust,customPath))))
await ok('buyer cannot add a category',assertFails(setDoc(doc(cust,customPath),{label:choice.label})))
await ok('unknown category cannot be assigned',assertFails(updateDoc(doc(admin,'products/demo'),{gift_category:'Unknown'})))
const created = await saveGiftProduct(admin,input)
const createdRef = doc(admin,'products',created)
const product = (await getDoc(createdRef)).data()
assert.equal(product.gift_category,choice.label)
assert.deepEqual(await loadGiftChoices(supply),[choice])
await ok('staff can assign an existing category',assertSucceeds(updateDoc(doc(supply,'products/demo'),{gift_category:choice.label})))
await ok('custom cover requires parent revision',assertFails(updateDoc(doc(admin,customPath),{layout:categoryLayout})))
await updateDoc(demoPhoto,{visibility:'public'})
const customRows = [{rows:[{product:{...sample,gift_category:choice.label},active:true}]}]
await ok('custom layout saves with all default category covers',assertSucceeds(saveDisplay(admin,customRows,8,{[choice.id]:fallbackLayout},false)))
const customSnapshot = (await getDoc(doc(admin,customPath)))
const displayData = (await getDoc(doc(admin,cardPath))).data()
assert.equal(displayData.custom_layouts,true)
assert.deepEqual(withCustomLayouts(displayData,[customSnapshot]).categories[choice.id],fallbackLayout)
await ok('custom ordering rejects a stale draft',assert.rejects(saveDisplay(admin,customRows,8,{[choice.id]:categoryLayout},false),/order changed/))
await ok('legacy editor cannot drop custom layouts',assertFails(updateDoc(doc(admin,cardPath),{revision:10,custom_layouts:deleteField()})))
const grouped = (await getDoc(doc(admin,'products/rock'))).data()
const editCard = await loadCategoryCard(admin,'rock',grouped)
const edit = {id:'rock',card:editCard,baseline:productFormFields(grouped),payload:productFormFields(grouped),choice}
await ok('assign both versions without breaking group links',assertSucceeds(saveGiftProduct(admin,edit)))
for(const {id} of wallets){
  const record=(await getDoc(doc(admin,'products',id))).data()
  assert.equal(record.gift_category,choice.label)
  assert.deepEqual(record.portal_group,walletGroup)
  assert.equal(record.category,'Accessories')
}
await ok('reject stale category change on peer',assert.rejects(saveGiftProduct(admin,{...edit,choice:categoryChoice('Tech Accessories')}),/draft has been kept/))
await deleteDoc(createdRef)
await deleteDoc(spare)
await deleteDoc(demoPhoto)
await deleteDoc(doc(admin,'products/demo'))
for (const {id} of wallets) await deleteDoc(doc(admin,'products',id))

// ---- staff(supply) ALLOWED — supply + catalogue keys --------------------
await ok('supply read products',        assertSucceeds(getDoc(doc(supply, 'products/p1'))))
await ok('supply write products',       assertSucceeds(setDoc(doc(supply, 'products/p2'), { name: 'N' })))
await ok('supply read product image',   assertSucceeds(getDoc(doc(supply, 'products/p1/images/i1'))))
await ok('supply rw suppliers',         assertSucceeds(setDoc(doc(supply, 'suppliers/s2'), { name: 'F2' })))
await ok('supply create own sourcing capture', assertSucceeds(setDoc(doc(supply, 'sourcing_captures/sc2'), { captured_by_uid: 'supply1', status: 'needs_review' })))
await ok('supply DENIED create capture for another user', assertFails(setDoc(doc(supply, 'sourcing_captures/sc3'), { captured_by_uid: 'admin1', status: 'needs_review' })))
await ok('supply DENIED change capture owner', assertFails(setDoc(doc(supply, 'sourcing_captures/sc1'), { captured_by_uid: 'admin1', status: 'needs_review' })))
await ok('supply rw purchase_orders',   assertSucceeds(setDoc(doc(supply, 'purchase_orders/po2'), { supplier_id: 's1' })))
{
  const batch = writeBatch(supply)
  batch.set(doc(supply, 'range_components/rc2'), { code: 'RC2' })
  batch.set(doc(supply, 'range_component_claims/RC2'), { component_id: 'rc2', code: 'RC2', createdAt: serverTimestamp() })
  await ok('supply rw range_components via atomic claim', assertSucceeds(batch.commit()))
}
await ok('supply rw crystals',          assertSucceeds(setDoc(doc(supply, 'crystals/x2'), { colour: 'blue' })))
await ok('supply rw b2c_stock',         assertSucceeds(setDoc(doc(supply, 'b2c_stock/b2'), { category: 'g' })))
{
  const batch = writeBatch(supply)
  batch.set(doc(supply, 'range_products/rp2'), { name: 'B2', design_no: '9998', format_code: '001' })
  batch.set(doc(supply, 'range_family_claims/9998-001'), { range_id: 'rp2', design_no: '9998', format_code: '001', createdAt: serverTimestamp() })
  await ok('supply write range_products with atomic family claim', assertSucceeds(batch.commit()))
}
await ok('supply rw catalogues',        assertSucceeds(setDoc(doc(supply, 'catalogues/cat2'), { title: 'D' })))
await ok('supply write counters/pu_',   assertSucceeds(setDoc(doc(supply, 'counters/pu_26'), { seq: 2 })))
await ok('supply write crystal_swatch_notes', assertSucceeds(setDoc(doc(supply, 'crystal_swatch_notes/n2'), { note: 'y' })))

// Range holds protect both the current publish transaction and older clients.
{
  const id = 'costing-hold'
  const path = 'range_products/' + id
  const stale = (await getDoc(doc(admin, path))).data()
  const act = { active: true, reason: 'Fictional packaging cost' }
  const holdPatch = (uid, reason = act.reason) => ({
    pricing_hold: { active: true, reason, updated_by: uid, updated_at: serverTimestamp() },
  })
  await ok('Figurine without Pricing cannot set a costing hold', assertFails(updateDoc(doc(supply, path), holdPatch('supply1'))))
  await ok('Pricing hold requires the signed-in actor and a non-blank reason', Promise.all([
    assertFails(updateDoc(doc(broad, path), holdPatch('admin1'))),
    assertFails(updateDoc(doc(broad, path), holdPatch('broad1', '   '))),
    assertFails(updateDoc(doc(broad, path), holdPatch('broad1', 'x'.repeat(241)))),
  ]))
  await ok('Pricing operator sets a hold on an existing Range product', assertSucceeds(
    setRangeCostingHold(broad, id, { ...act, uid: 'broad1' }),
  ))
  await ok('stale costing publish reads the hold set from another session', assert.rejects(
    publishRangeCosting(admin, id, { originalCosting: stale.costing, costing: { markup: 3 }, markup: 3 }),
    /Fictional packaging cost/,
  ))
  await ok('held Range costing rejects publication from an older editor', assertFails(
    updateDoc(doc(admin, path), { costing: { markup: 3, published_at: serverTimestamp() } }),
  ))
  await ok('Range hold permits draft and ordinary catalogue updates', (async () => {
    await updateDoc(doc(admin, path), { costing: { markup: 2.75 } })
    await updateDoc(doc(supply, path), { description: 'Fictional catalogue update' })
    const current = (await getDoc(doc(admin, path))).data()
    assert.equal(current.pricing_hold.reason, act.reason)
    assert.equal(current.pricing_hold.updated_by, 'broad1')
    assert.equal(current.pricing_hold.active, true)
    assert.deepEqual(current.costing, { markup: 2.75 })
    assert.deepEqual(current.variants, stale.variants)
    assert.equal(current.active, true)
  })())
  await ok('ordinary Range editor cannot clear a Pricing hold', assertFails(updateDoc(doc(supply, path), {
    pricing_hold: { active: false, reason: '', updated_by: 'supply1', updated_at: serverTimestamp() },
  })))
  await ok('buyer cannot read an internal costing hold', assertFails(getDoc(doc(cust, path))))
  await ok('explicitly clearing a hold restores normal costing publication', (async () => {
    const current = (await getDoc(doc(broad, path))).data()
    await setRangeCostingHold(broad, id, { previousHold: current.pricing_hold, active: false, uid: 'broad1' })
    await publishRangeCosting(admin, id, { originalCosting: current.costing, costing: { markup: 2.75 }, markup: 2.75 })
    const released = (await getDoc(doc(admin, path))).data()
    assert.equal(released.pricing_hold.active, false)
    assert.equal(released.costing.markup_used, 2.75)
    assert.ok(released.costing.published_at)
    assert.deepEqual(released.variants, stale.variants)
  })())
  const b0016 = doc(admin, 'range_products/legacy-b0016')
  await ok('legacy B0016 accepts a draft and keeps its hold', (async () => {
    await updateDoc(b0016, { costing: { markup: 2 } })
    await assertFails(updateDoc(b0016, { costing: { markup: 2, published_at: serverTimestamp() } }))
    await assertFails(updateDoc(b0016, {
      pricing_hold: { active: false, reason: '', updated_by: 'admin1', updated_at: serverTimestamp() },
    }))
    const current = (await getDoc(b0016)).data()
    assert.deepEqual(current.costing, { markup: 2 })
    assert.equal(current.active, false)
    assert.deepEqual(current.variants, [{ ws_price_usd: null }])
  })())
}

// ---- staff(supply) DENIED — no customers/quotes/pricing/finance/uc ------
await ok('catalogue editors cannot forge a publication on create', assertFails(setDoc(doc(supply, 'products/new-copy'), { prices_signature: 'fake' })))
await ok('catalogue editors cannot change a publication', assertFails(updateDoc(doc(supply, 'products/p1'), { prices_published_at: serverTimestamp() })))
await ok('catalogue editor cannot change option costs', assertFails(updateDoc(doc(supply, 'products/p1'), { corporate_options: [] })))
await ok('pricing can configure product options', assertSucceeds(updateDoc(doc(broad, 'products/p1'), {
  corporate_options: [{ pattern:'Stars', without:0, with:4 }] })))
const portalGroup = {title:'Demo',ids:['p1','p2','p3'],labels:['Set','Single','Deluxe']}
for (const [role, client] of [['supply',supply],['pricing',broad]]) {
  await ok(role+' cannot link products', assertFails(updateDoc(doc(client,'products/p1'), { portal_group: portalGroup })))
}
await ok('admin cannot create unrelated link', assertFails(setDoc(doc(admin,'products/unrelated'), {portal_group:portalGroup})))
for (const [kind,patch] of Object.entries({
  self:{ids:['p1','p1','p2']}, path:{ids:['p1','p2','bad/id']}, invalid:{labels:['A','B',1]},
  mismatch:{labels:['A','B']}, overflow:{ids:Array.from({length:9},(_,i)=>'p'+i),labels:Array.from({length:9},(_,i)=>'v'+i)}
})) await ok('reject malformed group '+kind,assertFails(updateDoc(doc(admin,'products/p1'),{portal_group:{...portalGroup,...patch}})))
await ok('admin can link', assertSucceeds(updateDoc(doc(admin,'products/p1'), {portal_group:portalGroup})))
await ok('staff cannot unlink', assertFails(updateDoc(doc(broad,'products/p1'), {portal_group:deleteField()})))
await ok('admin can unlink', assertSucceeds(updateDoc(doc(admin,'products/p1'), {portal_group:deleteField()})))
await ok('stale pricing client cannot publish', assertFails(updateDoc(doc(broad, 'products/p1'), { prices_signature: 'sample', prices_published_at: serverTimestamp() })))
await ok('catalogue editors can still edit ordinary fields', assertSucceeds(updateDoc(doc(supply, 'products/p1'), { name: 'Updated widget' })))
await ok('catalogue editors cannot drop pricing on replacement', assertFails(setDoc(doc(supply, 'products/p1'), { name: 'Overwritten' })))
await ok('supply DENIED customers',     assertFails(getDoc(doc(supply, 'customers/c1'))))
await ok('supply DENIED marketing backup read', assertFails(getDoc(doc(supply, 'product_marketing_history/run_p1'))))
await ok('supply DENIED marketing backup create', assertFails(setDoc(doc(supply, 'product_marketing_history/run_p2'), { product_id: 'p2' })))
await ok('supply DENIED client_quotes', assertFails(getDoc(doc(supply, 'client_quotes/q1'))))
await ok('supply DENIED credit_notes',  assertFails(getDoc(doc(supply, 'credit_notes/cn1'))))
await ok('supply DENIED uc_invoices',   assertFails(getDoc(doc(supply, 'uc_invoices/ui1'))))
await ok('supply DENIED write pricing_tiers', assertFails(setDoc(doc(supply, 'products/p1/pricing_tiers/t9'), { price: 9 })))
await ok('supply DENIED write customer_prices', assertFails(setDoc(doc(supply, 'products/p1/customer_prices/z9'), { price: 9 })))
await ok('supply DENIED read settings/pricing_groups', assertFails(getDoc(doc(supply, 'settings/pricing_groups'))))
await ok('supply DENIED woo_cache',     assertFails(getDoc(doc(supply, 'woo_cache/orders'))))
await ok('supply DENIED counters/so_',  assertFails(setDoc(doc(supply, 'counters/so_26'), { seq: 2 })))
await ok('supply DENIED self-escalate', assertFails(setDoc(doc(supply, 'users/supply1'), { role: 'admin', modules: SUPPLY_MODS })))
await ok('supply DENIED grant self module', assertFails(setDoc(doc(supply, 'users/supply1'), { role: 'staff', status: 'approved', modules: [...SUPPLY_MODS, 'customers'] })))
await ok('supply DENIED WhatsApp archive inbox', assertFails(getDoc(doc(supply, 'whatsapp_archive_inbox/archive1'))))

// ---- staff(broad) ALLOWED — front office + finance + pricing + supply ---
await ok('broad rw customers',          assertSucceeds(setDoc(doc(broad, 'customers/c2'), { company_name: 'B' })))
await ok('broad write customer thread', assertSucceeds(setDoc(doc(broad, 'customers/c1/email_threads/e1'), { subject: 'hi' })))
await ok('broad rw client_quotes',      assertSucceeds(setDoc(doc(broad, 'client_quotes/q2'), { customer_name: 'B' })))
await ok('broad rw marketing_contacts', assertSucceeds(setDoc(doc(broad, 'marketing_contacts/m2'), { email: 'a@b.c' })))
await ok('broad write pricing_tiers',   assertSucceeds(setDoc(doc(broad, 'products/p1/pricing_tiers/t1'), { price: 2 })))
await ok('old admin cannot overwrite buyer terms', assertFails(setDoc(doc(admin, 'products/p1/customer_prices/cust1'), { tiers: [] })))
await ok('old admin cannot delete buyer terms', assertFails(deleteDoc(doc(admin, 'products/p1/customer_prices/cust1'))))
await ok('old admin cannot change published tier amount', assertFails(updateDoc(doc(admin, 'products/p1/pricing_tiers/t0'), { price_hkd: 1 })))
await ok('admin can edit draft lead times', assertSucceeds(updateDoc(doc(admin, 'products/p1/pricing_tiers/t0'), { production_lead_time_days: 10 })))
await ok('old admin cannot change publication summary', assertFails(updateDoc(doc(admin, 'products/p1'), { pricing_summary: [] })))
await ok('broad DENIED direct buyer prices', assertFails(setDoc(doc(broad, 'products/p1/customer_prices/z1'), { price: 2 })))
await ok('broad read settings/pricing_groups', assertSucceeds(getDoc(doc(broad, 'settings/pricing_groups'))))
await ok('broad rw orders (shipping)',  assertSucceeds(setDoc(doc(broad, 'orders/o2'), { customer_id: 'c1' })))
await ok('broad rw credit_notes',       assertSucceeds(setDoc(doc(broad, 'credit_notes/cn2'), { amount: 2 })))
await ok('broad write counters/so_',    assertSucceeds(setDoc(doc(broad, 'counters/so_26'), { seq: 3 })))
await ok('broad read users roster',     assertSucceeds(getDoc(doc(broad, 'users/supply1'))))
await ok('broad read portal_invitations', assertSucceeds(getDoc(doc(broad, 'portal_invitations/inv1'))))
await ok('broad rw suppliers (has supply)', assertSucceeds(setDoc(doc(broad, 'suppliers/s3'), { name: 'F3' })))
await ok('broad read WhatsApp archive inbox', assertSucceeds(getDoc(doc(broad, 'whatsapp_archive_inbox/archive1'))))
await ok('broad create valid WhatsApp archive mapping', assertSucceeds(setDoc(doc(broad, 'whatsapp_archive_mappings/archive1'), {
  file: 'WhatsApp Chat - Mandy.zip', archive_key: 'business:WhatsApp Chat - Mandy.zip',
  channel: 'WhatsApp Business', approved: true, approved_at: serverTimestamp(),
  type: 'customer', customerId: 'c1', contactId: 'contact1',
})))
await ok('broad map pending WhatsApp inbox item', assertSucceeds(updateDoc(doc(broad, 'whatsapp_archive_inbox/archive1'), {
  status: 'mapped', mapping_type: 'customer', mapped_at: serverTimestamp(), updated_at: serverTimestamp(),
})))
await ok('broad DENIED malformed WhatsApp mapping', assertFails(setDoc(doc(broad, 'whatsapp_archive_mappings/archive-bad'), {
  file: 'x.zip', archive_key: 'unknown:x.zip', channel: 'Wrong account', approved: true,
  approved_at: serverTimestamp(), type: 'lead', leadId: 'lead1', extraData: 'not allowed',
})))
await ok('broad DENIED browser-created inbox item', assertFails(setDoc(doc(broad, 'whatsapp_archive_inbox/archive2'), {
  file: 'x.zip', status: 'pending',
})))

// ---- staff(broad) DENIED — no uc / woo / settings / escalation ---------
await ok('broad DENIED uc_invoices',    assertFails(getDoc(doc(broad, 'uc_invoices/ui1'))))
await ok('broad DENIED write uc_invoices', assertFails(setDoc(doc(broad, 'uc_invoices/ui2'), { uc_no: 'UC2' })))
await ok('broad DENIED woo_cache',      assertFails(getDoc(doc(broad, 'woo_cache/orders'))))
await ok('broad DENIED seo_batches',    assertFails(getDoc(doc(broad, 'seo_batches/b1'))))
await ok('broad DENIED write settings/quote_branding', assertFails(setDoc(doc(broad, 'settings/quote_branding'), { stamp: 'z' })))
await ok('broad DENIED self-escalate',  assertFails(setDoc(doc(broad, 'users/broad1'), { role: 'admin', modules: BROAD_MODS })))

// ---- staff(no modules) — denied all internal collections --------------
await ok('none DENIED products',        assertFails(getDoc(doc(none, 'products/p1'))))
await ok('none DENIED customers',       assertFails(getDoc(doc(none, 'customers/c1'))))
await ok('none DENIED catalogues',      assertFails(getDoc(doc(none, 'catalogues/cat1'))))
await ok('none DENIED suppliers',       assertFails(getDoc(doc(none, 'suppliers/s1'))))
await ok('none DENIED sourcing captures', assertFails(getDoc(doc(none, 'sourcing_captures/sc1'))))

// ---- customer — unchanged (storefront only) -----------------------------
await ok('customer DENIED raw storefront product (projected API only)', assertFails(getDoc(doc(cust, 'products/p1'))))
await ok('customer DENIED customers',   assertFails(getDoc(doc(cust, 'customers/c1'))))
await ok('customer DENIED suppliers',   assertFails(getDoc(doc(cust, 'suppliers/s1'))))
await ok('customer DENIED sourcing captures', assertFails(getDoc(doc(cust, 'sourcing_captures/sc1'))))
await ok('customer DENIED products write', assertFails(setDoc(doc(cust, 'products/p9'), { name: 'x' })))
await ok('customer DENIED marketing backup read', assertFails(getDoc(doc(cust, 'product_marketing_history/run_p1'))))
await ok('customer DENIED WhatsApp archive inbox', assertFails(getDoc(doc(cust, 'whatsapp_archive_inbox/archive1'))))

// ---- Storage — must track Firestore path-for-path ----------------------
await ok('supply upload products/**',   assertSucceeds(uploadString(storageRef(supplyS, 'products/p1/b.png'), 'x')))
await ok('supply upload suppliers/**',  assertSucceeds(uploadString(storageRef(supplyS, 'suppliers/s1/b.png'), 'x')))
await ok('supply upload own sourcing capture screenshot', assertSucceeds(uploadString(storageRef(supplyS, 'sourcing-captures/supply1/sc1/b.jpg'), 'x')))
await ok('supply DENIED upload another user sourcing capture', assertFails(uploadString(storageRef(supplyS, 'sourcing-captures/admin1/sc1/b.jpg'), 'x')))
await ok('supply upload range_products/**', assertSucceeds(uploadString(storageRef(supplyS, 'range_products/rp1/b.png'), 'x')))
await ok('supply DENIED customers/**',  assertFails(uploadString(storageRef(supplyS, 'customers/c1/b.png'), 'x')))
await ok('supply DENIED client_quotes/**', assertFails(uploadString(storageRef(supplyS, 'client_quotes/b.png'), 'x')))
await ok('supply DENIED daily_draft_images/**', assertFails(uploadString(storageRef(supplyS, 'daily_draft_images/b.png'), 'x')))
await ok('broad upload customers/**',   assertSucceeds(uploadString(storageRef(broadS, 'customers/c1/b.png'), 'x')))
await ok('broad upload client_quotes/**', assertSucceeds(uploadString(storageRef(broadS, 'client_quotes/b.png'), 'x')))
await ok('broad upload daily_draft_images/**', assertSucceeds(uploadString(storageRef(broadS, 'daily_draft_images/b.png'), 'x')))
await ok('broad DENIED settings/**',    assertFails(uploadString(storageRef(broadS, 'settings/b.png'), 'x')))

// Customer workspace records: same customers capability, never a portal grant.
const workPayload = uid => ({kind:'task',text:'Send quotation',state:'todo',due_on:'2026-10-18',revision:1,created_by:uid,updated_by:uid,createdAt:serverTimestamp(),updatedAt:serverTimestamp()})
await ok('admin creates internal task', assertSucceeds(setDoc(doc(admin, 'customers/c1/work_items/task'),workPayload('admin1'))))
await ok('CRM staff creates note', assertSucceeds(setDoc(doc(broad,'customers/c1/work_items/note'),{...workPayload('broad1'),kind:'note',due_on:''})))
await ok('CRM staff reads customer task list', assertSucceeds(getDocs(collection(broad,'customers/c1/work_items'))))
await ok('CRM staff reads aggregate task list', assertSucceeds(getDocs(collectionGroup(broad,'work_items'))))
await ok('customer denied own internal task', assertFails(getDoc(doc(cust,'customers/c1/work_items/task'))))
await ok('customer denied task list', assertFails(getDocs(collection(cust,'customers/c1/work_items'))))
await ok('customer denied aggregate task list', assertFails(getDocs(collectionGroup(cust,'work_items'))))
await ok('customer denied task create', assertFails(setDoc(doc(cust,'customers/c1/work_items/forged'),workPayload('cust1'))))
await ok('supply-only denied task read', assertFails(getDoc(doc(supply,'customers/c1/work_items/task'))))
await ok('no modules denied task read', assertFails(getDoc(doc(none,'customers/c1/work_items/task'))))
await ok('anonymous denied task read', assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'customers/c1/work_items/task'))))
await ok('forged creator denied', assertFails(setDoc(doc(admin,'customers/c1/work_items/forged'),workPayload('broad1'))))
await ok('unknown fields denied', assertFails(setDoc(doc(admin,'customers/c1/work_items/extra'),{...workPayload('admin1'),public:true})))
await ok('oversized text denied', assertFails(setDoc(doc(admin,'customers/c1/work_items/large'),{...workPayload('admin1'),text:'x'.repeat(4001)})))
await ok('invalid status denied', assertFails(setDoc(doc(admin,'customers/c1/work_items/status'),{...workPayload('admin1'),state:'auto_done'})))
await ok('dated note denied', assertFails(setDoc(doc(admin,'customers/c1/work_items/date-note'),{...workPayload('admin1'),kind:'note'})))
await ok('revision-skipping update denied', assertFails(updateDoc(doc(admin,'customers/c1/work_items/task'),{state:'done',revision:3,updatedAt:serverTimestamp()})))
await ok('revisioned task completion allowed', assertSucceeds(updateDoc(doc(admin,'customers/c1/work_items/task'),{state:'done',revision:2,updatedAt:serverTimestamp()})))
await ok('stale update denied', assertFails(updateDoc(doc(admin,'customers/c1/work_items/task'),{state:'todo',revision:2,updatedAt:serverTimestamp()})))
await ok('customer denied completion', assertFails(updateDoc(doc(cust,'customers/c1/work_items/task'),{state:'done',revision:3,updated_by:'cust1',updatedAt:serverTimestamp()})))

// Merge locks are server-owned and block stale-tab writes, including recreation
// of a task under a customer that has already been merged away.
await env.withSecurityRulesDisabled(async ctx=>{const d=ctx.firestore();await setDoc(doc(d,'customers/merge_locked'),{company_name:'Locked',customer_merge_lock:'merge_locked'});await setDoc(doc(d,'customers/merge_locked/work_items/task'),{...workPayload('admin1'),createdAt:new Date(),updatedAt:new Date()});await setDoc(doc(d,'customers/merge_locked/enquiries/e'),{description:'Original conversation'});await setDoc(doc(d,'customer_merges/merge_locked/history/entry'),{text:'Private original history'})})
await ok('admin denied client-created merge lock',assertFails(updateDoc(doc(admin,'customers/c1'),{customer_merge_lock:'fake'})))
await ok('admin denied clearing live merge lock',assertFails(updateDoc(doc(admin,'customers/merge_locked'),{customer_merge_lock:''})))
await ok('admin denied deleting locked customer',assertFails(deleteDoc(doc(admin,'customers/merge_locked'))))
await ok('admin denied creating task while merge locked',assertFails(setDoc(doc(admin,'customers/merge_locked/work_items/new'),workPayload('admin1'))))
await ok('admin denied editing task while merge locked',assertFails(updateDoc(doc(admin,'customers/merge_locked/work_items/task'),{text:'Overwrite',revision:2,updatedAt:serverTimestamp()})))
await ok('admin denied interaction write while merge locked',assertFails(updateDoc(doc(admin,'customers/merge_locked/enquiries/e'),{description:'Overwrite'})))
await ok('admin denied orphan task creation',assertFails(setDoc(doc(admin,'customers/merged_away/work_items/new'),workPayload('admin1'))))
await ok('admin denied orphan interaction creation',assertFails(setDoc(doc(admin,'customers/merged_away/enquiries/e'),{description:'Orphan'})))
await ok('customer denied merge audit read',assertFails(getDoc(doc(cust,'customer_merges/merge_locked/history/entry'))))
await ok('CRM staff denied merge audit write',assertFails(setDoc(doc(broad,'customer_merges/merge_locked'),{state:'complete'})))

await env.cleanup()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
