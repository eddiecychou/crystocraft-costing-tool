# Corporate collection cards — published 25 December 2026

This plugin is scoped to WPML translations of the Luxury Corporate Gifts category (English term 50). Keep the PHP entry point, labels, script and CSS together in a plugin directory. The entry point requires the site's corporate-gift policy and existing enquiry targets. It leaves checkout eligibility and price calculations to WooCommerce. The enhancement uses the existing product links and native dialog. Email and WhatsApp open editable drafts. No form submissions, tracking calls or database writes are added.

The CSS reads the published cc-screen-style palette and language font stacks with local fallbacks. Product photos use square frames with contain sizing. Under 351px the grid switches to one column. Keep native retail actions and show sold-out products with a stock label and details link.

## Preview verification

Run from outputs/Gift-cards/charcoal with node test.cjs followed by python3 report.py. The browser uses downloaded WordPress markup (WP-Charcoal/live for page one and Hub-UX/verified for page two), saved styles, local assets and the published screen CSS. The fixture models the PHP classification using the saved corporate membership map and retail exceptions. Enquiry recipients are dummy values. Screenshots show the keyboard focus indicator. No network messages are sent.

## One-off publication

Installed as mu-plugins/cc-gift-cards-loader.php and mu-plugins/cc-gift-cards/ on staging, then production at 03:58 UTC. Both paths were absent before installation. The staging theme overrode Work Sans on card headings, so the final CSS scopes those rules to the corporate grid. Verify the installed files against www.json before any rollback. Disable only this loader first, then retire its dedicated asset directory. Preserve the bulk pause.

The release evidence is under outputs/Gift-cards/charcoal. See stage2-browser.log, homepage-stage-smoke.log, live-install.log, refresh.log, recheck.log, www-smoke.log, live-browser.log and www/verified.html. Only the eight cached first pages were refreshed. Full-theme English open/close tests passed at 360, 768 and 1440 px on both hosts. The multilingual matrix replays server-rendered HTML with the actual enquiry script and saved styling assets, excluding unrelated scripts. Production passed 48 checks across the first two pages of eight languages. No message was sent or order placed.
