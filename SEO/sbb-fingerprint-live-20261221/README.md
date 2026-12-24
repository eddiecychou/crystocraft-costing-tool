# Stop Bad Bots fingerprint fix on www

21 December 2026 HKT · [Installed code](cc-sbb-fingerprint.php) · [Checks](checks.json) · [Staging reproduction](../sbb-fingerprint-stage-20261221/README.md)

The production installation adds one file under wp-content/mu-plugins. It restores the missing receiver for a pending same-origin fingerprint request on Stop Bad Bots 11.90. It keeps the WPML gate, native handlers, deny checks and native fingerprint writer. No page, theme, language setting, plugin setting or shared cache was edited.

## Backup and recovery

Before installation at 13:55:12, the Stop Bad Bots plugin and existing cc-sbb MU files were archived and compared with their originals at 13:54:09. The archive is ~/private/cc-sbb-fingerprint-20261221/wordpress-before.tgz on the host. The archive and new file were checked again at 14:00:41. For a rollback from the live wp-content directory use the private script bash ~/private/cc-sbb-fingerprint-20261221/undo. It verifies the installed checksum and moves just the new file outside the public directory. Avoid restoring the whole directory over concurrent edits.

## Verification

- The homepage generated a real guest fingerprint GET with HTTP 200 in isolated Chrome. This sample cannot identify which receiver handled that request. The specific prior-visit failure was reproduced on private staging. A single successful request cannot rule out all subsequent 400s.
- In each language the WP process allowed a regular visitor fixture and detected an enabled blocked agent, IP and referrer. Detector tests used read-only queries and in-process test values. The rule cache matched 5,245 agents and 8,433 referrers. All pre-existing top-level MU PHP file checksums and checked plugin dependencies, bot settings and enabled rule summaries matched at final readback.
- Before and after snapshots matched for active plugins, WPML languages, Smooth-Spin product translations, cart and checkout URLs and 256 variations including prices, stock and option matching. Simplified Chinese stayed hidden.
- Eight fresh guest sessions checked product alternate links against WPML, added one available variation, followed the cart flow and verified the matching checkout locale, billing, review, WooPayments option and order button. Each displayed USD 77.08 before entering a delivery address. No order or payment was submitted. Every test cart was emptied.
