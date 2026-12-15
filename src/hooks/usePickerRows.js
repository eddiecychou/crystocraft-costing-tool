import { useEffect, useState } from 'react'

// Share the in-flight request when the user closes and reopens on the same page.
// An empty result is valid. A failed request must be retryable.
export function createPickerLoader(fetchRows) {
  let pending
  return function load(refresh = false) {
    if (!pending || refresh) {
      const request = fetchRows()
      pending = request
      request.catch(() => { if (pending === request) pending = null })
    }
    return pending
  }
}

// Only mounted while a picker is visible. The parent owns the loader.
export function usePickerRows(load) {
  const [attempt, setAttempt] = useState(0)
  const [rows, setRows] = useState(null)

  useEffect(() => {
    let active = true
    setRows(null)
    load(attempt > 0).then(
      rows => { if (active) setRows(rows) },
      () => { if (active) setRows(false) },
    )
    return () => { active = false }
  }, [load, attempt])

  return { rows, refresh: () => setAttempt(n => n + 1) }
}
