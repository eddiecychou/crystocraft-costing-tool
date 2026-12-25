# Daily Drafts WhatsApp release · 25 December 2026

The [session handoff](../reviews/SESSION-20261225.md) landed in 2c05ff1e. Release commit `df8c6c136202f9f9fb6954f908301c196d7565af` followed e69d34bf and that documentation. Both required jobs (product-search and customer-merge-emulator) passed on [GitHub run 51741603220](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/51741603220), attempt 1, on the identical commit pushed to codex/ci-retry-daily-whatsapp-df8c6c13. The initial main run 51739819654 timed out after the fifth PO receiving test. All 14 PO tests passed separately on a local emulator. No test or timeout was changed. Both uploads rechecked the artifact hashes and ran release:ci with --wait.

| Host | Netlify deploy | Verified UTC | Admin | Approved buyer |
|---|---|---|---|---|
| [candidate](https://6b2e124b4067e2cabe8f2fbc--ua-product-manager.netlify.app) | 6b2e124b4067e2cabe8f2fbc | 2026-12-25T06:53:22.073Z | PASS | PASS |
| [production](https://portal.crystocraft.com) | 6b2e130a782a021918bcf4b0 | 2026-12-25T06:56:02.432Z | PASS | PASS |

* Both hosts served index-DLmGgZ5K.js and Marketing-LCKf5qvB.js byte-for-byte. Firebase configuration probes passed. All 33 expected functions and five schedules were present, including dashboard-digest and newsletter-schedule-tick. No rules or data migration.
* Separate fresh email/password browser contexts on both hosts. Designated QA admin reached /dashboard, loaded the Range catalogue, retained internal navigation and refreshed successfully. Approved QA buyer reached /shop, opened and refreshed product detail, had no internal controls and was redirected away from /portal and /customers/new. Both catalogues passed at 1440, 768 and 390 px. No blocking runtime errors. Private screenshots and logs are in the local wa-release-2512 evidence directory and excluded from Git.
* Production build and prebuild passed. No standalone lint script. Changed JS syntax, diff checks, 136 focused tests, 11 Firebase configuration tests and 15 draft emulator tests passed.
* Fictional contact replay ran locally against the same release source after each asset comparison. Covered missing summaries, personal chat matching, Cantonese generation, primary phone fallback, copying edited text, intercepting the encoded WhatsApp link, explicit email switching and manual logging. The offline tests checked stale requests, bulk approval exclusion, cooldown, future review and duplicate logging protection. No outbound contact was made or scheduled. The browser sign-ins did not exercise real drafts.
