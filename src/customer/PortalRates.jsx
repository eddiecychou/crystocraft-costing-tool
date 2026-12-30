import { useEffect, useState } from 'react'
import { HKD_ONLY, loadConfiguredExchangeRates } from '../configuredExchangeRates'
import { convertFromHKD, convertFromUSD } from '../domain/customerCurrency'

// Test only the conversions actually needed. USD Range prices, HKD gifts
// and direct fixed USD rates can be shown without reading Settings.
export function usePortalRates(profile, { gifts = false, range = false }) {
  const ready = rates => (!gifts || convertFromHKD(1, profile, rates) != null)
    && (!range || convertFromUSD(1, profile, rates) != null)
  const needsRates = !ready(HKD_ONLY)
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState(null)
  const key = JSON.stringify([profile?.id, profile?.base_currency, profile?.fx_rate, needsRates, attempt])
  useEffect(() => {
    if (!needsRates) return
    let live = true
    loadConfiguredExchangeRates().then(
      ({rates}) => { if (live) setResult({key, rates}) },
      () => { if (live) setResult({key, rates: HKD_ONLY}) },
    )
    return () => { live = false }
  }, [key, needsRates])
  const loaded = needsRates && result?.key === key
  const rates = loaded ? result.rates : HKD_ONLY
  return { rates, ready: ready(rates), loading: needsRates && !loaded, retry: () => retry(n => n + 1) }
}

export function RateNotice({ fx }) {
  if (fx.ready) return null
  return <p role="status" className="my-3 text-sm text-ink-70">
    {fx.loading ? 'Loading prices…' : <>Currency conversion unavailable.{' '}
      <button type="button" className="underline text-brand-700" onClick={fx.retry}>Retry prices</button></>}
  </p>
}
