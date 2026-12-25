# OC customer portal catalogue UX · 25 December 2026

This is the approved-buyer portal at portal.crystocraft.com. The public WooCommerce archive has a [separate release record](../../SEO/STORE-FRONT-UX-20261225.md).

## What changed

- Corporate Gifts and Range distinguish loading, failed requests and successful searches with no matches. Never present a failed lookup as an empty catalogue or use another buyer's data.
- Trim search input and preserve the buyer's category and search state until reset. Keep existing catalogue restrictions, including sensitive-brand filtering.
- Keep PDF and Excel controls accessible. Use a compact category selector on narrow screens so the product list starts sooner.
- Keep Enquiry reachable on tablets. Check the More menu with Escape, keyboard focus return and links available only to entitled buyers.

## Release evidence

The local origin/main reference includes e69d34bf24b3a2fc84ca3f4ab5dc35d57fd833f2. The session used a separate checkout. Do not assume the current working branch is that release. See src/customer/CatalogueControls.jsx, CorporateShop.jsx, FigurineShop.jsx, CustomerLayout.jsx, storefront.css and qa/catalogue-search.test.mjs at that commit.

The saved test log records 57 passes. Candidate 6b2dce976433d17e57b88b77 and production 6b2dcfbc330d16b925feddd1 recorded successful admin and approved-customer checks. The production report at 02:08 UTC covers both landings, reloads, product detail and buyer denial of staff controls and routes. These are historical results. Do not treat the role checks as evidence of every screen width or reuse them for another release.

The initial observations and fictional screenshots are in outputs/UX-audit-20261225 and outputs/Portal-UX-preview. Original verification receipts were in the temporary ocux.8uYutA workspace. Keep private credentials, customer records and raw deployment logs out of Git. For a subsequent app release use [the release workflow](../skills/RELEASE-WORKFLOW.md) including both exact-commit GitHub jobs and fresh two-role checks.
