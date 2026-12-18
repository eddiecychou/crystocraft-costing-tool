import { rangeLink } from './crystalReservation.js'

const transient = new Set(['unavailable', 'deadline-exceeded', 'aborted', 'network-request-failed'])

export function previewWarning(code, subject) {
  switch (code) {
    case 'permission-denied': return subject + ' access denied. Ask an administrator to check permissions.'
    case 'unauthenticated': return 'Sign in again to check ' + subject + '.'
    case 'deadline-exceeded': return subject + ' timed out. Retry when the connection improves.'
    case 'not-found': return subject + ' not found. Check the saved link.'
    case 'resource-exhausted': return subject + ' request limit reached. Retry later.'
    default: return transient.has(code) ? subject + ' unavailable. Check the connection and retry.'
      : 'Could not load ' + subject + '. Retry or check manually.'
  }
}

// Use separate deadlines for the order and each product. Late Firestore reads
// cannot replace a newer attempt. Retry only failed reads, once.
async function readOnce(read, timeoutMs) {
  let timer
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject({ code: 'deadline-exceeded' }), timeoutMs)
    })
    const data = await Promise.race([read(), timeout])
    return data == null ? { error: 'not-found' } : { data }
  } catch (e) {
    return { error: e?.code || 'unknown' }
  } finally {
    clearTimeout(timer)
  }
}

export async function loadCrystalPreview({ readLines, readProduct, publish, active, timeoutMs = 6000, pauseMs = 400 }) {
  const pause = () => new Promise(resolve => setTimeout(resolve, pauseMs))
  let order = await readOnce(readLines, timeoutMs)
  if (!active()) return
  if (transient.has(order.error)) {
    publish({ retrying: true })
    await pause()
    if (!active()) return
    order = await readOnce(readLines, timeoutMs)
  }
  if (!active()) return
  if (order.error) return publish({ error: previewWarning(order.error, 'Order lines') })

  const lines = order.data
  const products = new Map()
  const failures = new Map()
  let ids = [...new Set(lines.filter(l => l.line_type !== 'non_product' && l.match_status !== 'unmatched')
    .map(rangeLink).filter(Boolean))]
  for (let round = 0; round < 2; round++) {
    const results = await Promise.all(ids.map(id => readOnce(() => readProduct(id), timeoutMs)))
    if (!active()) return
    const retry = []
    results.forEach(({ data, error }, i) => {
      const id = ids[i]
      if (!error) {
        products.set(id, data)
        failures.delete(id)
      } else if (!round && transient.has(error)) {
        retry.push(id)
        failures.set(id, 'Retrying product lookup…')
      } else {
        failures.set(id, previewWarning(error, 'Range product'))
      }
    })
    publish({ lines, products: new Map(products), failures: new Map(failures), retrying: retry.length > 0 })
    if (!retry.length) return
    ids = retry
    await pause()
    if (!active()) return
  }
}
