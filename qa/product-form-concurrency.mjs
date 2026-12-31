import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {resolve,basename} from 'node:path';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
const scratch=await mkdtemp(tmpdir()+'/oc-product-form-');
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';
import React,{act} from 'react';
const require=createRequire(import.meta.url);
const dom=new JSDOM('<body></body>',{url:'https://fictional.invalid/products/A/edit'});
for(const key of ['window','document','HTMLElement','Event','MouseEvent'])globalThis[key]=dom.window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
globalThis.fetch=()=>{throw Error('Network forbidden')};
const {createRoot}=await import('react-dom/client');
const {MemoryRouter,Routes,Route}=await import('react-router-dom');
const {Simulate}=await import('react-dom/test-utils');
const stored={name:'Fictional product',category:'Others',status:'concept',description:'Old description',assembly_notes:'Old notes',heroImage:'https://fictional.invalid/old.jpg',heroImage_visibility:'public',heroImage_branded_for_customer_id:null,active:true};
const read=structuredClone(stored),writes=[];
globalThis.__productReview={read:()=>structuredClone(read),current:()=>structuredClone(stored),write:async(path,patch)=>{writes.push({path,patch});Object.assign(stored,patch)}};
const added = new Map()
globalThis.__productReview.added=added
const stubs={firebase:'export const db={};',firestore:`export const doc=(...a)=>a.length===1?{id:'new'}:a.slice(1),collection=(...a)=>a.slice(1),serverTimestamp=()=> 'fictional timestamp';export const getDocs=async()=>({docs:[...globalThis.__productReview.added].filter(([id])=>id.startsWith('custom-')).map(([id,data])=>({id,data:()=>data}))});export const getDoc=async()=>({exists:()=>true,data:()=>globalThis.__productReview.read()});export const runTransaction=async(_,fn)=>fn({get:async ref=>({exists:()=>true,data:()=>ref[0]==='catalogue_display'?globalThis.__productReview.added.get(ref.at(-1)):globalThis.__productReview.current()}),set:(ref,v)=>globalThis.__productReview.added.set(ref.id||ref.at(-1),v),update:(...args)=>globalThis.__productReview.write(...args)});export const addDoc=()=>{throw Error('Unexpected create')};`};
await build({entryPoints:['src/pages/ProductForm.jsx'],outfile:scratch+'/form-bundle.mjs',bundle:true,format:'esm',platform:'node',jsx:'automatic',plugins:[{name:'fictional-io',setup(b){
 b.onResolve({filter:/^(react(?:\/.*)?|react-dom(?:\/.*)?|react-router-dom|lucide-react)$/},a=>({path:require.resolve(a.path),external:true}));
 b.onResolve({filter:/^firebase\/firestore$/},()=>({path:'firestore',namespace:'fake'}));
 b.onResolve({filter:/^\.\.?\//},a=>{const n=basename(a.path).replace(/\.jsx?$/,'');if(n==='firebase')return{path:n,namespace:'fake'};if(['MarketingCopyEditor','VideoUrlsEditor','BlogLinksEditor'].includes(n))return{path:'child',namespace:'fake'}});
 b.onLoad({filter:/.*/,namespace:'fake'},a=>({contents:stubs[a.path]||'export default()=>null;',loader:'js'}));
}}]});
const Page=(await import(pathToFileURL(resolve(scratch+'/form-bundle.mjs')))).default;
const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
try{
 await act(async()=>root.render(React.createElement(MemoryRouter,{initialEntries:['/products/A/edit'],future:{v7_startTransition:true,v7_relativeSplatPath:true}},React.createElement(Routes,null,React.createElement(Route,{path:'/products/:id/edit',element:React.createElement(Page)}),React.createElement(Route,{path:'/products/:id',element:React.createElement('p',null,'Saved')})))));
 // Another operator replaces the hero and hides the product after this editor loaded.
 stored.heroImage='https://fictional.invalid/replacement.jpg';stored.heroImage_visibility='internal';stored.active=false;
 const before=structuredClone(stored);
 await act(async()=>Simulate.change(host.querySelector('input'),{target:{value:'Renamed product only'}}));
 await act(async()=>Simulate.submit(host.querySelector('form')));
 assert.equal(writes.length,1);assert.equal(stored.name,'Renamed product only');
 assert.equal(stored.heroImage,'https://fictional.invalid/replacement.jpg');assert.equal(stored.active,false);assert.equal(stored.heroImage_visibility,'internal');
 assert.deepEqual(Object.keys(writes[0].patch).sort(),['name','updatedAt']);
 await act(async()=>root.unmount());
 const root2=createRoot(host);
 try {
  Object.assign(stored,read);writes.length=0;
  await act(async()=>root2.render(React.createElement(MemoryRouter,{initialEntries:['/products/A/edit'],future:{v7_startTransition:true,v7_relativeSplatPath:true}},React.createElement(Routes,null,React.createElement(Route,{path:'/products/:id/edit',element:React.createElement(Page)})))));
  await act(async()=>Simulate.change(host.querySelector('input'),{target:{value:'Keep my unsaved draft'}}));
  stored.name='Another operator';
  const savedConsole=console.error;console.error=()=>{};
  try { await act(async()=>Simulate.submit(host.querySelector('form'))); } finally { console.error=savedConsole }
  assert.equal(writes.length,0);assert.equal(stored.name,'Another operator');
  assert.equal(host.querySelector('input').value,'Keep my unsaved draft');assert.match(host.textContent,/draft has been kept/);
 } finally {await act(async()=>root2.unmount())}
 const renderForm=async path=>{
   const mounted=createRoot(host)
   await act(async()=>mounted.render(React.createElement(MemoryRouter,{initialEntries:[path],future:{v7_startTransition:true,v7_relativeSplatPath:true}},
     React.createElement(Routes,null,...['/new','/products/:id/edit'].map(p=>React.createElement(Route,{key:p,path:p,element:React.createElement(Page)})),
       React.createElement(Route,{path:'/products/:id',element:React.createElement('p',null,'Saved')})))))
   return mounted
 }
 const change=async(el,value)=>act(async()=>Simulate.change(el,{target:{value}}))
 const form=await renderForm('/new')
 const selector=()=>host.querySelector('#gift-category')
 assert.equal(selector().options.length,11) // placeholder, 9 categories and Add category
 await change(host.querySelector('input'),'MagSafe Wallet')
 await change(selector(),'new')
 await change(host.querySelector('input[maxlength="48"]'),'  Business   Gifts ')
 await act(async()=>Simulate.submit(host.querySelector('form')))
 assert.equal(added.get('new').gift_category,'Business Gifts')
 assert.equal(added.get('custom-business gifts').label,'Business Gifts')
 await act(async()=>form.unmount())
 Object.assign(read,added.get('new')); Object.assign(stored,read)
 const editing=await renderForm('/products/A/edit')
 assert.equal(selector().value,'custom-business gifts')
 await change(selector(),'travel')
 await act(async()=>Simulate.submit(host.querySelector('form')))
 assert.equal(stored.gift_category,'Travel & Bags')
 assert.equal(stored.category,read.category)
 await act(async()=>editing.unmount())
 console.log('New and Edit Product: saved custom choice, reopened, reassigned and preserved original type.')
 console.log('Actual ProductForm: unrelated concurrent changes preserved; same-field conflict kept unsaved draft.');
}finally{await act(async()=>root.unmount());dom.window.close();await rm(scratch,{recursive:true,force:true})}
