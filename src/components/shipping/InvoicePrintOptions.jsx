import { accountForCurrency, listBankAccounts } from '../../bankAccounts'

// Keep the selection in the keyed print view. Never write back to bank settings.
export async function loadPrintBanks(orderCurrency) {
  const currency = orderCurrency?.trim().toUpperCase()
  try {
    const rows = currency ? await listBankAccounts({ currency, activeOnly: true }) : []
    const accounts = rows.filter(a => a.active && a.currency === currency)
    return { accounts, selected: accountForCurrency(accounts, currency) }
  } catch {
    // Staff without bank access can still print the document.
    return { accounts: [], selected: null, unavailable: true }
  }
}

export default function InvoicePrintOptions({ id, currency, banks, onSelect, extra, children }) {
  const { accounts, selected, unavailable } = banks
  return (
    <section className="invoice-options" aria-label="Invoice print options">
      <style>{`
        @media print { .invoice-options { display: none !important; } }
        .invoice-options { max-width: 740px; margin: 0 auto 24px; padding: 16px; background: #f3f0e9;
          color: #37383c; font: 14px/1.45 'Work Sans', system-ui, sans-serif; }
        .invoice-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
        .invoice-controls select { flex: 1 1 260px; min-width: 0; width: 100%; min-height: 44px; font-size: 16px;
          padding: 6px; background: white; border: 1px solid #d5d5d8; }
        .si-receipt { display: flex; align-items: center; gap: 8px; min-height: 44px; cursor: pointer; }
        .si-receipt input { width: 16px; height: 16px; accent-color: #48494f; }
        .invoice-options p { margin: 6px 0 14px; font-size: 13px; color: #54555c; }
        .invoice-options .print-btn:last-child { background: white; color: #37383c; border: 1px solid #d5d5d8; }
        .invoice-options .print-btn { min-height: 44px; background: #48494f; display: block; margin: 0; padding: 9px 26px; color: #fff;
          border: none; border-radius: 6px; cursor: pointer; font-size: 13px; letter-spacing: .02em; }
      `}</style>
      <div className="invoice-controls">
        <label htmlFor={id}>Bank account ({currency})</label>
        <select id={id} value={selected?.id ?? ''} disabled={!accounts.length}
          onChange={e => onSelect(accounts.find(a => String(a.id) === e.target.value))}>
          {!accounts.length && <option value="">{unavailable ? 'Bank details unavailable' : 'No active account'}</option>}
          {accounts.map(a => (
            <option key={a.id} value={a.id}>
              {a.label || a.bank_name} · {a.account_no || a.iban || a.beneficiary}{a.is_default ? ' (default)' : ''}
            </option>
          ))}
        </select>
        {extra}
      </div>
      <p>{!selected && 'This invoice will print without bank details. '}These options apply only to this printout or PDF.</p>
      <div className="invoice-controls">{children}</div>
    </section>
  )
}
