// Offline, single-use conversion for the two separately installed WordPress
// design.css files. Read the reviewed CSS on stdin and write the result to stdout.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const css = readFileSync(0, 'utf8')
const approved = [
  '4f84a856a6390abf882f67b250e82c0747dd7a83988e63b54cf7a0dcad282531', // public
  '36df7ba289444d09956cff342156a4160d2b82b7e5a312dd37f18ee7ecf23f8b', // staging
]
if (!approved.includes(createHash('sha256').update(css).digest('hex'))) {
  throw Error('Unexpected WordPress stylesheet. Review the current version first.')
}

const palette = {
  '091d39': '37383c', '103464': '48494f', '1d4980': '56575e', '375c83': '5e5f67',
  '182c44': '2d2e32', '394b60': '434449', '465d76': '54555c', '702639': '674951',
  'eaf1f8': 'efeff0', 'cbd6e1': 'd5d5d8', 'b3d7ed': 'd9d9dc', '637284': '6a6b74',
  '9cb5cf': 'b1b2b8', 'e7edf4': 'ededef', 'f0f6fb': 'f3f3f4', 'b9cde2': 'cdcdd1',
}
// Keep any alpha suffix, including on the newsletter backdrop.
process.stdout.write(css.replace(/#([a-f0-9]{6})(?=(?:[a-f0-9]{2})?\b)/gi,
  (token, hex) => palette[hex.toLowerCase()] ? '#' + palette[hex.toLowerCase()] : token))
