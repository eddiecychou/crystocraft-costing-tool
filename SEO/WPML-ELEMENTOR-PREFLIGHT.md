# Check WPML translations before English product changes

On 17 December 2026, English image alt edits saved product content. All 12 Traditional Chinese zodiac products received new revisions 37–44 seconds later. All 72 changed headings and body fields matched WPML’s older Elementor package wording after removing markup and whitespace. The 2027 restoration matched the approved description and Elementor hashes across 96 published listings, but the older package text remained. A completed translation job alone did not establish consistency. The exact callback was not logged.

## Before a source save

1. Follow the [publishing contract](../docs/skills/MARKETING-WORKFLOW.md#64-wordpress--seo-publishing-contract). Save a snapshot of the source and all linked translations, including IDs, languages, links, descriptions and Elementor data. Confirm each product and its translations share one WPML group and check editor assignments. Avoid product saves when a media-only correction suffices.
2. From the WordPress root, run the local file through WP-CLI for each target language with stored Elementor translations. For example, with the file available locally to WP-CLI, run

   ```sh
   wp eval-file /path/to/SEO/wpml-elementor-preflight.php zh-hant 4905 2075 2077 2080 2082 2084 2086 2088 2090 2092 2094 2097
   ```

   The check uses SELECT queries. HOLD exits nonzero. Missing coverage requires manual review. MATCH compares only normalized heading and text-editor wording. Review URLs, images, attributes, formatting, other widgets and fallback descriptions separately. The explicit language command is available for manual review. DSH also checks stored translation packages automatically.
3. On mismatch, hold the source save. On staging, reconcile one translation through its assigned WPML workflow with the approved current text. Check that both the package and the rendered page agree. If they still differ, investigate the editor assignment and package mapping. Avoid direct SQL changes, global sync switches and direct REST replacement of translated content.
4. Repeat the intended English edit on that staging product. Compare every linked language immediately, after 60 seconds and again after 120 seconds, and confirm queued work is complete. Check database content and rendered pages. Stop on unexpected differences. The delay is an observation window, not a guarantee.
5. After verification and approval, use OC and DSH for the live change. Repeat the single-product test before expanding. Keep before/after hashes and revisions. If drift appears, stop, preserve evidence and restore only affected fields from the verified snapshot through the approved workflow.

## Workbench integration on 18 December 2026

The local Workbench SEO/wp-api.mjs calls [guardProductWrite](wpml-guard.mjs) before product updates from both Deepseek Render/dsh-client.mjs and SEO/wp-write.mjs. Keep the PHP preflight, guard and [test](wpml-guard.test.mjs) alongside the client. Restart long-running processes after updates. Run `node SEO/wpml-guard.test.mjs` from either workspace.

The guard runs WP-CLI over the configured SSH connection using `auto` and the numeric ID. It checks English sources against every translated Elementor package language, including hidden languages. Missing SSH, query failures, unexpected sites, ambiguous records, partial field matches and batch endpoints stop the request. It logs SKIP for a translated target or a product with no translated package rows. SKIP provides no assurance about those translations. Continue snapshot comparisons. Direct WordPress admin edits and clients outside this helper are outside its scope.

For the zodiac repair, WPML’s per-translation native editor marker protected the independently maintained Chinese Elementor document during package updates. Saving strings without that protection regenerated the staging image alt from the old English source. Keep the assigned WordPress editor for these translations. Recheck before switching editors, changing source layout or running a bulk sync. No global synchronization settings were changed.

### Verification record

- Staging Rabbit 2080, WPML 5.4.2 and WCML 5.9.2. Temporary German, Korean and Russian drafts completed the test family. A WooCommerce controller save changed the English opening sentence. All eight sibling posts including hidden Simplified Chinese matched before and after at the initial, 60-second and 120-second checks. Restored the English original and removed the three test drafts. WPML marked the opening paragraph for review in both staging Chinese packages, with unchanged wording.
- Live WPML 5.4.2 and WCML 5.9.3. Reused the approved Chinese Elementor text from the previous release. Updated six WPML strings per translation through WPML and set the native editor marker on those 12 translations only. The DSH mock-transport test held Rat before repair and admitted Rabbit after repair. No English production edit was used for testing.
- All 144 Traditional Chinese fields matched after repair. The delayed snapshot verified 72 string changes and unchanged post content, excerpts, titles, Elementor documents, publication status and WPML group IDs across 108 records. All 12 public Chinese pages passed heading, image alt, variation form and horoscope anchor checks. Local evidence is under outputs/cny27/fix.
