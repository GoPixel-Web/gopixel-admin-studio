=== GoPixel Admin Studio ===
Contributors: gopixel
Donate link: https://gopixel.in
Tags: admin theme, dark mode, custom post types, security, cache
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.8.6
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Glassmorphism admin theme with custom post types, custom fields, security hardening, code snippets, caching and white label tools.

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
* Code Snippets manager: CSS, JS and HTML by location, plus global admin and frontend CSS and head/body/footer code. PHP snippets are in the Pro add-on.
* Maintenance Mode & 301/302 Redirect Manager for plain paths. Regex, wildcard, 410, the 404 log and CSV import are in the Pro add-on.
* White Label: an optional, fully opt-in layer that replaces WordPress branding with your own name, logo, footer, login branding and email sender name. Nothing is forced - every area has its own switch and the master switch is off by default.

== Installation ==

1. Upload `gopixel-admin-studio.zip` via Plugins -> Add New -> Upload Plugin.
2. Click "Activate".
3. Head to the "Admin Studio" menu in your WordPress dashboard to customize themes, register CPTs, and toggle features.

== Frequently Asked Questions ==

= Does this work with WordPress 6.7+? =
Yes. The plugin supports WordPress 6.0 and newer and was tested up to WordPress 7.2.

= Can I use this on multisite? =
Yes, per site. Activate the plugin on each site you want to customize: settings, snippets, fields and caching are stored per site. There is no network-wide settings screen, and the plugin does not claim network activation (Network: false).

= Where is persistent object caching? =
The object cache engines (Redis, Memcached, APCu and a file store) are in the GoPixel Admin Studio Pro add-on. The free plugin shows whether a drop-in is installed.

= Does changing the login URL stop brute-force attacks? =
No. The custom login slug hides the default entrance from bots and scanners that only know /wp-login.php, but direct POST requests and ?action= requests to wp-login.php are deliberately let through so other plugins keep working. Treat it as noise reduction, not access control; use the login-attempt limiter and strong passwords for protection.

= Does the country firewall send visitor IPs to a third party? =
Only if you switch it on. The "Fall back to an HTTPS IP geolocation lookup" option ships disabled, so a new install makes no such request; when you enable it and a request carries no Cloudflare header, the visitor IP is sent over HTTPS to ipwhois.io and the answer is cached for 12 hours. The Privacy section lists the details and the kill switch.

= Do I have to configure my web server for the cache?
No, but it is recommended on Nginx. Rendered pages live in wp-content/uploads/mwp-cache/ next to .htaccess, web.config and index.php guards. Apache and IIS act on those files; Nginx ignores them, so add this to your server block and reload:
location ^~ /wp-content/uploads/mwp-cache/ { deny all; return 403; }
Cache file names are salted HMACs and cannot be guessed, so this is defence in depth rather than the only protection.

= Are cached pages served to logged-in users? =
No, by default. "Bypass cache for logged-in administrators and users" ships enabled, so every request with a login cookie skips the page cache and is rendered for that specific user; only anonymous visitors get cached HTML. Clearing the checkbox caches front-end pages for signed-in users too, which is what a membership site without per-user markup may want - but anything rendered from the current user (admin bar, private content) can then leak between accounts. Object-cache payloads are also unserialized with allowed_classes disabled, so an entry that contains a PHP object is discarded and recomputed instead of instantiated.

= Is the PHP snippet box sandboxed? =
No, and it cannot be. A PHP snippet runs through eval() with the same privileges as WordPress itself, so it is equivalent to editing a plugin file: it can read the database, write files and take the whole site down. This is a deliberate product decision for the stable release, not a defect: the feature exists for administrators who want a scratchpad without FTP access. It is gated in three ways - creating, importing or enabling a PHP snippet requires the unfiltered_html capability (plus manage_options for the Studio screen), the runtime checks the same gates before every eval(), and define('MWPAS_DISABLE_PHP_SNIPPETS', true); in wp-config.php switches the whole feature off so a broken snippet is recoverable without touching the database. It is still not a security boundary. Type CSS, JS or HTML snippets instead unless you specifically need PHP.

= Where are the PHP snippets? =
In the Pro add-on. PHP runs raw code on your server, so it ships as a separate plugin with its own kill switch: define('MWPAS_DISABLE_PHP_SNIPPETS', true); in wp-config.php stops every PHP snippet at once. CSS, JavaScript and HTML snippets stay in this plugin.

== Privacy ==

This plugin runs on your own server. Nothing is sent anywhere unless you switch on a feature that needs a third-party service, and every one of those is listed here:

* Country firewall geolocation: opt-in and off by default. Only when you enable the "Fall back to an HTTPS IP geolocation lookup" option is the visitor IP address sent over HTTPS to ipwhois.io (API host ipwho.is), and the country answer is cached for 12 hours. This is the only third-party front-end request the plugin can make. With the option off, or with define('MWPAS_DISABLE_GEO_LOOKUP', true); in wp-config.php, no request is made. Provider terms: https://ipwhois.io/terms and https://ipwhois.io/privacy.
* Cloudflare and Varnish cache purge: not in this plugin. Only the Pro add-on can send those requests, and its readme lists the endpoints it calls.
* Google Fonts: not used. Both admin typefaces ship inside the plugin as local WOFF2 files.
* What is stored on your site: settings and snippets in the options table, and the page cache in wp-content/uploads/mwp-cache/. No telemetry, usage data or credentials are sent to the plugin author. Deleting the plugin removes its options, transients and cache files. Deactivating it also removes the object-cache.php drop-in that version 1.6.x or earlier installed, unless the Pro add-on is active.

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

= 1.8.6 =
* Fixed: the GoPixel Pro link is readable in the light admin theme.

= 1.8.5 =
* New: the GoPixel Pro screen compares the free plugin with Pro, area by area. The GoPixel Pro link is gold in the menu and the Studio nav bar.

= 1.8.4 =
* New: a GoPixel Pro screen lists the add-on modules, with one link to the Pro page.

= 1.8.3 =
* Fixed: the Studio header prints GoPixel Admin Studio, not the old name.

= 1.8.2 =
* Changed: a dismiss without manage_options shows a 403; the 1.6.0 note no longer says to delete the old copy.

= 1.8.1 =
* Fixed: deactivating the plugin removes an object-cache.php drop-in from 1.6.x, and its config file. The drop-in stays while the Pro add-on is active.
* Changed: a one-time notice lists the saved PHP snippets and regex, wildcard or 410 redirect rules that need the Pro add-on.

= 1.8.0 =
* New: three filters, so the Pro add-on can add its own field types, clean their values and put a show-if rule on a field row. A site without Pro keeps every basic field type.

= 1.7.0 =
* Changed: the disk page cache refreshes itself on a post save, a post trash, a theme switch, a plugin activation and an approved comment, so old HTML never stays on disk.
* Moved: edge purge (Cloudflare, Varnish, LiteSpeed headers and ESI), the separate mobile cache, the purge schedule, the warm-up and the admin bar purge button are in the Pro add-on. Your values are kept and one Pro screen owns them.
* Moved: PHP snippets and regex, wildcard and 410 redirect rules are in the Pro add-on. Saved ones stay listed but do not run.

Older release notes (1.6.0 through 1.0.0) ship in changelog.txt inside the plugin ZIP.

== Upgrade Notice ==

= 1.8.6 =
The GoPixel Pro link is readable in the light admin theme.


