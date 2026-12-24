# Public Crystocraft website coordination

[繁體中文交接｜影片、效能、購物車測試及 Station198 評估](SESSION-20261224-25-HK.md)

This checkout contains the local workflow for Codex and Antigravity. It does not grant publication approval or change OC, the public website or the hosting plan. In Antigravity open this workspace and use the crystocraft-publish workflow. An open tab or a task in another workspace does not automatically follow it.

## One publishing job at a time

1. Check the owner-approved scope, language and target. Prepare and optimise media locally. Keep a list of changed URLs, language IDs and shared listing pages. Record originals before editing. Use the Workbench WPML preflight for translated content.
2. Use the following command form from this checkout with an existing reviewed command as the final arguments. Wrap only one bounded job at a time. Use upload for media, publish for page saves, purge for a separately needed refresh, feed for feeds and verify for readback. A command must return a nonzero exit on HTTP or application errors. Keep the command in the foreground. Never launch detached work or wrap another copy of pace.

   `python3 SEO/pace.py publish <approved-command> [arguments]`

3. Upload, publish, purge and feed reuse the Workbench pause and load checks while holding the same Mac lock. A hold, a busy lock or a missing preflight means stop. Check the log and reconcile completed edits before retrying. Never remove the existing pause automatically. Verification shares the lock and cooldown but remains available during a publishing pause. The pause is checked at batch start. Independent WordPress sessions and other machines cannot see this lock.
4. For direct browser work, coordinate the editing window explicitly with the other operator. Save drafts and close completed editor tabs. Keep autosave and editing locks enabled. If another batch is active, stay in local preparation. Do not use direct edits to circumvent a publishing hold.
5. Run one paced verification after the batch. On a 503, stop, follow Retry-After and wait at least five minutes. Verify the edited item, translations and listings before considering another refresh. Check all visible pricing and stock with the correct language and currency.

## Targeted refresh tool

Normal WordPress saves already invalidate pages. Avoid pressing Clear All as a routine follow-up. The Tools → Refresh edited pages action is for missed refreshes after a completed change. Enter up to twelve explicit published IDs, including any affected translation IDs. For changed media, include the owning pages and products. Include any separately curated pages that embed the product. The plugin includes the URLs that SureCache associates with each post. Check those pages afterwards. Theme, navigation, URL changes, unpublished content and shared layout changes still need the existing broader procedure.

The candidate reuses SureCache's per-request queue. It does not suppress automatic purges, stock, price, sale, cart, API, checkout or payment events. It cannot merge individual Save actions across browser sessions. It leaves feed and API invalidation intact. The staging harness uses intercepted HTTP responses. It never purges a live cache. Do not install the diagnostic or harness files in a web directory. Only cc-refresh.php belongs in the web directory. Rollback would remove that isolated addition and retain the native cache plugin.

## Release record · 24 December 2026

The local workflow and shared pacing check are available in this checkout. The separate Workbench hold stayed in place. The single admin plugin installation used the same local lock and cooldown, an empty PHP queue, fewer than eight active workers and at least two idle workers. The first check held at nine active. The second installed at 20:24:56 HKT with seven active, thirteen idle and no queue. No change to hosting plan, visitor rules, native automatic refreshes or cache settings.

The live file is wp-content/mu-plugins/cc-refresh.php, SHA-256 48f4cf5102979dd0ff79073c45ba3631c661e28060cb383398a3efabb647ad61. The four native SureCache files matched the diagnostic baseline. The installed file registered the admin action without an unauthenticated action in an isolated WordPress hook check. No live cache clear was requested. The staging comparison of 82 versus 36 calls was a targeted batch replay. It does not predict site-wide resource savings.

The monitoring window runs through 26 December 20:24:56 HKT. Private host samples are in cc-refresh-watch-2412 under the hosting account's private directory. Worker counts include idle workers and heavy periods omit the active FPM query. Initial PHP-FPM limit counter 128. Use python3 outputs/refresh-watch-2412/sample.py for delayed log comparisons, including backfill after rotation. The Mac follow-up checks every six hours. Check for a PHP pool restart before interpreting counters. Keep the independent SureCache diagnostic on its own schedule. Do not enable bot restrictions from a monitoring result.

Live checks in outputs/browse-2412/phase3/live/refresh-1440.log and refresh-second-{1440,390}.log used isolated Chrome contexts, intercepted analytics and no payment submission. Initial product request returned 503. A later desktop cart API request returned a PHP-FPM 503 after successful checkout review. After cooldown the 390px and 1440px runs both confirmed 49109 at USD 75.99 and 49112 at USD 68.99, quantity one, USD 78.48 in both basket and checkout and successful order review. Desktop empty cart confirmed on final run. The mobile removal event fired but the counter timed out, so the combined test exited nonzero. Stock readbacks at 20:38 HKT showed 18 each for 1735 and 38431 and unchanged prices. The PHP limit counter still read 128. Do not infer continuous availability from a successful retry.
