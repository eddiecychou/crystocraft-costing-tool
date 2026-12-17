# OC Product Design · private design files

Release commit `a0b00ff72067d8d6395f9a6172c59d4edd37912b` on ua-product-manager. [GitHub run 50057065737](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/50057065737), attempt 1. Both product-search and customer-merge-emulator passed on that commit before the build and again immediately before each deployment. No Firebase rules, roles, catalogue or schema migration changes.

| Environment | Netlify deployment | Verification started UTC | Admin | Approved customer | Configuration probe |
|---|---|---|---|---|---|
| [Candidate](https://6b23dcb4e66b7610fda60719--ua-product-manager.netlify.app) | 6b23dcb4e66b7610fda60719 | 2026-12-17T13:02:19.161Z | PASS | PASS | HTTP 200 |
| [Production](https://portal.crystocraft.com) | 6b23ddc882f2fac5d349b4a9 | 2026-12-17T13:04:44.693Z | PASS | PASS | HTTP 200 |

Both deployments matched the same local artifact. Entry `/assets/index-C-7IpxYO.js` SHA-256 `2db670159c083052e43cd206952d5fc4507440f58f5d377b08ba68dfff6d8779`. Both Projects-Bwu2OE43.js and ModelPreview-BYuuqUD9.js also matched the build. Local prebuild passed 1,375 tests. Focused checks passed 49 design/navigation tests, 11 login configuration tests, 3 private file emulator tests, no-undef lint and Vite build.

- QA_ADMIN_EMAIL signed in by password in fresh Chrome sessions on both origins. Dashboard, settings, portal navigation, catalogue and protected file list loaded. Reload retained the project, without permission or lazy loading errors. The first candidate test assumed the customer status field existed for an admin. The corrected test verified the existing admin role and absence of that optional field in line with useProfile.js. No profile change.
- QA_CUSTOMER_EMAIL signed in by password in separate fresh Chrome sessions. Approved buyer routed to /shop. Featured catalogue, product, public price tiers, Range and refresh passed without runtime errors. Internal routes redirected and the design API returned 403 on both deployments. No private supplier or costing fields were exposed.
- Live pilot readback at 2026-12-17T13:18:18.947Z verified four file series, two drawing revisions and nine distinct binaries against source SHA-256 values. Chrome downloaded originals and sidecars without leaving the project. Interactive previews were checked on production. Assets remain private drafts. Import evidence is kept in Product Design.
- Local verification directory `/private/tmp/oc-design-release-1712` contains phase-prefixed admin, customer and library screenshots, SHA-256 manifests and result files. Private screenshots and downloadable assets stay outside the app repository.
