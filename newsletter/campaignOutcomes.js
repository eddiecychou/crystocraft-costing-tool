// Older campaign writes used dot-separated field paths containing the recipient
// ID, so part of an email address could be stored under nested keys.
export function campaignOutcomes(data) {
  const outcomes = new Map()
  function collect(fields, prefix = '') {
    for (const [key, value] of Object.entries(fields || {})) {
      const id = prefix ? prefix + '.' + key : key
      if (typeof value === 'string') outcomes.set(id, value)
      else if (value && typeof value === 'object' && !Array.isArray(value)) collect(value, id)
    }
  }
  collect(data)
  return outcomes
}
