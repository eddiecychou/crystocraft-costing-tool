// Local Chrome + Poppler integration check. No live data, network or credentials.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import JSZip from 'jszip'
import { createRequire } from 'node:module'
import { resolve, join } from 'node:path'
import { mkdtemp, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_DIR || '.qa-playwright','package.json'))('playwright-core')
const dir = await mkdtemp(join(tmpdir(),'oc-shared-pdf-'))
console.log(dir)

// A 2x2 animated GIF, red first, green second.
function frame(n) {
  let bits=0
  const codes=[4,n,4,n,4,n,4,n,5]
  codes.forEach((x,i)=>{bits|=x<<(3*i)})
  return [33,249,4,0,25,0,0,0,44,0,0,0,0,2,0,2,0,0,2,4,bits&255,bits>>8&255,bits>>16&255,bits>>24&255,0]
}
const gif=Buffer.from([...Buffer.from('GIF89a'),2,0,2,0,128,0,0,255,0,0,0,255,0,...frame(0),...frame(1),59])
const formats=['gif','jpeg','png','webp']
const products=formats.map((format,i)=>({
  id:'demo'+i,design_no:'002'+(6+i),format_code:'001',description:'Demo '+format,
  size:'8 cm',status:'mto',active:true,moq:100,
  gallery:[{url:i===3?'/api/brand-gallery-media?company=demo&asset=3':'https://fixture.test/photo/'+i}],
  variants:[{brand_code:'D',plating_code:'CP',plating_name:'Chrome',description:'Chrome plated',crystal_colors:['C1'],ws_price_usd:5.25}],
}))
const bundle=await build({
  stdin:{resolveDir:process.cwd(),loader:'jsx',contents:`
    import {createRoot} from 'react-dom/client'
    import CatalogueDownload from './src/customer/CatalogueDownload.jsx'
    import Range from './src/components/RangeCatalogueExport.jsx'
    import Quote from './src/components/QuoteExport.jsx'
    import {buildBrandProposalPdf} from './src/brandProposalExport.jsx'
    const items=${JSON.stringify(products)}.map(p=>({
      id:p.id,product_id:p.id,product_name:p.description,quantity:100,price:5.25,
      hero_image:p.gallery[0].url,name:p.description,image:p.gallery[0].url,collection:'products'
    }))
    window.fixtureItems=items
    const shop=items.map((p,i)=>({...p,code:'D002'+(6+i)+'-001',product_code:'000'+i,
      variants:[{brand_code:'D',plating_name:'Chrome',crystal_colors:['C1'],customer_price_usd:12.34}],status:'stock',packing:{pcs_per_carton:24},
      heroImage:p.image,tiers:[{quantity:300,price_hkd:77.8}],cost:'SUPPLIER-SECRET'}))
    const gifts=shop.map(p=>({...p}))
    gifts[0].group_title='Travel set'
    gifts[0].versions=[{id:'demo0',label:'With holder'},{id:'demo1',label:'Tracker only'}]
    gifts[0].options=[{pattern:'Waves',packaging:'with',tiers:[...gifts[0].tiers,{quantity:500,price_hkd:38.9}]}]
    gifts[1].tiers=[]
    gifts[2].options=Array.from({length:16},(_,i)=>({pattern:'Pattern '+(i+1),packaging:'without',tiers:gifts[2].tiers}))
    gifts[3].options=[2,4].map((n,i)=>({pattern:'Set of '+n,packaging:'set',
      tiers:[500,1000,3000].map((quantity,j)=>({quantity,price_hkd:7.78*(10*n-j),lead_time_days:10+i*10+j}))}))
    const portal={profile:{id:'buyer',role:'customer',status:'approved',base_currency:'USD'},rates:{USD:7.78,HKD:1}}
    const hidden={...shop[0],id:'not-in-filter',name:'EXCLUDED',product_code:'EXCLUDED'}
    const views={
      buyerRange:<CatalogueDownload {...portal} range products={[...shop,hidden]} cards={shop}/>,
      buyerGifts:<CatalogueDownload {...portal} products={[...gifts,hidden]} cards={[gifts[0],gifts[2],gifts[3]]}/>,
      range:<Range/>,
      quote:<Quote quote={{client_name:'Fictional Client',quote_no:'QA001',quote_date:'2026-12-18',currency:'USD'}} items={items}/>,
      proposal:<button onClick={()=>buildBrandProposalPdf('demo',{})}>Build proposal</button>
    }
    createRoot(document.getElementById('root')).render(views[location.pathname.slice(1)])
  `},
  bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'},
  loader:{'.ttf':'dataurl','.png':'dataurl'},plugins:[{name:'fixtures',setup(b){
    b.onResolve({filter:/^(firebase\/firestore|.*\/(firebase|customerProposal|customerAssets))$/},a=>({path:a.path,namespace:'io'}))
    b.onLoad({filter:/.*/,namespace:'io'},()=>({contents:`
      export const auth={currentUser:{uid:'buyer'}},db={},collection=(d,n)=>n,doc=(d,...p)=>p.join('/')
      export const getDocs=async n=>({docs:(n==='users'?[]:${JSON.stringify(products)}).map(x=>({id:x.id,data:()=>x}))})
      export const getDoc=async()=>({exists:()=>true,data:()=>({company_name:'Fictional Client',USD:7.78,EUR:8.6,HKD:1,colors:[{code:'C1',name:'Crystal'}]})})
      export const setDoc=()=>{throw Error('Unexpected write')},serverTimestamp=()=>{}
      export const loadProposal=async()=>({status:'published',sections:[{heading:'Demo gifts',key:'gifts',product_refs:window.fixtureItems}]})
      export const resolveProductRefs=async refs=>refs,loadCustomerVisibleAssets=async()=>[],resolveProposalAsset=()=>null
    `}))
  }}],
})
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage()
  page.setDefaultTimeout(20000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('dialog',d=>{errors.push(d.message());console.error(d.message());return d.dismiss()})
  const bytes=[gif]
  for(const [format,color] of [['jpeg','#ffff00'],['png','#0000ff'],['webp','#ff00ff']]){
    const data=await page.evaluate(({format,color})=>{
      const c=document.createElement('canvas')
      c.width=90;c.height=60
      const g=c.getContext('2d')
      g.fillStyle=color;g.fillRect(0,0,90,60)
      return c.toDataURL('image/'+format,0.96)
    },{format,color})
    assert.ok(data.startsWith('data:image/'+format+';'))
    bytes.push(Buffer.from(data.split(',')[1],'base64'))
  }
  const hits=[]
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.hostname!=='test.local')return route.abort()
    if(url.pathname==='/app.js')return route.fulfill({contentType:'text/javascript; charset=utf-8',body:Buffer.from(bundle.outputFiles[0].contents)})
    if(['/range','/quote','/proposal','/buyerRange','/buyerGifts'].includes(url.pathname))
      return route.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><div id="root"></div><script src="/app.js"></script>'})
    const idx=url.pathname==='/api/brand-gallery-media'?3:Number(url.searchParams.get('url')?.split('/').pop())
    if(!bytes[idx])return route.abort()
    hits.push(idx)
    return route.fulfill({contentType:'application/octet-stream',body:bytes[idx]})
  })
  for(const [view,label] of [['range','Build PDF'],['quote','Download PDF'],['proposal','Build proposal'],['buyerRange','Download PDF catalogue'],['buyerGifts','Download PDF catalogue']]){
    hits.length=0
    await page.goto('http://test.local/'+view)
    const [file]=await Promise.all([page.waitForEvent('download'),page.getByText(label,{exact:true}).click()])
    const path=join(dir,view+'.pdf')
    await file.saveAs(path)
    assert.deepEqual(hits.sort(),[0,1,2,3])
    assert.deepEqual(errors,[])
    if(view.startsWith('buyer')){
      assert.match(file.suggestedFilename(),/USD.*\.pdf$/)
      const text=execFileSync('pdftotext',['-layout',path,'-'],{encoding:'utf8'})
      assert.doesNotMatch(text,/SUPPLIER-SECRET|EXCLUDED|valid 30 days|undefined|NaN/)
      for(const part of view==='buyerRange'
        ? ['D0026-001','Chrome','C1 Crystal','24 pcs per carton','Retired Stock','12.34','confirm available quantities']
        : ['Travel set','With holder','Tracker only','Waves','With packaging','300','10.00','500','5.00','Enquire for pricing','Pattern 16','0003']){
        assert.ok(text.includes(part),view+' missing '+part)
      }
      if(view==='buyerGifts'){
        assert.match(text,/Set size\s+Qty \(sets\)\s+Price per set\s+Lead time/)
        assert.doesNotMatch(text,/Set of [24]\s*·\s*Set/)
        assert.ok(text.includes('On request'))
        const setRows=Array.from(text.matchAll(/Set of ([24])\s+([\d,]+)\s+(\d+\.\d+)\s+(\d+) days/g),m=>m.slice(1))
        assert.deepEqual(setRows,[
          ['2','500','20.00','10'],['2','1,000','19.00','11'],['2','3,000','18.00','12'],
          ['4','500','40.00','20'],['4','1,000','39.00','21'],['4','3,000','38.00','22'],
        ])
      }
      const pages=text.split('\f').filter(Boolean)
      pages.forEach((page,i)=>{
        assert.ok(page.trim().replace(/\s/g,'').endsWith((i+1)+'/'+pages.length))
        assert.match(page,/Unit price|Price per set/)
      })
    }
    execFileSync('pdftoppm',['-scale-to','850',path,join(dir,view)])
    let secondFramePixels=0
    const pixels=[0,0,0,0]
    for(const name of await readdir(dir)){
      if(!name.startsWith(view+'-')||!name.endsWith('.ppm'))continue
      const buf=await readFile(join(dir,name))
      const head=buf.toString('ascii',0,70).match(/^P6\s+\d+\s+\d+\s+255\s/)[0]
      for(let i=head.length;i<buf.length;i+=3){
        const r=buf[i],g=buf[i+1],b=buf[i+2]
        if(r>230&&g<25&&b<25)pixels[0]++
        if(r<25&&g>230&&b<25)secondFramePixels++
        if(r>230&&g>230&&b<25)pixels[1]++
        if(r<25&&g<25&&b>230)pixels[2]++
        if(r>230&&g<25&&b>230)pixels[3]++
      }
    }
    console.log(view,Object.fromEntries(formats.map((f,i)=>[f,pixels[i]])))
    assert.equal(secondFramePixels,0,'The still must show the red first GIF frame, never the green second frame')
    assert.ok(pixels.every(n=>n>100),'Missing rendered photo in '+view)
    if(view.startsWith('buyer')){
      hits.length=0
      const [xlsx]=await Promise.all([page.waitForEvent('download'),page.getByText('Download Excel catalogue',{exact:true}).click()])
      const zip=await JSZip.loadAsync(await readFile(await xlsx.path()))
      const photos=zip.file(/^xl\/media\/[^/]+$/)
      assert.equal(photos.length,4)
      assert.deepEqual(hits.sort(),[0,1,2,3])
      const stills=await Promise.all(photos.map(photo=>photo.async('base64')))
      assert.ok(stills.every(data=>data.startsWith('/9j/')),'Expected JPEG photos in Excel')
      const colors=await page.evaluate(async images=>Promise.all(images.map(async data=>{
        const img=new Image()
        img.src='data:image/jpeg;base64,'+data
        await img.decode()
        const ctx=document.createElement('canvas').getContext('2d')
        ctx.drawImage(img,0,0)
        return [...ctx.getImageData(0,0,1,1).data]
      })),stills)
      assert.ok(colors.some(([r,g,b])=>r>230&&g<25&&b<25),'Missing first GIF frame in Excel')
      console.log(view,'Excel JPEG stills',photos.length)
      assert.deepEqual(errors,[])
    }
  }
} finally {await browser.close()}
