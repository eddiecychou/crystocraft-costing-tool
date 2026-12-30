import { portalPublication, portalPrice } from './corporatePublication.js'
import { optionKey } from './corporateOptions.js'

// A quotation starts with standard selling prices at the quote's agreed FX.
// Keep the published all-in cost, not the current preferred base-product BOM.
export function setChoices(product, base) {
  const publication = portalPublication(product)
  if (!publication?.variants) return [base]
  return portalPrice(publication,null,[]).options.map((option,i)=>{
    const tiers = publication.variants[i].tiers
    const setKey = optionKey(option)
    return {...base, key:base.key+':set:'+setKey, setKey, detail:option.pattern,
      unit:'set', referenceTiers:option.tiers, setCosts:{
        minimum:tiers[0].quantity,
        steps:tiers.map(t=>({min_qty:t.quantity,hkd:t.costHKD,estimated:t.estimated})),
      }}
  })
}

export function setQuoteLine(choice, row) {
  return {...row, product_unit:'set', set_key:choice.setKey, gift_variation:choice.detail,
    unit_cost_hkd:choice.setCosts.steps[0].hkd, tooling_cost_hkd:null, quote_cost_breaks:choice.setCosts}
}
