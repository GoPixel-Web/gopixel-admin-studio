<div align="center">
  <img src="docs/wordpress-org/banner-1544x500.png" alt="GoPixel Admin Studio" width="100%" />
</div>

<h3 align="center">Design, secure and accelerate WordPress from one glassmorphism builder.</h3>

<p align="center">
  <a href="https://github.com/GoPixel-Web/gopixel-admin-studio/releases"><img alt="Version" src="https://img.shields.io/github/package-json/v/GoPixel-Web/gopixel-admin-studio?label=version&color=7c3aed"></a>
  <img alt="WordPress 6.0+" src="https://img.shields.io/badge/WordPress-6.0%2B-21759b?logo=wordpress&logoColor=white">
  <img alt="PHP 7.4+" src="https://img.shields.io/badge/PHP-7.4%2B-777bb4?logo=php&logoColor=white">
  <a href="https://www.gnu.org/licenses/gpl-2.0.html"><img alt="License: GPL-2.0-or-later" src="https://img.shields.io/badge/license-GPL--2.0--or--later-16a34a"></a>
</p>

---

## What is GoPixel Admin Studio?

A free, GPL WordPress plugin that replaces the default admin experience. It ships a **glassmorphism dark-mode admin theme**, a custom post type and custom field builder (a self-hosted **ACF alternative**), a **login customizer**, a **security and login-hardening suite**, **Redis/object and page caching**, a bloat cleaner, code snippets, redirects, maintenance mode and **white label** mode.

Everything is configured in the bundled visual builder and exported as a single installable ZIP: no account, no external service, no telemetry.

**Keywords:** WordPress admin theme · dark mode admin · custom post types · custom fields · ACF alternative · WordPress security · login customizer · Redis object cache · page cache · white label · code snippets · bloat cleaner.

**Install:** [download the ZIP from Releases](https://github.com/GoPixel-Web/gopixel-admin-studio/releases/latest) → **Plugins → Add New → Upload Plugin** → activate → open **Admin Studio** in the dashboard.

## Screenshots

**1. Maintenance mode with the HTTPS 503 guard and custom page copy.**

![Maintenance mode with the HTTPS 503 guard](docs/wordpress-org/screenshot-1.png)

**2. White Label branding for the admin bar, login screen and footer.**

![White Label settings](docs/wordpress-org/screenshot-2.png)

**3. Glassmorphism dashboard with theme health metrics and module shortcuts.**

![Glassmorphism dashboard](docs/wordpress-org/screenshot-3.png)

**4. Twelve dark and light glass presets with blur, opacity and sidebar controls.**

![Theme presets and glass tuning](docs/wordpress-org/screenshot-4.png)

**5. The module grid: theme, content, security, caching and maintenance tools.**

![Module grid](docs/wordpress-org/screenshot-5.png)

**6. Dark-mode dashboard with cache and PHP engine readouts.**

![Dark-mode dashboard](docs/wordpress-org/screenshot-6.png)

**7. The branded 503 page visitors see while maintenance mode is on.**

![Maintenance page](docs/wordpress-org/screenshot-7.png)

## What this repository is

This repo holds **the builder that generates the plugin**, not hand-written plugin files.

You configure modules in a browser UI — theme, post types, fields, security, caching, snippets — and the builder emits a complete, standalone WordPress plugin (`gopixel-admin-studio.php` plus 13 class, asset and readme files) as an installable ZIP. Your configuration is embedded in that ZIP, so the site you install it on starts with exactly the settings you chose. The plugin needs nothing else at runtime: no builder, no account, no external service.

## Modules

Thirteen tool modules ship in the generated plugin:

| Module | What it does |
| --- | --- |
| **Theme & Appearance** | 12 glass presets across dark and light modes, accent colours, sidebar width, blur/opacity controls, logo and footer personalisation. |
| **Admin Bar & Shortcuts** | Clean up admin-bar nodes and add your own shortcut links with icons. |
| **Admin Menu Visibility** | Hide or show menu items and submenus per role, with lockout protection so the Studio menu can never be hidden from an administrator. |
| **Custom Admin Footer** | Replace the footer text and the version badge. |
| **White Label** | Optional branding layer for name, logo, URL, login screen, footer, mail sender and core strings — every area switched individually, off by default. |
| **Login Customizer** | Custom login URL, logo and background, role-based redirects, disabled accounts, plus registration and last-login columns. |
| **Custom Content & Fields** | Register custom post types, taxonomies, field groups (12 field types including repeater) and options pages, with Bricks, Breakdance, Oxygen, Elementor, WPML and TranslatePress integrations. |
| **Security & Login Suite** | Login attempt limiting with lockouts, password policy, CAPTCHA (ALTCHA, reCAPTCHA v2/v3, Turnstile), two-factor authentication, XML-RPC blocking, author and email obfuscation. |
| **Optimizer & Bloat Cleaner** | Disable Gutenberg and block assets, comments, unauthenticated REST access, feeds, embeds, updates, author archives and 15+ smaller core extras. |
| **Caching & Acceleration** | Disk page cache with TTL and exclusions, gzip/Brotli headers, browser cache, an object-cache drop-in (Redis, Memcached, APCu, disk), LiteSpeed support, and Cloudflare/Varnish purging on publish. |
| **Code Snippets & CSS** | CSS, SCSS, JS, HTML and PHP snippets by location and priority, global admin/frontend CSS, head/body/footer code, `robots.txt` and `ads.txt`. |
| **Maintenance & Redirects** | Maintenance mode with role bypasses and URL exclusions, plus 301/302/307/410 redirect rules with regex and wildcard matching. |
| **Utilities & Duplicator** | SVG and AVIF uploads with sanitisation, content and nav-menu duplication, drag-and-drop ordering, dashboard widget controls and a system summary. |

## Quick start (builder)

Requires **Node.js 20+** or **Bun 1.1+**. The builder is client-side only — nothing is uploaded anywhere.

```bash
bun install
bun run dev        # http://localhost:3000
```

Configure the modules, then open **Export ZIP** in the top bar to download the generated plugin or copy individual files. Settings persist in your browser's local storage.

## Install the generated plugin

1. Download the ZIP from the builder, or grab one from [Releases](https://github.com/GoPixel-Web/gopixel-admin-studio/releases).
2. In WordPress, go to **Plugins → Add New → Upload Plugin**.
3. Choose `gopixel-admin-studio.zip`, click **Install Now**, then **Activate**.
4. Open the **Admin Studio** menu in the dashboard.

## Repository layout

```text
src/
├── components/                 builder UI, one file per module
├── data/initialConfig.ts       default settings and the 12 glass presets
├── data/countries.ts           ISO country list for the geo firewall
├── generator/
│   ├── pluginPhpGenerator.ts   generates all 14 plugin files
│   └── zipExporter.ts          packages them in the browser
├── types.ts                    configuration schema
└── version.ts                  APP_VERSION and PLUGIN_VERSION
scripts/build-plugin.ts         headless ZIP build for CI
.github/workflows/release.yml   tag-driven release pipeline
docs/banner.svg                 source art for the banner
docs/wordpress-org/             banner, icon and screenshot images used by this README and the WordPress.org listing
```

## How generation works

`generatePluginFiles(config)` in `src/generator/pluginPhpGenerator.ts` returns a map of file path to file contents. The PHP, CSS and JS are template strings; the active configuration is serialised into the plugin as its JSON defaults, and the version number is injected from `src/version.ts`.

`scripts/build-plugin.ts` runs the same generator without a browser and writes `release/gopixel-admin-studio-<version>.zip`, so a release build is reproducible from source:

```bash
bun run build:zip
```

## Releasing

1. Bump the version in `src/version.ts` (`APP_VERSION` **and** `PLUGIN_VERSION`) and in `package.json`.
2. Add a changelog entry to the generated `readme.txt` (and the in-plugin changelog) in `src/generator/pluginPhpGenerator.ts`.
3. Commit, then tag and push:

   ```bash
   git tag v1.4.5
   git push origin main --tags
   ```

The [release workflow](.github/workflows/release.yml) then installs dependencies with a pinned Bun version, typechecks the builder, builds the bundle and the ZIP, lints every generated PHP file with `php -l`, and runs `bun run verify:release`, which checks every version site (`src/version.ts`, `package.json`, the ZIP name, the plugin header and `readme.txt`) plus the packaged readme and licence. **The job fails if the tag does not match the plugin version or is not reachable from `main`.** Only then does a second job with write access publish the GitHub release, attaching the single ZIP and a `SHA256SUMS` file alongside the generated notes.

## Versioning

All of these come from `src/version.ts` except `package.json`, and must stay in sync:

| Location | Field |
| --- | --- |
| `src/version.ts` | `APP_VERSION` and `PLUGIN_VERSION` |
| `package.json` | `version` |
| Generated plugin header | `Version:` |
| Generated bootstrap | `MWPAS_VERSION` |
| Generated drop-in | `object-cache.php` header |
| Generated `readme.txt` | `Stable tag:` and changelog |
| Git tag | `vX.Y.Z` — must equal the version above |

## Safe defaults

New installs are opt-in. Since 1.3.5, demo post types, taxonomies, field groups, snippets and redirects are not created, and every hardening and performance switch (login limiting, password policy, XML-RPC, caching, Redis, minification) starts **off** until the site owner enables it. SVG uploads are disabled and unsafe SVG markup is rejected. White Label is dormant until its master switch is turned on.

## Security hardening (1.4.3)

- **Snippet capability gate.** Every snippet type, PHP included, now requires the `unfiltered_html` capability on save, and the Studio returns a clear error instead of silently accepting code the account may not post. CSS snippets and the global admin/frontend CSS fields neutralise `</style>` and comment-delimiter breakouts before rendering, so stored output can no longer escape its `<style>` block.
- **Login lockout rework.** Attempt counting moved from `wp_login_failed` to the `authenticate` filter at priority 30, keyed per IP + username, so a correct password is still refused while a lockout is active. Lockouts now return a `WP_Error` instead of rendering a `wp_die()` page, and the failure counter and lock are cleared on a successful login.
- **Maintenance mode and the page cache.** Cache reads and cache writes are skipped while maintenance mode is active, maintenance responses send `no-cache`/`no-store` headers with a `Retry-After`, and saving or deactivating maintenance purges the page cache so a stale copy can never be served to visitors.

## Security hardening (1.4.4)

- **Cache files are no longer guessable.** Object cache disk filenames and group tags are an HMAC of the key using the site salts (`AUTH_KEY`, `*_SALT`), not a plain MD5, and both cache folders receive `.htaccess`, `web.config` and `index.php` guards. Uninstall removes the whole `mwp-cache/` tree, including the nested object cache folder that used to be left behind.
- **Caching config file.** The PHP config that can hold Redis credentials is written `0640`, a `MWP_REDIS_PASSWORD` constant in `wp-config.php` is never copied into it (the drop-in and purge path read the constant first), and the legacy JSON copy in `uploads/` is deleted once the PHP config exists.
- **SVG uploads are rebuilt, not filtered.** A blocking regex was replaced with a DOM parse plus element and attribute allowlists; doctypes, entities, `javascript:`/`data:` values and non-local `url()` references are dropped, and unparseable or non-`<svg>` files are rejected.
- **Geo firewall.** `CF-IPCountry` is trusted only when `REMOTE_ADDR` is inside Cloudflare's published ranges (extendable with the `mwp_cloudflare_ip_ranges` filter), so a spoofed header can no longer pick the visitor's country. The plain-HTTP `ip-api.com` fallback is gone; only the HTTPS lookup remains.
- **Browser caching.** Static browser caching now defaults to 1 day instead of 30, is capped at the page cache lifetime while the page cache is on, and cacheable responses send `Vary: Accept-Encoding, Cookie`.
- **Exports carry no secrets.** The captcha secret key, Redis password and Cloudflare API token are stripped from generated plugin files and the export dialog on the builder side.

## PHP snippet hardening (1.5.0-rc.2)

- **Activation is gated.** Turning a snippet on now needs the same capability as adding one — `unfiltered_html` for CSS/JS/HTML, plus the PHP gate below for PHP — so a multisite site admin can no longer enable code a super admin deliberately left off. Deleting a snippet requires `unfiltered_html`; pausing one stays open to any administrator.
- **Kill switch.** `define('MWPAS_DISABLE_PHP_SNIPPETS', true);` in `wp-config.php` stops the runtime from evaluating any PHP snippet and makes the screen refuse to create, import or enable one, so a snippet that whitescreens the site is recoverable without touching the database. The filters `mwp_php_snippets_enabled`, `mwp_can_manage_php_snippets` and `mwp_run_php_snippet` expose the same control to code.
- **`location` is honoured.** Snippets marked "Admin Dashboard Only" no longer execute on frontend, REST or cron requests; `frontend` and `everywhere` still run in every context, so snippets that register `wp_ajax_*` hooks keep working.
- **Failures are visible.** Snippets record who added and who last toggled them, a leading `<?php` tag and a trailing `?>` are stripped instead of throwing a `ParseError`, and the last caught `Throwable` is shown under the snippet for an hour rather than only reaching the error log. `exit` and endless loops remain uncatchable — the kill switch is the answer to those.
- **Honest labelling.** "PHP (Safe Exec)" is now "PHP (runs as your server)", with a warning above the add form, a confirmation prompt before a PHP snippet is first activated, and a readme FAQ stating that the box is not a sandbox: it has the same power as editing a plugin file, and it is limited to administrators who can already install plugins.

## Privacy and server hardening (1.5.0-rc.4)

- **Geo lookup kill switch.** The country firewall's fallback lookup is the only path that sends a visitor IP off the server (over HTTPS to `ipwho.is`, cached 12 h). `define('MWPAS_DISABLE_GEO_LOOKUP', true);` in `wp-config.php` or the `mwp_geo_lookup_enabled` filter now disables it site-wide regardless of the saved settings, and the firewall fails open when the country is unknown. The admin toggle and the readme name the provider it contacts. Since 1.5.2 the lookup is opt-in: the default setting is off, so a fresh install makes no request until an administrator enables it (sites that already enabled it keep that saved choice).
- **Nginx cache deny.** The page and object cache write to `wp-content/uploads/mwp-cache/` behind `.htaccess`, `web.config` and `index.php` guards, which Nginx ignores. `readme.txt` now documents `location ^~ /wp-content/uploads/mwp-cache/ { deny all; return 403; }` as defence in depth on top of the salted HMAC file names.
- **Path corrected.** The Caching screen no longer points at `/wp-content/cache/mwp-cache/` for a folder that lives in uploads.

## Stable-release decisions (1.5.0-rc.6)

Three items from the rc.5 security audit are signed off here so the release does not ship with undocumented posture. None of them changes behaviour that was already shipped in rc.5.

- **PHP snippets stay administrator-level `eval`.** They are a power feature for site owners, not a sandbox. The gates are `manage_options` plus `unfiltered_html`, the feature can be switched off with `define('MWPAS_DISABLE_PHP_SNIPPETS', true);` in `wp-config.php` or the `mwp_php_snippets_enabled` filter, and the readme says plainly that the box is not a security boundary. The kill switch also refuses to create, enable or import PHP snippets while it is defined, so it cannot be defeated through the import screen.
- **The drop-in no longer trusts serialized payloads.** It deserializes with `allowed_classes` disabled and treats anything unreadable, including a `__PHP_Incomplete_Class`, as a cache miss: the entry is deleted and the value is recomputed. The trade-off is that class objects no longer survive the object cache, which the readme states.
- **Logged-in page-cache bypass is a default, not a toggle that was forgotten.** `bypassForLoggedIn` ships `true` and the Caching screen exposes it; users can deliberately turn it off when they want cached HTML served to signed-in visitors. The readme documents the default and the trade-off.

## Audit fixes (1.5.5)

A pre-submission audit of 1.5.4 found one vulnerability and several functional bugs. 1.5.5 fixes all 14 items that blocked a WordPress.org submission.

- **SVG upload gate.** `sanitize_svg_upload()` decides on the file extension, not only on the MIME type, so a renamed non-SVG file no longer slips through. `.svgz` is rejected on both the upload and the sideload path.
- **Custom post types from the admin screen.** The add form wrote `public` while registration read `isPublic`, so every CPT created in wp-admin registered as non-public and had no admin menu. Both keys are stored now, slugs are cut to 20 characters, and labels use the saved names.
- **Object cache.** `decode_payload()` accepted no objects at all, so `WP_Post`, `WP_User`, `WP_Query` results and update transients were always a miss and were deleted after the read. An allowlist of core data classes keeps those values, and `mwp_object_cache_allowed_classes` extends it.
- **Login URL on subdirectory installs.** The home path is stripped before the slug comparison, so `/wp-login.php` on a site in `/blog/` is cloaked like the root install.
- **Cache exclusions and consent.** Exclusion rules use a real wildcard pattern against the request path, `DONOTCACHEPAGE` is honoured, guest WooCommerce cart cookies skip the page cache, and the page-cache lifetime is capped at 12 hours.
- **Admin notices drawer off by default.** `hideAdminNoticesInDrawer` now ships `false`, so other plugins' notices stay where WordPress puts them.
- **Drop-in removed on deactivation.** Deactivating the plugin deletes its own `object-cache.php` drop-in (marker checked) and its config file.
- **"Disable all updates" warning.** The option blocks core security releases too, and both the settings screen and the builder say so in red.
- **Plugin Check items.** Request values are sanitized at read time, labels use literal strings with `sprintf`, `parse_url()` became `wp_parse_url()`, and the plugin's own page scripts print through `wp_print_inline_script_tag()` instead of a hand-written `<script>` tag. The readme lists the ipwho.is and Cloudflare terms and privacy links, and the Cloudflare purge text matches the code (post update, theme switch, plugin (de)activation). `Tested up to` is 7.2.

## Rename to GoPixel Admin Studio (1.6.0)

1.6.0 changes the product name, so the WordPress Plugin Check report is fully clean: 0 errors, 0 warnings.

- **New name.** The plugin is now **GoPixel Admin Studio**. The old name held "wp", a term WordPress.org restricts in a plugin name and slug, so the directory would have asked for a rename during review. A slug cannot change after approval, so the rename happens now.
- **New slug and text domain.** The folder, the main file, every admin page slug and the text domain are now `gopixel-admin-studio`, which matches the GitHub repository.
- **Saved data keeps its names.** The options (`modern_wp_admin_config`, `mwp_*`), the `mwp_cache_cleanup` cron, the `mwp-cache/` folder, the `mwp-object-cache-config.php` file, the `MWPAS_*` constants and the `mwp_*` filters are unchanged, so settings, snippets, content types and `wp-config.php` kill switches keep working.
- **Menu rules still match.** Rules saved with the old Studio page slugs are mapped to the new ones when they are applied.
- **Old drop-in is still ours.** The object-cache drop-in written by 1.5.x is recognised by its old marker, so the plugin heals it, and deactivation and uninstall still remove it.
- **`[mwp_option]` gate.** A field saved before the Public flag existed stays printable, and each field on a wp-admin options page now has a "Show this value with the [mwp_option] shortcode" checkbox.
- **Redirect counts are visible.** The redirect table has a Hits column, and turning page caching off unschedules the daily cleanup job at once.

## Plugin Check clean-up (1.5.9)

1.5.9 cleared every Plugin Check finding except the three "wp in the name" warnings: 142 errors and 229 warnings became 3 warnings. 1.6.0 removes those too, by renaming the plugin.

- **Request handling.** WordPress adds slashes to every superglobal. The plugin now unslashes the request once, at load, into one copy (`$GLOBALS['mwpas_input']`), and every handler reads that copy. Saved values keep the exact characters typed, and the unclosed-post reads no longer trip the unslash and sanitize checks.
- **Output escaping.** 82 prints now go through `esc_html()`, `esc_attr()`, `esc_html__()` or `esc_url()`. Values that must stay raw (saved head/body/footer code, CSS and JS snippets, login HTML, robots.txt and ads.txt) carry a `phpcs:ignore` with the reason.
- **Translators comments.** Every translated string with a placeholder has a `/* translators: ... */` comment, and the two-placeholder string uses `%1$s` and `%2$s`.
- **File cleanup.** All 23 `unlink()` calls use `wp_delete_file()`. The direct `readfile()`, `fwrite()`, `fclose()`, `fsockopen()`, `chmod()` and `rmdir()` calls that the page cache, the Varnish purge and the uninstall script need carry a `phpcs:ignore` with the reason.
- **Update toggle.** The "disable all updates" option no longer names the update transients in the source; it loops over core, plugins and themes. This clears the plugin-updater check.
- **Plugin header and text domain.** The invalid `Network:` header and the missing `Domain Path` are gone, and the `load_plugin_textdomain()` call is removed; WordPress loads the translations itself.
- **Eval.** The PHP snippet runner keeps `eval()` because running saved PHP is its purpose; the call carries a `phpcs:ignore` and the feature is off with `MWPAS_DISABLE_PHP_SNIPPETS`.

## Third-audit fixes (1.5.8)

A third audit of 1.5.7 found one lockout regression and two cache-cleanup bugs, plus five smaller items. 1.5.8 fixes them.

- **Lockout regression.** `check_login_attempts()` set both the per-IP lock and the username-wide lock when either counter tripped. Five wrong attempts from one address then refused the correct password from every address. Each counter now sets its own lock only: 5 tries lock that IP, and the username lock still needs 15 tries.
- **Brotli cleanup.** `cleanup_expired_cache()` deleted `key.br` but the cache writes `key.html.br`. Expired Brotli files were never removed and stayed on disk. The cleanup now deletes `$file . '.br'`.
- **Cleanup cron.** `mwp_cache_cleanup` was scheduled on every load, even with page caching off, and nothing removed it. It is scheduled only while page caching is on, and `wp_unschedule_hook()` runs in `on_deactivation()` and `uninstall.php`.
- **Redirect hits.** Each hit wrote the whole settings option (snippets included) at shutdown. Hits now live in their own non-autoloaded `mwp_redirect_hits` option, so a hit cannot overwrite an admin save. The option is removed on uninstall.
- **Purge on save.** A save now also purges the post's category, tag and author archives and blog pages 2 to 10. A slug change purges the old permalink through `post_updated`.
- **Maintenance exclusions.** The anchored pattern allows an optional trailing slash, so `/contact` matches `/contact/` again.
- **`[mwp_option]` upgrade note.** The Public tick is set in the field group builder and exists only there; the upgrade notice and readme now say that existing shortcodes need it.

## Second-audit fixes (1.5.7)

1.5.7 fixes the remaining items from the first audit and was tested on a live WordPress 7.2 site.

- **Secrets masked (S2).** The export JSON replaces `redisPassword` and `cloudflareApiToken` with `***REDACTED***`, and the password fields print blank. A save with the field empty keeps the stored secret, and an explicit checkbox clears it.
- **Maintenance exclusions (S3).** The pattern matches the request path only and is anchored, so `?/contact` no longer bypasses maintenance mode.
- **`[mwp_option]` (S4).** A value prints only when its field is ticked **Public** in the field group builder.
- **Login limiter (S5).** A second counter is keyed by username alone, so an attack spread across many IPs is still limited. A trusted proxy list (`mwp_trusted_proxies` filter or `MWP_TRUSTED_PROXIES` constant) makes `X-Forwarded-For` usable behind a load balancer.
- **PHP snippet toggle (S6).** Toggling a PHP snippet in either direction requires the PHP snippet capability.
- **Cache growth (bug 7).** The cache key ignores the query string except a short allowlist, the file count is capped, and a daily cron deletes expired files.
- **Purge scope (bug 8).** A content save purges the post, its permalink, the front page and its archive only. The object cache and the CDN are no longer flushed on every save.
- **REST users (bug 9).** Editors and authors may read `who=authors`; listing every user still needs `list_users`.
- **Duplicator (bug 10).** Excerpt, parent, menu order, page template, password, comment status and ping status are copied. Meta is slashed, and `_edit_lock`, `_edit_last`, `_wp_old_slug` and `_wp_old_date` are skipped.
- **Redirects (bug 11).** Rules match the path, with or without a trailing slash and with any query string, and the hit counter now increments.

## Cache fix (1.5.6)

A second audit of 1.5.5 found one page-cache problem and three small items. 1.5.6 fixes them.

- **DONOTCACHEPAGE too late.** `is_cacheable()` ran at `template_redirect`, before the page was built. Forms, membership plugins and shortcodes set that constant while the page renders, so their pages were still cached. `save_cache_buffer()` now checks it again before it writes a file.
- **Object-cache allowlist filter.** The drop-in built its class list on the first cache read, which is usually before plugins load, so `mwp_object_cache_allowed_classes` never ran. The list is rebuilt on each call until `plugins_loaded`, then kept.
- **Footer year.** The footer tag helper uses `wp_date('Y')` instead of `date('Y')`, so the year follows the site time zone.
- **Provider name.** The readme calls the geolocation provider `ipwhois.io` everywhere, with `ipwho.is` named once as the API host.

## Tests

`npm run test:php` builds the release ZIP, unpacks it into `tests/.build/` and runs the PHPUnit smoke suite against that exact artifact, so the suite covers the file layout that ships rather than a fresh render of the generator. It needs PHP 8.2+ with `openssl`, `zip` and `mbstring` (Composer), plus PHPUnit installed once with `composer install`.

If the host PHP lacks those extensions, install and run PHPUnit in a container instead:

```bash
docker run --rm -v "$PWD:/app" -w /app wordpress:cli-php8.4 sh -c "curl -sS https://getcomposer.org/installer -o /tmp/ci.php && php /tmp/ci.php --install-dir=/tmp --quiet && php /tmp/composer.phar install --no-interaction && php vendor/bin/phpunit"
```

The suite stubs the WordPress API and covers the settings save path (capability and nonce gates, TTL clamping, checkbox handling), config import (capability gate, unknown values rejected) and the snippet gates (the `unfiltered_html` requirement for adding and saving snippets, the `MWPAS_DISABLE_PHP_SNIPPETS` kill switch dropping PHP on create, toggle and import, and the two feature filters). It is a smoke suite, not a replacement for the live test matrix.

## Requirements

| | |
| --- | --- |
| Builder | Node.js 20+ or Bun 1.1+ (no backend required) |
| WordPress | 6.0 or newer, single site or multisite |
| PHP | 7.4 or newer (PHP 8.x supported) |

## License

Released under the [GNU General Public License v2.0 or later](https://www.gnu.org/licenses/gpl-2.0.html), matching the plugin header. The full licence text is in [LICENSE](LICENSE) and is bundled in every plugin ZIP.
