# Before PHP 8.3 · WooMultistore and Stop Bad Bots

20 December 2026, Hong Kong time. Read-only checks of installed code, selected configuration flags, aggregate database records and the available site error log. No production WordPress boot, traffic tests, PHP changes, deactivations or customer data exports. [Related PHP 8.3 rehearsal](PHP83-21-REVIEW-20261220.md).

## Store synchronization

Both www and cn include WooMultistore and its WPML add-on in the active plugin list. Neither showed a configured WooMultistore network role, store list or matching product sync metadata. On www, the WooMultistore Product Sync scheduler group has zero actions. No matching scheduler hooks or arguments, cron references, order numbering metadata or integration calls in the inspected top-level must-use plugins and child theme were found. Activation history and an add-on licence option remain. Historical jobs may have expired.

The evidence supports retiring the pair on www. The bridge connects WPML to cross-store synchronization. Keep WPML core, String Translation and WooCommerce Multilingual enabled. [WPML integration notes](https://wpml.org/plugin/woomultistore/) and [WooMultistore FAQ](https://woomultistore.com/faq/).

If approved, preserve the current settings and plugin files. Deactivate the bridge first and WooMultistore second during a quiet period. Keep cn separate. Verify stock, default order numbering, language switching and checkout through payment display across all eight languages. If a dependency emerges, reactivate WooMultistore first and the bridge second. Keep the PHP change separate.

## Stop Bad Bots 11.90

The installed code runs its migration when the plugin version exceeds the stored version. The live version already matches. The visitor log has a primary auto-increment ID, a 45-character IP column, and the expected ip/date, bot and human indexes. No migration failure was present in the available www error log. The 126 lines mentioning the plugin were JavaScript reports. The isolated rehearsal blocked database changes on both PHP versions.

For 16–19 December inclusive, four complete days, the plugin logged 95,527 entries. Of these, 1,647 were marked Denied (1,639 by name and eight by IP), 62,993 Masked and 30,887 OK. Five denied entries were classified Human. None of the denials were POSTs. Three claimed AdsBot. No Googlebot-labelled entry was denied. Classifications and user agents are unverified. The plugin sets Masked from classification rules and assigns 403 to logged blocks. These records cannot establish the response body, genuine crawler identity, actual lost sales or server time saved.

### Separate maintenance issue

The largest observed visitor ID was 7,702,176. MySQL's [signed MEDIUMINT maximum](https://dev.mysql.com/doc/refman/8.0/en/integer-types.html) is 8,388,607. That leaves 686,431 numbers, about 29 days at 23,882 entries per day if allocation continues at the observed pace. This is a forecast for log inserts only. Three-day retention deletes old rows without resetting the counter. The installed migration also explicitly sets the ID to MEDIUMINT, so a manual change could be reversed by a later plugin update.

Keep protection for now. Check for a vendor-supported fix and rehearse a backed-up log rotation or wider ID on a private table before exhaustion. Evaluate false positives against verified crawler data before changing blocking rules. No evidence from these records attributes the earlier server errors to this plugin.
