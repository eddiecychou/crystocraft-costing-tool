# PHP 8.3 release check · 20 December 2026

**Live switch held.** [PHP releases](https://www.php.net/releases/) lists [8.3.38](https://www.php.net/news/2026-12-17-1/php-8-2-37-php-8-3-38-php-8-4-29-php-8-5-14-and-php-8-6-1-released) as the 17 December security release. [ICDSoft’s October bulletin](https://www.icdsoft.com/en/news/security/critical-php-security-vulnerabilities-cve-2026-109618-cve-2026-109619-patched-on-all-icdsoft-servers) covers two earlier vulnerabilities. No provider evidence located for equivalent December fixes on Station198.

Read the PHP-FPM executables on Station198 with -v and stat. Both the 8.1.34 and 8.3.37 builds date from 19 November, with file status last changed on 20 November. CLI versions agree. The hosting panel session expired when requesting the detailed PHP information. No PHP, OPcache, plugin or site settings changed.

## Checks before any upgrade

- The fresh live snapshot matches the [previous live baseline](MULTISTORE-DEACTIVATION-20261220.md) across eight WPML product, cart and checkout mappings and 256 Smooth-Spin variations. Simplified Chinese remains hidden. [Earlier guest checkout evidence](MULTISTORE-CHECKOUT-20261220.csv).
- Repeated 512 variation checks and 128 checkout order review calculations on staging across all eight languages in USD and HKD. All matched the baseline. No transaction or post-upgrade verification.

## Resume

Check the current PHP security release against Station198's 8.3 PHP-FPM version or obtain explicit provider confirmation of equivalent patches. Verify staging on that build before touching www. Preserve the current PHP settings and max OPcache handler, refresh the backup and repeat the live guest checkout checks through payment display after switching. Keep other sites unchanged. Restore the previous www handler and settings if the storefront regresses.

## 23 December 2026 recheck

Station198’s running www FPM master uses 8.1.34. The homepage-stage master and installed /usr/local/php83/sbin/php-fpm both report 8.3.37 built 19 November, with file status unchanged since 20 November. [PHP releases](https://www.php.net/releases/) still lists 8.3.38. No equivalent December patch confirmation found for this build. Held the switch and deferred checkout rehearsal until a verified build is available. No configuration changes. Recheck 26 December.
