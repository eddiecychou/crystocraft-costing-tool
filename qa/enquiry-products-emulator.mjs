import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import * as fs from 'firebase/firestore'

test('Enquiry interests and shared customer catalogue reads', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || ''
  assert.match(host, /^127\.0\.0\.1:\d+$/)
  const app = initializeApp({ projectId: 'demo-enquiry-'+Date.now() })
  const db = fs.getFirestore(app)
  fs.connectFirestoreEmulator(db, '127.0.0.1', Number(host.split(':')[1]))
  const { window } = new JSDOM('<div id="root"></div>', { url:'http://fictional.test' })
  Object.assign(globalThis, { window, document:window.document, HTMLElement:window.HTMLElement,
    Node:window.Node, IS_REACT_ACT_ENVIRONMENT:true })
  const { createRoot } = await import('react-dom/client')
  await mkdir('qa/out', {recursive:true})
  const scratch = await mkdtemp(resolve('qa/out/enquiry-products-'))
  const root = createRoot(document.querySelector('#root'))
  t.after(async () => {
    await act(async () => root.unmount())
    await deleteApp(app)
    window.close()
    for (const k of ['window','document','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT','__enquiry']) delete globalThis[k]
    await rm(scratch,{recursive:true,force:true})
  })

  const batch = fs.writeBatch(db)
  for (let i=0;i<160;i++) {
    batch.set(fs.doc(db,'products',String(i)),i===0 ? {product_name:'Legacy Gift'} : {name:'Gift '+i,active:false})
  }
  for (let i=0;i<319;i++) {
    batch.set(fs.doc(db,'range_products',String(i)),{design_code:'D'+i,design_name:'Swan '+i,active:i!==0})
  }
  await batch.commit()
  const reads = [], attempts = []
  let fail, pending, saves = 0
  globalThis.__enquiry = {db, async getDocs(q) {
    const source = fs.queryEqual(q,fs.collection(db,'products')) ? 'products' : 'range_products'
    attempts.push(source)
    if (pending) await pending
    if (source===fail) throw Error('Fictional outage')
    const snap = await fs.getDocs(q)
    reads.push([source,snap.size])
    return snap
  }}
  const entry = join(scratch,'form.mjs')
  await build({stdin:{contents:`
    import EnquiryForm from './src/pages/EnquiryForm'
    import useComposeProducts from './src/hooks/useComposeProducts'
    export default function Customer({compose,open,...props}) {
      const catalogue = useComposeProducts(compose)
      return <>
        {compose && <output>{catalogue.products.map(p=>p.name).join('|')}</output>}
        {open && <EnquiryForm {...props} catalogue={catalogue}/>}
      </>
    }`,resolveDir:process.cwd(),loader:'jsx'},outfile:entry,bundle:true,platform:'node',format:'esm',
    packages:'external',jsx:'automatic',plugins:[{name:'fixture',setup(b) {
      b.onResolve({filter:/^firebase\/firestore$/},a=>a.namespace==='fixture'
        ? {path:a.path,external:true} : {path:'firestore',namespace:'fixture'})
      b.onResolve({filter:/^\.\/firebase$/},()=>({path:'../firebase',namespace:'fixture'}))
      b.onResolve({filter:/^\.\.\/(firebase|components\/ContactPicker|domain\/customer|quotes)$/},a=>({path:a.path,namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:{
        firestore:'export * from "firebase/firestore";export const {getDocs}=globalThis.__enquiry',
        '../firebase':'export const {db}=globalThis.__enquiry; export const storage=null',
        '../components/ContactPicker':'export default function Contact(){return null}',
        '../domain/customer':'export const CHANNELS=[], NO_API_CHANNELS=[]',
        '../quotes':'export const quoteIsConfirmed=()=>false',
      }[a.path]}))
    }}]})
  const Customer = (await import(entry)).default
  const enquiry = {id:'saved',description:'Fictional enquiry',product_interest:['Old item'],
    linked_quote_ids:['qa'],attachments:[{name:'original.pdf',url:'https://example.invalid/qa.pdf'}]}
  const ref = fs.doc(db,'customers','test','enquiries','saved')
  await fs.setDoc(ref,enquiry)
  const render = async (open,compose=false,key='test',record=enquiry) => act(async()=>root.render(
    React.createElement(Customer,{key,open,compose,customerId:key,enquiry:record,onClose:()=>{},onSave:()=>saves++})))
  const wait = async predicate => {
    for (let i=0;i<300&&!predicate();i++) await act(async()=>{await delay(10)})
    assert.ok(predicate(),document.body.textContent.slice(0,200))
  }
  const button = label=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===label)
  const search = async value => act(async()=>{
    const input = document.querySelector('[placeholder="Search products…"]')
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,value)
    input.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  const click = async label=>act(async()=>button(label).click())
  const save = async () => {
    const before=saves
    await act(async()=>document.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
    await wait(()=>saves>before)
    return (await fs.getDoc(ref)).data()
  }
  await render(true)
  assert.match(document.body.textContent,/Old item/)
  await search('   ')
  await act(async()=>delay(150))
  console.log('Opening',reads)
  assert.deepEqual(attempts,[])
  const saved = await save()
  assert.deepEqual(reads,[])
  assert.deepEqual(saved.product_interest,enquiry.product_interest)
  assert.deepEqual(saved.attachments,enquiry.attachments)
  assert.deepEqual(saved.linked_quote_ids,enquiry.linked_quote_ids)
  await search('gIfT 159')
  await wait(()=>button('Gift 159'))
  await click('Gift 159')
  await search('legacy')
  await click('Legacy Gift')
  await search('swan 0')
  assert.ok(!button('Swan 0'))
  await search('swan 318')
  await click('Swan 318')
  await search('Custom piece')
  await click('+ Add "Custom piece" as custom item')
  const updated = await save()
  assert.deepEqual(updated.product_interest,['Old item','Gift 159','Legacy Gift','Swan 318','Custom piece'])
  console.log('First searches',reads)
  await render(false,true)
  await wait(()=>document.querySelector('output')?.textContent.includes('Gift 159'))
  assert.doesNotMatch(document.querySelector('output').textContent,/Legacy Gift|Swan 0/)
  await render(true,false,'test',updated)
  await search('Gift 159')
  await wait(()=>button('Gift 159'))
  console.log('With Compose and reopen',reads)
  assert.equal(reads.length,2)

  assert.deepEqual(reads.slice().sort(),[['products',160],['range_products',319]])
  assert.match(document.body.textContent,/Custom piece/)

  // A new enquiry without product interests should not request either source.
  attempts.length = 0
  await render(true,false,'new',null)
  const description = document.querySelector('textarea')
  await act(async()=>{
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value').set.call(description,'Fictional request')
    description.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  await save()
  const created = await fs.getDocs(fs.collection(db,'customers','new','enquiries'))
  assert.equal(created.size,1)
  assert.deepEqual(created.docs[0].data().product_interest,[])
  assert.equal(created.docs[0].data().description,'Fictional request')
  assert.deepEqual(attempts,[])

  for (const source of ['products','range_products']) {
    attempts.length = 0
    await render(true,false,source)
    fail = source
    await search('Gift 159')
    await wait(()=>button('Retry'))
    assert.match(document.body.textContent,/Old item/)
    assert.equal(document.querySelector('textarea').value,enquiry.description)
    fail = null
    await click('Retry')
    await wait(()=>button('Gift 159'))
    assert.equal(attempts.length,3)
    assert.equal(attempts.filter(k=>k===source).length,2)
    assert.equal(document.querySelector('[role="alert"]'),null)
  }

  let release
  pending = new Promise(resolve=>{release=resolve})
  attempts.length = 0
  await render(true,false,'slow')
  await search('Swan')
  await search('Swan 31')
  assert.match(document.body.textContent,/Loading products/)
  await render(false,true,'slow')
  assert.equal(attempts.length,2)
  await render(true,false,'another',null)
  assert.doesNotMatch(document.body.textContent,/Old item/)
  const count = reads.length
  release()
  await wait(()=>reads.length===count+2)
  assert.equal(document.querySelector('[placeholder="Search products…"]').value,'')
  await search('Gift 159')
  await wait(()=>button('Gift 159'))
  assert.equal(attempts.length,4)
})
