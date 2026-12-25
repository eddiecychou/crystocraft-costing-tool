# Multilingual WooCommerce catalogue releases

Use this alongside the [SEO Control Plane](SEO-CONTROL-PLANE.md), [marketing workflow](MARKETING-WORKFLOW.md), [WPML preflight](../../SEO/WPML-ELEMENTOR-PREFLIGHT.md) and [publishing load checks](../../SEO/PUBLISHING-LOAD-20261222.md). The [catalogue register](../../SEO/CATALOGUE-REVIEW-20261222.md) contains worked examples. Release IDs and owner exceptions belong to their original release.

## Plan and preview

1. Rank categories by organic landing traffic, enquiries and gaps. Record the reporting period. Separate translated category coverage from translated product coverage. A localized storefront can display English fallback products with HTTP 200.
2. Inventory each English product and taxonomy group by WPML translation group ID. Record language, source, status, slug, native term, parent and public URL. Query without fallback first. Check drafts, aliases and existing slugs before creating anything. Keep Simplified Chinese hidden. Verify the current public language list.
3. Confirm availability against the exact OC finished-goods SKU and WooCommerce variations. Distinguish retail, wholesale, retired and enquiry-only products. Keep stock exceptions separate from translation work.
4. Preview the English archive on staging. Use approved landscape footage, a matching poster and a pause control. Show complete products at credible relative sizes. Use real application photos. Test keyboard and touch selection, long titles and small screens. Keep the underlying WooCommerce grid, ordering, pagination and language controls. Scope custom presentation to the intended host, environment, archive and page.

## Translate and publish

1. Capture a private backup, check archive integrity and save the scoped OC source snapshot. Compare protected records before writing. Document the restore path. A checksum alone does not demonstrate a successful restore.
2. Translate public wording only. Keep credentials, customer material, WordPress metadata and Elementor structure local. Translate both rendered builder text and fallback descriptions. Check units, names, alt text, fragments split by links and embedded links already pointing to another locale.
3. Validate exact OC payloads, review and release within owner authorization. DSH claims the approved batch and writes standalone drafts. Use distinct localized product slugs where the original slug serves a fallback. Check draft IDs, titles and slugs before linking.
4. Link with WPML in both directions. For categories use the term taxonomy ID for language details and the term ID for assignment. Verify real term relationships as well as filtered storefront results. When replacing fallback categories, keep the archive design available through the transition and test the existing URLs. Scope the final loader to confirmed IDs.
5. Use WCML to synchronize variations and stock. Compare regular and sale prices, active currency, SKU, stock, backorders, weights, variation IDs and values, gallery files, Elementor structure, category and visibility. Compare variations by translation group. Hold unexplained changes. Run the DSH source-save guard before English edits and recheck siblings immediately and after 60 and 120 seconds when testing synchronization.
6. Use a separate OC publication batch for verified draft IDs with only status changing. Recheck the approved before-values and server load. Respect the manual pause. Where a temporary exception is authorized, restore the original marker on exit from each batch, including errors. Never reuse a prior exception.

## Handle interruptions

If DSH stops after claiming a batch, preserve its ID, item indexes and receipts. Restore the pause. Check live IDs, titles, slugs, draft status and WPML groups before retrying. Reconcile uncertain writes individually. Record completed results against the original claim. Submit only confirmed unattempted items for fresh review and release. Verify the combined set against the original source list and retain both receipts. Never replay the whole claim or bypass a load hold.

## Verify the public result

- Resolve links from published IDs in the active language. Check selector, product grid, header switcher, canonical URL, alternate tags, reciprocal links and in-copy links separately. Confirm the final destination ID and language after redirects.
- Check cache refresh results and perform ordinary public GETs. A missing refresh status requires a direct read. Compare gallery sequence with English, including repeated markup. Verify equivalent WPML media by file and checksum.
- Localize customer-facing labels separately from saved option values. Test the actual template with and without an explicit product argument. Restrict display filters to the approved ID, language, WPML family and attribute. Verify the selected variation, price, availability and submitted value in rendered HTML. Distinguish this from a completed order.
- Exercise every selector choice at desktop and mobile widths. Check playback, pause, image decoding, overflow, sorting and stock. Compare protected records again. Report verified results to OC. Save a public URL register, release receipts, exceptions and rollback instructions. Keep private backups and raw admin responses out of the repo.

## Paginated category checks · December 2026

Compare the first, second and a deep page. WordPress may omit the term description on later pages even with the same heading. Check the actual hero, links and tiles, not just a shared heading class or CSS marker. Scope a compact variant to the translated parent term. Do not let it replace unrelated category banners or product videos. Reuse the page-one translations, destinations, image sources and alt text. Preserve one H1, ordering, results, card permissions and the active page.

Check the public HTML, compiled assets and interactive state separately. Compare the shortcuts with page one in each locale. Verify actual image decode, focus order, 44 px targets and grid edges. Test 360, 768 and 1440 px plus 320 px for long labels. Scope selectors to the product list because header navigation also uses cc-grid. Disable smooth scrolling for screenshot measurements and wait for fonts, images and layout. A missing local image is not proof of a broken public image. Verify on the intended host. Keep preview, staged, public and cached responses distinct.

See the [December storefront record](../../SEO/STORE-FRONT-UX-20261225.md) for one-off handling and evidence. A future change needs its own publication approval.
