import { useCallback, useEffect, useRef, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { listAccountFollowupStates } from '../portalInviteApi'

const noRefresh = () => {}
const BADGE_REFRESH_MS = 5 * 60_000
export { PortalRequestCount } from '../portalRequestContext'

export function usePortalRequestCount(isAdmin) {
  const [state,setState] = useState({count:0,unavailable:false})
  const [pending,setPending] = useState(null)
  const [revision,setRevision] = useState(0)
  const lastCheck = useRef(null)
  const refresh = useCallback(() => setRevision(value => value + 1),[])
  useEffect(() => {
    if (!isAdmin) return
    let alive = true
    lastCheck.current = null
    setPending(null);setState({count:0,unavailable:false})
    const unsubscribe = onSnapshot(query(collection(db,'users'),where('status','==','pending')),
      snap => {if(alive)setPending(snap.docs.filter(doc => doc.data().role === 'customer').map(doc => doc.id))},
      () => {if(alive){setPending(null);setState({count:0,unavailable:true})}})
    return () => {alive=false;unsubscribe()}
  },[isAdmin])
  useEffect(() => {
    if (!isAdmin || !pending) return
    if (pending.length === 0) {
      setState({count:0,unavailable:false})
      return
    }
    if (document.hidden) return
    lastCheck.current = { pending, revision, startedAt: Date.now() }
    let alive = true
    ;(async () => {
      const waiting = new Set()
      for(let i=0;i<pending.length;i+=100){
        const result = await listAccountFollowupStates(pending.slice(i,i+100))
        if(!alive)return
        for(const item of result.states)if(item.waiting)waiting.add(item.uid)
      }
      if(alive)setState({count:pending.filter(uid => !waiting.has(uid)).length,unavailable:false})
    })().catch(() => {if(alive)setState({count:pending.length,unavailable:true})})
    return () => {alive=false}
  },[isAdmin,pending,revision])
  useEffect(() => {
    if (!isAdmin || !pending?.length) return
    let timer
    function refreshIfDue() {
      if (document.hidden) return
      const check = lastCheck.current
      const now = Date.now()
      if (check?.pending === pending && check.revision === revision && now - check.startedAt < BADGE_REFRESH_MS) return
      // Reserve the refresh immediately: focus and visibility can fire before
      // React has run the effect for the new revision.
      lastCheck.current = { pending, revision, startedAt: now }
      refresh()
    }
    function startTimer() {
      if (!document.hidden) timer = window.setInterval(refreshIfDue, BADGE_REFRESH_MS)
    }
    function onVisibilityChange() {
      window.clearInterval(timer)
      refreshIfDue()
      startTimer()
    }
    startTimer()
    window.addEventListener('focus', refreshIfDue)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshIfDue)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  },[isAdmin,pending,revision,refresh])
  return isAdmin ? {...state,refresh} : {count:0,unavailable:false,refresh:noRefresh}
}
