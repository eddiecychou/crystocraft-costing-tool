# Crystocraft publishing pause and server checks

22 December 2026, Hong Kong time. Local Workbench only. No changes to WordPress, hosting, scheduled jobs, OC records, traffic or payments.

## Incident evidence

The 11:43–11:53 minutes had 161 HTTP 503 and 29 HTTP 504 responses. Jetpack succeeded again at 11:54:36. Later logs through 12:59:58 show 28 HTTP 503s during 11:59–12:01 including six product paths. Seven additional 503s were recorded during 12:04–12:10. No further 5xx appeared in the available logs through 12:59:58. The PHP pool reached the 20-worker ceiling twice. The pool counter rose from 111 to 113. A passive count includes idle workers and anonymous memory omits shared pages. Neither proves the initiating cause.

A new public homepage request returned 200 at 13:28. The separate PHP probe reported one active worker out of five, zero queued requests and 1,031,756 KiB of CGI anonymous memory against 3,145,728 KiB. Installed and stored Elementor and Pro versions matched 4.4.4. Nine queue entries matched the installed background task identifier and its nonempty-queue check. Eight core and one Pro entry referred to _on_each_version. No matching cron health-check hooks or active process lock names were observed in the snapshots. These may be stranded tasks. They are not evidence of nine active jobs. Do not purge or replay them on live. Rehearse updater recovery in isolation with matching versions, review side effects and verify zero remaining queues first.

## Staging experiment

Elementor and Pro were 4.4.3 on staging. The two relevant file hashes matched live for the Elementor file manager and WPML attachment action. Six generated post CSS paths went through the installed wp_delete_file filter without invoking the deletion function. WPML made six attachment queries with 201,798 session handler reads in 556 ms. One comparison SELECT for all six relative paths and their scaled names returned no registered attachments in 33,633 reads and 81 ms. This isolated query comparison is not a full cache flush benchmark or a deployed optimization. A registered media control remained protected before and after. Six CSS hashes, product translation counts by language, and 40 sampled product lookup rows remained unchanged. No real file deletion or cache flush was performed. Separate staging Yoast token warnings appeared at CLI startup.

## Workbench implementation

* The independent file SEO/BULK-PUBLISHING-PAUSED in Deepseek Workbench holds all new DSH claims, live multi-item wp-write applies and live REST batch endpoints through wp-api. No automatic resume. Single direct REST edits, other machines, previously loaded processes, WordPress admin, background jobs and independent WP-CLI commands are outside the pause. Existing approvals remain untouched.
* Before claiming a batch, Workbench checks the pause and runs publishing-load.py over the existing SSH connection. The probe reads this account's CGI processes and memory, PHP pool status and limited SQL aggregates. It stops before deeper checks on high passive readings. No payloads, credentials, process lists or customer data are logged. It checks the pause again after the probe.
* Conservative local thresholds are 12 total workers, eight active workers, 70% of the 3 GiB cap in anonymous memory, any waiting request, two concurrent matching attachment queries, an Elementor version mismatch or nonempty updater queue. Missing or invalid required readings also hold. These are operating choices for this host. Recheck thresholds and the hardcoded host, pool, table prefix, site ID and memory limit if hosting changes.
* Standard executeApproved rechecks between items. Direct multi-item wp-write rechecks before each item. Custom claimBatch callers get the start check only. Independent tools that bypass these modules have no protection. The checks are snapshots and do not serialize multiple machines. For an interrupted claimed batch, inspect actual changes and reconcile completed items in OC before any retry. Never automatically replay the batch.
* Replay using only the passive worker and memory thresholds first held at 11:41:45 in the reviewed interval. All eight samples around the four first drafts, all 294 samples during 11:43:22–11:53:10 and all 73 during 11:59:51–12:02:15 held. Zero of 325 samples during 12:55–13:22:05 held on those two criteria. This cannot demonstrate that the outage would have been prevented.
* Local tests covered pause before network, unavailable SSH, malformed data, pressure, version and queue holds, an isolated successful mock claim followed by a mid-batch hold, and existing WPML preflight checks. The real probe separately held on the nine queue entries. No actual claim or write was attempted.

## Review and recovery

Leave the marker in place pending owner review, independent of the 48-hour observation. To inspect load without claiming a batch, run the following from Deepseek Workbench.

```sh
node --input-type=module -e "import {readLoad,checkLoad} from './SEO/publishing-load.mjs'; const r=readLoad(); console.log(r); checkLoad(r)"
node --test SEO/publishing-load.test.mjs SEO/wpml-guard.test.mjs
```

After review and a healthy preflight, removing only the marker allows normal approved work to resume with the check still enforced. This does not trigger a job. Local pre-change copies of dsh-client.mjs, wp-write.mjs and wp-api.mjs are in outputs/jetpack-check-20261222/rehearsal/before under costing-tool. Compare before restoring so later changes survive. The integration diff is in publishing-load-workbench.patch. Keep the new modules until all imports have been removed if rolling back. The pause relies on these imports. The local evidence directory also contains stage-test.txt, probe.txt, replay.txt, smoke.mjs and test-claim.mjs.

Existing observation remains active through 23 December 00:08 HKT, with the final log collection scheduled for 03:08 HKT. The separate high-frequency worker sampler ends at 22 December 23:20 HKT.
