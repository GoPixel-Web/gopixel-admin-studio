<?php
if (!defined('ABSPATH')) exit;

class MWPAS_Caching {
    private static $cache_dir = null;
    private static $is_capturing = false;

    public static function init() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);

        // Early Page Cache Read (before WordPress heavy theme execution)
        if (!empty($caching['enablePageCache'])) {
            add_action('template_redirect', [__CLASS__, 'handle_page_cache_read'], 1);
            add_action('template_redirect', [__CLASS__, 'handle_page_cache_capture'], 9999);
        }

        // Cache-Control, Expires, LiteSpeed, Gzip headers
        add_action('send_headers', [__CLASS__, 'send_cache_headers']);

        // The page cache keeps its own files current: a saved post, a changed
        // slug or an approved comment must never leave old HTML on disk. Edge
        // purge, the mobile cache and the purge schedule are in the Pro add-on.
        if (!empty($caching['enablePageCache'])) {
            add_action('save_post', [__CLASS__, 'on_post_update'], 10, 2);
            add_action('post_updated', [__CLASS__, 'purge_old_permalink'], 10, 3);
            add_action('wp_trash_post', [__CLASS__, 'purge_all_cache']);
            add_action('comment_post', [__CLASS__, 'on_comment_saved'], 10, 3);
            add_action('wp_set_comment_status', [__CLASS__, 'on_comment_status'], 10, 2);
            add_action('switch_theme', [__CLASS__, 'purge_all_cache']);
            add_action('activated_plugin', [__CLASS__, 'purge_all_cache']);
            add_action('deactivated_plugin', [__CLASS__, 'purge_all_cache']);
        }

        // Expired page-cache files used to be removed only by a full purge, so
        // they piled up until someone pressed Purge. A daily cron deletes them.
        add_action('mwpas_cache_cleanup', [__CLASS__, 'cleanup_expired_cache']);
        if (!empty($caching['enablePageCache'])
            && function_exists('wp_next_scheduled') && function_exists('wp_schedule_event')
            && !wp_next_scheduled('mwpas_cache_cleanup')) {
            wp_schedule_event(time() + HOUR_IN_SECONDS, 'daily', 'mwpas_cache_cleanup');
        } elseif (empty($caching['enablePageCache'])
            && function_exists('wp_next_scheduled') && function_exists('wp_unschedule_hook')
            && wp_next_scheduled('mwpas_cache_cleanup')) {
            // Page caching was switched off: drop the event now instead of
            // leaving a daily no-op behind until the plugin is deactivated.
            wp_unschedule_hook('mwpas_cache_cleanup');
        }
    }

    public static function cleanup_expired_cache() {
        $dir = self::get_cache_dir_path();
        if (!is_dir($dir)) return;

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);
        $ttl_seconds = max(3600, min(12, intval($caching['cacheTtlHours'] ?? 12)) * 3600);
        $max_entries = max(100, absint($caching['maxCacheEntries'] ?? 5000));
        $now = time();
        $kept = [];

        $files = @glob($dir . '*.html');
        if (!is_array($files)) return;
        foreach ($files as $file) {
            $mtime = @filemtime($file);
            if (!$mtime || ($now - $mtime) >= $ttl_seconds) {
                wp_delete_file($file);
                wp_delete_file($file . '.gz');
                wp_delete_file($file . '.br');
                continue;
            }
            $kept[] = ['file' => $file, 'mtime' => $mtime];
        }

        // Hard cap: delete the oldest entries when the cache holds too many.
        if (count($kept) > $max_entries) {
            usort($kept, function ($a, $b) { return $a['mtime'] <=> $b['mtime']; });
            $remove = count($kept) - $max_entries;
            for ($i = 0; $i < $remove; $i++) {
                $file = $kept[$i]['file'];
                wp_delete_file($file);
                wp_delete_file($file . '.gz');
                wp_delete_file($file . '.br');
            }
        }
    }

    public static function get_cache_dir_path() {
        // Only the uploads folder WordPress reports. A guessed path breaks on
        // multisite and on any site that moved wp-content. An empty answer
        // switches the page cache off instead of writing somewhere unguarded.
        $upload_dir = wp_upload_dir();
        $base = !empty($upload_dir['basedir']) ? (string) $upload_dir['basedir'] : '';
        if ($base === '' || !empty($upload_dir['error'])) {
            return '';
        }
        return trailingslashit($base) . 'gopixel-admin-studio/';
    }

    /**
     * True when the cache folder exists (or can be made) and accepts files.
     * A read-only uploads folder used to make the page cache fail without a word.
     */
    public static function is_cache_dir_writable() {
        $dir = self::get_cache_dir_path();
        if ($dir === '') {
            return false;
        }
        if (!file_exists($dir) && !wp_mkdir_p($dir)) {
            return false;
        }
        if (!is_dir($dir)) {
            return false;
        }
        // A real write is the test that matches what the cache then does.
        $probe = $dir . 'write-test-' . wp_generate_password(6, false) . '.tmp';
        if (@file_put_contents($probe, 'ok') === false) {
            return false;
        }
        wp_delete_file($probe);
        return true;
    }

    public static function get_cache_dir() {
        if (self::$cache_dir === null) {
            self::$cache_dir = self::get_cache_dir_path();
            if (self::$cache_dir === '') {
                return '';
            }
            if (!file_exists(self::$cache_dir)) {
                wp_mkdir_p(self::$cache_dir);
            }
            // Protection files are (re)created independently of the directory
            // creation step so they exist even if the folder pre-existed.
            if (!file_exists(self::$cache_dir . 'index.php')) {
                @file_put_contents(self::$cache_dir . 'index.php', '<?php // Silence is golden');
            }
            if (!file_exists(self::$cache_dir . 'web.config')) {
                @file_put_contents(self::$cache_dir . 'web.config', '<?xml version="1.0" encoding="UTF-8"?>' . "
" . '<configuration><system.webServer><authorization><deny users="*" /></authorization></system.webServer></configuration>' . "
");
            }
            if (!file_exists(self::$cache_dir . '.htaccess')) {
                $htaccess = "# Deny direct web access to cached pages. Served by PHP only.\n"
                    . "<IfModule mod_authz_core.c>\n"
                    . "    Require all denied\n"
                    . "</IfModule>\n"
                    . "<IfModule !mod_authz_core.c>\n"
                    . "    Order deny,allow\n"
                    . "    Deny from all\n"
                    . "</IfModule>\n";
                @file_put_contents(self::$cache_dir . '.htaccess', $htaccess);
            }
        }
        return self::$cache_dir;
    }

    public static function get_cache_key() {
        $host = sanitize_text_field($GLOBALS['mwpas_input']['server']['HTTP_HOST'] ?? 'localhost');
        // The query string is dropped: every ?utm_source=... variant used to
        // become its own file, so bots could fill the disk. Only the parameters
        // in the allowlist below are kept, because they change the page.
        $uri = (string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        if ($uri === '') {
            $uri = '/';
        }
        $allowed_query = [];
        $query = (string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '/', PHP_URL_QUERY);
        if ($query !== '') {
            parse_str($query, $params);
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
            $keep = (array) apply_filters('mwpas_cache_query_allowlist', ['p', 'page_id', 'paged', 's', 'cat', 'tag', 'lang']);
            foreach ((array) $keep as $param) {
                if (isset($params[$param]) && is_scalar($params[$param])) {
                    $allowed_query[$param] = sanitize_text_field((string) $params[$param]);
                }
            }
        }
        if (!empty($allowed_query)) {
            ksort($allowed_query);
            $uri .= '?' . http_build_query($allowed_query);
        }
        $is_ssl = is_ssl() ? 'https' : 'http';
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);
        // Pages rendered for a specific logged-in user must never be served to
        // anyone else, so the user identity is part of the cache key.
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $mobile_suffix = (string) apply_filters('mwpas_cache_key_mobile_suffix', '');
        $user_suffix = is_user_logged_in() ? '_u' . get_current_user_id() : '_guest';
        // Cache files live under uploads/, and on web servers that ignore
        // .htaccess (Nginx) the only thing protecting a cached page is its file
        // name. A salted HMAC keeps those names unguessable, so cached HTML for
        // a logged-in user cannot be fetched by hashing a known URL.
        $salt = function_exists('wp_salt') ? wp_salt('auth') : (defined('AUTH_KEY') ? AUTH_KEY : 'mwp-page-cache');
        return substr(hash_hmac('sha256', $is_ssl . '://' . $host . $uri . $mobile_suffix . $user_suffix, $salt), 0, 32);
    }

    public static function is_cacheable() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);

        if (empty($caching['enablePageCache'])) return false;
        if (is_admin()) return false;
        if (!isset($GLOBALS['mwpas_input']['server']['REQUEST_METHOD']) || $GLOBALS['mwpas_input']['server']['REQUEST_METHOD'] !== 'GET') return false;
        if (defined('DOING_CRON') && DOING_CRON) return false;
        if (defined('DOING_AJAX') && DOING_AJAX) return false;
        if (defined('REST_REQUEST') && REST_REQUEST) return false;
        if (defined('XMLRPC_REQUEST') && XMLRPC_REQUEST) return false;

        // Password-protected and preview requests are always private.
        if (function_exists('post_password_required') && post_password_required()) return false;
        if (function_exists('is_preview') && is_preview()) return false;

        // WordPress personalization cookies make a response user-specific.
        if (!empty($_COOKIE['wp-postpass_' . COOKIEHASH])) return false;
        if (!empty($_COOKIE['comment_author_' . COOKIEHASH])) return false;

        // Bypass for logged in
        if (!empty($caching['bypassForLoggedIn']) && is_user_logged_in()) {
            return false;
        }

        // Bypass for WooCommerce
        if (!empty($caching['bypassForWooCommerce']) && function_exists('is_woocommerce')) {
            if (is_cart() || is_checkout() || is_account_page()) {
                return false;
            }
            if (is_user_logged_in() && function_exists('WC') && WC()->cart && !WC()->cart->is_empty()) {
                return false;
            }
        }

        // URL path exclusions. Entries accept a wildcard (/cart/*, /checkout/*),
        // which a literal strpos() could never match: an asterisk never occurs in
        // a URI, so no exclusion ever worked before.
        $path = (string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        $excluded = (array) ($caching['excludedUrls'] ?? []);
        foreach ($excluded as $exc) {
            $exc = trim((string) $exc);
            if ($exc === '') continue;
            $regex = '#^' . str_replace('\*', '.*', preg_quote($exc, '#')) . '#i';
            if (preg_match($regex, $path)) {
                return false;
            }
        }

        // A plugin that renders a private or visitor-specific response marks it
        // with DONOTCACHEPAGE. WooCommerce, forms and membership plugins do this.
        if (defined('DONOTCACHEPAGE') && DONOTCACHEPAGE) {
            return false;
        }

        // A guest cart or session must never be stored and shown to the next
        // visitor, and neither may a page rendered with that guest's form nonce.
        foreach (array_keys((array) $_COOKIE) as $cookie_name) {
            if (strpos($cookie_name, 'woocommerce_items_in_cart') === 0
                || strpos($cookie_name, 'woocommerce_cart_hash') === 0
                || strpos($cookie_name, 'woocommerce_recently_viewed') === 0
                || strpos($cookie_name, 'wp_woocommerce_session_') === 0) {
                return false;
            }
        }

        if (is_search() || is_404() || is_feed() || is_trackback()) {
            return false;
        }

        return true;
    }

    private static function maintenance_mode_active() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        return !empty($config['maintenance']['enabled']);
    }

    public static function handle_page_cache_read() {
        // Maintenance mode renders at template_redirect priority 2, i.e. after
        // this handler. Serving a cached page here would hide maintenance mode
        // for every visitor while the cache entry is fresh.
        if (self::maintenance_mode_active()) return;
        if (!self::is_cacheable()) return;

        $dir = self::get_cache_dir();
        if ($dir === '') return;
        $key = self::get_cache_key();
        $file = $dir . $key . '.html';

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);
        // Capped at 12 hours: a cached page can carry a form nonce, and a nonce
        // stops validating after two 12-hour ticks. A longer TTL would serve a
        // page whose nonce is already invalid.
        $ttl_seconds = max(3600, min(12, intval($caching['cacheTtlHours'] ?? 12)) * 3600);

        if (file_exists($file)) {
            $mtime = @filemtime($file);
            if ($mtime && (time() - $mtime) < $ttl_seconds) {
                $accept = $GLOBALS['mwpas_input']['server']['HTTP_ACCEPT_ENCODING'] ?? '';
                header('X-MWP-Cache: HIT (Disk)');
                header('X-Powered-By: GoPixel Admin Studio Acceleration Suite');
                header('Content-Type: text/html; charset=UTF-8');
                // Responses vary by encoding and by personalization cookies.
                header('Vary: Accept-Encoding, Cookie');
                if (!empty($caching['enableBrotli']) && strpos($accept, 'br') !== false && file_exists($file . '.br')) {
                    header('Content-Encoding: br');
                    // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_readfile -- serving the cached file is the point of the page cache; WP_Filesystem cannot stream it.
                    @readfile($file . '.br');
                } elseif (!empty($caching['enableGzip']) && strpos($accept, 'gzip') !== false && file_exists($file . '.gz')) {
                    header('Content-Encoding: gzip');
                    // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_readfile -- serving the cached file is the point of the page cache; WP_Filesystem cannot stream it.
                    @readfile($file . '.gz');
                } else {
                    // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_readfile -- serving the cached file is the point of the page cache; WP_Filesystem cannot stream it.
                    @readfile($file);
                }
                exit;
            }
        }
    }

    public static function handle_page_cache_capture() {
        if (!self::is_cacheable()) return;
        if (self::maintenance_mode_active()) return;
        if (self::$is_capturing) return;
        if (!function_exists('wp_start_template_enhancement_output_buffer')) return;
        self::$is_capturing = true;
        // Since WordPress 6.9 the front end buffers the whole template for
        // enhancement. The cached file is written from that buffer, so this
        // plugin never starts one of its own.
        add_filter('wp_should_output_buffer_template_for_enhancement', '__return_true');
        add_filter('wp_template_enhancement_output_buffer', [__CLASS__, 'save_cache_buffer'], 999);
    }

    public static function save_cache_buffer($buffer, $original = '') {
        // Check again here: forms, membership plugins and shortcodes set
        // DONOTCACHEPAGE while the page is built, which is after the
        // template_redirect check in is_cacheable() has already passed.
        if (defined('DONOTCACHEPAGE') && DONOTCACHEPAGE) {
            return $buffer;
        }

        if (empty($buffer) || strlen($buffer) < 250) {
            return $buffer;
        }

        if (http_response_code() >= 400) {
            return $buffer;
        }

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);

        $dir = self::get_cache_dir();
        if ($dir === '') return $buffer;
        $key = self::get_cache_key();
        $file = $dir . $key . '.html';

        $stamp = "<!-- Cached by GoPixel Admin Studio Caching Suite on " . gmdate('Y-m-d H:i:s') . " GMT (MISS - Generated) -->\n";
        $cached_content = $buffer . "\n" . $stamp;

        @file_put_contents($file, $cached_content, LOCK_EX);

        if (!empty($caching['enableGzip']) && function_exists('gzencode')) {
            @file_put_contents($file . '.gz', gzencode($cached_content, 9), LOCK_EX);
        }

        if (!empty($caching['enableBrotli']) && function_exists('brotli_compress')) {
            @file_put_contents($file . '.br', brotli_compress($cached_content, 5, BROTLI_TEXT), LOCK_EX);
        }

        return $cached_content;
    }

    public static function send_cache_headers() {
        if (is_admin()) return;
        if (headers_sent()) return;
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);

        // Public caching headers are only safe for responses that this plugin
        // would itself cache. Everything else (logged-in users, WooCommerce
        // cart/checkout, password-protected posts, previews) must stay private
        // so shared caches and CDNs never store user-specific HTML.
        if (!self::is_cacheable()) {
            if (is_user_logged_in() || (function_exists('is_woocommerce') && (is_cart() || is_checkout() || is_account_page()))) {
                header('Cache-Control: private, no-cache, no-store, must-revalidate');
                header('Pragma: no-cache');
            }
            return;
        }

        // LiteSpeed headers, Cloudflare and Varnish purge are sent by the Pro
        // add-on, which owns those settings.
        // Cached responses are keyed per visitor identity and per encoding, so
        // every shared cache must vary on both.
        header('Vary: Accept-Encoding, Cookie');

        // Browser Caching & Expiration Headers
        if (!empty($caching['enableBrowserCache'])) {
            $days = max(1, intval($caching['browserCacheExpiresDays'] ?? 1));
            $seconds = $days * 86400;
            // A copy stored by a browser can never be purged from the server, so
            // it must not outlive the page cache entry it was generated from.
            if (!empty($caching['enablePageCache'])) {
                $seconds = min($seconds, max(3600, intval($caching['cacheTtlHours'] ?? 12) * 3600));
            }
            header('Cache-Control: public, max-age=' . $seconds . ', stale-while-revalidate=600');
            header('Expires: ' . gmdate('D, d M Y H:i:s', time() + $seconds) . ' GMT');
        }
    }

    /** Purges the cached pages of a post when a comment on it is approved. */
    public static function on_comment_saved($comment_id, $approved = 1, $comment = null) {
        if ((int) $approved !== 1) {
            return;
        }
        $comment = $comment instanceof WP_Comment ? $comment : get_comment($comment_id);
        if ($comment) {
            self::purge_post_cache((int) $comment->comment_post_ID);
        }
    }

    public static function on_comment_status($comment_id, $status) {
        if ($status !== 'approve') {
            return;
        }
        $comment = get_comment($comment_id);
        if ($comment) {
            self::purge_post_cache((int) $comment->comment_post_ID);
        }
    }

    public static function on_post_update($post_id, $post) {
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
        if (wp_is_post_revision($post_id)) return;
        // A content save purges the page cache only. Flushing the object cache
        // and every CDN edge on each save made a 50-item drag-and-drop reorder
        // trigger 50 full purges.
        self::purge_post_cache($post_id);
    }

    /**
     * Deletes the cached HTML for one post's permalink, plus every archive that
     * lists it. Other pages stay cached.
     */
    public static function purge_post_cache($post_id) {
        $dir = self::get_cache_dir_path();
        if (!is_dir($dir)) return;

        $urls = [home_url('/')];
        $permalink = get_permalink($post_id);
        if (is_string($permalink) && $permalink !== '') {
            $urls[] = $permalink;
        }
        $post_type = get_post_type($post_id);
        if ($post_type && $post_type !== 'post' && $post_type !== 'page') {
            $archive = get_post_type_archive_link($post_type);
            if (is_string($archive) && $archive !== '') {
                $urls[] = $archive;
            }
        }

        // Category, tag and author archives also list the post.
        foreach (['category', 'post_tag'] as $taxonomy) {
            $terms = get_the_terms($post_id, $taxonomy);
            if (is_array($terms)) {
                foreach ($terms as $term) {
                    $link = get_term_link($term);
                    if (is_string($link) && $link !== '') {
                        $urls[] = $link;
                    }
                }
            }
        }
        $post_object = get_post($post_id);
        if ($post_object) {
            $author_link = get_author_posts_url((int) $post_object->post_author);
            if (is_string($author_link) && $author_link !== '') {
                $urls[] = $author_link;
            }
        }
        // Page 2 and later of the blog index are separate cached pages.
        if ($post_type === 'post') {
            for ($page = 2; $page <= 10; $page++) {
                $urls[] = home_url('/page/' . $page . '/');
            }
        }

        self::purge_urls($urls);
    }

    /**
     * Purges the cached HTML for one or more URLs.
     */
    public static function purge_urls($urls) {
        $dir = self::get_cache_dir_path();
        if (!is_dir($dir)) return;

        $salt = function_exists('wp_salt') ? wp_salt('auth') : (defined('AUTH_KEY') ? AUTH_KEY : 'mwp-page-cache');
        $host = sanitize_text_field($GLOBALS['mwpas_input']['server']['HTTP_HOST'] ?? '');
        if ($host === '') {
            $host = (string) wp_parse_url(home_url('/'), PHP_URL_HOST);
        }
        $scheme = is_ssl() ? 'https' : 'http';
        $mobile_suffixes = ['', '_mobile'];
        $user_suffixes = ['_guest'];
        if (is_user_logged_in()) {
            $user_suffixes[] = '_u' . get_current_user_id();
        }
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $keep_params = (array) apply_filters('mwpas_cache_query_allowlist', ['p', 'page_id', 'paged', 's', 'cat', 'tag', 'lang']);

        foreach ($urls as $url) {
            $path = (string) wp_parse_url($url, PHP_URL_PATH);
            if ($path === '') {
                $path = '/';
            }
            $allowed_query = [];
            $query = (string) wp_parse_url($url, PHP_URL_QUERY);
            if ($query !== '') {
                parse_str($query, $params);
                foreach ($keep_params as $param) {
                    if (isset($params[$param]) && is_scalar($params[$param])) {
                        $allowed_query[$param] = sanitize_text_field((string) $params[$param]);
                    }
                }
            }
            if (!empty($allowed_query)) {
                ksort($allowed_query);
                $path .= '?' . http_build_query($allowed_query);
            }
            foreach ($mobile_suffixes as $mobile) {
                foreach ($user_suffixes as $user) {
                    $key = substr(hash_hmac('sha256', $scheme . '://' . $host . $path . $mobile . $user, $salt), 0, 32);
                    foreach (['.html', '.html.gz', '.html.br'] as $ext) {
                        $file = $dir . $key . $ext;
                        if (file_exists($file)) {
                            wp_delete_file($file);
                        }
                    }
                }
            }
        }
    }

    /**
     * Purges the cached HTML of a post's previous permalink after a slug change.
     */
    public static function purge_old_permalink($post_id, $post_after, $post_before) {
        if (!($post_before instanceof WP_Post) || !($post_after instanceof WP_Post)) return;
        if ($post_before->post_name === $post_after->post_name) return;
        if ($post_after->post_status !== 'publish') return;
        $old_permalink = get_permalink($post_before);
        if (is_string($old_permalink) && $old_permalink !== '') {
            self::purge_urls([$old_permalink]);
        }
    }

    public static function purge_all_cache() {
        // This flushes the free plugin's own files only. The Pro add-on sends
        // the LiteSpeed, Cloudflare and Varnish purge from its own screen.
        // Purge Local Static HTML files. Never create the cache directory
        // just to purge it when page caching is disabled.
        $dir = self::get_cache_dir_path();
        if (is_dir($dir)) {
            $files = @glob($dir . '*');
            if (is_array($files)) {
                foreach ($files as $f) {
                    if (is_file($f) && (substr($f, -5) === '.html' || substr($f, -8) === '.html.gz' || substr($f, -3) === '.br')) {
                        wp_delete_file($f);
                    }
                }
            }
        }

    }

    public static function is_object_cache_dropin_installed() {
        return file_exists(WP_CONTENT_DIR . '/object-cache.php');
    }

    public static function is_object_cache_active() {
        return (function_exists('wp_using_ext_object_cache') && wp_using_ext_object_cache()) || self::is_object_cache_dropin_installed();
    }

    public static function on_deactivation() {
        // The cleanup cron only runs while page caching is on, but remove it
        // on deactivation so it never runs with the plugin inactive.
        if (function_exists('wp_unschedule_hook')) {
            wp_unschedule_hook('mwpas_cache_cleanup');
        }

        // A drop-in written by 1.6.x or earlier loads on every request, so it
        // must not outlive the plugin. The Pro add-on owns the drop-in now, so
        // leave it alone while the add-on is active.
        if (class_exists('Mwpasp_Object_Cache') || defined('MWPASP_PLUGIN_DIR')) {
            return;
        }

        $dropin = WP_CONTENT_DIR . '/object-cache.php';
        if (!file_exists($dropin)) {
            return;
        }
        $code = file_get_contents($dropin);
        if (!is_string($code)) {
            return;
        }
        // Only this plugin's own files, under the current or the old marker.
        // A drop-in from another plugin is never touched.
        $markers = [
            'GoPixel Admin Studio Persistent Object Cache Drop-in',
            'GoPixel ' . 'WP Admin Studio Persistent Object Cache Drop-in',
        ];
        foreach ($markers as $marker) {
            if (strpos($code, $marker) !== false) {
                wp_delete_file($dropin);
                // The credentials file belongs to the same feature. Only remove
                // it when it carries our marker, never a file from another plugin.
                $config_file = WP_CONTENT_DIR . '/mwp-object-cache-config.php';
                if (file_exists($config_file)) {
                    $config_code = @file_get_contents($config_file);
                    if (is_string($config_code) && strpos($config_code, 'GoPixel') !== false) {
                        wp_delete_file($config_file);
                    }
                }
                break;
            }
        }
    }

}
