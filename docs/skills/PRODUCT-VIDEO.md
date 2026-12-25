# Product video workflow for OC and the public website

Use for product motion, GIF replacement, poster frames, grouped finishes and playback checks. See the [December handoff](../../SEO/PRODUCT-VIDEO-20261224.md) for exact approved files and [architecture rules](ARCHITECTURE-RULES.md) for write approval.

## Identify the target before editing

1. Confirm the OC product ID, selected group member, hero, gallery order, visibility and source generation. Switch through the options as an approved buyer. One group card can point to several separate product records. A combined hero does not prove every variant has its own clip.
2. Confirm the English WooCommerce ID, canonical URL, hero, options and existing animations. Inspect the gallery AND description. Compare the real product, base, glass and accessories. Similar names can identify unrelated products.
3. Look up native WPML siblings with fallback disabled on each environment. Record each ID and URL. Snapshot the hero, gallery IDs and paths, variation IDs, attributes, prices, stock, text and Elementor data for comparison. Staging and production can have different translated IDs.
4. Distinguish a local preview, an OC media update, an OC code release and public website publication. Check which destinations the owner approved. Use existing product and media tools first. Keep credentials, signed links, customer data, raw HTML and private masters outside Git.

## Source and edit

- Search Final Cut Pro event Original Media, camera folders, the local archive and previous edit lists. Match visual content and source hashes. Camera filenames repeat. Log alternate takes and unresolved provenance.
- Start from the camera footage for smoother movement. Re-encoding a low-frame-rate GIF cannot restore lost motion. Inspect native cadence, orientation and resolution. Prefer one source frame per output frame for slow motion when suitable. Review the start, cuts, transitions and loop at normal playback speed.
- For these square glass clips use 1000 × 1000 H.264, yuv420p, fast-start MP4, silent, 24 or 25 fps according to source and edit. Keep the full rim and base, level the stem, preserve the fingers demonstrating the spin and avoid unwanted fingers in background shots. Use the actual finish and glass combination. Keep labels out of the approved clean export.
- When only one shot changes, cut at a verified keyframe if possible. Check duration, timestamps and decoded frame hashes for the retained section. Check first, middle and last frames of the changed shot. Inspect the poster and thumbnail separately.
- Match the approved file by SHA-256 and byte count before upload and after readback. Keep the previous version and its generation for recovery. Never infer the correct master from a filename like Final.

## OC and buyer portal

At OC revision `828a2a6e`, inspect `src/components/ImageGallery.jsx`, `src/uploadProductVideo.js`, `src/productVideo.js`, `src/components/ProductMedia.jsx`, `netlify/functions/product-motion.js` and `netlify/functions/lib/productMotion.js`. Verify paths against the deployed revision. The documentation checkout can lag the live app.

- Use the existing MP4 upload flow for new video. Preserve the still preview for thumbnails, original-image downloads and PDF/Excel exports. Test MIME type, file extension and actual file bytes. A legacy .gif path can serve a JPEG.
- For a legacy GIF derivative, resolve the authorised source and its generation to the current MP4. Confirm which views share it. Replacing only a verified derivative preserves the source and gallery identity. Avoid duplicate product rows or replacing a poster just to update motion.
- Before an authorised legacy derivative replacement, back up and verify the current object. Compare generation, metageneration, type and hash. Abort on drift. Use conditional writes and read back the exact new generation. Recheck the source and test fresh signed URLs. Do not expose internal media through public links. Follow the architecture rules for any separate production data write.
- For a code change, follow the [release workflow](RELEASE-WORKFLOW.md) including exact-commit CI and both roles on candidate and production. A media-only replacement does not require an app deploy.

## Replace a gallery video and its Front Page card

Use this sequence when uploading a new clip with a new gallery identity. The product cover and each Marketing card have independent selections. For an OC-only request, skip the WooCommerce and WPML steps. Check the deployed editor against the source before writing.

1. **Identify every placement.** Record product type, ID, finish, existing cover, ordered stills and captions, colour assignments and any customer restrictions. In Marketing → Front Page, record each affected card ID, position, selected media and highlight state. A product may appear several times with different photos. An empty YouTube list tells you nothing about motion in the gallery.
2. **Prepare one delivery file.** Keep the full master outside Git. For a silent turntable use H.264 MP4, yuv420p and fast start. Check the first frame, actual decoded frame count, duration, detail pass, loop seam and byte count. Adjust pacing from the original frames before reducing resolution. The current gallery accepts MP4 up to 25 MiB, checks the file header and must decode a preview. The glass recipe above is specific to those clips.
3. **Save the gallery first.** Use the supported uploader for the existing product. Give the clip a distinctive caption. In Range, use the star to place it first only when a new main image is requested. Leave the previous entry available. Save, reopen and compare the poster, caption, order and retained stills. Upload can write files before the form is saved. If a save stalls, reopen and check before retrying.
4. **Update the requested cards.** Follow [Marketing → Front Page](MARKETING-WORKFLOW.md#front-page-product-media). Reopen the editor and match the selected media to the saved gallery entry. If access or selection fails, keep the old media available and report which placement remains unresolved.
5. **Verify playback and retire old media.** Test the intended views below. When removal is authorised, check remaining references including other cards, variant images and colour assignments. Remove only the identified old row, save and check again. A stale pick can cause the buyer API to omit the whole card. Compare retained media, ordering, visibility, pricing and highlight settings. Gallery removal alone gives no evidence of storage deletion.

### Playback checks

Open the card in a visible, active tab with normal motion preferences. Without pressing Play, check the expected clip, duration, muted inline playback, advancing time and rollover. Scroll away and back to check pause and resume. Check reduced motion separately. A still can be intentional. Repeat after reload in the admin gallery and Marketing editor, then with an approved customer on `/shop` and the product detail page. Record each surface and role independently. An admin session at `/shop` cannot establish buyer playback.

| Symptom | Check first |
| --- | --- |
| Editor shows the new cover but the homepage shows an older clip | Compare the card’s saved `image_url` with the new gallery poster. Confirm the same product type and ID. |
| Card missing only for a buyer | Check publication, viewer eligibility and exact gallery or variant membership through the authenticated catalogue. Preserve access controls. |
| Correct poster stays still | Check visibility, reduced motion, browser autoplay policy and the result of `/api/product-motion`. Check for decoded frames. A poster or HTTP 206 alone is insufficient. |

### How OC resolves motion

- [RangeForm](../../src/pages/RangeForm.jsx) and [ImageGallery](../../src/components/ImageGallery.jsx) use [uploadProductVideo](../../src/uploadProductVideo.js). The gallery stores the `.video.jpg` poster. Its `videoGeneration` metadata must match the generation of the same-stem `.video.mp4`. Overwriting that MP4 alone breaks the association. Use the uploader and reselect the new poster.
- [The resolver](../../netlify/functions/lib/productMotion.js) handles legacy GIF derivatives separately, keyed by source path and generation. [ProductMedia](../../src/components/ProductMedia.jsx) obtains temporary playback links and respects viewport, tab visibility and motion preferences. Keep the original media reference in the picker. Never save signed playback links or tokens in notes.
- Run `node --test qa/product-motion.test.mjs qa/customer-homepage-ui.test.mjs` for the resolver and homepage fixtures. Record live playback separately. See the [Rose example](LESSONS-LEARNED.md#rose-video-and-front-page).

## Public WooCommerce product

Reuse the product-scoped pattern in the release record. On staging, restrict the presentation change to the confirmed family and exact attachment paths. Preserve the original gallery if any required match or asset is missing. Keep the hero first, one video second and the remaining stills in order. Reuse the MP4 once in the description and replace other animated slots with relevant stills. Keep accessory instructions meaningful. Check for GIFs in lazy loading and responsive attributes.

Use a poster, play indicator, inline muted looping, visibility-based playback, offscreen pause and reduced-motion handling. Test switching slides and manual controls. Keep the original attachments. Do not re-save Elementor or edit translations to refresh a video. Back up the previous module, lint PHP, check all file hashes, test staging and publish only the same verified package. Give changed MP4s new filenames on the public site. Use the [hosting pacing guide](../../SEO/HOSTING-20261216.md) and refresh only the affected canonical paths, including encoded equivalents when needed.

## Acceptance and recovery

- Check fresh Chrome desktop and touch emulation, here 1440 and 390 CSS pixels. Record whether physical devices were tested. For OC verify admin gallery and approved buyer card and detail. For the public site click or tap the actual thumbnail, watch through the loop, switch photos, then scroll to the description. Record HTTP success, nonzero decoded frames, advancing time, expected dimensions, duration, key scenes, pause, overflow and errors. A poster or a 206 response alone proves very little.
- Check every translated canonical page for the expected file, remaining GIFs, option selectors and gallery order. Compare saved snapshots. Distinguish browser tests from HTML and record checks. Preserve screenshots and sanitized evidence.
- On a timeout, read back the installed hash and public page before retrying. Respect backoff and stop on 503. Never blindly repeat a successful upload. For rollback, confirm the current version still matches this release. Restore only the prior verified derivative with a generation guard or the previous product module. For a first installation, disable only that module to restore the original rendering. Refresh affected pages and repeat the checks. Avoid global purges and unrelated record changes.
