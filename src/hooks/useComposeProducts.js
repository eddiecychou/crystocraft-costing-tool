import { useEffect, useRef, useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { loadBlogProducts } from '../productSource'

// The staff composer includes named Corporate Gifts regardless of active status.
// Keep its original scope rather than using the narrower blog filter for gifts.
async function loadCorporate() {
  const snapshot = await getDocs(collection(db, 'products'))
  return snapshot.docs.map(doc => {
    const { name, product_name, category, description } = doc.data()
    if (!name) return { id: doc.id, source: 'corporate', name: product_name || '', enquiryOnly: true }
    return { id: doc.id, source: 'corporate', name, category: category || '', description: description || '' }
  }).filter(product => product.name)
}

async function loadRange() {
  const designs = await loadBlogProducts('range')
  return designs.map(p => ({
    id: p.id, source: 'range', name: p.name || '', category: p.category || 'Crystocraft Range', description: p.description || '',
  })).filter(product => product.name)
}

// CustomerDetailPage is keyed by customer ID. Retain only this visit's picker
// fields and share in-flight requests when the search changes or reopens.
export default function useComposeProducts(needed) {
  const sources = useRef({})
  const [status, setStatus] = useState('idle')
  const [interests, setInterests] = useState([])
  const [products, setProducts] = useState([])

  useEffect(() => {
    if (needed && status === 'idle') setStatus('loading')
  }, [needed, status])

  useEffect(() => {
    if (status !== 'loading') return
    let active = true
    const cache = sources.current
    cache.corporate ??= loadCorporate().catch(error => { delete cache.corporate; throw error })
    cache.range ??= loadRange().catch(error => { delete cache.range; throw error })
    Promise.all([cache.corporate, cache.range]).then(([corporate, range]) => {
      if (!active) return
      // Only Enquiries historically accepts product_name in place of name.
      const sorted = [...corporate, ...range].sort((a, b) => a.name.localeCompare(b.name))
      setInterests(sorted)
      setProducts(sorted.filter(p => !p.enquiryOnly))
      setStatus('ready')
    }).catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [status])

  return {
    products, interests, status,
    request: () => setStatus(current => current === 'idle' ? 'loading' : current),
    retry: () => setStatus('loading'),
  }
}
