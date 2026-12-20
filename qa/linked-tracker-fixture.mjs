// Distinct catalogue records. Private values must never reach customer files.
export function trackerOptions() {
  const gift_pair = { title: 'Demo tracker', ids: ['kit', 'solo'] }
  const shared = { gift_pair, product_collection: 'products', product_unit: 'pcs',
    quote_cost_breaks: { steps: [{ min_qty: 1, hkd: 98765 }], sources: [{ preferredId: 'private-supplier-ref' }] } }
  return [
    { ...shared, id: 'a', product_id: 'kit', product_name: 'Kit listing', gift_choice: 'option',
      gift_variation: 'With PU holder', tiers: [{ quantity: 300, price: 58 }, { quantity: 500, price: 55 }, { quantity: 1000, price: 52 }] },
    { ...shared, id: 'b', product_id: 'solo', product_name: 'Device listing', gift_choice: 'selected',
      gift_variation: 'Tracker only', tiers: [{ quantity: 300, price: 40 }] },
  ]
}
