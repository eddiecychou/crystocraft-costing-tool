# Rose inventory and engraving · Private staging · 22 December 2026 HKT

[Single rose](https://homepage-stage.crystocraft.com/product/crystal-rose-ornament-figurine-personalized-gift/) · [Rose with heart](https://homepage-stage.crystocraft.com/product/crystocraft-rose-with-heart-metal-art-figurine/) · [Staging plugin](cc-rose-inventory-stage.php) · [Checks](checks.json)

## Stock model

OC Finished Goods was read at 02:32 HKT. The owner confirmed the message suffixes are examples on blanks. All 11 balances matched movements. Count each physical item once across plain, engraved and translated choices. The totals below are a staging snapshot. OC sync is not installed. The last recorded stock movements for these codes were in August and September.

| Model and finish | OC codes and units | Plain owner | Engraved | Blanks |
|---|---|---:|---:|---:|
| Single gold, red crystal | U0355-001-GRE234 × 2, GRE247 × 14 | 5389 | 5390 | 16 |
| Single silver, red crystal | U0355-001-CRE219 × 3, CRE234 × 13, CRE244 × 1 | 71871 | 71872 | 17 |
| Heart red | U0558-001-CRE234 × 7, CRE244 × 2 | 5301 | 5302 | 9 |
| Heart pink | U0558-001-CPI × 6, CPI2A4 × 4 | 5303 | 5304 | 10 |
| Heart purple | U0558-001-CPU234 × 4, CPU2A8 × 3 | 5305 | 5306 | 7 |

Each English plain variation owns its group's quantity. WooCommerce uses that ID for holds, cart limits, deductions and returns. Other copies are mirrors for storefront availability. Count owners only in inventory reports. Make stock adjustments on the owner through WooCommerce. Direct metadata edits and third-party importers that bypass WooCommerce stock hooks need separate testing.

The new silver and red choice uses the original metal-base photo 2110 and the existing metal-base USD prices of 20.99 and 27.99. Existing silver and pink, rose gold and crystal-base choices remain unavailable. The heart's USD prices are 22.99 and 29.99. The engraving fee is already in each variation price. The rose-only field requires a message on engraved items, keeps different messages separate and adds the text to the order line. No product-specific character limit was found. The global variation plugin setting is unchanged.

## Verification

- Private database backup passed gzip and SHA-256 checks. Saved 10 staging product configurations and 75 variation configurations including 10 new children. Pre-existing SKUs, option values, prices, translation groups and URLs were checked again. Hidden Simplified Chinese was unchanged.
- All 16 product URLs returned HTTP 200 with reciprocal language alternates. English, Traditional Chinese, French, Japanese and Spanish have product records. German, Russian and Korean use English fallback on this staging copy. Chrome checked choices, required input visibility and form layout at 1360 and 390 pixels. The initial 400 ms photo sample was early in seven languages. All eight passed for both new choices after waiting for the actual image to load.
- WooCommerce passed 120 variation checks, 280 individual cart checks, 80 mixed carts, 40 language changes, 120 invalid-message tests and 160 in-memory order line checks. Prices were consistent across languages.
- In temporary copies of stock tables, each group accepted its full balance, rejected the next unit, released and accepted a new reservation. WooCommerce stock changes passed 150 quantity and availability checks, including all groups depleted and restored. The sequential test used a separate read copy for MySQL temporary-table compatibility. Persistent side effects including background attribute indexing were suppressed.
- In a separate test two database connections issued the WooCommerce reservation statements against one remaining piece for each group. Exactly one reservation succeeded each time. Three disposable tables were removed. This limited test does not guarantee behaviour under every workload on MyISAM. No order was saved, payment attempted or notification sent. Checkout remained blocked.
- Live readback matched the pre-test records. The five live translation drafts remain unpublished.

## Handoff

Confirm the physical count and engraving space before release. Regenerate the maps against live WPML IDs and review the live engraving plugin configuration to avoid duplicate fields. Confirm native links for the held translations on staging before any OC review and DSH release. The included PHP is guarded for staging and must not be copied to production.

Retain the verified private stage backup under ~/private/cc-rose-inventory-stage-20261222. For scoped rollback first compare current values with the post-test snapshot. Restore only the prior fields and lookup values in scope.json for existing records, remove the new WPML children identified by created.json after verifying their stage marker, and remove only the matching staging plugin. Clear the affected parent transients and repeat the language and price checks. Preserve unrelated work. The full database archive is a fallback for isolated recovery.

Detailed local evidence is under outputs/catalogue-20261222/rose-products/stock/implementation. Run python3 verify.py there to repeat the saved-result assertions.
