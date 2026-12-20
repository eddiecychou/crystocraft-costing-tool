import { useState, useEffect } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { customerCurrency } from '../domain/customerCurrency.js'
import { db } from '../firebase'

// Loads the users/{uid} role doc for the signed-in user.
// Returns { profile, loading } where profile is:
//   { role: 'admin' | 'customer', status: 'pending' | 'approved',
//     base_currency, ws_discount_pct, company, contact, email }
// profile is null while loading, or {missing:true} if no doc exists yet.
export function useProfile(user) {
  const [profile, setProfile] = useState(undefined) // undefined = loading

  useEffect(() => {
    if (user === undefined) { setProfile(undefined); return }   // auth still resolving
    if (user === null)      { setProfile(null); return }        // signed out
    setProfile(undefined)
    return onSnapshot(
      doc(db, 'users', user.uid),
      snap => {
        if (!snap.exists()) return setProfile({ missing: true })
        const data = snap.data()
        if (data.role === 'customer') data.base_currency = customerCurrency(data.base_currency)
        setProfile({ id: snap.id, ...data })
      },
      () => setProfile({ missing: true, error: true }),
    )
  }, [user])

  return { profile, loading: profile === undefined }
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
export const isPending    = p => !!p && p.role === 'customer' && p.status !== 'approved'
