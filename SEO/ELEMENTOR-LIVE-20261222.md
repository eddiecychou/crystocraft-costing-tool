# Live Elementor maintenance cleanup

22 December 2026, Hong Kong time. Follow-up to the [staging rehearsal](ELEMENTOR-QUEUE-20261222.md). Owner authorized only the nine verified maintenance records and the storefront checks. Local bulk publishing stays paused.

## Scope and safeguards

At 14:12, one conditional SQL statement removed eight identical core callbacks and one Pro remote-information cache callback. Neither plugin was upgraded, and no cache purge, plugin setting change, content edit, lock removal or scheduled task run was performed. The site and saved versions matched 4.4.4. The six checked updater files matched the staging rehearsal. No running updater, matching cron retry, outstanding matching API cache data or updater lock was observed. An existing post and an attachment had refreshed edit locks. Both last saves were over 36 hours old. Their records and locks were left alone.

The database execution plan targeted nine primary keys. The removal required a match on full key, ID, serialized payload and autoload flag for each row, the exact queue counts, site, versions, absence of matching retry events and no updater locks. The server reported nine rows removed and zero remaining. Both native Elementor task runners subsequently reported empty queues. This cleared the specific stale records. No change to the underlying behavior of future plugin updates was attempted.

## Recovery

The private server directory is /home/crystocraft/private/cc-elementor-queue-20261222-1408. It contains the original rows.tsv with exact hex fields, restore.sql and verification evidence. The local copies and checks are under outputs/jetpack-check-20261222/elementor/live, excluded from version control. Checksums matched and the entire backup was restored to a connection-only temporary table and read back byte for byte before removal. The initial WP-CLI command returned only a success message. SQL input mode returned the complete matching records.

MyISAM does not support transactional rollback. If recovery is ever needed, revalidate both hashes, inspect current queue and version state, and reconcile each ID and key first. The restore file is insert-only and must never be automatically replayed or used to overwrite later work. Restoring an obsolete queue could cause the maintenance to run again.

## Verification

The live Bordeaux product was the regression sample. Before and after snapshots matched for plugin versions, language and product links, 64 WPML mapping checks, 48 variation selections with price and stock, and 96 checkout review comparisons across USD and HKD. Both USD prices (68.99 and 75.99) and HKD prices (538 and 593) were preserved. Simplified Chinese remained hidden.

Public guest verification followed the non-engraved silver Bordeaux variation in English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian. Each product, cart and checkout responded with HTTP 200 in the expected locale. The eight alternate links from each product and checkout links matched. The guest checkout displayed the review, billing fields, WooPayments and the place-order button. The review total was US$78.48 in all eight sessions. All eight guest carts were cleared and checked empty. No orders, external payment handoffs or charges were attempted.

## Server load

The last probe at 14:16:26 found zero pending records, two active PHP workers out of nine allocated, zero waiting requests, and about 1,644 MiB of CGI anonymous memory against the 3,072 MiB cap. No matching concurrent WPML attachment lookups were visible. A separate database snapshot saw one other active connection running for under a second. The final SQL check confirmed zero original IDs and zero matching updater queues, locks or retries.

The five minutes before removal had five allocated workers and a peak of 990 MiB of anonymous memory. The 53 samples from 14:12:11 through 14:16:31, including checkout testing, showed five to nine workers and peak anonymous memory of 1,814 MiB. The four successful PHP status samples in that interval showed at most four active workers, no waiting requests and no increase in the worker-limit counter, which stayed at 113. The extra testing changes the workload, and anonymous memory excludes shared pages. This short check cannot establish any long-term CPU, MySQL or availability improvement.
