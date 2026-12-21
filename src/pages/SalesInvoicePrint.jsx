import { galleryDisplayUrl } from '../brandGalleryUrls'
import { asOcDate, formatOcDate } from '../ocTime.js'
import { documentIssuerContact, hongKongDocumentIssuer } from '../domain/documentIssuer.js'
import { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { getOrder, getOrderLines, getOrderEditSnapshot, computeOrderTotals, orderSi, orderSoDisplay, orderUc } from '../shipping'
import { loadCustomers, primaryContact, contactAddress } from '../domain/customer'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { listBankAccounts, accountForCurrency, formatBankDetails } from '../bankAccounts'
import { amountInWords } from '../constants'
import { pdfFileTitle } from '../pdfFilename'
import { downloadOrderInvoiceExcel } from '../invoiceExcel'
import { invoicePaymentTotals } from '../invoicePayments'
import { documentVoidAction } from '../documentVoids'
import { canonicalSalesInvoiceNo } from '../documentVoidModel'
import { useCan } from '../access'
import logoUrl from '../assets/logo.png'

// Sales Invoice — the commercial invoice, raised from an order the same way
// CuiLing's JES workflow does it ("Load Document" pulls the sales order into a
// new SI rather than re-keying it). Deliberately the same layout as the
// Proforma Invoice so a customer sees one document family; what differs is the
// title, the number shown, and that this one is the demand for payment.
//
// The PBIS export (see docs/erp/PBIS-IMPORT-FORMAT.md) reads the same three facts this
// prints — invoice number, date, total — so what a customer receives and what
// reaches the books cannot drift apart.

const money = (v, cur) =>
  `${cur} ${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const fmtDate = (s) => {
  if (!s) return '—'
  const d = asOcDate(s)
  return isNaN(d) ? s : formatOcDate(d, { day: '2-digit', month: 'short', year: 'numeric' }, 'en-GB')
}

export default function SalesInvoicePrint() {
  const can = useCan()
  const { id } = useParams()
  const [search] = useSearchParams()
  const requestedSi = search.get('si')
  if (!can('shipping')) return <p role="alert" className="p-6 text-center text-brand-600">Shipping access is required to open this OC invoice.</p>
  return <InvoiceDocument key={JSON.stringify([id, requestedSi])} id={id} requestedSi={requestedSi} />
}

function InvoiceDocument({ id, requestedSi }) {
  const [order, setOrder] = useState(null)
  const [lines, setLines] = useState([])
  const [customer, setCustomer] = useState(null)
  const [banks, setBanks] = useState([])
  const [bankId, setBankId] = useState('')
  const [bankUnavailable, setBankUnavailable] = useState(false)
  const [showReceivedBy, setShowReceivedBy] = useState(true)
  // Same chop as the Proforma Invoice — one asset (Settings → Quote branding),
  // so every document the customer receives from us carries the same signature
  // rather than needing its own upload to go stale independently.
  const [stampUrl, setStampUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [voidedNo, setVoidedNo] = useState('')

  async function exportActiveInvoice(run) {
    try {
      const no = canonicalSalesInvoiceNo(invoiceNo)
      if (no) {
        const latest = await documentVoidAction('si_status', { no })
        if (latest.status === 'void') { setVoidedNo(invoiceNo); return }
      }
      run()
    } catch (failure) {
      setError(failure.message)
    }
  }

  useEffect(() => {
    let alive = true
    const historicalMessage = `The original invoice${requestedSi ? ` ${requestedSi}` : ''} is unavailable from this order. Use the original issued document or ask Finance for a copy.`
    ;(async () => {
      try {
        // Registry links name a specific SI. Read a single server-confirmed
        // order/line version before offering that document for export.
        const snapshot = requestedSi === null ? null : await getOrderEditSnapshot(id)
        const o = snapshot ? snapshot.order : await getOrder(id)
        if (!o) throw new Error('Order not found.')
        if (requestedSi !== null && (!requestedSi || orderSi(o) !== requestedSi)) throw new Error(historicalMessage)
        const no = canonicalSalesInvoiceNo(orderSi(o))
        if (no && (await documentVoidAction('si_status', { no })).status === 'void') {
          if (alive) setVoidedNo(no)
          return
        }
        const [ls, customers] = await Promise.all([snapshot ? snapshot.lines : getOrderLines(id), loadCustomers()])
        if (!alive) return
        setOrder(o)
        setLines(ls)
        setCustomer(customers.find((c) => c.id === o.customer_id) || null)
        try {
          const currency = o.currency?.trim().toUpperCase()
          const accounts = currency ? await listBankAccounts({ currency, activeOnly: true }) : []
          if (alive) setBanks(accounts.filter(a => a.active && a.currency === currency))
        } catch {
          if (alive) setBankUnavailable(true)
        }
        // Missing/unreadable chop prints an unstamped invoice, not a failed page.
        try {
          const snap = await getDoc(doc(db, 'settings', 'quote_branding'))
          if (alive && snap.exists()) setStampUrl(snap.data().stamp_url || '')
        } catch { /* unstamped */ }
      } catch (e) {
        if (alive) setError(requestedSi !== null && e.code === 'not-found' ? historicalMessage : e.message || 'Could not load this order.')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [id, requestedSi])

  const invoiceNo = orderSi(order)
  const salesOrderNo = orderSoDisplay(order)

  // Drive the browser's "Save as PDF" default filename (see pdfFilename.js) —
  // restore the previous title on unmount so navigating elsewhere in the app
  // doesn't leave the tab stuck on this invoice's name.
  useEffect(() => {
    if (!order) return
    const prev = document.title
    document.title = pdfFileTitle([
      invoiceNo || 'SI',
      orderUc(order) || null,
      order.customer_name || customer?.company_name,
    ])
    return () => { document.title = prev }
  }, [order, customer, invoiceNo])

  if (loading) return <p style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading…</p>
  if (error) return <p role="alert" style={{ padding: 40, textAlign: 'center', color: '#c00' }}>{error}</p>
  if (voidedNo) return <p role="status" className="p-6 text-center text-brand-600">Invoice {voidedNo} · VOID</p>

  const issueDate = order.invoice_date || order.invoiced_at || order.order_date
  const issuer = hongKongDocumentIssuer(issueDate)
  const issuerContact = documentIssuerContact(issuer)
  const cur = order.currency || 'USD'
  const { subtotal, chargesTotal, discountAmount, total } = computeOrderTotals(order, lines)
  const payment = invoicePaymentTotals(order, total)
  const productLines = lines.filter((l) => (parseFloat(l.qty_ordered) || 0) > 0)
  const chargeLines = lines.filter((l) => !((parseFloat(l.qty_ordered) || 0) > 0) && (parseFloat(l.unit_price) || 0) !== 0)
  // Sum across all product lines regardless of each line's own unit (almost
  // always PCS in practice) — a count of "how many pieces total", not a
  // unit-aware conversion.
  const totalQty = productLines.reduce((sum, l) => sum + (parseFloat(l.qty_ordered) || 0), 0)
  const qtyUnits = new Set(productLines.map((l) => (l.unit || '').trim()).filter(Boolean))
  const qtyUnitLabel = qtyUnits.size === 1 ? [...qtyUnits][0] : ''
  // Photo column appears only when a line actually carries an image, so the
  // many text-only invoices (figurine and charge lines never get one — see
  // ShipmentForm) are laid out exactly as before rather than gaining an empty
  // column. Set per line on the order; corp gift / ad-hoc only.
  const hasImages = lines.some((l) => l.line_image)
  const colCount = hasImages ? 7 : 6
  const dest = order.destination || {}
  const destText = [dest.city, dest.country].filter(Boolean).join(', ')
  // Choices belong to this keyed print view only. Never merge fields across banks.
  const bank = bankId ? banks.find(a => String(a.id) === bankId) : accountForCurrency(banks, cur)
  const bankBlock = formatBankDetails(bank)

  return (
    <div className="si-doc">
      <style>{`
        @page { size: A4 portrait; margin: 1.8cm; }
        @media print { body { margin: 0; } .si-options, .print-btn, .si-warn { display: none !important; } }
        /* Plain white, unconditionally — not gated behind @media print and not
           wrapped in a CARD (max-width/box-shadow/border, a different colour
           behind it). A card needs @media print to strip it back to a flat
           page, and several mobile "Save as PDF" paths (iOS Share Sheet in
           particular) render the on-screen layout as-is without ever applying
           print media — so the shadow/border baked straight into the PDF
           instead of being stripped. Reported by the owner 2026-07-30, then
           again 2026-07-30 after the first (card-based) fix regressed this
           exact document on mobile.
           PADDING is not the same risk and is added below unconditionally:
           it has no border, no shadow, and sits on the SAME white as the
           page itself, so there is nothing for a path that skips print media
           to bake in visibly — white space next to white space either way.
           (Reported again 2026-08-04: on-screen, the text ran edge-to-edge
           with no breathing room at all.) */
        .si-doc { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a1a; font-size: 10.5px; line-height: 1.45;
          background: #fff; padding: 32px clamp(16px, 5vw, 48px); }
        /* A4 already has 18 mm margins. Keep the preview padding off the printed page. */
        @media print { .si-doc { padding: 0; } }
        .si-doc * { box-sizing: border-box; }
        .si-options { max-width: 740px; margin: 0 auto 24px; padding: 16px; background: #f3f0e9;
          color: #37383c; font: 14px/1.45 'Work Sans', system-ui, sans-serif; }
        .si-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
        .si-controls select { flex: 1 1 260px; min-width: 0; width: 100%; min-height: 44px; font-size: 16px;
          padding: 6px; background: white; border: 1px solid #d5d5d8; }
        .si-receipt { display: flex; align-items: center; gap: 8px; min-height: 44px; cursor: pointer; }
        .si-receipt input { width: 16px; height: 16px; accent-color: #48494f; }
        .si-options p { margin: 6px 0 14px; font-size: 13px; color: #54555c; }
        .si-options .print-btn { min-height: 44px; background: #48494f; }
        .si-options .print-btn:last-child { background: white; color: #37383c; border: 1px solid #d5d5d8; }
        .print-btn { display: block; margin: 0; padding: 9px 26px; background: #1a1a1a; color: #fff;
          border: none; border-radius: 6px; cursor: pointer; font-size: 13px; letter-spacing: .02em; }
        .si-warn { max-width: 640px; margin: 0 auto 16px; padding: 8px 12px; border-radius: 6px; font-size: 11px; text-align: center; }
        .si-warn.amber { background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412; }
        .si-warn.red { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
        .si-accent { height: 4px; background: #b8935a; border-radius: 2px; margin-bottom: 16px; }
        .si-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
        .si-logo { height: 30px; width: auto; aspect-ratio: 617 / 108; margin-bottom: 10px; display: block; }
        .si-company { text-align: right; font-size: 9.5px; color: #555; line-height: 1.5; }
        .si-company .nm { font-size: 11px; color: #1a1a1a; font-weight: 600; }
        .si-title { font-size: 22px; font-weight: 700; letter-spacing: .06em; margin: 4px 0 2px; }
        .si-meta-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px; margin: 14px 0 20px; }
        .si-box { border: 1px solid #e4e4e4; border-radius: 8px; padding: 12px 14px; }
        .si-box h4 { margin: 0 0 6px; font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em; color: #999; font-weight: 600; }
        .si-cust .name { font-size: 13px; font-weight: 600; }
        .si-cust .addr { color: #666; margin-top: 3px; white-space: pre-wrap; }
        .si-kv { display: flex; justify-content: space-between; padding: 2px 0; gap: 12px; }
        .si-kv .k { color: #888; }
        .si-kv .v { font-weight: 500; text-align: right; }
        .si-kv .v.big { font-size: 12px; font-weight: 700; }
        table.si-lines { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
        table.si-lines th { background: #1a1a1a; color: #fff; font-weight: 500; font-size: 9px; text-transform: uppercase;
          letter-spacing: .05em; padding: 7px 8px; text-align: left; }
        table.si-lines th.r, table.si-lines td.r { text-align: right; }
        table.si-lines td { padding: 7px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
        /* A line must never be sliced by a page boundary — same bug, same
           fix as ProformaInvoicePrint.jsx's .pi-lines (reported by CuiLing
           2026-07-24: row 50 of a 52-line invoice printed as "1," with the
           rest of the amount on the far side of the break). This sibling
           document never got the same fix at the time — found 2026-08-07
           via the portal's CustomerInvoicePrint.jsx (which copies this
           file's CSS) hitting the identical break mid-table.
           Both spellings: page-break-inside is what most print engines still
           honour, break-inside is the modern one. */
        table.si-lines tr, table.si-lines td { page-break-inside: avoid; break-inside: avoid; }
        /* Repeat the column headers on every page. */
        table.si-lines thead { display: table-header-group; }
        table.si-lines tfoot { display: table-footer-group; }
        /* Keep the closing blocks whole; splitting a total across pages is
           the same class of problem as splitting a line. */
        .si-totals, .si-words, .si-bank, .si-sign, .si-foot { page-break-inside: avoid; break-inside: avoid; }
        /* Same fix as ProformaInvoicePrint.jsx's .pi-closing (see its own
           comment) — the rules above stop any ONE block splitting
           internally, but never stopped a break landing BETWEEN them, e.g.
           signatures on one page and the company footer orphaned onto the
           next. */
        .si-closing { page-break-inside: avoid; break-inside: avoid; }
        /* One-off MISC lines carry multi-line descriptions; without this they
           collapse into one run-on line. */
        table.si-lines .tier-remarks { white-space: pre-wrap; overflow-wrap: anywhere; margin-top: 5px; font-size: 9px; color: #555; }
        table.si-lines td.desc { white-space: pre-wrap; }
        table.si-lines tr:nth-child(even) td { background: #fafafa; }
        .si-code { font-family: 'SF Mono', Menlo, monospace; font-size: 9.5px; }
        /* print-color-adjust keeps the photo from being dropped when
           "background graphics" is off in the print dialog — same reason the
           chop below needs it. */
        .si-lineimg { width: 100%; max-width: 72px; aspect-ratio: 1; object-fit: cover; border-radius: 3px;
          display: block; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .si-totals { display: flex; justify-content: flex-end; margin-top: 10px; }
        .si-totals table { width: 260px; }
        .si-totals td { padding: 3px 8px; }
        .si-totals td.k { color: #777; }
        .si-totals td.v { text-align: right; font-variant-numeric: tabular-nums; }
        .si-totals tr.grand td { border-top: 2px solid #1a1a1a; font-size: 13px; font-weight: 700; padding-top: 6px; }
        .si-words { margin: 12px 0 18px; padding: 8px 12px; background: #faf6ef; border-left: 3px solid #b8935a;
          border-radius: 4px; font-style: italic; color: #6b5a3e; font-size: 10px; }
        .si-bank { border: 1px solid #e4e4e4; border-radius: 8px; padding: 12px 14px; margin-bottom: 18px; }
        .si-bank h4 { margin: 0 0 6px; font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em; color: #999; font-weight: 600; }
        .si-bank pre { margin: 0; font-family: inherit; font-size: 10px; color: #333; white-space: pre-wrap; line-height: 1.6; }
        .si-notes { font-size: 10px; color: #555; margin-bottom: 22px; white-space: pre-wrap; }
        .si-notes .lbl { font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em; color: #999; display: block; margin-bottom: 3px; }
        .si-sign { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 26px; }
        .si-sign .space { height: 70px; position: relative; }
        /* Same chop, same placement as the PI (see ProformaInvoicePrint) — one
           signature across every document a customer receives from us.
           print-color-adjust keeps it from being dropped when "background
           graphics" is off in the print dialog. */
        .si-sign .stamp { position: absolute; bottom: 0; left: 4px; max-width: 240px; max-height: 92px;
          object-fit: contain; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .si-sign .line { border-top: 1px solid #999; padding-top: 5px; font-size: 9px; color: #777; }
        .si-foot { margin-top: 26px; padding-top: 10px; border-top: 1px solid #eee; text-align: center; font-size: 9px; color: #888; line-height: 1.6; }
        .si-foot .nm { font-weight: 600; color: #555; }
      `}</style>

      <section className="si-options" aria-label="Invoice print options">
        <div className="si-controls">
          <label htmlFor="si-bank">Bank account ({cur})</label>
          <select id="si-bank" value={bank?.id ?? ''} disabled={!banks.length}
            onChange={e => setBankId(e.target.value)}>
            {!banks.length && <option value="">{bankUnavailable ? 'Bank details unavailable' : 'No active account'}</option>}
            {banks.map(a => (
              <option key={a.id} value={a.id}>
                {a.label || a.bank_name} · {a.account_no || a.iban || a.beneficiary}{a.is_default ? ' (default)' : ''}
              </option>
            ))}
          </select>
          <label className="si-receipt">
            <input type="checkbox" checked={showReceivedBy} onChange={e => setShowReceivedBy(e.target.checked)} />
            Show “Received by”
          </label>
        </div>
        <p>{!bankBlock && 'This invoice will print without bank details. '}These options apply only to this printout or PDF.</p>
        <div className="si-controls">
          <button className="print-btn" onClick={() => exportActiveInvoice(() => window.print())}>Print / Save as PDF</button>
          <button className="print-btn" onClick={() => exportActiveInvoice(() => downloadOrderInvoiceExcel(order, lines, 'sales', { subtotal, chargesTotal, discountAmount, total }))}>Download Excel</button>
        </div>
      </section>

      {/* An invoice with no number is not an invoice — say so before it is sent,
          not after the customer asks what to quote on the remittance. */}
      {!invoiceNo && (
        <div className="si-warn red">
          This order has <strong>no invoice number</strong>. Allocate one on the order before sending this.
        </div>
      )}
      {/* The UC is the required key on an invoice — it is what joins this
          document to Cindy's books and the PBIS import. A sales order is NOT
          required (retail sales are invoiced directly), so its absence is
          normal and deliberately not flagged. A missing UC is not. */}
      {!orderUc(order) && (
        <div className="si-warn red">
          This invoice has <strong>no UC number</strong>. Every invoice needs one — it is what matches
          this document to the books. Allocate one on the order before sending.
        </div>
      )}
      <div className="si-accent" />

      <div className="si-head">
        <div>
          <img className="si-logo" src={logoUrl} alt="" width="617" height="108" />
          <div className="si-title">INVOICE{order.pi_revision > 0 ? ` — REV ${order.pi_revision}` : ''}</div>
        </div>
        <div className="si-company">
          <div className="nm">{issuer.name}</div>
          <div>{issuer.address}</div>
          <div>{issuerContact}</div>
        </div>
      </div>

      <div className="si-meta-grid">
        <div className="si-box si-cust">
          <h4>Bill To</h4>
          <div className="name">{order.customer_name || customer?.company_name || '—'}</div>
          {(() => {
            const docContact = (customer?.contacts || []).find(c => c.id === order.contact_id) || primaryContact(customer?.contacts)
            const addr = contactAddress(docContact, customer)
            return (
              <>
                {docContact?.name && <div className="addr">Attn: {docContact.name}</div>}
                {addr && <div className="addr">{addr}</div>}
                {docContact?.email && <div className="addr">{docContact.email}</div>}
                {docContact?.phone && <div className="addr">{docContact.phone}</div>}
              </>
            )
          })()}
        </div>
        <div className="si-box">
          <div className="si-kv"><span className="k">Invoice No.</span><span className="v big si-code">{invoiceNo || '—'}</span></div>
          {/* invoice_date is the editable accounting date; invoiced_at (the
              allocation timestamp) is the fallback — see normOrder. */}
          <div className="si-kv"><span className="k">Date</span><span className="v">{fmtDate(issueDate)}</span></div>
          {salesOrderNo && <div className="si-kv"><span className="k">{/^SO/i.test(salesOrderNo) ? 'SO No.' : 'Doc No.'}</span><span className="v si-code">{salesOrderNo}</span></div>}
          {orderUc(order) && <div className="si-kv"><span className="k">UC#</span><span className="v si-code">{orderUc(order)}</span></div>}
          {order.customer_po && <div className="si-kv"><span className="k">Customer PO</span><span className="v">{order.customer_po}</span></div>}
          {order.pi_revision > 0 && <div className="si-kv"><span className="k">Revision</span><span className="v">Rev {order.pi_revision}</span></div>}
          <div className="si-kv"><span className="k">Currency</span><span className="v">{cur}</span></div>
          {order.incoterm && <div className="si-kv"><span className="k">Incoterm</span><span className="v">{order.incoterm}</span></div>}
          {order.payment_terms && <div className="si-kv"><span className="k">Payment Terms</span><span className="v">{order.payment_terms}</span></div>}
          {destText && <div className="si-kv"><span className="k">Destination</span><span className="v">{destText}</span></div>}
        </div>
      </div>

      <table className="si-lines">
        <thead>
          <tr>
            <th style={{ width: '3%' }}>#</th>
            {hasImages && <th style={{ width: '12%' }}></th>}
            <th style={{ width: hasImages ? '17%' : '20%' }}>Item Code</th>
            <th style={{ width: hasImages ? '32%' : '41%' }}>Description</th>
            <th className="r" style={{ width: '10%' }}>Qty</th>
            <th className="r" style={{ width: '13%' }}>Unit Price</th>
            <th className="r" style={{ width: '13%' }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {productLines.map((l, i) => {
            const qty = parseFloat(l.qty_ordered) || 0
            const up = parseFloat(l.unit_price) || 0
            return (
              <tr key={i}>
                <td>{i + 1}</td>
                {hasImages && (
                  <td>{l.line_image && <img className="si-lineimg" src={galleryDisplayUrl(l.line_image)} alt="" />}</td>
                )}
                <td className="si-code">{l.item_code || '—'}</td>
                <td className="desc">{l.description || '—'}{l.tier_remarks?.trim() && <div className="tier-remarks">{l.tier_remarks}</div>}</td>
                <td className="r">{qty.toLocaleString()}{` ${l.unit || 'pcs'}`}</td>
                <td className="r">{up.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className="r">{(qty * up).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
            )
          })}
          {chargeLines.map((l, i) => (
            <tr key={`c${i}`}>
              <td>{productLines.length + i + 1}</td>
              {hasImages && (
                <td>{l.line_image && <img className="si-lineimg" src={galleryDisplayUrl(l.line_image)} alt="" />}</td>
              )}
              <td className="si-code">{l.item_code || '—'}</td>
              <td className="desc">{l.description || 'Charge'}{l.tier_remarks?.trim() && <div className="tier-remarks">{l.tier_remarks}</div>}</td>
              <td className="r" />
              <td className="r" />
              <td className="r">{(parseFloat(l.unit_price) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
          ))}
          {productLines.length === 0 && chargeLines.length === 0 && (
            <tr><td colSpan={colCount} style={{ textAlign: 'center', color: '#aaa', padding: '18px 0' }}>No line items on this order.</td></tr>
          )}
        </tbody>
      </table>

      <div className="si-closing">
        <div className="si-totals">
          <table>
            <tbody>
              {totalQty > 0 && !order.hide_total_qty && (
                <tr><td className="k">Total Qty</td><td className="v">{totalQty.toLocaleString()}{qtyUnitLabel ? ` ${qtyUnitLabel}` : ''}</td></tr>
              )}
              <tr><td className="k">Subtotal</td><td className="v">{money(subtotal, cur)}</td></tr>
              {discountAmount > 0 && (
                <tr><td className="k">Discount{order.discount_pct ? ` (${order.discount_pct}%)` : ''}</td>
                    <td className="v">− {money(discountAmount, cur)}</td></tr>
              )}
              {chargesTotal > 0 && (
                <tr><td className="k">Charges</td><td className="v">{money(chargesTotal, cur)}</td></tr>
              )}
              <tr className="grand"><td className="k">{payment.depositPaid > 0 ? 'Total Amount' : 'Total Due'}</td><td className="v">{money(total, cur)}</td></tr>
              {/* Adjustment — the accounting correction, never a rewrite of the
                  calculated Total Due above (SR-05). Shown only when nonzero, so
                  the vast majority of invoices with no adjustment print exactly
                  as before. */}
              {Math.abs(order.adjustment || 0) > 0.005 && (
                <>
                  <tr><td className="k">Adjustment</td><td className="v">{order.adjustment > 0 ? '+ ' : '− '}{money(Math.abs(order.adjustment), cur)}</td></tr>
                  <tr className="grand"><td className="k">Amount Payable</td><td className="v">{money(order.accounting_total ?? total, cur)}</td></tr>
                </>
              )}
              {payment.depositPaid > 0 && (
                <>
                  <tr><td className="k">Deposit paid</td><td className="v">− {money(payment.depositPaid, cur)}</td></tr>
                  <tr className="grand"><td className="k">Total outstanding</td><td className="v">{money(payment.outstanding, cur)}</td></tr>
                </>
              )}
            </tbody>
          </table>
        </div>
        {Math.abs(order.adjustment || 0) > 0.005 && order.adjustment_reason && (
          <p style={{ fontSize: 9.5, color: '#9a3412', textAlign: 'right', marginTop: -4, marginBottom: 10 }}>
            Adjustment reason: {order.adjustment_reason}
          </p>
        )}

        <div className="si-words">{amountInWords(payment.depositPaid > 0 ? payment.outstanding : payment.invoiceTotal, cur)}</div>

        {bankBlock && (
          <div className="si-bank">
            <h4>Remittance</h4>
            <pre>{bankBlock}</pre>
          </div>
        )}

        {order.notes && (
          <div className="si-notes">
            <span className="lbl">Remarks</span>
            {order.notes}
          </div>
        )}

        <div className="si-sign">
          <div>
            <div className="space">
              {stampUrl && <img className="stamp" src={stampUrl} alt="" />}
            </div>
            <div className="line">ISSUED BY · {issuer.name}</div>
          </div>
          {showReceivedBy && (
            <div>
              <div className="space" />
              <div className="line">RECEIVED BY · {order.customer_name || '—'}</div>
            </div>
          )}
        </div>

        <div className="si-foot">
          <div className="nm">{issuer.name}</div>
          <div>{issuer.address}</div>
          <div>{issuerContact}</div>
        </div>
      </div>
    </div>
  )
}
