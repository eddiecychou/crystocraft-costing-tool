import { useEffect, useState } from 'react'
import { collection, getDocsFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { loadCustomers } from '../domain/customer'
import { erpCodeKey } from '../erpImportIdentity'
import { createPickerLoader } from './usePickerRows'

const codes = rows => new Set(rows.map(row => erpCodeKey(row.erp_code)).filter(Boolean))
const empty = new Set()
const noProducts = []

export async function supplierCodes() {
  const snapshot = await getDocsFromServer(collection(db, 'suppliers'))
  return codes(snapshot.docs.map(d => d.data()))
}

// Each tab owns its result. A delayed response can only populate its own
// lookup, never enable an import on a different tab.
export default function useErpLinks(entity, needed, permitted) {
  const [loaders] = useState(() => ({
    customer: createPickerLoader(async () => codes(await loadCustomers({ requireServer: true }))),
    supplier: createPickerLoader(supplierCodes),
    item: createPickerLoader(async () => {
      const snapshot = await getDocsFromServer(collection(db, 'range_products'))
      return snapshot.docs.map(d => ({ ...d.data(), id: d.id }))
    }),
  }))
  const [links, setLinks] = useState({})
  const status = links[entity]?.status
  const update = value => setLinks(old => ({ ...old, [entity]: value }))
  function check(refresh = false) {
    update({ status: 'loading' })
    loaders[entity](refresh).then(
      data => update({ status: 'ready', data }),
      () => update({ status: 'error' }),
    )
  }
  useEffect(() => {
    if (needed && permitted && !status) check()
  }, [needed, permitted, entity, status])

  return {
    ready: needed && permitted && status === 'ready',
    failed: status === 'error',
    retry: () => check(true),
    customers: links.customer?.data || empty,
    suppliers: links.supplier?.data || empty,
    products: links.item?.data || noProducts,
    markLinked: rows => update({
      status: 'ready',
      data: new Set([...links[entity].data, ...rows.map(r => erpCodeKey(r.code))]),
    }),
    invalidate: () => update({ status: 'error' }),
  }
}
