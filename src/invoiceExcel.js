import ExcelJS from 'exceljs'
import { pdfFileTitle } from './pdfFilename'
import { invoicePaymentTotals } from './invoicePayments'
import { orderSi } from './shippingModel.js'

import { orderInvoiceLines } from './domain/orderInvoiceLines.js'
export { orderInvoiceLines }

export async function downloadInvoiceExcel({ title='Invoice', number, uc, date, currency, lines, summary }) {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Invoice')
  ws.addRow([title, number || ''])
  ws.addRow(['UC#', uc || ''])
  ws.addRow(['Date', date || ''])
  ws.addRow(['Currency', currency || 'USD'])
  ws.addRow([])
  ws.addRow(['Item Code','Description','Qty','Unit','Unit Price','Amount','Tier remarks']).font={bold:true}
  lines.forEach(l => {
    const row=ws.addRow([l.item_code || '',l.description || '',l.qty == null ? null : Number(l.qty),
      l.qty == null ? '' : (l.unit || ''),l.unit_price == null ? null : Number(l.unit_price),Number(l.amount) || 0,l.tier_remarks?.trim() ? l.tier_remarks : ''])
    row.getCell(7).alignment={vertical:'top',wrapText:true}
    row.getCell(2).alignment={vertical:'top',wrapText:true}
    const wrappedLines=(text, width)=>(text || '').split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.replace(/[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/g,'XX').length/width)),0)
    row.height=Math.max(wrappedLines(l.description, 46), wrappedLines(l.tier_remarks, 38))*12+6
    row.getCell(5).numFmt='#,##0.00';row.getCell(6).numFmt='#,##0.00'
  })
  ws.addRow([])
  for(const [label,value] of summary || []) {
    const row=ws.addRow(['','','','',label,Number(value) || 0]);row.font={bold:true};row.getCell(6).numFmt='#,##0.00'
  }
  ws.columns.forEach((c,i)=>{c.width=[22,50,12,12,20,22,40][i]})
  ws.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0}
  const buffer=await wb.xlsx.writeBuffer()
  const url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
  const a=document.createElement('a');a.href=url;a.download=`${pdfFileTitle([number || title,uc || null])}.xlsx`;a.click();URL.revokeObjectURL(url)
}

export function downloadOrderInvoiceExcel(order, lines, kind, totals) {
  const sales=kind === 'sales'
  const summary=[['Subtotal',totals.subtotal]]
  if(totals.discountAmount)summary.push(['Discount',-totals.discountAmount])
  if(totals.chargesTotal)summary.push(['Charges',totals.chargesTotal])
  summary.push(['Total',totals.total])
  if(sales && order.adjustment){summary.push(['Adjustment',order.adjustment],['Amount Payable',order.accounting_total ?? totals.total])}
  const payment = invoicePaymentTotals(order, totals.total)
  if(sales && payment.depositPaid > 0)summary.push(['Deposit paid',-payment.depositPaid],['Total outstanding',payment.outstanding])
  return downloadInvoiceExcel({title:sales?'Sales Invoice':'Proforma Invoice',
    number:sales?orderSi(order):order.erp_so_no,uc:order.uc_no || order.erp_pi_no,
    date:(sales ? order.invoice_date || order.invoiced_at : null) || order.order_date,
    currency:order.currency,lines:orderInvoiceLines(lines),summary})
}
