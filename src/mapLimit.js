// Bounded concurrency. The whole range is hundreds of images; firing them all
// at once buries the proxy and the browser, and doing them one at a time is
// unbearably slow. Six is enough to saturate without either.
export async function mapLimit(items, limit, fn, onProgress) {
  const out = new Array(items.length)
  let next = 0, done = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i], i)
      onProgress?.(++done, items.length)
    }
  }))
  return out
}
