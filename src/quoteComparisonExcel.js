import {
  quoteRows,
  comparisonDetails,
  optionLetter,
  firstTier,
  tierAmount,
  totalCaption,
} from './quoteComparison.js'
import { quoteOptionName, includedInPI, selectionIssue } from './giftVariations.js'
import { pdfImageDataUrl } from './exportImage.js'

const ink = 'FF1A1A1A'
const green = 'FF176245'
const money = '#,##0.00'
const widths = [15, 22, 24, 20, 15, 20, 21]

function textHeight(value, width) {
  const lines = String(value)
    .replace(/[^\x00-\x7F]/g, 'XX')
    .split('\n')
  return 10 + 14 * lines.reduce((n, line) => n + Math.max(1, Math.ceil(line.length / (width * 0.8))), 0)
}

// Reuse the authenticated download and first-frame handling of the PDF.
async function loadPhoto(url) {
  const data = await pdfImageDataUrl(url)
  if (!data) return null
  const image = new Image()
  image.src = data
  try {
    await image.decode()
  } catch {
    return null
  }
  const scale = 82 / Math.max(image.naturalWidth, image.naturalHeight)
  return { data, width: image.naturalWidth * scale, height: image.naturalHeight * scale }
}

function numeric(value) {
  if (value == null || value === '') return null
  return Number.isFinite(Number(value)) ? Number(value) : String(value)
}

// Excel keeps the quote's original seven columns. In a comparison, A is the
// option, B–D are its attributes and E–G are numeric quantity, price and amount.
export async function writeComparison(ws, items, currency, showTotal) {
  widths.forEach((width, i) => {
    ws.getColumn(i + 1).width = width
  })
  ws.views = [{ showGridLines: false }]
  ws.mergeCells('F3:G3')
  ws.mergeCells('F4:G4')
  const photos = new Map()
  const rows = quoteRows(
    await Promise.all(
      items.map(async (item) => {
        const url = item.custom_image || item.hero_image
        if (url && !photos.has(url)) photos.set(url, loadPhoto(url))
        return { ...item, _imageData: await photos.get(url) }
      }),
    ),
  )
  const includeTotal = showTotal && !selectionIssue(items)
  const amounts = []
  let total = 0
  let next = 8
  let used = Array.from({ length: 7 }, (_, i) => ws.getRow(i + 1).height || 15).reduce((a, b) => a + b, 0)

  function row(height, colour) {
    const r = ws.getRow(next++)
    r.height = height
    used += height
    if (colour)
      for (let i = 1; i <= 7; i++) {
        r.getCell(i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colour } }
      }
    return r
  }
  function cell(
    r,
    col,
    value,
    { end = col, bold = false, size = 10, color = ink, horizontal = 'left', numFmt } = {},
  ) {
    if (end > col) ws.mergeCells(r.number, col, r.number, end)
    const c = r.getCell(col)
    c.value = value
    c.font = { name: 'Calibri Light', size, bold, color: { argb: color } }
    c.alignment = { vertical: 'middle', horizontal, wrapText: !numFmt, indent: horizontal === 'center' ? 0 : 1 }
    if (numFmt) c.numFmt = numFmt
  }
  function photo(r, image, labelSpace = 0) {
    if (!image) return
    const { data, width, height } = image
    const extension = data.startsWith('data:image/png') ? 'png' : 'jpeg'
    const id = ws.workbook.addImage({ base64: data, extension })
    const top = (r.height + labelSpace - height * 0.75) / 2
    ws.addImage(id, {
      tl: { col: (1 - width / (widths[0] * 7)) / 2, row: r.number - 1 + top / r.height },
      ext: { width, height },
      editAs: 'oneCell',
    })
  }
  function line(text, colour, bold = false) {
    if (text)
      cell(row(textHeight(text, 120), colour), 1, text, { end: 7, size: 9, bold, color: bold ? green : ink })
  }
  function newPage() {
    ws.getRow(next - 1).addPageBreak()
    used = 0
  }

  for (const [i, group] of rows.entries()) {
    const options = group.options
    const detail = options && comparisonDetails(options)
    const first = detail?.first || group.item
    const columns = detail?.columns || ['product', 'description']
    const title = options ? first.product_name : quoteOptionName(first)
    const spec = options ? [detail.sharedSpec, detail.sharedRemark].filter(Boolean).join('\n') : ''
    const commonImage = options ? detail.sharedPhoto : first._imageData
    const titleHeight = Math.max(commonImage ? 76 : 0, textHeight(title, 80) + (spec ? textHeight(spec, 90) : 0))
    const header = (continued) => {
      if (!continued && options) {
        const r = row(titleHeight)
        photo(r, commonImage)
        cell(r, commonImage ? 2 : 1, 'PRODUCT ' + (i + 1) + '   /   ' + title + (spec ? '\n' + spec : ''), {
          end: 7,
          bold: true,
          size: 11,
        })
      }
      if (continued) line(title + ' (continued)')
      if (options) line(detail.instruction, null, !!detail.chosen)
      const h = row(26, 'FFEDEDED')
      const style = { size: 9, bold: true }
      cell(h, 1, options ? 'OPTION' : 'PHOTO', style)
      columns.forEach((key, j) =>
        cell(h, 2 + j, key.toUpperCase(), { ...style, end: j === columns.length - 1 ? 4 : 2 + j }),
      )
      const headings = ['QTY', 'UNIT PRICE (' + currency + ')', 'AMOUNT (' + currency + ')']
      headings.forEach((name, j) => cell(h, 5 + j, name, { ...style, horizontal: 'right' }))
    }
    const lines = options || [first]
    for (const [index, item] of lines.entries()) {
      const selected = detail?.chosen === item
      const colour = selected ? 'FFE6F5ED' : index % 2 ? 'FFFAFAF8' : 'FFFFFFFF'
      const image = options && commonImage ? null : item._imageData
      const values = options
        ? columns.map((key) => (key === 'variation' ? item.gift_variation : item.gift_options?.[key]?.label) || '—')
        : [title, item.product_description || '']
      const notes = options ? detail.notesFor(item) : item.item_remarks
      const tiers = item.tiers?.length ? item.tiers : [firstTier(item)]
      const labelSpace = options && image ? (selected ? 32 : 18) : 0
      const optionHeight = Math.max(
        selected ? 40 : 30,
        image ? 76 + labelSpace : 0,
        ...values.map((v, j) => textHeight(v, widths[j + 1])),
      )
      for (const [k, tier] of tiers.entries()) {
        const remark = tier.remarks?.trim() ? tier.remarks : ''
        const headerHeight = !index && !k ? (options ? titleHeight + 55 : 26) : 0
        const noteHeight = (!k && notes ? textHeight(notes, 120) : 0) + (remark ? textHeight(remark, 120) : 0)
        const continued = used + headerHeight + (k ? 24 : optionHeight) + noteHeight > 698
        if (continued) newPage()
        if (headerHeight || continued) header(!headerHeight)
        const start = !k || continued
        const r = row(start ? optionHeight : 24, colour)
        if (start) {
          if (options)
            cell(r, 1, optionLetter(index) + (selected ? '\nSelected' : ''), {
              bold: true,
              color: selected ? green : ink,
            })
          values.forEach((v, j) => cell(r, 2 + j, v, { end: j === values.length - 1 ? 4 : 2 + j }))
          if (image) {
            if (options) r.getCell(1).alignment = { vertical: 'top', horizontal: 'center', wrapText: true }
            photo(r, image, labelSpace)
          }
        }
        const counted = !k && includedInPI(item)
        const strong = counted && includeTotal && selected
        const style = { horizontal: 'right', bold: strong, color: strong ? green : ink }
        const n = r.number
        cell(r, 5, numeric(tier.quantity), {
          ...style,
          numFmt: `General" ${(item.product_unit || 'pcs').replace(/"/g, '""')}"`,
        })
        cell(r, 6, numeric(tier.price ?? tier.price_hkd), { ...style, numFmt: money })
        const amount = tierAmount(tier)
        cell(r, 7, { formula: `E${n}*F${n}`, result: amount }, { ...style, numFmt: money })
        if (counted) {
          amounts.push('G' + n)
          total += amount
        }
        line(remark, colour)
        if (!k) line(notes, colour)
      }
    }
    row(8)
  }
  if (includeTotal && total > 0) {
    const r = row(30)
    cell(r, 1, totalCaption(rows, items), { end: 5, horizontal: 'right', bold: true, color: green })
    cell(r, 6, `TOTAL (${currency})`, { bold: true, horizontal: 'right' })
    cell(
      r,
      7,
      { formula: amounts.join('+'), result: total },
      { bold: true, size: 12, horizontal: 'right', numFmt: money },
    )
  }
  return next
}
