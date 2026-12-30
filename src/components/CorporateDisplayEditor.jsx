import { useState } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { useSortable, SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, GripVertical, Pin } from 'lucide-react'
import { cardImageUrl } from '../cardImageUrl'
import GiftCoverPicker from './GiftCoverPicker'
import { classifyGift, giftGroups } from '../domain/giftCategories'
import { coverFor, sortDisplay } from '../domain/corporateDisplay'
import { visibleCorporate } from '../domain/corporatePublication'
import { saveDisplay } from '../corporateDisplaySave'
import { db } from '../firebase'

function prepare(cards, plan) {
  return cards.map(({ title, rows }) => ({
    id: rows[0].product.id,
    title: title || rows[0].product.name,
    rows: rows.map(row => ({ ...row, active: row.product.active !== false })),
    pinned: plan.pinned.includes(rows[0].product.id),
    cover: rows.length > 1 ? rows.find(r => plan.covers.includes(r.product.id))?.product.id || '' : '',
  }))
}

function DisplayRow({ card, choosePhoto, index, first, last, move, togglePin, update }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id:card.id })
  const { title, rows, pinned, cover } = card
  const members = rows.map(({ product, active }) => ({ ...product, active }))
  const preview = coverFor(members, { covers:[cover] })
  const hidden = !members.some(visibleCorporate)
  const button = 'p-2 min-h-10 rounded hover:bg-brand-50 disabled:opacity-30'
  return <li ref={setNodeRef} style={{ transform:CSS.Transform.toString(transform), transition }}
    className={'relative bg-white border-b border-ivory-dark py-3 px-2 ' + (isDragging ? 'z-10 shadow-lg' : '')}>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={button+' touch-none cursor-grab'} ref={setActivatorNodeRef}
        {...attributes} {...listeners} aria-label={'Drag '+title}><GripVertical size={18}/></button>
      <span className="text-xs text-ink-60 tabular-nums">{index + 1}</span>
      {choosePhoto ? <button type="button" className="text-xs text-brand-600 min-h-11 w-12" aria-label={'Photos for '+title}
        onClick={()=>choosePhoto({id:preview.id})}>
        {preview.heroImage && <img alt="" loading="lazy" src={cardImageUrl(preview.heroImage,160)} className="w-12 h-12 object-contain"/>}
        Photos
      </button> : preview.heroImage && <img alt="" loading="lazy" src={preview.heroImage} className="w-12 h-12 object-contain"/>}
      <div className="flex-1 min-w-24 break-words">
        <p className="font-medium">{title}</p>
        <p className="text-xs text-ink-60">{preview.category}{hidden && ' · Hidden from portal'}</p>
      </div>
      <div className="flex items-center gap-1 ml-auto w-full justify-end sm:w-auto">
        <button type="button" className={button+' flex items-center gap-1 text-brand-600'} aria-pressed={pinned}
          onClick={togglePin} aria-label={(pinned ? 'Unpin ' : 'Pin ')+title}>
          <Pin size={15} fill={pinned ? 'currentColor' : 'none'}/>{pinned ? 'Unpin' : 'Pin'}
        </button>
        <button type="button" disabled={first} className={button} aria-label={'Move '+title+' up'} onClick={()=>move(index-1)}><ArrowUp size={16}/></button>
        <button type="button" disabled={last} className={button} aria-label={'Move '+title+' down'} onClick={()=>move(index+1)}><ArrowDown size={16}/></button>
      </div>
    </div>
    {!choosePhoto && rows.length > 1 && <div className="sm:ml-12 flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
      <label className="min-w-0 w-full sm:w-auto text-xs">Cover
        <select className="input w-full sm:w-auto sm:ml-2 max-w-full" aria-label={'Cover for '+title}
          value={cover} onChange={e=>update({ cover:e.target.value })}>
          <option value="">First visible version</option>
          {rows.map(({product,label}, i) => <option key={product.id} value={product.id} disabled={!visibleCorporate(members[i])}>
            {label}{!visibleCorporate(members[i]) && ' (hidden)'}
          </option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-x-4 items-center min-w-0 break-words">
        <span className="w-full sm:w-auto text-xs text-ink-60">Visible in catalogue</span>
        {rows.map(({ product, label, active }, i) => {
          const available = visibleCorporate({ ...product, active:true })
          return <label key={product.id} className="inline-flex items-center gap-2 min-h-10 text-xs break-all">
            <input type="checkbox" className="w-4 h-4" checked={active && available} disabled={!available}
              onChange={e=>update({rows:rows.map((r,j)=>j===i ? {...r, active:e.target.checked} : r)})}/>
            {label}
          </label>
        })}
      </div>
    </div>}
  </li>
}

const signature = cards => JSON.stringify(cards.map(c => c.rows.map(({product:p}) =>
  [p.id,p.name,p.status,p.active,p.portal_group,p.category])))

function categoryOf(card) {
  const visible = card.rows.filter(r=>visibleCorporate({...r.product, active:r.active}))
  if (!visible.length) return ''
  return classifyGift({name:visible.length>1 ? card.title : visible[0].product.name})[0]
}

export default function CorporateDisplayEditor({ cards, plan, revision, categories = {}, close }) {
  const [initial] = useState(()=>({ signature:signature(cards), revision, items:prepare(cards,plan) }))
  const [all, setAll] = useState(initial.items)
  const [requested,choosePhoto] = useState(null)
  const [drafts, setDrafts] = useState({})
  const groups = giftGroups.map(g=>({...g, cards:all.filter(c=>categoryOf(c)===g.id)})).filter(g=>g.cards.length)
  const [scope,setScope] = useState(()=>groups[0]?.id || '')
  const group = groups.find(g=>g.id===scope)
  const config = drafts[scope] || categories[scope] || {}
  const items = !group ? all : config.order?.length
    ? sortDisplay(group.cards,config,c=>c.id).map(c=>({...c,pinned:config.pinned.includes(c.id)}))
    : group.cards
  function editCategory(patch) {
    setDrafts({...drafts,[scope]:{order:[],pinned:[],...config,...patch}})
  }
  function setItems(next) {
    if (!group) return setAll(next)
    const ids = rows=>rows.flatMap(c=>c.rows.map(r=>r.product.id))
    editCategory({order:ids(next), pinned:ids(next.filter(c=>c.pinned))})
  }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const stale = initial.revision !== revision || initial.signature !== signature(cards)
  const sensors = useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}),
    useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}))
  const pins = items.filter(c=>c.pinned).length
  function move(from,to) {
    if (busy || from === to || !items[from] || !items[to]) return
    const limit = items[from].pinned ? Math.min(to,pins-1) : Math.max(to,pins)
    setItems(arrayMove(items,from,limit))
  }
  function togglePin(i) {
    const next = items.slice()
    const [item] = next.splice(i,1)
    next.splice(item.pinned ? pins-1 : 0,0,{ ...item,pinned:!item.pinned })
    setItems(next)
  }
  async function save() {
    const changes = all.flatMap(c=>c.rows.filter(r=>r.active !== (r.product.active !== false))
      .map(r=>(r.active ? 'Show ' : 'Hide ')+r.product.name))
    if (changes.length && !window.confirm('Update catalogue visibility?\n'+changes.join('\n'))) return
    setBusy(true)
    setError('')
    try {
      await saveDisplay(db,all,initial.revision,drafts,all!==initial.items)
      close(true)
    } catch (err) {
      setError(err.message || 'Could not save display order.')
      setBusy(false)
    }
  }
  return <div className="p-3 md:p-6 text-sm max-w-5xl mx-auto">
    <div className="sm:sticky sm:top-0 z-20 bg-white border-b border-ivory-dark p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg w-full sm:w-auto sm:mr-auto">Display order</h1>
        <button className="btn-secondary" disabled={busy} onClick={()=>close(false)}>Cancel</button>
        <button className="btn-primary" disabled={busy || stale || (all===initial.items && !Object.keys(drafts).length)} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
      </div>
      <label className="mt-3 flex items-center gap-3">
        <span className="font-medium">Category</span>
        <select className="input min-w-0 flex-1" aria-label="Display category" value={scope} disabled={busy || stale} onChange={e=>{choosePhoto(null);setScope(e.target.value);window.scrollTo({top:0})}}>
          {groups.map(g=><option key={g.id} value={g.id}>{g.label} ({g.cards.length}){drafts[g.id]?' · Edited':''}</option>)}
          <option value="">All gifts · Default order &amp; visibility</option>
        </select>
      </label>
      <p className="mt-2 text-xs text-ink-70">{group
        ? 'Drag or pin products in this category. Save changes to apply all edited categories.'
        : 'Set the default order, product versions and visibility. Saved category orders stay independent.'}</p>
      {!busy && (stale || error) && <p role="alert" className="mt-2">{stale ? 'Catalogue changed. Cancel and reopen to review the latest products.' : error}</p>}
    </div>
    <fieldset disabled={busy || stale} className="min-w-0">
      {group && <GiftCoverPicker requested={requested} key={scope} photo={config.photo}
        fallback={config.fallback} onChange={editCategory}
        products={items.flatMap(c=>c.rows.filter(r=>visibleCorporate({...r.product,active:r.active}))
          .map(({product,label})=>({id:product.id,name:product.name,label})))}/>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({active,over})=>{
        if (over) move(items.findIndex(c=>c.id===active.id),items.findIndex(c=>c.id===over.id))
      }}>
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          <ol>{items.map((card,i)=><DisplayRow choosePhoto={group ? choosePhoto : null} key={card.id} card={card} index={i}
            first={i===0 || i===pins} last={i===items.length-1 || i===pins-1}
            move={to=>move(i,to)} togglePin={()=>togglePin(i)}
            update={patch=>setItems(items.map(c=>c===card ? {...c,...patch} : c))}/>)}</ol>
        </SortableContext>
      </DndContext>
    </fieldset>
  </div>
}
