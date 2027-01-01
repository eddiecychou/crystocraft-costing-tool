# Crystocraft website SEO and WordPress uploads

Closeout dated **7 December 2026, Sydney**. This directory records the website work from the corporate gift publishing programme and the checks used to turn an OC approval into a verified WordPress release.

| Record | Contents |
| --- | --- |
| [WordPress status · 1 January 2027](WORDPRESS-STATUS-20270101.md) | Live VPS and cron, publishing hold, checkout, tracking, mail, CN archive and open monitoring work. [Session history and recovery](../docs/reviews/WORDPRESS-SESSION-20270101.md) |
| [Catalogue improvements](CATALOGUE-REVIEW-20261222.md) | Category releases and remaining holds through 24 December 2026 |
| [WPML catalogue skill](../docs/skills/WPML-CATALOGUE.md) | Staging, OC review, DSH recovery and public verification |
| [Suncatchers URL register](SUNCATCHERS-LINKS-20261224.csv) | 56 public product URLs across eight languages |
| [WPML source-save check](WPML-ELEMENTOR-PREFLIGHT.md) | Check linked Elementor translations before saving English products, including alt-only changes. |
| [Bulk work pacing](HOSTING-20261216.md#local-pacing-for-future-runs) | Use [pace.py](pace.py) to serialize local publishing, cache, Merchant Center and public verification batches. Stop on 503 and reconcile before resuming. |
| [Page register](PAGE-REGISTER.md) | All 127 product families in the audited corporate gift catalogue, their 635 published WordPress IDs across five languages, and the related blog and drinkware pages tracked separately. |
| [Release register](RELEASES.md) | Publication batches, gallery and link changes, checkout repairs, redirects, deferred items, and the readback evidence for each workstream. |
| [Keyword research](KEYWORDS.md) | Hong Kong Keyword Planner records, selected keywords and their reported ranges, and the verified five-language snow globe title update. |
| [Korean WPML rollout](KOREAN-RELEASE.md) | 237 published Korean pages, products and articles plus 82 linked drafts. Includes Picture Frames and Evil Eye release checks, engraving fields and Dazzle Cut link restoration. |
| [SEO control-plane contract](../docs/skills/SEO-CONTROL-PLANE.md) | Authoritative OC approvals, DSH execution and reconciliation behaviour. |
| [Marketing workflow](../docs/skills/MARKETING-WORKFLOW.md#64-wordpress--seo-publishing-contract) | WordPress and WPML publishing requirements, including the corporate gift logo fidelity rules. |

The page register combines the WordPress and WPML catalogue snapshot with the subsequent five-page School Art Bag publication. These are dated observations. The release register distinguishes pages changed in a batch from existing siblings checked alongside them. Before a new write, refresh the affected records in OC and WordPress.

Links into `outputs/` point to local working evidence. The committed registers retain the public URLs, WordPress IDs, and OC batch IDs so the records can be looked up from another checkout.

## Prepare the review

1. Match the OC product to the existing website catalogue using product IDs, variations, dimensions, materials, and photos. Check draft records as well as published pages. The established illuminated hub already matched the proposed USB-C hub in its enclosure, ports, dimensions, and source photos.
2. If the brief calls for demand research, record the Google Keyword Planner market, language and network settings, period, exact terms and reported monthly ranges. Choose the query that fits the product and buyer intent in each language. Capture any changed Yoast title, description, and focus keyword in the review packet. Preserve the product name and slug when the scope is SEO copy alone.
3. Match product facts and gallery files to the exact OC record. Confirm the source is eligible for website use, check every visible logo, and document where the photo belongs. Apply the original Crystocraft logo asset when an approved mock-up calls for rebranding. Preserve the logo's geometry and placement, and describe project concepts as concepts. Record specifications awaiting supplier confirmation.
4. Plan English, Hong Kong Traditional Chinese, Spanish, French, and Japanese together. Record product or post IDs, WPML family, existing URLs, intended gallery order and localized alt text, any translated guide graphics, and the exact localized order or enquiry destination. Link articles, overview cards and product references to the same language.
5. Capture the affected raw WordPress fields and gallery or Elementor state. Save the OC SEO State snapshot before a bulk change. In [OC SEO Review](https://portal.crystocraft.com/seo-review), submit the before-and-after copy and exact media positions. Record separately any approved unattached media staging.

## Write through DeepSeek Workbench

1. Confirm the owner approved the exact packet and selected **Send to DSH**. Match the OC batch ID, reviewed items, source and expected fields against the live batch. Confirm the release through the DSH poll and claim the batch before execution.
2. Upload only the approved files to the WordPress Media Library. Verify the file type, dimensions, checksum where recorded, attachment ID, featured image and gallery order. WPML can have a separate attachment record per language for one shared file. Use the localized attachment and alt text from the packet.
3. Create new translations as drafts. Read back each draft ID and its localized title, copy, SEO fields, images and enquiry destination. Link the translations to the correct English WPML family, re-read each draft after linking, then publish through the released publication scope. Use the assigned WPML editor for linked copy updates unless the owner explicitly authorizes the DSH API route for that product, languages and fields. A subsequent WPML editor save can replace a direct API update.
4. Validate the reviewed payload and use the snapshot-guarded writer. Stop on drift in the reviewed source and reconcile any partial or ambiguous result before retrying. After a write, compare the saved WordPress state against the approval, including unchanged price, stock and unrelated fields where relevant. An executable English item can complete while its localized stages have separate receipts.
5. For a duplicate or moved URL, review an exact per-language redirect to the verified destination. Check the public 301 and destination first, then apply the separately reviewed status or content change. Preserve the established WPML links and canonical URLs.

## Verify the page visitors see

- Open ordinary public URLs in all target languages and compare a fresh request if the saved and rendered versions differ. Check the expected WordPress ID, HTTP status, page language, title, canonical, reciprocal `hreflang`, and language-switcher links. Confirm stored Yoast focus keywords in edit context and rendered SEO titles on the public page.
- Verify the featured image, thumbnail order, original file and displayed size, inline media or video, and localized alt text. Confirm edited Elementor content and the corresponding WordPress body or excerpt where the template uses both.
- Follow localized internal links to the expected product or blog in the same language. Test the quote destination or guest cart path appropriate to the listing. For a quote-only product, verify the localized enquiry action and absence of checkout controls. For a retail product, check the available selections and cart action without placing an order.
- If WordPress readback is correct and the public response is stale, refresh the affected Elementor and host cache entries. Recheck the ordinary public URL. Resolve a site link issue using the exact destination post, product or translation ID. Record 404s and the evidence for any proposed redirect.
- Record the batch ID, final WordPress IDs and URLs, public verification timestamp, photo and link checks, unresolved items, and the receipt path. Keep supplier pricing, private client media, credentials, and raw editor payloads out of this directory.

## 25 December handoff

- [Storefront design, product cards, stock, video and release checks](STORE-FRONT-UX-20261225.md)
- [Mixed session index, including the separate OC release](../docs/reviews/SESSION-20261225.md)
- [Hosting observations and pending decisions in Traditional Chinese](SESSION-20261224-25-HK.md)
