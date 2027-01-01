import { doc, runTransaction, serverTimestamp, increment } from 'firebase/firestore'
import { db, auth } from './firebase'

// One recorder per auth transition (fresh sign-in or restored session).
// Start only after the server profile arrives. A pending local stamp on that
// same document would otherwise prevent useProfile from trusting it.
export function createLoginRecorder(user) {
  let started = false
  return previousCount => {
    if (started || auth.currentUser !== user) return
    started = true
    return stampLogin(user, previousCount)
  }
}

// Two things this has to survive, both of which used to lose ~60% of customer
// stamps silently (2026-09-10 audit: 26 of 43 customers had an Auth sign-in
// with no doc stamp):
//   1. The token race — onAuthStateChanged can fire a tick before the
//      Firestore SDK has the ID token wired to its connection, so the write
//      goes out unauthenticated and 403s. `getIdToken()` first forces the
//      token to be ready.
//   2. A transient permission-denied / offline blip — one delayed retry.
// The firestore.rules self-update path now also has a dedicated
// affectedKeys().hasOnly(['last_login_at','login_count']) clause, so an
// unrelated odd field on the doc can't deny the stamp either.
async function stampLogin(user, previousCount) {
  let attemptedCommit = false
  async function write() {
    if (auth.currentUser !== user) return
    await user.getIdToken()
    if (auth.currentUser !== user) return
    // A persisted updateDoc can replay an already committed increment if a
    // reload beats its acknowledgement. Commit directly without an IndexedDB
    // write queue or an extra read on the normal path.
    await runTransaction(db, async tx => {
      if (auth.currentUser !== user) throw new Error('Login session changed')
      const ref = doc(db, 'users', user.uid)
      // A lost response can mean the first write actually succeeded. Only on
      // retry, compare with the verified profile before incrementing again.
      if (attemptedCommit && previousCount !== undefined) {
        const current = await tx.get(ref)
        if (!current.exists() || (current.data().login_count ?? 0) !== previousCount) return
        if (auth.currentUser !== user) throw new Error('Login session changed')
      }
      attemptedCommit = true
      tx.update(ref, {
        last_login_at: serverTimestamp(),
        login_count: increment(1),
      })
    }, { maxAttempts: 1 })
  }
  try {
    await write()
  } catch {
    if (auth.currentUser !== user) return
    await new Promise(r => setTimeout(r, 1500))
    if (typeof window !== 'undefined' && window.navigator.onLine === false) {
      await new Promise(resolve => window.addEventListener('online', resolve, { once: true }))
    }
    try { await write() } catch { /* best effort, never block access */ }
  }
}
