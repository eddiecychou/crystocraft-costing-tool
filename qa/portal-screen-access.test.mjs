// Exercise the real forms and tab navigation without Firebase, campaigns or email.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'

const require = createRequire(import.meta.url)
let scratch, dom, root, Login, Marketing, MemoryRouter
before(async () => {
  dom = new JSDOM('<main></main>', { url: 'https://example.invalid/' })
  globalThis.window = dom.window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const { createRoot } = await import('react-dom/client')
  root = createRoot(document.querySelector('main'))
  ;({ MemoryRouter } = await import('react-router-dom'))
  scratch = await mkdtemp(join(tmpdir(), 'oc-screen-test-'))
  const outfile = join(scratch, 'screens.mjs')
  const stubs = {
    'firebase/auth': 'export class GoogleAuthProvider {} export const signInWithEmailAndPassword=null,signInWithPopup=null,signOut=null',
    'firebase/firestore': 'export const doc=null,getDoc=null',
    '../firebase': 'export const auth=null,db=null',
    '../currency': 'export const CUSTOMER_CURRENCIES=["USD","HKD"]',
    '../portalInviteApi': 'export const applyForAccount=null,applyForAccountGoogle=null,VERIFIED_GOOGLE_MESSAGE=""',
    '../loginError': 'export const loginErrorMessage=null',
    '../access': 'export const useRole=()=>globalThis.testRole'
  }
  await build({
    stdin: { resolveDir: resolve('.'), contents: `
      export { default as Login } from './src/pages/Login.jsx'
      export { default as Marketing } from './src/pages/Marketing.jsx'
    ` },
    outfile, bundle: true, platform: 'node', format: 'esm', jsx: 'automatic',
    loader: { '.png': 'dataurl' },
    plugins: [{ name: 'isolated-screen-fixtures', setup(b) {
      b.onResolve({ filter: /^react(\/.*|-router-dom)?$/ }, ({ path }) => ({ path: require.resolve(path), external: true }))
      b.onResolve({ filter: /.*/ }, ({ path, importer }) => {
        if (path in stubs || importer.endsWith('/Marketing.jsx')) return { path, namespace: 'fixture' }
      })
      b.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({ contents: stubs[path] || 'export default function Panel(){return null}' }))
    }}]
  })
  ;({ Login, Marketing } = await import(pathToFileURL(outfile)))
})
after(async () => {
  await act(async () => root?.unmount())
  dom?.window.close()
  if (scratch) await rm(scratch, { recursive: true, force: true })
  for (const k of ['document','window','IS_REACT_ACT_ENVIRONMENT','testRole','ResizeObserver']) delete globalThis[k]
})
test('sign in and create account labels point to separate controls', async () => {
  await act(async () => root.render(React.createElement(Login)))
  function check(names) {
    const labels = [...document.querySelectorAll('form label')]
    assert.deepEqual(labels.map(el => el.textContent), names)
    assert.ok(labels.every(el => el.control))
    assert.equal(new Set(labels.map(el => el.control)).size, names.length)
    assert.equal(document.querySelectorAll('h1').length, 1)
  }
  check(['Email', 'Password'])
  const register = [...document.querySelectorAll('button')].find(b => b.textContent === 'Create account')
  await act(async () => register.click())
  check(['Company name', 'Your name', 'Email', 'Preferred currency'])
  assert.equal(register.getAttribute('aria-pressed'), 'true')
})
test('a narrow Marketing deep link reveals the active section without granting staff admin tabs', async () => {
  let resize
  globalThis.ResizeObserver = class {
    constructor(fn) { resize = fn }
    observe() {}
    disconnect() {}
  }
  async function mount(role) {
    globalThis.testRole = role
    await act(async () => root.render(React.createElement(MemoryRouter, {
      key: role, initialEntries: ['/marketing?tab=frontpage'],
      future: { v7_startTransition: true, v7_relativeSplatPath: true }
    }, React.createElement(Marketing))))
  }
  await mount('admin')
  const strip = document.querySelector('[aria-label="Marketing sections"]')
  const selected = strip.querySelector('[aria-pressed="true"]')
  assert.equal(selected.textContent, 'Front Page')
  strip.getBoundingClientRect = () => ({ left: 16, right: 374, width: 358 })
  selected.getBoundingClientRect = () => ({ left: 330, right: 440, width: 110 })
  resize()
  assert.equal(strip.scrollLeft, 190)
  selected.getBoundingClientRect = () => ({ left: 140, right: 250, width: 110 })
  resize()
  assert.equal(strip.scrollLeft, 190)
  await act(async () => strip.firstElementChild.click())
  assert.equal(strip.firstElementChild.getAttribute('aria-pressed'), 'true')
  await mount('sales')
  assert.doesNotMatch(document.body.textContent, /Front Page/)
  assert.equal(document.querySelector('[aria-pressed="true"]').textContent, 'Daily Drafts')
})
