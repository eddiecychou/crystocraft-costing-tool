import { Text, Font } from '@react-pdf/renderer'
import LineBreaker from 'linebreak'
import QuestrialRegular from '../assets/fonts/Questrial-Regular.ttf'
import WorkSansRegular  from '../assets/fonts/WorkSans-Regular.ttf'
import WorkSansMedium   from '../assets/fonts/WorkSans-Medium.ttf'
import WorkSansSemiBold from '../assets/fonts/WorkSans-SemiBold.ttf'

// Full Traditional-Chinese face (~5.7MB) is loaded from a pinned CDN at render
// time rather than bundled in git. react-pdf only fetches it when a Text actually
// uses the family — i.e. only for exports that contain Chinese characters.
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

// CJK detection → swap content fields to the Traditional-Chinese face.
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/
export const contentFont = s => (CJK.test(String(s ?? '')) ? 'Noto Sans TC' : 'Questrial')

export function wrapTableText(value) {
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

// Allow long option codes to wrap in the narrower comparison columns.
// Tiny break opportunities preserve the printed code without hyphens.
export function optionText(value) {
  if (!/\S{14}/u.test(value)) return wrapTableText(value)
  return value.split(/(\S{14,})/u).map((part, i) => {
    if (i % 2 === 0 || CJK.test(part)) return wrapTableText(part)
    return part.match(/.{1,8}/gu).map((piece, j) => (
      <Text key={i+'-'+j}>{piece}<Text style={{fontSize:0.01}}>{' '}</Text></Text>
    ))
  })
}
