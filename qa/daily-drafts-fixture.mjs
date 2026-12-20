// Real DailyDrafts page and state; only service/data boundaries are fictional.
import { resolve } from 'node:path'
import { CRM_CATEGORIES } from '../src/domain/customerCategories.js'

export function dailyDraftsFixturePlugin() {
  const categories = `export const CRM_CATEGORIES = ${JSON.stringify(CRM_CATEGORIES)}`
  const boundary = names => names.map(name => `export const ${name}=(...args)=>globalThis.__dailyDraftsFixture.call(${JSON.stringify(name)},...args);`).join('\n')
  const syncBoundary = names => names.map(name => `export const ${name}=(...args)=>globalThis.__dailyDraftsFixture.syncCall(${JSON.stringify(name)},...args);`).join('\n')
  const stubs = new Map([
    ['src/access', 'export const useRole=()=>globalThis.__dailyDraftsFixture.role;'],
    ['src/firebase', 'export const db={};export const storage={};' + boundary(['authedUser'])],
    ['src/domain/customer', categories + ';\nexport const primaryContact=contacts=>contacts?.find(c=>c.is_primary)||contacts?.[0];\n' + boundary(['loadCustomers', 'getCustomer', 'saveCustomer'])],
    ['src/domain/marketingContact', 'export const normalizeContact=(id,data)=>({id,...data});\n' + boundary(['markContactOutreach', 'blockContactOutreach', 'promoteContactsToCustomers', 'linkContactToCustomer'])],
    ['src/domain/outreachDrafts', boundary(['saveDraftEdits', 'listPendingDrafts', 'listScheduledDrafts', 'listDraftsForTopic', 'listSentDrafts', 'listRecentDecisions', 'createDrafts', 'markDraftSent', 'markDraftReplied', 'skipDraft', 'deleteAllPending', 'appendMemoryConclusion'])],
    ['src/domain/draftMemoryRules', 'export const MAX_ACTIVE_RULES=8;\n' + boundary(['listDraftMemoryRules', 'createDraftMemoryRule', 'approveDraftMemoryRule', 'rejectDraftMemoryRule', 'disableDraftMemoryRule', 'deleteDraftMemoryRule', 'updateDraftMemoryRuleText'])],
    ['src/domain/interactionLog', boundary(['addInteraction'])],
    ['src/domain/outreachTopicTemplates', boundary(['listTopicTemplates', 'saveTopicTemplate', 'updateTopicTemplate', 'deleteTopicTemplate'])],
    ['src/customerActivityApi', boundary(['fetchCustomerActivity'])],
    ['src/outreachApi', boundary(['screenOutreach', 'reviewDailyDraft', 'createExactDrafts', 'generateDrafts', 'draftTopic', 'sendPersonalEmail', 'discussDraft'])],
    ['src/productSource', boundary(['loadBlogProducts', 'loadBlogImages', 'loadDraftRangeProduct'])],
    ['src/pages/CustomerAccounts', 'import {createElement as h} from "react"; export const CustomerPicker=({customers,value,onChange})=>h("select",{"aria-label":"Fictional customer picker",value,onChange:e=>onChange(e.target.value)},h("option",{value:""},"Choose fictional customer"),...customers.map(c=>h("option",{key:c.id,value:c.id},c.company_name)));'],
  ].map(([path, contents]) => [resolve(path), contents]))
  return { name: 'fictional-daily-drafts-boundaries', setup(b) {
    b.onResolve({ filter: /^firebase\/(firestore|storage)$/ }, a => ({ path: a.path, namespace: 'daily-drafts-qa' }))
    b.onResolve({ filter: /^\.\.?\// }, a => {
      const path = resolve(a.resolveDir, a.path)
      if (stubs.has(path)) return { path, namespace: 'daily-drafts-qa' }
    })
    b.onLoad({ filter: /.*/, namespace: 'daily-drafts-qa' }, a => ({ loader: 'js', resolveDir: resolve('src'), contents: stubs.get(a.path) || (
      a.path === 'firebase/firestore'
        ? 'export const collection=(_, ...p)=>({kind:"collection",path:p.join("/")});export const collectionGroup=(_,name)=>({kind:"group",path:name});export const doc=(_, ...p)=>({path:p.join("/")});export const where=(...args)=>args;export const query=(ref,...filters)=>({...ref,filters});' + boundary(['getDoc', 'getDocs', 'updateDoc']) + syncBoundary(['serverTimestamp'])
        : boundary(['uploadBytes', 'getDownloadURL']) + syncBoundary(['ref'])
    ) }))
  } }
}

export function createDailyDraftsFixture() {
  const customer = (id, category, customer_type = null) => ({ id, company_name: 'Fictional ' + id,
    contacts: [{ name: 'Test contact', email: id + '@example.test', is_primary: true }],
    crm_category: category, crm_status: 'Active', customer_type })
  const f = { role: 'admin', calls: [], handlers: {}, customers: [customer('trade', 'Distributor'), customer('gift', 'Gift / OEM'), customer('retail', '', 'retail')],
    contacts: [], prior: [], existing: [], pending: [], sent: [], rules: [] }
  f.syncCall = (name, ...args) => {
    f.calls.push([name, ...args])
    if (f.handlers[name]) return f.handlers[name](...args)
    throw Error('Unexpected synchronous fictional boundary: ' + name)
  }
  f.call = async (name, ...args) => {
    f.calls.push([name, ...args])
    if (f.handlers[name]) return f.handlers[name](...args)
    if (name === 'saveDraftEdits') {
      const row = f.pending.find(d => d.id === args[0])
      if (!row) throw Error('Missing fictional draft.')
      f.pending = f.pending.map(d => d === row ? { ...d, ...args[1] } : d)
      return
    }
    if (name === 'screenOutreach') return args[0].map(()=>({gate:'green',gateReasons:[]}))
    if (name === 'reviewDailyDraft' && args[0].action === 'portal') return { customers: {} }
    if (name === 'loadCustomers') return f.customers
    if (name === 'listPendingDrafts') return f.pending
    if (name === 'listScheduledDrafts') return []
    if (name === 'listSentDrafts') return f.sent
    if (name === 'listDraftsForTopic') return f.existing
    if (name === 'listDraftMemoryRules') return f.rules
    if (['listRecentDecisions', 'listTopicTemplates', 'loadBlogProducts', 'loadBlogImages'].includes(name)) return []
    if (name === 'draftTopic') return { subject: 'Fictional master subject', body: 'Fictional approved message' }
    if (name === 'getDocs') {
      const rows = args[0].kind === 'group' ? f.prior : args[0].path.endsWith('/enquiries') ? [] : f.contacts
      const docs = rows.map(({ id, ...data }) => ({ id, data: () => data, ref: { parent: { parent: { id: data.parentId || id } } } }))
      return { docs, forEach: cb => docs.forEach(cb) }
    }
    if (name === 'generateDrafts') return []
    if (name === 'createDrafts') return
    // No unnoticed sends, uploads, CRM writes, account actions or real AI calls.
    throw Error('Unexpected fictional boundary: ' + name)
  }
  return f
}
