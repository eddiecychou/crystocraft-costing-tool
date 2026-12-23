import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { prepareOriginal } from './original.mjs'
import { handleMcpProductSupply } from '../../netlify/edge-functions/lib/mcpProductSupply.js'
import { digest } from '../../netlify/edge-functions/lib/quoteOriginal.js'

const alt = 'add_alternative_supplier_quote'
const attach = 'attach_original_supplier_quote_file'
const target = { product_id: 'demo', component_id: 'part', supplier_id: 'other', request_id: crypto.randomUUID() }
const offer = { ...target, unit_cost: 5, unit_cost_currency: 'CNY', quoted_quantity: 300, source_notes: 'Fictional offer', volume_tiers: [{ min_qty: 500, unit_cost: 4 }] }
const bytes = Buffer.from('%PDF-1.7\nfictional\n%%EOF')
const original = { ...target, supplier_id: 'first', quote_id: 'firstQuote', file_name: '原件 8.05.57 pm.pdf', file_size: bytes.length, sha256: await digest(bytes) }
const root = 'projects/demo/databases/(default)/documents/'
const component = root + 'products/demo/components/part'
const quotes = component + '/supplier_quotes/'
const str = stringValue => ({ stringValue })
function fixture() {
  const docs = new Map()
  const add = (name, fields) => docs.set(name, { name, fields, updateTime: '2026-01-01T00:00:00Z' })
  add(root + 'products/demo', { category: str('Tech Accessories'), active: { booleanValue: true } })
  add(component, { name: str('Test part') })
  for (const id of ['first','other']) add(root + 'suppliers/' + id, { name: str(id) })
  const previous = { mapValue: { fields: { file_name: str('old.png'), date: { timestampValue: '2025-01-01T00:00:00Z' } } } }
  add(quotes + 'firstQuote', { supplier_id: str('first'), is_preferred: { booleanValue: true },
    attachments: { arrayValue: { values: [previous] } } })
  const state = { docs, previous, commits: [], uploads: 0, downloads: 0 }
  let stored
  async function fetchImpl(url, init) {
    const u = new URL(url)
    if (u.hostname === 'firebasestorage.googleapis.com') {
      if (u.searchParams.has('alt')) {
        state.downloads++
        return new Response(state.corrupt ? Buffer.alloc(bytes.length) : bytes)
      }
      assert.equal(init.headers.Authorization, 'Firebase mock')
      if (init.method === 'POST') {
        state.uploads++
        const body = Buffer.from(await init.body.arrayBuffer())
        assert.ok(body.includes(bytes))
        stored = { name: u.searchParams.get('name'), contentType: 'application/pdf', downloadTokens: 'secret' }
      }
      return stored ? Response.json(stored) : new Response(null, { status: 404 })
    }
    assert.equal(u.hostname, 'firestore.googleapis.com')
    const path = u.pathname.slice(4)
    if (path.endsWith(':commit')) {
      const { writes } = JSON.parse(init.body)
      state.commits.push(writes)
      if (state.conflict) return Response.json({}, { status: 409 })
      for (const w of writes) {
        if (w.verify) assert.equal(w.currentDocument.updateTime, docs.get(w.verify).updateTime)
        else {
          if (w.currentDocument.exists === false) assert.ok(!docs.has(w.update.name))
          else assert.equal(w.currentDocument.updateTime, docs.get(w.update.name).updateTime)
          add(w.update.name, { ...docs.get(w.update.name)?.fields, ...w.update.fields })
        }
      }
      return Response.json({})
    }
    if (path + '/' === quotes) return Response.json({ documents: [...docs.values()].filter(q => q.name.startsWith(quotes)) })
    return docs.has(path) ? Response.json(docs.get(path)) : new Response(null, { status: 404 })
  }
  state.run = async (op, input, binary) => {
    const meta = JSON.stringify({ op, input })
    const headers = { authorization: 'Bearer mock', 'content-type': binary ? 'application/octet-stream' : 'application/json' }
    if (binary) headers['x-oc-quote'] = encodeURIComponent(meta)
    const res = await handleMcpProductSupply(new Request('https://test.invalid/', { method: 'POST', headers, body: binary || meta }),
      { authorize: async () => ({ ok: true, uid: state.denied ? 'unknown' : 'mcp-product-writer-service', role: 'staff' }),
        projectId: 'demo', bucket: 'sample', fetchImpl })
    return res.json()
  }
  return state
}

test('active gift alternative keeps preferred pricing intact and replays without a duplicate', async () => {
  const s = fixture()
  assert.equal((await s.run(alt, offer)).dry_run, true)
  assert.equal(s.commits.length, 0)
  const input = { ...offer, dry_run: false }
  const result = await s.run(alt, input)
  assert.equal(result.verified, true)
  const fields = s.docs.get(quotes + result.quote_id).fields
  assert.equal(fields.is_preferred.booleanValue, false)
  assert.equal(fields.unit_cost_currency.stringValue, 'RMB')
  assert.equal(fields.moq.nullValue, null)
  assert.equal(fields.quoted_quantity.integerValue, '300')
  assert.equal(fields.volume_tiers.arrayValue.values.length, 1)
  assert.equal((await s.run(alt, input)).already_exists, true)
  assert.equal((await s.run(alt, { ...input, unit_cost: 6 })).error.code, 'DUPLICATE_SUPPLIER')
  assert.equal(s.commits.length, 1)
  assert.deepEqual(s.commits[0].filter(w => w.update).map(w => w.update.name), [quotes + result.quote_id, root + 'audit_logs/mcp_quote_' + input.request_id])
})

test('only authorized scoped requests with one preferred quote can add alternatives', async () => {
  const s = fixture()
  for (const invalid of [{ is_preferred: true }, { component_id: '../bad' }, { moq: 0 }, { volume_tiers: [{ min_qty: 0, unit_cost: 1 }] }])
    assert.equal((await s.run(alt, { ...offer, dry_run: false, ...invalid })).error.code, 'INVALID_REQUEST')
  s.docs.delete(quotes + 'firstQuote')
  assert.equal((await s.run(alt, offer)).error.code, 'CHECK_PREFERRED')
  s.denied = true
  assert.equal((await s.run(attach, original)).error.code, 'PERMISSION_DENIED')
  assert.equal(s.commits.length, 0)
})

test('attachment preserves prior bytes and metadata, verifies saved URL and rechecks retries', async () => {
  const s = fixture()
  assert.equal((await s.run(attach, original)).verified, false)
  assert.equal(s.uploads, 0)
  const input = { ...original, dry_run: false }
  const saved = await s.run(attach, input, bytes)
  assert.equal(saved.verified, true)
  assert.ok(!JSON.stringify(saved).includes('secret'))
  const w = s.commits[0].find(w => w.updateMask)
  assert.deepEqual(w.updateMask.fieldPaths, ['attachments'])
  const entries = w.update.fields.attachments.arrayValue.values
  assert.deepEqual(entries[0], s.previous)
  assert.equal(entries[1].mapValue.fields.file_name.stringValue, original.file_name)
  assert.equal((await s.run(attach, input, bytes)).already_attached, true)
  assert.equal(s.uploads, 1)
  assert.equal(s.downloads, 3)
  assert.equal(s.commits.length, 1)
  s.corrupt = true
  assert.equal((await s.run(attach, input, bytes)).error.code, 'VERIFY_FAILED')
})

test('retry after a concurrent edit reuses the staged original', async () => {
  const s = fixture()
  const input = { ...original, dry_run: false }
  s.conflict = true
  assert.equal((await s.run(attach, input, bytes)).error.code, 'CONFLICT')
  s.conflict = false
  assert.equal((await s.run(attach, input, bytes)).verified, true)
  assert.equal(s.uploads, 1)
})

test('wrong supplier, same name, oversized, changed and truncated originals fail before upload', async () => {
  const s = fixture()
  const input = { ...original, dry_run: false }
  assert.equal((await s.run(attach, { ...input, supplier_id: 'other' }, bytes)).error.code, 'SUPPLIER_MISMATCH')
  assert.equal((await s.run(attach, { ...original, file_name: 'old.png' })).error.code, 'NAME_CONFLICT')
  for (const patch of [{ file_size: 5000000 }, { file_size: bytes.length + 1 }, { file_size: 3 }, { sha256: '0'.repeat(64) }, { file_name: 'x.png' }])
    assert.equal((await s.run(attach, { ...input, ...patch }, bytes)).error.code, 'INVALID_REQUEST')
  assert.equal(s.uploads, 0)
  assert.equal(s.commits.length, 0)
})

test('local preview keeps path and bytes private and pins the original on live calls', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'original-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file_path = join(dir, original.file_name)
  const allowed = [await realpath(dir)]
  await writeFile(file_path, bytes)
  const preview = await prepareOriginal({ file_path }, allowed)
  assert.equal(preview.input.file_path, undefined)
  assert.equal(preview.bytes, undefined)
  await assert.rejects(prepareOriginal({ file_path }, []))
  await assert.rejects(prepareOriginal({ file_path, dry_run: false }, allowed))
  const live = { file_path, dry_run: false, expected_sha256: preview.input.sha256 }
  assert.deepEqual((await prepareOriginal(live, allowed)).bytes, bytes)
  await writeFile(file_path, Buffer.concat([bytes, bytes]))
  await assert.rejects(prepareOriginal(live, allowed))
})

test('original screenshot with narrow space and Chinese characters remains byte-identical', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'screenshot-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file_path = join(dir, '报价 8.05.57 pm.png')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  await writeFile(file_path, png)
  const result = await prepareOriginal({ file_path, dry_run: false, expected_sha256: await digest(png) }, [await realpath(dir)])
  assert.deepEqual(result.bytes, png)
  assert.equal(result.input.file_name, '报价 8.05.57 pm.png')
})
