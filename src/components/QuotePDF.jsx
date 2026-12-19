import { isAlternative, optionFields, quoteOptionName, selectionIssue, includedInPI } from '../giftVariations.js'
import { asOcDate, formatOcDate } from '../ocTime.js'
// On-brand quotation PDF (react-pdf). Embeds the real brand fonts (Questrial +
// Work Sans) and a Traditional-Chinese fallback (Noto Sans TC) so Chinese client
// names render. Layout is flexbox so images sit vertically centred with no empty
// space — fixing the alignment/whitespace issues of the old Excel export.
import {
  Document, Page, View, Text, Image, Font, StyleSheet,
} from '@react-pdf/renderer'
import LineBreaker from 'linebreak'
import logoUrl from '../assets/logo.png'
import { pdfFileTitle } from '../pdfFilename'
import QuestrialRegular from '../assets/fonts/Questrial-Regular.ttf'
import WorkSansRegular  from '../assets/fonts/WorkSans-Regular.ttf'
import WorkSansMedium   from '../assets/fonts/WorkSans-Medium.ttf'
import WorkSansSemiBold from '../assets/fonts/WorkSans-SemiBold.ttf'

// Full Traditional-Chinese face (~5.7MB) is loaded from a pinned CDN at render
// time rather than bundled in git. react-pdf only fetches it when a Text actually
// uses the family — i.e. only for quotes that contain Chinese characters.
const NOTO_TC_URL = 'https://cdn.jsdelivr.net/npm/@expo-google-fonts/noto-sans-tc@0.2.3/NotoSansTC_400Regular.ttf'

// ── Fonts ──────────────────────────────────────────────────────────────────
Font.register({ family: 'Questrial', src: QuestrialRegular })
Font.register({ family: 'Work Sans', fonts: [
  { src: WorkSansRegular,  fontWeight: 400 },
  { src: WorkSansMedium,   fontWeight: 500 },
  { src: WorkSansSemiBold, fontWeight: 600 },
] })
Font.register({ family: 'Noto Sans TC', src: NOTO_TC_URL })
// Keep words intact — never hyphenate-split product names or codes.
Font.registerHyphenationCallback(w => [w])

// ── Brand palette ──────────────────────────────────────────────────────────
const C = {
  black: '#1a1a1a', gold: '#c8a951',
  grayDark: '#444444', grayMid: '#888888', grayLabel: '#666666',
  rowAlt: '#fafaf8', headerBg: '#ededed', border: '#e6e6e6',
}

// CJK detection → swap content fields to the Traditional-Chinese face.
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/
const contentFont = s => (CJK.test(String(s ?? '')) ? 'Noto Sans TC' : 'Questrial')

function wrapTableText(value) {
  if (!CJK.test(value)) return value
  const breaker = new LineBreaker(value)
  const parts = []
  let start = 0
  let point
  while ((point = breaker.nextBreak()) && point.position < value.length) {
    const end = point.position
    if (/\s/u.test(value[end - 1]) || /\s/u.test(value[end])) continue
    parts.push(value.slice(start, end))
    // react-pdf wraps at spaces or adds a hyphen. A near-zero-width space
    // lets it use Unicode break opportunities without visible gaps or hyphens.
    parts.push(<Text key={end} style={{ fontSize: 0.01 }}>{' '}</Text>)
    start = end
  }
  return parts.length ? [...parts, value.slice(start)] : value
}

const fmtMoney = v =>
  (Number(v) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtDate = d =>
  formatOcDate(d ? asOcDate(d) : new Date(), { day: 'numeric', month: 'long', year: 'numeric' }, 'en-GB')

// Column widths (content area ≈ 531pt on A4 with 32pt side padding)
const W = { num: 16, photo: 72, product: 104, desc: 131, qty: 62, price: 68, amount: 78 }

const s = StyleSheet.create({
  // paddingBottom raised from 44 (2026-08-27) — the fixed footer below
  // needs ~40pt of its own clearance above the page edge; flowing content
  // needs to stop well short of that or the last line on a page can run
  // into the footer text.
  page: { paddingTop: 36, paddingBottom: 66, paddingHorizontal: 32, fontFamily: 'Questrial', color: C.black, fontSize: 9 },

  // Header
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 10 },
  logo: { width: 188, height: Math.round(188 / 5.713) },
  title: { fontFamily: 'Questrial', fontSize: 22, color: C.gold, letterSpacing: 1 },
  goldRule: { borderBottomWidth: 1.4, borderBottomColor: C.gold, marginBottom: 12 },

  // Client info
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  infoCol: { flexDirection: 'column', width: 330 },
  infoLine: { flexDirection: 'row', marginBottom: 3, alignItems: 'flex-start' },
  label: { fontFamily: 'Work Sans', fontWeight: 500, fontSize: 7, color: C.grayLabel, letterSpacing: 1.3, width: 62, paddingTop: 1 },
  labelRight: { fontFamily: 'Work Sans', fontWeight: 500, fontSize: 7, color: C.grayLabel, letterSpacing: 1.3, marginRight: 8, textAlign: 'right', width: 62, paddingTop: 1 },
  value: { fontSize: 9, color: C.black, flex: 1 },
  valueStrong: { fontSize: 10.5, color: C.black },
  infoRightLine: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 3 },

  // Table header band
  thead: { flexDirection: 'row', backgroundColor: C.headerBg, paddingVertical: 6, paddingHorizontal: 2, alignItems: 'center' },
  th: { fontFamily: 'Work Sans', fontWeight: 600, fontSize: 7.5, color: C.grayDark, letterSpacing: 0.8 },

  // Item rows
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 2, borderBottomWidth: 0.6, borderBottomColor: C.border },
  num: { width: W.num, fontSize: 8, color: C.grayMid, textAlign: 'center' },
  photoCell: { width: W.photo, alignItems: 'center', justifyContent: 'center' },
  // Dedicated spacer, not padding on photoCell — react-pdf/Yoga sizes a
  // fixed-`width` View as border-box, so padding there would shrink the
  // 70x70 image itself instead of adding room after it. Fixes the image
  // sitting right up against the product name/description with no visual
  // gap (owner, 2026-08-27, from a real printed quote).
  photoGap: { width: 10 },
  img: { width: 70, height: 70, objectFit: 'contain' },
  productCell: { width: W.product, paddingRight: 8 },
  productName: { fontSize: 9.5, color: C.black },
  descCell: { width: W.desc, paddingRight: 8 },
  descText: { fontSize: 8, color: C.grayDark, lineHeight: 1.45 },
  qtyCell: { width: W.qty, alignItems: 'center' },
  priceCell: { width: W.price, alignItems: 'flex-end' },
  amountCell: { width: W.amount, alignItems: 'flex-end' },
  tierLine: { marginVertical: 1 },
  tiersCell: { width: W.qty + W.price + W.amount },
  tierValues: { flexDirection: 'row' },
  tierRemark: { fontSize: 7.5, color: C.grayDark, lineHeight: 1.4, marginTop: 2, marginBottom: 5 },
  qtyText: { fontSize: 9, color: C.black, textAlign: 'center' },
  priceText: { fontSize: 9, color: C.black },
  amountText: { fontSize: 9, color: C.black },
  itemRemark: { fontSize: 7.5, color: C.grayMid, marginTop: 3, lineHeight: 1.4 },

  // Total — opt-in only (includeTotal prop), see QuotePDF's own comment.
  totalRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 8 },
  totalLabel: { fontFamily: 'Work Sans', fontWeight: 600, fontSize: 8.5, color: C.grayDark, letterSpacing: 0.8, marginRight: 12 },
  totalValue: { fontFamily: 'Work Sans', fontWeight: 600, fontSize: 12, color: C.black, width: W.amount, textAlign: 'right' },

  // Footer area
  goldClose: { borderTopWidth: 1.4, borderTopColor: C.gold, marginTop: 4, marginBottom: 12 },
  notes: { fontSize: 8, color: C.grayDark, marginBottom: 10 },
  notesLabel: { fontFamily: 'Work Sans', fontWeight: 500, fontSize: 7, color: C.grayMid, letterSpacing: 1.2 },
  bank: { fontSize: 8, color: C.grayDark, marginBottom: 10 },
  bankLabel: { fontFamily: 'Work Sans', fontWeight: 500, fontSize: 7, color: C.grayMid, letterSpacing: 1.2, marginBottom: 2 },
  bankLine: { fontSize: 8, color: C.grayDark },
  terms: { fontSize: 7.5, color: C.grayMid, textAlign: 'center', marginBottom: 14 },

  // Signatures
  signRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginBottom: 12 },
  signBox: { width: 255, position: 'relative' },
  signSpace: { height: 96 },
  stampImg: { position: 'absolute', bottom: 0, left: 4, width: 247, height: 94, objectFit: 'contain' },
  signLine: { borderTopWidth: 0.8, borderTopColor: C.grayMid, paddingTop: 4 },
  signRole: { fontFamily: 'Work Sans', fontWeight: 500, fontSize: 7, color: C.grayMid, letterSpacing: 1, marginBottom: 2 },
  signName: { fontSize: 8.5, color: C.grayDark },

  // Real page footer — `fixed`, pinned to the bottom of EVERY page, not
  // flowing after the signature block. Was plain content at the end of the
  // page, which put it wherever the signatures happened to land instead of
  // anchored at the bottom, and meant it only ever appeared on the LAST
  // page of a multi-page quote rather than every page (owner, 2026-08-27).
  footer: {
    position: 'absolute', bottom: 20, left: 32, right: 32,
    borderTopWidth: 0.6, borderTopColor: C.border, paddingTop: 6,
  },
  footLine: { fontSize: 7.5, color: C.grayDark, textAlign: 'center', marginBottom: 2 },
  footStrong: { fontFamily: 'Work Sans', fontWeight: 600 },
})

function InfoLine({ label, children, strong }) {
  return (
    <View style={s.infoLine}>
      <Text style={s.label}>{label}</Text>
      <Text style={strong ? s.valueStrong : s.value}>{children}</Text>
    </View>
  )
}

// First (primary) tier of an item + its line amount — used only when the
// grand total is included (see includeTotal below).
const firstTier = item => (item.tiers?.length ? item.tiers : [{ quantity: item.quantity ?? '', price: item.price ?? item.price_hkd ?? '' }])[0]
const tierAmount = t => (Number(t?.quantity) || 0) * (Number(t?.price ?? t?.price_hkd) || 0)

// includeTotal: opt-in, off by default (QuoteExport.jsx's export dialog).
// Off suits a customer still comparing options across items/tiers — a single
// grand total summed across everything on the quote doesn't correspond to
// what they'd actually order, so it read as confusing rather than useful
// (owner feedback). On suits a customer who already knows what they're
// ordering, where a total is exactly what they want to see.
// Range variations append the finish and crystal after the SKU for the PI.
// In the PDF keep those labels in Description when both are already there.
function pdfProduct(item) {
  const title = quoteOptionName(item)
  const description = item.product_description || ''
  const sku = item.product_variant_sku
  if (item.product_collection !== 'range_products' || !sku) return { title, description }
  const parts = title.split(' · ')
  const index = parts.lastIndexOf(sku)
  const details = description.split(' · ')
  if (index < 0 || index !== parts.length - 3 || !parts.slice(-2).every(label => details.includes(label))) {
    return { title, description }
  }
  const labels = new Set(parts.slice(-2))
  return {
    title: parts.slice(0, index + 1).join(' · '),
    description: details.filter((value, i) => !labels.has(value) || details.indexOf(value) === i).join(' · '),
  }
}

// Alternatives share a product number and appear at the first occurrence.
// Ordinary lines (including order-together variations) keep their own rows.
function pdfRows(items) {
  const groups = new Map()
  const rows = []
  for (const item of items) {
    if (!isAlternative(item)) {
      rows.push({ item })
      continue
    }
    if (!groups.has(item.product_id)) {
      const options = []
      groups.set(item.product_id, options)
      rows.push({ options })
    }
    groups.get(item.product_id).push(item)
  }
  return rows
}

function optionLetter(index) {
  let label = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    label = String.fromCharCode(65 + ((n - 1) % 26)) + label
  }
  return label
}

const green = '#176245'
const priceWidths = [60, 89, 78]

// Allow long option codes to wrap in the narrower comparison columns.
// Tiny break opportunities preserve the printed code without hyphens.
function optionText(value) {
  if (!/\S{14}/u.test(value)) return wrapTableText(value)
  return value.split(/(\S{14,})/u).map((part, i) => {
    if (i % 2 === 0 || CJK.test(part)) return wrapTableText(part)
    return part.match(/.{1,8}/gu).map((piece, j) => (
      <Text key={i+'-'+j}>{piece}<Text style={{fontSize:0.01}}>{' '}</Text></Text>
    ))
  })
}

const quantityLabel = (item, tier) => `${tier.quantity ?? ''} ${item.product_unit || 'pcs'}`

function comparison(options, number, cur, includeTotal) {
  const first = options[0]
  const common = key => options.every(o => o[key] === first[key])
  const sharedPhoto = common('_imageData') && first._imageData
  const sharedSpec = common('product_description') && first.product_description
  const sharedRemark = common('item_remarks') && first.item_remarks
  const fields = optionFields.filter(key => options.some(o => o.gift_options?.[key]?.label))
  const columns = fields.length ? fields : ['variation']
  const chosen = selectionIssue(options) ? null : options.find(includedInPI)
  const hasTiers = options.some(o => o.tiers?.length > 1)
  const label = chosen ? 'Option ' + optionLetter(options.indexOf(chosen)) + ' selected' : 'Please choose one option'
  const intro = (
    <View style={{ marginTop: 10 }}>
      <View style={{flexDirection:'row',alignItems:'center',marginBottom:10}}>
        {sharedPhoto && <Image src={sharedPhoto} style={[s.img,{marginRight:14}]} />}
        <View style={{flex:1}}>
          <Text style={[s.th,{color:C.grayLabel,marginBottom:4}]}>PRODUCT {number}   /   OPTIONS</Text>
          <Text style={{fontSize:14,fontFamily:contentFont(first.product_name)}}>{wrapTableText(first.product_name)}</Text>
          {sharedSpec && <Text style={[s.descText,{marginTop:4,fontFamily:contentFont(sharedSpec)}]}>{wrapTableText(sharedSpec)}</Text>}
          {sharedRemark && <Text style={[s.descText,{fontFamily:contentFont(sharedRemark)}]}>{wrapTableText(sharedRemark)}</Text>}
        </View>
      </View>
      <Text style={{fontFamily:'Work Sans',fontWeight:500,fontSize:9,color:chosen ? green : C.grayDark,marginBottom:6}}>
        {label}{hasTiers ? '   ·   Each quantity is priced separately.' : '   ·   Prices are per option.'}
      </Text>
      <View style={[s.thead,{paddingHorizontal:7}]}>
        <Text style={[s.th,{width:52}]}>OPTION</Text>
        {columns.map(key => <Text key={key} style={[s.th,{flex:1}]}>{key.toUpperCase()}</Text>)}
        {['QTY','UNIT PRICE','AMOUNT'].map((name,i) =>
          <Text key={name} style={[s.th,{width:priceWidths[i],letterSpacing:0.55,textAlign:'right'}]}>{i ? name+' ('+cur+')' : name}</Text>)}
      </View>
    </View>
  )
  return options.flatMap((item,index) => {
    const selected = chosen === item
    const tiers = item.tiers?.length ? item.tiers : [firstTier(item)]
    const notes = [
      item.product_name !== first.product_name && item.product_name,
      fields.length && item.gift_variation,
      !sharedSpec && item.product_description,
      !sharedRemark && item.item_remarks,
    ].filter(Boolean).join('\n')
    // Keep the heading with the first option. Split large tier lists into
    // smaller blocks, repeating the option identifiers on continuation rows.
    const blocks = []
    for (let start = 0; start < tiers.length; start += 5) {
      blocks.push(
        <View key={number+'-'+index+'-'+start} wrap={false}>
          {!index && !start ? intro : null}
          <View style={[s.row,{paddingHorizontal:7,paddingVertical:10,alignItems:'flex-start',
            backgroundColor:selected ? '#e6f5ed' : index % 2 ? C.rowAlt : '#ffffff'}]}>
            <View style={{width:52}}>
              <Text style={{fontFamily:'Work Sans',fontWeight:600,fontSize:11,color:selected ? green : C.black}}>{optionLetter(index)}</Text>
              {selected && <Text style={{fontFamily:'Work Sans',fontWeight:600,fontSize:7.5,color:green,marginTop:2}}>Selected</Text>}
              {!sharedPhoto && item._imageData && !start ? <Image src={item._imageData} style={{width:42,height:42,objectFit:'contain',marginTop:4}}/> : null}
            </View>
            <View style={{flex:1}}>
              <View style={{flexDirection:'row'}}>
                {columns.map(key => {
                  const value = key === 'variation' ? item.gift_variation : item.gift_options?.[key]?.label
                  return <Text key={key} style={{flex:1,paddingRight:5,fontFamily:contentFont(value)}}>{optionText(value || '—')}</Text>
                })}
              </View>
              {notes && !start ? <Text style={[s.descText,{marginTop:4,fontFamily:contentFont(notes)}]}>{optionText(notes)}</Text> : null}
            </View>
            <View style={{width:priceWidths.reduce((a,b)=>a+b)}}>
              {tiers.slice(start,start+5).map((tier,k) => {
                const counted = includeTotal && selected && !start && !k
                return <View key={k} style={{marginTop:k ? 6 : 0}}>
                  <View style={{flexDirection:'row'}}>
                    {[quantityLabel(item,tier),fmtMoney(tier.price ?? tier.price_hkd),fmtMoney(tierAmount(tier))].map((value,i) =>
                      <Text key={i} style={{width:priceWidths[i],textAlign:'right',fontFamily:counted?'Work Sans':'Questrial',
                        fontWeight:counted?600:400,color:counted?green:C.black}}>{value}</Text>)}
                  </View>
                  {tier.remarks?.trim() ? <Text style={[s.tierRemark,{textAlign:'right',fontFamily:contentFont(tier.remarks)}]}>{optionText(tier.remarks)}</Text> : null}
                </View>
              })}
            </View>
          </View>
        </View>
      )
    }
    return blocks
  })
}

export default function QuotePDF({ quote, items, includeTotal = false }) {
  const cur = quote.quote_currency || 'HKD'
  const clientName  = quote.client_name || '—'
  const contactLine = [quote.contact_name, quote.contact_email].filter(Boolean).join('   ·   ') || '—'
  includeTotal = includeTotal && !selectionIssue(items)
  const rows = pdfRows(items)
  const singleGroup = rows.length === 1 ? rows[0].options : null
  const selectedItem = singleGroup?.find(includedInPI)
  const grandTotal = includeTotal ? items.filter(includedInPI).reduce((sum, item) => sum + tierAmount(firstTier(item)), 0) : 0

  return (
    <Document
      title={pdfFileTitle([quote.quote_no, clientName, quote.quote_date]) || `Quotation ${clientName}`}
      author="Crystocraft"
    >
      <Page size="A4" style={s.page}>
        {/* Header */}
        <View style={s.headerRow}>
          <Image src={logoUrl} style={s.logo} />
          <Text style={s.title}>QUOTATION</Text>
        </View>
        <View style={s.goldRule} />

        {/* Client info */}
        <View style={s.infoRow}>
          <View style={s.infoCol}>
            <View style={s.infoLine}>
              <Text style={s.label}>TO</Text>
              <Text style={[s.valueStrong, { fontFamily: contentFont(clientName) }]}>{clientName}</Text>
            </View>
            <View style={s.infoLine}>
              <Text style={s.label}>CONTACT</Text>
              <Text style={[s.value, { fontFamily: contentFont(contactLine) }]}>{contactLine}</Text>
            </View>
            <InfoLine label="PHONE">{quote.contact_phone || '—'}</InfoLine>
            <View style={s.infoLine}>
              <Text style={s.label}>ADDRESS</Text>
              <Text style={[s.value, { fontFamily: contentFont(quote.contact_address) }]}>{quote.contact_address || '—'}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'column', width: 170 }}>
            {quote.quote_no ? (
              <View style={s.infoRightLine}>
                <Text style={s.labelRight}>QU P/O NO</Text>
                <Text style={s.valueStrong}>{quote.quote_no}</Text>
              </View>
            ) : null}
            {quote.ref_no ? (
              <View style={s.infoRightLine}>
                <Text style={s.labelRight}>REF NO</Text>
                <Text style={s.value}>{quote.ref_no}</Text>
              </View>
            ) : null}
            <View style={s.infoRightLine}>
              <Text style={s.labelRight}>DATE</Text>
              <Text style={s.value}>{fmtDate(quote.quote_date)}</Text>
            </View>
            <View style={s.infoRightLine}>
              <Text style={s.labelRight}>CURRENCY</Text>
              <Text style={s.value}>{cur}</Text>
            </View>
          </View>
        </View>

        {rows.map(({item,options}, i) => {
          if (options) return comparison(options, i+1, cur, includeTotal)
          const startTable = !i || rows[i-1].options
          const tiers = item.tiers?.length ? item.tiers : [{ quantity: item.quantity ?? '', price: item.price ?? item.price_hkd ?? '' }]
          const singleTierRemark = tiers.length === 1 ? tiers[0].remarks?.trim() : ''
          const { title, description } = pdfProduct(item)
          const img   = item._imageData || null
          return (
            <View key={i} wrap={false}>
              {startTable ? (
                <View style={[s.thead, i > 0 ? {marginTop:14} : null]}>
                  <Text style={[s.th, { width: W.num }]}> </Text>
                  <Text style={[s.th, { width: W.photo }]}> </Text>
                  <Text style={[s.th, s.photoGap]}> </Text>
                  <Text style={[s.th, { width: W.product }]}>PRODUCT</Text>
                  <Text style={[s.th, { width: W.desc }]}>DESCRIPTION</Text>
                  <Text style={[s.th, { width: W.qty, textAlign: 'center' }]}>QTY</Text>
                  <Text style={[s.th, { width: W.price, textAlign: 'right' }]}>{`UNIT PRICE (${cur})`}</Text>
                  <Text style={[s.th, { width: W.amount, textAlign: 'right' }]}>{`AMOUNT (${cur})`}</Text>
                </View>
              ) : null}
              <View style={[s.row, i % 2 === 1 ? { backgroundColor: C.rowAlt } : null]} wrap={false}>
                <Text style={s.num}>{i + 1}</Text>
                <View style={s.photoCell}>{img ? <Image src={img} style={s.img} /> : null}</View>
                <View style={s.photoGap} />
                <View style={s.productCell}>
                  <Text style={[s.productName, { fontFamily: contentFont(title) }]}>{wrapTableText(title)}</Text>
                </View>
                <View style={s.descCell}>
                  <Text style={[s.descText, { fontFamily: contentFont(description) }]}>{wrapTableText(description)}</Text>
                  {item.item_remarks ? (
                    <Text style={[s.itemRemark, { fontFamily: contentFont(item.item_remarks) }]}>{wrapTableText(item.item_remarks)}</Text>
                  ) : null}
                  {singleTierRemark ? (
                    <Text style={[s.itemRemark, { fontFamily: contentFont(singleTierRemark) }]}>{wrapTableText(singleTierRemark)}</Text>
                  ) : null}
                </View>
                <View style={s.tiersCell}>
                  {tiers.map((t, k) => (
                    <View key={k} wrap={false}>
                      <View style={s.tierValues}>
                        <View style={{ flex: W.qty, alignItems: 'center' }}>
                          <Text style={[s.qtyText, s.tierLine]}>{`${t.quantity ?? ''} ${item.product_unit || 'pcs'}`.trim()}</Text>
                        </View>
                        <View style={{ flex: W.price, alignItems: 'flex-end' }}>
                          <Text style={[s.priceText, s.tierLine]}>{fmtMoney(t.price ?? t.price_hkd)}</Text>
                        </View>
                        <View style={{ flex: W.amount, alignItems: 'flex-end' }}>
                          <Text style={[s.amountText, s.tierLine]}>{fmtMoney(tierAmount(t))}</Text>
                        </View>
                      </View>
                      {tiers.length > 1 && t.remarks?.trim() ? (
                        <Text style={[s.tierRemark, { fontFamily: contentFont(t.remarks) }]}>{wrapTableText(t.remarks)}</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
            </View>
          )
        })}

        {/* Grand total — opt-in, see includeTotal comment above. */}
        {includeTotal && grandTotal > 0 ? (
          <View style={s.totalRow} wrap={false}>
            {singleGroup ? (
              <Text style={[s.totalLabel,{color:green}]}>
                {`OPTION ${optionLetter(singleGroup.indexOf(selectedItem))}   ·   ${quantityLabel(selectedItem, firstTier(selectedItem))}`}
              </Text>
            ) : rows.some(row => row.options) && items.some(item => includedInPI(item) && item.tiers?.length > 1) ? (
              <Text style={s.totalLabel}>Based on the first quantity shown for each included item</Text>
            ) : null}
            <Text style={s.totalLabel}>{`TOTAL (${cur})`}</Text>
            <Text style={s.totalValue}>{fmtMoney(grandTotal)}</Text>
          </View>
        ) : null}

        {/* Closing — bank details, remarks, terms and signatures kept as ONE
            unbreakable block (wrap={false}) so a page break can never land
            between, say, the payment details label and its own bank lines,
            or between the terms line and the signature boxes (owner,
            2026-08-27). If the whole block doesn't fit the remaining space
            on the current page, react-pdf moves it to the next page
            entirely rather than splitting it. */}
        <View wrap={false}>
          <View style={s.goldClose} />

          {/* Bank details — picked on the quote from the bank accounts
              register (see QuoteDetail.jsx's bank_snapshot). The Excel
              export renders this already; the PDF never did until now
              (bug-fix pack B-01). */}
          {quote.bank_snapshot ? (
            <View style={s.bank}>
              <Text style={s.bankLabel}>PAYMENT DETAILS</Text>
              {String(quote.bank_snapshot).split('\n').filter(Boolean).map((line, i) => (
                <Text key={i} style={[s.bankLine, { fontFamily: contentFont(line) }]}>{line}</Text>
              ))}
            </View>
          ) : null}

          {quote.notes ? (
            <Text style={s.notes}>
              <Text style={s.notesLabel}>REMARKS  </Text>
              <Text style={{ fontFamily: contentFont(quote.notes) }}>{quote.notes}</Text>
            </Text>
          ) : null}

          <Text style={s.terms}>
            {`All prices in ${cur}. For reference only — subject to final confirmation. MOQ and lead times may vary.`}
          </Text>

          {/* Signatures */}
          <View style={s.signRow}>
            <View style={s.signBox}>
              <View style={s.signSpace}>
                {quote._stampData ? <Image src={quote._stampData} style={s.stampImg} /> : null}
              </View>
              <View style={s.signLine}>
                <Text style={s.signRole}>ISSUED BY</Text>
                <Text style={s.signName}>United Art Metals Factory Limited</Text>
              </View>
            </View>
            <View style={s.signBox}>
              <View style={s.signSpace} />
              <View style={s.signLine}>
                <Text style={s.signRole}>CONFIRMED BY</Text>
                <Text style={[s.signName, { fontFamily: contentFont(clientName) }]}>{clientName}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Company footer — fixed, printed at the bottom of EVERY page (see
            the style's own comment), not flowing after the signatures. */}
        <View style={s.footer} fixed>
          <Text style={[s.footLine, s.footStrong]}>United Art Metals Factory Limited</Text>
          <Text style={s.footLine}>11A Seabright Plaza, 9-23 Shell Road, Causeway Bay, Hong Kong</Text>
          <Text style={s.footLine}>WhatsApp: +852 4608 3219   |   Email: sales@uart.com.hk</Text>
        </View>
      </Page>
    </Document>
  )
}
