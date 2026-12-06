import assert from 'node:assert/strict'
import { test } from 'node:test'
import { JSDOM } from 'jsdom'
import { roseIssue, reviewedRoseHtml } from '../newsletter/roseIssue.js'
import { newsletterFooterLink } from '../newsletter/content.js'

test('reviewed issue uses the supplied MAIN image and only the approved article link', () => {
  const photo = 'https://example.invalid/catalogue/main.jpg?alt=media&token=fixture'
  const doc = new JSDOM(reviewedRoseHtml(photo)).window.document
  assert.equal(doc.title, 'A crystal rose you can make your own')
  assert.equal(doc.body.firstElementChild.textContent, 'A closer look at the petals and the little plaque you can personalise.')
  assert.equal(doc.querySelector('h1').textContent, 'A rose made to hold a message.')
  assert.deepEqual([...doc.images].map(img => [img.src, img.alt]), [
    ['https://www.crystocraft.com/wp-content/uploads/2021/10/crystocraft-logo-h-600x97.png', 'Crystocraft'],
    [photo, 'Fuchsia Crystal Fabric rose with a heart-shaped plaque.'],
  ])
  assert.deepEqual([...doc.querySelectorAll('a')].map(a => [a.textContent, a.getAttribute('href')]), [
    ['See the rose and engraving ideas', 'https://www.crystocraft.com/blog/crystal-fabric-rose-figurine/?utm_source=crystocraft&utm_medium=email&utm_campaign=crystal_fabric_rose_intro&utm_content=story_button'],
    ['Unsubscribe', null],
  ])
  assert.equal(doc.querySelector('a:last-child:not([href])').outerHTML, newsletterFooterLink('Unsubscribe'))
  assert.equal(roseIssue.caption, 'D0605-001-CFU000')
})

test('catalogue JPEG matches the fingerprint of the reviewed asset', { skip: !process.env.CC_REVIEWED_ROSE_JPEG }, async () => {
  const { readFile } = await import('node:fs/promises')
  const { createHash } = await import('node:crypto')
  const bytes = await readFile(process.env.CC_REVIEWED_ROSE_JPEG)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), roseIssue.sha256)
  assert.equal(createHash('md5').update(bytes).digest('base64'), roseIssue.md5)
})
