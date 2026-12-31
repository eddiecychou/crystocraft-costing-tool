import { useState, useEffect } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { customerCurrency } from '../domain/customerCurrency.js'
import { db } from '../firebase'

const RETRY_DELAYS = [600, 1800]
const PROFILE_TIMEOUT = 12000

// Read only. Neither a cached profile nor a listener error establishes access
// or a pending application. A stopped Firestore listener must be reattached.
export function useProfile(user) {
  const [result, setResult] = useState()
  const [attempt, setAttempt] = useState(0)
  const retry = () => setAttempt(n => n + 1)

  useEffect(() => {
    if (!user) return
    let active = true
    let unsubscribe, retryTimer, timeout
    let failures = 0
    const show = profile => setResult({ user, attempt, profile })
    const unavailable = () => show({ error: true })

    function waitForServer() {
      clearTimeout(timeout)
      // Keep listening. A slow connection can still recover without a click.
      timeout = setTimeout(unavailable, PROFILE_TIMEOUT)
    }

    function failed(error) {
      if (!active) return
      if (failures === RETRY_DELAYS.length) {
        clearTimeout(timeout)
        unavailable()
        return
      }
      show(undefined)
      waitForServer()
      const refresh = ['permission-denied', 'unauthenticated'].includes(error?.code)
      retryTimer = setTimeout(() => listen(refresh), RETRY_DELAYS[failures++])
    }

    async function listen(refresh) {
      try {
        await user.getIdToken(refresh)
        if (!active) return
        unsubscribe = onSnapshot(doc(db, 'users', user.uid), { includeMetadataChanges: true }, snap => {
          if (!active || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return
          clearTimeout(timeout)
          failures = 0
          if (!snap.exists()) return show({ missing: true })
          const data = snap.data()
          if (data.role === 'customer') data.base_currency = customerCurrency(data.base_currency)
          show({ ...data, id: snap.id })
        }, failed)
      } catch (error) {
        failed(error)
      }
    }

    waitForServer()
    listen(attempt > 0)
    return () => {
      active = false
      clearTimeout(timeout)
      clearTimeout(retryTimer)
      unsubscribe?.()
    }
  }, [user, attempt])

  const profile = user === null ? null
    : result?.user === user && result?.attempt === attempt ? result.profile : undefined
  return { profile, loading: profile === undefined, retry }
}

export const isAdmin      = p => !!p && p.role === 'admin'
// V8.14 — the flat internal role; access is p.modules[] (see src/access.js).
export const isStaffRole  = p => !!p && p.role === 'staff'
// Any internal login (not a customer) — the set that lands in the
// operation-center app rather than the Storefront. Per-capability access is
// decided by p.modules[] via src/access.js; this is only the coarse
// "one of our people" test.
export const isStaff      = p => isAdmin(p) || isStaffRole(p)
export const isApproved   = p => !!p && p.role === 'customer' && p.status === 'approved'
export const isPending    = p => !!p && p.role === 'customer' && p.status === 'pending'
