// Fictional quotes with the component counts, units and tier patterns of
// the nine two-version groups. No customer, supplier or catalogue IDs.
export async function seedGiftPairs(db) {
  const scenarios = [
    ['NFC coin', 'Fabric', 'PU', 200, [3,2], true],
    ['Vacuum tumbler', 'Steel', 'Gold', 100, [1,1]],
    ['Dice', 'Acrylic', 'Alloy', 500, [1,1]],
    ['Cooling towel', 'Single-sided', 'Double-sided', 200, [1,1]],
    ['Cutlery', 'Chopsticks', 'Knife', 1000, [1,1], true, 'set'],
    ['Wallet stand', 'Fabric', 'Fine Rock', 200, [3,3], true],
    ['Strap', 'Buckle', 'Lock', 200, [1,1], true],
    ['Chess building', 'Gold', 'Coloured', 1000, [1,1], true, 'pcs', true],
    ['Chess fountain', 'Gold', 'Coloured', 1000, [1,1], true, 'pcs', true],
  ]
  const batch = db.batch()
  batch.set(db.doc('settings/exchange_rates'), {RMB:1.1, USD:7.8})
  const pairs = scenarios.map(([name,a,b,qty,counts,tool,unit='pcs',second],i)=>{
    const title = 'Demo '+name
    const ids = ['left-'+i,'right-'+i]
    const portal_group = {title, ids, labels:[a,b]}
    const versions = ids.map((id,v)=>{
      const ref = db.doc('products/'+id)
      // Product names deliberately differ from group titles and sort in reverse.
      batch.set(ref,{name:(v?'A':'Z')+' sample '+i,category:'Demo',portal_group,active:true})
      const recurring = 10+i+v*2
      const tooling = tool ? qty*(v+1) : 0
      const usdTooling = i===0
      for(let n=0;n<counts[v];n++){
        const part = ref.collection('components').doc('part-'+n)
        batch.set(part,{unit,qty_per_product:1})
        batch.set(part.collection('supplier_quotes').doc('ignore'),{unit_cost:999,is_preferred:false})
        batch.set(part.collection('supplier_quotes').doc('chosen'),{
          is_preferred:true,unit_cost:n ? 1 : recurring-counts[v]+1,unit_cost_currency:'RMB',moq:qty,
          tooling_sample_cost:n ? 0 : tooling,tooling_sample_cost_currency:usdTooling?'USD':'RMB',
          volume_tiers:second?[{min_qty:2*qty,unit_cost:recurring-1}]:[],
        })
      }
      const tiers = (second?[qty,2*qty]:[qty]).map((quantity,j)=>{
        const price = 50+i+v*5-j
        batch.set(ref.collection('pricing_tiers').doc(String(quantity)),{quantity,price_hkd:price})
        const cost = (recurring-j)*1.1+tooling*(usdTooling?7.8:1.1)/quantity
        return {quantity,price,cost,margin:100*(price-cost)/price}
      })
      return {id,unit,tiers,description:title+' — '+portal_group.labels[v]}
    })
    return {title,versions}
  })
  await batch.commit()
  return pairs
}
