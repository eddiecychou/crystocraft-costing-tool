import { useEffect } from 'react'

export default function useLeaveWarning(active) {
  useEffect(() => {
    if (!active) return
    const confirmLeave = () => window.confirm('Leave this quotation with unsaved changes?')
    const unload = e => { e.preventDefault(); e.returnValue = '' }
    const click = e => {
      const link = e.target.closest?.('a[href]')
      if (!link || link.target || link.download || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      if (link.origin === location.origin && link.href !== location.href && !confirmLeave()) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    // BrowserRouter listens to popstate. On cancellation, restore the original
    // history entry before the router can replace the editor.
    const index = window.history.state?.idx
    let restoring = false
    const back = e => {
      if (restoring) { restoring = false; e.stopImmediatePropagation(); return }
      const delta = index - e.state?.idx
      if (delta && !confirmLeave()) {
        e.stopImmediatePropagation()
        restoring = true
        window.history.go(delta)
      }
    }
    window.addEventListener('beforeunload', unload)
    window.addEventListener('popstate', back, true)
    document.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('beforeunload', unload)
      window.removeEventListener('popstate', back, true)
      document.removeEventListener('click', click, true)
    }
  }, [active])
}
