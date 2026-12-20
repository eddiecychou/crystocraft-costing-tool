import { createContext, useContext, useState, useEffect } from 'react'
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import {fabricCartKey} from '../domain/crystalFabric'

const sameItem = (a, t, id) => a.type === t && a.id === id

// A cart line is one orderable SKU: design + plating finish + crystal colour.
// Two variations of the same design are therefore distinct lines.
export const cartKey = i => i.type === 'figurine' && i.order_mode
  ? JSON.stringify([i.type, i.id, i.finish_sku || i.finish || '', i.color || '', i.order_mode])
  : i.type === 'corporate' && i.option_key ? JSON.stringify([i.type, i.id, i.option_key])
  : i.type==='crystal_fabric' ? fabricCartKey(i) : i.type==='crystal_component' ? JSON.stringify([i.type,i.id,i.variant_id||'',i.swatch_sample_id||'']) : `${i.type}:${i.id}:${i.finish || ''}:${i.color || ''}`

// MOQ groups every variation AND format that shares one design body. The design
// number is taken from design_no (falling back to the middle of the item code,
// e.g. "D0002-236" -> "0002") and normalised so "0002" and 2 collapse together.
export const designGroupKey = i => {
  if (i.type !== 'figurine') return `${i.type}:${i.id}`
  let raw = i.design_no != null && i.design_no !== '' ? String(i.design_no) : ''
  if (!raw) {
    const code = String(i.code || '')
    const base = code.includes('-') ? code.slice(0, code.lastIndexOf('-')) : code
    const m = base.match(/(\d+)/)
    raw = m ? m[1] : ''
  }
  const norm = /^\d+$/.test(raw) ? String(parseInt(raw, 10)) : raw
  return norm ? `figurine:${norm}` : `figurine:${i.id}`
}

// The normalised design number for an item (e.g. "0002"/2 -> "2"), matching
// designGroupKey. Used to deep-link the shop to all formats of one design.
export const designNumberOf = i => {
  const k = designGroupKey(i)
  return k.startsWith('figurine:') ? k.slice('figurine:'.length) : ''
}

// The format code (what the design is built into: freestand 001, music box 033,
// bible…). Taken from format_code, else the last segment of the item code
// ("D0002-236" -> "236").
export const formatCodeOf = i => {
  if (i.format_code != null && i.format_code !== '') return String(i.format_code)
  const code = String(i.code || '')
  const seg = code.includes('-') ? code.slice(code.lastIndexOf('-') + 1) : ''
  return /^\d+$/.test(seg) ? seg : ''
}

// MOQ groups for the format base component: every design that shares one format
// (e.g. all music boxes) pools toward that component's minimum run.
export const formatGroupKey = i =>
  i.type === 'figurine' && formatCodeOf(i) ? `fmt:${formatCodeOf(i)}` : `${i.type}:${i.id}`

// ---- Enquiry cart (localStorage-backed) --------------------------------
const CartCtx = createContext(null)

export function CartProvider({ uid, children }) {
  if (!uid) return null
  return <BuyerCart key={uid} uid={uid}>{children}</BuyerCart>
}

function BuyerCart({ uid, children }) {
  // The old shared cc_cart has no owner. Never load it into a buyer's draft.
  const storageKey = `cc_cart:${uid}`
  const [items, setItems] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || '[]')
      // Backfill keys for any lines saved before SKU-level keying existed.
      return raw.map(i => ({ ...i, key: i.key || cartKey(i) }))
    } catch { return [] }
  })
  useEffect(() => {
    try {
      if (items.length) localStorage.setItem(storageKey, JSON.stringify(items))
      else localStorage.removeItem(storageKey)
    } catch {}
  }, [items, storageKey])

  const add = item => setItems(prev => {
    const key = cartKey(item)
    if (prev.some(i => cartKey(i) === key)) return prev
    return [...prev, { qty: 1, note: '', ...item, key }]
  })
  const remove = key => setItems(prev => prev.filter(i => i.key !== key))
  const update = (key, patch) => setItems(prev => prev.map(i => i.key === key ? { ...i, ...patch } : i))
  const clear = () => setItems([])
  // has() accepts an item-like { type, id, finish, color }.
  const has = item => items.some(i => cartKey(i) === cartKey(item))

  return <CartCtx.Provider value={{ uid, items, add, remove, update, clear, has, count: items.length }}>{children}</CartCtx.Provider>
}
export const useCart = () => useContext(CartCtx)

// ---- Favourites (Firestore favourites/{uid}) ---------------------------
const FavCtx = createContext(null)

export function FavouritesProvider({ uid, children }) {
  const [items, setItems] = useState([])
  useEffect(() => {
    if (!uid) return
    return onSnapshot(doc(db, 'favourites', uid),
      s => setItems(s.exists() ? (s.data().items || []) : []),
      () => setItems([]))
  }, [uid])

  const toggle = async item => {
    if (!uid) return
    const exists = items.some(i => sameItem(i, item.type, item.id))
    const next = exists
      ? items.filter(i => !sameItem(i, item.type, item.id))
      : [...items, { type: item.type, id: item.id, name: item.name, code: item.code || '', image: item.image || '',
          ...(item.type === 'corporate' && item.has_options ? { has_options: true } : {}) }]
    await setDoc(doc(db, 'favourites', uid), { items: next, updatedAt: serverTimestamp() }, { merge: true })
  }
  const has = (type, id) => items.some(i => sameItem(i, type, id))

  return <FavCtx.Provider value={{ items, toggle, has, count: items.length }}>{children}</FavCtx.Provider>
}
export const useFavourites = () => useContext(FavCtx)
