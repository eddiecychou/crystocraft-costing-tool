import { collection, doc, getDocsFromServer, getDocFromServer, query, where } from 'firebase/firestore'
import { db } from './firebase'
import { DEFAULT_RATES } from './domain/customerCurrency.js'
import { countCorporateCoverage } from './domain/corporateCoverage.js'

// Admin-only, on demand for ONE product. Never load the roster on grid visits.
export async function checkCorporateCoverage(id) {
  const [product, users, prices, accounts, settings, exchange] = await Promise.all([
    getDocFromServer(doc(db, 'products', id)),
    getDocsFromServer(query(collection(db, 'users'), where('role', '==', 'customer'))),
    getDocsFromServer(collection(db, 'products', id, 'customer_prices')),
    getDocsFromServer(collection(db, 'account_pricing')),
    getDocFromServer(doc(db, 'settings', 'pricing_groups')),
    getDocFromServer(doc(db, 'settings', 'exchange_rates')),
  ])
  if (!product.exists()) throw Error('Missing product')
  const buyers = users.docs.map(d => ({ ...d.data(), id: d.id }))
  const screened = buyers.filter(b => b.sensitive && b.status === 'approved' && b.account_type !== 'internal')
  const ids = [...new Set(screened.map(b => b.customer_id).filter(id => typeof id === 'string' && id && !id.includes('/') && id.length <= 200))]
  const companies = await Promise.all(ids.map(key => getDocFromServer(doc(db, 'customers', key))))
  const images = screened.length ? (await getDocsFromServer(collection(db, 'products', id, 'images'))).docs : []
  const byId = docs => new Map(docs.map(d => [d.id, d.data()]))
  const numeric = Object.entries(exchange.data() || {}).filter(([, v]) => typeof v === 'number')
  return countCorporateCoverage({
    product: { ...product.data(), id }, buyers, companies: byId(companies.filter(d => d.exists())), images: images.map(d => d.data()),
    prices: byId(prices.docs), accounts: byId(accounts.docs), groups: settings.data()?.groups ?? [],
    rates: { ...DEFAULT_RATES, ...Object.fromEntries(numeric), HKD: 1 },
  })
}
