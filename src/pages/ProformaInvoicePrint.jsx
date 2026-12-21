import { galleryDisplayUrl } from '../brandGalleryUrls'
import { asOcDate, formatOcDate } from '../ocTime.js'
import { documentIssuerContact, hongKongDocumentIssuer } from '../domain/documentIssuer.js'
import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { getOrder, getOrderLines, computeOrderTotals, orderUc } from '../shipping'
import { loadCustomers, primaryContact, contactAddress } from '../domain/customer'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { listBankAccounts, accountForCurrency, formatBankDetails } from '../bankAccounts'
import { downloadCsv } from '../exportCsv'
import { amountInWords } from '../constants'
import { pdfFileTitle } from '../pdfFilename'
import { downloadOrderInvoiceExcel } from '../invoiceExcel'
import { documentVoidAction } from '../documentVoids'
import { piDocumentIdentity } from '../documentVoidModel'
import DocumentVoidConfirmation from '../components/shipping/DocumentVoidConfirmation'
import logoUrl from '../assets/logo.png'

// Proforma Invoice — the document CuiLing currently generates in JES and prints
// to PDF for the customer. Reproducing it here is what lets an order be
// originated in the app instead of re-keyed from JES, and it retires the
// AI-parse loop: the app has been parsing a PDF of a document it could produce
// itself (netlify/edge-functions/extract-pi.js).
//
// Same approach as PurchaseOrderPrint: print-CSS + window.print(), not
// @react-pdf. Keeps bilingual text and page breaks the browser's problem, and
// matches the document the team already recognises.

const money = (v, cur) =>
  `${cur} ${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const fmtDate = (s) => {
  if (!s) return '—'
  const d = asOcDate(s)
  return isNaN(d) ? s : formatOcDate(d, { day: '2-digit', month: 'short', year: 'numeric' }, 'en-GB')
}

function PiVoidHistory({ entries }) {
  if (!entries.length) return null
  return (
    <details className="no-print mb-4 text-sm">
      <summary>PI void history</summary>
      <ul>{entries.map(entry => <li key={JSON.stringify([entry.no, entry.revision])}>
        {entry.no}{entry.revision > 0 && ` · Rev ${entry.revision}`}{entry.voidedAt && ` · ${fmtDate(entry.voidedAt)}`} · {entry.reason}
      </li>)}</ul>
    </details>
  )
}

export default function ProformaInvoicePrint() {
  const { id } = useParams()
  return <ProformaInvoiceDocument key={id} id={id} />
}

function ProformaInvoiceDocument({ id }) {
  const [order, setOrder] = useState(null)
  const [lines, setLines] = useState([])
  const [customer, setCustomer] = useState(null)
  const [bank, setBank] = useState(null)
  // The company chop, uploaded once in Settings → Quote branding and already
  // used on quotations. Reused rather than given its own setting: it is the
  // same company signing the same customer's document, and two places to
  // upload it is two places for it to be out of date.
  const [stampUrl, setStampUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [review, setReview] = useState(null)
  const [showVoid, setShowVoid] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [statusAttempt, setStatusAttempt] = useState(0)
  const pi = piDocumentIdentity(order)
  const reviewed = review?.orderId === id && review?.current?.no === pi?.no && review?.current?.revision === pi?.revision
  const voided = reviewed && review.history.find(entry => entry.no === pi?.no && entry.revision === pi?.revision)

  useEffect(() => {
    if (!pi) return
    const controller = new AbortController()
    setReview(null)
    setStatusError('')
    documentVoidAction('pi_status', { orderId: id }, controller.signal).then(result => {
      if (controller.signal.aborted) return
      if (result.current?.no !== pi.no || result.current?.revision !== pi.revision) {
        setStatusError('The saved PI changed. Reload this page to see the current document.')
        return
      }
      setReview({ ...result, orderId: id })
    }).catch(failure => {
      if (!controller.signal.aborted) setStatusError(failure.message)
    })
    return () => controller.abort()
  }, [id, pi?.no, pi?.revision, statusAttempt])

  async function voidPi(reason) {
    const saved = await documentVoidAction('void_pi', { orderId: id, target: pi, version: review.version, reason })
    setReview(current => ({ ...review, ...current, history: [saved.void, ...(current ?? review).history.filter(
      entry => entry.no !== pi.no || entry.revision !== pi.revision
    )] }))
    setShowVoid(false)
  }

  async function exportActivePi(run) {
    if (!pi) { run(); return }
    try {
      const latest = await documentVoidAction('pi_status', { orderId: id })
      if (latest.current?.no !== pi.no || latest.current?.revision !== pi.revision || latest.version !== review.version)
        throw Error('The saved PI changed. Reload this page to see the current document.')
      setReview({ ...latest, orderId: id })
      if (!latest.history.some(entry => entry.no === pi.no && entry.revision === pi.revision)) run()
    } catch (failure) {
      setReview(null)
      setStatusError(failure.message)
    }
  }

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const o = await getOrder(id)
        if (!o) throw new Error('Order not found.')
        const [ls, customers] = await Promise.all([getOrderLines(id), loadCustomers()])
        if (!alive) return
        setOrder(o)
        setLines(ls)
        setCustomer(customers.find((c) => c.id === o.customer_id) || null)
        // Bank details are admin-gated; a non-admin can still print the PI, it
        // just omits the remittance block rather than failing the whole page.
        try {
          const accounts = await listBankAccounts()
          if (alive) setBank(accountForCurrency(accounts || [], o.currency))
        } catch { /* no bank block */ }
        // Same treatment as the bank block: a missing or unreadable chop prints
        // an unstamped invoice rather than failing the page.
        try {
          const snap = await getDoc(doc(db, 'settings', 'quote_branding'))
          if (alive && snap.exists()) setStampUrl(snap.data().stamp_url || '')
        } catch { /* unstamped */ }
      } catch (e) {
        if (alive) setError(e.message || 'Could not load this order.')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [id])

  // Drive the browser's "Save as PDF" default filename (see pdfFilename.js) —
  // restore the previous title on unmount so navigating elsewhere in the app
  // doesn't leave the tab stuck on this order's name.
  useEffect(() => {
    if (!order) return
    const prev = document.title
    document.title = pdfFileTitle([
      order.erp_so_no || 'PI',
      orderUc(order) || null,
      order.customer_name || customer?.company_name,
    ])
    return () => { document.title = prev }
  }, [order, customer])

  if (loading) return <p style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading…</p>
  if (error) return <p style={{ padding: 40, textAlign: 'center', color: '#c00' }}>{error}</p>
  if (pi && !reviewed) return (
    <div className="p-6 text-center">
      <p role={statusError ? 'alert' : 'status'}>{statusError || 'Checking PI status…'}</p>
      {statusError && <button type="button" className="btn-secondary mt-3" onClick={() => setStatusAttempt(i => i + 1)}>Retry</button>}
    </div>
  )
  if (voided) return (
    <section className="card p-6 max-w-xl mx-auto mt-6">
      <h1 role="status" className="text-lg text-brand-600 mb-3">
        PI {voided.no}{voided.revision > 0 && ` · Rev ${voided.revision}`} · VOID
      </h1>
      <PiVoidHistory entries={review.history} />
    </section>
  )

  const issueDate = order.order_date
  const issuer = hongKongDocumentIssuer(issueDate)
  const issuerContact = documentIssuerContact(issuer)
  const cur = order.currency || 'USD'
  const { subtotal, chargesTotal, discountAmount, total } = computeOrderTotals(order, lines)
  // Charge lines (freight, insurance, one-off fees) carry a price but no qty.
  // They are listed after the product lines and aggregated in the totals — an
  // invoice that is ONLY a freight charge is a real case and must not render an
  // empty line table.
  const productLines = lines.filter((l) => (parseFloat(l.qty_ordered) || 0) > 0)
  const chargeLines = lines.filter((l) => !((parseFloat(l.qty_ordered) || 0) > 0) && (parseFloat(l.unit_price) || 0) !== 0)
  // Sum across all product lines regardless of each line's own unit (almost
  // always PCS in practice) — a count of "how many pieces total", not a
  // unit-aware conversion.
  const totalQty = productLines.reduce((sum, l) => sum + (parseFloat(l.qty_ordered) || 0), 0)
  const qtyUnits = new Set(productLines.map((l) => (l.unit || '').trim()).filter(Boolean))
  const qtyUnitLabel = qtyUnits.size === 1 ? [...qtyUnits][0] : ''
  // Photo column appears only when a line actually carries an image, so the
  // many text-only proformas (figurine and charge lines never get one — see
  // ShipmentForm) are laid out exactly as before rather than gaining an empty
  // column. Set per line on the order; corp gift / ad-hoc only.
  const hasImages = lines.some((l) => l.line_image)
  const colCount = hasImages ? 7 : 6
  const dest = order.destination || {}
  const destText = [dest.city, dest.country].filter(Boolean).join(', ')
  const bankBlock = formatBankDetails(bank)
  // A PI raised in one currency against a bank account in another is a real
  // payment failure, so say so on screen rather than letting it print silently.
  const currencyMismatch = bank && bank.currency && bank.currency !== cur

  // The PI's line table as a CSV. `withPrices` is the whole point of the
  // feature: the factory needs codes, descriptions and quantities, and should
  // not be handed the customer's pricing.
  //
  // Charge lines (freight, insurance) are included in both. They are part of
  // the order, and dropping them silently from the unpriced file would make it
  // disagree with the printed document for no stated reason — they simply come
  // out with a blank quantity, as they print.
  function exportCsv(withPrices) {
    const rows = [
      ...productLines.map((l, i) => ({ n: i + 1, l, charge: false })),
      ...chargeLines.map((l, i) => ({ n: productLines.length + i + 1, l, charge: true })),
    ]
    const qtyOf = r => (r.charge ? '' : (parseFloat(r.l.qty_ordered) || 0))
    const upOf = r => (parseFloat(r.l.unit_price) || 0)
    const columns = [
      { label: '#', value: r => r.n },
      { label: 'Item Code', value: r => r.l.item_code || '', text: true },
      { label: 'Description', value: r => r.l.description || '' },
      { label: 'Tier remarks', value: r => r.l.tier_remarks || '' },
      { label: 'Qty', value: qtyOf },
      { label: 'Unit', value: r => (r.charge ? '' : (r.l.unit || 'pcs')) },
      ...(withPrices ? [
        { label: `Unit Price (${cur})`, value: upOf },
        { label: `Amount (${cur})`, value: r => (r.charge ? upOf(r) : (parseFloat(r.l.qty_ordered) || 0) * upOf(r)) },
      ] : []),
    ]
    const ref = String(orderUc(order) || order.erp_so_no || id).replace(/[^\w.-]+/g, '-')
    downloadCsv(`PI_${ref}${withPrices ? '' : '_no-prices'}`, columns, rows)
  }

  return (
    <div className="pi-doc">
      <style>{`
        @page { size: A4 portrait; margin: 14mm 18mm; }
        @media print { body { margin: 0; } .print-btn, .pi-warn, .pi-tools, .no-print { display: none !important; } }
        .pi-tools { display: flex; justify-content: center; gap: 10px; margin: 0 auto 18px; flex-wrap: wrap; }
        .pi-tools button { padding: 7px 16px; background: #fff; color: #444; border: 1px solid #d8d8d8;
          border-radius: 6px; cursor: pointer; font-size: 12px; }
        .pi-tools button:hover { border-color: #b8935a; color: #1a1a1a; }
        /* Plain white, unconditionally — not gated behind @media print and not
           wrapped in a CARD (max-width/box-shadow/border, a different colour
           behind it). A card needs @media print to strip it back to a flat
           page, and several mobile "Save as PDF" paths (iOS Share Sheet in
           particular) render the on-screen layout as-is without ever applying
           print media — so the shadow/border baked straight into the PDF
           instead of being stripped. Reported by the owner 2026-07-30, then
           again 2026-07-30 after the first (card-based) fix regressed this
           exact document on mobile.
           Screen padding is safe when print media is unavailable:
           it has no border, no shadow, and sits on the SAME white as the
           page itself, so there is nothing for a path that skips print media
           to bake in visibly — white space next to white space either way.
           (Reported again 2026-08-04: on-screen, the text ran edge-to-edge
           with no breathing room at all.) */
        .pi-doc { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a1a; font-size: 10.5px; line-height: 1.45;
          background: #fff; padding: 32px clamp(16px, 5vw, 48px); }
        .pi-doc * { box-sizing: border-box; }
        .print-btn { display: block; margin: 0 auto 18px; padding: 9px 26px; background: #1a1a1a; color: #fff;
          border: none; border-radius: 6px; cursor: pointer; font-size: 13px; letter-spacing: .02em; }
        .pi-warn { max-width: 640px; margin: 0 auto 16px; padding: 8px 12px; background: #fff7ed; border: 1px solid #fed7aa;
          border-radius: 6px; color: #9a3412; font-size: 11px; text-align: center; }
        .pi-accent { height: 4px; background: #b8935a; border-radius: 2px; margin-bottom: 16px; }
        .pi-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
        .pi-logo { height: 30px; width: auto; aspect-ratio: 617 / 108; margin-bottom: 10px; display: block; }
        .pi-company { text-align: right; font-size: 9.5px; color: #555; line-height: 1.5; }
        .pi-company .nm { font-size: 11px; color: #1a1a1a; font-weight: 600; }
        .pi-title { font-size: 22px; font-weight: 700; letter-spacing: .06em; margin: 4px 0 2px; }
        .pi-meta-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px; margin: 14px 0 20px; }
        .pi-box { border: 1px solid #e4e4e4; border-radius: 8px; padding: 12px 14px; }
        .pi-box h4 { margin: 0 0 6px; font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em; color: #999; font-weight: 600; }
        .pi-cust .name { font-size: 13px; font-weight: 600; }
        .pi-cust .addr { color: #666; margin-top: 3px; white-space: pre-wrap; }
        .pi-kv { display: flex; justify-content: space-between; padding: 2px 0; gap: 12px; }
        .pi-kv .k { color: #888; }
        .pi-kv .v { font-weight: 500; text-align: right; }
        table.pi-lines { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
        table.pi-lines th { background: #1a1a1a; color: #fff; font-weight: 500; font-size: 9px; text-transform: uppercase;
          letter-spacing: .05em; padding: 7px 8px; text-align: left; }
        table.pi-lines th.r, table.pi-lines td.r { text-align: right; }
        table.pi-lines td { padding: 7px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
        /* A line must never be sliced by a page boundary. Without this, row 50
           of a 52-line invoice printed as "1," with the rest of the amount on
           the far side of the break, and row 49's total came out cut through
           the middle — a figure on an invoice rendered unreadable, which is
           worse than an ugly page. Reported by CuiLing 2026-07-24.
           Both spellings: page-break-inside is what most print engines still
           honour, break-inside is the modern one. */
        table.pi-lines tr, table.pi-lines td { page-break-inside: avoid; break-inside: avoid; }
        /* Repeat the column headers on every page. A 3-page invoice whose
           later pages are unlabelled columns of numbers is hard to check. */
        table.pi-lines thead { display: table-header-group; }
        table.pi-lines tfoot { display: table-footer-group; }
        /* Keep the closing blocks whole; splitting a total or a bank block
           across pages is the same class of problem as splitting a line. */
        .pi-totals, .pi-words, .pi-bank, .pi-sign { page-break-inside: avoid; break-inside: avoid; }
        /* Keep the signature block and whatever precedes it directly (bank,
           remarks) from being torn apart, without dragging the whole closing
           run to the next page as one unit — an earlier .pi-closing wrapper
           did that and left a short invoice's page 1 half empty with
           everything from Subtotal down shoved onto page 2 (owner,
           2026-08-27). The footer is no longer part of this: it is a fixed
           running footer (see @media print below), so a break landing
           "before the footer" is no longer possible. */
        .pi-bank, .pi-notes, .pi-sign { break-inside: avoid; }
        /* One-off MISC lines carry multi-line descriptions; without this they
           collapse into one run-on line. */
        table.pi-lines .tier-remarks { white-space: pre-wrap; overflow-wrap: anywhere; margin-top: 5px; font-size: 9px; color: #555; }
        table.pi-lines td.desc { white-space: pre-wrap; }
        table.pi-lines tr:nth-child(even) td { background: #fafafa; }
        .pi-code { font-family: 'SF Mono', Menlo, monospace; font-size: 9.5px; }
        /* print-color-adjust keeps the photo from being dropped when
           "background graphics" is off in the print dialog — same reason the
           chop below needs it. */
        .pi-lineimg { width: 100%; max-width: 72px; aspect-ratio: 1; object-fit: cover; border-radius: 3px;
          display: block; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .pi-totals { display: flex; justify-content: flex-end; margin-top: 10px; }
        .pi-totals table { width: 260px; }
        .pi-totals td { padding: 3px 8px; }
        .pi-totals td.k { color: #777; }
        .pi-totals td.v { text-align: right; font-variant-numeric: tabular-nums; }
        .pi-totals tr.grand td { border-top: 2px solid #1a1a1a; font-size: 13px; font-weight: 700; padding-top: 6px; }
        .pi-words { margin: 12px 0 18px; padding: 8px 12px; background: #faf6ef; border-left: 3px solid #b8935a;
          border-radius: 4px; font-style: italic; color: #6b5a3e; font-size: 10px; }
        .pi-bank { border: 1px solid #e4e4e4; border-radius: 8px; padding: 12px 14px; margin-bottom: 18px; }
        .pi-bank h4 { margin: 0 0 6px; font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em; color: #999; font-weight: 600; }
        .pi-bank pre { margin: 0; font-family: inherit; font-size: 10px; color: #333; white-space: pre-wrap; line-height: 1.6; }
        .pi-notes { font-size: 10px; color: #555; margin-bottom: 22px; white-space: pre-wrap; }
        .pi-notes .lbl { font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em; color: #999; display: block; margin-bottom: 3px; }
        .pi-sign { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 26px; }
        .pi-sign .space { height: 70px; position: relative; }
        /* The company chop sits ON the signature line, as it does on a quote
           (QuotePDF signBox/stampImg) — same asset, same placement, so the two
           documents a customer receives look like they came from one company.
           print-color-adjust keeps it from being dropped by "background
           graphics off", which is the default in some print dialogs. */
        .pi-sign .stamp { position: absolute; bottom: 0; left: 4px; max-width: 240px; max-height: 92px;
          object-fit: contain; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .pi-sign .line { border-top: 1px solid #999; padding-top: 5px; font-size: 9px; color: #777; }
        .pi-foot { margin-top: 26px; padding-top: 10px; border-top: 1px solid #eee; text-align: center; font-size: 9px; color: #888; line-height: 1.6; }
        .pi-foot .nm { font-weight: 600; color: #555; }
        /* Company footer pinned to the bottom of EVERY printed page rather
           than flowing after the signatures — which landed it mid-page on a
           short invoice and only on the last page of a multi-page one.
           Repeat only the footer clearance at each page break. The A4
           margins already provide the top and side spacing.
           Matches the fixed footer QuotePDF got on 2026-08-27. */
        @media print {
          .pi-foot { position: fixed; left: 0; right: 0; bottom: 0; margin: 0;
            padding-top: 8px; background: #fff; }
          .pi-doc { padding: 0 0 66px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
          .pi-meta-grid { margin: 10px 0 12px; }
          .pi-words { margin: 8px 0 12px; }
          .pi-bank, .pi-notes { margin-bottom: 12px; }
          .pi-accent, .pi-head { margin-bottom: 10px; }
          .pi-box, .pi-bank { padding-block: 8px; }
          table.pi-lines td { padding-block: 5px; }
          .pi-lineimg { max-width: 60px; }
        }
      `}</style>

      <button className="print-btn" onClick={() => exportActivePi(() => window.print())}>Print / Save as PDF</button>
      <button className="print-btn" onClick={() => exportActivePi(() => downloadOrderInvoiceExcel(order, lines, 'proforma', { subtotal, chargesTotal, discountAmount, total }))}>Download Excel</button>

      {/* CSV of the line table (XiangXia, 2026-07-23). Two buttons rather than a
          checkbox so the choice is one click and, more importantly, so the
          FILENAME records which one it is — a priced PI and an unpriced one look
          identical sitting in a Downloads folder, and only one of them should
          reach the factory floor. Lines only: totals as trailing rows would
          break the table for Excel, and a sum is one formula away. */}
      <div className="pi-tools">
        <button type="button" onClick={() => exportActivePi(() => exportCsv(true))}>Export CSV</button>
        <button type="button" onClick={() => exportActivePi(() => exportCsv(false))}>Export CSV — no prices</button>
        {pi && <button type="button" onClick={() => setShowVoid(true)}>Void PI</button>}
      </div>
      {showVoid && <DocumentVoidConfirmation label="Void PI" document={pi.no + (pi.revision ? ` · Rev ${pi.revision}` : '')}
        onCancel={() => setShowVoid(false)} onConfirm={voidPi} />}
      {reviewed && <PiVoidHistory entries={review.history} />}

      {currencyMismatch && (
        <div className="pi-warn">
          This PI is in <strong>{cur}</strong> but the bank account shown is in <strong>{bank.currency}</strong>.
          Set a default {cur} account in Settings → Bank Accounts before sending.
        </div>
      )}

      <div className="pi-accent" />

      <div className="pi-head">
        <div>
          <img className="pi-logo" src={logoUrl} alt="" width="617" height="108" />
          <div className="pi-title">PROFORMA INVOICE{order.pi_revision > 0 ? ` — REV ${order.pi_revision}` : ''}</div>
        </div>
        <div className="pi-company">
          <div className="nm">{issuer.name}</div>
          <div>{issuer.address}</div>
          <div>{issuerContact}</div>
        </div>
      </div>

      <div className="pi-meta-grid">
        <div className="pi-box pi-cust">
          <h4>Bill To</h4>
          <div className="name">{order.customer_name || customer?.company_name || '—'}</div>
          {(() => {
            // order.contact_id, if set, addresses this PI to a SPECIFIC
            // contact rather than always the customer's primary — falls back
            // to primary for older orders with no contact chosen.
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
        <div className="pi-box">
          {/* One reference, not two. "PI No." and "UC#" printed the same
              number on the same document until 2026-07-21. */}
          <div className="pi-kv"><span className="k">UC#</span><span className="v pi-code">{orderUc(order) || '—'}</span></div>
          <div className="pi-kv"><span className="k">{/^SO/i.test(order.erp_so_no || '') ? 'SO No.' : 'Doc No.'}</span><span className="v pi-code">{order.erp_so_no || '—'}</span></div>
          {order.customer_po && <div className="pi-kv"><span className="k">Customer PO</span><span className="v">{order.customer_po}</span></div>}
          <div className="pi-kv"><span className="k">Date</span><span className="v">{fmtDate(issueDate)}</span></div>
          {order.pi_revision > 0 && <div className="pi-kv"><span className="k">Revision</span><span className="v">Rev {order.pi_revision}</span></div>}
          <div className="pi-kv"><span className="k">Currency</span><span className="v">{cur}</span></div>
          {order.incoterm && <div className="pi-kv"><span className="k">Incoterm</span><span className="v">{order.incoterm}</span></div>}
          {order.payment_terms && <div className="pi-kv"><span className="k">Payment Terms</span><span className="v">{order.payment_terms}</span></div>}
          {order.est_ship_date && <div className="pi-kv"><span className="k">Est. Ship Date</span><span className="v">{fmtDate(order.est_ship_date)}</span></div>}
          {destText && <div className="pi-kv"><span className="k">Destination</span><span className="v">{destText}</span></div>}
          {dest.port && <div className="pi-kv"><span className="k">Port</span><span className="v">{dest.port}</span></div>}
        </div>
      </div>

      <table className="pi-lines">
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
                  <td>{l.line_image && <img className="pi-lineimg" src={galleryDisplayUrl(l.line_image)} alt="" />}</td>
                )}
                <td className="pi-code">{l.item_code || '—'}</td>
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
                <td>{l.line_image && <img className="pi-lineimg" src={galleryDisplayUrl(l.line_image)} alt="" />}</td>
              )}
              <td className="pi-code">{l.item_code || '—'}</td>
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

      <div className="pi-totals">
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
              <tr className="grand"><td className="k">Total</td><td className="v">{money(total, cur)}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="pi-words">{amountInWords(total, cur)}</div>

        {bankBlock && (
          <div className="pi-bank">
            <h4>Remittance</h4>
            <pre>{bankBlock}</pre>
          </div>
        )}

        {order.notes && (
          <div className="pi-notes">
            <span className="lbl">Remarks</span>
            {order.notes}
          </div>
        )}

        <div className="pi-sign">
          <div>
            <div className="space">
              {stampUrl && <img className="stamp" src={stampUrl} alt="" />}
            </div>
            <div className="line">ISSUED BY · {issuer.name}</div>
          </div>
          <div>
            <div className="space" />
            <div className="line">CONFIRMED BY · {order.customer_name || '—'}</div>
          </div>
        </div>

      <div className="pi-foot">
        <div className="nm">{issuer.name}</div>
        <div>{issuer.address}</div>
        <div>{issuerContact}</div>
      </div>
    </div>
  )
}
