# Corporate Gifts display order · 29 December 2026 UTC

Released [ec2111f3718e517c3f0a88de60785da940db74f8](https://github.com/eddiecychou/crystocraft-costing-tool/commit/ec2111f3718e517c3f0a88de60785da940db74f8) from a clean checkout. [GitHub run 52559996035](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/52559996035) attempt 1 passed both product-search and customer-merge-emulator. The exact SHA passed preflight before the build, both uploads and the rules publication.

## Checks and publication

- Production build passed with 1,490 prebuild tests and zero skipped. Changed source no-undef lint, 11 Firebase configuration checks, 159 RBAC checks and 14 emulator tests passed. The build emitted large chunk warnings. Local Chrome exercised drag and pin at 375 and 1280 px. Emulator writes covered saved order, visibility, stale changes and access control.
- [Candidate](https://6b33dd0dfceea7be799dec94--ua-product-manager.netlify.app) 6b33dd0dfceea7be799dec94 passed the initial fresh two-role checks before rules publication. The editor stayed disabled pending rules. The first harness used an obsolete dashboard heading. The rerun checked Customers under Dashboard views and the loaded customer work list.
- Firestore baseline 1fc02d4e-0277-43c1-bfcf-9630f0df647e matched the parent source. Firestore alone was deployed to crystocraft-costing. At 16:22 UTC the published ruleset 7c6cd16e-163b-487f-a45e-6fd4c28e9bf7 matched the release source byte for byte. Compiler warnings concerned unchanged lines. Storage was unchanged.
- [Production](https://portal.crystocraft.com/products) 6b33de9899161886dd1e1a84 was confirmed current on ua-product-manager. Both sites served /assets/index-UJ4CM-Rn.js with HTTP 200 Firebase configuration probes. The distribution checksum manifest matched across both uploads.

## Fresh Chrome sessions after rules publication

| Site and QA account | Result |
|---|---|
| Candidate 16:22 UTC · admin | PASS · Fresh email login to /dashboard, customer work, Portal and Settings, catalogue, editor and refresh. |
| Candidate 16:22 UTC · approved customer | PASS · Fresh email login to /shop, Corporate Gifts, wallet detail, refresh and internal dashboard redirect to /shop. |
| Production 16:25 UTC · admin | PASS · Fresh email login to /dashboard, customer work, Portal and Settings, catalogue, editor and refresh. |
| Production 16:25 UTC · approved customer | PASS · Fresh email login to /shop, Corporate Gifts, wallet detail, refresh and internal dashboard redirect to /shop. |

Both sites showed Fine Rock first and Fabric linked but hidden to staff managing the listing. The editor showed one of two versions checked, plus pin and drag controls. QA opened the editor and cancelled. No live ordering, publication or product data was saved. Both buyer checks found Fine Rock alone, no hidden Fabric ID in the response, no admin controls, supplier costs or internal remarks. No monitored runtime, authentication, permission or lazy chunk errors. Private screenshots and role reports remain outside Git under /private/tmp/oc-display-release.BuVyrUYz/{candidate,production}.
