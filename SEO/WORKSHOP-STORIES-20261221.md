# Workshop stories and Savoir Faire

21 December 2026 · Live Crystocraft website

The homepage, About Us, Dazzle Cut, the crystal comparison and the sheet metal article use WPML groups 129, 122, 1504, 15928 and 14984 respectively. The eight public languages are English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian. Simplified Chinese remains hidden.

## Where to edit

The front end uses the versioned WordPress template package in `mu-plugins/cc-story-r1`, loaded by `cc-story-live.php`. It selects published IDs by language and verifies the WPML group. The homepage uses only a film section before the footer. The other four groups render full article bodies with the native site header and footer. The Elementor editor still shows the underlying documents. An edit there alone will not update these front-end templates. Review and test future content changes against both layers. Never deploy the staging PHP filters.

The colour table, original collection and comparison film share one section. The original YouTube IDs are YjwZvBzk98U for the colour comparison, Jlt5ESt_uio for manufacturing and _THBroA2_bU for the final setting. The privacy-enhanced iframe loads on click. A close button restores the poster and the external link remains available. The homepage and About Us use the self-hosted Savoir Faire film.

## Release record

OC history snapshot `story-5f47b7609cdcf438f38d` covers 3,685 records. The private server backup is `story-20261221-r1` under the hosting account's private folder. The release workspace is `outputs/about-story-20261221/release`. Use `guide.mobile.css` for the final stylesheet. The original manifest predates the mobile adjustment.

DSH created and verified seven standalone drafts. WPML linked 82764 and 82765 to Dazzle Cut, 82766 through 82768 to sheet metal and 82769 and 82770 to the comparison. Publication used the owner's delegated approval. Two initial publication batches remain partial in the audit trail. WPML restored the English date when 82764 went live and synchronized the Japanese comparison date before its write. The new pre-reads and follow-up batches covered outstanding items. Preserve the audit trail. Do not repeat the partial batches. Check live status and native dates in WordPress first.

WPML localized links in the underlying homepage and About Us text for French, Japanese and Spanish. The comparison against the original records allows only the exact local destination substitutions. Resolve permalinks in the target language and compare original editor fields in the same context as the initial snapshot. A language switch can change filtered metadata results. Use the raw database comparison before deciding a saved field has changed.

## Verification

`verified.csv` in the release workspace records 40 successful public URLs, their media counts, and Chrome checks at 1,440 and 390 pixels. The menu checks matched 280 alternate destinations to their public pages. The article and film sections had 168 internal links and 36 product links. The 18 unique product URLs and eight French category URLs returned HTTP 200 in the expected language. All three YouTube films played on the English pages at both widths. French touch emulation also played and closed the comparison film and followed the Our Story link. These were browser checks, not physical device tests.

For a rollback, disable the versioned front-end loader and refresh the affected URLs only. Review the seven new translations separately before exposing fallback editor layouts. Preserve current orders, WPML connections and unrelated editor changes. Do not restore a database snapshot over the store.
