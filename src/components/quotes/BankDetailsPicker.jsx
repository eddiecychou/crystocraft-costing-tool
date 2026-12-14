import { Banknote, AlertCircle } from 'lucide-react'
import { accountForCurrency } from '../../bankAccounts'

// Payment details for the quotation. Reads from the bank accounts register
// rather than free text — the whole point is that nobody retypes an account
// number. Auto-selects the account matching the quote currency, because paying
// USD into an HKD account costs the customer a forced conversion.
export default function BankDetailsPicker({ quote, accounts, currency, onChange }) {
  const selected = accounts.find(a => a.id === quote.bank_account_id) || null
  const suggested = accountForCurrency(accounts, currency)

  const mismatch = selected && currency && selected.currency !== currency

  return (
    <div className="card p-4 mb-4">
      <h2 className="text-sm text-ink-80 mb-2 flex items-center gap-1.5">
        <Banknote size={15} className="text-ink-60" />
        Payment details <span className="font-normal text-ink-60">(shown on the quotation)</span>
      </h2>

      {!accounts.length ? (
        <p className="text-sm text-ink-60">
          No bank accounts set up yet — add them in Settings → Bank Accounts.
        </p>
      ) : (
        <>
          <select
            value={quote.bank_account_id ?? ''}
            onChange={e => onChange(accounts.find(a => String(a.id) === e.target.value) || null)}
            className="input text-sm mb-2"
          >
            <option value="">— none —</option>
            {accounts.map(a => (
              <option key={a.id} value={a.id}>
                {a.currency} · {a.label || a.bank_name}{a.is_default ? ' (default)' : ''}
              </option>
            ))}
          </select>

          {!selected && suggested && <button type="button" className="text-sm text-brand-700 mb-2"
            onClick={() => onChange(suggested)}>Use suggested {currency} account · {suggested.label || suggested.bank_name}</button>}
          {mismatch && (
            <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-none px-3 py-2 mb-2">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              This quote is in <strong>{currency}</strong> but the selected account is{' '}
              <strong>{selected.currency}</strong>. The customer would pay into the wrong
              currency and lose the conversion.
            </div>
          )}

          {quote.bank_snapshot && (
            <pre className="text-xs text-ink-70 bg-ivory border border-warm-grey rounded-none px-3 py-2 whitespace-pre-wrap font-mono">
              {quote.bank_snapshot}
            </pre>
          )}
        </>
      )}
    </div>
  )
}
