# Merchant Center shipping reconciliation

Account data changed only in Merchant Center. No production WordPress deployment, WooCommerce edits, return policy writes or Search Console validation. See [the 94-country comparison](shipping-review.csv).

Merchant API readback matched the intended 94 services and preserved warehouses. The initial read was stale. A subsequent read showed 30 updated USD tables, 64 unchanged. Compared 773 isolated rate results including unsupported combinations against the saved tables. Shared WooCommerce methods were tested once per band and checked separately in each country at 0.2 kg.

HK uses an inclusive USD 99.99 upper price and a second column charging zero above it. Weights below 0.5, 1, 2, 3, 4 and 5 kg cost USD 6.88, 9.49, 12.09, 15.26, 18.23 and 21.58 respectively on orders below USD 100. At 5 kg and higher only qualifying free orders returned shipping. Google accepts four decimal kg limits, so use one 0.0001 kg increment below each exclusive cutoff. Recheck weights close to these boundaries if the feed uses finer precision. These rates are a snapshot and need to be refreshed if conversion or shipping rules change.

Held 46 countries with no rates across the tested weights and 18 with overlapping or missing bands. Do not copy stacked rates automatically. Only HK has a Merchant Center return policy. The eight customer-service pages describe 30-day defect reporting and replacement, not general refunds. Verify local statutory rights and custom product exceptions before configuring other countries.

Private evidence is under outputs/dec19/merchant/recon. For rollback fetch fresh settings and use the current etag, restoring only the affected tables from shippingSettings.json after comparing against readback.json. Preserve later account edits.
