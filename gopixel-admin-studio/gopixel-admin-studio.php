<?php
/**
 * Plugin Name:       GoPixel Admin Studio
 * Plugin URI:        https://github.com/GoPixel-Web/gopixel-admin-studio
 * Description:       A glassmorphism admin theme with visual custom post types, custom field groups, login and security hardening, a code snippets manager, page caching and white label controls.
 * Version:           1.8.14
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            GoPixel
 * Author URI:        https://gopixel.in
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       gopixel-admin-studio
 * Tags:              admin theme, glassmorphism, custom post types, acf alternative, security, login customizer, bloat cleaner, cache, dark mode, redis, code snippets, white label
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

// Core Cache Fallback Polyfills: Guarantees zero fatal errors during WordPress shutdown
// even if an incomplete third-party or legacy drop-in exists at wp-content/object-cache.php
if (!function_exists('wp_cache_close')) {
    // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
    function wp_cache_close() {
        global $wp_object_cache;
        if (is_object($wp_object_cache) && method_exists($wp_object_cache, 'close')) {
            return $wp_object_cache->close();
        }
        return true;
    }
}
if (!function_exists('wp_cache_switch_to_blog')) {
    // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
    function wp_cache_switch_to_blog($blog_id) {
        global $wp_object_cache;
        if (is_object($wp_object_cache) && method_exists($wp_object_cache, 'switch_to_blog')) {
            return $wp_object_cache->switch_to_blog($blog_id);
        }
        return true;
    }
}
if (!function_exists('wp_cache_reset')) {
    // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
    function wp_cache_reset() {
        global $wp_object_cache;
        if (is_object($wp_object_cache) && method_exists($wp_object_cache, 'reset')) {
            return $wp_object_cache->reset();
        }
        return true;
    }
}
if (!function_exists('wp_cache_supports')) {
    // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
    function wp_cache_supports($feature) {
        global $wp_object_cache;
        if (is_object($wp_object_cache) && method_exists($wp_object_cache, 'supports')) {
            return $wp_object_cache->supports($feature);
        }
        return false;
    }
}

define('MWPAS_VERSION', '1.8.14');
define('MWPAS_PLUGIN_FILE', __FILE__);
define('MWPAS_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('MWPAS_PLUGIN_URL', plugin_dir_url(__FILE__));

// WordPress adds slashes to every superglobal on input. Unslash the request
// data once here and give the handlers plain copies, so a saved value keeps
// exactly the characters the user typed.
if (!isset($GLOBALS['mwpas_input'])) {
    // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- request copy for the whole plugin.
    $GLOBALS['mwpas_input'] = [
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- one normalized copy of the request; every handler verifies its own nonce.
        'get'     => wp_unslash($_GET),
        // phpcs:ignore WordPress.Security.NonceVerification.Missing -- one normalized copy of the request; every handler verifies its own nonce.
        'post'    => wp_unslash($_POST),
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- one normalized copy of the request; every handler verifies its own nonce.
        'request' => wp_unslash($_REQUEST),
        'server'  => wp_unslash($_SERVER),
    ];
}

// Safely require module classes
// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- bootstrap file list.
$mwpas_modules = [
    'class-admin-theme.php',
    'class-cpt-fields.php',
    'class-security.php',
    'class-optimizer.php',
    'class-caching.php',
    'class-snippets.php',
    'class-maintenance-redirects.php',
    'class-utilities.php',
];

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- bootstrap loop.
foreach ($mwpas_modules as $file) {
    // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- bootstrap loop.
    $filepath = MWPAS_PLUGIN_DIR . 'includes/' . $file;
    if (file_exists($filepath)) {
        require_once $filepath;
    }
}

final class Modern_WP_Admin_Studio {
    private static $instance = null;

    public static function instance() {
        if (is_null(self::$instance)) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    /**
     * Prints a page script through the core helper: WordPress builds the
     * script tag, the plugin never echoes one by hand.
     */
    public static function print_inline_script($id, $code) {
        if (!is_string($code) || trim($code) === '') return;
        wp_print_inline_script_tag($code, ['id' => sanitize_html_class($id)]);
    }

    public static function get_default_config() {
        static $defaults = null;
        if ($defaults === null) {
            $defaults = json_decode('{"theme":{"enabled":true,"mode":"dark","preset":"cyber-violet","primaryColor":"#8b5cf6","accentColor":"#ec4899","glassBlur":14,"glassOpacity":0.75,"borderOpacity":0.15,"sidebarWidth":260,"isCollapsed":false,"adminLogoUrl":"","adminLogoPosition":"menu-top","customFooterLeft":"Crafted with GoPixel Admin Studio & Toolkit • Supercharged WordPress","customFooterRight":"v1.8.14 Engine • High Performance","enableVibrantGlows":true,"hideWpLogo":false,"hideUpdatesCount":false,"hideCommentsIcon":false,"hideNewContentMenu":false,"hideHowdyGreeting":true,"hideScreenOptions":false,"hideHelpTab":true,"hideAdminBarFrontend":true,"hideAdminBarRoles":["subscriber","customer"],"hideAdminNoticesInDrawer":false,"activePluginsFirst":true,"mediaInfiniteScroll":true},"customBarItems":[],"postTypes":[],"taxonomies":[],"fieldGroups":[{"id":"fg-global-brand","title":"Global Brand Settings","locationPostTypes":[],"locationOptionsPages":["site-global-options"],"integrations":{"bricks":false,"breakdance":false,"oxygen":false,"elementor":false,"wpml":false,"translatePress":false},"fields":[{"id":"brand_name","name":"brand_name","label":"Brand / Company Name","type":"text","required":false,"defaultValue":"GoPixel Studio"},{"id":"brand_tagline","name":"brand_tagline","label":"Tagline","type":"text","instructions":"Short one-liner used in headers and footer areas.","required":false,"defaultValue":"Modern WordPress experiences"},{"id":"accent_color","name":"accent_color","label":"Primary Accent Color","type":"color","required":false,"defaultValue":"#8b5cf6"},{"id":"support_email","name":"support_email","label":"Support Email","type":"text","required":false,"defaultValue":"hello@example.com"},{"id":"footer_note","name":"footer_note","label":"Footer Note","type":"textarea","required":false,"defaultValue":"© 2026 GoPixel Studio — All rights reserved."}]},{"id":"fg-notice-banner","title":"Notice Banner Settings","locationPostTypes":[],"locationOptionsPages":["announcement-bar-settings"],"integrations":{"bricks":false,"breakdance":false,"oxygen":false,"elementor":false,"wpml":false,"translatePress":false},"fields":[{"id":"banner_message","name":"banner_message","label":"Banner Message","type":"text","required":false,"defaultValue":"Spring sale — 20% off all services this week!"},{"id":"banner_cta_label","name":"banner_cta_label","label":"CTA Button Label","type":"text","required":false,"defaultValue":"Book a call"},{"id":"banner_cta_url","name":"banner_cta_url","label":"CTA Button URL","type":"text","required":false,"defaultValue":"https://example.com/contact"},{"id":"banner_bg_color","name":"banner_bg_color","label":"Banner Background","type":"color","required":false,"defaultValue":"#8b5cf6"}]}],"optionsPages":[{"id":"opt-site-settings","menuTitle":"Global Site Options","pageTitle":"Global Website & Brand Settings","slug":"site-global-options","icon":"sliders","capability":"manage_options"},{"id":"opt-announcements","menuTitle":"Notice Banner","pageTitle":"Header Announcement & Alert Bar","slug":"announcement-bar-settings","icon":"bell","capability":"edit_posts"}],"menuRules":[],"whiteLabel":{"enabled":false,"brandName":"","brandUrl":"","brandLogoUrl":"","adminBarLogo":"keep","removeWpBarItems":false,"replaceFooter":false,"footerText":"","hideWpVersion":false,"replaceAdminTitles":false,"replaceWpStrings":false,"replaceLoginBranding":false,"removeLoginBackLink":false,"removeLoginLanguageSwitcher":false,"hideDashboardNews":false,"hideDashboardAtAGlance":false,"removeWelcomePanel":false,"removeUpdateUi":false,"replaceEmailFromName":false,"emailFromName":"","renameStudio":false,"studioName":""},"firewall":{"enabled":false,"mode":"block","countries":[],"message":"Access from your region is not permitted.","useCloudflareHeader":false,"lookupApi":false},"snippets":[],"customAdminCss":"","customFrontendCss":"","customHeadCode":"","customBodyCode":"","customFooterCode":"","customBodyClass":"","adsTxt":"","appAdsTxt":"","robotsTxt":"","redirects":[],"security":{"limitLoginAttempts":false,"maxAttempts":5,"lockoutMinutes":30,"passwordPolicy":{"enabled":false,"minLength":12,"requireUppercase":true,"requireLowercase":true,"requireNumbers":true,"requireSpecialChars":true},"obfuscateAuthorSlugs":false,"obfuscateEmailAddresses":false,"disableXmlRpc":false},"login":{"changeLoginUrl":false,"loginSlug":"admin-portal","loginRedirect404":false,"wooCommerceCompat":true,"loginIdType":"both","useSiteIdentity":true,"customLogoUrl":"","logoPosition":"center","logoWidth":180,"logoHeight":60,"logoUrl":"","enableCustomHtml":false,"customHtmlContent":"","customHtmlPosition":"above-form","backgroundType":"glass","backgroundColor":"#0f172a","backgroundImageUrl":"","dynamicLoginMenuItem":true,"loginMenuText":"Sign In","logoutMenuText":"Sign Out","showRegistrationColumn":true,"showLastLoginColumn":true,"roleRedirects":[],"disabledUserIds":[]},"optimizer":{"disableGutenberg":false,"disableGutenbergPostTypes":[],"disableBlockAssetsFrontend":false,"disableComments":false,"disableCommentsPostTypes":[],"disableRestApiNonAuth":false,"disableFeeds":false,"disableEmbeds":false,"disableAllUpdates":false,"disableAuthorArchives":false,"disableGeneratorMeta":false,"disableVersionNumber":false,"disableWlwManifest":false,"disableRsdLink":false,"disableShortlink":false,"disableDashiconsFrontend":false,"disableEmojis":false,"disableJqueryMigrate":false,"disableBlockWidgetsScreen":false,"disableNativeLazyLoad":false,"disableApplicationPasswords":false,"disableSiteAdminEmailVerification":false,"disableEmailOnPasswordChange":false,"disableFileEditor":false},"caching":{"enablePageCache":false,"cacheTtlHours":12,"cacheMobileSeparately":true,"preloadCache":false,"bypassForLoggedIn":true,"bypassForWooCommerce":true,"excludedUrls":["/cart/*","/checkout/*","/my-account/*","/wp-admin/*","/wp-login.php"],"enableGzip":true,"enableBrotli":true,"enableBrowserCache":true,"browserCacheExpiresDays":1,"enableObjectCache":false,"objectCacheEngine":"redis","objectCacheDropinInstalled":false,"objectCacheNonPersistentGroups":["comment","counts","plugins","themes","userlogins"],"objectCacheTtl":86400,"objectCacheStrictSiteHealth":true,"enableRedis":false,"redisHost":"127.0.0.1","redisPort":6379,"redisPassword":"","redisDatabase":0,"redisTimeout":1,"redisCachePrefix":"mwp_","enableLiteSpeed":false,"litespeedPurgeOnUpdate":true,"litespeedEsi":false,"litespeedVaryMobile":true,"enableMemcached":false,"memcachedHost":"127.0.0.1","memcachedPort":11211,"enableCloudflare":false,"cloudflareZoneId":"","cloudflareApiToken":"","enableVarnish":false,"varnishServerIp":"127.0.0.1","varnishPort":6081,"showPurgeInAdminBar":true,"purgeOnPostUpdate":true,"purgeOnComment":false},"maintenance":{"enabled":false,"pageTitle":"Maintenance Mode • Upgrading Engine","browserTabTitle":"We Will Be Right Back","heading":"Under Scheduled Maintenance","content":"We are currently performing scheduled system updates to enhance performance and security. We will be back online shortly!","bgType":"glass-pattern","bgColor":"#0b0f19","bgImageUrl":"","excludedUrls":["/api/*","/wp-json/*","/webhook/*"],"bypassRoles":["administrator"]},"utilities":{"enableSvgUpload":false,"svgAllowedRoles":["administrator","editor"],"enableAvifUpload":true,"enableContentDuplication":true,"enableDragDropOrder":true,"enableNavMenuDuplicator":true,"redirect404ToHome":false,"redirect404CustomUrl":"/","showSystemSummary":true,"searchEnginesWarning":true,"disabledDashboardWidgets":[]}}', true) ?: [];
        }
        return $defaults;
    }

    public static function get_config() {
        $saved = get_option('modern_wp_admin_config', null);
        $defaults = self::get_default_config();
        if (!is_array($saved)) {
            return $defaults;
        }
        $merged = array_replace_recursive($defaults, $saved);

        // Crucial: Collection / list arrays must be replaced entirely by user's saved choices,
        // rather than merged by numeric index via array_replace_recursive (which causes deleted CPTs and items to reappear).
        $list_keys = ['postTypes', 'taxonomies', 'fieldGroups', 'optionsPages', 'snippets', 'redirects', 'customBarItems', 'menuRules'];
        foreach ($list_keys as $lkey) {
            if (array_key_exists($lkey, $saved)) {
                $merged[$lkey] = is_array($saved[$lkey]) ? array_values($saved[$lkey]) : [];
            }
        }

        // An older build could save a page-cache TTL above 12 hours. Cap it on
        // read, so the screen and the cache writer both stay in the 1-12 range.
        if (isset($merged['caching']) && is_array($merged['caching'])) {
            $ttl = isset($merged['caching']['cacheTtlHours']) ? (int) $merged['caching']['cacheTtlHours'] : 12;
            $merged['caching']['cacheTtlHours'] = max(1, min(12, $ttl));
        }

        return $merged;
    }

    /**
     * Validates the custom login slug before it is stored.
     *
     * WordPress routes a number of structural paths itself (wp-admin, wp-json,
     * feeds, wp-login.php) and the login screen is served from init priority 1,
     * so a slug like "wp-admin" would shadow the dashboard and lock the
     * administrator out. Reserved names fall back to the default slug.
     */
    public static function sanitize_login_slug($raw) {
        $slug = sanitize_title((string) $raw);
        if ($slug === '') {
            return 'admin-portal';
        }
        $reserved = [
            'admin', 'login', 'logout', 'wp-admin', 'wp-login', 'wp-content',
            'wp-includes', 'wp-json', 'wp-cron', 'wp-signup', 'wp-activate',
            'xmlrpc', 'feed', 'rss', 'rss2', 'atom', 'comments', 'search',
            'author', 'category', 'tag', 'trackback', 'embed',
            'gopixel-admin-studio',
        ];
        if (in_array($slug, $reserved, true)) {
            return 'admin-portal';
        }
        return $slug;
    }

    private function __construct() {
        if (class_exists('Modern_WP_Admin_Theme')) Modern_WP_Admin_Theme::init();
        if (class_exists('Modern_WP_CPT_Fields')) Modern_WP_CPT_Fields::init();
        if (class_exists('Modern_WP_Security')) Modern_WP_Security::init();
        if (class_exists('Modern_WP_Optimizer')) Modern_WP_Optimizer::init();
        if (class_exists('Modern_WP_Caching')) Modern_WP_Caching::init();
        if (class_exists('Modern_WP_Snippets')) Modern_WP_Snippets::init();
        if (class_exists('Modern_WP_Maintenance_Redirects')) Modern_WP_Maintenance_Redirects::init();
        if (class_exists('Modern_WP_Utilities')) Modern_WP_Utilities::init();

        add_action('init', [$this, 'maybe_flush_rewrite_rules'], 999);
        add_action('admin_menu', [$this, 'register_admin_pages'], 9);
        add_action('admin_init', [$this, 'handle_settings_save']);
        add_action('in_admin_footer', [$this, 'close_studio_wrap']);
        add_action('admin_notices', [$this, 'pro_moved_admin_notice']);
        add_action('admin_post_mwp_dismiss_pro_moved', [$this, 'dismiss_pro_moved_notice']);
    }

    public function close_studio_wrap() {
        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        if ($screen && strpos((string) $screen->id, 'gopixel-admin-studio') !== false) {
            echo '</div>';
        }
    }

    /**
     * True while the Pro add-on is active. The add-on keeps its own constants
     * and classes, so either one is enough.
     */
    public static function is_pro_addon_active() {
        return defined('MWPASP_PLUGIN_DIR') || class_exists('Mwpasp_Object_Cache');
    }

    /**
     * One-time notice about saved PHP snippets and advanced redirect rules that
     * moved to the Pro add-on: without it they stop quietly on update.
     */
    public function pro_moved_admin_notice() {
        if (!current_user_can('manage_options')) return;
        if (get_option('mwp_pro_moved_notice_dismissed')) return;
        if (self::is_pro_addon_active()) return;

        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        if (!$screen || strpos((string) $screen->id, 'gopixel-admin-studio') === false) return;

        $config = self::get_config();

        $php_snippets = 0;
        foreach ((array) ($config['snippets'] ?? []) as $snippet) {
            if (is_array($snippet) && !empty($snippet['enabled']) && ($snippet['type'] ?? '') === 'php') {
                $php_snippets++;
            }
        }

        $advanced_rules = 0;
        foreach ((array) ($config['redirects'] ?? []) as $rule) {
            if (!is_array($rule) || empty($rule['enabled'])) continue;
            if (!empty($rule['isRegex']) || !empty($rule['isWildcard']) || intval($rule['statusCode'] ?? 0) === 410) {
                $advanced_rules++;
            }
        }

        if ($php_snippets === 0 && $advanced_rules === 0) return;

        echo '<div class="notice notice-warning" style="margin:16px 20px 16px 0;"><p><strong>';
        esc_html_e('Some saved features now need the Pro add-on.', 'gopixel-admin-studio');
        echo '</strong> ';
        echo esc_html(sprintf(
            /* translators: 1: number of PHP snippets, 2: number of advanced redirect rules. */
            __('These are still saved but do not run in this plugin: PHP snippets (%1$s), redirect rules with a regex, a wildcard or a 410 status (%2$s). They need the Pro add-on.', 'gopixel-admin-studio'),
            (string) $php_snippets,
            (string) $advanced_rules
        ));
        echo ' <a href="' . esc_url(wp_nonce_url(admin_url('admin-post.php?action=mwp_dismiss_pro_moved'), 'mwp_dismiss_pro_moved')) . '">';
        esc_html_e('Dismiss this notice', 'gopixel-admin-studio');
        echo '</a></p></div>';
    }

    public function dismiss_pro_moved_notice() {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('You are not allowed to dismiss this notice.', 'gopixel-admin-studio'), '', ['response' => 403]);
        }
        check_admin_referer('mwp_dismiss_pro_moved');
        update_option('mwp_pro_moved_notice_dismissed', 1, false);
        wp_safe_redirect(wp_get_referer() ?: admin_url('admin.php?page=gopixel-admin-studio'));
        exit;
    }

    public function register_admin_pages() {
        // Main unified top-level Studio menu
        add_menu_page(
            __('GoPixel Admin Studio', 'gopixel-admin-studio'),
            __('GoPixel Studio', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio',
            [$this, 'render_dashboard_page'],
            'dashicons-superhero',
            2
        );

        // Submenus consolidated under Admin Studio - all features inside Studio!
        add_submenu_page(
            'gopixel-admin-studio',
            __('Dashboard & Status', 'gopixel-admin-studio'),
            __('Dashboard', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio',
            [$this, 'render_dashboard_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Theme & Appearance', 'gopixel-admin-studio'),
            __('Theme & Appearance', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-theme',
            [$this, 'render_theme_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Admin Bar & Shortcuts', 'gopixel-admin-studio'),
            __('Admin Bar Cleanup', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-admin-bar',
            [$this, 'render_admin_bar_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Admin Menu Visibility', 'gopixel-admin-studio'),
            __('Menu Visibility', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-menu-visibility',
            [$this, 'render_menu_visibility_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Custom Admin Footer', 'gopixel-admin-studio'),
            __('Custom Admin Footer', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-footer',
            [$this, 'render_footer_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('White Label', 'gopixel-admin-studio'),
            __('White Label', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-white-label',
            [$this, 'render_white_label_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Login Customizer', 'gopixel-admin-studio'),
            __('Login Customizer', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-login',
            [$this, 'render_login_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Custom Content & Fields', 'gopixel-admin-studio'),
            __('Content & Fields', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-cpt',
            [$this, 'render_cpt_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Security & Login Suite', 'gopixel-admin-studio'),
            __('Security & Login', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-security',
            [$this, 'render_security_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Country Firewall', 'gopixel-admin-studio'),
            __('Country Firewall', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-firewall',
            [$this, 'render_firewall_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Optimizer & Bloat Cleaner', 'gopixel-admin-studio'),
            __('Optimizer', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-optimizer',
            [$this, 'render_optimizer_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Caching & Acceleration', 'gopixel-admin-studio'),
            __('Caching & Performance', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-caching',
            [$this, 'render_caching_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Code Snippets & Scripts', 'gopixel-admin-studio'),
            __('Code Snippets', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-snippets',
            [$this, 'render_snippets_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Maintenance & Redirects', 'gopixel-admin-studio'),
            __('Maintenance & Redirects', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-maintenance',
            [$this, 'render_maintenance_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Utilities & Duplicator', 'gopixel-admin-studio'),
            __('Utilities & Tools', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-utilities',
            [$this, 'render_utilities_page']
        );

        add_submenu_page(
            'gopixel-admin-studio',
            __('Settings & Configuration Sync', 'gopixel-admin-studio'),
            __('Settings & Backup', 'gopixel-admin-studio'),
            'manage_options',
            'gopixel-admin-studio-settings',
            [$this, 'render_settings_page']
        );

        // The Pro add-on registers this same slug with its own screen. Skip
        // this page while the add-on is active, so the menu has one entry.
        if (!class_exists('Mwpasp_Pro')) {
            add_submenu_page(
                'gopixel-admin-studio',
                __('GoPixel Admin Studio Pro', 'gopixel-admin-studio'),
                __('GoPixel Pro', 'gopixel-admin-studio'),
                'manage_options',
                'gopixel-admin-studio-pro',
                [$this, 'render_pro_page']
            );
        }
    }

    public function handle_settings_save() {
        if (!current_user_can('manage_options')) {
            return;
        }

        if (!isset($GLOBALS['mwpas_input']['post']['mwp_studio_action'])) {
            return;
        }

        // check_admin_referer() stops the request itself when the nonce is bad.
        check_admin_referer('mwp_studio_settings_action', 'mwp_studio_nonce');


        $config = self::get_config();
        $action = sanitize_text_field($GLOBALS['mwpas_input']['post']['mwp_studio_action']);
        $updated = false;
        $needs_rewrite_flush = false;
        $mv_redirect_notice = null;
        $mv_redirect_notice_type = 'success';

        if ($action === 'save_dashboard_theme') {
            $enabled = !empty($GLOBALS['mwpas_input']['post']['theme_enabled']) ? 1 : 0;
            update_option('mwp_theme_enabled', $enabled);
            $config['theme']['enabled'] = (bool) $enabled;
            $updated = true;
        } elseif ($action === 'save_theme_appearance') {
            $enabled = !empty($GLOBALS['mwpas_input']['post']['theme_enabled']) ? 1 : 0;
            update_option('mwp_theme_enabled', $enabled);
            $config['theme']['enabled'] = (bool) $enabled;
            $config['theme']['mode'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_mode'] ?? 'dark') === 'light' ? 'light' : 'dark';
            $config['theme']['preset'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_preset'] ?? 'cyber-violet');
            $config['theme']['primaryColor'] = sanitize_hex_color($GLOBALS['mwpas_input']['post']['theme_primary_color'] ?? '#8b5cf6') ?: '#8b5cf6';
            $config['theme']['accentColor'] = sanitize_hex_color($GLOBALS['mwpas_input']['post']['theme_accent_color'] ?? '#ec4899') ?: '#ec4899';
            $config['theme']['glassBlur'] = absint($GLOBALS['mwpas_input']['post']['theme_glass_blur'] ?? 14);
            $config['theme']['glassOpacity'] = max(0.1, min(1.0, floatval($GLOBALS['mwpas_input']['post']['theme_glass_opacity'] ?? 0.75)));
            $config['theme']['sidebarWidth'] = absint($GLOBALS['mwpas_input']['post']['theme_sidebar_width'] ?? 260);
            $updated = true;
        } elseif ($action === 'save_admin_bar') {
            $config['theme']['hideWpLogo'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_wp_logo']);
            $config['theme']['hideUpdatesCount'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_updates_count']);
            $config['theme']['hideCommentsIcon'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_comments_icon']);
            $config['theme']['hideNewContentMenu'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_new_content_menu']);
            $config['theme']['hideScreenOptions'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_screen_options']);
            $config['theme']['hideHelpTab'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_help_tab']);
            $config['theme']['hideHowdyGreeting'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_howdy_greeting']);
            $config['theme']['hideAdminBarFrontend'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_admin_bar_frontend']);
            $config['theme']['activePluginsFirst'] = !empty($GLOBALS['mwpas_input']['post']['theme_active_plugins_first']);
            $updated = true;
        } elseif ($action === 'save_admin_footer') {
            $config['theme']['customFooterLeft'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_custom_footer_left'] ?? '');
            $config['theme']['customFooterRight'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_custom_footer_right'] ?? '');
            $updated = true;
        } elseif ($action === 'save_theme') {
            $enabled = !empty($GLOBALS['mwpas_input']['post']['theme_enabled']) ? 1 : 0;
            update_option('mwp_theme_enabled', $enabled);
            $config['theme']['enabled'] = (bool) $enabled;
            if (isset($GLOBALS['mwpas_input']['post']['theme_mode'])) $config['theme']['mode'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_mode']) === 'light' ? 'light' : 'dark';
            $config['theme']['preset'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_preset'] ?? 'cyber-violet');
            $config['theme']['primaryColor'] = sanitize_hex_color($GLOBALS['mwpas_input']['post']['theme_primary_color'] ?? '#8b5cf6') ?: '#8b5cf6';
            $config['theme']['accentColor'] = sanitize_hex_color($GLOBALS['mwpas_input']['post']['theme_accent_color'] ?? '#ec4899') ?: '#ec4899';
            $config['theme']['glassBlur'] = absint($GLOBALS['mwpas_input']['post']['theme_glass_blur'] ?? 14);
            $config['theme']['glassOpacity'] = max(0.1, min(1.0, floatval($GLOBALS['mwpas_input']['post']['theme_glass_opacity'] ?? 0.75)));
            $config['theme']['sidebarWidth'] = absint($GLOBALS['mwpas_input']['post']['theme_sidebar_width'] ?? 260);
            $config['theme']['hideWpLogo'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_wp_logo']);
            $config['theme']['hideUpdatesCount'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_updates_count']);
            $config['theme']['hideCommentsIcon'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_comments_icon']);
            $config['theme']['hideNewContentMenu'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_new_content_menu']);
            $config['theme']['hideScreenOptions'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_screen_options']);
            $config['theme']['hideHelpTab'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_help_tab']);
            $config['theme']['hideHowdyGreeting'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_howdy_greeting']);
            $config['theme']['hideAdminBarFrontend'] = !empty($GLOBALS['mwpas_input']['post']['theme_hide_admin_bar_frontend']);
            $config['theme']['activePluginsFirst'] = !empty($GLOBALS['mwpas_input']['post']['theme_active_plugins_first']);
            $config['theme']['customFooterLeft'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_custom_footer_left'] ?? '');
            $config['theme']['customFooterRight'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['theme_custom_footer_right'] ?? '');
            $updated = true;
        } elseif ($action === 'save_security') {
            $config['security']['limitLoginAttempts'] = !empty($GLOBALS['mwpas_input']['post']['sec_limit_login']);
            $config['security']['maxAttempts'] = max(1, absint($GLOBALS['mwpas_input']['post']['sec_max_attempts'] ?? 5));
            $config['security']['lockoutMinutes'] = max(1, absint($GLOBALS['mwpas_input']['post']['sec_lockout_minutes'] ?? 30));
            $config['security']['disableXmlRpc'] = !empty($GLOBALS['mwpas_input']['post']['sec_disable_xmlrpc']);
            $config['security']['obfuscateAuthorSlugs'] = !empty($GLOBALS['mwpas_input']['post']['sec_obfuscate_author']);
            $config['security']['obfuscateEmailAddresses'] = !empty($GLOBALS['mwpas_input']['post']['sec_obfuscate_email']);
            $config['security']['passwordPolicy']['enabled'] = !empty($GLOBALS['mwpas_input']['post']['sec_password_policy_enabled']);
            $config['security']['passwordPolicy']['minLength'] = max(6, absint($GLOBALS['mwpas_input']['post']['sec_password_min_length'] ?? 12));
            $config['security']['passwordPolicy']['requireUppercase'] = !empty($GLOBALS['mwpas_input']['post']['sec_password_require_upper']);
            $config['security']['passwordPolicy']['requireNumbers'] = !empty($GLOBALS['mwpas_input']['post']['sec_password_require_num']);
            $config['security']['passwordPolicy']['requireSpecialChars'] = !empty($GLOBALS['mwpas_input']['post']['sec_password_require_special']);
            $config['login']['changeLoginUrl'] = !empty($GLOBALS['mwpas_input']['post']['login_change_url']);
            $config['login']['loginSlug'] = self::sanitize_login_slug($GLOBALS['mwpas_input']['post']['login_slug'] ?? 'admin-portal');
            $config['login']['loginRedirect404'] = !empty($GLOBALS['mwpas_input']['post']['login_redirect_404']);
            $login_id_type = sanitize_key($GLOBALS['mwpas_input']['post']['login_id_type'] ?? 'both');
            $config['login']['loginIdType'] = in_array($login_id_type, ['both', 'username', 'email'], true) ? $login_id_type : 'both';
            $config['login']['customLogoUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['login_custom_logo_url'] ?? '');
            $login_logo_position = sanitize_key($GLOBALS['mwpas_input']['post']['login_logo_position'] ?? 'center');
            $config['login']['logoPosition'] = in_array($login_logo_position, ['left', 'center', 'right'], true) ? $login_logo_position : 'center';
            $config['login']['logoWidth'] = max(20, min(600, absint($GLOBALS['mwpas_input']['post']['login_logo_width'] ?? 180)));
            $config['login']['logoHeight'] = max(20, min(400, absint($GLOBALS['mwpas_input']['post']['login_logo_height'] ?? 60)));
            $config['login']['logoUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['login_logo_url'] ?? '');
            $config['login']['enableCustomHtml'] = !empty($GLOBALS['mwpas_input']['post']['login_enable_custom_html']);
            if (current_user_can('unfiltered_html')) {
                // Login HTML is administrator markup and is printed as saved.
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
                $config['login']['customHtmlContent'] = $GLOBALS['mwpas_input']['post']['login_custom_html_content'] ?? '';
            } else {
                $config['login']['customHtmlContent'] = wp_kses_post($GLOBALS['mwpas_input']['post']['login_custom_html_content'] ?? '');
            }
            $login_html_position = sanitize_key($GLOBALS['mwpas_input']['post']['login_custom_html_position'] ?? 'above-form');
            $config['login']['customHtmlPosition'] = in_array($login_html_position, ['above-form', 'below-form'], true) ? $login_html_position : 'above-form';
            $login_bg_type = sanitize_key($GLOBALS['mwpas_input']['post']['login_bg_type'] ?? 'glass');
            $config['login']['backgroundType'] = in_array($login_bg_type, ['glass', 'gradient', 'image', 'solid'], true) ? $login_bg_type : 'glass';
            $config['login']['backgroundImageUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['login_bg_image_url'] ?? '');
            $updated = true;
        } elseif ($action === 'save_login') {
            $config['login']['changeLoginUrl'] = !empty($GLOBALS['mwpas_input']['post']['login_change_url']);
            $config['login']['loginSlug'] = self::sanitize_login_slug($GLOBALS['mwpas_input']['post']['login_slug'] ?? 'admin-portal');
            $config['login']['loginRedirect404'] = !empty($GLOBALS['mwpas_input']['post']['login_redirect_404']);
            $login_id_type = sanitize_key($GLOBALS['mwpas_input']['post']['login_id_type'] ?? 'both');
            $config['login']['loginIdType'] = in_array($login_id_type, ['both', 'username', 'email'], true) ? $login_id_type : 'both';
            $config['login']['customLogoUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['login_custom_logo_url'] ?? '');
            $login_logo_position = sanitize_key($GLOBALS['mwpas_input']['post']['login_logo_position'] ?? 'center');
            $config['login']['logoPosition'] = in_array($login_logo_position, ['left', 'center', 'right'], true) ? $login_logo_position : 'center';
            $config['login']['logoWidth'] = max(20, min(600, absint($GLOBALS['mwpas_input']['post']['login_logo_width'] ?? 180)));
            $config['login']['logoHeight'] = max(20, min(400, absint($GLOBALS['mwpas_input']['post']['login_logo_height'] ?? 60)));
            $config['login']['logoUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['login_logo_url'] ?? '');
            $config['login']['enableCustomHtml'] = !empty($GLOBALS['mwpas_input']['post']['login_enable_custom_html']);
            if (current_user_can('unfiltered_html')) {
                // Login HTML is administrator markup and is printed as saved.
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
                $config['login']['customHtmlContent'] = $GLOBALS['mwpas_input']['post']['login_custom_html_content'] ?? '';
            } else {
                $config['login']['customHtmlContent'] = wp_kses_post($GLOBALS['mwpas_input']['post']['login_custom_html_content'] ?? '');
            }
            $login_html_position = sanitize_key($GLOBALS['mwpas_input']['post']['login_custom_html_position'] ?? 'above-form');
            $config['login']['customHtmlPosition'] = in_array($login_html_position, ['above-form', 'below-form'], true) ? $login_html_position : 'above-form';
            $login_bg_type = sanitize_key($GLOBALS['mwpas_input']['post']['login_bg_type'] ?? 'glass');
            $config['login']['backgroundType'] = in_array($login_bg_type, ['glass', 'gradient', 'image', 'solid'], true) ? $login_bg_type : 'glass';
            $config['login']['backgroundImageUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['login_bg_image_url'] ?? '');
            $updated = true;
        } elseif ($action === 'save_optimizer') {
            $config['optimizer']['disableGutenberg'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_gutenberg']);
            $config['optimizer']['disableBlockAssetsFrontend'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_block_assets_frontend']);
            $config['optimizer']['disableEmojis'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_emojis']);
            $config['optimizer']['disableFeeds'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_feeds']);
            $config['optimizer']['disableEmbeds'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_embeds']);
            $config['optimizer']['disableRestApiNonAuth'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_rest_non_auth']);
            $config['optimizer']['disableRsdLink'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_rsd']);
            $config['optimizer']['disableWlwManifest'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_wlw']);
            $config['optimizer']['disableShortlink'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_shortlink']);
            $config['optimizer']['disableGeneratorMeta'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_generator']);
            $config['optimizer']['disableVersionNumber'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_version']);
            $config['optimizer']['disableDashiconsFrontend'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_dashicons']);
            $config['optimizer']['disableJqueryMigrate'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_jquery_migrate']);
            $config['optimizer']['disableAuthorArchives'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_author_archives']);
            $config['optimizer']['disableComments'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_comments']);
            $config['optimizer']['disableFileEditor'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_file_editor']);
            $config['optimizer']['disableAllUpdates'] = !empty($GLOBALS['mwpas_input']['post']['opt_disable_all_updates']);
            $updated = true;
        } elseif ($action === 'save_maintenance') {
            $config['maintenance']['enabled'] = !empty($GLOBALS['mwpas_input']['post']['maint_enabled']);
            $config['maintenance']['heading'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['maint_heading'] ?? 'Under Scheduled Maintenance');
            $config['maintenance']['browserTabTitle'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['maint_browser_tab_title'] ?? 'We Will Be Right Back');
            $config['maintenance']['content'] = wp_kses_post($GLOBALS['mwpas_input']['post']['maint_content'] ?? '');
            $config['maintenance']['bgColor'] = sanitize_hex_color($GLOBALS['mwpas_input']['post']['maint_bg_color'] ?? '#0b0f19') ?: '#0b0f19';
            $requested_bg = sanitize_text_field($GLOBALS['mwpas_input']['post']['maint_bg_type'] ?? 'glass-pattern');
            $config['maintenance']['bgType'] = in_array($requested_bg, ['glass-pattern', 'aurora', 'deep-space'], true) ? $requested_bg : 'glass-pattern';
            $config['maintenance']['useExistingPageId'] = absint($GLOBALS['mwpas_input']['post']['maint_use_existing_page_id'] ?? ($config['maintenance']['useExistingPageId'] ?? 0));
            if (isset($GLOBALS['mwpas_input']['post']['maint_excluded_urls']) && is_string($GLOBALS['mwpas_input']['post']['maint_excluded_urls'])) {
                $lines = array_filter(array_map('trim', explode("
", sanitize_textarea_field($GLOBALS['mwpas_input']['post']['maint_excluded_urls']))));
                $config['maintenance']['excludedUrls'] = array_values($lines);
            }
            // Cached HTML would otherwise keep serving the normal site (or a
            // stale maintenance page) after this toggle.
            if (class_exists('Modern_WP_Caching')) {
                Modern_WP_Caching::purge_all_cache();
            }
            $updated = true;
        } elseif ($action === 'add_redirect') {
            $src = sanitize_text_field($GLOBALS['mwpas_input']['post']['new_redirect_source'] ?? '');
            $tgt = sanitize_text_field($GLOBALS['mwpas_input']['post']['new_redirect_target'] ?? '');
            $code = in_array(intval($GLOBALS['mwpas_input']['post']['new_redirect_code'] ?? 301), [301, 302, 307], true) ? intval($GLOBALS['mwpas_input']['post']['new_redirect_code']) : 301;
            if (!empty($src) && !empty($tgt)) {
                $config['redirects'][] = [
                    'id' => 'red-' . (function_exists('wp_generate_uuid4') ? wp_generate_uuid4() : uniqid('', true)),
                    'sourceUrl' => $src,
                    'targetUrl' => $tgt,
                    'statusCode' => $code,
                    'isRegex' => false,
                    'isWildcard' => false,
                    'enabled' => true,
                    'hits' => 0,
                ];
                $updated = true;
            }
        } elseif ($action === 'delete_redirect') {
            $del_id = sanitize_text_field($GLOBALS['mwpas_input']['post']['delete_redirect_id'] ?? '');
            if (!empty($del_id)) {
                $config['redirects'] = array_values(array_filter($config['redirects'] ?? [], function($r) use ($del_id) {
                    return ($r['id'] ?? '') !== $del_id;
                }));
                $updated = true;
            }
        } elseif ($action === 'apply_menu_item_toggles') {
            $toggler_mode_in = sanitize_key($GLOBALS['mwpas_input']['post']['toggler_mode'] ?? 'hide') === 'show' ? 'show' : 'hide';
            $toggler_roles_in = array_values(array_filter(array_map('sanitize_key', (array) ($GLOBALS['mwpas_input']['post']['toggler_roles'] ?? []))));
            if (empty($toggler_roles_in)) {
                add_settings_error('mwp_messages', 'mwp_message', __('Select at least one role before applying menu item toggles.', 'gopixel-admin-studio'), 'error');
            } else {
                sort($toggler_roles_in);
                $selected_items = [];
                foreach ((array) ($GLOBALS['mwpas_input']['post']['toggler_items'] ?? []) as $raw_item) {
                    $raw_item = sanitize_text_field((string) $raw_item);
                    $item_parts = explode('|', $raw_item, 2);
                    $item_menu = trim($item_parts[0] ?? '');
                    $item_sub = trim($item_parts[1] ?? '');
                    if ($item_menu === '') { continue; }
                    $selected_items[$item_menu . '|' . $item_sub] = true;
                }
                $toggled_rules = array_values((array) ($config['menuRules'] ?? []));
                $toggled_added = 0;
                $toggled_removed = 0;
                foreach ($toggled_rules as $toggled_idx => $toggled_rule) {
                    $toggled_rule_mode = (($toggled_rule['mode'] ?? 'hide') === 'show') ? 'show' : 'hide';
                    $toggled_rule_roles = array_values(array_filter(array_map('sanitize_key', array_map('strval', (array) ($toggled_rule['roles'] ?? [])))));
                    sort($toggled_rule_roles);
                    if ($toggled_rule_mode !== $toggler_mode_in || $toggled_rule_roles !== $toggler_roles_in) { continue; }
                    $toggled_key = (string) ($toggled_rule['menu'] ?? '') . '|' . (string) ($toggled_rule['submenu'] ?? '');
                    if (!isset($selected_items[$toggled_key])) {
                        unset($toggled_rules[$toggled_idx]);
                        $toggled_removed++;
                    }
                }
                $toggled_rules = array_values($toggled_rules);
                $toggled_existing = [];
                foreach ($toggled_rules as $toggled_rule) {
                    $toggled_rule_mode = (($toggled_rule['mode'] ?? 'hide') === 'show') ? 'show' : 'hide';
                    $toggled_rule_roles = array_values(array_filter(array_map('sanitize_key', array_map('strval', (array) ($toggled_rule['roles'] ?? [])))));
                    sort($toggled_rule_roles);
                    if ($toggled_rule_mode === $toggler_mode_in && $toggled_rule_roles === $toggler_roles_in) {
                        $toggled_existing[(string) ($toggled_rule['menu'] ?? '') . '|' . (string) ($toggled_rule['submenu'] ?? '')] = true;
                    }
                }
                foreach (array_keys($selected_items) as $toggled_key) {
                    if (isset($toggled_existing[$toggled_key])) { continue; }
                    $item_parts = explode('|', $toggled_key, 2);
                    $toggled_rules[] = [
                        'id' => 'rule-' . (function_exists('wp_generate_uuid4') ? wp_generate_uuid4() : uniqid('', true)),
                        'menu' => $item_parts[0],
                        'submenu' => $item_parts[1] ?? '',
                        'mode' => $toggler_mode_in,
                        'roles' => $toggler_roles_in,
                    ];
                    $toggled_added++;
                }
                $config['menuRules'] = $toggled_rules;
                $updated = true;
                update_option('mwp_menu_toggler_state', [
                    'mode' => $toggler_mode_in,
                    'roles' => $toggler_roles_in,
                ]);
                $toggled_summary = ($toggled_added === 0 && $toggled_removed === 0)
                    ? esc_html__('Menu item toggles saved - every selected item already matched this rule set.', 'gopixel-admin-studio')
                    /* translators: 1: number of rules added, 2: number of rules removed. */
                    : sprintf(__('Menu visibility updated from toggles: %1$d rule(s) added, %2$d removed.', 'gopixel-admin-studio'), $toggled_added, $toggled_removed);

                // Warn (and keep protected) when the admin tries to hide the
                // Studio menu from their own role: administrators always keep
                // access so they can never lock themselves out.
                $current_roles_lc = array_map('strtolower', array_map('strval', (array) wp_get_current_user()->roles));
                $toggled_self_hide = false;
                foreach (array_keys($selected_items) as $toggled_sel_key) {
                    if (strpos($toggled_sel_key, 'gopixel-admin-studio|') === 0 && $toggler_mode_in === 'hide'
                        && !empty(array_intersect($current_roles_lc, $toggler_roles_in))) {
                        $toggled_self_hide = true;
                        break;
                    }
                }
                if ($toggled_self_hide) {
                    $mv_redirect_notice = $toggled_summary . ' ' . __('Warning: the GoPixel Studio menu always stays visible to administrators, so it cannot be hidden from your own account.', 'gopixel-admin-studio');
                    $mv_redirect_notice_type = 'warning';
                } else {
                    $mv_redirect_notice = $toggled_summary;
                }
            }
        } elseif ($action === 'add_menu_rule') {
            $rule_menu = sanitize_text_field($GLOBALS['mwpas_input']['post']['menu_rule_menu'] ?? '');
            $rule_submenu = sanitize_text_field($GLOBALS['mwpas_input']['post']['menu_rule_submenu'] ?? '');
            $rule_mode = sanitize_key($GLOBALS['mwpas_input']['post']['menu_rule_mode'] ?? 'hide') === 'show' ? 'show' : 'hide';
            $rule_roles = array_values(array_filter(array_map('sanitize_key', (array) ($GLOBALS['mwpas_input']['post']['menu_rule_roles'] ?? []))));
            if ($rule_menu === '') {
                add_settings_error('mwp_messages', 'mwp_message', __('A menu slug is required (for example edit.php, upload.php or edit.php?post_type=page).', 'gopixel-admin-studio'), 'error');
            } elseif (empty($rule_roles)) {
                add_settings_error('mwp_messages', 'mwp_message', __('Select at least one role for the rule - a rule without roles would be inactive and have no effect.', 'gopixel-admin-studio'), 'error');
            } else {
                $config['menuRules'][] = [
                    'id' => 'rule-' . (function_exists('wp_generate_uuid4') ? wp_generate_uuid4() : uniqid('', true)),
                    'menu' => $rule_menu,
                    'submenu' => $rule_submenu,
                    'mode' => $rule_mode,
                    'roles' => $rule_roles,
                ];
                $updated = true;
                if ($rule_menu === 'gopixel-admin-studio') {
                    /* translators: %s: the menu item the rule applies to. */
                    $mv_redirect_notice = sprintf(__('Visibility rule added for %s. Warning: the GoPixel Studio menu always stays visible to administrators to prevent lockouts, so this rule only affects non-administrator roles.', 'gopixel-admin-studio'), $rule_menu . ($rule_submenu !== '' ? ' -> ' . $rule_submenu : ''));
                    $mv_redirect_notice_type = 'warning';
                } else {
                    /* translators: %s: the menu item the rule applies to. */
                    $mv_redirect_notice = sprintf(__('Visibility rule added for %s.', 'gopixel-admin-studio'), $rule_menu . ($rule_submenu !== '' ? ' -> ' . $rule_submenu : ''));
                }
            }
        } elseif ($action === 'delete_menu_rule') {
            $rule_id = sanitize_text_field($GLOBALS['mwpas_input']['post']['delete_menu_rule_id'] ?? '');
            if ($rule_id !== '') {
                $config['menuRules'] = array_values(array_filter((array) ($config['menuRules'] ?? []), function($r) use ($rule_id) {
                    return ($r['id'] ?? '') !== $rule_id;
                }));
                $updated = true;
                $mv_redirect_notice = __('Visibility rule removed.', 'gopixel-admin-studio');
            }
        } elseif ($action === 'clear_menu_rules') {
            $config['menuRules'] = [];
            $updated = true;
            $mv_redirect_notice = __('All admin menu visibility rules were removed. Every menu is visible to every role again.', 'gopixel-admin-studio');
        } elseif ($action === 'save_firewall') {
            $config['firewall']['enabled'] = !empty($GLOBALS['mwpas_input']['post']['fw_enabled']);
            $config['firewall']['mode'] = sanitize_key($GLOBALS['mwpas_input']['post']['fw_mode'] ?? 'block') === 'allow' ? 'allow' : 'block';
            if (isset($GLOBALS['mwpas_input']['post']['fw_countries_present'])) {
                $fw_codes = array_map(function($c) {
                    $c = strtoupper(sanitize_text_field((string) $c));
                    return preg_match('/^[A-Z]{2}$/', $c) ? $c : '';
                }, (array) ($GLOBALS['mwpas_input']['post']['fw_countries'] ?? []));
                $config['firewall']['countries'] = array_values(array_unique(array_filter($fw_codes)));
            }
            $config['firewall']['message'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['fw_message'] ?? '');
            $config['firewall']['useCloudflareHeader'] = !empty($GLOBALS['mwpas_input']['post']['fw_cf_header']);
            $config['firewall']['lookupApi'] = !empty($GLOBALS['mwpas_input']['post']['fw_lookup_api']);
            $updated = true;
            if ($config['firewall']['enabled'] && empty($config['firewall']['countries'])) {
                add_settings_error('mwp_messages', 'mwp_message', __('The firewall is enabled but no countries are selected, so nothing is being blocked or allowed yet.', 'gopixel-admin-studio'), 'error');
            }
        } elseif ($action === 'save_utilities') {
            $config['utilities']['enableSvgUpload'] = !empty($GLOBALS['mwpas_input']['post']['util_svg_upload']);
            if (isset($GLOBALS['mwpas_input']['post']['util_svg_roles_present'])) {
                $config['utilities']['svgAllowedRoles'] = array_values(array_filter(array_map('sanitize_key', (array) ($GLOBALS['mwpas_input']['post']['util_svg_roles'] ?? []))));
            } elseif (empty($config['utilities']['svgAllowedRoles'])) {
                $config['utilities']['svgAllowedRoles'] = [];
            }
            $config['utilities']['enableAvifUpload'] = !empty($GLOBALS['mwpas_input']['post']['util_avif_upload']);
            $config['utilities']['enableContentDuplication'] = !empty($GLOBALS['mwpas_input']['post']['util_content_duplicate']);
            $config['utilities']['enableDragDropOrder'] = !empty($GLOBALS['mwpas_input']['post']['util_drag_drop_order']);
            $config['utilities']['enableNavMenuDuplicator'] = !empty($GLOBALS['mwpas_input']['post']['util_menu_duplicator']);
            $config['utilities']['redirect404ToHome'] = !empty($GLOBALS['mwpas_input']['post']['util_redirect_404']);
            $config['utilities']['redirect404CustomUrl'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['util_redirect_404_url'] ?? '/');
            $config['utilities']['showSystemSummary'] = !empty($GLOBALS['mwpas_input']['post']['util_system_summary']);
            $config['utilities']['searchEnginesWarning'] = !empty($GLOBALS['mwpas_input']['post']['util_search_engines_warning']);
            $updated = true;
        } elseif ($action === 'save_snippets') {
            $config['customAdminCss'] = wp_strip_all_tags($GLOBALS['mwpas_input']['post']['custom_admin_css'] ?? '');
            $config['customFrontendCss'] = wp_strip_all_tags($GLOBALS['mwpas_input']['post']['custom_frontend_css'] ?? '');
            if (current_user_can('unfiltered_html')) {
                // Head, body and footer code are administrator markup by design and
                // are printed as saved. Capability checked above.
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
                $config['customHeadCode'] = $GLOBALS['mwpas_input']['post']['custom_head_code'] ?? '';
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
                $config['customBodyCode'] = $GLOBALS['mwpas_input']['post']['custom_body_code'] ?? '';
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
                $config['customFooterCode'] = $GLOBALS['mwpas_input']['post']['custom_footer_code'] ?? '';
            }
            $config['robotsTxt'] = sanitize_textarea_field($GLOBALS['mwpas_input']['post']['robots_txt'] ?? '');
            $config['adsTxt'] = sanitize_textarea_field($GLOBALS['mwpas_input']['post']['ads_txt'] ?? '');
            $updated = true;
        } elseif ($action === 'add_snippet') {
            $title = sanitize_text_field($GLOBALS['mwpas_input']['post']['new_snippet_title'] ?? '');
            $snippet_type = sanitize_key($GLOBALS['mwpas_input']['post']['new_snippet_type'] ?? 'css');
            $type = in_array($snippet_type, ['css', 'js', 'html'], true) ? $snippet_type : 'css';
            $snippet_location = sanitize_key($GLOBALS['mwpas_input']['post']['new_snippet_location'] ?? 'frontend');
            $loc = in_array($snippet_location, ['frontend', 'admin', 'everywhere'], true) ? $snippet_location : 'frontend';
            // Every snippet type is raw code: PHP/JS/HTML execute or render markup,
            // and a CSS snippet can close the <style> element it is printed into.
            // All of them require unfiltered_html (stripped from site admins on multisite).
            if (!current_user_can('unfiltered_html')) {
                add_settings_error('mwp_messages', 'mwp_message', __('Your account is not allowed to add code snippets on this site.', 'gopixel-admin-studio'), 'error');
            } else {
                // Snippet code is stored byte for byte: escaping or kses would break
                // PHP, JS and CSS. Access is gated by unfiltered_html above.
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
                $code = $GLOBALS['mwpas_input']['post']['new_snippet_code'] ?? '';
                if (sanitize_key($GLOBALS['mwpas_input']['post']['new_snippet_type'] ?? '') === 'php') {
                    add_settings_error('mwp_messages', 'mwp_message', __('PHP snippets are in the Pro add-on. Add this snippet there.', 'gopixel-admin-studio'), 'error');
                    $code = '';
                }
                if (!empty($title) && !empty($code)) {
                    $config['snippets'][] = [
                        'id' => 'snip-' . (function_exists('wp_generate_uuid4') ? wp_generate_uuid4() : uniqid('', true)),
                        'title' => $title,
                        'type' => $type,
                        'location' => $loc,
                        'code' => $code,
                        'enabled' => true,
                        'priority' => 10,
                        'created_by' => get_current_user_id(),
                        'created_at' => time(),
                        'last_toggled_by' => 0,
                        'last_toggled_at' => 0,
                    ];
                    $updated = true;
                }
            }
        } elseif ($action === 'toggle_snippet') {
            $snip_id = sanitize_text_field($GLOBALS['mwpas_input']['post']['toggle_snippet_id'] ?? '');
            if (!empty($config['snippets'])) {
                foreach ($config['snippets'] as &$s) {
                    if (($s['id'] ?? '') === $snip_id) {
                        if (($s['type'] ?? '') !== 'php' && !current_user_can('unfiltered_html')) {
                            add_settings_error('mwp_messages', 'mwp_message', __('Your account is not allowed to change code snippets on this site.', 'gopixel-admin-studio'), 'error');
                            break;
                        }
                        if (($s['type'] ?? '') === 'php') {
                            add_settings_error('mwp_messages', 'mwp_message', __('PHP snippets run in the Pro add-on. Activate the add-on to turn this one on.', 'gopixel-admin-studio'), 'error');
                            break;
                        }
                        $s['enabled'] = empty($s['enabled']);
                        $s['last_toggled_by'] = get_current_user_id();
                        $s['last_toggled_at'] = time();
                        $updated = true;
                        break;
                    }
                }
            }
        } elseif ($action === 'delete_snippet') {
            $snip_id = sanitize_text_field($GLOBALS['mwpas_input']['post']['delete_snippet_id'] ?? '');
            if (!current_user_can('unfiltered_html')) {
                add_settings_error('mwp_messages', 'mwp_message', __('Your account is not allowed to change code snippets on this site.', 'gopixel-admin-studio'), 'error');
                $snip_id = 'mwp-denied-' . uniqid();
            }
            $config['snippets'] = array_values(array_filter($config['snippets'] ?? [], function($s) use ($snip_id) {
                return ($s['id'] ?? '') !== $snip_id;
            }));
            $updated = true;
        } elseif ($action === 'add_cpt') {
            $plural = sanitize_text_field($GLOBALS['mwpas_input']['post']['new_cpt_plural'] ?? '');
            $singular = sanitize_text_field($GLOBALS['mwpas_input']['post']['new_cpt_singular'] ?? '');
            // WordPress caps post type keys at 20 characters, so a longer slug
            // would register a different type than the one that was saved.
            $slug = substr(sanitize_title($GLOBALS['mwpas_input']['post']['new_cpt_slug'] ?? ''), 0, 20);
            $slug = rtrim($slug, '-_');
            $icon = sanitize_html_class($GLOBALS['mwpas_input']['post']['new_cpt_icon'] ?? 'admin-post');
            if (!empty($plural) && !empty($singular) && !empty($slug)) {
                $config['postTypes'][] = [
                    'id' => 'cpt-' . $slug,
                    'slug' => $slug,
                    'singular' => $singular,
                    'plural' => $plural,
                    'icon' => $icon,
                    'public' => true,
                    'isPublic' => true,
                    'hasArchive' => !empty($GLOBALS['mwpas_input']['post']['new_cpt_archive']),
                    'showInRest' => !empty($GLOBALS['mwpas_input']['post']['new_cpt_rest']),
                    'hierarchical' => !empty($GLOBALS['mwpas_input']['post']['new_cpt_hierarchical']),
                    'menuPosition' => 25,
                    'supports' => ['title', 'editor', 'thumbnail'],
                    'taxonomies' => [],
                ];
                $updated = true;
                $needs_rewrite_flush = true;
            }
        } elseif ($action === 'delete_cpt') {
            $cpt_slug = sanitize_title($GLOBALS['mwpas_input']['post']['delete_cpt_slug'] ?? '');
            if (!empty($cpt_slug)) {
                $config['postTypes'] = array_values(array_filter($config['postTypes'] ?? [], function($c) use ($cpt_slug) {
                    return ($c['slug'] ?? '') !== $cpt_slug;
                }));
                // Clean up references in fieldGroups and taxonomies
                if (!empty($config['fieldGroups'])) {
                    foreach ($config['fieldGroups'] as &$fg) {
                        if (!empty($fg['locationPostTypes']) && is_array($fg['locationPostTypes'])) {
                            $fg['locationPostTypes'] = array_values(array_filter($fg['locationPostTypes'], function($pt) use ($cpt_slug) {
                                return $pt !== $cpt_slug;
                            }));
                        }
                    }
                }
                if (!empty($config['taxonomies'])) {
                    foreach ($config['taxonomies'] as &$tax) {
                        if (!empty($tax['postTypes']) && is_array($tax['postTypes'])) {
                            $tax['postTypes'] = array_values(array_filter($tax['postTypes'], function($pt) use ($cpt_slug) {
                                return $pt !== $cpt_slug;
                            }));
                        }
                    }
                }
                $updated = true;
                $needs_rewrite_flush = true;
            }
        } elseif ($action === 'import_config') {
            // Imported JSON can contain arbitrary code fields; require the
            // unfiltered_html capability (site admins on multisite lack it).
            if (!current_user_can('unfiltered_html')) {
                add_settings_error('mwp_messages', 'mwp_message', __('Your account is not allowed to import configuration JSON on this site.', 'gopixel-admin-studio'), 'error');
            } else {
                // The import payload is JSON that holds raw snippet code, so it is
                // decoded as sent instead of run through a text sanitizer.
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
                $json = $GLOBALS['mwpas_input']['post']['mwp_import_config_json'] ?? '';
                $decoded = json_decode($json, true);
                if (is_array($decoded)) {
                    // The export replaces secrets with a placeholder. Importing
                    // that export must not wipe the saved secret.
                    $current_config = self::get_config();
                    foreach (['redisPassword', 'cloudflareApiToken'] as $secret_key) {
                        if (($decoded['caching'][$secret_key] ?? '') === '***REDACTED***') {
                            $decoded['caching'][$secret_key] = $current_config['caching'][$secret_key] ?? '';
                        }
                    }
                    $config = array_replace_recursive(self::get_default_config(), $decoded);
                    $list_keys = ['postTypes', 'taxonomies', 'fieldGroups', 'optionsPages', 'snippets', 'redirects', 'customBarItems', 'menuRules'];
                    foreach ($list_keys as $lkey) {
                        if (array_key_exists($lkey, $decoded)) {
                            $config[$lkey] = is_array($decoded[$lkey]) ? array_values($decoded[$lkey]) : [];
                        }
                    }
                    // PHP snippets belong to the Pro add-on, so free drops them on
                    // import instead of storing code it never runs.
                    if (!empty($config['snippets'])) {
                        $mwp_before = count((array) $config['snippets']);
                        $config['snippets'] = array_values(array_filter($config['snippets'], function ($s) {
                            return !is_array($s) || ($s['type'] ?? '') !== 'php';
                        }));
                        if (count((array) $config['snippets']) < $mwp_before) {
                            add_settings_error('mwp_messages', 'mwp_message', __('PHP snippets were left out of the import. They run only in the Pro add-on.', 'gopixel-admin-studio'), 'warning');
                        }
                    }
                    // Never trust scalar type confusion from imported JSON.
                    if (isset($decoded['theme']['mode'])) {
                        $config['theme']['mode'] = $decoded['theme']['mode'] === 'light' ? 'light' : 'dark';
                    }
                    if (!empty($decoded['theme']['enabled'])) {
                        update_option('mwp_theme_enabled', 1);
                    } elseif (isset($decoded['theme']['enabled'])) {
                        update_option('mwp_theme_enabled', 0);
                    }
                    if (!empty($decoded['postTypes']) || !empty($decoded['taxonomies'])) {
                        $needs_rewrite_flush = true;
                    }
                    $updated = true;
                }
            }
        } elseif ($action === 'save_caching') {
            $config['caching']['enablePageCache'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_page_cache']);
            // The index entry is a transient with a 12 hour maximum, so a longer
            // TTL would only leave an orphan file behind. Keep the two in step.
            $config['caching']['cacheTtlHours'] = max(1, min(12, absint($GLOBALS['mwpas_input']['post']['caching_ttl_hours'] ?? 12)));
            $config['caching']['bypassForLoggedIn'] = !empty($GLOBALS['mwpas_input']['post']['caching_bypass_logged_in']);
            $config['caching']['bypassForWooCommerce'] = !empty($GLOBALS['mwpas_input']['post']['caching_bypass_woocommerce']);
            $config['caching']['enableGzip'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_gzip']);
            $config['caching']['enableBrotli'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_brotli']);
            $config['caching']['enableBrowserCache'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_browser_cache']);
            $config['caching']['browserCacheExpiresDays'] = max(1, min(365, absint($GLOBALS['mwpas_input']['post']['caching_browser_expires_days'] ?? 1)));
            // Mobile cache, edge purge and the purge rules are saved by the Pro
            // add-on into this same array. The free plugin never writes them.
            $raw_urls = isset($GLOBALS['mwpas_input']['post']['caching_excluded_urls']) && is_string($GLOBALS['mwpas_input']['post']['caching_excluded_urls']) ? sanitize_textarea_field($GLOBALS['mwpas_input']['post']['caching_excluded_urls']) : '';
            $config['caching']['excludedUrls'] = array_values(array_filter(array_map('trim', explode("
", $raw_urls))));
            $updated = true;
        } elseif ($action === 'purge_all_caches') {
            if (class_exists('Modern_WP_Caching')) {
                Modern_WP_Caching::purge_all_cache();
            }
            add_settings_error('mwp_messages', 'mwp_message', __('The disk page cache has been purged.', 'gopixel-admin-studio'), 'updated');
            return;
        } elseif ($action === 'reset_defaults') {
            delete_option('modern_wp_admin_config');
            update_option('mwp_theme_enabled', 0);
            add_settings_error('mwp_messages', 'mwp_message', __('All settings reset to default dormant state successfully.', 'gopixel-admin-studio'), 'updated');
            return;
        } elseif ($action === 'deactivate_maintenance') {
            $config['maintenance']['enabled'] = false;
            $updated = true;
            if (class_exists('Modern_WP_Caching')) {
                Modern_WP_Caching::purge_all_cache();
            }
            add_settings_error('mwp_messages', 'mwp_message', __('Maintenance Mode has been deactivated successfully. Site is now live for all visitors!', 'gopixel-admin-studio'), 'updated');
        } elseif ($action === 'toggle_theme_enabled') {
            $current = (bool) get_option('mwp_theme_enabled', 0);
            $new_val = $current ? 0 : 1;
            update_option('mwp_theme_enabled', $new_val);
            $config['theme']['enabled'] = (bool) $new_val;
            $updated = true;
            add_settings_error('mwp_messages', 'mwp_message', $new_val ? __('Modern Admin Theme has been activated across WordPress!', 'gopixel-admin-studio') : __('Modern Admin Theme deactivated. WordPress is now using 100% native styling.', 'gopixel-admin-studio'), 'updated');
        } elseif ($action === 'switch_theme_mode') {
            $target_mode = sanitize_text_field($GLOBALS['mwpas_input']['post']['target_mode'] ?? 'dark') === 'light' ? 'light' : 'dark';
            $config['theme']['mode'] = $target_mode;
            $config['theme']['preset'] = $target_mode === 'light' ? 'porcelain-clean' : 'cyber-violet';
            $config['theme']['primaryColor'] = $target_mode === 'light' ? '#4f46e5' : '#8b5cf6';
            $config['theme']['accentColor'] = $target_mode === 'light' ? '#0284c7' : '#ec4899';
            update_option('mwp_theme_enabled', 1);
            $config['theme']['enabled'] = true;
            $updated = true;
            /* translators: 1: theme mode (light or dark), 2: preset name. */
            add_settings_error('mwp_messages', 'mwp_message', sprintf(__('Switched to %1$s mode (%2$s preset activated)!', 'gopixel-admin-studio'), ucfirst($target_mode), $target_mode === 'light' ? 'Porcelain Clean' : 'Cyber Violet'), 'updated');
        } elseif ($action === 'save_white_label') {
            $wl = (array) ($config['whiteLabel'] ?? []);
            $wl['enabled'] = !empty($GLOBALS['mwpas_input']['post']['wl_enabled']);
            $wl['brandName'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['wl_brand_name'] ?? '');
            $wl['brandUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['wl_brand_url'] ?? '');
            $wl['brandLogoUrl'] = esc_url_raw($GLOBALS['mwpas_input']['post']['wl_brand_logo_url'] ?? '');
            $admin_bar_logo = sanitize_text_field($GLOBALS['mwpas_input']['post']['wl_admin_bar_logo'] ?? 'keep');
            $wl['adminBarLogo'] = in_array($admin_bar_logo, ['keep', 'replace', 'hide'], true) ? $admin_bar_logo : 'keep';
            $wl['removeWpBarItems'] = !empty($GLOBALS['mwpas_input']['post']['wl_remove_wp_bar_items']);
            $wl['replaceFooter'] = !empty($GLOBALS['mwpas_input']['post']['wl_replace_footer']);
            $wl['footerText'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['wl_footer_text'] ?? '');
            $wl['hideWpVersion'] = !empty($GLOBALS['mwpas_input']['post']['wl_hide_wp_version']);
            $wl['replaceAdminTitles'] = !empty($GLOBALS['mwpas_input']['post']['wl_replace_admin_titles']);
            $wl['replaceWpStrings'] = !empty($GLOBALS['mwpas_input']['post']['wl_replace_wp_strings']);
            $wl['replaceLoginBranding'] = !empty($GLOBALS['mwpas_input']['post']['wl_replace_login_branding']);
            $wl['removeLoginBackLink'] = !empty($GLOBALS['mwpas_input']['post']['wl_remove_login_back_link']);
            $wl['removeLoginLanguageSwitcher'] = !empty($GLOBALS['mwpas_input']['post']['wl_remove_login_language_switcher']);
            $wl['hideDashboardNews'] = !empty($GLOBALS['mwpas_input']['post']['wl_hide_dashboard_news']);
            $wl['hideDashboardAtAGlance'] = !empty($GLOBALS['mwpas_input']['post']['wl_hide_dashboard_at_a_glance']);
            $wl['removeWelcomePanel'] = !empty($GLOBALS['mwpas_input']['post']['wl_remove_welcome_panel']);
            $wl['removeUpdateUi'] = !empty($GLOBALS['mwpas_input']['post']['wl_remove_update_ui']);
            $wl['replaceEmailFromName'] = !empty($GLOBALS['mwpas_input']['post']['wl_replace_email_from_name']);
            $wl['emailFromName'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['wl_email_from_name'] ?? '');
            $wl['renameStudio'] = !empty($GLOBALS['mwpas_input']['post']['wl_rename_studio']);
            $wl['studioName'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['wl_studio_name'] ?? '');
            $config['whiteLabel'] = $wl;
            $updated = true;
        }

        if ($updated) {
            update_option('modern_wp_admin_config', $config);

            // Rewrite rules are flushed on the next request, after init has
            // registered the updated post types/taxonomies.
            if ($needs_rewrite_flush) {
                update_option('mwp_flush_rewrite_needed', 1);
            }

            add_settings_error('mwp_messages', 'mwp_message', __('Settings updated successfully and saved to WordPress.', 'gopixel-admin-studio'), 'updated');
        }

        // Menu visibility rules change the admin menu itself. WordPress has
        // already built that menu before admin_init runs, so redirect back to
        // the page: the follow-up request rebuilds the sidebar with the new
        // rules and the change is visible immediately.
        if ($mv_redirect_notice !== null) {
            set_transient('mwp_mv_notice_' . get_current_user_id(), [
                'message' => $mv_redirect_notice,
                'type' => $mv_redirect_notice_type,
            ], 60);
            wp_safe_redirect(admin_url('admin.php?page=gopixel-admin-studio-menu-visibility'));
            exit;
        }
    }

    public function maybe_flush_rewrite_rules() {
        if (get_option('mwp_flush_rewrite_needed')) {
            delete_option('mwp_flush_rewrite_needed');
            flush_rewrite_rules();
        }
    }

    private function render_tabs($active_tab) {
        $config = self::get_config();
        $theme_enabled = (bool) get_option('mwp_theme_enabled', !empty($config['theme']['enabled']));
        $mode = $config['theme']['mode'] ?? 'dark';
        $cpt_count = count((array) ($config['postTypes'] ?? []));
        $maint_active = !empty($config['maintenance']['enabled']);
        $cache_active = !empty($config['caching']['enablePageCache']);
        $menu_rule_count = count((array) ($config['menuRules'] ?? []));
        $firewall_active = !empty($config['firewall']['enabled']);

        $tabs = [
            'dashboard'   => ['title' => __('Dashboard', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio', 'icon' => 'dashicons-dashboard', 'badge' => ''],
            'theme'       => ['title' => __('Theme & Appearance', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-theme', 'icon' => 'dashicons-art', 'badge' => 'PRESETS'],
            'admin-bar'   => ['title' => __('Admin Bar & Shortcuts', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-admin-bar', 'icon' => 'dashicons-menu-alt3', 'badge' => ''],
            'menu-visibility' => ['title' => __('Menu Visibility', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-menu-visibility', 'icon' => 'dashicons-hidden', 'badge' => $menu_rule_count > 0 ? $menu_rule_count . ' RULES' : ''],
            'footer'      => ['title' => __('Custom Admin Footer', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-footer', 'icon' => 'dashicons-editor-insertmore', 'badge' => ''],
            'white-label' => ['title' => __('White Label', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-white-label', 'icon' => 'dashicons-tag', 'badge' => !empty($config['whiteLabel']['enabled']) ? 'ACTIVE' : 'OFF'],
            'login'       => ['title' => __('Login Customizer', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-login', 'icon' => 'dashicons-lock', 'badge' => 'NEW'],
            'cpt'         => ['title' => __('Content & Fields', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-cpt', 'icon' => 'dashicons-database', 'badge' => $cpt_count > 0 ? $cpt_count . ' CPT' : 'CPT'],
            'security'    => ['title' => __('Security & Login', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-security', 'icon' => 'dashicons-shield', 'badge' => ''],
            'firewall'    => ['title' => __('Country Firewall', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-firewall', 'icon' => 'dashicons-shield-alt', 'badge' => $firewall_active ? 'ACTIVE' : ''],
            'optimizer'   => ['title' => __('Optimizer', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-optimizer', 'icon' => 'dashicons-performance', 'badge' => 'CLEAN'],
            'caching'     => ['title' => __('Caching & Performance', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-caching', 'icon' => 'dashicons-superhero', 'badge' => $cache_active ? 'FAST' : ''],
            'snippets'    => ['title' => __('Code Snippets', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-snippets', 'icon' => 'dashicons-editor-code', 'badge' => ''],
            'maintenance' => ['title' => __('Maintenance & Redirects', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-maintenance', 'icon' => 'dashicons-warning', 'badge' => $maint_active ? 'ACTIVE' : ''],
            'utilities'   => ['title' => __('Utilities & Tools', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-utilities', 'icon' => 'dashicons-admin-tools', 'badge' => ''],
            'settings'    => ['title' => __('Settings & Backup', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-settings', 'icon' => 'dashicons-admin-settings', 'badge' => ''],
            'pro'         => ['title' => __('GoPixel Pro', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-pro', 'icon' => 'dashicons-star-filled', 'badge' => 'PRO'],
        ];

        // With the glass theme off the page sits on the native white admin, so
        // the dark-mode overrides would paint light text on white cards. Use the
        // light palette until the theme is switched on.
        $studio_mode = (!$theme_enabled || $mode === 'light') ? 'light' : 'dark';
        echo '<div class="wrap mwp-studio-page-wrap mwp-mode-' . esc_attr($studio_mode) . '">';
        ?>
        <!-- GoPixel Admin Studio Header -->
        <div class="mwp-studio-topbar">
            <div class="mwp-topbar-brand">
                <div class="mwp-brand-icon-box">
                    <span class="dashicons dashicons-art"></span>
                </div>
                <div>
                    <div class="mwp-brand-title">
                        <?php echo esc_html(class_exists('Modern_WP_WhiteLabel') ? Modern_WP_WhiteLabel::studio_label('GoPixel Admin Studio') : 'GoPixel Admin Studio'); ?>
                        <span class="mwp-version-badge">v<?php echo esc_html(MWPAS_VERSION); ?></span>
                    </div>
                    <div class="mwp-brand-subtitle">
                        <?php esc_html_e('Next-Gen Glassmorphism & Enterprise Dashboard Suite', 'gopixel-admin-studio'); ?>
                    </div>
                </div>
            </div>

            <div class="mwp-topbar-controls">
                <!-- Theme Mode Quick Switcher Form -->
                <form method="post" action="" style="display:inline-flex; margin:0;">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="switch_theme_mode" />
                    <div class="mwp-mode-segmented">
                        <button type="submit" name="target_mode" value="light" class="mwp-mode-btn <?php echo $mode === 'light' ? 'is-active' : ''; ?>" title="<?php esc_attr_e('Switch to Lite Glass Theme', 'gopixel-admin-studio'); ?>">
                            <span class="dashicons dashicons-sun"></span>
                            <span>Lite</span>
                        </button>
                        <button type="submit" name="target_mode" value="dark" class="mwp-mode-btn <?php echo $mode !== 'light' ? 'is-active' : ''; ?>" title="<?php esc_attr_e('Switch to Dark Glass Theme', 'gopixel-admin-studio'); ?>">
                            <span class="dashicons dashicons-moon"></span>
                            <span>Dark</span>
                        </button>
                    </div>
                </form>

                <!-- Theme Activation Status Toggle Form -->
                <form method="post" action="" style="display:inline-flex; margin:0;">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="toggle_theme_enabled" />
                    <button type="submit" class="mwp-toggle-pill <?php echo $theme_enabled ? 'is-enabled' : 'is-dormant'; ?>" title="<?php esc_attr_e('Toggle Theme Application across WordPress', 'gopixel-admin-studio'); ?>">
                        <span class="mwp-dot"></span>
                        <span class="mwp-toggle-label"><?php echo $theme_enabled ? esc_html__('Theme: Active', 'gopixel-admin-studio') : esc_html__('Theme: Dormant (Native WP)', 'gopixel-admin-studio'); ?></span>
                    </button>
                </form>

                <a href="<?php echo esc_url(home_url('/')); ?>" target="_blank" class="mwp-topbar-link" title="<?php esc_attr_e('Open Frontend Website in New Tab', 'gopixel-admin-studio'); ?>">
                    <span class="dashicons dashicons-admin-home"></span>
                    <span><?php esc_html_e('View Site', 'gopixel-admin-studio'); ?></span>
                </a>
            </div>
        </div>

        <?php if ($maint_active) : ?>
        <!-- Persistent Maintenance Mode Alert Banner matching Preview exactly -->
        <div id="mwp-studio-maintenance-banner" class="mwp-studio-maintenance-banner" style="margin-bottom: 20px; padding: 16px 20px; border-radius: 14px; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 60%, #991b1b 100%); border: 1px solid #ef4444; color: #ffffff; box-shadow: 0 10px 28px rgba(220, 38, 38, 0.4); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
            <div style="display: flex; align-items: center; gap: 14px;">
                <div style="width: 42px; height: 42px; border-radius: 12px; background: rgba(255, 255, 255, 0.2); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0,0,0,0.25);">
                    <span class="dashicons dashicons-warning" style="font-size: 24px; width: 24px; height: 24px; line-height: 24px; color: #ffffff;"></span>
                </div>
                <div>
                    <div style="font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 8px; color: #ffffff;">
                        <span><?php esc_html_e('Maintenance Mode is Active', 'gopixel-admin-studio'); ?></span>
                        <span style="font-size: 10px; font-weight: 900; background: #ffffff; color: #b91c1c; padding: 2px 7px; border-radius: 6px; letter-spacing: 0.5px;">503 ACTIVE</span>
                    </div>
                    <p style="margin: 2px 0 0 0; font-size: 12px; color: rgba(255, 255, 255, 0.9);">
                        <?php esc_html_e('Public visitors see HTTP 503 Maintenance. Only administrators have full site access.', 'gopixel-admin-studio'); ?>
                    </p>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-maintenance')); ?>" class="button" style="background: rgba(255, 255, 255, 0.15); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.35); border-radius: 8px; font-weight: 700; padding: 6px 14px; height: auto; text-decoration: none;">
                    <?php esc_html_e('Maintenance Settings', 'gopixel-admin-studio'); ?>
                </a>
                <button type="button" class="button mwp-deactivate-maint-btn" data-nonce="<?php echo esc_attr(wp_create_nonce('mwp_studio_settings_action')); ?>" style="background: #ffffff; color: #b91c1c; border: none; border-radius: 8px; font-weight: 800; padding: 6px 16px; height: auto; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.25);">
                    <?php esc_html_e('Deactivate Now', 'gopixel-admin-studio'); ?>
                </button>
                <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" style="display: none;" class="mwp-fallback-deactivate-form">
                    <input type="hidden" name="action" value="mwp_deactivate_maintenance" />
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                </form>
            </div>
        </div>
        <?php endif; ?>

        <!-- Persistent GoPixel Admin Studio Navigation Bar -->
        <nav class="mwp-studio-nav-bar" aria-label="<?php esc_attr_e('Modern Studio Navigation', 'gopixel-admin-studio'); ?>">
            <?php foreach ($tabs as $key => $tab) : 
                $is_active = ($active_tab === $key);
                $active_class = $is_active ? ' is-active' : '';
            ?>
                <a href="<?php echo esc_url(admin_url('admin.php?page=' . $tab['slug'])); ?>" class="mwp-nav-pill<?php echo esc_attr($active_class); ?><?php echo $key === 'pro' ? ' mwp-nav-pill-pro' : ''; ?>" id="mwp-nav-<?php echo esc_attr($key); ?>">
                    <span class="dashicons <?php echo esc_attr($tab['icon']); ?>"></span>
                    <span class="mwp-pill-title"><?php echo esc_html($tab['title']); ?></span>
                    <?php if (!empty($tab['badge'])) : ?>
                        <span class="mwp-pill-badge"><?php echo esc_html($tab['badge']); ?></span>
                    <?php endif; ?>
                </a>
            <?php endforeach; ?>
        </nav>
        <?php
        settings_errors('mwp_messages');
    }

    public function render_dashboard_page() {
        $this->render_tabs('dashboard');
        $theme_enabled = (bool) get_option('mwp_theme_enabled', 1);
        $config = self::get_config();
        $mode = $config['theme']['mode'] ?? 'dark';
        $cpt_count = count((array) ($config['postTypes'] ?? []));
        $fg_count = count((array) ($config['fieldGroups'] ?? []));
        $snippets_count = count((array) ($config['snippets'] ?? []));
        $page_cache_active = !empty($config['caching']['enablePageCache']);
        $maint_active = !empty($config['maintenance']['enabled']);
        $dropin_installed = class_exists('Modern_WP_Caching') ? Modern_WP_Caching::is_object_cache_dropin_installed() : file_exists(WP_CONTENT_DIR . '/object-cache.php');
        $login_status = !empty($config['login']['changeLoginUrl']) 
            ? ('/' . esc_html($config['login']['loginSlug'] ?? 'admin-portal')) 
            : esc_html__('Standard', 'gopixel-admin-studio');
        ?>
        <div style="max-width: 1200px;">
            <!-- System Diagnostics Bar -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 24px;">
                <div class="mwp-studio-card" style="padding: 16px; margin: 0; display: flex; align-items: center; gap: 12px;">
                    <div class="mwp-icon-box" style="background: rgba(59, 130, 246, 0.2); color: #60a5fa;">
                        <span class="dashicons dashicons-wordpress"></span>
                    </div>
                    <div>
                        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; opacity: 0.7;">WordPress</div>
                        <div style="font-size: 15px; font-weight: 800;">v<?php echo esc_html(get_bloginfo('version')); ?></div>
                    </div>
                </div>

                <div class="mwp-studio-card" style="padding: 16px; margin: 0; display: flex; align-items: center; gap: 12px;">
                    <div class="mwp-icon-box" style="background: rgba(168, 85, 247, 0.2); color: #c084fc;">
                        <span class="dashicons dashicons-admin-generic"></span>
                    </div>
                    <div>
                        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; opacity: 0.7;">PHP Engine</div>
                        <div style="font-size: 15px; font-weight: 800;">PHP <?php echo esc_html(phpversion()); ?></div>
                    </div>
                </div>

                <div class="mwp-studio-card" style="padding: 16px; margin: 0; display: flex; align-items: center; gap: 12px;">
                    <div class="mwp-icon-box" style="background: rgba(16, 185, 129, 0.2); color: #34d399;">
                        <span class="dashicons dashicons-database"></span>
                    </div>
                    <div>
                        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; opacity: 0.7;">Object Cache</div>
                        <div style="font-size: 15px; font-weight: 800; color: <?php echo $dropin_installed ? '#34d399' : '#f59e0b'; ?>;">
                            <?php echo $dropin_installed ? esc_html__('Drop-in Active', 'gopixel-admin-studio') : esc_html__('Transient', 'gopixel-admin-studio'); ?>
                        </div>
                    </div>
                </div>

                <div class="mwp-studio-card" style="padding: 16px; margin: 0; display: flex; align-items: center; gap: 12px;">
                    <div class="mwp-icon-box" style="background: rgba(245, 158, 11, 0.2); color: #fbbf24;">
                        <span class="dashicons dashicons-superhero"></span>
                    </div>
                    <div>
                        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; opacity: 0.7;">Page Cache</div>
                        <div style="font-size: 15px; font-weight: 800; color: <?php echo $page_cache_active ? '#34d399' : '#94a3b8'; ?>;">
                            <?php echo $page_cache_active ? esc_html__('Active (HTML)', 'gopixel-admin-studio') : esc_html__('Disabled', 'gopixel-admin-studio'); ?>
                        </div>
                    </div>
                </div>

                <div class="mwp-studio-card" style="padding: 16px; margin: 0; display: flex; align-items: center; gap: 12px;">
                    <div class="mwp-icon-box" style="background: rgba(239, 68, 68, 0.2); color: #f87171;">
                        <span class="dashicons dashicons-warning"></span>
                    </div>
                    <div>
                        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; opacity: 0.7;">Maintenance</div>
                        <div style="font-size: 15px; font-weight: 800; color: <?php echo $maint_active ? '#f87171' : '#34d399'; ?>;">
                            <?php echo $maint_active ? esc_html__('HTTP 503 Active', 'gopixel-admin-studio') : esc_html__('Off (Normal)', 'gopixel-admin-studio'); ?>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Activation Hero Card with Switch Toggle -->
            <div class="mwp-studio-card mwp-activation-card <?php echo $theme_enabled ? 'is-active' : ''; ?>" style="margin-bottom: 24px;">
                <div class="mwp-flex-between">
                    <div class="mwp-flex-align">
                        <div class="mwp-icon-box mwp-icon-sparkle">
                            <span class="dashicons dashicons-art" style="color:#ffffff;"></span>
                        </div>
                        <div>
                            <div style="display:flex; align-items:center; gap: 10px; flex-wrap:wrap;">
                                <h2 class="mwp-card-title"><?php esc_html_e('Admin Glassmorphism Theme Status', 'gopixel-admin-studio'); ?></h2>
                                <span class="mwp-status-pill <?php echo $theme_enabled ? 'is-active' : 'is-dormant'; ?>">
                                    <span class="mwp-pulse-dot"></span>
                                    <span><?php echo $theme_enabled ? esc_html__('Theme Active', 'gopixel-admin-studio') : esc_html__('Dormant (Native WP)', 'gopixel-admin-studio'); ?></span>
                                </span>
                            </div>
                            <p class="mwp-card-desc">
                                <?php echo $theme_enabled 
                                    ? esc_html__('Glassmorphism styling, custom sidebar width, typography and glowing accents are applied across your WordPress dashboard.', 'gopixel-admin-studio') 
                                    : esc_html__('Zero visual changes apply to WordPress. Toggle the switch to apply the glassmorphic styling.', 'gopixel-admin-studio'); ?>
                            </p>
                        </div>
                    </div>

                    <form method="post" action="" style="display: flex; align-items: center; gap: 14px; margin: 0;">
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                        <input type="hidden" name="mwp_studio_action" value="save_dashboard_theme" />
                        <label class="mwp-switch" title="<?php esc_attr_e('Toggle Theme Application', 'gopixel-admin-studio'); ?>">
                            <input type="checkbox" name="theme_enabled" value="1" <?php checked($theme_enabled, true); ?> onchange="this.form.submit();" />
                            <span class="mwp-slider-toggle"></span>
                        </label>
                        <noscript>
                            <input type="submit" class="mwp-btn-primary" value="<?php esc_attr_e('Apply', 'gopixel-admin-studio'); ?>" />
                        </noscript>
                    </form>
                </div>
            </div>

            <!-- Studio Modules Grid -->
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 18px;">
                <!-- Module 1: Theme & Appearance -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(139, 92, 246, 0.2); color: #a78bfa;">
                                    <span class="dashicons dashicons-art"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Theme & Presets', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php echo esc_html(ucfirst($mode)); ?> Mode Active</span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(139, 92, 246, 0.25); color: #c4b5fd; padding: 2px 7px; border-radius: 6px;">8 PRESETS</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Customize background canvas, sidebar blur, accent gradients, and custom branding colors.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-theme')); ?>" class="mwp-btn-primary" style="justify-content: center;">
                        <span class="dashicons dashicons-art"></span>
                        <span><?php esc_html_e('Open Theme Studio', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 2: Admin Bar & Shortcuts -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(59, 130, 246, 0.2); color: #60a5fa;">
                                    <span class="dashicons dashicons-menu-alt3"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Admin Bar Cleanup', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php esc_html_e('Toolbar Declutter', 'gopixel-admin-studio'); ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(59, 130, 246, 0.25); color: #93c5fd; padding: 2px 7px; border-radius: 6px;">SHORTCUTS</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Remove WP logos, update notices, comments icons, and create custom quick-access toolbar shortcuts.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-admin-bar')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-menu-alt3"></span>
                        <span><?php esc_html_e('Configure Admin Bar', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 3: Custom Admin Footer -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(16, 185, 129, 0.2); color: #34d399;">
                                    <span class="dashicons dashicons-editor-insertmore"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Custom Admin Footer', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php esc_html_e('White-Label Footer', 'gopixel-admin-studio'); ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(16, 185, 129, 0.25); color: #6ee7b7; padding: 2px 7px; border-radius: 6px;">PREVIEW</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Replace "Thank you for creating with WordPress" with dynamic company credits, copyright, and version tags.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-footer')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-editor-insertmore"></span>
                        <span><?php esc_html_e('Edit Admin Footer', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 4: Login Customizer -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(236, 72, 153, 0.2); color: #f472b6;">
                                    <span class="dashicons dashicons-lock"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Login Customizer', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php echo esc_html($login_status); ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(236, 72, 153, 0.25); color: #fbcfe8; padding: 2px 7px; border-radius: 6px;">NEW</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Custom logo, glass background styling, HTML notices, and a custom login URL (e.g. /admin-portal).', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-login')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-lock"></span>
                        <span><?php esc_html_e('Customize Login Page', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 5: Content & Fields -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(14, 165, 233, 0.2); color: #38bdf8;">
                                    <span class="dashicons dashicons-database"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Content & Fields', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php echo esc_html($cpt_count); ?> <?php esc_html_e('CPTs', 'gopixel-admin-studio'); ?> &bull; <?php echo esc_html($fg_count); ?> <?php esc_html_e('Fields', 'gopixel-admin-studio'); ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(14, 165, 233, 0.25); color: #7dd3fc; padding: 2px 7px; border-radius: 6px;">CPT</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Register Custom Post Types, taxonomies, and custom meta field groups with zero external plugin dependencies.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-cpt')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-database"></span>
                        <span><?php esc_html_e('Manage CPTs & Fields', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 6: Security & Login Suite -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(239, 68, 68, 0.2); color: #f87171;">
                                    <span class="dashicons dashicons-shield"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Security & Hardening', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php esc_html_e('Brute Force Defense', 'gopixel-admin-studio'); ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(239, 68, 68, 0.25); color: #fca5a5; padding: 2px 7px; border-radius: 6px;">SHIELD</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Limit login attempts, IP lockout, XML-RPC disablement, author enumeration block, and strong password policy.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-security')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-shield"></span>
                        <span><?php esc_html_e('Configure Security', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 7: Optimizer & Bloat Cleaner -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(34, 197, 94, 0.2); color: #4ade80;">
                                    <span class="dashicons dashicons-performance"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Bloat Cleaner', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php esc_html_e('Speed Up WP Core', 'gopixel-admin-studio'); ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(34, 197, 94, 0.25); color: #86efac; padding: 2px 7px; border-radius: 6px;">CLEAN</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Disable emojis, RSD links, WLW manifests, REST API bloat, limit revisions, and optimize Heartbeat API.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-optimizer')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-performance"></span>
                        <span><?php esc_html_e('Clean Bloat', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 8: Caching & Performance -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(245, 158, 11, 0.2); color: #fbbf24;">
                                    <span class="dashicons dashicons-superhero"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Caching & Acceleration', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php echo $page_cache_active ? 'Disk HTML Active' : 'Object Cache Suite'; ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(245, 158, 11, 0.25); color: #fde68a; padding: 2px 7px; border-radius: 6px;">FAST</span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Disk page caching, Gzip/Brotli compression and a one-click purge. Object cache engines, edge purge and cache automation are in the Pro add-on.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-caching')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-superhero"></span>
                        <span><?php esc_html_e('Accelerate Site', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>

                <!-- Module 9: Maintenance & Redirects -->
                <div class="mwp-studio-card" style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="mwp-icon-box" style="background: rgba(239, 68, 68, 0.2); color: #f87171;">
                                    <span class="dashicons dashicons-warning"></span>
                                </div>
                                <div>
                                    <h3 class="mwp-card-title"><?php esc_html_e('Maintenance & Redirects', 'gopixel-admin-studio'); ?></h3>
                                    <span style="font-size: 11px; opacity: 0.7;"><?php echo $maint_active ? '503 Currently Active' : 'Standby Ready'; ?></span>
                                </div>
                            </div>
                            <span style="font-size: 10px; font-weight: 800; background: rgba(239, 68, 68, 0.25); color: #fca5a5; padding: 2px 7px; border-radius: 6px;"><?php echo $maint_active ? 'ACTIVE' : '503'; ?></span>
                        </div>
                        <p class="mwp-card-desc" style="font-size: 12px; margin-bottom: 16px;">
                            <?php esc_html_e('Serve customizable 503 Maintenance screens with secret bypass tokens and manage permanent 301/302 URL redirects.', 'gopixel-admin-studio'); ?>
                        </p>
                    </div>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-maintenance')); ?>" class="mwp-btn-secondary" style="justify-content: center;">
                        <span class="dashicons dashicons-warning"></span>
                        <span><?php esc_html_e('Maintenance Suite', 'gopixel-admin-studio'); ?></span>
                    </a>
                </div>
            </div>
        </div>
        <?php
        echo '</div>';
    }

    public function render_theme_page() {
        $this->render_tabs('theme');
        $config = self::get_config();
        $theme = $config['theme'] ?? [];
        $theme_enabled = (bool) get_option('mwp_theme_enabled', !empty($theme['enabled']));
        $mode = $theme['mode'] ?? 'dark';
        $preset = $theme['preset'] ?? 'cyber-violet';
        $primary_color = $theme['primaryColor'] ?? '#8b5cf6';
        $accent_color = $theme['accentColor'] ?? '#ec4899';
        $glass_blur = (int) ($theme['glassBlur'] ?? 14);
        $glass_opacity = (float) ($theme['glassOpacity'] ?? 0.75);
        $sidebar_width = (int) ($theme['sidebarWidth'] ?? 260);

        $dark_presets = [
            'cyber-violet'   => 'Cyber Violet (Dark Futuristic Neon)',
            'aurora-emerald' => 'Aurora Emerald (Dark Emerald & Mint)',
            'frosted-dark'   => 'Frosted Dark (Deep Midnight Navy)',
            'sunset-coral'   => 'Sunset Coral (Warm Amber & Rose)',
            'ocean-cyan'     => 'Ocean Cyan (Deep Pacific Glow)',
            'velvet-crimson' => 'Velvet Crimson (Luxury Wine Glow)',
            'obsidian-gold'  => 'Obsidian Gold (Imperial Amber & Gold)',
        ];

        $lite_presets = [
            'porcelain-clean' => 'Porcelain Clean (Pure Light Slate, WCAG AAA)',
            'nordic-frost'    => 'Nordic Frost (Subtle Ice Blue Light Glass)',
            'pure-ivory'      => 'Pure Ivory (Warm Amber Light Glass)',
            'lavender-mist'   => 'Lavender Mist (Soft Violet Light Glass)',
            'slate-clean'     => 'Slate Clean (Minimalist High-Contrast Neutral)',
        ];

        $presets_meta = [
            'cyber-violet'   => ['name' => 'Cyber Violet', 'primary' => '#8b5cf6', 'accent' => '#ec4899', 'mode' => 'dark'],
            'aurora-emerald' => ['name' => 'Aurora Emerald', 'primary' => '#10b981', 'accent' => '#06b6d4', 'mode' => 'dark'],
            'frosted-dark'   => ['name' => 'Frosted Dark', 'primary' => '#6366f1', 'accent' => '#38bdf8', 'mode' => 'dark'],
            'sunset-coral'   => ['name' => 'Sunset Coral', 'primary' => '#f43f5e', 'accent' => '#fb923c', 'mode' => 'dark'],
            'ocean-cyan'     => ['name' => 'Ocean Cyan', 'primary' => '#0ea5e9', 'accent' => '#2dd4bf', 'mode' => 'dark'],
            'velvet-crimson' => ['name' => 'Velvet Crimson', 'primary' => '#e11d48', 'accent' => '#9333ea', 'mode' => 'dark'],
            'obsidian-gold'  => ['name' => 'Obsidian Gold', 'primary' => '#f59e0b', 'accent' => '#eab308', 'mode' => 'dark'],
            'porcelain-clean'=> ['name' => 'Porcelain Clean', 'primary' => '#4f46e5', 'accent' => '#0284c7', 'mode' => 'light'],
            'nordic-frost'   => ['name' => 'Nordic Frost', 'primary' => '#0d9488', 'accent' => '#2563eb', 'mode' => 'light'],
            'pure-ivory'     => ['name' => 'Pure Ivory', 'primary' => '#d97706', 'accent' => '#ea580c', 'mode' => 'light'],
            'lavender-mist'  => ['name' => 'Lavender Mist', 'primary' => '#7c3aed', 'accent' => '#db2777', 'mode' => 'light'],
            'slate-clean'    => ['name' => 'Slate Clean', 'primary' => '#2563eb', 'accent' => '#475569', 'mode' => 'light'],
        ];
        ?>
        <div class="mwp-studio-page-content" style="max-width: 1080px;">
            <form method="post" action="" id="mwp-appearance-form">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="save_theme_appearance" />
                <input type="hidden" name="theme_preset" id="mwp_hidden_preset" value="<?php echo esc_attr($preset); ?>" />
                <input type="hidden" name="theme_mode" id="mwp_hidden_mode" value="<?php echo esc_attr($mode); ?>" />

                <!-- Action Header Card -->
                <div class="mwp-studio-card mwp-theme-header-card">
                    <div class="mwp-flex-between">
                        <div class="mwp-flex-align">
                            <div class="mwp-icon-box mwp-icon-sparkle">✨</div>
                            <div>
                                <h2 class="mwp-card-title"><?php esc_html_e('Theme & Appearance System', 'gopixel-admin-studio'); ?></h2>
                                <p class="mwp-card-desc"><?php esc_html_e('Manage glassmorphic color palettes, Lite & Dark themes, backdrop blurs, and container styling.', 'gopixel-admin-studio'); ?></p>
                            </div>
                        </div>
                        <div class="mwp-flex-align" style="gap:10px;">
                            <button type="submit" name="mwp_studio_action" value="reset_defaults" class="mwp-btn-secondary" onclick="return confirm('<?php echo esc_js(esc_html__('Reset all visual settings to default dormant state?', 'gopixel-admin-studio')); ?>');">
                                <span class="dashicons dashicons-image-rotate"></span>
                                <span><?php esc_html_e('Reset Appearance', 'gopixel-admin-studio'); ?></span>
                            </button>
                            <button type="submit" class="mwp-btn-primary">
                                <span class="dashicons dashicons-saved"></span>
                                <span><?php esc_html_e('Save Appearance Settings', 'gopixel-admin-studio'); ?></span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 1. Master Theme Activation Card -->
                <div class="mwp-studio-card mwp-activation-card <?php echo $theme_enabled ? 'is-active' : ''; ?>">
                    <div class="mwp-flex-between">
                        <div style="max-width:760px;">
                            <div class="mwp-badge-status-row">
                                <h3 class="mwp-card-title" style="margin:0;"><?php esc_html_e('Visual Theme Status:', 'gopixel-admin-studio'); ?></h3>
                                <span class="mwp-status-pill <?php echo $theme_enabled ? 'is-active' : 'is-dormant'; ?>">
                                    <span class="mwp-pulse-dot"></span>
                                    <span>
                                        <?php if ($theme_enabled) : ?>
                                            <?php echo ($mode === 'light') ? esc_html__('Lite Glass Theme Active', 'gopixel-admin-studio') : esc_html__('Dark Glass Theme Active', 'gopixel-admin-studio'); ?>
                                        <?php else : ?>
                                            <?php esc_html_e('Theme Disabled (Native WP)', 'gopixel-admin-studio'); ?>
                                        <?php endif; ?>
                                    </span>
                                </span>
                            </div>
                            <p class="mwp-card-desc" style="margin:8px 0 0 0;">
                                <?php if ($theme_enabled) : ?>
                                    <?php esc_html_e('Custom glassmorphic effects, backdrop filters, sidebar styling, and palette colors are actively rendering across wp-admin.', 'gopixel-admin-studio'); ?>
                                <?php else : ?>
                                    <?php esc_html_e('WordPress retains 100% native styling with zero visual changes. Toggle on to activate modern glassmorphism.', 'gopixel-admin-studio'); ?>
                                <?php endif; ?>
                            </p>
                        </div>

                        <div class="mwp-flex-align" style="gap:14px;">
                            <label class="mwp-switch" title="<?php esc_attr_e('Toggle Theme Application', 'gopixel-admin-studio'); ?>">
                                <input type="checkbox" name="theme_enabled" id="mwp_theme_enabled_toggle" value="1" <?php checked($theme_enabled, true); ?> />
                                <span class="mwp-slider-toggle round"></span>
                            </label>
                            <span style="font-size:13px; font-weight:700; color:<?php echo $theme_enabled ? '#10b981' : '#64748b'; ?>;">
                                <?php echo $theme_enabled ? esc_html__('Active', 'gopixel-admin-studio') : esc_html__('Disabled', 'gopixel-admin-studio'); ?>
                            </span>
                        </div>
                    </div>
                </div>

                <!-- 2. Theme Atmosphere & Mode Card -->
                <div class="mwp-studio-card mwp-atmosphere-card">
                    <div class="mwp-flex-between mwp-atmosphere-header">
                        <div class="mwp-flex-align">
                            <div class="mwp-icon-box mwp-icon-palette">
                                <span class="dashicons dashicons-color-picker"></span>
                            </div>
                            <div>
                                <h3 class="mwp-card-title">
                                    <?php esc_html_e('Theme Atmosphere & Mode:', 'gopixel-admin-studio'); ?> 
                                    <span id="mwp-active-mode-label" style="color:var(--mwp-primary);">
                                        <?php echo ($mode === 'light') ? '☀️ ' . esc_html__('Lite Glass', 'gopixel-admin-studio') : '🌙 ' . esc_html__('Dark Glass', 'gopixel-admin-studio'); ?>
                                    </span>
                                </h3>
                                <p class="mwp-card-desc"><?php esc_html_e('Choose between bright high-contrast Lite themes or immersive Dark neon glassmorphic themes.', 'gopixel-admin-studio'); ?></p>
                            </div>
                        </div>

                        <div class="mwp-segmented-group">
                            <button type="button" class="mwp-seg-btn <?php echo ($mode === 'light') ? 'is-selected' : ''; ?>" data-mode-btn="light">
                                <span class="dashicons dashicons-sun"></span>
                                <span><?php esc_html_e('Switch to Lite Mode', 'gopixel-admin-studio'); ?></span>
                            </button>
                            <button type="button" class="mwp-seg-btn <?php echo ($mode !== 'light') ? 'is-selected' : ''; ?>" data-mode-btn="dark">
                                <span class="dashicons dashicons-moon"></span>
                                <span><?php esc_html_e('Switch to Dark Mode', 'gopixel-admin-studio'); ?></span>
                            </button>
                        </div>
                    </div>

                    <!-- Presets Filter Chips -->
                    <div class="mwp-presets-filter-row">
                        <div class="mwp-filter-heading"><?php esc_html_e('Select a Curated Color Preset (12 Total)', 'gopixel-admin-studio'); ?></div>
                        <div class="mwp-filter-chips">
                            <button type="button" class="mwp-filter-chip is-active" data-filter="all"><?php esc_html_e('All (12)', 'gopixel-admin-studio'); ?></button>
                            <button type="button" class="mwp-filter-chip" data-filter="light"><?php esc_html_e('Lite (5)', 'gopixel-admin-studio'); ?></button>
                            <button type="button" class="mwp-filter-chip" data-filter="dark"><?php esc_html_e('Dark (7)', 'gopixel-admin-studio'); ?></button>
                        </div>
                    </div>

                    <!-- Presets Grid -->
                    <div class="mwp-presets-grid" id="mwp-presets-grid">
                        <?php foreach ($presets_meta as $key => $meta) : 
                            $is_current = ($preset === $key);
                            $clean_title = !empty($meta['name']) ? $meta['name'] : ucwords(str_replace('-', ' ', $key));
                        ?>
                            <div class="mwp-preset-card <?php echo $is_current ? 'is-selected' : ''; ?>" data-preset="<?php echo esc_attr($key); ?>" data-preset-mode="<?php echo esc_attr($meta['mode']); ?>" data-primary="<?php echo esc_attr($meta['primary']); ?>" data-accent="<?php echo esc_attr($meta['accent']); ?>">
                                <div class="mwp-preset-top">
                                    <div class="mwp-preset-swatches">
                                        <span class="mwp-swatch-circle" style="background:<?php echo esc_attr($meta['primary']); ?>; box-shadow:0 0 10px <?php echo esc_attr($meta['primary']); ?>80;"></span>
                                        <span class="mwp-swatch-circle" style="background:<?php echo esc_attr($meta['accent']); ?>; box-shadow:0 0 10px <?php echo esc_attr($meta['accent']); ?>80;"></span>
                                    </div>
                                    <span class="mwp-preset-category-badge <?php echo ($meta['mode'] === 'light') ? 'is-lite' : 'is-dark'; ?>">
                                        <?php echo ($meta['mode'] === 'light') ? 'LITE' : 'DARK'; ?>
                                    </span>
                                </div>
                                <div class="mwp-preset-name"><?php echo esc_html($clean_title); ?></div>
                                <div class="mwp-preset-check">✓</div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                </div>

                <!-- 3. Fine-Tuning & Geometry Controls Card -->
                <div class="mwp-studio-card mwp-tuning-card">
                    <div class="mwp-tuning-header">
                        <h3 class="mwp-card-title">🎛️ <?php esc_html_e('Glassmorphism Blur, Opacity & Geometry Tuning', 'gopixel-admin-studio'); ?></h3>
                        <p class="mwp-card-desc"><?php esc_html_e('Fine-tune the backdrop blur intensity, surface glass opacity, and admin sidebar width in real time.', 'gopixel-admin-studio'); ?></p>
                    </div>

                    <div class="mwp-tuning-grid">
                        <!-- Glass Blur Slider -->
                        <div class="mwp-tuning-item">
                            <div class="mwp-flex-between">
                                <label for="mwp_glass_blur_slider"><?php esc_html_e('Backdrop Blur Intensity', 'gopixel-admin-studio'); ?></label>
                                <span class="mwp-val-pill"><span id="mwp_glass_blur_val"><?php echo esc_html($glass_blur); ?></span>px</span>
                            </div>
                            <input type="range" id="mwp_glass_blur_slider" name="theme_glass_blur" min="0" max="30" value="<?php echo esc_attr($glass_blur); ?>" class="mwp-range" />
                            <div class="mwp-range-hints">
                                <span>0px (Crisp)</span>
                                <span>14px (Recommended)</span>
                                <span>30px (Frost)</span>
                            </div>
                        </div>

                        <!-- Glass Opacity Slider -->
                        <div class="mwp-tuning-item">
                            <div class="mwp-flex-between">
                                <label for="mwp_glass_opacity_slider"><?php esc_html_e('Glass Panel Opacity', 'gopixel-admin-studio'); ?></label>
                                <span class="mwp-val-pill"><span id="mwp_glass_opacity_val"><?php echo esc_html(round($glass_opacity * 100)); ?></span>%</span>
                            </div>
                            <input type="range" id="mwp_glass_opacity_slider" name="theme_glass_opacity" min="0.10" max="1.00" step="0.05" value="<?php echo esc_attr($glass_opacity); ?>" class="mwp-range" />
                            <div class="mwp-range-hints">
                                <span>10% (Sheer)</span>
                                <span>75% (Balanced)</span>
                                <span>100% (Solid)</span>
                            </div>
                        </div>

                        <!-- Sidebar Width Slider -->
                        <div class="mwp-tuning-item">
                            <div class="mwp-flex-between">
                                <label for="mwp_sidebar_width_slider"><?php esc_html_e('Sidebar Menu Width', 'gopixel-admin-studio'); ?></label>
                                <span class="mwp-val-pill"><span id="mwp_sidebar_width_val"><?php echo esc_html($sidebar_width); ?></span>px</span>
                            </div>
                            <input type="range" id="mwp_sidebar_width_slider" name="theme_sidebar_width" min="200" max="360" step="5" value="<?php echo esc_attr($sidebar_width); ?>" class="mwp-range" />
                            <div class="mwp-range-hints">
                                <span>200px (Compact)</span>
                                <span>260px (Standard)</span>
                                <span>360px (Spacious)</span>
                            </div>
                        </div>
                    </div>

                    <!-- Custom Accent Color Pickers -->
                    <div class="mwp-custom-colors-row">
                        <div class="mwp-color-field">
                            <label for="mwp_primary_color_input"><?php esc_html_e('Primary Accent Color', 'gopixel-admin-studio'); ?></label>
                            <div class="mwp-color-picker-wrap">
                                <input type="color" id="mwp_primary_color_input" name="theme_primary_color" value="<?php echo esc_attr($primary_color); ?>" />
                                <code id="mwp_primary_color_code"><?php echo esc_html($primary_color); ?></code>
                            </div>
                        </div>

                        <div class="mwp-color-field">
                            <label for="mwp_accent_color_input"><?php esc_html_e('Secondary Glow Color', 'gopixel-admin-studio'); ?></label>
                            <div class="mwp-color-picker-wrap">
                                <input type="color" id="mwp_accent_color_input" name="theme_accent_color" value="<?php echo esc_attr($accent_color); ?>" />
                                <code id="mwp_accent_color_code"><?php echo esc_html($accent_color); ?></code>
                            </div>
                        </div>
                    </div>
                </div>

                <div style="margin-top:20px; display:flex; justify-content:flex-end;">
                    <button type="submit" class="mwp-btn-primary" style="padding:12px 28px; font-size:14px;">
                        <span class="dashicons dashicons-saved" style="margin-right:6px;"></span>
                        <span><?php esc_html_e('Save Appearance Settings', 'gopixel-admin-studio'); ?></span>
                    </button>
                </div>
            </form>
        </div>

        <?php ob_start(); ?>
        jQuery(document).ready(function($) {
            var presets = <?php echo wp_json_encode($presets_meta); ?>;

            // Preset Selection
            $('.mwp-preset-card').on('click', function() {
                var $card = $(this);
                var key = $card.attr('data-preset');
                var pMode = $card.attr('data-preset-mode');
                var pPrimary = $card.attr('data-primary');
                var pAccent = $card.attr('data-accent');

                $('.mwp-preset-card').removeClass('is-selected');
                $card.addClass('is-selected');

                $('#mwp_hidden_preset').val(key);
                $('#mwp_hidden_mode').val(pMode);

                if (pPrimary) {
                    $('#mwp_primary_color_input').val(pPrimary);
                    $('#mwp_primary_color_code').text(pPrimary);
                    document.documentElement.style.setProperty('--mwp-primary', pPrimary);
                }
                if (pAccent) {
                    $('#mwp_accent_color_input').val(pAccent);
                    $('#mwp_accent_color_code').text(pAccent);
                    document.documentElement.style.setProperty('--mwp-accent', pAccent);
                }

                // Update mode button active state
                $('[data-mode-btn]').removeClass('is-selected');
                $('[data-mode-btn="' + pMode + '"]').addClass('is-selected');
                $('#mwp-active-mode-label').html(pMode === 'light' ? '☀️ ' + '<?php echo esc_js(esc_html__('Lite Glass', 'gopixel-admin-studio')); ?>' : '🌙 ' + '<?php echo esc_js(esc_html__('Dark Glass', 'gopixel-admin-studio')); ?>');

                if (pMode === 'light') {
                    $('.mwp-studio-page-wrap').removeClass('mwp-mode-dark').addClass('mwp-mode-light');
                    $('body').removeClass('mwp-theme-dark').addClass('mwp-theme-light');
                } else {
                    $('.mwp-studio-page-wrap').removeClass('mwp-mode-light').addClass('mwp-mode-dark');
                    $('body').removeClass('mwp-theme-light').addClass('mwp-theme-dark');
                }
            });

            // Segmented Mode Switcher (Lite / Dark)
            $('[data-mode-btn]').on('click', function(e) {
                e.preventDefault();
                var targetMode = $(this).attr('data-mode-btn');
                $('[data-mode-btn]').removeClass('is-selected');
                $(this).addClass('is-selected');
                $('#mwp_hidden_mode').val(targetMode);
                $('#mwp-active-mode-label').html(targetMode === 'light' ? '☀️ ' + '<?php echo esc_js(esc_html__('Lite Glass', 'gopixel-admin-studio')); ?>' : '🌙 ' + '<?php echo esc_js(esc_html__('Dark Glass', 'gopixel-admin-studio')); ?>');

                if (targetMode === 'light') {
                    $('.mwp-studio-page-wrap').removeClass('mwp-mode-dark').addClass('mwp-mode-light');
                    $('body').removeClass('mwp-theme-dark').addClass('mwp-theme-light');
                } else {
                    $('.mwp-studio-page-wrap').removeClass('mwp-mode-light').addClass('mwp-mode-dark');
                    $('body').removeClass('mwp-theme-light').addClass('mwp-theme-dark');
                }

                // Filter presets by mode
                $('.mwp-filter-chip').removeClass('is-active');
                $('.mwp-filter-chip[data-filter="' + targetMode + '"]').addClass('is-active');
                filterPresets(targetMode);

                // Auto-select first matching preset if current preset doesn't match
                var $currentSelected = $('.mwp-preset-card.is-selected');
                if ($currentSelected.attr('data-preset-mode') !== targetMode) {
                    var $firstMatch = $('.mwp-preset-card[data-preset-mode="' + targetMode + '"]:first');
                    if ($firstMatch.length) {
                        $firstMatch.trigger('click');
                    }
                }
            });

            // Filter Chips (All / Lite / Dark)
            $('.mwp-filter-chip').on('click', function(e) {
                e.preventDefault();
                $('.mwp-filter-chip').removeClass('is-active');
                $(this).addClass('is-active');
                var filter = $(this).attr('data-filter');
                filterPresets(filter);
            });

            function filterPresets(filter) {
                if (filter === 'all') {
                    $('.mwp-preset-card').show();
                } else {
                    $('.mwp-preset-card').each(function() {
                        var cardMode = $(this).attr('data-preset-mode');
                        if (cardMode === filter) {
                            $(this).show();
                        } else {
                            $(this).hide();
                        }
                    });
                }
            }

            // Slider Listeners
            $('#mwp_glass_blur_slider').on('input change', function() {
                var val = $(this).val();
                $('#mwp_glass_blur_val').text(val);
                document.documentElement.style.setProperty('--mwp-blur', val + 'px');
            });

            $('#mwp_glass_opacity_slider').on('input change', function() {
                var val = parseFloat($(this).val());
                $('#mwp_glass_opacity_val').text(Math.round(val * 100));
                document.documentElement.style.setProperty('--mwp-opacity', val);
            });

            $('#mwp_sidebar_width_slider').on('input change', function() {
                var val = $(this).val();
                $('#mwp_sidebar_width_val').text(val);
                document.documentElement.style.setProperty('--mwp-sidebar-width', val + 'px');
            });

            // Color Picker Listeners
            $('#mwp_primary_color_input').on('input change', function() {
                var hex = $(this).val();
                $('#mwp_primary_color_code').text(hex);
                document.documentElement.style.setProperty('--mwp-primary', hex);
            });

            $('#mwp_accent_color_input').on('input change', function() {
                var hex = $(this).val();
                $('#mwp_accent_color_code').text(hex);
                document.documentElement.style.setProperty('--mwp-accent', hex);
            });

            // Master Theme Toggle status sync
            $('#mwp_theme_enabled_toggle').on('change', function() {
                var isChecked = $(this).is(':checked');
                $('.mwp-activation-card').toggleClass('is-active', isChecked);
            });
        });
        <?php self::print_inline_script('mwp-theme-presets-inline', ob_get_clean()); ?>
        <?php
        echo '</div>';
    }

    public function render_admin_bar_page() {
        $this->render_tabs('admin-bar');
        $config = self::get_config();
        $theme = $config['theme'] ?? [];
        $custom_bar_items = (array) ($config['customBarItems'] ?? []);
        ?>
        <div style="max-width: 960px;">
            <div class="mwp-studio-card">
                <div class="mwp-flex-between" style="margin-bottom: 20px;">
                    <div class="mwp-flex-align">
                        <div class="mwp-icon-box" style="background: rgba(59, 130, 246, 0.2); color: #60a5fa;">
                            <span class="dashicons dashicons-menu-alt3"></span>
                        </div>
                        <div>
                            <h2 class="mwp-card-title"><?php esc_html_e('Admin Bar Visibility & Declutter', 'gopixel-admin-studio'); ?></h2>
                            <p class="mwp-card-desc"><?php esc_html_e('Clean up redundant icons, update notices, and menus from the top WordPress toolbar.', 'gopixel-admin-studio'); ?></p>
                        </div>
                    </div>
                </div>

                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="save_admin_bar" />

                    <div style="display: flex; flex-direction: column; gap: 14px;">
                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Hide WordPress Logo', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Removes the default WordPress W logo and its dropdown links from the top-left.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_wp_logo" value="1" <?php checked(!empty($theme['hideWpLogo'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Hide Updates Count Indicator', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Suppresses the spinning update counter icon in the admin bar for a calmer workspace.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_updates_count" value="1" <?php checked(!empty($theme['hideUpdatesCount'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Hide Comments Counter Icon', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Hides pending comments badge in the top toolbar.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_comments_icon" value="1" <?php checked(!empty($theme['hideCommentsIcon'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Hide "+ New" Content Menu', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Removes the quick "+ New" dropdown (Post, Media, Page, User).', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_new_content_menu" value="1" <?php checked(!empty($theme['hideNewContentMenu'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Remove "Howdy," Greeting', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Displays only your display name in the top-right profile corner, removing the informal greeting.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_howdy_greeting" value="1" <?php checked(!empty($theme['hideHowdyGreeting'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Hide "Screen Options" Pull-Down', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Cleans up the screen header by suppressing the sliding drawer button.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_screen_options" value="1" <?php checked(!empty($theme['hideScreenOptions'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Hide "Help" Pull-Down', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Removes the contextual help tab in top admin screen headers.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_help_tab" value="1" <?php checked(!empty($theme['hideHelpTab'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Hide Admin Bar on Frontend (Subscribers)', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Hides toolbar when browsing the public site for non-administrator roles.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_hide_admin_bar_frontend" value="1" <?php checked(!empty($theme['hideAdminBarFrontend'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Sort Active Plugins First', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Groups currently enabled plugins at the top of the Plugins management screen.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="theme_active_plugins_first" value="1" <?php checked(!empty($theme['activePluginsFirst'])); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>
                    </div>

                    <div style="margin-top: 24px;">
                        <button type="submit" class="mwp-btn-primary">
                            <span class="dashicons dashicons-saved"></span>
                            <span><?php esc_html_e('Save Admin Bar Settings', 'gopixel-admin-studio'); ?></span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
        <?php
        echo '</div>';
    }

    public function render_menu_visibility_page() {
        $this->render_tabs('menu-visibility');
        $config = self::get_config();
        $rules = (array) ($config['menuRules'] ?? []);
        $all_roles = function_exists('get_editable_roles') ? get_editable_roles() : [];
        $role_labels = [];
        foreach ($all_roles as $role_key => $role_data) {
            $role_labels[strtolower($role_key)] = translate_user_role($role_data['name']);
        }

        // The save handler redirects back here; show its notice once.
        $mv_notice = get_transient('mwp_mv_notice_' . get_current_user_id());
        if (is_array($mv_notice) && !empty($mv_notice['message'])) {
            delete_transient('mwp_mv_notice_' . get_current_user_id());
            echo '<div class="notice notice-' . esc_attr($mv_notice['type'] ?? 'success') . ' is-dismissible" style="margin: 0 0 16px;"><p>' . esc_html($mv_notice['message']) . '</p></div>';
        }

        global $menu, $submenu;
        // Prefer the untouched snapshot captured before rules removed items,
        // so hidden items stay listed here and can be switched back on.
        $snapshot_menu = class_exists('Modern_WP_Utilities') ? Modern_WP_Utilities::$menu_snapshot : null;
        $snapshot_submenu = class_exists('Modern_WP_Utilities') ? Modern_WP_Utilities::$submenu_snapshot : null;
        $live_menu = is_array($snapshot_menu) ? $snapshot_menu : (is_array($menu) ? $menu : []);
        $live_submenu = is_array($snapshot_submenu) ? $snapshot_submenu : (is_array($submenu) ? $submenu : []);

        // Resolve human-readable names for every registered admin menu item.
        $item_labels = [];
        foreach ($live_menu as $live_item) {
            if (!is_array($live_item) || count($live_item) < 3) { continue; }
            $lookup_slug = (string) $live_item[2];
            $lookup_classes = (string) ($live_item[4] ?? '');
            if ($lookup_slug === '' || $lookup_slug === '#' || strpos($lookup_classes, 'wp-menu-separator') !== false) { continue; }
            $item_labels[$lookup_slug . '|'] = trim(wp_strip_all_tags((string) $live_item[0]));
            foreach ((array) ($live_submenu[$lookup_slug] ?? []) as $lookup_sub) {
                if (!is_array($lookup_sub) || count($lookup_sub) < 3) { continue; }
                $lookup_sub_slug = (string) $lookup_sub[2];
                if ($lookup_sub_slug === '') { continue; }
                $item_labels[$lookup_slug . '|' . $lookup_sub_slug] = trim(wp_strip_all_tags((string) $live_item[0])) . ' → ' . trim(wp_strip_all_tags((string) $lookup_sub[0]));
            }
        }

        // Toggle-board state: the POSTed selection wins, otherwise restore the
        // last applied selection, and with no saved selection default to the
        // current user's own roles so "hide from me" is the out-of-the-box test.
        $toggler_state = get_option('mwp_menu_toggler_state', []);
        $toggler_action = isset($GLOBALS['mwpas_input']['post']['mwp_studio_action']) ? sanitize_key($GLOBALS['mwpas_input']['post']['mwp_studio_action']) : '';
        $toggler_is_post = $toggler_action === 'apply_menu_item_toggles';
        if ($toggler_is_post) {
            $toggler_mode = sanitize_key($GLOBALS['mwpas_input']['post']['toggler_mode'] ?? '') === 'show' ? 'show' : 'hide';
            $toggler_roles = array_values(array_filter(array_map('sanitize_key', (array) ($GLOBALS['mwpas_input']['post']['toggler_roles'] ?? []))));
        } else {
            $toggler_mode = (($toggler_state['mode'] ?? 'hide') === 'show') ? 'show' : 'hide';
            $toggler_roles = array_values(array_filter(array_map('sanitize_key', array_map('strval', (array) ($toggler_state['roles'] ?? [])))));
            if (empty($toggler_roles) && is_user_logged_in()) {
                $toggler_roles = array_map('strtolower', array_map('strval', (array) wp_get_current_user()->roles));
            }
        }
        sort($toggler_roles);

        $rule_index = [];
        foreach ($rules as $rule_row) {
            $rule_key = (string) ($rule_row['menu'] ?? '') . '|' . (string) ($rule_row['submenu'] ?? '');
            $rule_index[$rule_key][] = $rule_row;
        }
        $current_combo_keys = [];
        foreach ($rule_index as $rule_key => $rule_rows) {
            foreach ($rule_rows as $rule_row) {
                $row_mode = (($rule_row['mode'] ?? 'hide') === 'show') ? 'show' : 'hide';
                $row_roles = array_values(array_filter(array_map('sanitize_key', array_map('strval', (array) ($rule_row['roles'] ?? [])))));
                sort($row_roles);
                if ($row_mode === $toggler_mode && $row_roles === $toggler_roles) {
                    $current_combo_keys[$rule_key] = true;
                }
            }
        }
        $describe_rule = function($rule_row) use ($role_labels) {
            $names = [];
            foreach ((array) ($rule_row['roles'] ?? []) as $describe_role) {
                $describe_role = strtolower((string) $describe_role);
                $names[] = $role_labels[$describe_role] ?? ucfirst($describe_role);
            }
            if (empty($names)) { return ''; }
            return (($rule_row['mode'] ?? 'hide') === 'show' ? __('only for', 'gopixel-admin-studio') : __('hidden from', 'gopixel-admin-studio')) . ' ' . implode(', ', $names);
        };
        ?>
        <div style="max-width: 960px;">
            <div class="mwp-studio-card">
                <div class="mwp-flex-between" style="margin-bottom: 20px;">
                    <div class="mwp-flex-align">
                        <div class="mwp-icon-box" style="background: rgba(168, 85, 247, 0.2); color: #c084fc;">
                            <span class="dashicons dashicons-hidden"></span>
                        </div>
                        <div>
                            <h2 class="mwp-card-title"><?php esc_html_e('Per-Role Admin Menu Visibility', 'gopixel-admin-studio'); ?></h2>
                            <p class="mwp-card-desc"><?php esc_html_e('Hide distracting menus from specific roles, or restrict a menu to only the roles you choose. Declutter the sidebar for editors, authors and shop staff while administrators keep full access.', 'gopixel-admin-studio'); ?></p>
                        </div>
                    </div>
                </div>
                <p style="margin: 0; font-size: 12px; opacity: 0.75;">
                    <?php esc_html_e('Tip: the GoPixel Studio menu can be hidden from other roles but always stays visible to administrators, and a rule without roles selected is inactive.', 'gopixel-admin-studio'); ?>
                </p>
            </div>

            <div class="mwp-studio-card">
                <div class="mwp-flex-between" style="margin-bottom: 16px;">
                    <h2 class="mwp-card-title" style="margin: 0;"><?php /* translators: %d: number of visibility rules. */ echo esc_html(sprintf(esc_html__('Active Rules (%d)', 'gopixel-admin-studio'), count($rules))); ?></h2>
                    <?php if (!empty($rules)) : ?>
                    <form method="post" action="" style="margin: 0;">
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                        <input type="hidden" name="mwp_studio_action" value="clear_menu_rules" />
                        <button type="submit" class="mwp-btn-secondary" onclick="return confirm('<?php echo esc_js(esc_html__('Remove all visibility rules?', 'gopixel-admin-studio')); ?>');">
                            <?php esc_html_e('Clear All Rules', 'gopixel-admin-studio'); ?>
                        </button>
                    </form>
                    <?php endif; ?>
                </div>

                <?php if (empty($rules)) : ?>
                    <p style="margin: 0; font-size: 13px; opacity: 0.75;"><?php esc_html_e('No rules yet - admin menus are fully visible to every role. Add your first rule below.', 'gopixel-admin-studio'); ?></p>
                <?php else : ?>
                    <table class="widefat striped" style="border-radius: 10px; overflow: hidden;">
                        <thead>
                            <tr>
                                <th><?php esc_html_e('Menu', 'gopixel-admin-studio'); ?></th>
                                <th><?php esc_html_e('Submenu', 'gopixel-admin-studio'); ?></th>
                                <th><?php esc_html_e('Behaviour', 'gopixel-admin-studio'); ?></th>
                                <th><?php esc_html_e('Applies To', 'gopixel-admin-studio'); ?></th>
                                <th style="width: 90px;"><?php esc_html_e('Action', 'gopixel-admin-studio'); ?></th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($rules as $rule) :
                                $rule_roles = array_filter(array_map('strval', (array) ($rule['roles'] ?? [])));
                                $role_names = [];
                                foreach ($rule_roles as $rule_role_key) {
                                    $role_names[] = $role_labels[strtolower($rule_role_key)] ?? ucfirst($rule_role_key);
                                }
                            ?>
                            <tr>
                                <td>
                                    <?php
                                    $table_rule_key = (string) ($rule['menu'] ?? '') . '|' . (string) ($rule['submenu'] ?? '');
                                    if (isset($item_labels[$table_rule_key])) {
                                        echo esc_html($item_labels[$table_rule_key]) . ' <code>' . esc_html((string) ($rule['menu'] ?? '')) . '</code>';
                                    } else {
                                        echo '<code>' . esc_html((string) ($rule['menu'] ?? '')) . '</code> <em style="font-size: 11px; opacity: 0.65;">' . esc_html__('(not currently registered)', 'gopixel-admin-studio') . '</em>';
                                    }
                                    ?>
                                </td>
                                <td><?php echo !empty($rule['submenu']) ? '<code>' . esc_html((string) $rule['submenu']) . '</code>' : '<em>' . esc_html__('Whole menu', 'gopixel-admin-studio') . '</em>'; ?></td>
                                <td><?php echo (($rule['mode'] ?? 'hide') === 'show') ? esc_html__('Show only to', 'gopixel-admin-studio') : esc_html__('Hide from', 'gopixel-admin-studio'); ?></td>
                                <td><?php echo !empty($role_names) ? esc_html(implode(', ', $role_names)) : '<em>' . esc_html__('No roles (inactive)', 'gopixel-admin-studio') . '</em>'; ?></td>
                                <td>
                                    <form method="post" action="" style="margin: 0;">
                                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                                        <input type="hidden" name="mwp_studio_action" value="delete_menu_rule" />
                                        <input type="hidden" name="delete_menu_rule_id" value="<?php echo esc_attr((string) ($rule['id'] ?? '')); ?>" />
                                        <button type="submit" class="button button-link-delete"><?php esc_html_e('Delete', 'gopixel-admin-studio'); ?></button>
                                    </form>
                                </td>
                            </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                <?php endif; ?>
            </div>

            <div class="mwp-studio-card">
                <h2 class="mwp-card-title" style="margin-top: 0;"><?php esc_html_e('Menu Item Toggles', 'gopixel-admin-studio'); ?></h2>
                <p style="font-size: 13px; opacity: 0.75; margin-top: 0;">
                    <?php esc_html_e('Pick the roles and the behaviour, then flip the switch on the full admin menu items you want affected. Saving adds a rule for every switched-on item and removes rules that match the same roles and behaviour but are switched off.', 'gopixel-admin-studio'); ?>
                    <?php
                    $viewer_role_names = [];
                    foreach (array_map('strtolower', array_map('strval', (array) wp_get_current_user()->roles)) as $viewer_role_key) {
                        $viewer_role_names[] = $role_labels[$viewer_role_key] ?? ucfirst($viewer_role_key);
                    }
                    if (!empty($viewer_role_names)) {
                        /* translators: %s: comma separated list of role names. */
                        echo ' <strong>' . esc_html(sprintf(__('You are currently: %s.', 'gopixel-admin-studio'), implode(', ', $viewer_role_names))) . '</strong>';
                    }
                    ?>
                </p>
                <p style="font-size: 12px; color: #f59e0b; margin: 4px 0 0;">
                    <?php esc_html_e('Note: the GoPixel Studio menu can be hidden from other roles, but it always stays visible to administrators so you can never lock yourself out. Hiding it from your own role has no effect.', 'gopixel-admin-studio'); ?>
                </p>
                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="apply_menu_item_toggles" />

                    <table class="form-table">
                        <tr>
                            <th scope="row"><?php esc_html_e('Behaviour', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="margin-right: 18px; display: inline-block;">
                                    <input type="radio" name="toggler_mode" value="hide" <?php checked($toggler_mode, 'hide'); ?> />
                                    <?php esc_html_e('Hide the switched-on items from the selected roles', 'gopixel-admin-studio'); ?>
                                </label>
                                <label style="display: inline-block;">
                                    <input type="radio" name="toggler_mode" value="show" <?php checked($toggler_mode, 'show'); ?> />
                                    <?php esc_html_e('Show the switched-on items ONLY to the selected roles', 'gopixel-admin-studio'); ?>
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Roles', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <?php if (!empty($all_roles)) : ?>
                                    <?php foreach ($all_roles as $role_key => $role_data) : ?>
                                        <label style="margin-right: 16px; display: inline-block; font-size: 13px;">
                                            <input type="checkbox" name="toggler_roles[]" value="<?php echo esc_attr(strtolower($role_key)); ?>" <?php checked(in_array(strtolower($role_key), $toggler_roles, true)); ?> />
                                            <?php echo esc_html(translate_user_role($role_data['name'])); ?>
                                        </label>
                                    <?php endforeach; ?>
                                <?php else : ?>
                                    <em><?php esc_html_e('No editable roles found on this site.', 'gopixel-admin-studio'); ?></em>
                                <?php endif; ?>
                            </td>
                        </tr>
                    </table>

                    <div style="margin: 8px 0 14px; padding: 12px; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; background: rgba(255, 255, 255, 0.03); max-height: 480px; overflow: auto;">
                        <?php if (empty($live_menu)) : ?>
                            <p style="margin: 0; font-size: 13px; opacity: 0.75;"><?php esc_html_e('No admin menus are currently registered.', 'gopixel-admin-studio'); ?></p>
                        <?php else : ?>
                            <?php
                            $viewer_roles_lc = array_map('strtolower', array_map('strval', (array) wp_get_current_user()->roles));
                            $studio_hide_warning = ($toggler_mode === 'hide' && !empty(array_intersect($viewer_roles_lc, $toggler_roles)));
                            foreach ($live_menu as $live_item) :
                                if (!is_array($live_item) || count($live_item) < 3) { continue; }
                                $live_slug = (string) $live_item[2];
                                $live_classes = (string) ($live_item[4] ?? '');
                                if ($live_slug === '' || $live_slug === '#' || strpos($live_classes, 'wp-menu-separator') !== false) { continue; }
                                $is_studio_menu = ($live_slug === 'gopixel-admin-studio');
                                $live_name = trim(wp_strip_all_tags((string) $live_item[0]));
                                $live_key = $live_slug . '|';
                                $live_others = [];
                                if (!isset($current_combo_keys[$live_key])) {
                                    foreach (($rule_index[$live_key] ?? []) as $other_rule) {
                                        $live_others[] = $describe_rule($other_rule);
                                    }
                                }
                            ?>
                                <div class="mwp-flex-between" style="padding: 10px 14px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06); margin-bottom: 6px;">
                                    <div>
                                        <div style="font-weight: 700; font-size: 13px;">
                                            <?php echo esc_html($live_name); ?>
                                            <code style="font-size: 11px; opacity: 0.65;"><?php echo esc_html($live_slug); ?></code>
                                            <?php if ($is_studio_menu) : ?>
                                                <span style="font-size: 10px; font-weight: 700; color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.4); background: rgba(245, 158, 11, 0.12); border-radius: 6px; padding: 1px 6px; margin-left: 6px;"><?php esc_html_e('This plugin - protected', 'gopixel-admin-studio'); ?></span>
                                            <?php endif; ?>
                                        </div>
                                        <?php if ($is_studio_menu && $studio_hide_warning) : ?>
                                            <div style="font-size: 11px; color: #f59e0b; margin-top: 3px;">
                                                <?php esc_html_e('You selected your own role: the Studio menu stays visible to administrators, so you cannot lock yourself out of these settings.', 'gopixel-admin-studio'); ?>
                                            </div>
                                        <?php endif; ?>
                                        <?php if (!empty($live_others)) : ?>
                                            <div style="font-size: 11px; opacity: 0.65;"><?php echo esc_html(implode(' - ', array_filter($live_others))); ?></div>
                                        <?php endif; ?>
                                    </div>
                                    <label class="mwp-switch">
                                        <input type="checkbox" name="toggler_items[]" value="<?php echo esc_attr($live_key); ?>" <?php checked(isset($current_combo_keys[$live_key])); ?> />
                                        <span class="mwp-slider-toggle"></span>
                                    </label>
                                </div>
                                <?php foreach ((array) ($live_submenu[$live_slug] ?? []) as $live_sub) :
                                    if (!is_array($live_sub) || count($live_sub) < 3) { continue; }
                                    $live_sub_slug = (string) $live_sub[2];
                                    if ($live_sub_slug === '') { continue; }
                                    $live_sub_name = trim(wp_strip_all_tags((string) $live_sub[0]));
                                    $live_sub_key = $live_slug . '|' . $live_sub_slug;
                                    $live_sub_others = [];
                                    if (!isset($current_combo_keys[$live_sub_key])) {
                                        foreach (($rule_index[$live_sub_key] ?? []) as $other_rule) {
                                            $live_sub_others[] = $describe_rule($other_rule);
                                        }
                                    }
                                ?>
                                <div class="mwp-flex-between" style="padding: 8px 14px; border-radius: 10px; background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.05); margin: 0 0 6px 26px;">
                                    <div>
                                        <div style="font-weight: 600; font-size: 12px;">
                                            <span style="opacity: 0.55;">&#8627;</span>
                                            <?php echo esc_html($live_sub_name); ?>
                                            <code style="font-size: 11px; opacity: 0.65;"><?php echo esc_html($live_sub_slug); ?></code>
                                        </div>
                                        <?php if (!empty($live_sub_others)) : ?>
                                            <div style="font-size: 11px; opacity: 0.65;"><?php echo esc_html(implode(' - ', array_filter($live_sub_others))); ?></div>
                                        <?php endif; ?>
                                    </div>
                                    <label class="mwp-switch">
                                        <input type="checkbox" name="toggler_items[]" value="<?php echo esc_attr($live_sub_key); ?>" <?php checked(isset($current_combo_keys[$live_sub_key])); ?> />
                                        <span class="mwp-slider-toggle"></span>
                                    </label>
                                </div>
                                <?php endforeach; ?>
                            <?php endforeach; ?>
                        <?php endif; ?>
                    </div>

                    <button type="submit" class="mwp-btn-primary">
                        <span class="dashicons dashicons-saved"></span>
                        <span><?php esc_html_e('Apply Menu Item Toggles', 'gopixel-admin-studio'); ?></span>
                    </button>
                </form>
            </div>

            <div class="mwp-studio-card">
                <details>
                    <summary style="cursor: pointer; font-weight: 700; font-size: 14px;"><?php esc_html_e('Advanced: add a rule by slug', 'gopixel-admin-studio'); ?></summary>
                    <p style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('For menus that are not currently registered, for example from a plugin that is temporarily deactivated.', 'gopixel-admin-studio'); ?></p>
                    <form method="post" action="">
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                        <input type="hidden" name="mwp_studio_action" value="add_menu_rule" />

                        <table class="form-table">
                            <tr>
                                <th scope="row"><label for="menu_rule_menu"><?php esc_html_e('Top-level Menu Slug', 'gopixel-admin-studio'); ?></label></th>
                                <td>
                                    <input type="text" id="menu_rule_menu" name="menu_rule_menu" class="regular-text" list="mwp-menu-suggestions" placeholder="edit.php" required />
                                    <datalist id="mwp-menu-suggestions">
                                        <option value="index.php"><?php esc_html_e('Dashboard', 'gopixel-admin-studio'); ?></option>
                                        <option value="edit.php"><?php esc_html_e('Posts', 'gopixel-admin-studio'); ?></option>
                                        <option value="upload.php"><?php esc_html_e('Media', 'gopixel-admin-studio'); ?></option>
                                        <option value="edit.php?post_type=page"><?php esc_html_e('Pages', 'gopixel-admin-studio'); ?></option>
                                        <option value="edit-comments.php"><?php esc_html_e('Comments', 'gopixel-admin-studio'); ?></option>
                                        <option value="themes.php"><?php esc_html_e('Appearance', 'gopixel-admin-studio'); ?></option>
                                        <option value="plugins.php"><?php esc_html_e('Plugins', 'gopixel-admin-studio'); ?></option>
                                        <option value="users.php"><?php esc_html_e('Users', 'gopixel-admin-studio'); ?></option>
                                        <option value="tools.php"><?php esc_html_e('Tools', 'gopixel-admin-studio'); ?></option>
                                        <option value="options-general.php"><?php esc_html_e('Settings', 'gopixel-admin-studio'); ?></option>
                                    </datalist>
                                    <p class="description"><?php esc_html_e('The menu slug from the admin URL, e.g. edit.php (Posts), upload.php (Media), edit.php?post_type=page (Pages).', 'gopixel-admin-studio'); ?></p>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row"><label for="menu_rule_submenu"><?php esc_html_e('Submenu Slug (optional)', 'gopixel-admin-studio'); ?></label></th>
                                <td>
                                    <input type="text" id="menu_rule_submenu" name="menu_rule_submenu" class="regular-text" placeholder="<?php esc_attr_e('Leave empty to target the whole menu', 'gopixel-admin-studio'); ?>" />
                                    <p class="description"><?php esc_html_e('Target one item inside a menu, e.g. theme-editor.php under Appearance or options-writing.php under Settings.', 'gopixel-admin-studio'); ?></p>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row"><?php esc_html_e('Behaviour', 'gopixel-admin-studio'); ?></th>
                                <td>
                                    <select name="menu_rule_mode">
                                        <option value="hide"><?php esc_html_e('Hide the menu from the selected roles', 'gopixel-admin-studio'); ?></option>
                                        <option value="show"><?php esc_html_e('Show the menu ONLY to the selected roles', 'gopixel-admin-studio'); ?></option>
                                    </select>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row"><?php esc_html_e('Roles', 'gopixel-admin-studio'); ?></th>
                                <td>
                                    <?php if (!empty($all_roles)) : ?>
                                        <?php foreach ($all_roles as $role_key => $role_data) : ?>
                                            <label style="margin-right: 16px; display: inline-block; font-size: 13px;">
                                                <input type="checkbox" name="menu_rule_roles[]" value="<?php echo esc_attr(strtolower($role_key)); ?>" />
                                                <?php echo esc_html(translate_user_role($role_data['name'])); ?>
                                            </label>
                                        <?php endforeach; ?>
                                    <?php else : ?>
                                        <em><?php esc_html_e('No editable roles found on this site.', 'gopixel-admin-studio'); ?></em>
                                    <?php endif; ?>
                                </td>
                            </tr>
                        </table>

                        <button type="submit" class="mwp-btn-primary">
                            <span class="dashicons dashicons-plus-alt2"></span>
                            <span><?php esc_html_e('Add Rule', 'gopixel-admin-studio'); ?></span>
                        </button>
                    </form>
                </details>
            </div>
        </div>
        <?php
        echo '</div>';
    }

    public function render_firewall_page() {
        $this->render_tabs('firewall');
        $config = self::get_config();
        $fw = array_replace([
            'enabled' => false,
            'mode' => 'block',
            'countries' => [],
            'message' => 'Access from your region is not permitted.',
            'useCloudflareHeader' => false,
            // Opt-in: no visitor IP leaves the server unless an administrator
            // ticks the geolocation lookup on this screen.
            'lookupApi' => false,
        ], (array) ($config['firewall'] ?? []));
        $fw_enabled = !empty($fw['enabled']);
        $fw_mode = ($fw['mode'] ?? 'block') === 'allow' ? 'allow' : 'block';
        $selected = array_map('strtoupper', array_map('strval', (array) ($fw['countries'] ?? [])));
        $countries = [
            'AF' => 'Afghanistan',
            'AX' => 'Åland Islands',
            'AL' => 'Albania',
            'DZ' => 'Algeria',
            'AS' => 'American Samoa',
            'AD' => 'Andorra',
            'AO' => 'Angola',
            'AI' => 'Anguilla',
            'AQ' => 'Antarctica',
            'AG' => 'Antigua and Barbuda',
            'AR' => 'Argentina',
            'AM' => 'Armenia',
            'AW' => 'Aruba',
            'AU' => 'Australia',
            'AT' => 'Austria',
            'AZ' => 'Azerbaijan',
            'BS' => 'Bahamas',
            'BH' => 'Bahrain',
            'BD' => 'Bangladesh',
            'BB' => 'Barbados',
            'BY' => 'Belarus',
            'BE' => 'Belgium',
            'BZ' => 'Belize',
            'BJ' => 'Benin',
            'BM' => 'Bermuda',
            'BT' => 'Bhutan',
            'BO' => 'Bolivia',
            'BQ' => 'Bonaire, Sint Eustatius and Saba',
            'BA' => 'Bosnia and Herzegovina',
            'BW' => 'Botswana',
            'BR' => 'Brazil',
            'IO' => 'British Indian Ocean Territory',
            'VG' => 'British Virgin Islands',
            'BN' => 'Brunei',
            'BG' => 'Bulgaria',
            'BF' => 'Burkina Faso',
            'BI' => 'Burundi',
            'KH' => 'Cambodia',
            'CM' => 'Cameroon',
            'CA' => 'Canada',
            'CV' => 'Cape Verde',
            'KY' => 'Cayman Islands',
            'CF' => 'Central African Republic',
            'TD' => 'Chad',
            'CL' => 'Chile',
            'CN' => 'China',
            'CX' => 'Christmas Island',
            'CC' => 'Cocos Islands',
            'CO' => 'Colombia',
            'KM' => 'Comoros',
            'CK' => 'Cook Islands',
            'CR' => 'Costa Rica',
            'HR' => 'Croatia',
            'CU' => 'Cuba',
            'CW' => 'Curaçao',
            'CY' => 'Cyprus',
            'CZ' => 'Czechia',
            'CD' => 'DR Congo',
            'DK' => 'Denmark',
            'DJ' => 'Djibouti',
            'DM' => 'Dominica',
            'DO' => 'Dominican Republic',
            'EC' => 'Ecuador',
            'EG' => 'Egypt',
            'SV' => 'El Salvador',
            'GQ' => 'Equatorial Guinea',
            'ER' => 'Eritrea',
            'EE' => 'Estonia',
            'SZ' => 'Eswatini',
            'ET' => 'Ethiopia',
            'FK' => 'Falkland Islands',
            'FO' => 'Faroe Islands',
            'FJ' => 'Fiji',
            'FI' => 'Finland',
            'FR' => 'France',
            'GF' => 'French Guiana',
            'PF' => 'French Polynesia',
            'GA' => 'Gabon',
            'GM' => 'Gambia',
            'GE' => 'Georgia',
            'DE' => 'Germany',
            'GH' => 'Ghana',
            'GI' => 'Gibraltar',
            'GR' => 'Greece',
            'GL' => 'Greenland',
            'GD' => 'Grenada',
            'GP' => 'Guadeloupe',
            'GU' => 'Guam',
            'GT' => 'Guatemala',
            'GG' => 'Guernsey',
            'GN' => 'Guinea',
            'GW' => 'Guinea-Bissau',
            'GY' => 'Guyana',
            'HT' => 'Haiti',
            'HN' => 'Honduras',
            'HK' => 'Hong Kong',
            'HU' => 'Hungary',
            'IS' => 'Iceland',
            'IN' => 'India',
            'ID' => 'Indonesia',
            'IR' => 'Iran',
            'IQ' => 'Iraq',
            'IE' => 'Ireland',
            'IM' => 'Isle of Man',
            'IL' => 'Israel',
            'IT' => 'Italy',
            'CI' => 'Ivory Coast',
            'JM' => 'Jamaica',
            'JP' => 'Japan',
            'JE' => 'Jersey',
            'JO' => 'Jordan',
            'KZ' => 'Kazakhstan',
            'KE' => 'Kenya',
            'KI' => 'Kiribati',
            'XK' => 'Kosovo',
            'KW' => 'Kuwait',
            'KG' => 'Kyrgyzstan',
            'LA' => 'Laos',
            'LV' => 'Latvia',
            'LB' => 'Lebanon',
            'LS' => 'Lesotho',
            'LR' => 'Liberia',
            'LY' => 'Libya',
            'LI' => 'Liechtenstein',
            'LT' => 'Lithuania',
            'LU' => 'Luxembourg',
            'MO' => 'Macau',
            'MG' => 'Madagascar',
            'MW' => 'Malawi',
            'MY' => 'Malaysia',
            'MV' => 'Maldives',
            'ML' => 'Mali',
            'MT' => 'Malta',
            'MH' => 'Marshall Islands',
            'MQ' => 'Martinique',
            'MR' => 'Mauritania',
            'MU' => 'Mauritius',
            'YT' => 'Mayotte',
            'MX' => 'Mexico',
            'FM' => 'Micronesia',
            'MD' => 'Moldova',
            'MC' => 'Monaco',
            'MN' => 'Mongolia',
            'ME' => 'Montenegro',
            'MS' => 'Montserrat',
            'MA' => 'Morocco',
            'MZ' => 'Mozambique',
            'MM' => 'Myanmar',
            'NA' => 'Namibia',
            'NR' => 'Nauru',
            'NP' => 'Nepal',
            'NL' => 'Netherlands',
            'NC' => 'New Caledonia',
            'NZ' => 'New Zealand',
            'NI' => 'Nicaragua',
            'NE' => 'Niger',
            'NG' => 'Nigeria',
            'NU' => 'Niue',
            'NF' => 'Norfolk Island',
            'KP' => 'North Korea',
            'MK' => 'North Macedonia',
            'MP' => 'Northern Mariana Islands',
            'NO' => 'Norway',
            'OM' => 'Oman',
            'PK' => 'Pakistan',
            'PW' => 'Palau',
            'PS' => 'Palestine',
            'PA' => 'Panama',
            'PG' => 'Papua New Guinea',
            'PY' => 'Paraguay',
            'PE' => 'Peru',
            'PH' => 'Philippines',
            'PN' => 'Pitcairn',
            'PL' => 'Poland',
            'PT' => 'Portugal',
            'PR' => 'Puerto Rico',
            'QA' => 'Qatar',
            'CG' => 'Republic of the Congo',
            'RE' => 'Réunion',
            'RO' => 'Romania',
            'RU' => 'Russia',
            'RW' => 'Rwanda',
            'BL' => 'Saint Barthélemy',
            'SH' => 'Saint Helena',
            'KN' => 'Saint Kitts and Nevis',
            'LC' => 'Saint Lucia',
            'MF' => 'Saint Martin',
            'PM' => 'Saint Pierre and Miquelon',
            'VC' => 'Saint Vincent and the Grenadines',
            'WS' => 'Samoa',
            'SM' => 'San Marino',
            'ST' => 'São Tomé and Príncipe',
            'SA' => 'Saudi Arabia',
            'SN' => 'Senegal',
            'RS' => 'Serbia',
            'SC' => 'Seychelles',
            'SL' => 'Sierra Leone',
            'SG' => 'Singapore',
            'SX' => 'Sint Maarten',
            'SK' => 'Slovakia',
            'SI' => 'Slovenia',
            'SB' => 'Solomon Islands',
            'SO' => 'Somalia',
            'ZA' => 'South Africa',
            'GS' => 'South Georgia',
            'KR' => 'South Korea',
            'SS' => 'South Sudan',
            'ES' => 'Spain',
            'LK' => 'Sri Lanka',
            'SD' => 'Sudan',
            'SR' => 'Suriname',
            'SJ' => 'Svalbard and Jan Mayen',
            'SE' => 'Sweden',
            'CH' => 'Switzerland',
            'SY' => 'Syria',
            'TW' => 'Taiwan',
            'TJ' => 'Tajikistan',
            'TZ' => 'Tanzania',
            'TH' => 'Thailand',
            'TL' => 'Timor-Leste',
            'TG' => 'Togo',
            'TK' => 'Tokelau',
            'TO' => 'Tonga',
            'TT' => 'Trinidad and Tobago',
            'TN' => 'Tunisia',
            'TR' => 'Turkey',
            'TM' => 'Turkmenistan',
            'TC' => 'Turks and Caicos Islands',
            'TV' => 'Tuvalu',
            'UG' => 'Uganda',
            'UA' => 'Ukraine',
            'AE' => 'United Arab Emirates',
            'GB' => 'United Kingdom',
            'US' => 'United States',
            'UY' => 'Uruguay',
            'UZ' => 'Uzbekistan',
            'VU' => 'Vanuatu',
            'VA' => 'Vatican City',
            'VE' => 'Venezuela',
            'VN' => 'Vietnam',
            'WF' => 'Wallis and Futuna',
            'EH' => 'Western Sahara',
            'YE' => 'Yemen',
            'ZM' => 'Zambia',
            'ZW' => 'Zimbabwe',
        ];
        $selected_count = count($selected);
        ?>
        <div style="max-width: 960px;">
            <div class="mwp-studio-card">
                <div class="mwp-flex-between" style="margin-bottom: 20px;">
                    <div class="mwp-flex-align">
                        <div class="mwp-icon-box" style="background: rgba(239, 68, 68, 0.2); color: #f87171;">
                            <span class="dashicons dashicons-shield-alt"></span>
                        </div>
                        <div>
                            <h2 class="mwp-card-title"><?php esc_html_e('Country-Level Firewall', 'gopixel-admin-studio'); ?></h2>
                            <p class="mwp-card-desc"><?php esc_html_e('Block entire countries from the public site - or allowlist only the ones you serve. Visitors are matched by IP geolocation; logged-in users, WP-Cron and WP-CLI are always exempt.', 'gopixel-admin-studio'); ?></p>
                        </div>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12px;">
                    <?php if ($fw_enabled) : ?>
                        <span style="font-weight: 800; color: #34d399;">&#9679; <?php esc_html_e('Protection Active', 'gopixel-admin-studio'); ?></span>
                        <span style="opacity: 0.75;">
                            <?php echo esc_html(sprintf(
                                $fw_mode === 'allow'
                                    /* translators: %d: number of countries. */
                                    ? esc_html__('Allow-listing %d countries - everyone else is blocked.', 'gopixel-admin-studio')
                                    /* translators: %d: number of countries. */
                                    : esc_html__('Blocking %d countries - everyone else passes.', 'gopixel-admin-studio'),
                                $selected_count
                            )); ?>
                        </span>
                    <?php else : ?>
                        <span style="font-weight: 800; opacity: 0.6;">&#9679; <?php esc_html_e('Firewall Disabled', 'gopixel-admin-studio'); ?></span>
                        <span style="opacity: 0.75;"><?php esc_html_e('No visitors are blocked by country right now.', 'gopixel-admin-studio'); ?></span>
                    <?php endif; ?>
                </div>
            </div>

            <form method="post" action="">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="save_firewall" />

                <div class="mwp-studio-card">
                    <h2 class="mwp-card-title" style="margin-top: 0;"><?php esc_html_e('Protection Mode', 'gopixel-admin-studio'); ?></h2>
                    <div class="mwp-flex-between" style="padding: 12px 16px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06); margin-bottom: 14px;">
                        <div>
                            <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Enable Geo Firewall', 'gopixel-admin-studio'); ?></div>
                            <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Enforce the country rule below on every front-end request.', 'gopixel-admin-studio'); ?></div>
                        </div>
                        <label class="mwp-switch">
                            <input type="checkbox" name="fw_enabled" value="1" <?php checked($fw_enabled); ?> />
                            <span class="mwp-slider-toggle"></span>
                        </label>
                    </div>
                    <select name="fw_mode" style="min-width: 380px; max-width: 100%;">
                        <option value="block" <?php selected($fw_mode, 'block'); ?>><?php esc_html_e('Block visitors from the selected countries (everyone else passes)', 'gopixel-admin-studio'); ?></option>
                        <option value="allow" <?php selected($fw_mode, 'allow'); ?>><?php esc_html_e('Allow ONLY the selected countries (everyone else is blocked)', 'gopixel-admin-studio'); ?></option>
                    </select>
                </div>

                <div class="mwp-studio-card">
                    <div class="mwp-flex-between" style="margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
                        <h2 class="mwp-card-title" style="margin: 0;"><?php esc_html_e('Countries', 'gopixel-admin-studio'); ?> (<span id="mwp-fw-count"><?php echo esc_html((string) $selected_count); ?></span> <?php esc_html_e('selected', 'gopixel-admin-studio'); ?>)</h2>
                        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                            <input type="search" id="mwp-fw-country-search" placeholder="<?php esc_attr_e('Search countries...', 'gopixel-admin-studio'); ?>" style="min-width: 220px;" />
                            <button type="button" id="mwp-fw-select-all" class="mwp-btn-secondary"><?php esc_html_e('Select All', 'gopixel-admin-studio'); ?></button>
                            <button type="button" id="mwp-fw-deselect-all" class="mwp-btn-secondary"><?php esc_html_e('Deselect All', 'gopixel-admin-studio'); ?></button>
                        </div>
                    </div>
                    <input type="hidden" name="fw_countries_present" value="1" />
                    <div id="mwp-fw-country-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 2px 14px; max-height: 320px; overflow: auto; padding: 12px; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; background: rgba(255, 255, 255, 0.03);">
                        <?php foreach ($countries as $country_code => $country_name) : ?>
                        <label class="mwp-fw-country" data-name="<?php echo esc_attr(strtolower($country_code . ' ' . $country_name)); ?>" style="display: flex; align-items: center; gap: 6px; font-size: 12px; padding: 2px 0;">
                            <input type="checkbox" class="mwp-fw-country-cb" name="fw_countries[]" value="<?php echo esc_attr($country_code); ?>" <?php checked(in_array($country_code, $selected, true)); ?> />
                            <span><?php echo esc_html($country_name); ?></span>
                            <code style="font-size: 10px; opacity: 0.6;"><?php echo esc_html($country_code); ?></code>
                        </label>
                        <?php endforeach; ?>
                    </div>
                </div>

                <div class="mwp-studio-card">
                    <h2 class="mwp-card-title" style="margin-top: 0;"><?php esc_html_e('Visitor Experience & Detection', 'gopixel-admin-studio'); ?></h2>
                    <table class="form-table">
                        <tr>
                            <th scope="row"><label for="fw_message"><?php esc_html_e('Blocked Message', 'gopixel-admin-studio'); ?></label></th>
                            <td>
                                <input type="text" id="fw_message" name="fw_message" class="large-text" value="<?php echo esc_attr((string) ($fw['message'] ?? '')); ?>" />
                                <p class="description"><?php esc_html_e('Shown on the 403 screen to visitors whose country is not permitted.', 'gopixel-admin-studio'); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Detection', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 6px;">
                                    <input type="checkbox" name="fw_cf_header" value="1" <?php checked(!empty($fw['useCloudflareHeader'])); ?> />
                                    <?php esc_html_e('Trust the Cloudflare CF-IPCountry header when the site is behind Cloudflare (fastest, no external request; only honoured when the request comes from a Cloudflare address)', 'gopixel-admin-studio'); ?>
                                </label>
                                <label style="display: block;">
                                    <input type="checkbox" name="fw_lookup_api" value="1" <?php checked(!empty($fw['lookupApi'])); ?> />
                                    <?php esc_html_e('Opt-in: fall back to an HTTPS IP geolocation lookup when no Cloudflare header is present. Off by default - only when you enable it is the visitor IP sent to ipwho.is (cached 12 hours, unknown locations fail open). Leave it off if visitor IPs must never leave your server; define("MWPAS_DISABLE_GEO_LOOKUP", true); in wp-config.php disables the lookup site-wide.', 'gopixel-admin-studio'); ?>
                                </label>
                            </td>
                        </tr>
                    </table>
                </div>

                <button type="submit" class="mwp-btn-primary">
                    <span class="dashicons dashicons-saved"></span>
                    <span><?php esc_html_e('Save Firewall Settings', 'gopixel-admin-studio'); ?></span>
                </button>
            </form>

            <?php ob_start(); ?>
            (function() {
                var search = document.getElementById('mwp-fw-country-search');
                var grid = document.getElementById('mwp-fw-country-grid');
                var count = document.getElementById('mwp-fw-count');
                var selectAll = document.getElementById('mwp-fw-select-all');
                var deselectAll = document.getElementById('mwp-fw-deselect-all');

                function refreshCount() {
                    if (!grid || !count) return;
                    var boxes = grid.querySelectorAll('.mwp-fw-country-cb');
                    var n = 0;
                    for (var i = 0; i < boxes.length; i++) {
                        if (boxes[i].checked) { n++; }
                    }
                    count.textContent = n;
                }

                if (search && grid) {
                    search.addEventListener('input', function() {
                        var q = search.value.toLowerCase();
                        var labels = grid.querySelectorAll('.mwp-fw-country');
                        for (var i = 0; i < labels.length; i++) {
                            var hit = labels[i].getAttribute('data-name').indexOf(q) !== -1;
                            labels[i].style.display = hit ? 'flex' : 'none';
                        }
                    });
                }

                if (grid) {
                    grid.addEventListener('change', function(e) {
                        if (e.target && e.target.classList && e.target.classList.contains('mwp-fw-country-cb')) {
                            refreshCount();
                        }
                    });
                }

                function setAllCountries(state) {
                    if (!grid) { return; }
                    var boxes = grid.querySelectorAll('.mwp-fw-country-cb');
                    for (var i = 0; i < boxes.length; i++) { boxes[i].checked = state; }
                    refreshCount();
                }

                if (selectAll && grid) {
                    selectAll.addEventListener('click', function() { setAllCountries(true); });
                }

                if (deselectAll && grid) {
                    deselectAll.addEventListener('click', function() { setAllCountries(false); });
                }
            })();
            <?php self::print_inline_script('mwp-fw-country-grid-inline', ob_get_clean()); ?>
        </div>
        <?php
        echo '</div>';
    }

    public function render_footer_page() {
        $this->render_tabs('footer');
        $config = self::get_config();
        $theme = $config['theme'] ?? [];
        $footer_left = $theme['customFooterLeft'] ?? '';
        $footer_right = $theme['customFooterRight'] ?? '';
        ?>
        <div style="max-width: 960px;">
            <div class="mwp-studio-card">
                <div class="mwp-flex-between" style="margin-bottom: 20px;">
                    <div class="mwp-flex-align">
                        <div class="mwp-icon-box" style="background: rgba(16, 185, 129, 0.2); color: #34d399;">
                            <span class="dashicons dashicons-editor-insertmore"></span>
                        </div>
                        <div>
                            <h2 class="mwp-card-title"><?php esc_html_e('Custom Admin Footer Branding', 'gopixel-admin-studio'); ?></h2>
                            <p class="mwp-card-desc"><?php esc_html_e('White-label the bottom footer across all WordPress admin screens with custom copyright, company credits, and dynamic tags.', 'gopixel-admin-studio'); ?></p>
                        </div>
                    </div>
                </div>

                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="save_admin_footer" />

                    <!-- Macro Pills Helper -->
                    <div style="margin-bottom: 20px; padding: 14px 18px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08);">
                        <div style="font-size: 12px; font-weight: 700; margin-bottom: 8px; text-transform: uppercase; opacity: 0.8;">
                            <?php esc_html_e('Clickable Dynamic Replacement Tags (Insert into inputs):', 'gopixel-admin-studio'); ?>
                        </div>
                        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                            <button type="button" class="button button-small" onclick="insertFooterTag('{year}');" style="font-family: monospace; font-size: 11px;">{year} (<?php echo esc_html(wp_date('Y')); ?>)</button>
                            <button type="button" class="button button-small" onclick="insertFooterTag('{site_name}');" style="font-family: monospace; font-size: 11px;">{site_name} (<?php echo esc_html(get_bloginfo('name')); ?>)</button>
                            <button type="button" class="button button-small" onclick="insertFooterTag('{wp_version}');" style="font-family: monospace; font-size: 11px;">{wp_version} (v<?php echo esc_html(get_bloginfo('version')); ?>)</button>
                            <button type="button" class="button button-small" onclick="insertFooterTag('{php_version}');" style="font-family: monospace; font-size: 11px;">{php_version} (PHP <?php echo esc_html(phpversion()); ?>)</button>
                        </div>
                    </div>

                    <div style="margin-bottom: 20px;">
                        <label for="mwp_footer_left_input" style="display: block; font-weight: 700; font-size: 14px; margin-bottom: 6px;">
                            <?php esc_html_e('Footer Left Branding (Replaces "Thank you for creating with WordPress")', 'gopixel-admin-studio'); ?>
                        </label>
                        <input type="text" id="mwp_footer_left_input" name="theme_custom_footer_left" value="<?php echo esc_attr($footer_left); ?>" class="mwp-input large-text" placeholder="e.g. Crafted with care by {site_name} &bull; &copy; {year}" style="width: 100%;" oninput="updateFooterPreview();" />
                        <p style="font-size: 12px; opacity: 0.7; margin-top: 4px;"><?php esc_html_e('HTML links and markup are supported.', 'gopixel-admin-studio'); ?></p>
                    </div>

                    <div style="margin-bottom: 24px;">
                        <label for="mwp_footer_right_input" style="display: block; font-weight: 700; font-size: 14px; margin-bottom: 6px;">
                            <?php esc_html_e('Footer Right Version Text (Replaces standard WordPress version indicator)', 'gopixel-admin-studio'); ?>
                        </label>
                        <input type="text" id="mwp_footer_right_input" name="theme_custom_footer_right" value="<?php echo esc_attr($footer_right); ?>" class="mwp-input large-text" placeholder="e.g. Enterprise v2.4 &bull; {php_version}" style="width: 100%;" oninput="updateFooterPreview();" />
                    </div>

                    <!-- Live Real-Time Interactive Footer Preview -->
                    <div style="margin-bottom: 24px;">
                        <div style="font-size: 12px; font-weight: 700; margin-bottom: 8px; text-transform: uppercase; opacity: 0.8;">
                            <?php esc_html_e('Real-Time Admin Footer Preview:', 'gopixel-admin-studio'); ?>
                        </div>
                        <div id="mwp-live-footer-preview" style="padding: 16px 20px; border-radius: 12px; background: rgba(0, 0, 0, 0.4); border: 1px solid rgba(255, 255, 255, 0.1); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 13px;">
                            <span id="mwp-preview-left-text" style="color: rgba(255, 255, 255, 0.85);">
                                <?php echo $footer_left ? wp_kses_post($footer_left) : esc_html(sprintf(/* translators: %s: site name. */ __('Crafted with care by %s', 'gopixel-admin-studio'), get_bloginfo('name'))); ?>
                            </span>
                            <span id="mwp-preview-right-text" style="font-weight: 600; color: rgba(255, 255, 255, 0.6); font-size: 12px;">
                                <?php echo $footer_right ? esc_html($footer_right) : 'WordPress ' . esc_html(get_bloginfo('version')); ?>
                            </span>
                        </div>
                    </div>

                    <button type="submit" class="mwp-btn-primary">
                        <span class="dashicons dashicons-saved"></span>
                        <span><?php esc_html_e('Save Admin Footer Settings', 'gopixel-admin-studio'); ?></span>
                    </button>
                </form>
            </div>
        </div>

        <?php ob_start(); ?>
        function insertFooterTag(tag) {
            const input = document.getElementById('mwp_footer_left_input');
            if (!input) return;
            const start = input.selectionStart || input.value.length;
            const end = input.selectionEnd || input.value.length;
            input.value = input.value.substring(0, start) + tag + input.value.substring(end);
            input.focus();
            updateFooterPreview();
        }
        function updateFooterPreview() {
            const leftInput = document.getElementById('mwp_footer_left_input');
            const rightInput = document.getElementById('mwp_footer_right_input');
            const previewLeft = document.getElementById('mwp-preview-left-text');
            const previewRight = document.getElementById('mwp-preview-right-text');
            if (previewLeft && leftInput) {
                previewLeft.textContent = leftInput.value.trim() || 'Default Left Footer text';
            }
            if (previewRight && rightInput) {
                previewRight.textContent = rightInput.value.trim() || 'Default Right Footer text';
            }
        }
        <?php self::print_inline_script('mwp-footer-tags-inline', ob_get_clean()); ?>
        <?php
        echo '</div>';
    }

    public function render_white_label_page() {
        $this->render_tabs('white-label');
        $config = self::get_config();
        $wl = (array) ($config['whiteLabel'] ?? []);
        $enabled = !empty($wl['enabled']);
        $admin_bar_logo = $wl['adminBarLogo'] ?? 'keep';
        ?>
        <div style="max-width: 960px;">
            <div class="mwp-studio-card">
                <div class="mwp-flex-between" style="margin-bottom: 20px;">
                    <div class="mwp-flex-align">
                        <div class="mwp-icon-box" style="background: rgba(139, 92, 246, 0.2); color: #a78bfa;">
                            <span class="dashicons dashicons-tag"></span>
                        </div>
                        <div>
                            <h2 class="mwp-card-title"><?php esc_html_e('White Label', 'gopixel-admin-studio'); ?></h2>
                            <p class="mwp-card-desc"><?php esc_html_e('Optionally replace WordPress branding with your own. Everything is opt-in: with the master switch off, this plugin changes nothing.', 'gopixel-admin-studio'); ?></p>
                        </div>
                    </div>
                    <span class="mwp-pill-badge" style="background: <?php echo $enabled ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.2)'; ?>; color: <?php echo $enabled ? '#34d399' : '#94a3b8'; ?>;">
                        <?php echo $enabled ? esc_html__('ACTIVE', 'gopixel-admin-studio') : esc_html__('OFF', 'gopixel-admin-studio'); ?>
                    </span>
                </div>

                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="save_white_label" />

                    <div style="margin-bottom: 24px; padding: 16px 18px; border-radius: 12px; background: rgba(139, 92, 246, 0.08); border: 1px solid rgba(139, 92, 246, 0.3);">
                        <label style="display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 14px; cursor: pointer;">
                            <input type="checkbox" name="wl_enabled" value="1" <?php checked($enabled); ?> />
                            <span><?php esc_html_e('Enable White Label', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <p style="font-size: 12px; opacity: 0.75; margin: 6px 0 0 26px;"><?php esc_html_e('Master switch. When disabled, no filters, styles or menu changes from this page are applied.', 'gopixel-admin-studio'); ?></p>
                    </div>

                    <h3 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px;"><?php esc_html_e('Brand Identity', 'gopixel-admin-studio'); ?></h3>
                    <div class="mwp-grid-2" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 10px;">
                        <div>
                            <label for="mwp_wl_brand_name" style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Brand Name', 'gopixel-admin-studio'); ?></label>
                            <input type="text" id="mwp_wl_brand_name" name="wl_brand_name" value="<?php echo esc_attr($wl['brandName'] ?? ''); ?>" class="mwp-input large-text" placeholder="<?php esc_attr_e('Blank uses the site name', 'gopixel-admin-studio'); ?>" style="width: 100%;" />
                        </div>
                        <div>
                            <label for="mwp_wl_brand_url" style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Brand URL', 'gopixel-admin-studio'); ?></label>
                            <input type="url" id="mwp_wl_brand_url" name="wl_brand_url" value="<?php echo esc_attr($wl['brandUrl'] ?? ''); ?>" class="mwp-input large-text" placeholder="https://example.com" style="width: 100%;" />
                        </div>
                    </div>
                    <div style="margin-bottom: 24px;">
                        <label for="mwp_wl_brand_logo" style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Brand Logo URL', 'gopixel-admin-studio'); ?></label>
                        <input type="url" id="mwp_wl_brand_logo" name="wl_brand_logo_url" value="<?php echo esc_attr($wl['brandLogoUrl'] ?? ''); ?>" class="mwp-input large-text" placeholder="https://example.com/logo.svg" style="width: 100%;" />
                        <p style="font-size: 12px; opacity: 0.7; margin-top: 4px;"><?php esc_html_e('Used in the admin bar and on the login screen when a WordPress logo is replaced.', 'gopixel-admin-studio'); ?></p>
                    </div>

                    <h3 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px;"><?php esc_html_e('Admin Bar & Footer', 'gopixel-admin-studio'); ?></h3>
                    <div style="margin-bottom: 16px;">
                        <label for="mwp_wl_admin_bar_logo" style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Admin-bar WordPress logo', 'gopixel-admin-studio'); ?></label>
                        <select id="mwp_wl_admin_bar_logo" name="wl_admin_bar_logo" class="mwp-input" style="min-width: 260px;">
                            <option value="keep" <?php selected($admin_bar_logo, 'keep'); ?>><?php esc_html_e('Keep WordPress logo', 'gopixel-admin-studio'); ?></option>
                            <option value="replace" <?php selected($admin_bar_logo, 'replace'); ?>><?php esc_html_e('Replace with my brand', 'gopixel-admin-studio'); ?></option>
                            <option value="hide" <?php selected($admin_bar_logo, 'hide'); ?>><?php esc_html_e('Hide it entirely', 'gopixel-admin-studio'); ?></option>
                        </select>
                    </div>
                    <div class="mwp-grid-2" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; margin-bottom: 16px;">
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_remove_wp_bar_items" value="1" <?php checked(!empty($wl['removeWpBarItems'])); ?> />
                            <span><?php esc_html_e('Remove WordPress.org links (About, Docs, Support, Feedback)', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_replace_footer" value="1" <?php checked(!empty($wl['replaceFooter'])); ?> />
                            <span><?php esc_html_e('Replace the default admin footer credit', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_hide_wp_version" value="1" <?php checked(!empty($wl['hideWpVersion'])); ?> />
                            <span><?php esc_html_e('Hide the WordPress version in the footer', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_replace_admin_titles" value="1" <?php checked(!empty($wl['replaceAdminTitles'])); ?> />
                            <span><?php esc_html_e('Replace WordPress in browser tab titles', 'gopixel-admin-studio'); ?></span>
                        </label>
                    </div>
                    <div style="margin-bottom: 24px;">
                        <label for="mwp_wl_footer_text" style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Custom Footer Text', 'gopixel-admin-studio'); ?></label>
                        <input type="text" id="mwp_wl_footer_text" name="wl_footer_text" value="<?php echo esc_attr($wl['footerText'] ?? ''); ?>" class="mwp-input large-text" placeholder="<?php esc_attr_e('Blank uses the brand name', 'gopixel-admin-studio'); ?>" style="width: 100%;" />
                    </div>

                    <h3 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px;"><?php esc_html_e('Login Screen', 'gopixel-admin-studio'); ?></h3>
                    <div class="mwp-grid-2" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; margin-bottom: 24px;">
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_replace_login_branding" value="1" <?php checked(!empty($wl['replaceLoginBranding'])); ?> />
                            <span><?php esc_html_e('Replace login logo link, title and heading', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_remove_login_back_link" value="1" <?php checked(!empty($wl['removeLoginBackLink'])); ?> />
                            <span><?php esc_html_e('Hide the Back to site link', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_remove_login_language_switcher" value="1" <?php checked(!empty($wl['removeLoginLanguageSwitcher'])); ?> />
                            <span><?php esc_html_e('Hide the login language switcher', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_replace_wp_strings" value="1" <?php checked(!empty($wl['replaceWpStrings'])); ?> />
                            <span><?php esc_html_e('Replace WordPress in core admin wording', 'gopixel-admin-studio'); ?></span>
                        </label>
                    </div>

                    <h3 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px;"><?php esc_html_e('Dashboard & Updates', 'gopixel-admin-studio'); ?></h3>
                    <div class="mwp-grid-2" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; margin-bottom: 24px;">
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_hide_dashboard_news" value="1" <?php checked(!empty($wl['hideDashboardNews'])); ?> />
                            <span><?php esc_html_e('Remove the WordPress Events and News widget', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_hide_dashboard_at_a_glance" value="1" <?php checked(!empty($wl['hideDashboardAtAGlance'])); ?> />
                            <span><?php esc_html_e('Remove the At a Glance widget', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_remove_welcome_panel" value="1" <?php checked(!empty($wl['removeWelcomePanel'])); ?> />
                            <span><?php esc_html_e('Remove the dashboard welcome panel', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_remove_update_ui" value="1" <?php checked(!empty($wl['removeUpdateUi'])); ?> />
                            <span><?php esc_html_e('Hide Updates menu and admin-bar link from non-administrators', 'gopixel-admin-studio'); ?></span>
                        </label>
                    </div>

                    <h3 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px;"><?php esc_html_e('Emails & Studio Name', 'gopixel-admin-studio'); ?></h3>
                    <div class="mwp-grid-2" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px;">
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_replace_email_from_name" value="1" <?php checked(!empty($wl['replaceEmailFromName'])); ?> />
                            <span><?php esc_html_e('Replace the WordPress email sender name', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="wl_rename_studio" value="1" <?php checked(!empty($wl['renameStudio'])); ?> />
                            <span><?php esc_html_e('Rename the GoPixel Studio menu and pages', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <div>
                            <label for="mwp_wl_email_from_name" style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Email Sender Name', 'gopixel-admin-studio'); ?></label>
                            <input type="text" id="mwp_wl_email_from_name" name="wl_email_from_name" value="<?php echo esc_attr($wl['emailFromName'] ?? ''); ?>" class="mwp-input large-text" placeholder="<?php esc_attr_e('Blank uses the brand name', 'gopixel-admin-studio'); ?>" style="width: 100%;" />
                        </div>
                        <div>
                            <label for="mwp_wl_studio_name" style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Studio Name', 'gopixel-admin-studio'); ?></label>
                            <input type="text" id="mwp_wl_studio_name" name="wl_studio_name" value="<?php echo esc_attr($wl['studioName'] ?? ''); ?>" class="mwp-input large-text" placeholder="<?php esc_attr_e('Blank uses the brand name', 'gopixel-admin-studio'); ?>" style="width: 100%;" />
                        </div>
                    </div>

                    <button type="submit" class="mwp-btn-primary">
                        <span class="dashicons dashicons-saved"></span>
                        <span><?php esc_html_e('Save White Label Settings', 'gopixel-admin-studio'); ?></span>
                    </button>
                </form>
            </div>
        </div>
        <?php
        echo '</div>';
    }

    public function render_login_page() {
        $this->render_tabs('login');
        $config = self::get_config();
        $login = (array) ($config['login'] ?? []);
        $change_url = !empty($login['changeLoginUrl']);
        $slug = $login['loginSlug'] ?? 'admin-portal';
        $redirect_404 = !empty($login['loginRedirect404']);
        $id_type = $login['loginIdType'] ?? 'both';
        $custom_logo_url = $login['customLogoUrl'] ?? '';
        $logo_pos = $login['logoPosition'] ?? 'center';
        $logo_width = $login['logoWidth'] ?? 180;
        $logo_height = $login['logoHeight'] ?? 60;
        $logo_link = $login['logoUrl'] ?? '';
        $enable_html = !empty($login['enableCustomHtml']);
        $html_content = $login['customHtmlContent'] ?? '';
        $html_pos = $login['customHtmlPosition'] ?? 'above-form';
        $bg_type = $login['backgroundType'] ?? 'glass';
        $bg_img = $login['backgroundImageUrl'] ?? '';
        ?>
        <div style="max-width: 1000px;">
            <div class="mwp-studio-card">
                <div class="mwp-flex-between" style="margin-bottom: 20px;">
                    <div class="mwp-flex-align">
                        <div class="mwp-icon-box" style="background: rgba(236, 72, 153, 0.2); color: #f472b6;">
                            <span class="dashicons dashicons-lock"></span>
                        </div>
                        <div>
                            <h2 class="mwp-card-title"><?php esc_html_e('Login Customizer & URL Cloaking', 'gopixel-admin-studio'); ?></h2>
                            <p class="mwp-card-desc"><?php esc_html_e('Customize your WordPress login portal with custom branding, custom HTML notices, glassmorphic styling, and secret login slugs.', 'gopixel-admin-studio'); ?></p>
                        </div>
                    </div>
                    <?php if ($change_url) : ?>
                        <span class="mwp-status-pill is-active">
                            <span class="mwp-pulse-dot"></span>
                            <span><?php echo esc_html('/' . $slug); ?></span>
                        </span>
                    <?php endif; ?>
                </div>

                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="save_login" />

                    <!-- Section 1: Security & URL Cloaking -->
                    <div style="margin-bottom: 24px; padding: 18px; border-radius: 12px; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.06);">
                        <h3 style="margin: 0 0 14px 0; font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <span class="dashicons dashicons-shield"></span>
                            <span><?php esc_html_e('Login URL Cloaking & Security', 'gopixel-admin-studio'); ?></span>
                        </h3>

                        <div class="mwp-flex-between" style="padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.06);">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Enable Custom Login Slug', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Changes the default /wp-login.php entrance to your chosen secret slug.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="login_change_url" value="1" <?php checked($change_url); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px;">
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Custom Login Slug', 'gopixel-admin-studio'); ?></label>
                                <div style="display: flex; align-items: center; gap: 6px;">
                                    <span style="font-size: 13px; opacity: 0.6; font-family: monospace;"><?php echo esc_html(home_url('/')); ?></span>
                                    <input type="text" name="login_slug" value="<?php echo esc_attr($slug); ?>" class="mwp-input" placeholder="admin-portal" style="flex: 1;" />
                                </div>
                            </div>
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Allowed Login Identifier', 'gopixel-admin-studio'); ?></label>
                                <select name="login_id_type" class="mwp-select" style="width: 100%;">
                                    <option value="both" <?php selected($id_type, 'both'); ?>><?php esc_html_e('Username OR Email (Standard)', 'gopixel-admin-studio'); ?></option>
                                    <option value="username" <?php selected($id_type, 'username'); ?>><?php esc_html_e('Username Only', 'gopixel-admin-studio'); ?></option>
                                    <option value="email" <?php selected($id_type, 'email'); ?>><?php esc_html_e('Email Address Only', 'gopixel-admin-studio'); ?></option>
                                </select>
                            </div>
                        </div>

                        <div class="mwp-flex-between">
                            <div>
                                <div style="font-weight: 700; font-size: 14px;"><?php esc_html_e('Redirect Direct /wp-login.php Requests to 404', 'gopixel-admin-studio'); ?></div>
                                <div style="font-size: 12px; opacity: 0.7;"><?php esc_html_e('Sends direct wp-login.php visits to a 404 page. Login POSTs are still accepted so other plugins keep working, so this stops scanners, not a targeted attacker.', 'gopixel-admin-studio'); ?></div>
                            </div>
                            <label class="mwp-switch">
                                <input type="checkbox" name="login_redirect_404" value="1" <?php checked($redirect_404); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>
                    </div>

                    <!-- Section 2: Branding & Logo -->
                    <div style="margin-bottom: 24px; padding: 18px; border-radius: 12px; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.06);">
                        <h3 style="margin: 0 0 14px 0; font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <span class="dashicons dashicons-art"></span>
                            <span><?php esc_html_e('Logo & Visual Branding', 'gopixel-admin-studio'); ?></span>
                        </h3>

                        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 16px; margin-bottom: 14px;">
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Custom Logo Image URL', 'gopixel-admin-studio'); ?></label>
                                <input type="url" id="login_custom_logo_url" name="login_custom_logo_url" value="<?php echo esc_attr($custom_logo_url); ?>" class="mwp-input large-text" placeholder="https://example.com/wp-content/uploads/logo.png" style="width: 100%;" oninput="updateLoginPreview();" />
                            </div>
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Logo Alignment', 'gopixel-admin-studio'); ?></label>
                                <select name="login_logo_position" class="mwp-select" style="width: 100%;">
                                    <option value="center" <?php selected($logo_pos, 'center'); ?>><?php esc_html_e('Center Aligned', 'gopixel-admin-studio'); ?></option>
                                    <option value="left" <?php selected($logo_pos, 'left'); ?>><?php esc_html_e('Left Aligned', 'gopixel-admin-studio'); ?></option>
                                    <option value="right" <?php selected($logo_pos, 'right'); ?>><?php esc_html_e('Right Aligned', 'gopixel-admin-studio'); ?></option>
                                </select>
                            </div>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px;">
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Logo Width (px)', 'gopixel-admin-studio'); ?></label>
                                <input type="number" name="login_logo_width" value="<?php echo esc_attr($logo_width); ?>" min="30" max="500" class="mwp-input" style="width: 100%;" />
                            </div>
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Logo Height (px)', 'gopixel-admin-studio'); ?></label>
                                <input type="number" name="login_logo_height" value="<?php echo esc_attr($logo_height); ?>" min="20" max="300" class="mwp-input" style="width: 100%;" />
                            </div>
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Logo Destination URL', 'gopixel-admin-studio'); ?></label>
                                <input type="url" name="login_logo_url" value="<?php echo esc_attr($logo_link); ?>" class="mwp-input" placeholder="<?php echo esc_url(home_url('/')); ?>" style="width: 100%;" />
                            </div>
                        </div>
                    </div>

                    <!-- Section 3: Custom HTML Notice & Presets -->
                    <div style="margin-bottom: 24px; padding: 18px; border-radius: 12px; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.06);">
                        <div class="mwp-flex-between" style="margin-bottom: 14px;">
                            <h3 style="margin: 0; font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                                <span class="dashicons dashicons-editor-code"></span>
                                <span><?php esc_html_e('Custom HTML Notice & Announcements', 'gopixel-admin-studio'); ?></span>
                            </h3>
                            <label class="mwp-switch">
                                <input type="checkbox" name="login_enable_custom_html" value="1" <?php checked($enable_html); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <!-- One-Click Preset Buttons -->
                        <div style="margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                            <span style="font-size: 12px; font-weight: 700; opacity: 0.7;"><?php esc_html_e('Quick Presets:', 'gopixel-admin-studio'); ?></span>
                            <button type="button" class="button button-small" onclick="applyHtmlPreset('banner');"><?php esc_html_e('Security Notice', 'gopixel-admin-studio'); ?></button>
                            <button type="button" class="button button-small" onclick="applyHtmlPreset('support');"><?php esc_html_e('Help & Support Desk', 'gopixel-admin-studio'); ?></button>
                            <button type="button" class="button button-small" onclick="applyHtmlPreset('terms');"><?php esc_html_e('Terms of Access', 'gopixel-admin-studio'); ?></button>
                        </div>

                        <div style="display: grid; grid-template-columns: 3fr 1fr; gap: 16px;">
                            <div>
                                <textarea id="login_custom_html_content" name="login_custom_html_content" rows="4" class="mwp-textarea large-text" placeholder="&lt;div style='padding:12px; border-radius:8px; background:rgba(59,130,246,0.15); color:#60a5fa;'&gt;Notice content...&lt;/div&gt;" style="width: 100%; font-family: monospace;"><?php echo esc_textarea($html_content); ?></textarea>
                            </div>
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Notice Position', 'gopixel-admin-studio'); ?></label>
                                <select name="login_custom_html_position" class="mwp-select" style="width: 100%;">
                                    <option value="above-form" <?php selected($html_pos, 'above-form'); ?>><?php esc_html_e('Above Form Card', 'gopixel-admin-studio'); ?></option>
                                    <option value="below-form" <?php selected($html_pos, 'below-form'); ?>><?php esc_html_e('Below Form Card', 'gopixel-admin-studio'); ?></option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- Section 4: Background Style -->
                    <div style="margin-bottom: 24px; padding: 18px; border-radius: 12px; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.06);">
                        <h3 style="margin: 0 0 14px 0; font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <span class="dashicons dashicons-format-image"></span>
                            <span><?php esc_html_e('Background Styling', 'gopixel-admin-studio'); ?></span>
                        </h3>

                        <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 16px;">
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Background Preset', 'gopixel-admin-studio'); ?></label>
                                <select name="login_bg_type" class="mwp-select" style="width: 100%;">
                                    <option value="glass" <?php selected($bg_type, 'glass'); ?>><?php esc_html_e('Glassmorphism Deep (Default)', 'gopixel-admin-studio'); ?></option>
                                    <option value="gradient" <?php selected($bg_type, 'gradient'); ?>><?php esc_html_e('Cyber Violet Gradient', 'gopixel-admin-studio'); ?></option>
                                    <option value="image" <?php selected($bg_type, 'image'); ?>><?php esc_html_e('Custom Image Background', 'gopixel-admin-studio'); ?></option>
                                    <option value="solid" <?php selected($bg_type, 'solid'); ?>><?php esc_html_e('Solid Dark Neutral', 'gopixel-admin-studio'); ?></option>
                                </select>
                            </div>
                            <div>
                                <label style="display: block; font-weight: 700; font-size: 13px; margin-bottom: 6px;"><?php esc_html_e('Custom Background Image URL', 'gopixel-admin-studio'); ?></label>
                                <input type="url" name="login_bg_image_url" value="<?php echo esc_attr($bg_img); ?>" class="mwp-input large-text" placeholder="https://example.com/wp-content/uploads/login-bg.jpg" style="width: 100%;" />
                            </div>
                        </div>
                    </div>

                    <button type="submit" class="mwp-btn-primary">
                        <span class="dashicons dashicons-saved"></span>
                        <span><?php esc_html_e('Save Login Customizer Settings', 'gopixel-admin-studio'); ?></span>
                    </button>
                </form>
            </div>
        </div>

        <?php ob_start(); ?>
        function applyHtmlPreset(type) {
            const textarea = document.getElementById('login_custom_html_content');
            if (!textarea) return;
            if (type === 'banner') {
                textarea.value = '<div style="padding:12px 16px; border-radius:10px; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.35); color:#fca5a5; font-size:12px; margin-bottom:14px; text-align:center;"><strong>Authorized Personnel Only</strong> — All login attempts are logged and monitored.</div>';
            } else if (type === 'support') {
                textarea.value = '<div style="padding:12px 16px; border-radius:10px; background:rgba(59,130,246,0.15); border:1px solid rgba(59,130,246,0.35); color:#93c5fd; font-size:12px; margin-bottom:14px; text-align:center;">Need portal credentials? Contact our administrator at <a href="mailto:support@example.com" style="color:#ffffff; text-decoration:underline;">support@example.com</a>.</div>';
            } else if (type === 'terms') {
                textarea.value = '<div style="padding:12px 16px; border-radius:10px; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.35); color:#6ee7b7; font-size:12px; margin-bottom:14px; text-align:center;">By logging in, you accept the company IT Security Policy & Acceptable Use guidelines.</div>';
            }
        }
        <?php self::print_inline_script('mwp-login-html-presets-inline', ob_get_clean()); ?>
        <?php
        echo '</div>';
    }

    public function render_cpt_page() {
        $this->render_tabs('cpt');
        $config = self::get_config();
        $cpts = (array) ($config['postTypes'] ?? []);
        $field_groups = (array) ($config['fieldGroups'] ?? []);
        ?>
        <div style="max-width: 1400px; width: 100%; box-sizing: border-box;">
            <!-- 1. Registered Custom Post Types -->
            <div class="mwp-studio-card" style="padding: 26px; border-radius: 16px; margin-bottom: 24px; width: 100%; box-sizing: border-box; overflow: visible;">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;">
                    <div>
                        <h2 style="margin: 0; font-size: 18px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <span class="dashicons dashicons-database" style="color: var(--mwp-primary, #6366f1); font-size: 22px; width: 22px; height: 22px;"></span>
                            <?php esc_html_e('Registered Custom Post Types', 'gopixel-admin-studio'); ?>
                            <span style="font-size: 12px; padding: 3px 10px; border-radius: 12px; background: rgba(99,102,241,0.15); color: #6366f1; font-weight: 700;"><?php echo count($cpts); ?> <?php esc_html_e('Registered', 'gopixel-admin-studio'); ?></span>
                        </h2>
                        <p style="margin: 6px 0 0 0; font-size: 13px; color: #64748b;"><?php esc_html_e('Native WordPress custom post types managed by GoPixel Admin Studio with REST API, rewrite rules, and Gutenberg support.', 'gopixel-admin-studio'); ?></p>
                    </div>
                </div>

                <?php if (empty($cpts)) : ?>
                    <div style="padding: 30px; text-align: center; background: rgba(0,0,0,0.02); border: 1px dashed rgba(0,0,0,0.15); border-radius: 12px; margin-top: 12px;">
                        <span class="dashicons dashicons-portfolio" style="font-size: 32px; width: 32px; height: 32px; color: #94a3b8; margin-bottom: 8px;"></span>
                        <p style="margin: 0; color: #64748b; font-size: 14px; font-weight: 500;"><?php esc_html_e('No custom post types registered yet. Use the form below to create your first content type.', 'gopixel-admin-studio'); ?></p>
                    </div>
                <?php else : ?>
                    <div style="overflow-x: auto; width: 100%; border: 1px solid rgba(226, 232, 240, 0.8); border-radius: 12px; margin-top: 12px;">
                        <table class="widefat striped" style="width: 100%; border: none; margin: 0; border-collapse: collapse;">
                            <thead>
                                <tr style="background: rgba(0,0,0,0.03);">
                                    <th style="width: 25%; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px;"><?php esc_html_e('Plural Name', 'gopixel-admin-studio'); ?></th>
                                    <th style="width: 20%; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px;"><?php esc_html_e('Singular Name', 'gopixel-admin-studio'); ?></th>
                                    <th style="width: 18%; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px;"><?php esc_html_e('Slug', 'gopixel-admin-studio'); ?></th>
                                    <th style="width: 17%; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px;"><?php esc_html_e('REST API (Gutenberg)', 'gopixel-admin-studio'); ?></th>
                                    <th style="width: 20%; min-width: 210px; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px; text-align: right;"><?php esc_html_e('Actions', 'gopixel-admin-studio'); ?></th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($cpts as $cpt) : ?>
                                    <tr>
                                        <td style="padding: 12px 16px; vertical-align: middle;">
                                            <strong style="font-size: 13px; color: inherit;"><?php echo esc_html($cpt['plural'] ?? ''); ?></strong>
                                        </td>
                                        <td style="padding: 12px 16px; vertical-align: middle; font-size: 13px;">
                                            <?php echo esc_html($cpt['singular'] ?? ''); ?>
                                        </td>
                                        <td style="padding: 12px 16px; vertical-align: middle;">
                                            <code style="background: rgba(99,102,241,0.1); color: var(--mwp-primary, #6366f1); padding: 3px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;"><?php echo esc_html($cpt['slug'] ?? ''); ?></code>
                                        </td>
                                        <td style="padding: 12px 16px; vertical-align: middle;">
                                            <?php echo !empty($cpt['showInRest']) ? '<span style="color: #059669; background: #dcfce7; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 700;">✓ ' . esc_html__('Enabled', 'gopixel-admin-studio') . '</span>' : '<span style="color: #64748b; background: #f1f5f9; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600;">' . esc_html__('Classic', 'gopixel-admin-studio') . '</span>'; ?>
                                        </td>
                                        <td style="text-align: right; white-space: nowrap; vertical-align: middle; padding: 10px 16px;">
                                            <div style="display: inline-flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: nowrap;">
                                                <a href="<?php echo esc_url(admin_url('edit.php?post_type=' . esc_attr($cpt['slug'] ?? ''))); ?>" class="button button-small" style="font-weight: 600; display: inline-flex; align-items: center; gap: 4px; height: 30px; line-height: 28px; padding: 0 10px; white-space: nowrap;">
                                                    <span class="dashicons dashicons-admin-post" style="font-size: 14px; width: 14px; height: 14px; line-height: 14px;"></span>
                                                    <?php esc_html_e('Manage Posts', 'gopixel-admin-studio'); ?>
                                                </a>
                                                <form method="post" action="" style="display: inline-block; margin: 0; padding: 0;" onsubmit="return confirm('<?php /* translators: %s: plural name of the post type. */ echo esc_js(sprintf(esc_html__('Delete custom post type "%s"? Posts will remain in database.', 'gopixel-admin-studio'), esc_attr($cpt['plural'] ?? ''))); ?>');">
                                                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                                                    <input type="hidden" name="mwp_studio_action" value="delete_cpt" />
                                                    <input type="hidden" name="delete_cpt_slug" value="<?php echo esc_attr($cpt['slug'] ?? ''); ?>" />
                                                    <button type="submit" class="button button-small" style="color: #ffffff !important; background: #dc2626 !important; border: 1px solid #b91c1c !important; border-radius: 6px !important; font-weight: 700 !important; display: inline-flex !important; align-items: center !important; gap: 4px !important; padding: 0 12px !important; height: 30px !important; line-height: 28px !important; cursor: pointer !important; white-space: nowrap !important; box-shadow: 0 1px 3px rgba(220,38,38,0.3) !important;" title="<?php esc_attr_e('Permanently delete this custom post type', 'gopixel-admin-studio'); ?>">
                                                        <span class="dashicons dashicons-trash" style="font-size: 14px; width: 14px; height: 14px; line-height: 14px; color: #ffffff !important;"></span>
                                                        <?php esc_html_e('Delete', 'gopixel-admin-studio'); ?>
                                                    </button>
                                                </form>
                                            </div>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                <?php endif; ?>
            </div>

            <!-- 2. Add New Custom Post Type (Full Width, Spacious Form) -->
            <div class="mwp-studio-card" style="padding: 26px; border-radius: 16px; margin-bottom: 24px; width: 100%; box-sizing: border-box; overflow: visible;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                    <div style="width: 36px; height: 36px; border-radius: 10px; background: rgba(99, 102, 241, 0.15); display: flex; align-items: center; justify-content: center;">
                        <span class="dashicons dashicons-plus-alt2" style="font-size: 20px; width: 20px; height: 20px; color: var(--mwp-primary, #6366f1);"></span>
                    </div>
                    <div>
                        <h3 style="margin: 0; font-size: 18px; font-weight: 800;"><?php esc_html_e('Add New Custom Post Type', 'gopixel-admin-studio'); ?></h3>
                        <p style="margin: 3px 0 0 0; font-size: 13px; color: #64748b;"><?php esc_html_e('Register a native WordPress content type with rewrite rules, admin menu icon, and Gutenberg block editor support.', 'gopixel-admin-studio'); ?></p>
                    </div>
                </div>

                <form method="post" action="" style="margin-top: 20px;">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="add_cpt" />

                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-bottom: 20px;">
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 12px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
                                <?php esc_html_e('Plural Name', 'gopixel-admin-studio'); ?> <span style="color: #ef4444;">*</span>
                            </label>
                            <input type="text" name="new_cpt_plural" required placeholder="<?php esc_attr_e('e.g. Portfolio Projects', 'gopixel-admin-studio'); ?>" class="regular-text" style="width: 100% !important; max-width: 100% !important; height: 40px !important; border-radius: 8px !important; padding: 0 12px !important; box-sizing: border-box !important;" />
                        </div>
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 12px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
                                <?php esc_html_e('Singular Name', 'gopixel-admin-studio'); ?> <span style="color: #ef4444;">*</span>
                            </label>
                            <input type="text" name="new_cpt_singular" required placeholder="<?php esc_attr_e('e.g. Portfolio Project', 'gopixel-admin-studio'); ?>" class="regular-text" style="width: 100% !important; max-width: 100% !important; height: 40px !important; border-radius: 8px !important; padding: 0 12px !important; box-sizing: border-box !important;" />
                        </div>
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 12px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
                                <?php esc_html_e('Post Type Slug', 'gopixel-admin-studio'); ?> <span style="color: #ef4444;">*</span>
                            </label>
                            <input type="text" name="new_cpt_slug" required placeholder="<?php esc_attr_e('e.g. portfolio', 'gopixel-admin-studio'); ?>" class="regular-text" style="width: 100% !important; max-width: 100% !important; height: 40px !important; border-radius: 8px !important; padding: 0 12px !important; font-family: monospace !important; box-sizing: border-box !important;" />
                        </div>
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 12px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
                                <?php esc_html_e('Menu Dashicon', 'gopixel-admin-studio'); ?>
                            </label>
                            <input type="text" name="new_cpt_icon" value="portfolio" placeholder="<?php esc_attr_e('e.g. portfolio, star-filled, album', 'gopixel-admin-studio'); ?>" class="regular-text" style="width: 100% !important; max-width: 100% !important; height: 40px !important; border-radius: 8px !important; padding: 0 12px !important; box-sizing: border-box !important;" />
                        </div>
                    </div>

                    <div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 20px; background: rgba(0, 0, 0, 0.03); border: 1px solid rgba(0, 0, 0, 0.08); border-radius: 12px; margin-bottom: 22px;">
                        <label style="display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="new_cpt_rest" value="1" checked style="width: 16px; height: 16px; margin: 0;" />
                            <span><?php esc_html_e('Enable REST API (Required for Gutenberg block editor & headless queries)', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="new_cpt_archive" value="1" checked style="width: 16px; height: 16px; margin: 0;" />
                            <span><?php esc_html_e('Enable Archive Page (e.g. /slug/)', 'gopixel-admin-studio'); ?></span>
                        </label>
                        <label style="display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13px; cursor: pointer;">
                            <input type="checkbox" name="new_cpt_hierarchical" value="1" style="width: 16px; height: 16px; margin: 0;" />
                            <span><?php esc_html_e('Hierarchical (Parent / Child relationships like Pages)', 'gopixel-admin-studio'); ?></span>
                        </label>
                    </div>

                    <p style="margin: 0;">
                        <button type="submit" class="button button-primary" style="height: 40px; line-height: 38px; padding: 0 24px; font-weight: 700; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: 13px;">
                            <span class="dashicons dashicons-plus"></span>
                            <?php esc_attr_e('Register Custom Post Type', 'gopixel-admin-studio'); ?>
                        </button>
                    </p>
                </form>
            </div>

            <!-- 3. Custom Field Groups -->
            <div class="mwp-studio-card" style="padding: 26px; border-radius: 16px; margin-bottom: 24px; width: 100%; box-sizing: border-box; overflow: visible;">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;">
                    <div>
                        <h2 style="margin: 0; font-size: 18px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <span class="dashicons dashicons-slides" style="color: var(--mwp-primary, #6366f1); font-size: 22px; width: 22px; height: 22px;"></span>
                            <?php esc_html_e('Custom Field Groups', 'gopixel-admin-studio'); ?>
                            <span style="font-size: 12px; padding: 3px 10px; border-radius: 12px; background: rgba(99,102,241,0.15); color: #6366f1; font-weight: 700;"><?php echo count($field_groups); ?> <?php esc_html_e('Groups', 'gopixel-admin-studio'); ?></span>
                        </h2>
                        <p style="margin: 6px 0 0 0; font-size: 13px; color: #64748b;"><?php esc_html_e('Structured meta fields seamlessly available in WordPress REST API, Classic & Gutenberg editors, and modern page builders.', 'gopixel-admin-studio'); ?></p>
                    </div>
                </div>

                <?php if (empty($field_groups)) : ?>
                    <div style="padding: 30px; text-align: center; background: rgba(0,0,0,0.02); border: 1px dashed rgba(0,0,0,0.15); border-radius: 12px;">
                        <span class="dashicons dashicons-forms" style="font-size: 32px; width: 32px; height: 32px; color: #94a3b8; margin-bottom: 8px;"></span>
                        <p style="margin: 0; color: #64748b; font-size: 14px; font-weight: 500;"><?php esc_html_e('No custom field groups configured yet. Use the Modern Admin Studio visual builder to assign custom fields to your post types.', 'gopixel-admin-studio'); ?></p>
                    </div>
                <?php else : ?>
                    <div style="overflow-x: auto; width: 100%; border: 1px solid rgba(226, 232, 240, 0.8); border-radius: 12px;">
                        <table class="widefat striped" style="width: 100%; border: none; margin: 0; border-collapse: collapse;">
                            <thead>
                                <tr style="background: rgba(0,0,0,0.03);">
                                    <th style="font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px;"><?php esc_html_e('Field Group Title', 'gopixel-admin-studio'); ?></th>
                                    <th style="font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px;"><?php esc_html_e('Assigned Post Types', 'gopixel-admin-studio'); ?></th>
                                    <th style="font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px;"><?php esc_html_e('Total Fields', 'gopixel-admin-studio'); ?></th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($field_groups as $fg) : ?>
                                    <tr>
                                        <td style="padding: 12px 16px; vertical-align: middle;">
                                            <strong style="font-size: 13px; color: inherit;"><?php echo esc_html($fg['title'] ?? ''); ?></strong>
                                        </td>
                                        <td style="padding: 12px 16px; vertical-align: middle;">
                                            <?php 
                                            $types = (array) ($fg['locationPostTypes'] ?? []);
                                            foreach ($types as $pt) {
                                                echo '<code style="background: rgba(99,102,241,0.1); color: var(--mwp-primary, #6366f1); padding: 2px 7px; border-radius: 4px; font-size: 12px; margin-right: 4px;">' . esc_html($pt) . '</code>';
                                            }
                                            ?>
                                        </td>
                                        <td style="padding: 12px 16px; vertical-align: middle; font-size: 13px;">
                                            <span style="font-weight: 700;"><?php echo count((array) ($fg['fields'] ?? [])); ?></span> <?php esc_html_e('Fields configured', 'gopixel-admin-studio'); ?>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                <?php endif; ?>
            </div>

            <!-- 4. Dynamic Data & Page Builder Endpoint Info -->
            <div class="mwp-studio-card" style="padding: 22px 26px; border-radius: 16px; width: 100%; box-sizing: border-box; background: rgba(99, 102, 241, 0.05); border: 1px solid rgba(99, 102, 241, 0.2);">
                <h3 style="margin: 0 0 8px 0; font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 8px; color: var(--mwp-primary, #6366f1);">
                    <span class="dashicons dashicons-rest-api"></span>
                    <?php esc_html_e('Page Builder & Dynamic Data Endpoint', 'gopixel-admin-studio'); ?>
                </h3>
                <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #64748b;">
                    <?php esc_html_e('All custom fields registered here are automatically available in Bricks, Breakdance, Oxygen, and Elementor via standard WordPress meta and the endpoint:', 'gopixel-admin-studio'); ?>
                    <br />
                    <code style="display: inline-block; margin-top: 6px; padding: 4px 10px; background: rgba(0,0,0,0.06); border-radius: 6px; font-weight: 700; color: var(--mwp-primary, #6366f1);">/wp-json/modern-wp/v1/fields/{post_id}</code>
                </p>
            </div>
        </div>
        <?php
        echo '</div>';
    }

    public function render_security_page() {
        $this->render_tabs('security');
        $config = self::get_config();
        $sec = $config['security'] ?? [];
        $login = $config['login'] ?? [];
        ?>
        <div class="card" style="max-width: 900px; padding: 24px; border-radius: 12px;">
            <h2><?php esc_html_e('Security & Login Hardening Suite', 'gopixel-admin-studio'); ?></h2>
            <p style="font-size:14px; color:#475569; margin-bottom: 20px;">
                <?php esc_html_e('Protect your WordPress site against brute-force attacks, hide the standard wp-login.php endpoint, and enforce strong password policies.', 'gopixel-admin-studio'); ?>
            </p>

            <form method="post" action="">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="save_security" />

                <h3><?php esc_html_e('Custom Login URL Cloaking', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('Custom Login Slug', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="login_change_url" value="1" <?php checked(!empty($login['changeLoginUrl'])); ?> /> <?php esc_html_e('Enable custom login slug (hide the default login path)', 'gopixel-admin-studio'); ?></label><br /><br />
                            <code><?php echo esc_url(home_url('/')); ?></code>
                            <input type="text" name="login_slug" value="<?php echo esc_attr($login['loginSlug'] ?? 'admin-portal'); ?>" class="regular-text" style="width:200px;" />
                            <p class="description"><?php esc_html_e('Move the login form to a custom URL so bots that only know wp-login.php stay away. This is not access control: direct login POSTs still work.', 'gopixel-admin-studio'); ?></p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Blocked Requests', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="login_redirect_404" value="1" <?php checked(!empty($login['loginRedirect404'])); ?> /> <?php esc_html_e('Return HTTP 404 Not Found when unauthorized users attempt to access standard wp-login.php', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Login Identifier Restriction', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <select name="login_id_type">
                                <option value="both" <?php selected(($login['loginIdType'] ?? 'both'), 'both'); ?>><?php esc_html_e('Allow both Username or Email Address', 'gopixel-admin-studio'); ?></option>
                                <option value="username" <?php selected(($login['loginIdType'] ?? 'both'), 'username'); ?>><?php esc_html_e('Username Only (Block email sign-in)', 'gopixel-admin-studio'); ?></option>
                                <option value="email" <?php selected(($login['loginIdType'] ?? 'both'), 'email'); ?>><?php esc_html_e('Email Address Only', 'gopixel-admin-studio'); ?></option>
                            </select>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('Login Page Customizer (Logo, Positioning & HTML Editor)', 'gopixel-admin-studio'); ?></h3>
                <p class="description" style="margin-bottom:12px;"><?php esc_html_e('Design a bespoke brand login screen for your users with custom logo positioning, HTML content, and atmospheric styling.', 'gopixel-admin-studio'); ?></p>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('Custom Logo URL', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <input type="url" name="login_custom_logo_url" value="<?php echo esc_attr($login['customLogoUrl'] ?? ''); ?>" class="large-text" placeholder="https://example.com/wp-content/uploads/brand-logo.png" />
                            <p class="description"><?php esc_html_e('Direct URL to your brand logo SVG/PNG image on the login page.', 'gopixel-admin-studio'); ?></p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Logo Positioning', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <select name="login_logo_position">
                                <option value="left" <?php selected(($login['logoPosition'] ?? 'center'), 'left'); ?>><?php esc_html_e('Left Aligned', 'gopixel-admin-studio'); ?></option>
                                <option value="center" <?php selected(($login['logoPosition'] ?? 'center'), 'center'); ?>><?php esc_html_e('Center Aligned (Default)', 'gopixel-admin-studio'); ?></option>
                                <option value="right" <?php selected(($login['logoPosition'] ?? 'center'), 'right'); ?>><?php esc_html_e('Right Aligned', 'gopixel-admin-studio'); ?></option>
                            </select>
                            <p class="description"><?php esc_html_e('Position the login logo horizontally (Left, Center, or Right).', 'gopixel-admin-studio'); ?></p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Logo Dimensions', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><?php esc_html_e('Width:', 'gopixel-admin-studio'); ?> <input type="number" name="login_logo_width" min="20" max="600" value="<?php echo esc_attr($login['logoWidth'] ?? 180); ?>" class="small-text" /> px</label>
                            &nbsp;&nbsp;
                            <label><?php esc_html_e('Height:', 'gopixel-admin-studio'); ?> <input type="number" name="login_logo_height" min="20" max="400" value="<?php echo esc_attr($login['logoHeight'] ?? 60); ?>" class="small-text" /> px</label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Logo Click Destination URL', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <input type="url" name="login_logo_url" value="<?php echo esc_attr($login['logoUrl'] ?? ''); ?>" class="regular-text" placeholder="<?php echo esc_url(home_url('/')); ?>" />
                            <p class="description"><?php esc_html_e('Where visitors are directed when clicking the login logo (defaults to homepage).', 'gopixel-admin-studio'); ?></p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Custom HTML on Login Page', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="login_enable_custom_html" value="1" <?php checked(!empty($login['enableCustomHtml'])); ?> /> <?php esc_html_e('Enable Custom HTML injection on login page', 'gopixel-admin-studio'); ?></label><br /><br />
                            <label><strong><?php esc_html_e('HTML Placement:', 'gopixel-admin-studio'); ?></strong></label><br />
                            <select name="login_custom_html_position" style="margin: 6px 0 10px 0;">
                                <option value="above-form" <?php selected(($login['customHtmlPosition'] ?? 'above-form'), 'above-form'); ?>><?php esc_html_e('Above Login Form Card', 'gopixel-admin-studio'); ?></option>
                                <option value="below-form" <?php selected(($login['customHtmlPosition'] ?? 'above-form'), 'below-form'); ?>><?php esc_html_e('Below Login Form Card', 'gopixel-admin-studio'); ?></option>
                            </select><br />
                            <label><strong><?php esc_html_e('Custom HTML Code:', 'gopixel-admin-studio'); ?></strong></label><br />
                            <textarea name="login_custom_html_content" rows="4" class="large-text code" placeholder="&lt;div class=&quot;notice&quot;&gt;Authorized Personnel Only&lt;/div&gt;"><?php echo esc_textarea($login['customHtmlContent'] ?? ''); ?></textarea>
                            <p class="description"><?php esc_html_e('Insert security notices, support links, or custom banners on the login screen.', 'gopixel-admin-studio'); ?></p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Login Background Atmosphere', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <select name="login_bg_type">
                                <option value="glass" <?php selected(($login['backgroundType'] ?? 'glass'), 'glass'); ?>><?php esc_html_e('Glassmorphism Ambient Radial (Dark Luxury)', 'gopixel-admin-studio'); ?></option>
                                <option value="gradient" <?php selected(($login['backgroundType'] ?? 'glass'), 'gradient'); ?>><?php esc_html_e('Deep Multi-stop Gradient', 'gopixel-admin-studio'); ?></option>
                                <option value="image" <?php selected(($login['backgroundType'] ?? 'glass'), 'image'); ?>><?php esc_html_e('Custom Background Image', 'gopixel-admin-studio'); ?></option>
                                <option value="solid" <?php selected(($login['backgroundType'] ?? 'glass'), 'solid'); ?>><?php esc_html_e('Clean Solid Charcoal', 'gopixel-admin-studio'); ?></option>
                            </select><br /><br />
                            <input type="url" name="login_bg_image_url" value="<?php echo esc_attr($login['backgroundImageUrl'] ?? ''); ?>" class="large-text" placeholder="https://example.com/wp-content/uploads/login-bg.jpg" />
                            <p class="description"><?php esc_html_e('Background image URL (only applied when Background Atmosphere is set to Custom Background Image).', 'gopixel-admin-studio'); ?></p>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('Brute Force Defense (Limit Login Attempts)', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('Protection Status', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="sec_limit_login" value="1" <?php checked(!empty($sec['limitLoginAttempts'])); ?> /> <?php esc_html_e('Enable Brute Force Lockout protection', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Max Failed Attempts', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <input type="number" name="sec_max_attempts" min="1" max="20" value="<?php echo esc_attr($sec['maxAttempts'] ?? 5); ?>" class="small-text" /> <?php esc_html_e('attempts before temporary IP lockout', 'gopixel-admin-studio'); ?>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Lockout Duration', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <input type="number" name="sec_lockout_minutes" min="1" max="1440" value="<?php echo esc_attr($sec['lockoutMinutes'] ?? 30); ?>" class="small-text" /> <?php esc_html_e('minutes', 'gopixel-admin-studio'); ?>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('WordPress Attack Surface Hardening', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('XML-RPC Protection', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="sec_disable_xmlrpc" value="1" <?php checked(!empty($sec['disableXmlRpc'])); ?> /> <?php esc_html_e('Completely disable XML-RPC (Recommended; blocks DDoS pingbacks & brute-force vectors)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Author Enumeration Protection', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="sec_obfuscate_author" value="1" <?php checked(!empty($sec['obfuscateAuthorSlugs'])); ?> /> <?php esc_html_e('Block and redirect author archive scans (e.g. ?author=1 enumeration attack prevention)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Email Obfuscation', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="sec_obfuscate_email" value="1" <?php checked(!empty($sec['obfuscateEmailAddresses'])); ?> /> <?php esc_html_e('Obfuscate published email addresses to foil automated scrapers', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('Password Policy Enforcement', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('Enforce Policy', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="sec_password_policy_enabled" value="1" <?php checked(!empty($sec['passwordPolicy']['enabled'])); ?> /> <?php esc_html_e('Enforce strict password complexity during user creation and profile updates', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Minimum Character Length', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <input type="number" name="sec_password_min_length" min="6" max="64" value="<?php echo esc_attr($sec['passwordPolicy']['minLength'] ?? 12); ?>" class="small-text" /> <?php esc_html_e('characters', 'gopixel-admin-studio'); ?>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Required Complexity', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="sec_password_require_upper" value="1" <?php checked(!empty($sec['passwordPolicy']['requireUppercase'])); ?> /> <?php esc_html_e('Require at least one uppercase letter (A-Z)', 'gopixel-admin-studio'); ?></label><br />
                            <label><input type="checkbox" name="sec_password_require_num" value="1" <?php checked(!empty($sec['passwordPolicy']['requireNumbers'])); ?> /> <?php esc_html_e('Require at least one number (0-9)', 'gopixel-admin-studio'); ?></label><br />
                            <label><input type="checkbox" name="sec_password_require_special" value="1" <?php checked(!empty($sec['passwordPolicy']['requireSpecialChars'])); ?> /> <?php esc_html_e('Require at least one special character (!@#$%^&*)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                </table>

                <p class="submit">
                    <input type="submit" class="button button-primary" value="<?php esc_attr_e('Save Security & Login Settings', 'gopixel-admin-studio'); ?>" />
                </p>
            </form>
        </div>
        <?php
        echo '</div>';
    }

    public function render_optimizer_page() {
        $this->render_tabs('optimizer');
        $config = self::get_config();
        $opt = $config['optimizer'] ?? [];
        ?>
        <div class="card" style="max-width: 900px; padding: 24px; border-radius: 12px;">
            <h2><?php esc_html_e('Bloat Cleaner & Performance Optimizer', 'gopixel-admin-studio'); ?></h2>
            <p style="font-size:14px; color:#475569; margin-bottom: 20px;">
                <?php esc_html_e('Strip unnecessary scripts, styles, emojis, feeds, and background overhead to make WordPress run at lightning speeds.', 'gopixel-admin-studio'); ?>
            </p>

            <form method="post" action="">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="save_optimizer" />

                <h3><?php esc_html_e('Editor & Frontend Asset Stripping', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('Gutenberg Block Editor', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_gutenberg" value="1" <?php checked(!empty($opt['disableGutenberg'])); ?> /> <?php esc_html_e('Disable Gutenberg block editor (Restores Classic Editor sitewide)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Block Library CSS', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_block_assets_frontend" value="1" <?php checked(!empty($opt['disableBlockAssetsFrontend'])); ?> /> <?php esc_html_e('Dequeue Gutenberg Block Library CSS on frontend (Saves HTTP request & byte weight)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('WordPress Emojis', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_emojis" value="1" <?php checked(!empty($opt['disableEmojis'])); ?> /> <?php esc_html_e('Remove WordPress Emoji scripts and inline styles (wpemoji)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('jQuery Migrate', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_jquery_migrate" value="1" <?php checked(!empty($opt['disableJqueryMigrate'])); ?> /> <?php esc_html_e('Remove jQuery Migrate script on frontend (Unnecessary for modern themes)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Frontend Dashicons', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_dashicons" value="1" <?php checked(!empty($opt['disableDashiconsFrontend'])); ?> /> <?php esc_html_e('Disable Dashicons on frontend for logged-out visitors', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('Header Cleanup & Information Disclosure', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('RSS Feeds', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_feeds" value="1" <?php checked(!empty($opt['disableFeeds'])); ?> /> <?php esc_html_e('Disable all RSS/RDF/Atom feeds and feed links in &lt;head&gt;', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('oEmbed Links & Scripts', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_embeds" value="1" <?php checked(!empty($opt['disableEmbeds'])); ?> /> <?php esc_html_e('Disable oEmbed auto-discovery and scripts', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('WordPress Version Meta', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_generator" value="1" <?php checked(!empty($opt['disableGeneratorMeta'])); ?> /> <?php esc_html_e('Remove generator version meta tag (Prevents exposing WP version to scanners)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Query Strings (?ver=)', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_version" value="1" <?php checked(!empty($opt['disableVersionNumber'])); ?> /> <?php esc_html_e('Strip "?ver=" version numbers from static CSS/JS files (Improves caching proxies)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Remote Publishing Links', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_rsd" value="1" <?php checked(!empty($opt['disableRsdLink'])); ?> /> <?php esc_html_e('Remove Really Simple Discovery (RSD) link in &lt;head&gt;', 'gopixel-admin-studio'); ?></label><br />
                            <label><input type="checkbox" name="opt_disable_wlw" value="1" <?php checked(!empty($opt['disableWlwManifest'])); ?> /> <?php esc_html_e('Remove Windows Live Writer Manifest link in &lt;head&gt;', 'gopixel-admin-studio'); ?></label><br />
                            <label><input type="checkbox" name="opt_disable_shortlink" value="1" <?php checked(!empty($opt['disableShortlink'])); ?> /> <?php esc_html_e('Remove Shortlink tag in &lt;head&gt;', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('Security & Core Behavior', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('REST API Non-Auth Access', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_rest_non_auth" value="1" <?php checked(!empty($opt['disableRestApiNonAuth'])); ?> /> <?php esc_html_e('Restrict REST API access to authenticated users only', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Theme & Plugin File Editor', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_file_editor" value="1" <?php checked(!empty($opt['disableFileEditor'])); ?> /> <?php esc_html_e('Disable Theme and Plugin File Editor in admin dashboard (DISALLOW_FILE_EDIT)', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Comments & Trackbacks', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_comments" value="1" <?php checked(!empty($opt['disableComments'])); ?> /> <?php esc_html_e('Completely disable Comments and Pingbacks sitewide', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Background Updates Overhead', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="opt_disable_all_updates" value="1" <?php checked(!empty($opt['disableAllUpdates'])); ?> /> <?php esc_html_e('Disable all core, plugin, and theme update checks in background (For frozen production sites)', 'gopixel-admin-studio'); ?></label>
                            <p class="description" style="color:#d63638; font-weight:600;"><?php esc_html_e('Warning: this also stops WordPress from seeing core security releases and from installing them automatically. Only use it on a frozen site that you update by hand. Leave it off on normal sites.', 'gopixel-admin-studio'); ?></p>
                        </td>
                    </tr>
                </table>

                <p class="submit">
                    <input type="submit" class="button button-primary" value="<?php esc_attr_e('Save Optimizer Settings', 'gopixel-admin-studio'); ?>" />
                </p>
            </form>
        </div>
        <?php
        echo '</div>';
    }

    public function render_caching_page() {
        $this->render_tabs('caching');
        $config = self::get_config();
        $caching = (array) ($config['caching'] ?? []);
        $dropin_installed = class_exists('Modern_WP_Caching') ? Modern_WP_Caching::is_object_cache_dropin_installed() : file_exists(WP_CONTENT_DIR . '/object-cache.php');
        $ext_cache_active = (function_exists('wp_using_ext_object_cache') && wp_using_ext_object_cache()) || $dropin_installed;
        // The write test makes the folder and writes a file. Run it only when
        // the page cache is on and can use that folder.
        $cache_dir_writable = !empty($caching['enablePageCache']) && class_exists('Modern_WP_Caching') ? Modern_WP_Caching::is_cache_dir_writable() : false;
        ?>
        <div style="max-width: 1100px;">
        <?php if (!empty($caching['enablePageCache']) && !$cache_dir_writable) : ?>
            <div class="notice notice-error" style="margin: 0 0 24px 0; border-left-color: #dc2626; padding: 12px 16px;">
                <p style="margin: 0 0 6px 0;"><strong><?php esc_html_e('The page cache cannot write files on this server.', 'gopixel-admin-studio'); ?></strong></p>
                <p style="margin: 0;">
                    <?php
                    /* translators: %s: cache folder path. */
                    echo esc_html(sprintf(__('No cached page can be saved until this folder is writable: %s. Give the web server write access to wp-content/uploads, then purge the cache.', 'gopixel-admin-studio'), Modern_WP_Caching::get_cache_dir_path()));
                    ?>
                </p>
            </div>
        <?php endif; ?>
            <!-- Top Action Header & Quick Purge -->
            <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
                <div>
                    <h2 style="margin: 0 0 6px 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-performance" style="color: #f59e0b; font-size: 24px; width: 24px; height: 24px;"></span>
                        <?php esc_html_e('High-Performance Caching & Acceleration Suite', 'gopixel-admin-studio'); ?>
                    </h2>
                    <p style="margin: 0; color: #64748b; font-size: 13px;">
                        <?php esc_html_e('Disk HTML page caching, Gzip/Brotli compression and a one-click purge. Object cache engines, edge purge and cache automation are in the Pro add-on.', 'gopixel-admin-studio'); ?>
                    </p>
                </div>
                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                    <form method="post" action="" style="margin: 0;">
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                        <input type="hidden" name="mwp_studio_action" value="purge_all_caches" />
                        <button type="submit" class="button button-secondary" style="display: inline-flex; align-items: center; gap: 6px; border-color: #f59e0b; color: #b45309; font-weight: 600; padding: 6px 14px; height: auto;">
                            <span class="dashicons dashicons-image-rotate" style="font-size: 16px; width: 16px; height: 16px;"></span>
                            <?php esc_html_e('Purge Page Cache Now', 'gopixel-admin-studio'); ?>
                        </button>
                    </form>
                </div>
            </div>

            <!-- Server & Environment Diagnostics Bar -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px;">
                <div class="card" style="padding: 16px; border-radius: 10px; margin: 0;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px;"><?php esc_html_e('Web Server Detected', 'gopixel-admin-studio'); ?></div>
                    <div style="font-size: 15px; font-weight: 700; color: #3b82f6;">
                        <?php echo esc_html($GLOBALS['mwpas_input']['server']['SERVER_SOFTWARE'] ?? 'Standard Web Server'); ?>
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
                        <?php esc_html_e('Detected server software', 'gopixel-admin-studio'); ?>
                    </div>
                </div>

                <div class="card" style="padding: 16px; border-radius: 10px; margin: 0;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px;"><?php esc_html_e('Persistent Object Cache', 'gopixel-admin-studio'); ?></div>
                    <div style="font-size: 15px; font-weight: 700; color: <?php echo $dropin_installed ? '#10b981' : '#f59e0b'; ?>;">
                        <?php echo $dropin_installed ? esc_html__('Drop-in Installed & Active', 'gopixel-admin-studio') : esc_html__('Drop-in Not Installed', 'gopixel-admin-studio'); ?>
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
                        <?php echo $dropin_installed ? esc_html__('Site Health: Passed', 'gopixel-admin-studio') : esc_html__('wp-content/object-cache.php missing', 'gopixel-admin-studio'); ?>
                    </div>
                </div>

                <div class="card" style="padding: 16px; border-radius: 10px; margin: 0;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px;"><?php esc_html_e('Gzip / Compression', 'gopixel-admin-studio'); ?></div>
                    <div style="font-size: 15px; font-weight: 700; color: <?php echo function_exists('ob_gzhandler') ? '#10b981' : '#f59e0b'; ?>;">
                        <?php echo function_exists('ob_gzhandler') ? esc_html__('Zlib Compression Available', 'gopixel-admin-studio') : esc_html__('Zlib missing', 'gopixel-admin-studio'); ?>
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
                        <?php echo !empty($caching['enableGzip']) ? esc_html__('Gzip active in plugin settings', 'gopixel-admin-studio') : esc_html__('Compression toggle available below', 'gopixel-admin-studio'); ?>
                    </div>
                </div>

                <div class="card" style="padding: 16px; border-radius: 10px; margin: 0;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px;"><?php esc_html_e('Page Cache Engine', 'gopixel-admin-studio'); ?></div>
                    <div style="font-size: 15px; font-weight: 700; color: <?php echo !empty($caching['enablePageCache']) ? '#10b981' : '#ef4444'; ?>;">
                        <?php echo !empty($caching['enablePageCache']) ? esc_html__('Active (Disk HTML)', 'gopixel-admin-studio') : esc_html__('Disabled', 'gopixel-admin-studio'); ?>
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
                        TTL: <?php echo intval($caching['cacheTtlHours'] ?? 12); ?> hours
                    </div>
                </div>
            </div>

            <!-- Settings Form -->
            <form method="post" action="">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="save_caching" />

                <!-- 1. Page Caching Settings -->
                <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="margin-top: 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-media-document" style="color: #3b82f6;"></span>
                        <?php esc_html_e('1. HTML Page Caching Engine', 'gopixel-admin-studio'); ?>
                    </h3>
                    <p class="description" style="margin-bottom: 16px;">
                        <?php esc_html_e('Generates static HTML files for public visitors, reducing PHP and MySQL database execution to near-zero.', 'gopixel-admin-studio'); ?>
                    </p>

                    <table class="form-table">
                        <tr>
                            <th scope="row"><?php esc_html_e('Enable Page Caching', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label>
                                    <input type="checkbox" name="caching_enable_page_cache" value="1" <?php checked(!empty($caching['enablePageCache'])); ?> />
                                    <strong><?php esc_html_e('Enable High-Speed HTML Page Caching', 'gopixel-admin-studio'); ?></strong>
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Cache Expiration (TTL)', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <input type="number" name="caching_ttl_hours" min="1" max="12" value="<?php echo esc_attr($caching['cacheTtlHours'] ?? 12); ?>" style="width: 90px;" />
                                <span class="description"><?php esc_html_e('Hours before cached static pages expire and regenerate (1 to 12).', 'gopixel-admin-studio'); ?></span>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Exclusions & Bypasses', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_bypass_logged_in" value="1" <?php checked(!empty($caching['bypassForLoggedIn'])); ?> />
                                    <?php esc_html_e('Bypass cache for logged-in administrators and users', 'gopixel-admin-studio'); ?>
                                </label>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_bypass_woocommerce" value="1" <?php checked(!empty($caching['bypassForWooCommerce'])); ?> />
                                    <?php esc_html_e('Bypass cache for WooCommerce cart, checkout, and my-account endpoints', 'gopixel-admin-studio'); ?>
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Excluded URL Paths', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <textarea name="caching_excluded_urls" rows="3" style="width: 100%; font-family: monospace; font-size: 12px;"><?php 
                                    $excluded = (array) ($caching['excludedUrls'] ?? []);
                                    echo esc_textarea(implode("
", $excluded)); 
                                ?></textarea>
                                <p class="description"><?php esc_html_e('One URL or path per line (e.g. /contact, /checkout, /api/). Never cache these paths.', 'gopixel-admin-studio'); ?></p>
                            </td>
                        </tr>
                    </table>
                </div>

                <!-- 2. HTTP Compression (Gzip & Brotli) -->
                <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="margin-top: 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-archive" style="color: #10b981;"></span>
                        <?php esc_html_e('2. HTTP Compression & Browser Caching', 'gopixel-admin-studio'); ?>
                    </h3>
                    <p class="description" style="margin-bottom: 16px;">
                        <?php esc_html_e('Shrinks text payload sizes (HTML, CSS, JS) by up to 75% before sending them across the wire.', 'gopixel-admin-studio'); ?>
                    </p>

                    <table class="form-table">
                        <tr>
                            <th scope="row"><?php esc_html_e('Gzip Compression', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label>
                                    <input type="checkbox" name="caching_enable_gzip" value="1" <?php checked(!empty($caching['enableGzip'])); ?> />
                                    <strong><?php esc_html_e('Enable Gzip HTTP compression', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <p class="description"><?php esc_html_e('Compresses page output on the fly with gzip when client browser supports it.', 'gopixel-admin-studio'); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Brotli Compression Support', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label>
                                    <input type="checkbox" name="caching_enable_brotli" value="1" <?php checked(!empty($caching['enableBrotli'])); ?> />
                                    <strong><?php esc_html_e('Enable Brotli headers (br) support', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <p class="description"><?php esc_html_e('Sends Vary: Accept-Encoding and Brotli negotiation headers for modern browsers.', 'gopixel-admin-studio'); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Browser Static Headers', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_enable_browser_cache" value="1" <?php checked(!empty($caching['enableBrowserCache'])); ?> />
                                    <strong><?php esc_html_e('Send browser Cache-Control & Expires headers', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <div style="display: flex; align-items: center; gap: 8px; margin-top: 6px;">
                                    <input type="number" name="caching_browser_expires_days" min="1" max="365" value="<?php echo esc_attr($caching['browserCacheExpiresDays'] ?? 1); ?>" style="width: 80px;" />
                                    <span class="description"><?php esc_html_e('Days for client browser Cache-Control max-age header. Capped at the page cache lifetime while the page cache is on, because browser copies cannot be purged.', 'gopixel-admin-studio'); ?></span>
                                </div>
                            </td>
                        </tr>
                    </table>
                </div>

                <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="margin-top: 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-cloud" style="color: #f97316;"></span>
                        <?php esc_html_e('3. Edge Purge & Cache Automation', 'gopixel-admin-studio'); ?>
                    </h3>
                    <p class="description" style="margin-bottom: 0;">
                        <?php esc_html_e('Cloudflare and Varnish purge, LiteSpeed headers and ESI, a separate mobile cache, a purge schedule and a cache warm-up are in the GoPixel Admin Studio Pro add-on.', 'gopixel-admin-studio'); ?>
                    </p>
                </div>

                <p class="submit">
                    <input type="submit" class="button button-primary" value="<?php esc_attr_e('Save Caching Settings', 'gopixel-admin-studio'); ?>" />
                </p>
            </form>
        </div>
        <?php
        echo '</div>';
    }

    public function render_snippets_page() {
        $this->render_tabs('snippets');
        $config = self::get_config();
        $snippets = (array) ($config['snippets'] ?? []);
        ?>
        <div style="max-width: 1000px;">
            <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                <h2><?php esc_html_e('Global Code Injections', 'gopixel-admin-studio'); ?></h2>
                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="save_snippets" />

                    <div style="margin-bottom:16px;">
                        <label><strong><?php esc_html_e('Custom Admin CSS', 'gopixel-admin-studio'); ?></strong></label>
                        <p class="description"><?php esc_html_e('Injected directly into the WordPress admin &lt;head&gt;.', 'gopixel-admin-studio'); ?></p>
                        <textarea name="custom_admin_css" rows="5" style="width:100%; font-family:monospace;"><?php echo esc_textarea($config['customAdminCss'] ?? ''); ?></textarea>
                    </div>

                    <div style="margin-bottom:16px;">
                        <label><strong><?php esc_html_e('Custom Frontend CSS', 'gopixel-admin-studio'); ?></strong></label>
                        <p class="description"><?php esc_html_e('Injected directly into the public website &lt;head&gt;.', 'gopixel-admin-studio'); ?></p>
                        <textarea name="custom_frontend_css" rows="5" style="width:100%; font-family:monospace;"><?php echo esc_textarea($config['customFrontendCss'] ?? ''); ?></textarea>
                    </div>

                    <div style="margin-bottom:16px;">
                        <label><strong><?php esc_html_e('Custom Header Code (&lt;head&gt;)', 'gopixel-admin-studio'); ?></strong></label>
                        <p class="description"><?php esc_html_e('Google Tag Manager, Google Analytics, Meta Pixel, or verification meta tags.', 'gopixel-admin-studio'); ?></p>
                        <textarea name="custom_head_code" rows="5" style="width:100%; font-family:monospace;"><?php echo esc_textarea($config['customHeadCode'] ?? ''); ?></textarea>
                    </div>

                    <div style="margin-bottom:16px;">
                        <label><strong><?php esc_html_e('Custom Footer Code (&lt;/body&gt;)', 'gopixel-admin-studio'); ?></strong></label>
                        <p class="description"><?php esc_html_e('Live chat widgets, retargeting pixels, and external scripts.', 'gopixel-admin-studio'); ?></p>
                        <textarea name="custom_footer_code" rows="5" style="width:100%; font-family:monospace;"><?php echo esc_textarea($config['customFooterCode'] ?? ''); ?></textarea>
                    </div>

                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
                        <div>
                            <label><strong><?php esc_html_e('Virtual robots.txt', 'gopixel-admin-studio'); ?></strong></label>
                            <textarea name="robots_txt" rows="4" style="width:100%; font-family:monospace;"><?php echo esc_textarea($config['robotsTxt'] ?? ''); ?></textarea>
                        </div>
                        <div>
                            <label><strong><?php esc_html_e('Virtual ads.txt', 'gopixel-admin-studio'); ?></strong></label>
                            <textarea name="ads_txt" rows="4" style="width:100%; font-family:monospace;"><?php echo esc_textarea($config['adsTxt'] ?? ''); ?></textarea>
                        </div>
                    </div>

                    <p>
                        <input type="submit" class="button button-primary" value="<?php esc_attr_e('Save Custom Code Injections', 'gopixel-admin-studio'); ?>" />
                    </p>
                </form>
            </div>

            <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                <h2><?php esc_html_e('Individual Code Snippets', 'gopixel-admin-studio'); ?></h2>
                <?php if (empty($snippets)) : ?>
                    <p style="color:#64748b;"><?php esc_html_e('No individual code snippets configured yet.', 'gopixel-admin-studio'); ?></p>
                <?php else : ?>
                    <table class="widefat striped" style="margin-bottom:15px;">
                        <thead>
                            <tr>
                                <th><?php esc_html_e('Title', 'gopixel-admin-studio'); ?></th>
                                <th><?php esc_html_e('Type', 'gopixel-admin-studio'); ?></th>
                                <th><?php esc_html_e('Location', 'gopixel-admin-studio'); ?></th>
                                <th><?php esc_html_e('Status', 'gopixel-admin-studio'); ?></th>
                                <th><?php esc_html_e('Actions', 'gopixel-admin-studio'); ?></th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($snippets as $s) : ?>
                                <tr>
                                    <td>
                                        <strong><?php echo esc_html($s['title'] ?? ''); ?></strong>
                                        <?php $mwp_author = !empty($s['created_by']) ? get_userdata((int) $s['created_by']) : false; ?>
                                        <?php if ($mwp_author) : ?>
                                            <br /><small style="color:#64748b"><?php /* translators: %s: user login name. */ echo esc_html(sprintf(esc_html__('Added by %s', 'gopixel-admin-studio'), $mwp_author->user_login)); ?></small>
                                        <?php endif; ?>
                                        <?php $mwp_err = get_transient('mwp_snippet_error_' . md5((string) ($s['id'] ?? ''))); ?>
                                        <?php if (is_array($mwp_err) && !empty($mwp_err['message'])) : ?>
                                            <br /><small style="color:#b91c1c"><?php /* translators: %s: the error message. */ echo esc_html(sprintf(esc_html__('Last run failed: %s', 'gopixel-admin-studio'), $mwp_err['message'])); ?></small>
                                        <?php endif; ?>
                                    </td>
                                    <td><code><?php echo esc_html(strtoupper($s['type'] ?? 'CSS')); ?></code></td>
                                    <td><?php echo esc_html($s['location'] ?? 'frontend'); ?></td>
                                    <td>
                                        <?php if (($s['type'] ?? '') === 'php') : ?>
                                            <em><?php esc_html_e('Needs the Pro add-on', 'gopixel-admin-studio'); ?></em>
                                        <?php else : ?>
                                            <form method="post" action="" style="display:inline;">
                                                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                                                <input type="hidden" name="mwp_studio_action" value="toggle_snippet" />
                                                <input type="hidden" name="toggle_snippet_id" value="<?php echo esc_attr($s['id'] ?? ''); ?>" />
                                                <?php if (!empty($s['enabled'])) : ?>
                                                    <input type="submit" class="button button-small" style="color:#059669; font-weight:600;" value="<?php esc_attr_e('Active (Click to Pause)', 'gopixel-admin-studio'); ?>" />
                                                <?php else : ?>
                                                    <input type="submit" class="button button-small" style="color:#64748b;" value="<?php esc_attr_e('Disabled (Click to Activate)', 'gopixel-admin-studio'); ?>" />
                                                <?php endif; ?>
                                            </form>
                                        <?php endif; ?>
                                    </td>
                                    <td>
                                        <form method="post" action="" style="display:inline;" onsubmit="return confirm('Delete this code snippet?');">
                                            <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                                            <input type="hidden" name="mwp_studio_action" value="delete_snippet" />
                                            <input type="hidden" name="delete_snippet_id" value="<?php echo esc_attr($s['id'] ?? ''); ?>" />
                                            <input type="submit" class="button button-small button-link-delete" value="<?php esc_attr_e('Delete', 'gopixel-admin-studio'); ?>" />
                                        </form>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                <?php endif; ?>

                <hr style="margin:20px 0;" />

                <p style="border-left:3px solid #2563eb; background:rgba(37,99,235,0.06); border-radius:8px; padding:12px 14px; margin:0 0 18px; font-size:13px;">
                    <strong><?php esc_html_e('PHP snippets are in the Pro add-on.', 'gopixel-admin-studio'); ?></strong>
                    <?php esc_html_e('PHP runs raw code on your server, so it ships in the Pro add-on with its own kill switch. CSS, JavaScript and HTML snippets stay here.', 'gopixel-admin-studio'); ?>
                </p>

                <h3><?php esc_html_e('Add New Code Snippet', 'gopixel-admin-studio'); ?></h3>
                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="add_snippet" />

                    <div style="display:grid; grid-template-columns: 2fr 1fr 1fr; gap:16px; margin-bottom:16px;">
                        <div>
                            <label><strong><?php esc_html_e('Snippet Title', 'gopixel-admin-studio'); ?></strong></label><br />
                            <input type="text" name="new_snippet_title" required placeholder="e.g. Smooth Scroll / Header Border" class="regular-text" style="width:100%;" />
                        </div>
                        <div>
                            <label><strong><?php esc_html_e('Type', 'gopixel-admin-studio'); ?></strong></label><br />
                            <select name="new_snippet_type" style="width:100%;">
                                <option value="css">CSS</option>
                                <option value="js">JavaScript</option>
                                <option value="html">HTML</option>
                            </select>
                        </div>
                        <div>
                            <label><strong><?php esc_html_e('Location', 'gopixel-admin-studio'); ?></strong></label><br />
                            <select name="new_snippet_location" style="width:100%;">
                                <option value="frontend">Frontend Site</option>
                                <option value="admin">Admin Dashboard</option>
                                <option value="everywhere">Everywhere</option>
                            </select>
                        </div>
                    </div>

                    <div style="margin-bottom:16px;">
                        <label><strong><?php esc_html_e('Code', 'gopixel-admin-studio'); ?></strong></label><br />
                        <textarea name="new_snippet_code" required rows="6" style="width:100%; font-family:monospace;" placeholder="/* Enter CSS, JS or HTML code here */"></textarea>
                    </div>

                    <p>
                        <input type="submit" class="button button-primary" value="<?php esc_attr_e('Create Snippet', 'gopixel-admin-studio'); ?>" />
                    </p>
                </form>
            </div>
        </div>
        <?php
        echo '</div>';
    }

    public function render_maintenance_page() {
        $this->render_tabs('maintenance');
        $config = self::get_config();
        $maint = $config['maintenance'] ?? [];
        $redirects = (array) ($config['redirects'] ?? []);
        $hit_counts = get_option('mwp_redirect_hits', []);
        if (!is_array($hit_counts)) {
            $hit_counts = [];
        }
        $bg_color = $maint['bgColor'] ?? '#0b0f19';
        $bg_type = $maint['bgType'] ?? 'glass-pattern';
        $heading = $maint['heading'] ?? 'Under Scheduled Maintenance';
        $tab_title = $maint['browserTabTitle'] ?? 'We Will Be Right Back';
        $content = $maint['content'] ?? 'We are performing scheduled upgrades and optimizations. We will be back online shortly!';
        $is_maint = !empty($maint['enabled']);
        ?>
        <div class="mwp-studio-content" style="max-width: 1050px;">
            <!-- Sub-Navigation Tabs matching preview -->
            <div style="display: flex; gap: 8px; margin-bottom: 24px; flex-wrap: wrap;">
                <button type="button" class="mwp-tab-btn is-active" data-target="mwp-sec-maintenance">
                    <span class="dashicons dashicons-warning"></span>
                    <span><?php esc_html_e('Maintenance Mode & Coming Soon', 'gopixel-admin-studio'); ?></span>
                </button>
                <button type="button" class="mwp-tab-btn" data-target="mwp-sec-redirects">
                    <span class="dashicons dashicons-redo"></span>
                    <span><?php /* translators: %d: number of redirect rules. */ printf(esc_html__('301/302 Redirects & 404 (%d)', 'gopixel-admin-studio'), count($redirects)); ?></span>
                </button>
                <button type="button" class="mwp-tab-btn" data-target="mwp-sec-preview">
                    <span class="dashicons dashicons-visibility"></span>
                    <span><?php esc_html_e('Live Maintenance Screen Preview', 'gopixel-admin-studio'); ?></span>
                </button>
            </div>

            <!-- Tab 1: Maintenance Mode Form -->
            <div id="mwp-sec-maintenance" class="mwp-tab-content">
                <form method="post" action="">
                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    <input type="hidden" name="mwp_studio_action" value="save_maintenance" />

                    <div class="mwp-studio-card">
                        <div class="mwp-flex-between" style="padding-bottom: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); margin-bottom: 22px;">
                            <div>
                                <div class="mwp-flex-align">
                                    <h3 class="mwp-card-title"><?php esc_html_e('Maintenance Mode & HTTP 503 Guard', 'gopixel-admin-studio'); ?></h3>
                                    <span class="mwp-status-pill <?php echo $is_maint ? 'is-active' : 'is-dormant'; ?>">
                                        <span class="mwp-pulse-dot"></span>
                                        <span><?php echo $is_maint ? esc_html__('ENABLED (HTTP 503)', 'gopixel-admin-studio') : esc_html__('DISABLED (PUBLIC LIVE)', 'gopixel-admin-studio'); ?></span>
                                    </span>
                                </div>
                                <p class="mwp-card-desc"><?php esc_html_e('Returns HTTP 503 (Service Unavailable) with Retry-After headers to search engines and public visitors. Logged-in administrators retain full website access.', 'gopixel-admin-studio'); ?></p>
                            </div>
                            <label class="mwp-switch" title="<?php esc_attr_e('Toggle Maintenance Mode', 'gopixel-admin-studio'); ?>">
                                <input type="checkbox" name="maint_enabled" value="1" <?php checked($is_maint); ?> />
                                <span class="mwp-slider-toggle"></span>
                            </label>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
                            <div>
                                <label style="display: block; font-size: 13px; font-weight: 700; margin-bottom: 8px;">
                                    <?php esc_html_e('Maintenance Page Heading', 'gopixel-admin-studio'); ?>
                                </label>
                                <input type="text" name="maint_heading" value="<?php echo esc_attr($heading); ?>" class="mwp-input" style="width: 100%;" />
                            </div>
                            <div>
                                <label style="display: block; font-size: 13px; font-weight: 700; margin-bottom: 8px;">
                                    <?php esc_html_e('Browser Tab Title (<title>)', 'gopixel-admin-studio'); ?>
                                </label>
                                <input type="text" name="maint_browser_tab_title" value="<?php echo esc_attr($tab_title); ?>" class="mwp-input" style="width: 100%;" />
                            </div>
                        </div>

                        <div style="margin-bottom: 20px;">
                            <label style="display: block; font-size: 13px; font-weight: 700; margin-bottom: 8px;">
                                <?php esc_html_e('Visitor Description & Notice Body', 'gopixel-admin-studio'); ?>
                            </label>
                            <textarea name="maint_content" rows="4" class="mwp-textarea" style="width: 100%;"><?php echo esc_textarea($content); ?></textarea>
                        </div>

                        <div style="margin-bottom: 20px;">
                            <label style="display: block; font-size: 13px; font-weight: 700; margin-bottom: 8px;">
                                <?php esc_html_e('Use Content of an Existing Page (optional)', 'gopixel-admin-studio'); ?>
                            </label>
                            <?php
                            wp_dropdown_pages([
                                'name'              => 'maint_use_existing_page_id',
                                'selected'          => absint($maint['useExistingPageId'] ?? 0),
                                'show_option_none'  => esc_html__('— Use the heading & notice above —', 'gopixel-admin-studio'),
                                'option_none_value' => 0,
                                'class'             => 'mwp-select',
                                'post_status'       => ['publish'],
                            ]);
                            ?>
                            <p class="mwp-card-desc" style="font-size: 12px; margin-top: 6px;">
                                <?php esc_html_e('When selected, the maintenance screen shows the selected page title and content rendered through the active theme filters, instead of the built-in copy.', 'gopixel-admin-studio'); ?>
                            </p>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px;">
                            <div>
                                <label style="display: block; font-size: 13px; font-weight: 700; margin-bottom: 8px;">
                                    <?php esc_html_e('Excluded URL Paths (Wildcard Bypass)', 'gopixel-admin-studio'); ?>
                                </label>
                                <textarea name="maint_excluded_urls" rows="3" class="mwp-textarea" style="width: 100%; font-family: 'JetBrains Mono', monospace; font-size: 12px;" placeholder="/api/*&#10;/wp-json/*&#10;/webhooks/*"><?php echo esc_textarea(implode("
", (array) ($maint['excludedUrls'] ?? ['/api/*', '/wp-json/*']))); ?></textarea>
                                <span style="font-size: 11px; opacity: 0.65; display: block; margin-top: 4px;">
                                    <?php esc_html_e('One path per line. Requests matching these URLs will bypass maintenance mode.', 'gopixel-admin-studio'); ?>
                                </span>
                            </div>
                            <div>
                                <label style="display: block; font-size: 13px; font-weight: 700; margin-bottom: 8px;">
                                    <?php esc_html_e('Atmosphere & Background', 'gopixel-admin-studio'); ?>
                                </label>
                                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                                    <input type="color" name="maint_bg_color" value="<?php echo esc_attr($bg_color); ?>" style="width: 48px; height: 38px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: transparent; cursor: pointer;" />
                                    <code id="mwp-sim-color-code" style="font-size: 13px; font-weight: 700; background: rgba(255,255,255,0.1); padding: 6px 12px; border-radius: 8px;"><?php echo esc_html($bg_color); ?></code>
                                </div>
                                <label style="display: block; font-size: 12px; font-weight: 700; margin-bottom: 6px;">
                                    <?php esc_html_e('Background Visual Type', 'gopixel-admin-studio'); ?>
                                </label>
                                <select name="maint_bg_type" class="mwp-select" style="width: 100%;">
                                    <option value="glass-pattern" <?php selected($bg_type, 'glass-pattern'); ?>><?php esc_html_e('Glassmorphic Radial Mesh Glow', 'gopixel-admin-studio'); ?></option>
                                    <option value="aurora" <?php selected($bg_type, 'aurora'); ?>><?php esc_html_e('Aurora Northern Lights Wave', 'gopixel-admin-studio'); ?></option>
                                    <option value="deep-space" <?php selected($bg_type, 'deep-space'); ?>><?php esc_html_e('Deep Space Slate & Stars', 'gopixel-admin-studio'); ?></option>
                                </select>
                            </div>
                        </div>

                        <div style="padding-top: 18px; border-top: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; justify-content: space-between;">
                            <input type="submit" class="button button-primary mwp-btn-primary" value="<?php esc_attr_e('Save Maintenance Settings', 'gopixel-admin-studio'); ?>" />
                            <a href="<?php echo esc_url(home_url('/')); ?>" target="_blank" class="mwp-btn-secondary">
                                <span class="dashicons dashicons-external"></span>
                                <span><?php esc_html_e('Test as Visitor (Incognito Tab)', 'gopixel-admin-studio'); ?></span>
                            </a>
                        </div>
                    </div>
                </form>
            </div>

            <!-- Tab 2: 301/302 Redirects & 404 Handler -->
            <div id="mwp-sec-redirects" class="mwp-tab-content" style="display: none;">
                <div class="mwp-studio-card">
                    <div class="mwp-flex-between" style="margin-bottom: 18px; padding-bottom: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
                        <div class="mwp-flex-align">
                            <div class="mwp-icon-box" style="background: rgba(14, 165, 233, 0.2); color: #38bdf8;">
                                <span class="dashicons dashicons-redo"></span>
                            </div>
                            <div>
                                <h3 class="mwp-card-title"><?php esc_html_e('Active URL Redirection Rules', 'gopixel-admin-studio'); ?></h3>
                                <p class="mwp-card-desc"><?php esc_html_e('Manage plain 301 Permanent, 302 Temporary, and 307 Internal redirects. Regex, wildcard and 410 rules are in the Pro add-on.', 'gopixel-admin-studio'); ?></p>
                            </div>
                        </div>
                    </div>

                    <?php if (empty($redirects)) : ?>
                        <div style="text-align: center; padding: 32px 20px; background: rgba(255, 255, 255, 0.03); border: 1px dashed rgba(255, 255, 255, 0.15); border-radius: 12px; margin-bottom: 24px;">
                            <span class="dashicons dashicons-randomize" style="font-size: 32px; width: 32px; height: 32px; opacity: 0.4; margin-bottom: 8px;"></span>
                            <p style="margin: 0; color: rgba(255, 255, 255, 0.6); font-size: 13px;"><?php esc_html_e('No redirect rules configured yet. Create your first rule below.', 'gopixel-admin-studio'); ?></p>
                        </div>
                    <?php else : ?>
                        <div style="overflow-x: auto; margin-bottom: 24px;">
                            <table class="widefat striped" style="background: transparent; border-radius: 10px; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.1);">
                                <thead>
                                    <tr style="background: rgba(255, 255, 255, 0.05);">
                                        <th style="padding: 10px 14px;"><?php esc_html_e('Source Path', 'gopixel-admin-studio'); ?></th>
                                        <th style="padding: 10px 14px;"><?php esc_html_e('Target Path or URL', 'gopixel-admin-studio'); ?></th>
                                        <th style="padding: 10px 14px;"><?php esc_html_e('HTTP Code', 'gopixel-admin-studio'); ?></th>
                                        <th style="padding: 10px 14px;"><?php esc_html_e('Type', 'gopixel-admin-studio'); ?></th>
                                        <th style="padding: 10px 14px;"><?php esc_html_e('Hits', 'gopixel-admin-studio'); ?></th>
                                        <th style="padding: 10px 14px; text-align: right;"><?php esc_html_e('Actions', 'gopixel-admin-studio'); ?></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php foreach ($redirects as $r) : ?>
                                        <tr>
                                            <td style="padding: 10px 14px;"><code><?php echo esc_html($r['sourceUrl'] ?? ''); ?></code></td>
                                            <td style="padding: 10px 14px;"><code><?php echo esc_html($r['targetUrl'] ?? ''); ?></code></td>
                                            <td style="padding: 10px 14px;">
                                                <span style="font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 6px; background: <?php echo intval($r['statusCode'] ?? 301) === 301 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)'; ?>; color: <?php echo intval($r['statusCode'] ?? 301) === 301 ? '#34d399' : '#fbbf24'; ?>;">
                                                    <?php echo intval($r['statusCode'] ?? 301); ?>
                                                </span>
                                            </td>
                                            <td style="padding: 10px 14px;">
                                                <?php if (!empty($r['isWildcard'])) : ?>
                                                    <span style="font-size:10px; font-weight:800; background:rgba(56,189,248,0.2); color:#38bdf8; padding:2px 6px; border-radius:4px;"><?php esc_html_e('WILDCARD', 'gopixel-admin-studio'); ?></span>
                                                <?php elseif (!empty($r['isRegex'])) : ?>
                                                    <span style="font-size:10px; font-weight:800; background:rgba(139,92,246,0.2); color:#a78bfa; padding:2px 6px; border-radius:4px;"><?php esc_html_e('REGEX', 'gopixel-admin-studio'); ?></span>
                                                <?php else : ?>
                                                    <span style="opacity:0.5; font-size:12px;"><?php esc_html_e('Exact', 'gopixel-admin-studio'); ?></span>
                                                <?php endif; ?>
                                            </td>
                                            <td style="padding: 10px 14px; font-variant-numeric: tabular-nums;">
                                                <?php echo absint($hit_counts[$r['id'] ?? ''] ?? 0); ?>
                                            </td>
                                            <td style="padding: 10px 14px; text-align: right;">
                                                <form method="post" action="" style="display:inline;" onsubmit="return confirm('Delete this redirect rule?');">
                                                    <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                                                    <input type="hidden" name="mwp_studio_action" value="delete_redirect" />
                                                    <input type="hidden" name="delete_redirect_id" value="<?php echo esc_attr($r['id'] ?? ''); ?>" />
                                                    <button type="submit" class="button button-small" style="background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 6px; cursor: pointer;">
                                                        <?php esc_html_e('Delete', 'gopixel-admin-studio'); ?>
                                                    </button>
                                                </form>
                                            </td>
                                        </tr>
                                    <?php endforeach; ?>
                                </tbody>
                            </table>
                        </div>
                    <?php endif; ?>

                    <h4 style="margin: 0 0 14px 0; font-size: 14px; font-weight: 800;"><?php esc_html_e('Add New Redirect Rule', 'gopixel-admin-studio'); ?></h4>
                    <form method="post" action="">
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                        <input type="hidden" name="mwp_studio_action" value="add_redirect" />

                        <div style="display: grid; grid-template-columns: 2fr 2fr 1fr; gap: 14px; margin-bottom: 16px; align-items: end;">
                            <div>
                                <label style="display: block; font-size: 12px; font-weight: 700; margin-bottom: 6px;">
                                    <?php esc_html_e('Source Path (e.g. /old-page)', 'gopixel-admin-studio'); ?>
                                </label>
                                <input type="text" name="new_redirect_source" required placeholder="/old-link" class="mwp-input" style="width: 100%;" />
                            </div>
                            <div>
                                <label style="display: block; font-size: 12px; font-weight: 700; margin-bottom: 6px;">
                                    <?php esc_html_e('Target Path or URL', 'gopixel-admin-studio'); ?>
                                </label>
                                <input type="text" name="new_redirect_target" required placeholder="/new-link" class="mwp-input" style="width: 100%;" />
                            </div>
                            <div>
                                <label style="display: block; font-size: 12px; font-weight: 700; margin-bottom: 6px;">
                                    <?php esc_html_e('HTTP Code', 'gopixel-admin-studio'); ?>
                                </label>
                                <select name="new_redirect_code" class="mwp-select" style="width: 100%;">
                                    <option value="301">301 (Permanent)</option>
                                    <option value="302">302 (Temporary)</option>
                                    <option value="307">307 (Temporary)</option>
                                </select>
                            </div>
                        </div>

                        <input type="submit" class="button button-primary mwp-btn-primary" value="<?php esc_attr_e('Add Redirect Rule', 'gopixel-admin-studio'); ?>" />
                        <p class="mwp-card-desc" style="font-size: 12px; margin-top: 12px;">
                            <?php esc_html_e('Regex and wildcard rules, 410 responses, the 404 log and CSV import are in GoPixel Admin Studio Pro. Rules made there show in this list.', 'gopixel-admin-studio'); ?>
                        </p>
                    </form>
                </div>
            </div>

            <!-- Tab 3: Live Maintenance Screen Simulator matching Preview exactly -->
            <div id="mwp-sec-preview" class="mwp-tab-content" style="display: none;">
                <div class="mwp-studio-card" style="padding: 0; overflow: hidden; border-radius: 16px;">
                    <!-- Mock Browser Top Bar -->
                    <div style="padding: 12px 18px; background: rgba(0, 0, 0, 0.4); border-bottom: 1px solid rgba(255, 255, 255, 0.1); display: flex; align-items: center; gap: 14px;">
                        <div style="display: flex; gap: 6px;">
                            <span style="width: 10px; height: 10px; border-radius: 50%; background: #ef4444; display: inline-block;"></span>
                            <span style="width: 10px; height: 10px; border-radius: 50%; background: #f59e0b; display: inline-block;"></span>
                            <span style="width: 10px; height: 10px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                        </div>
                        <div style="background: rgba(255, 255, 255, 0.08); border-radius: 6px; padding: 4px 12px; font-size: 11px; font-family: monospace; color: rgba(255, 255, 255, 0.7); flex-grow: 1; max-width: 420px; text-align: center;">
                            https://<?php echo esc_html($GLOBALS['mwpas_input']['server']['HTTP_HOST'] ?? 'yoursite.com'); ?>/
                        </div>
                    </div>

                    <!-- Simulator Canvas -->
                    <div id="mwp-sim-canvas" style="background-color: <?php echo esc_attr($bg_color); ?>; min-height: 440px; display: flex; align-items: center; justify-content: center; padding: 40px 20px; position: relative; overflow: hidden; transition: background-color 0.3s ease;">
                        <!-- Radial background glow -->
                        <div style="position: absolute; width: 340px; height: 340px; border-radius: 50%; background: radial-gradient(circle, rgba(139, 92, 246, 0.25) 0%, rgba(236, 72, 153, 0.15) 50%, transparent 70%); filter: blur(50px); pointer-events: none;"></div>

                        <!-- Centered Floating Glass Box -->
                        <div style="position: relative; z-index: 2; max-width: 520px; width: 100%; background: rgba(18, 15, 33, 0.8); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 20px; padding: 40px 32px; text-align: center; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);">
                            <div style="display: inline-flex; align-items: center; gap: 6px; background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(239, 68, 68, 0.4); color: #fca5a5; padding: 5px 14px; border-radius: 20px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; margin-bottom: 18px; text-transform: uppercase;">
                                <span class="dashicons dashicons-warning" style="font-size: 14px; width: 14px; height: 14px; line-height: 14px;"></span>
                                <span><?php esc_html_e('Scheduled System Maintenance', 'gopixel-admin-studio'); ?></span>
                            </div>
                            <h2 id="mwp-sim-heading" style="font-size: 24px; font-weight: 800; color: #ffffff; margin: 0 0 14px 0; line-height: 1.3;">
                                <?php echo esc_html($heading); ?>
                            </h2>
                            <p id="mwp-sim-content" style="font-size: 14px; color: rgba(255, 255, 255, 0.75); line-height: 1.6; margin: 0 0 24px 0;">
                                <?php echo esc_html($content); ?>
                            </p>
                            <div style="font-size: 11px; font-weight: 700; color: rgba(255, 255, 255, 0.4); letter-spacing: 1px; text-transform: uppercase;">
                                HTTP STATUS 503 SERVICE UNAVAILABLE
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <?php
        echo '</div>';
    }

    public function render_utilities_page() {
        $this->render_tabs('utilities');
        $config = self::get_config();
        $util = $config['utilities'] ?? [];
        ?>
        <div class="card" style="max-width: 900px; padding: 24px; border-radius: 12px;">
            <h2><?php esc_html_e('Utilities & Toolkit Suite', 'gopixel-admin-studio'); ?></h2>
            <p style="font-size:14px; color:#475569; margin-bottom: 20px;">
                <?php esc_html_e('High-productivity tools for content managers and site administrators.', 'gopixel-admin-studio'); ?>
            </p>

            <form method="post" action="">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="save_utilities" />

                <h3><?php esc_html_e('Media & Upload Capabilities', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('Sanitized SVG Uploads', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_svg_upload" value="1" <?php checked(!empty($util['enableSvgUpload'])); ?> /> <?php esc_html_e('Allow SVG vector image uploads (with automated XML sanitization)', 'gopixel-admin-studio'); ?></label>
                            <?php
                            $svg_roles = (array) ($util['svgAllowedRoles'] ?? []);
                            $all_roles = function_exists('get_editable_roles') ? get_editable_roles() : [];
                            if (!empty($all_roles)) :
                            ?>
                            <input type="hidden" name="util_svg_roles_present" value="1" />
                            <div style="margin-top:8px; padding:10px 12px; border-radius:8px; background:rgba(139,92,246,0.06); border:1px dashed rgba(139,92,246,0.35);">
                                <div style="font-size:12px; font-weight:600; margin-bottom:6px;"><?php esc_html_e('Limit SVG uploads to these roles (leave all unchecked to allow every upload-capable role):', 'gopixel-admin-studio'); ?></div>
                                <?php foreach ($all_roles as $role_key => $role_data) : ?>
                                    <label style="margin-right:14px; display:inline-block;">
                                        <input type="checkbox" name="util_svg_roles[]" value="<?php echo esc_attr($role_key); ?>" <?php checked(in_array($role_key, $svg_roles, true)); ?> />
                                        <?php echo esc_html(translate_user_role($role_data['name'])); ?>
                                    </label>
                                <?php endforeach; ?>
                            </div>
                            <?php endif; ?>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('AVIF Next-Gen Images', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_avif_upload" value="1" <?php checked(!empty($util['enableAvifUpload'])); ?> /> <?php esc_html_e('Allow AVIF modern high-efficiency image format uploads in Media Library', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('Content Management & Duplication', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('1-Click Duplicator', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_content_duplicate" value="1" <?php checked(!empty($util['enableContentDuplication'])); ?> /> <?php esc_html_e('Add 1-Click "Duplicate" row action to Posts, Pages, and Custom Post Types', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Navigation Menu Duplicator', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_menu_duplicator" value="1" <?php checked(!empty($util['enableNavMenuDuplicator'])); ?> /> <?php esc_html_e('Add 1-Click Duplicate action to Appearance -> Menus', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Drag & Drop Reordering', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_drag_drop_order" value="1" <?php checked(!empty($util['enableDragDropOrder'])); ?> /> <?php esc_html_e('Enable drag-and-drop sort ordering in hierarchical post/page lists', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                </table>

                <hr style="margin:20px 0;" />

                <h3><?php esc_html_e('Routing, SEO & Diagnostics', 'gopixel-admin-studio'); ?></h3>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php esc_html_e('404 Error Auto-Redirect', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_redirect_404" value="1" <?php checked(!empty($util['redirect404ToHome'])); ?> /> <?php esc_html_e('Automatically redirect all 404 error pages', 'gopixel-admin-studio'); ?></label><br /><br />
                            <label><?php esc_html_e('Destination URL:', 'gopixel-admin-studio'); ?> </label>
                            <input type="text" name="util_redirect_404_url" value="<?php echo esc_attr($util['redirect404CustomUrl'] ?? '/'); ?>" class="regular-text" style="width:220px;" placeholder="/" />
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('Dashboard System Summary', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_system_summary" value="1" <?php checked(!empty($util['showSystemSummary'])); ?> /> <?php esc_html_e('Show PHP, Web Server, and DB summary in the WordPress dashboard "At a Glance" widget', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php esc_html_e('SEO Discouraged Warning', 'gopixel-admin-studio'); ?></th>
                        <td>
                            <label><input type="checkbox" name="util_search_engines_warning" value="1" <?php checked(!empty($util['searchEnginesWarning'])); ?> /> <?php esc_html_e('Display an admin warning notice when "Discourage search engines from indexing this site" is checked', 'gopixel-admin-studio'); ?></label>
                        </td>
                    </tr>
                </table>

                <p class="submit">
                    <input type="submit" class="button button-primary" value="<?php esc_attr_e('Save Utilities Settings', 'gopixel-admin-studio'); ?>" />
                </p>
            </form>
        </div>
        <?php
        echo '</div>';
    }

    public function render_pro_page() {
        $this->render_tabs('pro');
        $pro_features = [
            ['label' => __('Object cache engines', 'gopixel-admin-studio'), 'detail' => __('Redis, Memcached and APCu behind one drop-in, with Site Health tuning.', 'gopixel-admin-studio')],
            ['label' => __('Cache automation', 'gopixel-admin-studio'), 'detail' => __('A separate mobile cache, a purge schedule, a warm-up and edge purge when content changes.', 'gopixel-admin-studio')],
            ['label' => __('Edge purge', 'gopixel-admin-studio'), 'detail' => __('Purge Cloudflare and Varnish. Send LiteSpeed headers, ESI and mobile vary.', 'gopixel-admin-studio')],
            ['label' => __('Advanced fields', 'gopixel-admin-studio'), 'detail' => __('Relationship, gallery and flexible content fields, a show-if rule on any field, and JSON import of field groups.', 'gopixel-admin-studio')],
            ['label' => __('PHP snippets', 'gopixel-admin-studio'), 'detail' => __('PHP snippets that run on your server, with a kill switch and the last error on screen.', 'gopixel-admin-studio')],
            ['label' => __('Advanced security', 'gopixel-admin-studio'), 'detail' => __('Two-factor login, CAPTCHA, an audit log and email alerts.', 'gopixel-admin-studio'), 'soon' => true],
            ['label' => __('Advanced redirects', 'gopixel-admin-studio'), 'detail' => __('Regex and wildcard rules, 410 responses, a 404 log with counts and CSV import.', 'gopixel-admin-studio')],
            ['label' => __('Client mode', 'gopixel-admin-studio'), 'detail' => __('Hide and rename the Studio, role presets and hidden update screens.', 'gopixel-admin-studio'), 'soon' => true],
            ['label' => __('Network tools', 'gopixel-admin-studio'), 'detail' => __('A multisite dashboard and per-site settings presets.', 'gopixel-admin-studio'), 'soon' => true],
            ['label' => __('Ops tools', 'gopixel-admin-studio'), 'detail' => __('Database and media library tools, and staging helpers.', 'gopixel-admin-studio'), 'soon' => true],
        ];
        // The same area, side by side: no dead controls, only text.
        $pro_compare = [
            ['area' => __('Caching & performance', 'gopixel-admin-studio'), 'free' => __('Disk page cache, gzip compression and a one-click purge.', 'gopixel-admin-studio'), 'pro' => __('Object cache engines (Redis, Memcached, APCu), a separate mobile cache, a purge schedule, a warm-up and edge purge.', 'gopixel-admin-studio')],
            ['area' => __('Content & fields', 'gopixel-admin-studio'), 'free' => __('Custom post types, taxonomies, and text, media and select fields.', 'gopixel-admin-studio'), 'pro' => __('Relationship, gallery and flexible content fields, a show-if rule, and JSON import of field groups.', 'gopixel-admin-studio')],
            ['area' => __('Code snippets', 'gopixel-admin-studio'), 'free' => __('Custom admin CSS, site CSS and head code such as Google Tag Manager.', 'gopixel-admin-studio'), 'pro' => __('PHP snippets that run on the server, with a kill switch and the last error on screen.', 'gopixel-admin-studio')],
            ['area' => __('Security & login', 'gopixel-admin-studio'), 'free' => __('Custom login URL, a 404 for wp-login.php, a login ID rule and strong passwords.', 'gopixel-admin-studio'), 'pro' => __('Coming soon: two-factor login, CAPTCHA, an audit log and email alerts.', 'gopixel-admin-studio')],
            ['area' => __('Maintenance & redirects', 'gopixel-admin-studio'), 'free' => __('Exact-match redirects for old URLs, and a maintenance mode screen.', 'gopixel-admin-studio'), 'pro' => __('Regex and wildcard rules, 410 responses, a 404 log with counts and CSV import.', 'gopixel-admin-studio')],
            ['area' => __('The Studio itself', 'gopixel-admin-studio'), 'free' => __('Glass theme, menu rules, white label, login screen, footer and settings backup.', 'gopixel-admin-studio'), 'pro' => __('Coming soon: client mode with role presets and hidden update screens, a multisite dashboard and per-site presets.', 'gopixel-admin-studio')],
        ];
        ?>
        <div class="card" style="max-width: 900px; padding: 24px; border-radius: 12px;">
            <h2><?php esc_html_e('GoPixel Admin Studio Pro', 'gopixel-admin-studio'); ?></h2>
            <p style="font-size:14px; color:#475569;">
                <?php esc_html_e('You have the free plugin. Every feature it shows is open: nothing is locked and there is no trial.', 'gopixel-admin-studio'); ?>
            </p>
            <p style="font-size:14px; color:#475569;">
                <?php esc_html_e('Pro is a separate add-on plugin. It needs the free plugin and adds the modules below. Your saved settings stay as they are, so you can add or remove Pro at any time.', 'gopixel-admin-studio'); ?>
                <?php esc_html_e('The modules marked Coming soon are not in the add-on yet. They arrive in a later Pro release; do not buy Pro for them now.', 'gopixel-admin-studio'); ?>
            </p>

            <h3 style="margin: 22px 0 6px 0;"><?php esc_html_e('Free does this. Pro adds this.', 'gopixel-admin-studio'); ?></h3>
            <table class="widefat striped" style="margin: 10px 0 26px;">
                <thead>
                    <tr>
                        <th scope="col" style="width: 18%;"><?php esc_html_e('Area', 'gopixel-admin-studio'); ?></th>
                        <th scope="col" style="width: 38%;"><?php esc_html_e('In the free plugin', 'gopixel-admin-studio'); ?></th>
                        <th scope="col"><?php esc_html_e('In Pro', 'gopixel-admin-studio'); ?></th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($pro_compare as $row) : ?>
                        <tr>
                            <td><strong><?php echo esc_html($row['area']); ?></strong></td>
                            <td><?php echo esc_html($row['free']); ?></td>
                            <td><?php echo esc_html($row['pro']); ?></td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>

            <h3 style="margin: 0 0 6px 0;"><?php esc_html_e('The Pro modules', 'gopixel-admin-studio'); ?></h3>
            <table class="widefat striped" style="margin: 0 0 22px;">
                <thead>
                    <tr>
                        <th scope="col"><?php esc_html_e('Pro module', 'gopixel-admin-studio'); ?></th>
                        <th scope="col"><?php esc_html_e('What it does', 'gopixel-admin-studio'); ?></th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($pro_features as $pro_feature) : ?>
                        <tr>
                            <td><strong><?php echo esc_html($pro_feature['label']); ?></strong>
                                <?php if (!empty($pro_feature['soon'])) : ?>
                                    <span style="display:inline-block; margin-left:6px; padding:1px 7px; border-radius:9px; background:#fef3c7; color:#92400e; font-size:11px; font-weight:600; vertical-align:middle;"><?php esc_html_e('Coming soon', 'gopixel-admin-studio'); ?></span>
                                <?php endif; ?>
                            </td>
                            <td><?php echo esc_html($pro_feature['detail']); ?></td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>

            <p style="margin: 0 0 8px 0;">
                <a href="<?php echo esc_url('https://gopixel.in/pages/gopixel-admin-studio'); ?>" target="_blank" rel="noopener noreferrer" class="button button-primary">
                    <?php esc_html_e('Get GoPixel Admin Studio Pro', 'gopixel-admin-studio'); ?>
                </a>
            </p>
            <p style="font-size:12px; color:#64748b; margin: 0;">
                <?php esc_html_e('Both editions are GPL-2.0-or-later. A Pro licence pays for updates and support, not for the source code.', 'gopixel-admin-studio'); ?>
            </p>
        </div>
        <?php
        echo '</div>';
    }

    public function render_settings_page() {
        $this->render_tabs('settings');
        $config = self::get_config();
        // The export is copied to the clipboard and often pasted into a ticket
        // or a chat, so secrets are replaced with a placeholder. Import keeps
        // the saved value when the placeholder comes back unchanged.
        $export = $config;
        foreach (['redisPassword', 'cloudflareApiToken'] as $secret_key) {
            if (!empty($export['caching'][$secret_key])) {
                $export['caching'][$secret_key] = '***REDACTED***';
            }
        }
        $config_json = wp_json_encode($export, JSON_PRETTY_PRINT);
        ?>
        <div class="card" style="max-width: 900px; padding: 24px; border-radius: 12px;">
            <h2><?php esc_html_e('Configuration Sync, Backup & Reset', 'gopixel-admin-studio'); ?></h2>
            <p style="font-size:14px; color:#475569;">
                <?php esc_html_e('Easily synchronize your settings between the GoPixel Admin Studio web app and your WordPress installation.', 'gopixel-admin-studio'); ?>
            </p>

            <form method="post" action="">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="import_config" />
                <h3><?php esc_html_e('Import Configuration JSON', 'gopixel-admin-studio'); ?></h3>
                <textarea name="mwp_import_config_json" rows="8" style="width:100%; font-family:monospace; font-size:12px; padding:10px; border-radius:8px;" placeholder="<?php esc_attr_e('Paste configuration JSON here...', 'gopixel-admin-studio'); ?>"></textarea>
                <p>
                    <input type="submit" class="button button-primary" value="<?php esc_attr_e('Import & Apply Configuration', 'gopixel-admin-studio'); ?>" />
                </p>
            </form>

            <hr style="margin: 24px 0;" />

            <h3><?php esc_html_e('Export Current Live Configuration', 'gopixel-admin-studio'); ?></h3>
            <p class="description"><?php esc_html_e('Copy this JSON to import into the web app or save as an offsite backup.', 'gopixel-admin-studio'); ?></p>
            <textarea id="mwp-export-box" rows="8" readonly style="width:100%; font-family:monospace; font-size:12px; padding:10px; border-radius:8px; background:#f1f5f9;"><?php echo esc_textarea($config_json); ?></textarea>
            <p>
                <button type="button" class="button" onclick="navigator.clipboard.writeText(document.getElementById('mwp-export-box').value); alert('Configuration JSON copied to clipboard!');"><?php esc_html_e('Copy JSON to Clipboard', 'gopixel-admin-studio'); ?></button>
            </p>

            <hr style="margin: 24px 0;" />

            <h3><?php esc_html_e('Reset to Defaults', 'gopixel-admin-studio'); ?></h3>
            <p class="description"><?php esc_html_e('Reset all Studio settings back to factory defaults and revert theme styling to dormant state.', 'gopixel-admin-studio'); ?></p>
            <form method="post" action="" onsubmit="return confirm('Are you sure you want to reset all GoPixel Admin Studio configuration? This will clear custom settings.');">
                <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                <input type="hidden" name="mwp_studio_action" value="reset_defaults" />
                <input type="submit" class="button button-link-delete" value="<?php esc_attr_e('Reset All Settings to Factory Defaults', 'gopixel-admin-studio'); ?>" />
            </form>
        </div>
        <?php
        echo '</div>';
    }
}

// Activation hook to register post types and flush rewrite rules
register_activation_hook(__FILE__, function() {
    if (get_option('mwp_theme_enabled') === false) {
        update_option('mwp_theme_enabled', 1);
    }
    if (class_exists('Modern_WP_CPT_Fields')) {
        Modern_WP_CPT_Fields::register_custom_post_types();
        Modern_WP_CPT_Fields::register_custom_taxonomies();
    }
    flush_rewrite_rules();
});

// Deactivation hook
register_deactivation_hook(__FILE__, function() {
    flush_rewrite_rules();
    // The object-cache drop-in loads on its own, so it must go with the plugin.
    if (class_exists('Modern_WP_Caching')) {
        Modern_WP_Caching::on_deactivation();
    }
});

Modern_WP_Admin_Studio::instance();

/**
 * Fires once the free plugin and its modules are loaded. The Pro add-on
 * (a separate plugin) boots here. Keep the name stable: Pro depends on it.
 */
// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public action name kept for backward compatibility.
do_action('mwpas_loaded');
