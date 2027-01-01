=== GoPixel Admin Studio ===
Contributors: gopixel
Tags: admin theme, dark mode, custom post types, security, cache
Requires at least: 6.9
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.9.12
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Glassmorphism admin theme with custom post types, custom fields, security hardening, page caching and white label tools.

== Description ==

GoPixel Admin Studio completely redesigns the WordPress administrative panel with glassmorphism effects, customizable sidebar widths (up to 300px), vibrant color themes, and modular tools:
* Custom Content Types: Register CPTs, taxonomies, and custom field groups with page builder integrations (Bricks, Breakdance, Oxygen, Elementor, WPML).
* Content Duplication & Drag-and-Drop ordering.
* SVG & AVIF upload support with sanitization.
* Admin bar cleaner and custom links.
* Admin Notices drawer.
* Security Suite: Change login URL, limit login attempts, password policy, XML-RPC and comment/trackback spam protection.
* Optimizer: Disable Gutenberg, REST API non-auth, feeds, embeds, and 15+ smaller components.
* Caching & Acceleration: disk page caching, Gzip/Brotli compression, a one-click purge and automatic cache invalidation on content changes. Edge purge (Cloudflare, Varnish, LiteSpeed), the separate mobile cache, the object cache engines and the purge schedule are in the Pro add-on.
* Maintenance Mode & 301/302 Redirect Manager for plain paths. Regex, wildcard, 410, the 404 log and CSV import are in the Pro add-on.
* White Label: an opt-in layer that replaces WordPress branding with your own name, logo, footer, login branding and email sender. Every area has its own switch and the master switch is off by default.

For documentation, builder downloads and details on the Pro add-on, visit the [GoPixel Admin Studio homepage](https://gopixel.in/pages/gopixel-admin-studio).

== Installation ==

1. Upload `gopixel-admin-studio.zip` via Plugins -> Add New -> Upload Plugin.
2. Click "Activate".
3. Head to the "Admin Studio" menu in your WordPress dashboard to customize themes, register CPTs, and toggle features.

== Frequently Asked Questions ==

= Does this work with WordPress 6.9+? =
Yes. The plugin supports WordPress 6.9 and newer and was tested up to WordPress 7.2.

= Can I use this on multisite? =
Yes, per site. Activate the plugin on each site you want to customize: settings, field groups and caching are stored per site. There is no network-wide settings screen, and the plugin does not claim network activation (Network: false).

= Where is persistent object caching? =
The object cache engines (Redis, Memcached, APCu and a file store) are in the GoPixel Admin Studio Pro add-on. The free plugin shows whether a drop-in is installed.

= Does changing the login URL stop brute-force attacks? =
No. The custom login slug hides the default entrance from bots and scanners that only know /wp-login.php, while direct POST requests and core ?action= flows on wp-login.php are let through. Two-factor, SSO or social-login plugins using custom GET actions can extend the allowlist via the mwpas_login_allowed_actions filter. Treat it as noise reduction, not access control; use the login-attempt limiter and strong passwords for protection.

= Does the country firewall send visitor IPs to a third party? =
Only if you switch it on. The "Fall back to an HTTPS IP geolocation lookup" option ships disabled, so a new install makes no such request; when you enable it and a request carries no Cloudflare header, the visitor IP is sent over HTTPS to ipwho.is and the answer is cached for 12 hours. The Privacy section lists the details and the kill switch.

= Do I have to configure my web server for the cache? =
No, but it is recommended on Nginx. Rendered pages live in wp-content/uploads/gopixel-admin-studio/ next to .htaccess, web.config and index.php guards. Apache and IIS act on those files; Nginx ignores them, so add this to your server block and reload:
location ^~ /wp-content/uploads/gopixel-admin-studio/ { deny all; return 403; }
Cache file names are salted HMACs and cannot be guessed, so this is defence in depth rather than the only protection.

= Are cached pages served to logged-in users? =
No, by default. "Bypass cache for logged-in administrators and users" ships enabled, so a request with a login cookie skips the page cache; only anonymous visitors get cached HTML. Clearing the checkbox caches pages for signed-in users too, which suits a membership site without per-user markup - but anything rendered from the current user can then leak between accounts. Object-cache entries that hold a PHP object are discarded and recomputed, not instantiated.

== Privacy ==

This plugin runs on your own server. Nothing is sent anywhere unless you switch on a feature that needs a third-party service, and every one of those is listed here:

* Country firewall geolocation: opt-in and off by default. Only when you enable the "Fall back to an HTTPS IP geolocation lookup" option is the visitor IP address sent over HTTPS to ipwho.is, and the country answer is cached for 12 hours. This is the only third-party front-end request the plugin can make. With the option off, or with define('MWPAS_DISABLE_GEO_LOOKUP', true); in wp-config.php, no request is made. Provider terms: https://ipwhois.io/terms and https://ipwhois.io/privacy.
* Cloudflare and Varnish cache purge: not in this plugin. Only the Pro add-on can send those requests, and its readme lists the endpoints it calls.
* Google Fonts: not used. Both admin typefaces ship inside the plugin as local WOFF2 files.
* What is stored on your site: settings in the options table, and the page cache in wp-content/uploads/gopixel-admin-studio/. No telemetry, usage data or credentials are sent to the plugin author. Deleting the plugin removes its options, transients and cache files. Deactivating it also removes the object-cache.php drop-in that version 1.6.x or earlier installed, unless the Pro add-on is active.

== License ==

GoPixel Admin Studio is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 2 of the License, or (at your option) any later version.

This plugin is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

The full licence text ships with the plugin in LICENSE and is also available at https://www.gnu.org/licenses/gpl-2.0.html.

== Screenshots ==

1. Maintenance mode with the HTTPS 503 guard and custom page copy.
2. White Label branding for the admin bar, login screen and footer.
3. Glassmorphism dashboard with theme health metrics and module shortcuts.
4. Twelve dark and light glass presets with blur, opacity and sidebar controls.
5. The module grid: theme, content, security, caching and maintenance tools.
6. Dark-mode dashboard with cache and PHP engine readouts.
7. The branded 503 page visitors see while maintenance mode is on.

== Security history ==

* 1.9.7: SVG style/URL sanitizer, strict YYYY-MM-DD date checks, wp_kses_post() maintenance output.
* 1.9.1: wp_kses_post() on login/maintenance HTML; strict typed settings import dropping unknown keys.
* 1.9.0: Removed the code snippet manager, custom CSS, and head/body/footer code fields.
* 1.5.9: Request data unslashed once into a single copy; all printed values escaped.
* 1.5.7: Exports omit secrets; [mwpas_option] requires Public flag; per-username login limiter.
* 1.5.5: SVG uploads check extension only and block .svgz; cache paths use wp_upload_dir().
* 1.5.2: Country firewall IP geolocation lookup made opt-in and off by default.
* 1.5.0: XML-RPC returns 403; REST /wp/v2/users restricted; salted HMAC cache keys; safe unserialize.
* 1.4.4: Allowlist SVG DOM rebuild; Cloudflare IP verification; .htaccess/web.config cache guards.
* 1.4.3: Pre-auth brute-force lockout; unfiltered_html capability required for CSS snippets.
* 1.3.5: Dormant opt-in security defaults on activation; per-post edit check for duplication.

== Changelog ==

= 1.9.12 =
* New: added opt-in Spam Control (comment honeypot, signed submit-timing check, link limit, and trackback blocking).
* Fixed: preserved dark-text and button contrast inside Freemius activation dialogs (.fs-modal, #fs_connect) and body-mounted light modals.

= 1.9.11 =
* Changed: updated Plugin URI and readme.txt homepage link to gopixel.in.

= 1.9.10 =
* Fixed: styled the Themes Details modal (.theme-overlay) and grid theme actions for dark glassmorphism contrast.
* Fixed: expanded third-party light surface detection with MutationObserver support and scoped light-island text overrides so React apps and custom plugin cards keep readable headings and copy.

= 1.9.9 =
* Changed: added read-only Security Notes screen under GoPixel Admin Studio and matching Security history section in readme.txt.

= 1.9.8 =
* Fixed: loaded bundled admin-glass.css under its own handle instead of colliding with inline dynamic styles.
* Fixed: improved dark glassmorphism contrast on Plugins, Add Plugins, and core admin screens.

= 1.9.7 =
* Security: hardened SVG style/href sanitization, enforced strict YYYY-MM-DD date validation, and escaped maintenance content with wp_kses_post().
* Changed: renamed localized MWP_SORT object to MWPAS_SORT.

Older notes (1.9.6 and older) are in changelog.txt in the ZIP.

== Upgrade Notice ==

= 1.9.12 =
Adds opt-in comment/trackback spam control and fixes Freemius/light modal contrast under dark glassmorphism.

= 1.9.11 =
Updates the plugin homepage URL and readme documentation link.

= 1.9.10 =
Fixes dark-mode contrast on the Themes modal overlay, Elementor pages, and third-party light plugin cards.

= 1.9.9 =
Adds read-only Security Notes screen and Security history section in readme.txt.

= 1.9.8 =
Fixes admin-glass.css loading and dark glassmorphism contrast on Plugins screens.

