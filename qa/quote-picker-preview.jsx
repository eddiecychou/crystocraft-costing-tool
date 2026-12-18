import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createQuoteCatalogues } from '../src/quotePickerCatalogues.js'
import QuoteProductPicker from '../src/components/QuoteProductPicker.jsx'

function Preview() {
  const [catalogues] = useState(createQuoteCatalogues)
  const [added, setAdded] = useState([])
  return <>
    <pre className="whitespace-pre-wrap break-all" data-testid="snapshots">{JSON.stringify(added.map(p => ({key:p.key, sku:p.sku, price:p.usdPrice})))}</pre>
    <p className="break-all" data-testid="added">{added.map(p => p.key).join(',')}</p>
    <QuoteProductPicker rangeId={new URLSearchParams(location.search).get('design')} catalogues={catalogues} existingKeys={['range_products:r1:A0002-001-C']} onAdd={setAdded} onClose={() => {}} />
  </>
}

createRoot(document.getElementById('root')).render(<Preview />)
