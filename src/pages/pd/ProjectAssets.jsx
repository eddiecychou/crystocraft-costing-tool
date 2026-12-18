import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react'
import {authHeader} from '../../firebase'
import {useRole} from '../../access'
import {formatOcDateTime} from '../../ocTime'
import {makePreview,modelSources,previewSource} from '../../domain/pdAutoPreview'
import {thumbnailQueue} from '../../domain/pdThumbnailQueue'
import {designFiles,latestModified} from '../../domain/pdAssets'
import {CATEGORIES,ORIGINALS,PREVIEWS,extension,sizeText} from '../../pdAssetModel'
const ModelPreview=lazy(()=>import('./ModelPreview'))
const accept=names=>names.map(x=>'.'+x).join(',')
const small='btn-secondary text-xs min-h-[40px]'
const actions={delete:'Move to deleted files',recover:'Restore file',save:'Upload revision',restore:'Restore as draft',approve:'Approve file'}

function InteractivePreview({asset}){
  const {api,row,kind}=asset
  const [attempt,setAttempt]=useState(0)
  const [loaded,setLoaded]=useState(0),[error,setError]=useState(''),[bytes,setBytes]=useState(null)
  const {size}=row[kind]
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    setLoaded(0)
    setError('')
    api.read(row,kind,signal,setLoaded).then(data=>{
      if(!signal.aborted)setBytes(data)
    }).catch(e=>{
      if(!signal.aborted)setError(e.message||'Unable to load this model.')
    })
    return ()=>controller.abort()
  },[api,row,kind,attempt])
  if(error)return <div className="space-y-3 py-6">
    <p role="alert">{error}</p>
    <button className={small} onClick={()=>setAttempt(n=>n+1)}>Retry preview</button>
  </div>
  if(bytes)return <Suspense fallback={<p role="status">Preparing model…</p>}><ModelPreview bytes={bytes}/></Suspense>
  return <div className="bg-ivory-dark p-6 flex flex-col justify-center gap-3" style={{height:'36vh'}}>
    <p role="status">{loaded===size?'Verifying model…':'Loading 3D model · '+Math.floor(100*loaded/size)+'%'}</p>
    <progress className="w-full accent-brand-600" value={loaded} max={size} aria-label="3D model download"/>
    <p className="text-sm text-ink-60">{sizeText(loaded)} of {sizeText(size)} · Close to cancel</p>
  </div>
}

function Preview({asset,onClose}){
  const dialog=useRef()
  const {title,bytes,type}=asset
  const [url,setUrl]=useState()
  useEffect(()=>{
    dialog.current.showModal()
    if(type==='model/stl')return
    const link=URL.createObjectURL(new Blob([bytes],{type}))
    setUrl(link)
    return ()=>URL.revokeObjectURL(link)
  },[bytes,type])
  return <dialog ref={dialog} onCancel={onClose} className="w-full max-w-4xl p-4 rounded-lg backdrop:bg-black/50">
    <div className="flex items-center gap-3 justify-between mb-3"><h3 className="break-words min-w-0">{title}</h3><button className={small} onClick={onClose}>Close</button></div>
    {type==='model/stl'&&bytes?<Suspense fallback={<p>Preparing model…</p>}><ModelPreview bytes={bytes}/></Suspense>:
      type==='model/stl'?<InteractivePreview asset={asset}/>:
      url&&(type==='application/pdf'?<iframe className="w-full h-[65vh]" title={title} src={url}/>:<img className="max-h-[70vh] mx-auto object-contain" alt={title} src={url}/>)}
  </dialog>
}
function thumbnailType(row){
  const file=row.preview||row.original
  return PREVIEWS[extension(file.name)]
}
function Thumbnail({api,row,queue,onOpen}){
  const ref=useRef()
  const [url,setUrl]=useState()
  const kind=row.preview?'preview':'original',file=row[kind],type=thumbnailType(row)
  useEffect(()=>{
    let link,unsubscribe
    async function load(signal){
      const bytes=await api.read(row,kind,signal)
      signal.throwIfAborted()
      if(type==='model/stl'){
        const {modelThumbnail}=await import('./ModelPreview')
        signal.throwIfAborted()
        return modelThumbnail(bytes)
      }
      const {customerFileThumbnail}=await import('../../customerFilePreview')
      signal.throwIfAborted()
      return customerFileThumbnail(new Blob([bytes],{type}))
    }
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting||unsubscribe)return
      observer.disconnect()
      unsubscribe=queue(type+file.sha256,load,blob=>{
        link=blob?URL.createObjectURL(blob):null
        setUrl(link)
      })
    },{rootMargin:'120px 0px'})
    observer.observe(ref.current)
    return ()=>{
      observer.disconnect()
      unsubscribe?.()
      if(link)URL.revokeObjectURL(link)
    }
  },[api,row,queue,file,kind,type])
  const action=type==='model/stl'?'View 3D':type==='application/pdf'?'Preview PDF':'Preview image'
  return <button ref={ref} type="button" aria-label={action+' · '+row.title} onClick={onOpen}
    className="shrink-0 w-20 h-20 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-ivory-dark border border-warm-grey hover:border-brand-600 text-xs">
    {url?<img src={url} alt="" className="w-full h-full object-contain"/>:url===null?action:'…'}
  </button>
}
function AssetEditor({form,onSave,cancel,busy}){
  const ref=useRef()
  useEffect(()=>{ref.current?.scrollIntoView({block:'nearest'})},[])
  const {row,op}=form
  const [original,setOriginal]=useState(null),[manual,setManual]=useState(null)
  const [skip,setSkip]=useState(false),[result,setResult]=useState(null)
  const [review,setReview]=useState(null)
  const secondary=useRef()
  const source=skip?null:previewSource(original,manual)
  const ready=source&&result?.source===source?result:null
  const waiting=!!source&&!ready?.file
  const clearManual=()=>{
    secondary.current.value=''
    setManual(null)
    setSkip(false)
  }
  useEffect(()=>{
    setResult(null)
    if(!source)return
    const controller=new AbortController()
    makePreview(source,controller.signal).then(data=>{
      if(!controller.signal.aborted)setResult(data)
    }).catch(()=>{
      if(!controller.signal.aborted)setResult({source,failed:true})
    })
    return ()=>controller.abort()
  },[source])
  return <>{review&&<Preview asset={review} onClose={()=>setReview(null)}/>}
  <form ref={ref} className="border border-warm-grey rounded-lg p-4 my-4" onSubmit={e=>{
    e.preventDefault()
    const values=Object.fromEntries(new FormData(e.currentTarget))
    if(waiting)return
    delete values.preview
    if(ready?.file)values.preview=ready.file
    else if(!skip&&manual)values.preview=manual
    onSave(values)
  }}>
    <fieldset disabled={busy} className="grid gap-3 text-sm min-w-0">
      <h3>{row?actions[op]+' · '+row.title+' · '+row.label:'Add design file'}</h3>
      {op==='save'?<>
        <div className="grid sm:grid-cols-2 gap-3">
          <label>File title<input required className="input mt-1" name="title" defaultValue={row?.title} maxLength={120}/></label>
          <label>Category<select className="input mt-1" name="category" defaultValue={row?.category}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
          <label className="min-w-0">Original · up to 100 MB<input className="block w-full mt-2 text-xs" name="original" type="file" required accept={accept(ORIGINALS)}
            onChange={e=>{setOriginal(e.target.files[0]);clearManual()}}/></label>
          <label className="min-w-0">Optional preview · image, PDF, STEP, IGES or STL<input ref={secondary} className="block w-full mt-2 text-xs" name="preview" type="file" disabled={!original}
            accept={accept([...new Set([...Object.keys(PREVIEWS),...modelSources])])}
            onChange={e=>{setManual(e.target.files[0]);setSkip(false)}}/></label>
        </div>
        <div className="space-y-2 text-xs text-ink-60 break-words">
          {!original&&<p>STEP, IGES and STL files get a 3D preview under 3 MB automatically.</p>}
          {original&&!manual&&!source&&!skip&&['shapr','blend','3mf','obj','glb','fbx'].includes(extension(original.name))&&
            <p>For View 3D, choose a matching STEP, IGES or STL export as the optional preview. OC keeps your original file unchanged.</p>}
          {source&&<div aria-live="polite">
            {ready?.failed?<p role="alert">Couldn’t create a preview under 3 MB. Choose another export or upload the original alone.</p>:
              ready?<div className="flex items-center gap-3 flex-wrap">
                <span>3D preview ready · {sizeText(ready.file.size)} · Original unchanged</span>
                <button className={small} type="button" onClick={()=>setReview({title:'Check 3D preview',type:'model/stl',bytes:ready.bytes})}>Review 3D</button>
              </div>:<p role="status">Creating a 3D preview on this device…</p>}
          </div>}
          {manual&&<button type="button" className="underline mr-3" onClick={clearManual}>Clear optional preview</button>}
          {original&&previewSource(original,manual)&&<label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={skip} onChange={e=>setSkip(e.target.checked)}/>Upload original only
          </label>}
        </div>
        <label>Design revision<input className="input mt-1" required name="label" placeholder="e.g. V5" maxLength={48}/></label>
      </>:op==='delete'||op==='recover'?<div className="break-all">
        <p>{row.original.name} · Entry {row.version} · File ID {row.id}</p>
        <p>{op==='delete'?'Move this draft and all its versions out of the active library? An admin can restore it. Local files stay on the Mac.':'Return this file to the active library as a new draft with its history intact?'}</p>
      </div>:<p>{op==='restore'?'The original and preview will become a new draft. All previous revisions remain available.':'Records internal file approval only. Production release and catalogue visibility stay unchanged.'}</p>}
      <label>{op==='approve'?'Approval evidence':'Reason for this revision'}<textarea className="input mt-1" required maxLength={500} name="note" rows={2}/></label>
      <div className="flex flex-wrap gap-2"><button disabled={waiting} className="btn-primary text-sm disabled:opacity-50">{actions[op]}</button><button className={small} type="button" onClick={cancel}>Cancel</button></div>
    </fieldset>
  </form></>
}
function Library({project}){
  const api=useMemo(()=>designFiles(project.id,authHeader),[project.id])
  const admin=useRole()==='admin'
  const [deleted,setDeleted]=useState(false)
  const [rows,setRows]=useState([]),[history,setHistory]=useState([]),[form,setForm]=useState(null)
  const [search,setSearch]=useState(''),[filter,setFilter]=useState(''),[approved,setApproved]=useState(false)
  const [busy,setBusy]=useState(''),[error,setError]=useState(''),[preview,setPreview]=useState(null)
  const operation=useRef()
  const [thumbs,setThumbs]=useState(true)
  const queue=useMemo(()=>thumbnailQueue(),[api])
  async function run(message,work){
    operation.current?.abort()
    const controller=new AbortController()
    operation.current=controller
    setBusy(message);setError('')
    try{await work(controller.signal)}
    catch(e){if(!controller.signal.aborted)setError(e.message||'Please retry.')}
    finally{if(!controller.signal.aborted)setBusy('')}
  }
  function refresh(showDeleted=deleted){
    run('Loading files…',async signal=>{
      const list=showDeleted?await api.deleted(signal):await api.list(null,signal)
      if(!signal.aborted){setRows(list);setHistory([]);setDeleted(showDeleted)}
    })
  }
  useEffect(()=>{refresh();return ()=>operation.current?.abort()},[api])
  function edit(op,row,expected=row?.version||0){
    setError('')
    setForm({op,row,id:row?.id||crypto.randomUUID(),expected,requestId:crypto.randomUUID()})
  }
  function save(values){
    const {id,requestId,expected,op,row}=form
    run('Preparing…',async signal=>{
      const result=await api.save(op,id,{...values,source:row?.version,expected,requestId,projectRevision:project.revision},setBusy,signal)
      if(signal.aborted)return
      setRows(prev=>[...(['delete','recover'].includes(op)?[]:[result]),...prev.filter(item=>item.id!==id)])
      setForm(null);setHistory([]);setSearch('');setFilter('');setApproved(false)
    })
  }
  function open(row,download,sidecar=false){
    const kind=sidecar||(!download&&row.preview)?'preview':'original'
    const file=row[kind]
    const title=row.title+' · '+row.label,type=PREVIEWS[extension(file.name)]
    if(!download&&type==='model/stl'){
      setError('')
      setPreview({title,type,api,row,kind})
      return
    }
    run('Checking '+file.name+'…',async signal=>{
      const bytes=await api.read(row,kind,signal)
      if(signal.aborted)return
      if(!download){
        setPreview({title,bytes,type})
        return
      }
      const a=document.createElement('a')
      a.download=file.name
      a.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    })
  }
  function item(row,head){
    const old=row.version!==head.version
    const display=row.preview||row.original,type=PREVIEWS[extension(display.name)]
    const expanded=history[0]?.id===row.id
    return <div key={row.version} className={old?'border-l-2 border-warm-grey pl-3 mt-4':'pt-4'}>
      <div className="flex gap-3 items-start">
        <span className="text-[11px] font-semibold bg-ivory-dark rounded p-2 uppercase">{extension(row.original.name)}</span>
        <div className="min-w-0 flex-1 break-words">
          <h3 className="text-base">{row.title} · {row.label}</h3>
          <p className="text-xs text-ink-60 mt-1 break-all">{row.original.name} · {sizeText(row.original.size)}</p>
          <p className="text-xs mt-1">{row.category} · <strong>{old?'Superseded · ':''}{row.status}</strong> · {row.actorLabel} · {row.modifiedAt?'Modified':'OC saved'} {formatOcDateTime(row.modifiedAt||row.at,{},'en-GB')} · Project rev {row.projectRevision}</p>
          <p className="text-sm mt-2">{row.action==='restore'?'Restored from entry '+row.source+' · ':''}{row.note}</p>
        </div>
        {thumbs&&type&&<Thumbnail key={row.id+':'+row.version+':'+display.sha256} api={api} row={row} queue={queue} onOpen={()=>open(row,false)}/>}
      </div>
      <div className="flex flex-wrap mt-3 gap-2">
        {type&&<button className={small} onClick={()=>open(row,false)}>{type==='model/stl'?'View 3D':'Preview'}</button>}
        <button className={small} onClick={()=>open(row,true)}>Download original</button>
        {!old&&row.version>1&&<button className={small} onClick={()=>expanded?setHistory([]):run('Loading versions…',async signal=>setHistory(await api.list(row.id,signal)))}>{expanded?'Hide history':'History ('+row.version+')'}</button>}
        {!project.archived&&deleted&&admin&&!old&&<button className={small} onClick={()=>edit('recover',row)}>Restore file</button>}
        {!project.archived&&!deleted&&(old?(row.status!=='Deleted'&&<button className={small} onClick={()=>edit('restore',row,head.version)}>Restore</button>):<>
          <button className={small} onClick={()=>edit('save',row)}>New revision</button>
          {admin&&row.status==='Draft'&&<button className={small} onClick={()=>edit('approve',row)}>Record approval</button>}
          {admin&&row.status==='Draft'&&<button className={small} onClick={()=>edit('delete',row)}>Delete</button>}
        </>)}
      </div>
      <details className="mt-2 text-xs text-ink-60 break-all"><summary className="cursor-pointer">File details · entry {row.version}</summary>
        <p>OC saved · {formatOcDateTime(row.at,{},'en-GB')}</p><p>File ID · {row.id}</p>SHA-256 · {row.original.sha256}{row.preview&&<p>Preview · {row.preview.name} · {sizeText(row.preview.size)} <button className="underline text-brand-600 p-2" onClick={()=>open(row,true,true)}>Download preview</button></p>}</details>
    </div>
  }
  const matches=rows.filter(r=>(!filter||filter===r.category)&&(!approved||r.status==='Approved')&&
    [r.title,r.label,r.original.name,r.note].join(' ').toLowerCase().includes(search.toLowerCase().trim())).sort(latestModified)
  return <>
    {form&&<AssetEditor form={form} busy={!!busy} onSave={save} cancel={()=>{setForm(null);setError('')}}/>}
    {error&&<p className="my-2 text-sm text-brand-600" role="alert">{error}</p>}
    {busy&&<p className="my-2 text-sm break-all" role="status">{busy}</p>}
    {!form&&<fieldset disabled={!!busy} className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 my-4">
        <input type="search" aria-label="Search design files" className="input flex-1 min-w-[140px]" placeholder="Search files or notes" value={search} onChange={e=>setSearch(e.target.value)}/>
        <select className="input sm:w-auto" aria-label="File category" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
        {deleted?<strong>Deleted files</strong>:<label className="text-sm"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> Approved only</label>}
        <button className="text-sm underline px-2 min-h-[40px]" onClick={()=>refresh()}>Refresh</button>
        {admin&&<button className={small} onClick={()=>{setSearch('');setFilter('');setApproved(false);refresh(!deleted)}}>{deleted?'Back to current files':'Deleted files'}</button>}
        {!deleted&&!project.archived&&<button className="btn-primary text-sm" onClick={()=>edit('save')}>Add file</button>}
      </div>
      {!error&&!busy&&<p className="text-xs text-ink-60">{matches.length?matches.length+(deleted?' deleted':' current')+(matches.length===1?' file':' files'):rows.length?'No matching files.':deleted?'No deleted files.':'No files uploaded yet.'}</p>}
      {[...rows,...history].some(thumbnailType)&&
        <label className="inline-flex items-center gap-2 mt-2 text-xs"><input type="checkbox" checked={thumbs} onChange={e=>setThumbs(e.target.checked)}/> Show thumbnails</label>}
      {matches.map(row=><article key={row.id} className="border-t border-warm-grey mt-3">
        {item(row,row)}
        {history.filter(h=>h.id===row.id&&h.version<row.version).map(h=>item(h,row))}
      </article>)}
    </fieldset>}
    {preview&&<Preview asset={preview} onClose={()=>setPreview(null)}/>}
  </>
}
export default function ProjectAssets({project}){
  const [open,setOpen]=useState(false)
  return <section className="card p-4 md:p-6 mb-4" aria-label="Design files">
    <button aria-expanded={open} className="flex items-center justify-between w-full text-left min-h-[44px]" onClick={()=>setOpen(!open)}>
      <span className="text-lg">Design files &amp; versions</span><span className="text-sm text-brand-600">{open?'Hide':'View files'}</span>
    </button>
    <p className="text-xs text-ink-60">Private to Product Design · Originals, previews and revision history</p>
    {open&&<Library project={project}/>}
  </section>
}
