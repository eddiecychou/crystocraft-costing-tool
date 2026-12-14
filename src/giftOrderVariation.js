import { normLine } from './shippingModel.js'
import { variationKey } from './giftVariations.js'

// Keep existing IDs and line numbers intact for saved orders and packing.
// Only the PI's editable line fields belong on the new line.
export function addGiftOrderVariation(lines, index, source, { current, next }) {
  if (lines[index] !== source || source.line_type !== 'corp_gift') {
    throw new Error('This line changed. Reopen it before adding a variation.')
  }
  if (!current.trim() || !next.trim() || variationKey(current) === variationKey(next)) {
    throw new Error('Enter two different descriptions.')
  }
  const line_no = Math.max(lines.length, ...lines.map(line => Number(line.line_no) || 0)) + 1
  const result = [...lines]
  result[index] = { ...source, description: current.trim() }
  result.push({ ...normLine(source), line_no, description: next.trim() })
  return result
}
