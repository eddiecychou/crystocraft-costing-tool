# Reviewing and publishing an English and Traditional Chinese product

Use OC **SEO Review** to approve the wording and photos together. DeepSeek Workbench (DSH) publishes the approved changes to WordPress. For the writer commands and cache checks, open `SEO/BILINGUAL-PRODUCT-PUBLISHING.md` in the Deepseek Workbench workspace. The [SEO control-plane contract](SEO-CONTROL-PLANE.md) describes the OC batch protocol.

## Choose the Chinese publishing route

| What DSH finds before staging | Route to put in the review packet |
| --- | --- |
| The English product has no Traditional Chinese translation | Prepare a standalone Chinese draft. Link it to the English `post_product` family through WPML, read back the IDs and Chinese text, then publish after approval. |
| The Chinese product is already linked | Use its assigned WPML editor. An assignment of `wordpress` means the existing translated product and its Elementor layout. This route needs no API exception. |
| The owner wants the already-linked Chinese copy published through the Workbench API | Explain that a direct edit can leave translation-job status out of sync or be overwritten by a later translation save. Record the owner's choice for this product ID, language and approved fields. DSH uses a logged, single-product exception and verifies the family before and after. |

**The exception follows the write.** It applies to direct API edits of linked translated copy, including an indicative price inside an Elementor text widget. English edits, an unlinked draft and reading a translation do not need it. A completed OC content review or an exception on a previous product does not grant that exception on the next product.

## From review to publication

1. **Identify the existing pages.** Record the English and Chinese product IDs, public URLs, WPML family ID (`trid`), editor and translation status. DSH captures the raw fields, Elementor tree, current featured image and ordered gallery. These are the comparison and recovery records.
2. **Build one review packet.** Show both languages’ product heading, summary, search title and description, project references, quote links and ordering terms. Use **Project references** in English and **項目參考** in Traditional Chinese. Describe the design through details such as the PIBA presentation card or the shape of the BNI Ascend emblem. Keep client order quantities and repeat-purchase history in the internal evidence. The product’s public MOQ belongs in the ordering block. Show each approved thumbnail with its localised alt text and its featured, gallery or inline position. Identify the executable English item and the route for the Chinese item.
3. **Approve, then release.** In `/seo-review`, review the before/after copy and photos, approve the combined packet, then choose **Send to DSH**. DSH reads the approved packet with `get`, claims the executable items and reports the field-by-field results. If a reviewed field has changed, reconcile it against the live record and send the revised batch through review. An `executed` English item is evidence for that item only. The Chinese page and media placements need their own readbacks.
4. **Check what a visitor sees.** After DSH clears the affected Elementor caches and purges the host cache, open both ordinary public URLs and check a fresh request to each. Verify the price in the ordering block, the case photo beneath its caption, gallery order, localised alt text and working image files. Compare each page’s heading, SEO metadata, quote destination, canonical URL and reciprocal language link with the packet. Check the WPML family and other language records against the backup.

## Pin-page publication on 28 November 2026

| Evidence | Verified result |
| --- | --- |
| OC execution | Final batch `Il1FDH8gYXgAV5DlUXaH`. The combined decision covered both languages and photos. The executable English item returned `ok: true` and `verified: true`. The owner separately selected the DSH exception for Chinese product `60531`. |
| Public price | English `HK$24–30 per piece, excl. customisation`. Chinese `每件 HK$24–30（未計訂製）`. This was an indicative quote in the ordering copy. The stored selling price matched its pre-write value. |
| Gallery and case photo | The first nine gallery positions were retained. Positions 10–15 on both pages showed WestK, Laomendong panda, Sun Yat-sen Mausoleum, Eiffel Tower with tulips, opera mask and Delvaux. The Peninsula bracelet appeared beneath its related-project caption. All seven WebP files loaded and both languages’ alt text matched the packet. |
| WPML | English `2364` and Chinese `60531` shared `trid 2364`. Chinese status was `10` and `needs_update` moved from `1` to `0`. English, Spanish and French matched their pre-Chinese-write comparisons. |

The live pages are [English](https://www.crystocraft.com/product/custom-metal-pins/) and [繁體中文](https://www.crystocraft.com/zh-hant/product/%e8%a8%82%e8%a3%bd%e9%87%91%e5%b1%ac%e5%be%bd%e7%ab%a0/). The Workbench file `reports/WRITE-RECEIPT.md` contains the 28 November upload, placement, recovery and alt-text receipts. The [OC release record](../plans/V8.20-COMBINED-SEO-REVIEW-RELEASE.md) identifies the earlier queue state.

## Five-language keyword and copy update

The flat snow globe ornament is a worked example of a title and focus keyword change on existing products with a single localized Elementor paragraph edit. Put the English executable item and the four localized before/after fields in one review packet. Compare the per-language product IDs, raw edited fields and Elementor widget with the approved snapshot before any write. Verify the public title and canonical at each URL and the stored Yoast focus keyword in edit context. Where copy is edited in Elementor, verify the matching indexed body and the rendered widget. For a stale public title, compare the ordinary and fresh responses, then refresh the path's cache if the saved fields and fresh render are correct. [Release, keyword decision and next brief](../plans/2026-11-30-SNOW-GLOBE-SEO-HANDOFF.md)

## Gallery-only updates across five languages

Use this path when the artwork is approved and the release changes the gallery. For a new image, retain the OC product and image IDs, version and checksum. Stage just the approved file through `SEO/wp-media-upload.mjs`, reuse a matching attachment on retry, and read back the size and file. In WPML, one physical file can have distinct attachment records with separate alt text. Match the product family and attachment IDs for each language before writing.

Capture the featured image, ordered gallery, raw WooCommerce gallery field, localized URLs and applicable layout fingerprints. Put the exact before and after position, localized alt text and approved thumbnail in OC SEO Review. Confirm the owner releases that version with **Send to DSH**. If the owner narrows scope after release, check whether the old batch has been claimed. Withdraw a released batch that has no claim or results when its old changes no longer apply. Use a fresh review for the replacement. Already-executed items require reconciliation against the observed state.

Claim released items before execution through the OC control plane. Apply translated alt text to the matching media records. Use the verified English source gallery when WPML inherits the list. Read each language before and after the write, because a per-language override can change what visitors see. An existing localized Elementor body write calls for the separately authorized WPML route. A gallery-only update can leave the localized bodies alone when inheritance supplies the intended photos.

Clear the affected product page caches. Test ordinary and fresh URLs in all target languages. Check that the featured image and preceding gallery items retain their order, the new position and attachment are correct, the supplied file and display sizes return image bytes, and alt text matches. Check inline media separately from the product gallery. A staged media ID or a successful queue result can precede gallery verification.

For conflicting quote prices, trace the WooCommerce price template, currency context, and shared quote-only category or template logic under each locale. The estimate under the ordering copy is a distinct field. Scope fixes to the intended quote-only products and verify the rendered header, description, quote destination and gallery in each language. Trace header currency selector alignment in the active header template and currency widget before changing product content.

The Fine Rock release used this workflow: photos 11–12 Compass, 13–15 lead-free glass cards, 16–17 Wave, and 18 the full white-backed Flame. Batch `8HUpnK4ZP7tzb8tgFe1I` verified photo 18 on all five public pages. Batch `UjlmV9Mabhpwf47BTDXV` was withdrawn because it included superseded Flame stills and a video. [Release evidence](../../outputs/crystal-fine-rock-fire-tumbler/banked-fine-rock/soft-ab/white-studio/white-film/edge-set/website-publication.json).
