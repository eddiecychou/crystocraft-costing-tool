import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Exercise the real recorder against a private Auth session and write spy.
const bundle = await build({
  entryPoints: ['src/authActivity.js'], bundle: true, write: false, format: 'cjs',
  plugins: [{ name: 'fictional-activity', setup(b) {
    b.onResolve({ filter: /^(\.\/firebase|firebase\/firestore)$/ }, a => ({ path: a.path, namespace: 'mock' }))
    b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: `
      export const auth = session, db = {}, doc = (_, c, uid) => [c,uid],
        runTransaction = (_, apply, options) => {
          if (options.maxAttempts !== 1) throw Error("Unexpected automatic retry")
          return apply({update: write, get: read})
        }, serverTimestamp = () => 'server', increment = n => ({increment:n})
    ` }))
  } }],
})

function fixture(onWrite, onRetry, read) {
  const user = { uid: 'fictional', getIdToken: async () => 'test' }
  const auth = { currentUser: user }
  const writes = []
  const module = {}
  const write = (...args) => { writes.push(args); return onWrite?.(writes.length) }
  const timer = (resolve, delay) => { onRetry?.(auth, delay); resolve() }
  Function('module', 'session', 'write', 'read', 'setTimeout', bundle.outputFiles[0].text)(module, auth, write, read, timer)
  return { auth, user, writes, recorder: module.exports.createLoginRecorder }
}

test('one activity per auth event even across route changes, live snapshots and retries', async () => {
  const { user, writes, recorder } = fixture()
  const record = recorder(user)
  await Promise.all([record(), record()])
  await record()
  assert.deepEqual(writes, [[['users', user.uid], { last_login_at: 'server', login_count: { increment: 1 } }]])
  await recorder(user)()
  assert.equal(writes.length, 2, 'a new session for the same user must still count')
})

test('wait for token, retry a rejected write once and never fail login', async () => {
  const delays = []
  const { user, writes, recorder } = fixture(() => { throw Error('offline') }, (_, ms) => delays.push(ms))
  let tokens = 0
  user.getIdToken = async () => { tokens++ }
  const record = recorder(user)
  const done = record()
  assert.equal(writes.length, 0)
  await done
  await record()
  assert.equal(tokens, 2)
  assert.equal(writes.length, 2)
  assert.deepEqual(delays, [1500])
})

test('discard stale token and retry callbacks across sign-out and account switches', async () => {
  for (const replacement of [null, { uid: 'other' }, { uid: 'fictional' }]) {
    const f = fixture()
    const done = f.recorder(f.user)()
    f.auth.currentUser = replacement
    await done
    assert.equal(f.writes.length, 0)
    const g = fixture(() => { throw Error('offline') }, auth => { auth.currentUser = replacement })
    await g.recorder(g.user)()
    assert.equal(g.writes.length, 1)
  }
})

test('only an uncertain retry rechecks the counter and skips an acknowledged increment', async () => {
  for (const count of [7, 8]) {
    let reads = 0
    const { user, writes, recorder } = fixture(n => {
      if (n === 1) throw Error('response lost')
    }, undefined, async () => {
      reads++
      return { exists: () => true, data: () => ({ login_count: count }) }
    })
    await recorder(user)(7)
    assert.equal(reads, 1)
    assert.equal(writes.length, count === 7 ? 2 : 1)
  }
})
