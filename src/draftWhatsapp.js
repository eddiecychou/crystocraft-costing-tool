export const whatsappConflict = 'This draft is set to WhatsApp. Switch to Email or mark sent on WhatsApp.'

export function whatsappMode(draft, gate) {
  return draft.channelOverride !== 'email' &&
    (draft.recommendedChannel === 'whatsapp' || gate?.recommendedChannel === 'whatsapp')
}

export function whatsappTarget(draft, gate) {
  const info = gate?.whatsappLatest || draft.whatsappLatest
  const primary = info?.account === 'personal' ? 'personal' : 'business'
  const values = { ...draft }
  for (const [key,value] of Object.entries(gate?.whatsappNumbers || {})) {
    if (value) values[key] = value
  }
  if (draft.source==='contact' && values.whatsapp===values.primaryPhone) values.whatsapp=''
  for (const key of ['whatsapp_' + primary, primary === 'personal' ? 'whatsapp_business' : 'whatsapp_personal', 'whatsapp', 'primaryPhone']) {
    const raw = String(values[key] || '').trim()
    if (!/^\+?[0-9 ().-]+$/.test(raw)) continue
    const digits = raw.replace(/\D/g, '').replace(/^00/, '')
    if (/^[1-9]\d{6,14}$/.test(digits)) return { digits, fromPhone: key === 'primaryPhone' }
  }
  return { digits: '' }
}

export function whatsappLink(digits, body) {
  return digits ? 'https://wa.me/' + digits + '?text=' + encodeURIComponent(body) : 'https://web.whatsapp.com/'
}
