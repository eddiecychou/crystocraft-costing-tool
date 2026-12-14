import { useEffect, useRef, useState } from 'react'
import { loadCustomers } from '../domain/customer'
import { loadBlogProducts } from '../productSource'

// Only the pickers reuse results. Each Generate needs current eligibility and holds.
export function useDraftCustomers(needed) {
  const [customers, setCustomers] = useState(null)
  const [error, setError] = useState('')
  const latest = useRef(0)

  async function refresh() {
    const request = ++latest.current
    setError('')
    try {
      const rows = await loadCustomers({ requireServer: true })
      if (request !== latest.current) return null
      setCustomers(rows)
      return rows
    } catch {
      if (request === latest.current) {
        setCustomers(null)
        setError('Could not verify customers. Retry before selecting recipients or generating drafts.')
      }
      return null
    }
  }

  useEffect(() => {
    if (needed && !latest.current) refresh()
  }, [needed])
  return { customers, error, refresh }
}

export function useDraftProducts(open) {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('idle')
  const started = useRef(false)
  async function retry() {
    if (started.current) return
    started.current = true
    setStatus('loading')
    try {
      const [corporate, range] = await Promise.all([loadBlogProducts('corporate'), loadBlogProducts('range')])
      setProducts([...corporate, ...range])
      setStatus('ready')
    } catch {
      started.current = false
      setStatus('error')
    }
  }
  useEffect(() => {
    if (open) retry()
  }, [open])
  return { products, status, retry }
}
