import { useEffect, useMemo, useRef, useState } from 'react'
import { collection, doc, getDoc, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { normGallery } from '../constants'

function productCard(snapshot) {
  if (snapshot.ref.parent.id === 'products') {
    const p = snapshot.data()
    return { collection: 'products', id: snapshot.id, name: p.name || snapshot.id, image: p.heroImage || '' }
  }
  const p = snapshot.data()
  return {
    collection: 'range_products', id: snapshot.id,
    name: p.design_name || p.description || p.design_code || snapshot.id,
    image: normGallery(p.gallery)[0]?.url || '',
  }
}

// Each catalogue loads independently so a retry never repeats the other scan.
function useCatalogue(proposal, catalogue) {
  const [cards, setCards] = useState([])
  const [status, setStatus] = useState('idle')
  const byId = useRef(new Map())
  const ids = JSON.stringify([...new Set((proposal?.sections || []).flatMap(s => s.product_refs)
    .filter(r => r?.collection === catalogue && typeof r.id === 'string' && r.id && !r.id.includes('/'))
    .map(r => r.id))].sort())

  useEffect(() => {
    if (status !== 'idle' || ids === '[]') return
    let active = true
    const cache = byId.current
    const requests = JSON.parse(ids).map(id => {
      if (!cache.has(id)) {
        cache.set(id, getDoc(doc(db, catalogue, id))
          .then(snap => snap.exists() ? productCard(snap) : null)
          .catch(() => { cache.delete(id); return null }))
      }
      return cache.get(id)
    })
    Promise.all(requests).then(rows => { if (active) setCards(rows.filter(Boolean)) })
    return () => { active = false }
  }, [catalogue, ids, status])

  useEffect(() => {
    if (status !== 'loading') return
    let active = true
    getDocs(collection(db, catalogue)).then(snap => {
      if (!active) return
      setCards(snap.docs.map(productCard))
      setStatus('ready')
      byId.current.clear()
    }).catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [catalogue, status])

  return { cards, status, load() { setStatus('loading') } }
}

// The parent is keyed by customer. Keep saved references separate from picker data.
export default function useProposalProducts(proposal) {
  const range = useCatalogue(proposal, 'range_products')
  const gifts = useCatalogue(proposal, 'products')
  const products = useMemo(() => [...range.cards, ...gifts.cards], [range.cards, gifts.cards])
  const failed = [range.status === 'error' && 'Crystocraft Range', gifts.status === 'error' && 'Corporate Gifts'].filter(Boolean)
  const load = status => {
    for (const catalogue of [range, gifts]) if (catalogue.status === status) catalogue.load()
  }
  return {
    products,
    loading: range.status === 'loading' || gifts.status === 'loading',
    error: failed.length ? failed.join(' and ') + ' could not be loaded.' : '',
    open: () => load('idle'),
    retry: () => load('error'),
  }
}
