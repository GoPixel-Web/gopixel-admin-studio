=== GoPixel Admin Studio ===
Contributors: gopixel
Tags: admin theme, dark mode, custom post types, security, cache
Requires at least: 6.9
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.9.5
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
* Security Suite: Change login URL, limit login attempts, password policy, XML-RPC protection.
* Optimizer: Disable Gutenberg, REST API non-auth, feeds, embeds, and 15+ smaller components.
* Caching & Acceleration: disk page caching, Gzip/Brotli compression, a one-click purge and automatic cache invalidation on content changes. Edge purge (Cloudflare, Varnish, LiteSpeed), the separate mobile cache, the object cache engines and the purge schedule are in the Pro add-on.
* Maintenance Mode & 301/302 Redirect Manager for plain paths. Regex, wildcard, 410, the 404 log and CSV import are in the Pro add-on.
* White Label: an opt-in layer that replaces WordPress branding with your own name, logo, footer, login branding and email sender. Every area has its own switch and the master switch is off by default.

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
No. The custom login slug hides the default entrance from bots and scanners that only know /wp-login.php, but direct POST requests and ?action= requests to wp-login.php are deliberately let through so other plugins keep working. Treat it as noise reduction, not access control; use the login-attempt limiter and strong passwords for protection.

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

== Changelog ==

= 1.9.5 =
* Fixed: Plugin Check warnings for saved login HTML, maintenance content and the import JSON field.

= 1.9.4 =
* Changed: the option shortcode is [mwpas_option] only.

= 1.9.3 =
* Changed: the custom fields REST route is /wp-json/mwpas/v1/fields/{post_id}.
* Changed: custom field values use the _mwpas_ post meta prefix; saved values move on update.
* Fixed: the host is cleaned as plain text, so the login preview URL is correct.
* Fixed: the redirect screen no longer says Pro rules show in the free list.

= 1.9.2 =
* Changed: saved settings hold only the cache keys this plugin defines. The old mobile cache switch moves to Pro 1.1.4, which keeps it in its own option.

= 1.9.1 =
* Security: login and maintenance HTML goes through wp_kses_post() on save and on output.
* Security: the settings import sanitizes every value with the same rules as a form save; unknown keys are dropped.
* Security: the request copy has no exception; markup and JSON fields are read from the raw request and sanitized at the point of use.
* Changed: options, transients, hooks, shortcodes and script handles use the mwpas_ prefix; saved settings move on update. Cache folder: wp-content/uploads/gopixel-admin-studio/.
* Changed: the wp_cache_* polyfills left the plugin; the object-cache drop-in holds them.
* Changed: the free plugin no longer reads or lists Pro redirect rules.

= 1.8.15 =
* Fixed: the Theme & Presets card shows the 12 presets that the theme screen offers.

= 1.8.14 =
* Changed: these notes list only this plugin's fixes. The Pro fixes are in the Pro add-on notes.
* Fixed: the cache folder write test runs only when page caching is on.

= 1.8.13 =
* Fixed: a saved page cache lifetime above 12 hours shows 12 and runs as 12.

= 1.8.12 =
* Changed: page cache lifetime defaults to 12 hours, the most it keeps.

= 1.8.11 =
* Changed: a refused duplicate answers with HTTP 403.

= 1.8.10 =
* Fixed: the cache screen shows an error when uploads is not writable.
* Fixed: the cache lifetime is 1 to 12 hours, in the form and in the save.
* Fixed: a duplicate needs the create permission.
* Fixed: drag-and-drop order saves for the post type on screen.
* Fixed: uninstall removes the cache config file only when this plugin wrote it.
* Changed: cache colours print only when the admin bar shows.

= 1.8.8 =
* Changed: the Pro screen marks missing modules as coming soon.
* Changed: the readme names ipwho.is.
* Fixed: uninstall.php stops when ABSPATH is missing.

Older notes (1.8.7 and older) are in changelog.txt in the ZIP.

== Upgrade Notice ==

= 1.9.5 =
Plugin Check cleanup only. No setting changes.

= 1.9.4 =
The option shortcode is [mwpas_option] only.

= 1.9.3 =
Post meta keys move to _mwpas_ on update, and the REST route is now /wp-json/mwpas/v1/.

= 1.9.2 =
Saved settings are cleaned of cache keys this plugin does not use. Your other settings stay.

= 1.9.1 =
This release removes the snippet manager, custom CSS and the code fields, and needs WordPress 6.9 or newer. Saved settings and rules are kept.


