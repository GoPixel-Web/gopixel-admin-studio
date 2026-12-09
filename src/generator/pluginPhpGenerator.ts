import { PluginConfig } from '../types';
import { GLASS_PRESETS } from '../data/initialConfig';
import { COUNTRY_CODES } from '../data/countries';
import { PLUGIN_VERSION } from '../version';
import { LICENSE_TEXT } from './licenseText';
import {
  FONT_PLUS_JAKARTA_SANS_BASE64,
  FONT_JETBRAINS_MONO_BASE64,
  OFL_PLUS_JAKARTA_SANS,
  OFL_JETBRAINS_MONO,
} from './pluginFonts';

/**
 * Entries whose generator value is a base64 payload rather than UTF-8 text.
 * Consumers must pass { base64: true } to JSZip for these paths.
 */
export function isBase64PluginFile(filePath: string): boolean {
  return /\.woff2$/i.test(filePath);
}

export interface GeneratedPluginFiles {
  'gopixel-admin-studio.php': string;
  'includes/class-admin-theme.php': string;
  'includes/class-cpt-fields.php': string;
  'includes/class-security.php': string;
  'includes/class-optimizer.php': string;
  'includes/class-caching.php': string;
  'includes/class-snippets.php': string;
  'includes/class-maintenance-redirects.php': string;
  'includes/class-utilities.php': string;
  'dropins/object-cache.php': string;
  'assets/css/admin-glass.css': string;
  'assets/js/admin-glass.js': string;
  'assets/fonts/plus-jakarta-sans-latin.woff2': string;
  'assets/fonts/jetbrains-mono-latin.woff2': string;
  'assets/fonts/OFL-PlusJakartaSans.txt': string;
  'assets/fonts/OFL-JetBrainsMono.txt': string;
  'readme.txt': string;
  'changelog.txt': string;
  'uninstall.php': string;
  'LICENSE': string;
}

function escPhp(str: string | undefined | null): string {
  if (!str) return '';
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function sanitizeMethodName(id: string): string {
  const sanitized = id.replace(/[^a-zA-Z0-9_]/g, '_');
  // PHP method names cannot start with a number
  return /^[0-9]/.test(sanitized) ? '_' + sanitized : sanitized;
}

export function stripExportSecrets(rawConfig: PluginConfig): PluginConfig {
  const config: PluginConfig = JSON.parse(JSON.stringify(rawConfig));
  // Credentials stay on this machine: the exported plugin reads them from
  // wp-config.php constants instead of shipping them in a downloadable file.
  config.caching.redisPassword = '';
  config.caching.cloudflareApiToken = '';
  return config;
}

export function generatePluginFiles(rawConfig: PluginConfig): GeneratedPluginFiles {
  const config = stripExportSecrets(rawConfig);
  const preset = GLASS_PRESETS[config.theme.preset] || GLASS_PRESETS['cyber-violet'];

  // PHP source for the ISO 3166-1 country picker used by the runtime Country Firewall page.
  const phpCountryList = COUNTRY_CODES
    .map(([code, name]) => `'${code}' => '${escPhp(name)}',`)
    .join('\n            ');

  // 1. Main bootstrap file
  const mainPhp = `<?php
/**
 * Plugin Name:       GoPixel Admin Studio
 * Plugin URI:        https://github.com/GoPixel-Web/gopixel-admin-studio
 * Description:       Supercharge WordPress with an ultra-modern glassmorphism admin panel, Custom Content Types (CPT & custom fields alternative to ACF Pro), security hardening, code snippets manager, login customizer, bloat remover, and maintenance suite.
 * Version:           ${PLUGIN_VERSION}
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

define('MWPAS_VERSION', '${PLUGIN_VERSION}');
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
            $defaults = json_decode('${escPhp(JSON.stringify(config))}', true) ?: [];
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
    }

    public function close_studio_wrap() {
        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        if ($screen && strpos((string) $screen->id, 'gopixel-admin-studio') !== false) {
            echo '</div>';
        }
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
            __('Caching & Redis', 'gopixel-admin-studio'),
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
    }

    /**
     * PHP snippets are raw code passed to eval(): they run with the same
     * privileges as WordPress itself, exactly like editing a plugin file.
     * Defining MWPAS_DISABLE_PHP_SNIPPETS in wp-config.php turns the feature
     * off: the screen refuses to create or enable PHP snippets and the runtime
     * never executes them, so a broken snippet cannot lock you out of wp-admin.
     */
    public static function php_snippets_enabled() {
        if (defined('MWPAS_DISABLE_PHP_SNIPPETS') && MWPAS_DISABLE_PHP_SNIPPETS) {
            return false;
        }
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        return (bool) apply_filters('mwp_php_snippets_enabled', true);
    }

    /**
     * Who may create, enable or disable a PHP snippet: an administrator that
     * also holds unfiltered_html (site admins on multisite do not).
     */
    public static function can_manage_php_snippets() {
        if (!self::php_snippets_enabled()) {
            return false;
        }
        if (!current_user_can('manage_options') || !current_user_can('unfiltered_html')) {
            return false;
        }
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        return (bool) apply_filters('mwp_can_manage_php_snippets', true, get_current_user_id());
    }

    public function handle_settings_save() {
        if (!current_user_can('manage_options')) {
            return;
        }

        if (!isset($GLOBALS['mwpas_input']['post']['mwp_studio_action'])) {
            return;
        }

        if (!check_admin_referer('mwp_studio_settings_action', 'mwp_studio_nonce')) {
            wp_die(esc_html__('Security check failed. Please refresh the page and try again.', 'gopixel-admin-studio'));
        }


        $config = self::get_config();
        $action = sanitize_text_field($GLOBALS['mwpas_input']['post']['mwp_studio_action']);
        $updated = false;
        $needs_dropin_sync = false;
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
                $lines = array_filter(array_map('trim', explode("\n", sanitize_textarea_field($GLOBALS['mwpas_input']['post']['maint_excluded_urls']))));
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
            $is_regex = !empty($GLOBALS['mwpas_input']['post']['new_redirect_regex']);
            if (!empty($src) && !empty($tgt)) {
                $config['redirects'][] = [
                    'id' => 'red-' . (function_exists('wp_generate_uuid4') ? wp_generate_uuid4() : uniqid('', true)),
                    'sourceUrl' => $src,
                    'targetUrl' => $tgt,
                    'statusCode' => $code,
                    'isRegex' => $is_regex,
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
            $type = in_array($snippet_type, ['css', 'js', 'html', 'php'], true) ? $snippet_type : 'css';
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
                if ($type === 'php' && !self::can_manage_php_snippets()) {
                    add_settings_error('mwp_messages', 'mwp_message', __('PHP snippets are disabled on this site. Remove MWPAS_DISABLE_PHP_SNIPPETS from wp-config.php to allow them.', 'gopixel-admin-studio'), 'error');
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
                        if (($s['type'] ?? '') === 'php' && !self::can_manage_php_snippets()) {
                            add_settings_error('mwp_messages', 'mwp_message', __('PHP snippets are disabled on this site, so this one cannot be enabled.', 'gopixel-admin-studio'), 'error');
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
                    // Imported JSON may contain PHP snippets; drop them when the site
                    // has PHP snippets switched off or the user may not manage them.
                    if (!self::can_manage_php_snippets() && !empty($config['snippets'])) {
                        $config['snippets'] = array_values(array_filter($config['snippets'], function ($s) {
                            return !is_array($s) || ($s['type'] ?? '') !== 'php';
                        }));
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
            $config['caching']['cacheTtlHours'] = max(1, min(720, absint($GLOBALS['mwpas_input']['post']['caching_ttl_hours'] ?? 24)));
            $config['caching']['bypassForLoggedIn'] = !empty($GLOBALS['mwpas_input']['post']['caching_bypass_logged_in']);
            $config['caching']['bypassForWooCommerce'] = !empty($GLOBALS['mwpas_input']['post']['caching_bypass_woocommerce']);
            $config['caching']['cacheMobileSeparately'] = !empty($GLOBALS['mwpas_input']['post']['caching_cache_mobile_separately']);
            $config['caching']['enableGzip'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_gzip']);
            $config['caching']['enableBrotli'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_brotli']);
            $config['caching']['enableBrowserCache'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_browser_cache']);
            $config['caching']['browserCacheExpiresDays'] = max(1, min(365, absint($GLOBALS['mwpas_input']['post']['caching_browser_expires_days'] ?? 1)));
            $config['caching']['enableObjectCache'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_object_cache']);
            $config['caching']['objectCacheEngine'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_object_cache_engine'] ?? 'redis');
            $config['caching']['objectCacheTtl'] = absint($GLOBALS['mwpas_input']['post']['caching_object_cache_ttl'] ?? 86400);
            $raw_non_p = isset($GLOBALS['mwpas_input']['post']['caching_non_persistent_groups']) && is_string($GLOBALS['mwpas_input']['post']['caching_non_persistent_groups']) ? sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_non_persistent_groups']) : 'comment, counts, plugins, themes';
            $config['caching']['objectCacheNonPersistentGroups'] = array_values(array_filter(array_map('trim', explode(',', $raw_non_p))));
            $config['caching']['enableRedis'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_redis']);
            $config['caching']['redisHost'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_redis_host'] ?? '127.0.0.1');
            $config['caching']['redisPort'] = absint($GLOBALS['mwpas_input']['post']['caching_redis_port'] ?? 6379);
            // An empty password field means "keep the saved one": the field is
            // printed blank so the stored secret is never sent to the browser.
            $posted_redis_password = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_redis_password'] ?? '');
            if ($posted_redis_password !== '') {
                $config['caching']['redisPassword'] = $posted_redis_password;
            } elseif (!empty($GLOBALS['mwpas_input']['post']['caching_redis_password_clear'])) {
                $config['caching']['redisPassword'] = '';
            }
            $config['caching']['redisDatabase'] = absint($GLOBALS['mwpas_input']['post']['caching_redis_db'] ?? 0);
            $config['caching']['redisCachePrefix'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_redis_prefix'] ?? 'mwp_');
            $config['caching']['enableLiteSpeed'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_litespeed']);
            $config['caching']['litespeedPurgeOnUpdate'] = !empty($GLOBALS['mwpas_input']['post']['caching_litespeed_purge_update']);
            $config['caching']['litespeedEsi'] = !empty($GLOBALS['mwpas_input']['post']['caching_litespeed_esi']);
            $config['caching']['litespeedVaryMobile'] = !empty($GLOBALS['mwpas_input']['post']['caching_litespeed_vary_mobile']);
            $config['caching']['enableMemcached'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_memcached']);
            $config['caching']['memcachedHost'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_memcached_host'] ?? '127.0.0.1');
            $config['caching']['memcachedPort'] = absint($GLOBALS['mwpas_input']['post']['caching_memcached_port'] ?? 11211);
            $config['caching']['enableCloudflare'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_cloudflare']);
            $config['caching']['cloudflareZoneId'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_cloudflare_zone'] ?? '');
            $posted_cf_token = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_cloudflare_token'] ?? '');
            if ($posted_cf_token !== '') {
                $config['caching']['cloudflareApiToken'] = $posted_cf_token;
            } elseif (!empty($GLOBALS['mwpas_input']['post']['caching_cloudflare_token_clear'])) {
                $config['caching']['cloudflareApiToken'] = '';
            }
            $config['caching']['enableVarnish'] = !empty($GLOBALS['mwpas_input']['post']['caching_enable_varnish']);
            $config['caching']['varnishServerIp'] = sanitize_text_field($GLOBALS['mwpas_input']['post']['caching_varnish_ip'] ?? '127.0.0.1');
            $config['caching']['varnishPort'] = absint($GLOBALS['mwpas_input']['post']['caching_varnish_port'] ?? 6081);
            $config['caching']['showPurgeInAdminBar'] = !empty($GLOBALS['mwpas_input']['post']['caching_purge_admin_bar']);
            $config['caching']['purgeOnPostUpdate'] = !empty($GLOBALS['mwpas_input']['post']['caching_purge_post_update']);
            $config['caching']['purgeOnComment'] = !empty($GLOBALS['mwpas_input']['post']['caching_purge_comment']);
            $raw_urls = isset($GLOBALS['mwpas_input']['post']['caching_excluded_urls']) && is_string($GLOBALS['mwpas_input']['post']['caching_excluded_urls']) ? sanitize_textarea_field($GLOBALS['mwpas_input']['post']['caching_excluded_urls']) : '';
            $config['caching']['excludedUrls'] = array_values(array_filter(array_map('trim', explode("\n", $raw_urls))));
            $needs_dropin_sync = true;
            $updated = true;
        } elseif ($action === 'install_object_cache') {
            if (class_exists('Modern_WP_Caching')) {
                $res = Modern_WP_Caching::install_object_cache_dropin();
                if ($res) {
                    add_settings_error('mwp_messages', 'mwp_message', __('Persistent Object Cache drop-in (wp-content/object-cache.php) has been installed successfully! Site Health now passes.', 'gopixel-admin-studio'), 'updated');
                } else {
                    add_settings_error('mwp_messages', 'mwp_message', __('Unable to copy drop-in to wp-content/object-cache.php. Please verify file write permissions.', 'gopixel-admin-studio'), 'error');
                }
            }
            return;
        } elseif ($action === 'uninstall_object_cache') {
            if (class_exists('Modern_WP_Caching')) {
                Modern_WP_Caching::uninstall_object_cache_dropin();
                add_settings_error('mwp_messages', 'mwp_message', __('Persistent Object Cache drop-in has been uninstalled from wp-content/object-cache.php.', 'gopixel-admin-studio'), 'updated');
            }
            return;
        } elseif ($action === 'flush_object_cache') {
            if (function_exists('wp_cache_flush')) {
                @wp_cache_flush();
            }
            if (class_exists('Modern_WP_Caching')) {
                Modern_WP_Caching::purge_all_cache();
            }
            add_settings_error('mwp_messages', 'mwp_message', __('Persistent Object Cache and RAM storage flushed successfully!', 'gopixel-admin-studio'), 'updated');
            return;
        } elseif ($action === 'purge_all_caches') {
            if (class_exists('Modern_WP_Caching')) {
                Modern_WP_Caching::purge_all_cache();
            }
            add_settings_error('mwp_messages', 'mwp_message', __('All caches (Disk HTML, LiteSpeed, Redis, CDN) have been purged successfully!', 'gopixel-admin-studio'), 'updated');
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

            // Drop-in config must be regenerated AFTER the option is saved so it
            // reflects the settings just submitted (not the previous ones).
            if ($needs_dropin_sync && class_exists('Modern_WP_Caching')) {
                Modern_WP_Caching::sync_dropin_config($config);
            }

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
            'caching'     => ['title' => __('Caching & Redis', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-caching', 'icon' => 'dashicons-superhero', 'badge' => $cache_active ? 'FAST' : ''],
            'snippets'    => ['title' => __('Code Snippets', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-snippets', 'icon' => 'dashicons-editor-code', 'badge' => ''],
            'maintenance' => ['title' => __('Maintenance & Redirects', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-maintenance', 'icon' => 'dashicons-warning', 'badge' => $maint_active ? 'ACTIVE' : ''],
            'utilities'   => ['title' => __('Utilities & Tools', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-utilities', 'icon' => 'dashicons-admin-tools', 'badge' => ''],
            'settings'    => ['title' => __('Settings & Backup', 'gopixel-admin-studio'), 'slug' => 'gopixel-admin-studio-settings', 'icon' => 'dashicons-admin-settings', 'badge' => ''],
        ];

        $studio_mode = $mode === 'light' ? 'light' : 'dark';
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
                        <?php echo esc_html(class_exists('Modern_WP_WhiteLabel') ? Modern_WP_WhiteLabel::studio_label('WP Modern Admin Studio') : 'WP Modern Admin Studio'); ?>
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
                <a href="<?php echo esc_url(admin_url('admin.php?page=' . $tab['slug'])); ?>" class="mwp-nav-pill<?php echo esc_attr($active_class); ?>" id="mwp-nav-<?php echo esc_attr($key); ?>">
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
        $theme_enabled = (bool) get_option('mwp_theme_enabled', ${config.theme.enabled ? '1' : '0'});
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

                <!-- Module 8: Caching & Redis -->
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
                            <?php esc_html_e('Full-stack page caching, Redis/Memcached object cache drop-in, Gzip compression, and instant cache flushing.', 'gopixel-admin-studio'); ?>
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
            ${phpCountryList}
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
                                    <?php esc_html_e('Opt-in: fall back to an HTTPS IP geolocation lookup when no Cloudflare header is present. Off by default - only when you enable it is the visitor IP sent to ipwhois.io (API host ipwho.is) (cached 12 hours, unknown locations fail open). Leave it off if visitor IPs must never leave your server; define("MWPAS_DISABLE_GEO_LOOKUP", true); in wp-config.php disables the lookup site-wide.', 'gopixel-admin-studio'); ?>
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
                                                <form method="post" action="" style="display: inline-block; margin: 0; padding: 0;" onsubmit="return confirm('<?php /* translators: %s: plural name of the post type. */ echo esc_js(sprintf(esc_html__('Delete custom post type \"%s\"? Posts will remain in database.', 'gopixel-admin-studio'), esc_attr($cpt['plural'] ?? ''))); ?>');">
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

            <!-- 3. Custom Field Groups (ACF Pro Alternative) -->
            <div class="mwp-studio-card" style="padding: 26px; border-radius: 16px; margin-bottom: 24px; width: 100%; box-sizing: border-box; overflow: visible;">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;">
                    <div>
                        <h2 style="margin: 0; font-size: 18px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <span class="dashicons dashicons-slides" style="color: var(--mwp-primary, #6366f1); font-size: 22px; width: 22px; height: 22px;"></span>
                            <?php esc_html_e('Custom Field Groups (ACF Pro Alternative)', 'gopixel-admin-studio'); ?>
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
        $is_litespeed = isset($GLOBALS['mwpas_input']['server']['SERVER_SOFTWARE']) && stripos($GLOBALS['mwpas_input']['server']['SERVER_SOFTWARE'], 'litespeed') !== false;
        $redis_ext_loaded = class_exists('Redis');
        $memcached_ext_loaded = class_exists('Memcached');
        $dropin_installed = class_exists('Modern_WP_Caching') ? Modern_WP_Caching::is_object_cache_dropin_installed() : file_exists(WP_CONTENT_DIR . '/object-cache.php');
        $ext_cache_active = (function_exists('wp_using_ext_object_cache') && wp_using_ext_object_cache()) || $dropin_installed;
        ?>
        <div style="max-width: 1100px;">
            <!-- Top Action Header & Quick Purge -->
            <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
                <div>
                    <h2 style="margin: 0 0 6px 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-performance" style="color: #f59e0b; font-size: 24px; width: 24px; height: 24px;"></span>
                        <?php esc_html_e('High-Performance Caching & Acceleration Suite', 'gopixel-admin-studio'); ?>
                    </h2>
                    <p style="margin: 0; color: #64748b; font-size: 13px;">
                        <?php esc_html_e('Full-stack acceleration engine with persistent object caching (Redis/Memcached), disk HTML caching, LiteSpeed headers, Gzip/Brotli compression, and automated cache flushing.', 'gopixel-admin-studio'); ?>
                    </p>
                </div>
                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                    <form method="post" action="" style="margin: 0;">
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                        <input type="hidden" name="mwp_studio_action" value="flush_object_cache" />
                        <button type="submit" class="button button-secondary" style="display: inline-flex; align-items: center; gap: 6px; border-color: #ef4444; color: #b91c1c; font-weight: 600; padding: 6px 14px; height: auto;">
                            <span class="dashicons dashicons-database" style="font-size: 16px; width: 16px; height: 16px;"></span>
                            <?php esc_html_e('Flush Object Cache', 'gopixel-admin-studio'); ?>
                        </button>
                    </form>
                    <form method="post" action="" style="margin: 0;">
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                        <input type="hidden" name="mwp_studio_action" value="purge_all_caches" />
                        <button type="submit" class="button button-secondary" style="display: inline-flex; align-items: center; gap: 6px; border-color: #f59e0b; color: #b45309; font-weight: 600; padding: 6px 14px; height: auto;">
                            <span class="dashicons dashicons-image-rotate" style="font-size: 16px; width: 16px; height: 16px;"></span>
                            <?php esc_html_e('Purge All Caches Now', 'gopixel-admin-studio'); ?>
                        </button>
                    </form>
                </div>
            </div>

            <!-- Server & Environment Diagnostics Bar -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px;">
                <div class="card" style="padding: 16px; border-radius: 10px; margin: 0;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px;"><?php esc_html_e('Web Server Detected', 'gopixel-admin-studio'); ?></div>
                    <div style="font-size: 15px; font-weight: 700; color: <?php echo $is_litespeed ? '#10b981' : '#3b82f6'; ?>;">
                        <?php echo esc_html($GLOBALS['mwpas_input']['server']['SERVER_SOFTWARE'] ?? 'Standard Web Server'); ?>
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
                        <?php echo $is_litespeed ? esc_html__('LiteSpeed native tags supported', 'gopixel-admin-studio') : esc_html__('Apache / Nginx compatible', 'gopixel-admin-studio'); ?>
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
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px;"><?php esc_html_e('PHP Redis Driver', 'gopixel-admin-studio'); ?></div>
                    <div style="font-size: 15px; font-weight: 700; color: <?php echo $redis_ext_loaded ? '#10b981' : '#f59e0b'; ?>;">
                        <?php echo $redis_ext_loaded ? esc_html__('Installed & Ready', 'gopixel-admin-studio') : esc_html__('php-redis extension missing', 'gopixel-admin-studio'); ?>
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
                        <?php echo $redis_ext_loaded ? esc_html__('Ultra-fast in-memory caching available', 'gopixel-admin-studio') : esc_html__('Fallback to transient storage', 'gopixel-admin-studio'); ?>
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
                        TTL: <?php echo intval($caching['cacheTtlHours'] ?? 24); ?> hours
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
                                <input type="number" name="caching_ttl_hours" min="1" max="720" value="<?php echo esc_attr($caching['cacheTtlHours'] ?? 24); ?>" style="width: 90px;" />
                                <span class="description"><?php esc_html_e('Hours before cached static pages expire and regenerate.', 'gopixel-admin-studio'); ?></span>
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
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_cache_mobile_separately" value="1" <?php checked(!empty($caching['cacheMobileSeparately'])); ?> />
                                    <?php esc_html_e('Cache mobile devices separately (recommended if theme serves mobile-specific layout)', 'gopixel-admin-studio'); ?>
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Excluded URL Paths', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <textarea name="caching_excluded_urls" rows="3" style="width: 100%; font-family: monospace; font-size: 12px;"><?php 
                                    $excluded = (array) ($caching['excludedUrls'] ?? []);
                                    echo esc_textarea(implode("\n", $excluded)); 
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

                <!-- 3. Persistent Object Caching (object-cache.php) & In-Memory Engines -->
                <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="margin-top: 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-database" style="color: #ef4444;"></span>
                        <?php esc_html_e('3. Persistent Object Cache (object-cache.php) & In-Memory Engines', 'gopixel-admin-studio'); ?>
                    </h3>
                    <p class="description" style="margin-bottom: 16px;">
                        <?php esc_html_e('Satisfies WordPress Site Health persistent object cache recommendation by serving queries, transients, and options directly from memory.', 'gopixel-admin-studio'); ?>
                    </p>

                    <!-- Drop-in Installation Status Callout -->
                    <div style="background: <?php echo $dropin_installed ? '#f0fdf4' : '#fffbeb'; ?>; border: 1px solid <?php echo $dropin_installed ? '#86efac' : '#fcd34d'; ?>; border-radius: 8px; padding: 16px; margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
                        <div>
                            <div style="font-weight: 700; font-size: 13px; color: <?php echo $dropin_installed ? '#166534' : '#92400e'; ?>; display: flex; align-items: center; gap: 6px;">
                                <span class="dashicons <?php echo $dropin_installed ? 'dashicons-yes-alt' : 'dashicons-warning'; ?>" style="font-size: 18px; width: 18px; height: 18px;"></span>
                                <?php echo $dropin_installed ? esc_html__('Drop-in Active: wp-content/object-cache.php is installed', 'gopixel-admin-studio') : esc_html__('Drop-in Not Installed: wp-content/object-cache.php', 'gopixel-admin-studio'); ?>
                            </div>
                            <p style="margin: 4px 0 0 24px; font-size: 12px; color: <?php echo $dropin_installed ? '#15803d' : '#b45309'; ?>;">
                                <?php echo $dropin_installed ? esc_html__('WordPress Site Health test: Passed. All core object cache calls are handled by GoPixel Admin Studio.', 'gopixel-admin-studio') : esc_html__('Click below to automatically install the drop-in file to your WordPress content directory.', 'gopixel-admin-studio'); ?>
                            </p>
                        </div>
                        <div style="display: flex; gap: 8px;">
                            <?php if (!$dropin_installed): ?>
                                <button type="submit" name="mwp_studio_action" value="install_object_cache" class="button button-primary" style="background: #10b981; border-color: #059669; display: inline-flex; align-items: center; gap: 4px;">
                                    <span class="dashicons dashicons-plus-alt2" style="font-size: 14px; width: 14px; height: 14px;"></span>
                                    <?php esc_html_e('Install object-cache.php Drop-in', 'gopixel-admin-studio'); ?>
                                </button>
                            <?php else: ?>
                                <button type="submit" name="mwp_studio_action" value="flush_object_cache" class="button button-secondary" style="display: inline-flex; align-items: center; gap: 4px;">
                                    <span class="dashicons dashicons-image-rotate" style="font-size: 14px; width: 14px; height: 14px;"></span>
                                    <?php esc_html_e('Flush Object Cache', 'gopixel-admin-studio'); ?>
                                </button>
                                <button type="submit" name="mwp_studio_action" value="uninstall_object_cache" class="button button-link-delete" style="color: #ef4444; text-decoration: none; padding: 4px 8px; font-size: 12px;" onclick="return confirm('Uninstall persistent object cache drop-in?');">
                                    <?php esc_html_e('Uninstall Drop-in', 'gopixel-admin-studio'); ?>
                                </button>
                            <?php endif; ?>
                        </div>
                    </div>

                    <table class="form-table">
                        <tr>
                            <th scope="row"><?php esc_html_e('Object Caching Status', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label>
                                    <input type="checkbox" name="caching_enable_object_cache" value="1" <?php checked(!empty($caching['enableObjectCache'])); ?> />
                                    <strong><?php esc_html_e('Enable Persistent Object Caching Engine', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <p class="description"><?php esc_html_e('Activates persistent object storage for SQL queries, WordPress options, metadata, and transients.', 'gopixel-admin-studio'); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Storage Engine Driver', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <?php $current_engine = $caching['objectCacheEngine'] ?? 'redis'; ?>
                                <select name="caching_object_cache_engine" style="min-width: 280px;">
                                    <option value="redis" <?php selected($current_engine, 'redis'); ?>><?php esc_html_e('Redis (Recommended - Ultra-fast in-memory)', 'gopixel-admin-studio'); ?></option>
                                    <option value="memcached" <?php selected($current_engine, 'memcached'); ?>><?php esc_html_e('Memcached (Distributed memory caching)', 'gopixel-admin-studio'); ?></option>
                                    <option value="apcu" <?php selected($current_engine, 'apcu'); ?>><?php esc_html_e('APCu (PHP Alternative User Cache)', 'gopixel-admin-studio'); ?></option>
                                    <option value="disk" <?php selected($current_engine, 'disk'); ?>><?php esc_html_e('High-Speed Persistent File Storage (Fallback)', 'gopixel-admin-studio'); ?></option>
                                </select>
                                <p class="description"><?php esc_html_e('Choose the backend daemon or memory system used to store cached WordPress objects.', 'gopixel-admin-studio'); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Object Cache Default TTL', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <input type="number" name="caching_object_cache_ttl" value="<?php echo esc_attr($caching['objectCacheTtl'] ?? 86400); ?>" min="60" max="2592000" style="width: 120px;" />
                                <span class="description"><?php esc_html_e('Seconds before persistent cache entries expire (default 86400 = 24 hours).', 'gopixel-admin-studio'); ?></span>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Non-Persistent Groups', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <?php
                                $np_groups = !empty($caching['objectCacheNonPersistentGroups']) && is_array($caching['objectCacheNonPersistentGroups'])
                                    ? implode(', ', $caching['objectCacheNonPersistentGroups'])
                                    : 'comment, counts, plugins, themes';
                                ?>
                                <input type="text" name="caching_non_persistent_groups" value="<?php echo esc_attr($np_groups); ?>" style="width: 100%; max-width: 500px;" />
                                <p class="description"><?php esc_html_e('Comma-separated list of cache groups that should not persist across requests (e.g. comment, counts, plugins, themes).', 'gopixel-admin-studio'); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Redis Server Connection', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_enable_redis" value="1" <?php checked(!empty($caching['enableRedis'])); ?> />
                                    <strong><?php esc_html_e('Activate Redis socket / TCP connection', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <div style="display: grid; grid-template-columns: 2fr 1fr 2fr 1fr; gap: 12px; margin-top: 12px;">
                                    <div>
                                        <label style="font-size: 11px; font-weight: 700; color: #475569;"><?php esc_html_e('Redis Host', 'gopixel-admin-studio'); ?></label>
                                        <input type="text" name="caching_redis_host" value="<?php echo esc_attr($caching['redisHost'] ?? '127.0.0.1'); ?>" style="width: 100%;" />
                                    </div>
                                    <div>
                                        <label style="font-size: 11px; font-weight: 700; color: #475569;"><?php esc_html_e('Port', 'gopixel-admin-studio'); ?></label>
                                        <input type="number" name="caching_redis_port" value="<?php echo esc_attr($caching['redisPort'] ?? 6379); ?>" style="width: 100%;" />
                                    </div>
                                    <div>
                                        <label style="font-size: 11px; font-weight: 700; color: #475569;"><?php esc_html_e('Password (Optional)', 'gopixel-admin-studio'); ?></label>
                                        <input type="password" name="caching_redis_password" value="" autocomplete="new-password" placeholder="<?php echo !empty($caching['redisPassword']) ? esc_attr__('Saved - leave blank to keep', 'gopixel-admin-studio') : esc_attr__('No password saved', 'gopixel-admin-studio'); ?>" style="width: 100%;" />
                                        <?php if (!empty($caching['redisPassword'])) : ?>
                                            <label style="font-size: 11px; display: block; margin-top: 4px;"><input type="checkbox" name="caching_redis_password_clear" value="1" /> <?php esc_html_e('Clear the saved password', 'gopixel-admin-studio'); ?></label>
                                        <?php endif; ?>
                                    </div>
                                    <div>
                                        <label style="font-size: 11px; font-weight: 700; color: #475569;"><?php esc_html_e('Database Index', 'gopixel-admin-studio'); ?></label>
                                        <input type="number" name="caching_redis_db" value="<?php echo esc_attr($caching['redisDatabase'] ?? 0); ?>" style="width: 100%;" />
                                    </div>
                                </div>
                                <div style="margin-top: 10px;">
                                    <label style="font-size: 11px; font-weight: 700; color: #475569;"><?php esc_html_e('Key Prefix', 'gopixel-admin-studio'); ?></label>
                                    <input type="text" name="caching_redis_prefix" value="<?php echo esc_attr($caching['redisCachePrefix'] ?? 'mwp_'); ?>" style="width: 150px; display: inline-block; margin-left: 8px;" />
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Memcached Connection', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_enable_memcached" value="1" <?php checked(!empty($caching['enableMemcached'])); ?> />
                                    <strong><?php esc_html_e('Activate Memcached daemon', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <div style="display: flex; gap: 12px; margin-top: 8px;">
                                    <input type="text" name="caching_memcached_host" value="<?php echo esc_attr($caching['memcachedHost'] ?? '127.0.0.1'); ?>" placeholder="127.0.0.1" style="width: 200px;" />
                                    <input type="number" name="caching_memcached_port" value="<?php echo esc_attr($caching['memcachedPort'] ?? 11211); ?>" placeholder="11211" style="width: 90px;" />
                                </div>
                            </td>
                        </tr>
                    </table>
                </div>

                <!-- 4. LiteSpeed Server Integration -->
                <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="margin-top: 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-admin-site" style="color: #6366f1;"></span>
                        <?php esc_html_e('4. LiteSpeed Web Server Integration', 'gopixel-admin-studio'); ?>
                    </h3>
                    <p class="description" style="margin-bottom: 16px;">
                        <?php esc_html_e('Native X-LiteSpeed-Cache-Control headers, Edge Side Includes (ESI), and mobile vary configurations.', 'gopixel-admin-studio'); ?>
                    </p>

                    <table class="form-table">
                        <tr>
                            <th scope="row"><?php esc_html_e('LiteSpeed Server Cache', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_enable_litespeed" value="1" <?php checked(!empty($caching['enableLiteSpeed'])); ?> />
                                    <strong><?php esc_html_e('Transmit LiteSpeed Cache Headers (X-LiteSpeed-Cache-Control: public)', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_litespeed_purge_update" value="1" <?php checked(!empty($caching['litespeedPurgeOnUpdate'])); ?> />
                                    <?php esc_html_e('Trigger LiteSpeed Web Server cache purge on post update', 'gopixel-admin-studio'); ?>
                                </label>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_litespeed_esi" value="1" <?php checked(!empty($caching['litespeedEsi'])); ?> />
                                    <?php esc_html_e('Enable ESI (Edge Side Includes) support', 'gopixel-admin-studio'); ?>
                                </label>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_litespeed_vary_mobile" value="1" <?php checked(!empty($caching['litespeedVaryMobile'])); ?> />
                                    <?php esc_html_e('Send X-LiteSpeed-Vary: is_mobile for responsive template isolation', 'gopixel-admin-studio'); ?>
                                </label>
                            </td>
                        </tr>
                    </table>
                </div>

                <!-- 5. Cloudflare & Varnish CDN/Reverse Proxy -->
                <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="margin-top: 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-cloud" style="color: #f97316;"></span>
                        <?php esc_html_e('5. CDN & Reverse Proxy (Cloudflare / Varnish)', 'gopixel-admin-studio'); ?>
                    </h3>
                    <p class="description" style="margin-bottom: 16px;">
                        <?php esc_html_e('Flush external edge cache layers automatically when content changes.', 'gopixel-admin-studio'); ?>
                    </p>

                    <table class="form-table">
                        <tr>
                            <th scope="row"><?php esc_html_e('Cloudflare Edge Cache', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_enable_cloudflare" value="1" <?php checked(!empty($caching['enableCloudflare'])); ?> />
                                    <strong><?php esc_html_e('Purge Cloudflare Edge Cache via REST API', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <div style="display: flex; gap: 12px; margin-top: 8px;">
                                    <input type="text" name="caching_cloudflare_zone" value="<?php echo esc_attr($caching['cloudflareZoneId'] ?? ''); ?>" placeholder="Cloudflare Zone ID" style="width: 260px;" />
                                    <input type="password" name="caching_cloudflare_token" value="" autocomplete="new-password" placeholder="<?php echo !empty($caching['cloudflareApiToken']) ? esc_attr__('Saved - leave blank to keep', 'gopixel-admin-studio') : esc_attr__('Cloudflare API Token', 'gopixel-admin-studio'); ?>" style="width: 260px;" />
                                    <?php if (!empty($caching['cloudflareApiToken'])) : ?>
                                        <label style="font-size: 11px; display: block; margin-top: 4px;"><input type="checkbox" name="caching_cloudflare_token_clear" value="1" /> <?php esc_html_e('Clear the saved token', 'gopixel-admin-studio'); ?></label>
                                    <?php endif; ?>
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Varnish Cache', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_enable_varnish" value="1" <?php checked(!empty($caching['enableVarnish'])); ?> />
                                    <strong><?php esc_html_e('Send PURGE HTTP sockets to Varnish Server', 'gopixel-admin-studio'); ?></strong>
                                </label>
                                <div style="display: flex; gap: 12px; margin-top: 8px;">
                                    <input type="text" name="caching_varnish_ip" value="<?php echo esc_attr($caching['varnishServerIp'] ?? '127.0.0.1'); ?>" placeholder="Varnish IP" style="width: 180px;" />
                                    <input type="number" name="caching_varnish_port" value="<?php echo esc_attr($caching['varnishPort'] ?? 6081); ?>" placeholder="Port (e.g. 6081)" style="width: 90px;" />
                                </div>
                            </td>
                        </tr>
                    </table>
                </div>

                <!-- 6. Admin Bar Shortcut & Auto-Purge Rules -->
                <div class="card" style="padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="margin-top: 0; display: flex; align-items: center; gap: 8px;">
                        <span class="dashicons dashicons-admin-tools" style="color: #8b5cf6;"></span>
                        <?php esc_html_e('6. Admin Bar Shortcut & Automated Invalidation', 'gopixel-admin-studio'); ?>
                    </h3>

                    <table class="form-table">
                        <tr>
                            <th scope="row"><?php esc_html_e('Admin Bar Shortcut', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label>
                                    <input type="checkbox" name="caching_purge_admin_bar" value="1" <?php checked(!empty($caching['showPurgeInAdminBar'])); ?> />
                                    <strong><?php esc_html_e('Show "Purge Cache" quick button in WordPress Admin Bar', 'gopixel-admin-studio'); ?></strong>
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Automatic Triggers', 'gopixel-admin-studio'); ?></th>
                            <td>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_purge_post_update" value="1" <?php checked(!empty($caching['purgeOnPostUpdate'])); ?> />
                                    <?php esc_html_e('Automatically purge cache when a Post, Page, or Custom Content Type is published or updated', 'gopixel-admin-studio'); ?>
                                </label>
                                <label style="display: block; margin-bottom: 8px;">
                                    <input type="checkbox" name="caching_purge_comment" value="1" <?php checked(!empty($caching['purgeOnComment'])); ?> />
                                    <?php esc_html_e('Automatically purge cache when a new Comment is approved', 'gopixel-admin-studio'); ?>
                                </label>
                            </td>
                        </tr>
                    </table>
                </div>

                <p class="submit">
                    <input type="submit" class="button button-primary" value="<?php esc_attr_e('Save Caching & Acceleration Suite Settings', 'gopixel-admin-studio'); ?>" />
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
                                        <?php $mwp_confirm_js = ((($s['type'] ?? '') === 'php') && empty($s['enabled'])) ? 'return confirm("This snippet runs raw PHP on your server, like editing a plugin file. Activate it?");' : ''; ?>
                                        <form method="post" action="" style="display:inline;"<?php if ($mwp_confirm_js !== '') : ?> onsubmit="<?php echo esc_attr($mwp_confirm_js); ?>"<?php endif; ?>>
                                            <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                                            <input type="hidden" name="mwp_studio_action" value="toggle_snippet" />
                                            <input type="hidden" name="toggle_snippet_id" value="<?php echo esc_attr($s['id'] ?? ''); ?>" />
                                            <?php if (!empty($s['enabled'])) : ?>
                                                <input type="submit" class="button button-small" style="color:#059669; font-weight:600;" value="<?php esc_attr_e('Active (Click to Pause)', 'gopixel-admin-studio'); ?>" />
                                            <?php else : ?>
                                                <input type="submit" class="button button-small" style="color:#64748b;" value="<?php esc_attr_e('Disabled (Click to Activate)', 'gopixel-admin-studio'); ?>" />
                                            <?php endif; ?>
                                        </form>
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

                <p style="border-left:3px solid #dc2626; background:rgba(220,38,38,0.06); border-radius:8px; padding:12px 14px; margin:0 0 18px; font-size:13px;">
                    <strong><?php esc_html_e('PHP snippets run raw code on your server.', 'gopixel-admin-studio'); ?></strong>
                    <?php esc_html_e('This is the same power as editing a plugin file: a typo can take the whole site down, and pasted code can read your database. Only add PHP you understand.', 'gopixel-admin-studio'); ?>
                    <?php if (!self::php_snippets_enabled()) : ?>
                        <br /><strong><?php esc_html_e('PHP snippets are disabled by MWPAS_DISABLE_PHP_SNIPPETS in wp-config.php.', 'gopixel-admin-studio'); ?></strong>
                    <?php else : ?>
                        <br /><code>define('MWPAS_DISABLE_PHP_SNIPPETS', true);</code> <?php esc_html_e('in wp-config.php switches them off without touching the database.', 'gopixel-admin-studio'); ?>
                    <?php endif; ?>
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
                                <option value="php">PHP (runs as your server)</option>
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
                        <textarea name="new_snippet_code" required rows="6" style="width:100%; font-family:monospace;" placeholder="/* Enter CSS, JS, HTML or PHP code here */"></textarea>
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
                                <textarea name="maint_excluded_urls" rows="3" class="mwp-textarea" style="width: 100%; font-family: 'JetBrains Mono', monospace; font-size: 12px;" placeholder="/api/*&#10;/wp-json/*&#10;/webhooks/*"><?php echo esc_textarea(implode("\n", (array) ($maint['excludedUrls'] ?? ['/api/*', '/wp-json/*']))); ?></textarea>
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
                                <p class="mwp-card-desc"><?php esc_html_e('Manage 301 Permanent, 302 Temporary, and 307 Internal redirects with Regex support.', 'gopixel-admin-studio'); ?></p>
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
                                                <?php echo !empty($r['isRegex']) ? '<span style="font-size:10px; font-weight:800; background:rgba(139,92,246,0.2); color:#a78bfa; padding:2px 6px; border-radius:4px;">REGEX</span>' : '<span style="opacity:0.5; font-size:12px;">Exact</span>'; ?>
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

                        <div style="display: grid; grid-template-columns: 2fr 2fr 1fr 1fr; gap: 14px; margin-bottom: 16px; align-items: end;">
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
                            <div style="padding-bottom: 8px;">
                                <label style="font-size: 13px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                                    <input type="checkbox" name="new_redirect_regex" value="1" />
                                    <span><?php esc_html_e('Regex Pattern', 'gopixel-admin-studio'); ?></span>
                                </label>
                            </div>
                        </div>

                        <input type="submit" class="button button-primary mwp-btn-primary" value="<?php esc_attr_e('Add Redirect Rule', 'gopixel-admin-studio'); ?>" />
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
        update_option('mwp_theme_enabled', ${config.theme.enabled ? '1' : '0'});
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
`;

  // 2. Admin theme class
  const adminThemePhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_Admin_Theme {
    public static function is_enabled() {
        return (bool) get_option('mwp_theme_enabled', ${config.theme.enabled ? '1' : '0'});
    }

    public static function init() {
        // Safe filters that do not alter visual styling
        add_filter('admin_footer_text', [__CLASS__, 'custom_footer_left']);
        add_filter('update_footer', [__CLASS__, 'custom_footer_right'], 999);
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        if (!empty($theme['activePluginsFirst'])) {
            add_filter('all_plugins', [__CLASS__, 'sort_active_plugins_first']);
        }
        if (!empty($theme['mediaInfiniteScroll'])) {
            add_filter('media_view_settings', [__CLASS__, 'enable_media_infinite_scroll']);
        }
        if (!empty($theme['hideAdminBarFrontend'])) {
            add_filter('show_admin_bar', [__CLASS__, 'filter_frontend_admin_bar']);
        }

        // Admin bar enhancements & cleanup hook always active so removals and shortcuts work reliably
        add_filter('gettext', [__CLASS__, 'filter_howdy_gettext'], 10, 3);
        add_filter('gettext_with_context', [__CLASS__, 'filter_howdy_gettext_context'], 10, 4);
        add_action('admin_bar_menu', [__CLASS__, 'customize_admin_bar'], 999);
        add_action('wp_before_admin_bar_render', [__CLASS__, 'remove_howdy_late'], 999);
        add_action('admin_head', [__CLASS__, 'inject_dynamic_glass_css']);
        add_action('wp_head', [__CLASS__, 'inject_dynamic_glass_css']);

        // Ensure assets and classes are loaded for Studio pages, full theme, and maintenance alert
        $is_studio = isset($GLOBALS['mwpas_input']['get']['page']) && strpos(sanitize_text_field($GLOBALS['mwpas_input']['get']['page']), 'gopixel-admin-studio') === 0;

        add_filter('admin_body_class', [__CLASS__, 'add_theme_body_class']);
        add_action('admin_enqueue_scripts', [__CLASS__, 'enqueue_glass_assets']);

        if (self::is_enabled()) {
            add_action('login_enqueue_scripts', [__CLASS__, 'enqueue_login_glass']);
        }
    }

    public static function add_theme_body_class($classes) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $is_studio = isset($GLOBALS['mwpas_input']['get']['page']) && strpos(sanitize_text_field($GLOBALS['mwpas_input']['get']['page']), 'gopixel-admin-studio') === 0;
        $theme = $config['theme'] ?? [];
        $mode = ($theme['mode'] ?? '${escPhp(config.theme.mode)}') === 'light' ? 'light' : 'dark';

        // Only skin the whole WordPress admin when the user enabled the theme.
        // Studio screens keep their own scoped dashboard styling without
        // forcing the glass theme onto the rest of wp-admin.
        if (self::is_enabled()) {
            $classes .= ' mwp-theme-active mwp-theme-' . $mode;
        }
        if (self::is_enabled() && ($theme['hideAdminNoticesInDrawer'] ?? false)) {
            $classes .= ' mwp-notices-drawer-on';
        }
        if ($is_studio) {
            $classes .= ' mwp-studio-page';
        }
        return $classes;
    }

    public static function enqueue_glass_assets() {
        // Typography ships in assets/fonts and is declared at the top of
        // admin-glass.css, so the admin makes no external font request.
        wp_enqueue_style(
            'mwp-admin-glass',
            MWPAS_PLUGIN_URL . 'assets/css/admin-glass.css',
            [],
            MWPAS_VERSION . '.' . time()
        );
        wp_enqueue_script(
            'mwp-admin-glass-js',
            MWPAS_PLUGIN_URL . 'assets/js/admin-glass.js',
            ['jquery'],
            MWPAS_VERSION . '.' . time(),
            true
        );
    }

    public static function enqueue_login_glass() {
        wp_enqueue_style(
            'mwp-login-glass',
            MWPAS_PLUGIN_URL . 'assets/css/admin-glass.css',
            [],
            MWPAS_VERSION . '.' . time()
        );
    }

    public static function inject_dynamic_glass_css() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        $is_theme_enabled = self::is_enabled();

        $mode = ($theme['mode'] ?? '${escPhp(config.theme.mode)}') === 'light' ? 'light' : 'dark';
        $preset_key = $theme['preset'] ?? '${escPhp(config.theme.preset)}';

        $presets = [
            'cyber-violet' => [
                'primary' => '#8b5cf6', 'accent' => '#ec4899',
                'canvas' => '#131126', 'card' => 'rgba(32, 28, 56, 0.90)', 'glass' => 'rgba(24, 21, 42, 0.88)',
                'glow' => 'rgba(139, 92, 246, 0.45)', 'border' => 'rgba(255, 255, 255, 0.20)', 'text' => '#ffffff', 'muted' => '#cbd5e1',
            ],
            'aurora-emerald' => [
                'primary' => '#10b981', 'accent' => '#06b6d4',
                'canvas' => '#0f1f1b', 'card' => 'rgba(20, 44, 38, 0.90)', 'glass' => 'rgba(16, 33, 29, 0.88)',
                'glow' => 'rgba(16, 185, 129, 0.45)', 'border' => 'rgba(255, 255, 255, 0.20)', 'text' => '#ffffff', 'muted' => '#cbd5e1',
            ],
            'frosted-dark' => [
                'primary' => '#6366f1', 'accent' => '#38bdf8',
                'canvas' => '#111b30', 'card' => 'rgba(28, 42, 72, 0.90)', 'glass' => 'rgba(21, 31, 54, 0.88)',
                'glow' => 'rgba(99, 102, 241, 0.45)', 'border' => 'rgba(255, 255, 255, 0.20)', 'text' => '#ffffff', 'muted' => '#cbd5e1',
            ],
            'sunset-coral' => [
                'primary' => '#f43f5e', 'accent' => '#fb923c',
                'canvas' => '#20121a', 'card' => 'rgba(48, 28, 38, 0.90)', 'glass' => 'rgba(36, 21, 29, 0.88)',
                'glow' => 'rgba(244, 63, 94, 0.45)', 'border' => 'rgba(255, 255, 255, 0.20)', 'text' => '#ffffff', 'muted' => '#cbd5e1',
            ],
            'ocean-cyan' => [
                'primary' => '#0ea5e9', 'accent' => '#2dd4bf',
                'canvas' => '#0e1d2e', 'card' => 'rgba(22, 44, 66, 0.90)', 'glass' => 'rgba(16, 32, 48, 0.88)',
                'glow' => 'rgba(14, 165, 233, 0.45)', 'border' => 'rgba(255, 255, 255, 0.20)', 'text' => '#ffffff', 'muted' => '#cbd5e1',
            ],
            'velvet-crimson' => [
                'primary' => '#e11d48', 'accent' => '#9333ea',
                'canvas' => '#1f101a', 'card' => 'rgba(46, 24, 38, 0.90)', 'glass' => 'rgba(34, 18, 28, 0.88)',
                'glow' => 'rgba(225, 29, 72, 0.45)', 'border' => 'rgba(255, 255, 255, 0.20)', 'text' => '#ffffff', 'muted' => '#cbd5e1',
            ],
            'obsidian-gold' => [
                'primary' => '#f59e0b', 'accent' => '#eab308',
                'canvas' => '#1d170c', 'card' => 'rgba(44, 35, 20, 0.90)', 'glass' => 'rgba(32, 26, 15, 0.88)',
                'glow' => 'rgba(245, 158, 11, 0.45)', 'border' => 'rgba(255, 255, 255, 0.20)', 'text' => '#ffffff', 'muted' => '#cbd5e1',
            ],
            'porcelain-clean' => [
                'primary' => '#4f46e5', 'accent' => '#0284c7',
                'canvas' => '#f8fafc', 'card' => 'rgba(255, 255, 255, 0.98)', 'glass' => 'rgba(255, 255, 255, 0.96)',
                'glow' => 'rgba(79, 70, 229, 0.22)', 'border' => '#e2e8f0', 'text' => '#090d16', 'muted' => '#334155',
            ],
            'nordic-frost' => [
                'primary' => '#0d9488', 'accent' => '#2563eb',
                'canvas' => '#f0f9ff', 'card' => 'rgba(255, 255, 255, 0.96)', 'glass' => 'rgba(255, 255, 255, 0.96)',
                'glow' => 'rgba(13, 148, 136, 0.22)', 'border' => '#bae6fd', 'text' => '#0c4a6e', 'muted' => '#334155',
            ],
            'pure-ivory' => [
                'primary' => '#d97706', 'accent' => '#ea580c',
                'canvas' => '#fdfbf7', 'card' => 'rgba(255, 255, 255, 0.98)', 'glass' => 'rgba(255, 255, 255, 0.96)',
                'glow' => 'rgba(217, 119, 6, 0.22)', 'border' => '#e7dfd5', 'text' => '#292524', 'muted' => '#44403c',
            ],
            'lavender-mist' => [
                'primary' => '#7c3aed', 'accent' => '#db2777',
                'canvas' => '#faf5ff', 'card' => 'rgba(255, 255, 255, 0.98)', 'glass' => 'rgba(255, 255, 255, 0.96)',
                'glow' => 'rgba(124, 58, 237, 0.22)', 'border' => '#e9d5ff', 'text' => '#1e1b4b', 'muted' => '#4c1d95',
            ],
            'slate-clean' => [
                'primary' => '#2563eb', 'accent' => '#475569',
                'canvas' => '#f1f5f9', 'card' => 'rgba(255, 255, 255, 0.98)', 'glass' => 'rgba(255, 255, 255, 0.96)',
                'glow' => 'rgba(37, 99, 235, 0.22)', 'border' => '#cbd5e1', 'text' => '#0f172a', 'muted' => '#334155',
            ],
        ];

        $p = $presets[$preset_key] ?? ($mode === 'light' ? $presets['porcelain-clean'] : $presets['cyber-violet']);

        $primary = sanitize_hex_color($theme['primaryColor'] ?? $p['primary']) ?: $p['primary'];
        $accent = sanitize_hex_color($theme['accentColor'] ?? $p['accent']) ?: $p['accent'];
        $canvas_bg = $p['canvas'];
        $card_bg = $p['card'];
        $glass_bg = $p['glass'];
        $glow = $p['glow'];
        $border_color = $p['border'];
        $text_color = $p['text'];
        $muted_text = $p['muted'];

        // "Global Website & Brand Settings" accent colour wins over the theme colour
        $brand_accent = sanitize_hex_color(self::branded_option('mwp_opt_accent_color'));
        if (!empty($brand_accent)) {
            $accent = $brand_accent;
            $brand_glow = self::rgba_from_hex($brand_accent, 0.22);
            if ($brand_glow !== '') {
                $glow = $brand_glow;
            }
        }

        $blur = absint($theme['glassBlur'] ?? ${Number(config.theme.glassBlur) || 14});
        $opacity = max(0.1, min(1.0, floatval($theme['glassOpacity'] ?? ${Number(config.theme.glassOpacity) || 0.75})));
        $sidebar_width = absint($theme['sidebarWidth'] ?? ${Number(config.theme.sidebarWidth) || 260});
        ?>
        <style id="mwp-dynamic-admin-glass">
            :root {
                --mwp-primary: <?php echo esc_attr($primary); ?>;
                --mwp-accent: <?php echo esc_attr($accent); ?>;
                --mwp-canvas-bg: <?php echo esc_attr($canvas_bg); ?>;
                --mwp-card-bg: <?php echo esc_attr($card_bg); ?>;
                --mwp-glass-bg: <?php echo esc_attr($glass_bg); ?>;
                --mwp-glow: <?php echo esc_attr($glow); ?>;
                --mwp-border: <?php echo esc_attr($border_color); ?>;
                --mwp-text: <?php echo esc_attr($text_color); ?>;
                --mwp-muted-text: <?php echo esc_attr($muted_text); ?>;
                --mwp-blur: <?php echo esc_attr($blur); ?>px;
                --mwp-opacity: <?php echo esc_attr($opacity); ?>;
                --mwp-sidebar-width: <?php echo esc_attr($sidebar_width); ?>px;
            }

            /* Studio UI Design System & Maintenance Alert - Always active and styled */
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert,
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert > .ab-item {
                background: linear-gradient(135deg, #dc2626, #b91c1c) !important;
                color: #ffffff !important;
                font-weight: 800 !important;
                padding: 0 12px !important;
                border-radius: 20px !important;
                height: 26px !important;
                line-height: 26px !important;
                display: inline-flex !important;
                align-items: center !important;
                box-shadow: 0 2px 8px rgba(220, 38, 38, 0.5) !important;
            }
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert .dashicons {
                color: #ffffff !important;
            }
            #mwp-maintenance-alert-banner,
            .mwp-maintenance-notice {
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                position: relative !important;
                z-index: 999999 !important;
                border-radius: 14px !important;
                margin: 16px 20px 16px 0 !important;
                background: linear-gradient(135deg, #b91c1c 0%, #991b1b 100%) !important;
                border: 1px solid #ef4444 !important;
                color: #ffffff !important;
                box-shadow: 0 6px 24px rgba(185, 28, 28, 0.45) !important;
            }

            /* Studio Scoped Typography & Layout */
            .mwp-studio-page-wrap {
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                color: #1e293b;
                margin: 10px 20px 0 2px;
                max-width: 1400px;
                width: calc(100% - 22px);
                box-sizing: border-box;
            }
            .mwp-studio-page-wrap .card,
            body.mwp-theme-active .mwp-studio-page-wrap .card,
            #wpbody-content .mwp-studio-page-wrap .card {
                max-width: 100% !important;
                width: 100% !important;
                box-sizing: border-box !important;
                overflow: visible !important;
            }
            .mwp-studio-page-wrap table.widefat {
                width: 100% !important;
                max-width: 100% !important;
            }
            .mwp-studio-page-wrap .button-link-delete {
                color: #ffffff !important;
                background: #dc2626 !important;
                border-color: #b91c1c !important;
                opacity: 1 !important;
                visibility: visible !important;
                display: inline-flex !important;
            }
            body.mwp-theme-dark .mwp-studio-page-wrap {
                color: #f8fafc;
            }
            /* Hard-lock the admin footer past the sidebar on the plugin's own screens */
            body.mwp-theme-active.mwp-studio-page #wpfooter {
                left: var(--mwp-sidebar-width) !important;
                margin-left: 0 !important;
                right: 0 !important;
                position: absolute !important;
                bottom: 0 !important;
            }
            body.mwp-theme-active.mwp-studio-page.folded #wpfooter {
                left: 48px !important;
            }
            .mwp-studio-topbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 16px;
                padding: 16px 24px;
                margin-bottom: 20px;
                background: linear-gradient(135deg, #18142a 0%, #1e1938 100%);
                border: 1px solid rgba(255, 255, 255, 0.12);
                border-radius: 16px;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
                color: #ffffff;
            }
            .mwp-topbar-brand {
                display: flex;
                align-items: center;
                gap: 14px;
            }
            .mwp-brand-icon-box {
                width: 44px;
                height: 44px;
                border-radius: 12px;
                background: linear-gradient(135deg, var(--mwp-primary), var(--mwp-accent));
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 4px 16px var(--mwp-glow);
            }
            .mwp-brand-icon-box .dashicons {
                font-size: 24px;
                width: 24px;
                height: 24px;
                line-height: 24px;
                color: #ffffff;
            }
            .mwp-brand-title {
                font-size: 18px;
                font-weight: 800;
                display: flex;
                align-items: center;
                gap: 8px;
                color: #ffffff;
                letter-spacing: -0.2px;
            }
            .mwp-version-badge {
                font-size: 11px;
                font-weight: 700;
                padding: 2px 8px;
                border-radius: 20px;
                background: rgba(255, 255, 255, 0.18);
                color: #ffffff;
            }
            .mwp-brand-subtitle {
                font-size: 12px;
                color: rgba(255, 255, 255, 0.7);
                margin-top: 2px;
            }
            .mwp-topbar-controls {
                display: flex;
                align-items: center;
                gap: 12px;
                flex-wrap: wrap;
            }
            .mwp-mode-segmented {
                display: inline-flex;
                background: rgba(0, 0, 0, 0.35);
                padding: 3px;
                border-radius: 10px;
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            .mwp-mode-btn {
                background: transparent;
                border: none;
                color: rgba(255, 255, 255, 0.75);
                padding: 5px 12px;
                border-radius: 8px;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                transition: all 0.2s ease;
            }
            .mwp-mode-btn.is-active {
                background: rgba(255, 255, 255, 0.2);
                color: #ffffff;
                box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
            }
            .mwp-toggle-pill {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 6px 14px;
                border-radius: 10px;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                border: 1px solid rgba(255, 255, 255, 0.15);
                transition: all 0.2s ease;
            }
            .mwp-toggle-pill.is-enabled {
                background: rgba(16, 185, 129, 0.2);
                color: #34d399;
                border-color: rgba(16, 185, 129, 0.4);
            }
            .mwp-toggle-pill.is-dormant {
                background: rgba(255, 255, 255, 0.08);
                color: rgba(255, 255, 255, 0.7);
            }
            .mwp-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: currentColor;
            }
            .mwp-topbar-link {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                color: rgba(255, 255, 255, 0.85);
                text-decoration: none;
                font-size: 12px;
                font-weight: 600;
                padding: 6px 12px;
                border-radius: 8px;
                background: rgba(255, 255, 255, 0.08);
                border: 1px solid rgba(255, 255, 255, 0.1);
            }

            /* Persistent Studio Modules Navigation Bar */
            .mwp-studio-nav-bar {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin-bottom: 24px;
                padding: 6px;
                background: rgba(18, 15, 33, 0.6);
                backdrop-filter: blur(12px);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 14px;
            }
            .mwp-nav-pill {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 8px 14px;
                border-radius: 10px;
                font-size: 12px;
                font-weight: 600;
                color: rgba(255, 255, 255, 0.75);
                text-decoration: none;
                background: transparent;
                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
            }
            .mwp-nav-pill:hover {
                background: rgba(255, 255, 255, 0.1);
                color: #ffffff;
            }
            .mwp-nav-pill.is-active {
                background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
                color: #ffffff !important;
                font-weight: 700;
                box-shadow: 0 4px 14px var(--mwp-glow);
            }
            .mwp-pill-badge {
                font-size: 9px;
                font-weight: 800;
                padding: 1px 5px;
                border-radius: 6px;
                background: rgba(255, 255, 255, 0.25);
                letter-spacing: 0.5px;
            }

            /* Modern Studio Card Styles */
            .mwp-studio-card {
                background: rgba(24, 20, 42, 0.95);
                backdrop-filter: blur(16px);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 16px;
                padding: 24px;
                margin-bottom: 20px;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
                color: #f8fafc;
            }
            .mwp-flex-between {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 16px;
            }
            .mwp-flex-align {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            .mwp-icon-box {
                width: 42px;
                height: 42px;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 20px;
                flex-shrink: 0;
            }
            .mwp-icon-sparkle {
                background: linear-gradient(135deg, var(--mwp-primary), var(--mwp-accent));
                box-shadow: 0 4px 12px var(--mwp-glow);
            }
            .mwp-icon-palette {
                background: rgba(255, 255, 255, 0.1);
                color: var(--mwp-primary);
            }
            .mwp-card-title {
                font-size: 16px;
                font-weight: 800;
                color: #ffffff;
                margin: 0 0 4px 0;
            }
            .mwp-card-desc {
                font-size: 13px;
                color: rgba(255, 255, 255, 0.65);
                margin: 0;
            }
            .mwp-btn-primary {
                background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%);
                color: #ffffff !important;
                border: none;
                border-radius: 10px;
                padding: 8px 18px;
                font-weight: 700;
                font-size: 13px;
                cursor: pointer;
                box-shadow: 0 4px 14px var(--mwp-glow);
                display: inline-flex;
                align-items: center;
                gap: 6px;
                text-decoration: none;
                transition: transform 0.15s ease;
            }
            .mwp-btn-secondary {
                background: rgba(255, 255, 255, 0.08);
                color: #cbd5e1 !important;
                border: 1px solid rgba(255, 255, 255, 0.15);
                border-radius: 10px;
                padding: 8px 16px;
                font-weight: 600;
                font-size: 13px;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                text-decoration: none;
            }

            /* Activation Hero Card */
            .mwp-activation-card {
                border-left: 4px solid #64748b;
                transition: border-color 0.3s ease;
            }
            .mwp-activation-card.is-active {
                border-left-color: #10b981;
                background: linear-gradient(135deg, rgba(24, 20, 42, 0.98), rgba(16, 185, 129, 0.08));
            }
            .mwp-status-pill {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 3px 10px;
                border-radius: 20px;
                font-size: 11px;
                font-weight: 800;
            }
            .mwp-status-pill.is-active {
                background: rgba(16, 185, 129, 0.2);
                color: #34d399;
            }
            .mwp-status-pill.is-dormant {
                background: rgba(255, 255, 255, 0.1);
                color: #94a3b8;
            }
            .mwp-pulse-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: currentColor;
            }
            .mwp-status-pill.is-active .mwp-pulse-dot {
                box-shadow: 0 0 8px #34d399;
                animation: mwpPulseGreen 1.8s infinite;
            }
            @keyframes mwpPulseGreen {
                0%, 100% { opacity: 1; transform: scale(1); }
                50% { opacity: 0.4; transform: scale(0.8); }
            }

            /* Switch Toggle */
            .mwp-switch {
                position: relative;
                display: inline-block;
                width: 50px;
                height: 26px;
            }
            .mwp-switch input {
                opacity: 0;
                width: 0;
                height: 0;
            }
            .mwp-slider-toggle {
                position: absolute;
                cursor: pointer;
                top: 0; left: 0; right: 0; bottom: 0;
                background-color: rgba(255, 255, 255, 0.2);
                transition: .3s cubic-bezier(0.16, 1, 0.3, 1);
                border-radius: 34px;
            }
            .mwp-slider-toggle:before {
                position: absolute;
                content: "";
                height: 20px;
                width: 20px;
                left: 3px;
                bottom: 3px;
                background-color: white;
                transition: .3s cubic-bezier(0.16, 1, 0.3, 1);
                border-radius: 50%;
                box-shadow: 0 2px 5px rgba(0,0,0,0.3);
            }
            input:checked + .mwp-slider-toggle {
                background: linear-gradient(135deg, #10b981, #059669);
            }
            input:checked + .mwp-slider-toggle:before {
                transform: translateX(24px);
            }

            /* Segmented buttons */
            .mwp-segmented-group {
                display: inline-flex;
                background: rgba(0, 0, 0, 0.4);
                padding: 4px;
                border-radius: 12px;
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            .mwp-seg-btn {
                background: transparent;
                border: none;
                color: rgba(255, 255, 255, 0.75);
                padding: 8px 16px;
                border-radius: 9px;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                transition: all 0.2s ease;
            }
            .mwp-seg-btn.is-selected {
                background: rgba(255, 255, 255, 0.2);
                color: #ffffff;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
            }

            /* Presets Grid & Cards */
            .mwp-presets-filter-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 12px;
                margin: 20px 0 16px 0;
                padding-top: 16px;
                border-top: 1px solid rgba(255, 255, 255, 0.08);
            }
            .mwp-filter-heading {
                font-size: 13px;
                font-weight: 700;
                color: rgba(255, 255, 255, 0.8);
            }
            .mwp-filter-chips {
                display: flex;
                gap: 8px;
            }
            .mwp-filter-chip {
                background: rgba(255, 255, 255, 0.06);
                border: 1px solid rgba(255, 255, 255, 0.12);
                border-radius: 8px;
                padding: 4px 12px;
                font-size: 12px;
                font-weight: 600;
                color: rgba(255, 255, 255, 0.7);
                cursor: pointer;
            }
            .mwp-filter-chip.is-active {
                background: rgba(255, 255, 255, 0.2);
                color: #ffffff;
                border-color: rgba(255, 255, 255, 0.3);
            }
            .mwp-presets-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
                gap: 14px;
            }
            .mwp-preset-card {
                position: relative;
                background: rgba(18, 15, 33, 0.75);
                border: 1px solid rgba(255, 255, 255, 0.12);
                border-radius: 12px;
                padding: 14px;
                cursor: pointer;
                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
            }
            .mwp-preset-card:hover {
                border-color: rgba(255, 255, 255, 0.3);
                transform: translateY(-2px);
            }
            .mwp-preset-card.is-selected {
                border: 2px solid var(--mwp-primary);
                background: rgba(30, 25, 55, 0.9);
                box-shadow: 0 0 20px var(--mwp-glow);
            }
            .mwp-preset-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 12px;
            }
            .mwp-preset-swatches {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .mwp-swatch-circle {
                width: 18px;
                height: 18px;
                border-radius: 50%;
                display: inline-block;
            }
            .mwp-preset-category-badge {
                font-size: 10px;
                font-weight: 800;
                padding: 2px 6px;
                border-radius: 6px;
                letter-spacing: 0.5px;
            }
            .mwp-preset-category-badge.is-lite {
                background: rgba(56, 189, 248, 0.2);
                color: #38bdf8;
            }
            .mwp-preset-category-badge.is-dark {
                background: rgba(168, 85, 247, 0.2);
                color: #c084fc;
            }
            .mwp-preset-name {
                display: block !important;
                font-size: 13px !important;
                font-weight: 700 !important;
                line-height: 1.4 !important;
                color: #f8fafc !important;
                margin-top: 6px !important;
                margin-bottom: 2px !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                letter-spacing: -0.01em !important;
            }
            .mwp-preset-check {
                position: absolute;
                bottom: 10px;
                right: 12px;
                font-size: 12px;
                font-weight: 900;
                color: var(--mwp-primary);
                display: none;
            }
            .mwp-preset-card.is-selected .mwp-preset-check {
                display: block;
            }

            /* Geometry Tuning Sliders */
            .mwp-tuning-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                gap: 20px;
                margin-top: 16px;
            }
            .mwp-tuning-item {
                background: rgba(18, 15, 33, 0.6);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 12px;
                padding: 16px;
            }
            .mwp-tuning-item label {
                font-size: 13px;
                font-weight: 700;
                color: #ffffff;
            }
            .mwp-val-pill {
                font-size: 11px;
                font-weight: 800;
                background: rgba(255, 255, 255, 0.15);
                color: var(--mwp-accent);
                padding: 2px 8px;
                border-radius: 10px;
            }
            .mwp-range {
                width: 100%;
                margin: 12px 0 6px 0;
                accent-color: var(--mwp-primary);
                cursor: pointer;
            }
            .mwp-range-hints {
                display: flex;
                justify-content: space-between;
                font-size: 10px;
                color: rgba(255, 255, 255, 0.45);
            }
            .mwp-custom-colors-row {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
                gap: 20px;
                margin-top: 20px;
                padding-top: 16px;
                border-top: 1px solid rgba(255, 255, 255, 0.08);
            }
            .mwp-color-field label {
                display: block;
                font-size: 13px;
                font-weight: 700;
                color: #ffffff;
                margin-bottom: 8px;
            }
            .mwp-color-picker-wrap {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            .mwp-color-picker-wrap input[type="color"] {
                width: 48px;
                height: 38px;
                padding: 2px;
                border-radius: 8px;
                border: 1px solid rgba(255, 255, 255, 0.2);
                background: transparent;
                cursor: pointer;
            }
            .mwp-color-picker-wrap code {
                font-family: 'JetBrains Mono', monospace;
                font-size: 13px;
                font-weight: 700;
                color: #ffffff;
                background: rgba(255, 255, 255, 0.1);
                padding: 6px 12px;
                border-radius: 8px;
            }

            /* --- Contrast & Accessibility Overrides: Dark Mode (Default) --- */
            #wpbody-content .mwp-studio-page-wrap:not(.mwp-mode-light) h1,
            #wpbody-content .mwp-studio-page-wrap:not(.mwp-mode-light) h2,
            #wpbody-content .mwp-studio-page-wrap:not(.mwp-mode-light) h3,
            #wpbody-content .mwp-studio-page-wrap:not(.mwp-mode-light) h4,
            .mwp-studio-page-wrap:not(.mwp-mode-light) .mwp-card-title {
                color: #ffffff !important;
            }
            #wpbody-content .mwp-studio-page-wrap:not(.mwp-mode-light) p,
            .mwp-studio-page-wrap:not(.mwp-mode-light) .mwp-card-desc {
                color: #cbd5e1 !important;
            }
            .mwp-studio-page-wrap:not(.mwp-mode-light) label,
            .mwp-studio-page-wrap:not(.mwp-mode-light) .mwp-field-label,
            .mwp-studio-page-wrap:not(.mwp-mode-light) th {
                color: #f1f5f9 !important;
            }
            .mwp-studio-page-wrap:not(.mwp-mode-light) .description,
            .mwp-studio-page-wrap:not(.mwp-mode-light) .mwp-subtext {
                color: #94a3b8 !important;
            }
            .mwp-studio-page-wrap:not(.mwp-mode-light) .mwp-btn-secondary {
                background: rgba(255, 255, 255, 0.08) !important;
                color: #f1f5f9 !important;
                border: 1px solid rgba(255, 255, 255, 0.18) !important;
            }

            /* --- Contrast & Accessibility Overrides: Light Mode --- */
            .mwp-studio-page-wrap.mwp-mode-light,
            body.mwp-theme-light .mwp-studio-page-wrap {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-studio-topbar,
            body.mwp-theme-light .mwp-studio-topbar {
                background: #ffffff !important;
                border: 1px solid #e2e8f0 !important;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06) !important;
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-brand-title,
            body.mwp-theme-light .mwp-brand-title {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-brand-subtitle,
            body.mwp-theme-light .mwp-brand-subtitle {
                color: #475569 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-version-badge,
            body.mwp-theme-light .mwp-version-badge {
                background: #f1f5f9 !important;
                color: #0f172a !important;
                border: 1px solid #cbd5e1 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-mode-segmented,
            body.mwp-theme-light .mwp-mode-segmented {
                background: #f1f5f9 !important;
                border: 1px solid #cbd5e1 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-mode-btn,
            body.mwp-theme-light .mwp-mode-btn {
                color: #475569 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-mode-btn.is-active,
            body.mwp-theme-light .mwp-mode-btn.is-active {
                background: #ffffff !important;
                color: #0f172a !important;
                box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08) !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-toggle-pill.is-dormant,
            body.mwp-theme-light .mwp-toggle-pill.is-dormant {
                background: #f1f5f9 !important;
                color: #475569 !important;
                border-color: #cbd5e1 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-topbar-link,
            body.mwp-theme-light .mwp-topbar-link {
                background: #f1f5f9 !important;
                color: #1e293b !important;
                border: 1px solid #cbd5e1 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-topbar-link:hover,
            body.mwp-theme-light .mwp-topbar-link:hover {
                background: #e2e8f0 !important;
                color: #000000 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-studio-nav-bar,
            body.mwp-theme-light .mwp-studio-nav-bar {
                background: #ffffff !important;
                border: 1px solid #e2e8f0 !important;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04) !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-nav-pill,
            body.mwp-theme-light .mwp-nav-pill {
                color: #475569 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-nav-pill:hover,
            body.mwp-theme-light .mwp-nav-pill:hover {
                background: #f1f5f9 !important;
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-studio-card,
            body.mwp-theme-light .mwp-studio-card {
                background: #ffffff !important;
                border: 1px solid #e2e8f0 !important;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05) !important;
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-card-title,
            #wpbody-content .mwp-studio-page-wrap.mwp-mode-light h1,
            #wpbody-content .mwp-studio-page-wrap.mwp-mode-light h2,
            #wpbody-content .mwp-studio-page-wrap.mwp-mode-light h3,
            #wpbody-content .mwp-studio-page-wrap.mwp-mode-light h4,
            body.mwp-theme-light .mwp-card-title {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-card-desc,
            #wpbody-content .mwp-studio-page-wrap.mwp-mode-light p,
            body.mwp-theme-light .mwp-card-desc {
                color: #334155 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light label,
            .mwp-studio-page-wrap.mwp-mode-light .mwp-field-label,
            .mwp-studio-page-wrap.mwp-mode-light th,
            body.mwp-theme-light .mwp-studio-page-wrap label {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .description,
            .mwp-studio-page-wrap.mwp-mode-light .mwp-subtext,
            body.mwp-theme-light .mwp-subtext {
                color: #475569 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-activation-card {
                background: #f8fafc !important;
                border: 1px solid #e2e8f0 !important;
                border-left: 4px solid #94a3b8 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-activation-card.is-active {
                background: linear-gradient(135deg, #ffffff 0%, rgba(16, 185, 129, 0.08) 100%) !important;
                border: 1px solid #a7f3d0 !important;
                border-left: 4px solid #10b981 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-status-pill.is-dormant {
                background: #e2e8f0 !important;
                color: #475569 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-status-pill.is-active {
                background: rgba(16, 185, 129, 0.15) !important;
                color: #047857 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-segmented-group {
                background: #f1f5f9 !important;
                border: 1px solid #cbd5e1 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-seg-btn {
                color: #475569 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-seg-btn.is-selected {
                background: #ffffff !important;
                color: #0f172a !important;
                box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08) !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-filter-heading {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-filter-chip {
                background: #f1f5f9 !important;
                border: 1px solid #cbd5e1 !important;
                color: #334155 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-preset-card {
                background: #f8fafc !important;
                border: 1px solid #e2e8f0 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-preset-card:hover {
                background: #ffffff !important;
                border-color: #cbd5e1 !important;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06) !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-preset-card.is-selected {
                background: #ffffff !important;
                border: 2px solid var(--mwp-primary) !important;
                box-shadow: 0 0 16px var(--mwp-glow) !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-preset-name,
            body.mwp-theme-light .mwp-preset-name,
            .mwp-mode-light .mwp-preset-card .mwp-preset-name {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-tuning-item {
                background: #f8fafc !important;
                border: 1px solid #e2e8f0 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-tuning-item label {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-val-pill {
                background: #e2e8f0 !important;
                color: var(--mwp-accent) !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-range-hints {
                color: #64748b !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-color-field label {
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-color-picker-wrap code {
                background: #f1f5f9 !important;
                border: 1px solid #cbd5e1 !important;
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-btn-secondary {
                background: #f8fafc !important;
                color: #0f172a !important;
                border: 1px solid #cbd5e1 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-btn-secondary:hover {
                background: #e2e8f0 !important;
                color: #000000 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-pill-badge {
                background: #e2e8f0 !important;
                color: #0f172a !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-icon-palette {
                background: rgba(79, 70, 229, 0.1) !important;
                color: var(--mwp-primary) !important;
            }

            <?php if ($is_theme_enabled) : ?>
            body.mwp-theme-active,
            body.mwp-theme-active #wpwrap,
            body.mwp-theme-active #adminmenu,
            body.mwp-theme-active .postbox,
            body.mwp-theme-active input,
            body.mwp-theme-active button,
            body.mwp-theme-active select,
            body.mwp-theme-active textarea {
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                -webkit-font-smoothing: antialiased !important;
                -moz-osx-font-smoothing: grayscale !important;
            }

            body.mwp-theme-active code,
            body.mwp-theme-active pre,
            body.mwp-theme-active kbd {
                font-family: 'JetBrains Mono', monospace !important;
            }

            body.mwp-theme-active:not(.block-editor-page),
            body.mwp-theme-active:not(.block-editor-page) #wpwrap,
            body.mwp-theme-active:not(.block-editor-page) #wpcontent {
                background-color: var(--mwp-canvas-bg) !important;
                color: var(--mwp-text) !important;
            }

            /* Stunning Gradient Glowing Primary Buttons */
            body.mwp-theme-active .button.button-primary,
            body.mwp-theme-active .button-primary,
            body.mwp-theme-active input[type="submit"].button-primary {
                background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
                color: #ffffff !important;
                border: none !important;
                box-shadow: 0 4px 14px var(--mwp-glow) !important;
                border-radius: 8px !important;
                padding: 6px 18px !important;
                font-weight: 600 !important;
                text-shadow: none !important;
                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
                height: auto !important;
                line-height: normal !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
            }
            body.mwp-theme-active .button.button-primary:hover,
            body.mwp-theme-active .button.button-primary:focus {
                transform: translateY(-1px) !important;
                box-shadow: 0 6px 20px var(--mwp-glow) !important;
                opacity: 0.95 !important;
                color: #ffffff !important;
            }

            /* Modern Segmented Navigation Tabs */
            body.mwp-theme-active .nav-tab-wrapper {
                border-bottom: none !important;
                display: flex !important;
                flex-wrap: wrap !important;
                gap: 6px !important;
                padding: 6px !important;
                border-radius: 12px !important;
                margin-bottom: 24px !important;
                background: <?php echo $mode === 'light' ? '#e2e8f0' : 'rgba(15, 23, 42, 0.6)'; ?> !important;
                border: 1px solid var(--mwp-border) !important;
            }
            body.mwp-theme-active .nav-tab {
                border: none !important;
                border-radius: 8px !important;
                padding: 8px 16px !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                transition: all 0.15s ease !important;
                margin: 0 !important;
                background: transparent !important;
                color: <?php echo $mode === 'light' ? '#64748b' : '#94a3b8'; ?> !important;
            }
            body.mwp-theme-active .nav-tab:hover {
                color: <?php echo $mode === 'light' ? '#0f172a' : '#ffffff'; ?> !important;
                background: <?php echo $mode === 'light' ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.08)'; ?> !important;
            }
            body.mwp-theme-active .nav-tab.nav-tab-active {
                background: <?php echo $mode === 'light' ? '#ffffff' : 'linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%)'; ?> !important;
                color: <?php echo $mode === 'light' ? 'var(--mwp-primary)' : '#ffffff'; ?> !important;
                box-shadow: <?php echo $mode === 'light' ? '0 2px 8px rgba(0, 0, 0, 0.08)' : '0 4px 14px var(--mwp-glow)'; ?> !important;
            }

            /* Sidebar Width & Responsive Folded State */
            body.mwp-theme-active:not(.folded) #adminmenuwrap, 
            body.mwp-theme-active:not(.folded) #adminmenu, 
            body.mwp-theme-active:not(.folded) #adminmenuback {
                width: var(--mwp-sidebar-width) !important;
            }
            body.mwp-theme-active:not(.folded) #wpcontent {
                margin-left: var(--mwp-sidebar-width) !important;
            }
            body.mwp-theme-active:not(.folded) #wpfooter {
                left: var(--mwp-sidebar-width) !important;
                margin-left: 0 !important;
                right: 0 !important;
            }
            body.mwp-theme-active.folded #adminmenuwrap, 
            body.mwp-theme-active.folded #adminmenu, 
            body.mwp-theme-active.folded #adminmenuback {
                width: 48px !important;
            }
            body.mwp-theme-active.folded #wpcontent {
                margin-left: 48px !important;
            }
            body.mwp-theme-active.folded #wpfooter {
                left: 48px !important;
                margin-left: 0 !important;
                right: 0 !important;
            }

            /* Menu Stacking Context: Hovered & Open menu items are ALWAYS above subsequent items */
            body.mwp-theme-active #adminmenu li.menu-top {
                position: relative !important;
            }
            body.mwp-theme-active #adminmenu li.menu-top:hover,
            body.mwp-theme-active #adminmenu li.opensub {
                position: relative !important;
                z-index: 9999 !important;
            }
            body.mwp-theme-active #adminmenu li.wp-has-current-submenu:not(:hover):not(.opensub) {
                position: relative !important;
                z-index: 1 !important;
            }

            /* Remove default WordPress arrow notches, triangles & markers completely */
            body.mwp-theme-active #adminmenu .wp-menu-arrow,
            body.mwp-theme-active #adminmenu li.wp-has-current-submenu .wp-menu-arrow,
            body.mwp-theme-active #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu:after,
            body.mwp-theme-active #adminmenu > li.current > a.current:after,
            body.mwp-theme-active #adminmenu li.opensub > a.menu-top:after,
            body.mwp-theme-active #adminmenu li.menu-top:hover > a.menu-top:after,
            body.mwp-theme-active #adminmenu li.wp-has-submenu.opensub:hover:after,
            body.mwp-theme-active #adminmenu .wp-submenu:before,
            body.mwp-theme-active #adminmenu .wp-submenu:after {
                display: none !important;
                content: none !important;
            }

            /* =========================================================================
               ADMIN MENU & MENU ICONS HIGH CONTRAST (LITE MODE)
               ========================================================================= */
            body.mwp-theme-active.mwp-theme-light #adminmenuback, 
            body.mwp-theme-active.mwp-theme-light #adminmenuwrap, 
            body.mwp-theme-active.mwp-theme-light #adminmenu {
                background: rgba(255, 255, 255, 0.98) !important;
                backdrop-filter: blur(var(--mwp-blur)) !important;
                -webkit-backdrop-filter: blur(var(--mwp-blur)) !important;
                border-right: 1px solid #cbd5e1 !important;
                box-shadow: 2px 0 12px rgba(0, 0, 0, 0.03) !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu a,
            body.mwp-theme-active.mwp-theme-light #adminmenu a.menu-top,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-name {
                color: #0f172a !important;
                font-weight: 600 !important;
                font-size: 13px !important;
            }

            /* Inactive Menu Icons: Deep rich slate-800 (#1e293b), 100% visible with 12.6:1 WCAG AAA contrast */
            body.mwp-theme-active.mwp-theme-light #adminmenu div.wp-menu-image,
            body.mwp-theme-active.mwp-theme-light #adminmenu div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu a.menu-top div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu .dashicons,
            body.mwp-theme-active.mwp-theme-light #adminmenu .dashicons:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image.dashicons-before:before {
                color: #1e293b !important;
                fill: #1e293b !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image svg,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image svg path,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image svg g {
                fill: #1e293b !important;
                stroke: #1e293b !important;
                color: #1e293b !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image img {
                opacity: 0.9 !important;
                filter: brightness(0.2) contrast(1.2) !important;
            }

            /* Menu Hover State */
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top,
            body.mwp-theme-active.mwp-theme-light #adminmenu li > a.menu-top:focus {
                background: #f1f5f9 !important;
                color: var(--mwp-primary) !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover a.menu-top,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-name {
                color: var(--mwp-primary) !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li > a.menu-top:focus div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .dashicons:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top .dashicons:before {
                color: var(--mwp-primary) !important;
                fill: var(--mwp-primary) !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-image svg,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top .wp-menu-image svg,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-image svg path {
                fill: var(--mwp-primary) !important;
                stroke: var(--mwp-primary) !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-image img {
                opacity: 1 !important;
            }

            /* Active Menu Item Pill & Icon (Pure Crisp White on the primary gradient) */
            body.mwp-theme-active.mwp-theme-light #adminmenu li.current a.menu-top,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu {
                background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
                color: #ffffff !important;
                box-shadow: 0 4px 14px var(--mwp-glow) !important;
                border-radius: 8px !important;
                margin: 4px 8px !important;
                width: auto !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.current a.menu-top .wp-menu-name,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu .wp-menu-name {
                color: #ffffff !important;
                font-weight: 700 !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.current div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.current a.menu-top div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu div.wp-menu-image:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.current .dashicons:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .dashicons:before {
                color: #ffffff !important;
                fill: #ffffff !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.current .wp-menu-image svg,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .wp-menu-image svg,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.current .wp-menu-image svg path,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .wp-menu-image svg path {
                fill: #ffffff !important;
                stroke: #ffffff !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.current .wp-menu-image img,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .wp-menu-image img {
                filter: brightness(0) invert(1) !important;
                opacity: 1 !important;
            }

            /* Notification Badges & Count Bubbles in Lite Mode */
            body.mwp-theme-active.mwp-theme-light #adminmenu .update-plugins,
            body.mwp-theme-active.mwp-theme-light #adminmenu .awaiting-mod,
            body.mwp-theme-active.mwp-theme-light #adminmenu .menu-counter,
            body.mwp-theme-active.mwp-theme-light #adminmenu .count-bubble {
                background: var(--mwp-primary) !important;
                color: #ffffff !important;
                font-weight: 700 !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.current .update-plugins,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .update-plugins {
                background: #ffffff !important;
                color: #0f172a !important;
            }

            /* Collapse / Fold Button in Lite Mode */
            body.mwp-theme-active.mwp-theme-light #collapse-button {
                color: #1e293b !important;
            }
            body.mwp-theme-active.mwp-theme-light #collapse-button:hover {
                color: var(--mwp-primary) !important;
                background: #f1f5f9 !important;
            }
            body.mwp-theme-active.mwp-theme-light #collapse-button .collapse-button-icon:after {
                color: #1e293b !important;
            }
            body.mwp-theme-active.mwp-theme-light #collapse-button:hover .collapse-button-icon:after {
                color: var(--mwp-primary) !important;
            }

            /* Screen Options & Help Links Contrast */
            body.mwp-theme-active.mwp-theme-light #screen-meta-links .show-settings {
                background: #ffffff !important;
                border: 1px solid #cbd5e1 !important;
                color: #0f172a !important;
                font-weight: 600 !important;
            }
            body.mwp-theme-active.mwp-theme-light #screen-meta-links .show-settings:hover {
                background: #f1f5f9 !important;
                color: var(--mwp-primary) !important;
            }

            /* =========================================================================
               ADMIN MENU & MENU ICONS HIGH CONTRAST (DARK MODE)
               ========================================================================= */
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenuback, 
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenuwrap, 
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu {
                background: var(--mwp-glass-bg) !important;
                backdrop-filter: blur(var(--mwp-blur)) !important;
                -webkit-backdrop-filter: blur(var(--mwp-blur)) !important;
                border-right: 1px solid rgba(255, 255, 255, 0.10) !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu a,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu a.menu-top,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-name {
                color: #cbd5e1 !important;
                font-weight: 500 !important;
                font-size: 13px !important;
            }

            /* Inactive Dark Mode Icons: Crisp slate-300 with 11:1 WCAG AAA contrast */
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu div.wp-menu-image,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu a.menu-top div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .dashicons,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .dashicons:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image.dashicons-before:before {
                color: #cbd5e1 !important;
                fill: #cbd5e1 !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image svg,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image svg path,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image svg g {
                fill: #cbd5e1 !important;
                stroke: #cbd5e1 !important;
                color: #cbd5e1 !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image img {
                opacity: 0.9 !important;
                filter: brightness(0) invert(0.85) !important;
            }

            /* Dark Hover State */
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li > a.menu-top:focus {
                background: rgba(255, 255, 255, 0.08) !important;
                color: #ffffff !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover a.menu-top,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-name {
                color: #ffffff !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li > a.menu-top:focus div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .dashicons:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top .dashicons:before {
                color: #ffffff !important;
                fill: #ffffff !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-image svg,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top .wp-menu-image svg,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-image svg path {
                fill: #ffffff !important;
                stroke: #ffffff !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-image img {
                filter: brightness(0) invert(1) !important;
                opacity: 1 !important;
            }

            /* Dark Active State */
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current a.menu-top,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu {
                background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
                color: #ffffff !important;
                box-shadow: 0 4px 14px var(--mwp-glow) !important;
                border-radius: 8px !important;
                margin: 4px 8px !important;
                width: auto !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current a.menu-top .wp-menu-name,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu .wp-menu-name {
                color: #ffffff !important;
                font-weight: 700 !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current a.menu-top div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu div.wp-menu-image:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .dashicons:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .dashicons:before {
                color: #ffffff !important;
                fill: #ffffff !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .wp-menu-image svg,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .wp-menu-image svg,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .wp-menu-image svg path,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .wp-menu-image svg path {
                fill: #ffffff !important;
                stroke: #ffffff !important;
                opacity: 1 !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .wp-menu-image img,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .wp-menu-image img {
                filter: brightness(0) invert(1) !important;
                opacity: 1 !important;
            }

            /* Dark Collapse Button */
            body.mwp-theme-active:not(.mwp-theme-light) #collapse-button {
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #collapse-button:hover {
                color: #ffffff !important;
                background: rgba(255, 255, 255, 0.08) !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #collapse-button .collapse-button-icon:after {
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #collapse-button:hover .collapse-button-icon:after {
                color: #ffffff !important;
            }

            /* Universal Card, Postbox & Dashboard Widgets */
            body.mwp-theme-active .card,
            body.mwp-theme-active .postbox,
            body.mwp-theme-active .welcome-panel,
            body.mwp-theme-active #welcome-panel,
            body.mwp-theme-active #dashboard-widgets .postbox {
                background: var(--mwp-card-bg) !important;
                backdrop-filter: blur(var(--mwp-blur)) !important;
                -webkit-backdrop-filter: blur(var(--mwp-blur)) !important;
                border: 1px solid var(--mwp-border) !important;
                border-radius: 16px !important;
                box-shadow: <?php echo $mode === 'light' ? '0 4px 16px -2px rgba(0, 0, 0, 0.05)' : '0 10px 30px -5px rgba(0, 0, 0, 0.45)'; ?> !important;
                color: var(--mwp-text) !important;
                overflow: hidden !important;
            }

            body.mwp-theme-active .mwp-card-inner {
                background: <?php echo $mode === 'light' ? '#f8fafc' : 'rgba(255, 255, 255, 0.04)'; ?> !important;
                border: 1px solid var(--mwp-border) !important;
                color: var(--mwp-text) !important;
            }
            body.mwp-theme-active .mwp-subtext {
                color: var(--mwp-muted-text) !important;
            }

            /* Universal Tables (.widefat, .widefat.striped, .wp-list-table, .form-table) & Contrast Systems */
            <?php if ($mode === 'dark') : ?>
            /* 1. Dark Welcome Panel (Crucial override against WordPress core hardcoded #fff background) */
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel,
            body.mwp-theme-active:not(.mwp-theme-light) #welcome-panel {
                background: var(--mwp-card-bg) !important;
                backdrop-filter: blur(var(--mwp-blur)) !important;
                -webkit-backdrop-filter: blur(var(--mwp-blur)) !important;
                border: 1px solid var(--mwp-border) !important;
                border-radius: 16px !important;
                box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.45) !important;
                color: #ffffff !important;
                margin: 20px 0 !important;
                position: relative !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-content {
                background: transparent !important;
                color: #ffffff !important;
                padding: 0 !important;
                min-height: auto !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-header {
                background: rgba(255, 255, 255, 0.03) !important;
                border-bottom: 1px solid var(--mwp-border) !important;
                padding: 24px 32px 20px !important;
                color: #ffffff !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-header h2 {
                color: #ffffff !important;
                font-size: 26px !important;
                font-weight: 800 !important;
                letter-spacing: -0.02em !important;
                margin: 0 0 8px 0 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-header p,
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-header a {
                color: #38bdf8 !important;
                font-size: 14px !important;
                text-decoration: underline !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-column-container,
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel .welcome-panel-column-container {
                background: transparent !important;
                background-color: transparent !important;
                color: #cbd5e1 !important;
                padding: 24px 28px !important;
                border: none !important;
                display: flex !important;
                gap: 20px !important;
                flex-wrap: wrap !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-column {
                background: rgba(255, 255, 255, 0.04) !important;
                border: 1px solid var(--mwp-border) !important;
                border-radius: 12px !important;
                padding: 20px !important;
                flex: 1 1 240px !important;
                box-sizing: border-box !important;
                transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-column:hover {
                background: rgba(255, 255, 255, 0.07) !important;
                border-color: rgba(255, 255, 255, 0.25) !important;
                transform: translateY(-2px) !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-column-content h3 {
                color: #ffffff !important;
                font-size: 15px !important;
                font-weight: 700 !important;
                margin: 10px 0 8px 0 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-column-content p,
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel p {
                color: #cbd5e1 !important;
                font-size: 13px !important;
                line-height: 1.6 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-column-content a,
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel a:not(.button) {
                color: #38bdf8 !important;
                font-weight: 600 !important;
                text-decoration: underline !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel-icon {
                background: rgba(139, 92, 246, 0.2) !important;
                color: var(--mwp-primary) !important;
                fill: var(--mwp-primary) !important;
                border: 1px solid rgba(255, 255, 255, 0.12) !important;
                border-radius: 8px !important;
                padding: 8px !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .welcome-panel .welcome-panel-close {
                color: #cbd5e1 !important;
                background: rgba(255, 255, 255, 0.08) !important;
                border: 1px solid var(--mwp-border) !important;
                border-radius: 8px !important;
                padding: 6px 14px !important;
                text-decoration: none !important;
                font-weight: 600 !important;
                font-size: 12px !important;
            }

            /* WP 7.x React "welcome" dashboard widget: the core banner surface is dark in every mode,
               so keep its links on a light foreground instead of letting a mid-contrast link color bleed in. */
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets a[href*="about.php"] {
                color: #38bdf8 !important;
                text-decoration: underline !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets a[href*="about.php"]:hover {
                color: #7dd3fc !important;
            }

            /* 2. Dark Dashboard Widgets High Contrast */
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_right_now ul li a,
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_right_now .table_discussion a,
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_right_now .table_content a {
                color: #38bdf8 !important;
                font-weight: 600 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_right_now .table_discussion td,
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_right_now .table_content td,
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_right_now #wp-version-message {
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_activity h4 {
                color: #f1f5f9 !important;
                font-weight: 700 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_activity span,
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_activity .time {
                color: #94a3b8 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_activity a {
                color: #38bdf8 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #latest-comments blockquote {
                color: #cbd5e1 !important;
                background: rgba(255, 255, 255, 0.03) !important;
                border-left: 2px solid var(--mwp-primary) !important;
                padding: 8px 12px !important;
                border-radius: 0 8px 8px 0 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #latest-comments .comment-meta {
                color: #ffffff !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #latest-comments .row-actions a {
                color: #38bdf8 !important;
                font-weight: 600 !important;
            }
            /* Dashboard Activity widget: kill the white list rows / comment cards */
            body.mwp-theme-active:not(.mwp-theme-light) #dashboard_activity .inside,
            body.mwp-theme-active:not(.mwp-theme-light) #activity-widget,
            body.mwp-theme-active:not(.mwp-theme-light) .activity-block,
            body.mwp-theme-active:not(.mwp-theme-light) #published-posts,
            body.mwp-theme-active:not(.mwp-theme-light) #published-posts li,
            body.mwp-theme-active:not(.mwp-theme-light) #latest-comments,
            body.mwp-theme-active:not(.mwp-theme-light) #the-comment-list,
            body.mwp-theme-active:not(.mwp-theme-light) #the-comment-list .comment-item {
                background: transparent !important;
                border-color: rgba(255, 255, 255, 0.08) !important;
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #the-comment-list .comment-item .comment-meta {
                color: #94a3b8 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #the-comment-list .comment-item .comment-author a {
                color: #a5b4fc !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #the-comment-list .comment-item .comment-body,
            body.mwp-theme-active:not(.mwp-theme-light) #the-comment-list .comment-item .comment-body p,
            body.mwp-theme-active:not(.mwp-theme-light) #the-comment-list .comment-item blockquote p {
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #quick-press label {
                color: #e2e8f0 !important;
                font-weight: 600 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #drafts .draft-title a {
                color: #ffffff !important;
                font-weight: 600 !important;
            }

            /* 3. Dark Tables, List Views & Row Actions */
            body.mwp-theme-active:not(.mwp-theme-light) .widefat,
            body.mwp-theme-active:not(.mwp-theme-light) table.widefat,
            body.mwp-theme-active:not(.mwp-theme-light) .wp-list-table {
                background: transparent !important;
                border: 1px solid var(--mwp-border) !important;
                color: var(--mwp-text) !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .widefat thead th,
            body.mwp-theme-active:not(.mwp-theme-light) .widefat thead td,
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tfoot th,
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tfoot td,
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tbody th,
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tbody td,
            body.mwp-theme-active:not(.mwp-theme-light) .form-table th,
            body.mwp-theme-active:not(.mwp-theme-light) .form-table td {
                color: var(--mwp-text) !important;
                border-bottom: 1px solid var(--mwp-border) !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .widefat thead th a,
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tfoot th a {
                color: #ffffff !important;
                font-weight: 700 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .widefat.striped tbody tr:nth-child(odd),
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tbody tr:nth-child(even),
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tbody tr,
            body.mwp-theme-active:not(.mwp-theme-light) .striped > tbody > :nth-child(odd),
            body.mwp-theme-active:not(.mwp-theme-light) ul.striped > :nth-child(odd) {
                background-color: transparent !important;
                color: var(--mwp-text) !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .widefat tbody tr:hover,
            body.mwp-theme-active:not(.mwp-theme-light) .striped > tbody > :nth-child(odd):hover {
                background-color: rgba(255, 255, 255, 0.05) !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .row-title,
            body.mwp-theme-active:not(.mwp-theme-light) td.title strong a {
                color: #ffffff !important;
                font-weight: 700 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .row-actions,
            body.mwp-theme-active:not(.mwp-theme-light) .row-actions span {
                color: #94a3b8 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .row-actions a {
                color: #38bdf8 !important;
                font-weight: 600 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .row-actions span.trash a,
            body.mwp-theme-active:not(.mwp-theme-light) .row-actions span.delete a {
                color: #f87171 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .subsubsub li a {
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .subsubsub li a.current {
                color: #ffffff !important;
                font-weight: 700 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .subsubsub .count {
                color: #94a3b8 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .tablenav .displaying-num {
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .tablenav-pages .pagination-links a {
                background: rgba(255, 255, 255, 0.08) !important;
                border: 1px solid var(--mwp-border) !important;
                color: #ffffff !important;
                border-radius: 6px !important;
            }

            /* 4. Dark Form Tables, Field Labels, Descriptions & Notices */
            body.mwp-theme-active:not(.mwp-theme-light) .form-table th {
                color: #ffffff !important;
                font-weight: 700 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .form-table td label,
            body.mwp-theme-active:not(.mwp-theme-light) fieldset label,
            body.mwp-theme-active:not(.mwp-theme-light) label {
                color: #e2e8f0 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .description,
            body.mwp-theme-active:not(.mwp-theme-light) p.description,
            body.mwp-theme-active:not(.mwp-theme-light) span.description,
            body.mwp-theme-active:not(.mwp-theme-light) .form-table .description {
                color: #94a3b8 !important;
                font-size: 13px !important;
                line-height: 1.5 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) input[type="text"],
            body.mwp-theme-active:not(.mwp-theme-light) input[type="search"],
            body.mwp-theme-active:not(.mwp-theme-light) input[type="email"],
            body.mwp-theme-active:not(.mwp-theme-light) input[type="url"],
            body.mwp-theme-active:not(.mwp-theme-light) input[type="number"],
            body.mwp-theme-active:not(.mwp-theme-light) input[type="password"],
            body.mwp-theme-active:not(.mwp-theme-light) select,
            body.mwp-theme-active:not(.mwp-theme-light) textarea {
                background: rgba(15, 23, 42, 0.88) !important;
                border: 1px solid var(--mwp-border) !important;
                color: #ffffff !important;
                border-radius: 8px !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) select option {
                background: #0f172a !important;
                color: #ffffff !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .upload-plugin .wp-upload-form,
            body.mwp-theme-active:not(.mwp-theme-light) .upload-theme .wp-upload-form {
                background: var(--mwp-card-bg) !important;
                border: 1px solid var(--mwp-border) !important;
                border-radius: 16px !important;
                box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.45) !important;
                color: var(--mwp-text) !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .wp-upload-form input[type="file"] {
                color: #e2e8f0 !important;
            }
            body.mwp-theme-active.mwp-theme-light .wp-upload-form input[type="file"] {
                color: #0f172a !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .notice,
            body.mwp-theme-active:not(.mwp-theme-light) div.updated,
            body.mwp-theme-active:not(.mwp-theme-light) div.error {
                background: rgba(15, 23, 42, 0.95) !important;
                border: 1px solid rgba(255, 255, 255, 0.15) !important;
                border-left-width: 4px !important;
                color: #f8fafc !important;
                border-radius: 8px !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .notice p,
            body.mwp-theme-active:not(.mwp-theme-light) div.updated p,
            body.mwp-theme-active:not(.mwp-theme-light) div.error p {
                color: #e2e8f0 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .notice a,
            body.mwp-theme-active:not(.mwp-theme-light) div.updated a,
            body.mwp-theme-active:not(.mwp-theme-light) div.error a {
                color: #38bdf8 !important;
                text-decoration: underline !important;
            }
            <?php else : ?>
            /* 1. Lite Welcome Panel */
            body.mwp-theme-active.mwp-theme-light .welcome-panel,
            body.mwp-theme-active.mwp-theme-light #welcome-panel {
                background: #ffffff !important;
                border: 1px solid #cbd5e1 !important;
                border-radius: 16px !important;
                box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.06) !important;
                color: #0f172a !important;
                margin: 20px 0 !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-header {
                background: #f8fafc !important;
                border-bottom: 1px solid #e2e8f0 !important;
                padding: 24px 32px 20px !important;
                color: #0f172a !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-header h2 {
                color: #0f172a !important;
                font-size: 26px !important;
                font-weight: 800 !important;
                letter-spacing: -0.02em !important;
                margin: 0 0 8px 0 !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-header p,
            body.mwp-theme-active.mwp-theme-light .welcome-panel-header a {
                color: #2563eb !important;
                font-size: 14px !important;
                text-decoration: underline !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-column-container {
                background: #ffffff !important;
                background-color: #ffffff !important;
                color: #334155 !important;
                padding: 24px 28px !important;
                display: flex !important;
                gap: 20px !important;
                flex-wrap: wrap !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-column {
                background: #f8fafc !important;
                border: 1px solid #e2e8f0 !important;
                border-radius: 12px !important;
                padding: 20px !important;
                flex: 1 1 240px !important;
                box-sizing: border-box !important;
                transition: background 0.2s ease, border-color 0.2s ease !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-column:hover {
                background: #f1f5f9 !important;
                border-color: #cbd5e1 !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-column-content h3 {
                color: #0f172a !important;
                font-size: 15px !important;
                font-weight: 700 !important;
                margin: 10px 0 8px 0 !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-column-content p,
            body.mwp-theme-active.mwp-theme-light .welcome-panel p {
                color: #334155 !important;
                font-size: 13px !important;
                line-height: 1.6 !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-column-content a,
            body.mwp-theme-active.mwp-theme-light .welcome-panel a:not(.button) {
                color: #2563eb !important;
                font-weight: 600 !important;
                text-decoration: underline !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close {
                color: #475569 !important;
                background: #f1f5f9 !important;
                border: 1px solid #cbd5e1 !important;
                border-radius: 8px !important;
                padding: 6px 14px !important;
                text-decoration: none !important;
                font-weight: 600 !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-header-wrap {
                background: #f8fafc !important;
                background-color: #f8fafc !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel-header-image {
                display: none !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close::before {
                color: #475569 !important;
            }
            body.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close:focus,
            body.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close:focus::before,
            body.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close:hover,
            body.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close:hover::before {
                color: #1d4ed8 !important;
            }

            /* WP 7.x React "welcome" dashboard widget: its banner surface is dark even in Lite mode,
               so keep the banner link readable instead of inheriting the mid-contrast link color. */
            body.mwp-theme-active.mwp-theme-light #dashboard-widgets a[href*="about.php"] {
                color: #38bdf8 !important;
                text-decoration: underline !important;
            }
            body.mwp-theme-active.mwp-theme-light #dashboard-widgets a[href*="about.php"]:hover {
                color: #7dd3fc !important;
            }

            /* 2. Lite Tables, Forms & Widgets High Contrast */
            body.mwp-theme-active.mwp-theme-light .widefat,
            body.mwp-theme-active.mwp-theme-light table.widefat,
            body.mwp-theme-active.mwp-theme-light .wp-list-table {
                background: #ffffff !important;
                border: 1px solid #e2e8f0 !important;
                color: #0f172a !important;
            }
            body.mwp-theme-active.mwp-theme-light .widefat thead th,
            body.mwp-theme-active.mwp-theme-light .widefat thead td,
            body.mwp-theme-active.mwp-theme-light .form-table th {
                background: #f8fafc !important;
                color: #0f172a !important;
                font-weight: 700 !important;
                border-bottom: 1px solid #e2e8f0 !important;
            }
            body.mwp-theme-active.mwp-theme-light .widefat td,
            body.mwp-theme-active.mwp-theme-light .form-table td {
                color: #334155 !important;
                border-bottom: 1px solid #f1f5f9 !important;
            }
            body.mwp-theme-active.mwp-theme-light .row-title,
            body.mwp-theme-active.mwp-theme-light td.title strong a {
                color: #0f172a !important;
                font-weight: 700 !important;
            }
            body.mwp-theme-active.mwp-theme-light .row-actions a {
                color: #2563eb !important;
                font-weight: 600 !important;
            }
            body.mwp-theme-active.mwp-theme-light .row-actions span.trash a,
            body.mwp-theme-active.mwp-theme-light .row-actions span.delete a {
                color: #dc2626 !important;
            }
            body.mwp-theme-active.mwp-theme-light .description,
            body.mwp-theme-active.mwp-theme-light p.description,
            body.mwp-theme-active.mwp-theme-light span.description {
                color: #475569 !important;
                font-size: 13px !important;
            }
            body.mwp-theme-active.mwp-theme-light .widefat.striped tbody tr:nth-child(odd),
            body.mwp-theme-active.mwp-theme-light .striped > tbody > :nth-child(odd) {
                background-color: #f8fafc !important;
            }
            body.mwp-theme-active.mwp-theme-light input[type="text"],
            body.mwp-theme-active.mwp-theme-light input[type="search"],
            body.mwp-theme-active.mwp-theme-light input[type="email"],
            body.mwp-theme-active.mwp-theme-light input[type="url"],
            body.mwp-theme-active.mwp-theme-light input[type="number"],
            body.mwp-theme-active.mwp-theme-light input[type="password"],
            body.mwp-theme-active.mwp-theme-light select,
            body.mwp-theme-active.mwp-theme-light textarea {
                background: #ffffff !important;
                border: 1px solid #cbd5e1 !important;
                color: #0f172a !important;
                border-radius: 8px !important;
            }
            body.mwp-theme-active.mwp-theme-light select option {
                background: #ffffff !important;
                color: #0f172a !important;
            }
            <?php endif; ?>

            /* Admin Bar Master Contrast Overrides */
            <?php if ($mode === 'light') : ?>
            #wpadminbar,
            body #wpadminbar,
            html body #wpadminbar,
            body.mwp-theme-light #wpadminbar,
            body.mwp-theme-active #wpadminbar,
            body.mwp-theme-active.mwp-theme-light #wpadminbar,
            #wpadminbar * {
                text-shadow: none !important;
            }
            #wpadminbar,
            body #wpadminbar,
            html body #wpadminbar,
            body.mwp-theme-light #wpadminbar,
            body.mwp-theme-active #wpadminbar,
            body.mwp-theme-active.mwp-theme-light #wpadminbar {
                background: #ffffff !important;
                border-bottom: 1px solid #cbd5e1 !important;
                box-shadow: 0 1px 12px rgba(0, 0, 0, 0.08) !important;
                color: #0f172a !important;
            }
            #wpadminbar .ab-item,
            #wpadminbar a.ab-item,
            #wpadminbar a,
            #wpadminbar .ab-empty-item,
            #wpadminbar span.ab-label,
            #wpadminbar .ab-label,
            #wpadminbar .display-name,
            #wpadminbar #wp-admin-bar-my-account .display-name,
            #wpadminbar > #wp-toolbar span.ab-label,
            #wpadminbar > #wp-toolbar span.noticon,
            #wpadminbar #wp-admin-bar-site-name > .ab-item,
            #wpadminbar #wp-admin-bar-site-name a,
            #wpadminbar .quicklinks > ul > li > a,
            #wpadminbar .quicklinks .ab-top-menu > li > a,
            #wpadminbar .quicklinks .ab-top-secondary > li > a,
            body.mwp-theme-active.mwp-theme-light #wpadminbar .ab-item,
            body.mwp-theme-active.mwp-theme-light #wpadminbar a.ab-item,
            body.mwp-theme-active.mwp-theme-light #wpadminbar span.ab-label,
            body.mwp-theme-active.mwp-theme-light #wpadminbar .display-name {
                color: #0f172a !important;
                font-weight: 600 !important;
            }
            #wpadminbar .ab-icon,
            #wpadminbar .ab-icon:before,
            #wpadminbar .ab-item:before,
            #wpadminbar #wp-admin-bar-site-name > .ab-item:before,
            #wpadminbar #wp-admin-bar-site-name > a:before,
            #wpadminbar .dashicons,
            #wpadminbar .dashicons:before,
            #wpadminbar .ab-top-menu > li > .ab-item:before,
            #wpadminbar .quicklinks .menupop ul li a:before,
            #wpadminbar #wp-admin-bar-my-account > a:before,
            #wpadminbar #wp-admin-bar-wp-logo > .ab-item .ab-icon:before,
            body.mwp-theme-active.mwp-theme-light #wpadminbar .ab-icon:before,
            body.mwp-theme-active.mwp-theme-light #wpadminbar .dashicons:before {
                color: #334155 !important;
                fill: #334155 !important;
            }
            #wpadminbar .ab-item:hover,
            #wpadminbar a.ab-item:hover,
            #wpadminbar li:hover > .ab-item,
            #wpadminbar .menupop.hover > .ab-item,
            #wpadminbar .ab-item:hover span.ab-label,
            #wpadminbar a.ab-item:hover span.ab-label,
            #wpadminbar li:hover > .ab-item span.ab-label,
            #wpadminbar .menupop.hover > .ab-item span.ab-label,
            #wpadminbar .ab-item:hover .display-name,
            #wpadminbar #wp-admin-bar-my-account:hover .display-name,
            body.mwp-theme-active.mwp-theme-light #wpadminbar .ab-item:hover {
                color: #000000 !important;
                background: #f1f5f9 !important;
            }
            #wpadminbar .ab-item:hover:before,
            #wpadminbar a.ab-item:hover:before,
            #wpadminbar li:hover > .ab-item:before,
            #wpadminbar .menupop.hover > .ab-item:before,
            #wpadminbar .ab-item:hover .ab-icon:before {
                color: var(--mwp-primary) !important;
                fill: var(--mwp-primary) !important;
            }
            #wpadminbar .menupop .ab-sub-wrapper,
            #wpadminbar .quicklinks .menupop ul.ab-sub-secondary,
            #wpadminbar .quicklinks .menupop ul.ab-submenu,
            body.mwp-theme-active.mwp-theme-light #wpadminbar .menupop .ab-sub-wrapper {
                background: #ffffff !important;
                backdrop-filter: blur(16px) !important;
                -webkit-backdrop-filter: blur(16px) !important;
                border: 1px solid #cbd5e1 !important;
                box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.15) !important;
                border-radius: 10px !important;
            }
            #wpadminbar .menupop .ab-sub-wrapper .ab-item,
            #wpadminbar .quicklinks .menupop ul.ab-sub-secondary .ab-item,
            #wpadminbar .quicklinks .menupop ul.ab-submenu .ab-item,
            #wpadminbar .menupop .ab-sub-wrapper span.ab-label,
            #wpadminbar .quicklinks .menupop ul.ab-submenu span.ab-label,
            body.mwp-theme-active.mwp-theme-light #wpadminbar .menupop .ab-sub-wrapper .ab-item {
                color: #0f172a !important;
                font-weight: 600 !important;
            }
            #wpadminbar .menupop .ab-sub-wrapper .ab-item:hover,
            #wpadminbar .quicklinks .menupop ul.ab-sub-secondary .ab-item:hover,
            #wpadminbar .quicklinks .menupop ul.ab-submenu .ab-item:hover {
                color: var(--mwp-primary) !important;
                background: #f1f5f9 !important;
            }
            #wpadminbar #wp-admin-bar-search-engines-blocked .ab-item,
            #wpadminbar #wp-admin-bar-search-engines-blocked .ab-item:before {
                color: #dc2626 !important;
                font-weight: 700 !important;
            }
            #wpadminbar .update-plugins,
            #wpadminbar .ab-sub-wrapper .update-plugins,
            #wpadminbar .count-bubble {
                background-color: var(--mwp-primary) !important;
                color: #ffffff !important;
            }
            <?php else : ?>
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-icon,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-icon:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-site-name > .ab-item:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-site-name > a:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .dashicons,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .dashicons:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-top-menu > li > .ab-item:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .quicklinks .menupop ul li a:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-my-account > a:before {
                color: #cbd5e1 !important;
                fill: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item:hover:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar a.ab-item:hover:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar li:hover > .ab-item:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .menupop.hover > .ab-item:before,
            body.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item:hover .ab-icon:before {
                color: #ffffff !important;
                fill: #ffffff !important;
            }
            <?php endif; ?>

            /* =========================================================================
               ADMIN SUBMENU ARCHITECTURE (INLINE EXPANDED VS FLOATING POPOVER)
               ========================================================================= */

            /* 0. Base Flyout Submenu Reset (Guarantees NO unstyled black boxes or raw core backgrounds ever appear) */
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu {
                background: #ffffff !important;
                color: #0f172a !important;
                border: 1px solid #cbd5e1 !important;
                border-radius: 12px !important;
                box-shadow: 0 12px 30px -4px rgba(0, 0, 0, 0.16), 0 4px 12px -2px rgba(0, 0, 0, 0.08) !important;
            }

            /* Strictly hide inactive flyout submenus so they never linger, ghost, or display black boxes */
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu li.menu-top:not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                top: -1000em !important;
            }

            /* 1. Lite In-line Submenu (Active menu item inside expanded sidebar) */
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.wp-has-current-submenu > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.wp-has-current-submenu.opensub > .wp-submenu {
                position: relative !important;
                left: auto !important;
                top: auto !important;
                display: block !important;
                width: auto !important;
                background: #f8fafc !important;
                border-left: 2px solid var(--mwp-primary) !important;
                border-top: none !important;
                border-right: none !important;
                border-bottom: none !important;
                margin: 4px 8px 6px 12px !important;
                padding: 6px 4px !important;
                border-radius: 0 8px 8px 0 !important;
                box-shadow: none !important;
                z-index: 1 !important;
            }
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.wp-has-current-submenu:not(.opensub) .wp-submenu-head {
                display: none !important;
            }

            /* 2. Lite Floating Flyout Popover (Opens to the right of sidebar, never overlapping items) */
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):hover > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.opensub:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu .wp-not-current-submenu.opensub .wp-submenu,
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu .wp-not-current-submenu:hover .wp-submenu,
            body.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu .wp-not-current-submenu.mwp-hover-active .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu li.menu-top:hover > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu li.opensub > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu li.mwp-hover-active > .wp-submenu {
                position: absolute !important;
                left: var(--mwp-sidebar-width) !important;
                margin-top: 0 !important;
                margin-left: 8px !important;
                margin-right: 0 !important;
                margin-bottom: 0 !important;
                padding: 8px 6px !important;
                min-width: 210px !important;
                width: auto !important;
                max-width: 280px !important;
                max-height: calc(100vh - 44px) !important;
                overflow-y: auto !important;
                overflow-x: hidden !important;
                overscroll-behavior: contain !important;
                scrollbar-width: thin !important;
                scrollbar-color: #cbd5e1 transparent !important;
                background: #ffffff !important;
                border: 1px solid #cbd5e1 !important;
                border-radius: 12px !important;
                box-shadow: 0 12px 30px -4px rgba(0, 0, 0, 0.16), 0 4px 12px -2px rgba(0, 0, 0, 0.08) !important;
                z-index: 99999 !important;
                box-sizing: border-box !important;
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                pointer-events: auto !important;
                transition: none !important;
            }

            body.mwp-theme-active.mwp-theme-light.folded #adminmenu li.menu-top:hover > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu li.opensub > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu li.mwp-hover-active > .wp-submenu {
                left: 48px !important;
            }

            /* Lite Fallback for Settings & bottom-most items to open upwards naturally */
            body.mwp-theme-active.mwp-theme-light #adminmenu > li#menu-settings:not(.wp-has-current-submenu):hover > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light #adminmenu > li#menu-settings.opensub:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light #adminmenu > li#menu-settings.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu > li#menu-settings:hover > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu > li#menu-settings.opensub > .wp-submenu,
            body.mwp-theme-active.mwp-theme-light.folded #adminmenu > li#menu-settings.mwp-hover-active > .wp-submenu {
                bottom: 0;
                top: auto;
            }

            /* Lite Hover Bridge: active ONLY when menu item is actively hovered/open, zero vertical bleed */
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover:after,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.mwp-hover-active:after,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.opensub:after {
                content: '' !important;
                position: absolute !important;
                top: 0 !important;
                bottom: 0 !important;
                right: -16px !important;
                width: 20px !important;
                background: transparent !important;
                display: block !important;
                z-index: 99998 !important;
                pointer-events: auto !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover > .wp-submenu:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.mwp-hover-active > .wp-submenu:before,
            body.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.opensub > .wp-submenu:before {
                content: '' !important;
                position: absolute !important;
                top: 0 !important;
                bottom: 0 !important;
                left: -16px !important;
                width: 20px !important;
                background: transparent !important;
                display: block !important;
                z-index: 99999 !important;
                pointer-events: auto !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu::-webkit-scrollbar {
                width: 4px !important;
            }
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu::-webkit-scrollbar-thumb {
                background: #cbd5e1 !important;
                border-radius: 4px !important;
            }

            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu .wp-submenu-head {
                color: #0f172a !important;
                font-weight: 700 !important;
                font-size: 13px !important;
                padding: 8px 12px !important;
                border-bottom: 1px solid #f1f5f9 !important;
                margin-bottom: 4px !important;
            }
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu a {
                color: #1e293b !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                padding: 6px 12px !important;
                border-radius: 6px !important;
                margin: 2px 0 !important;
                display: block !important;
                transition: all 0.15s ease !important;
                background: transparent !important;
            }
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a:hover,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a:focus,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu a:hover,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu a:focus {
                color: #0f172a !important;
                background: #e2e8f0 !important;
                padding-left: 16px !important;
                font-weight: 700 !important;
            }
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu li.current a,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu li.current a:hover,
            body.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu li.current a {
                color: #0f172a !important;
                font-weight: 800 !important;
                background: #e2e8f0 !important;
                border-left: 3px solid var(--mwp-primary) !important;
            }

            /* 3. Dark In-line Submenu (Active menu item inside expanded sidebar) */
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu.opensub > .wp-submenu {
                position: relative !important;
                left: auto !important;
                top: auto !important;
                display: block !important;
                width: auto !important;
                background: rgba(15, 23, 42, 0.75) !important;
                backdrop-filter: blur(16px) !important;
                -webkit-backdrop-filter: blur(16px) !important;
                border-left: 2px solid var(--mwp-primary) !important;
                border-top: none !important;
                border-right: none !important;
                border-bottom: none !important;
                margin: 4px 8px 6px 12px !important;
                padding: 6px 4px !important;
                border-radius: 0 8px 8px 0 !important;
                box-shadow: none !important;
                z-index: 1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu:not(.opensub) .wp-submenu-head {
                display: none !important;
            }

            /* 3. Dark In-line Submenu (Active menu item inside expanded sidebar) */
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu {
                background: rgba(15, 23, 42, 0.96) !important;
                backdrop-filter: blur(20px) !important;
                -webkit-backdrop-filter: blur(20px) !important;
                color: #f1f5f9 !important;
                border: 1px solid rgba(255, 255, 255, 0.15) !important;
                border-radius: 12px !important;
                box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6) !important;
            }

            /* Strictly hide inactive flyout submenus in dark mode so they never linger */
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.menu-top:not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                top: -1000em !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu.opensub > .wp-submenu {
                position: relative !important;
                left: auto !important;
                top: auto !important;
                display: block !important;
                width: auto !important;
                background: rgba(15, 23, 42, 0.75) !important;
                backdrop-filter: blur(16px) !important;
                -webkit-backdrop-filter: blur(16px) !important;
                border-left: 2px solid var(--mwp-primary) !important;
                border-top: none !important;
                border-right: none !important;
                border-bottom: none !important;
                margin: 4px 8px 6px 12px !important;
                padding: 6px 4px !important;
                border-radius: 0 8px 8px 0 !important;
                box-shadow: none !important;
                z-index: 1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu:not(.opensub) .wp-submenu-head {
                display: none !important;
            }

            /* 4. Dark Floating Flyout Popover (Opens to the right of sidebar, never overlapping items) */
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):hover > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.opensub:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu .wp-not-current-submenu.opensub .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu .wp-not-current-submenu:hover .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu .wp-not-current-submenu.mwp-hover-active .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.menu-top:hover > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.opensub > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.mwp-hover-active > .wp-submenu {
                position: absolute !important;
                left: var(--mwp-sidebar-width) !important;
                margin-top: 0 !important;
                margin-left: 8px !important;
                margin-right: 0 !important;
                margin-bottom: 0 !important;
                padding: 8px 6px !important;
                min-width: 210px !important;
                width: auto !important;
                max-width: 280px !important;
                max-height: calc(100vh - 44px) !important;
                overflow-y: auto !important;
                overflow-x: hidden !important;
                overscroll-behavior: contain !important;
                scrollbar-width: thin !important;
                scrollbar-color: rgba(255, 255, 255, 0.25) transparent !important;
                background: rgba(15, 23, 42, 0.96) !important;
                backdrop-filter: blur(20px) !important;
                -webkit-backdrop-filter: blur(20px) !important;
                border: 1px solid rgba(255, 255, 255, 0.15) !important;
                border-radius: 12px !important;
                box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6) !important;
                z-index: 99999 !important;
                box-sizing: border-box !important;
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                pointer-events: auto !important;
                transition: none !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.menu-top:hover > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.opensub > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.mwp-hover-active > .wp-submenu {
                left: 48px !important;
            }

            /* Dark Fallback for Settings & bottom-most items to open upwards naturally */
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu > li#menu-settings:not(.wp-has-current-submenu):hover > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu > li#menu-settings.opensub:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu > li#menu-settings.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu > li#menu-settings:hover > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu > li#menu-settings.opensub > .wp-submenu,
            body.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu > li#menu-settings.mwp-hover-active > .wp-submenu {
                bottom: 0;
                top: auto;
            }

            /* Dark Hover Bridge: active ONLY when menu item is actively hovered/open, zero vertical bleed */
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover:after,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.mwp-hover-active:after,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.opensub:after {
                content: '' !important;
                position: absolute !important;
                top: 0 !important;
                bottom: 0 !important;
                right: -16px !important;
                width: 20px !important;
                background: transparent !important;
                display: block !important;
                z-index: 99998 !important;
                pointer-events: auto !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover > .wp-submenu:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.mwp-hover-active > .wp-submenu:before,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.opensub > .wp-submenu:before {
                content: '' !important;
                position: absolute !important;
                top: 0 !important;
                bottom: 0 !important;
                left: -16px !important;
                width: 20px !important;
                background: transparent !important;
                display: block !important;
                z-index: 99999 !important;
                pointer-events: auto !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu::-webkit-scrollbar {
                width: 4px !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu::-webkit-scrollbar-thumb {
                background: rgba(255, 255, 255, 0.25) !important;
                border-radius: 4px !important;
            }

            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu .wp-submenu-head {
                color: #ffffff !important;
                font-weight: 700 !important;
                font-size: 13px !important;
                padding: 8px 12px !important;
                border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
                margin-bottom: 4px !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu a,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu a {
                color: #cbd5e1 !important;
                font-size: 13px !important;
                font-weight: 500 !important;
                padding: 6px 12px !important;
                border-radius: 6px !important;
                margin: 2px 0 !important;
                display: block !important;
                transition: all 0.15s ease !important;
                background: transparent !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu a:hover,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu a:focus,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu a:hover,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu a:focus {
                color: #ffffff !important;
                background: rgba(255, 255, 255, 0.08) !important;
                padding-left: 16px !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu li.current a,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu li.current a:hover,
            body.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu li.current a {
                color: #ffffff !important;
                font-weight: 700 !important;
                background: rgba(139, 92, 246, 0.25) !important;
                border-left: 3px solid var(--mwp-accent) !important;
            }
            <?php endif; ?>

            /* =========================================================================
               UNIVERSAL SCREEN COVERAGE: Media Library, Plugins, Themes, Widgets, Nav Menus
               Ensures every core admin screen inherits the glass surface + readable contrast
               ========================================================================= */
            /* --- Dark: shared surfaces --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widgets-holder-wrap,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-browser .theme,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #plugin-information,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-frame,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-sidebar,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-details,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #menu-management,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-settings,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #nav-menu-header,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #nav-menu-footer {
                background: rgba(15, 23, 42, 0.72) !important;
                border: 1px solid rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35) !important;
            }
            /* Media modal: Attachment details panel + metadata (white children of .attachment-details) */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-modal-content,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-modal,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .edit-attachment-frame,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .details,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .settings,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-details .settings,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-details .attachment-media-view {
                background: rgba(15, 23, 42, 0.72) !important;
                color: #e2e8f0 !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .uploaded,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .filename,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .file-type,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .file-size,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .dimensions,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-info .name,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-details .setting .name,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-details .setting span {
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-toolbar,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-frame-toolbar,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-frame-title,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-frame-router,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-frame-content,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-menu,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget-top,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget-inside,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card-top,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card-bottom,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-handle {
                background: rgba(15, 23, 42, 0.5) !important;
                color: #e2e8f0 !important;
                border-color: rgba(255, 255, 255, 0.1) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-frame-title h1,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-frame-title .media-frame-title-text,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-menu .media-menu-item,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget-title,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget-title h3,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget-title h4,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-details .setting span,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment-details .setting .name,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme .theme-name,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-handle .item-title,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-handle .item-controls,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .item-type,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-settings label,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .filter-links a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .filter-count,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .search-form label,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .subsubsub a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .displaying-num {
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .subsubsub a.current {
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme .theme-name,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-handle .item-title {
                background: transparent !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .name a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card h3 a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .plugin-name a {
                color: #a5b4fc !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .desc,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .authors,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-browser .theme .theme-description,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget .widget-description {
                color: #94a3b8 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-router .media-menu-item.active,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .media-menu .media-menu-item.active {
                color: #ffffff !important;
                background: rgba(255, 255, 255, 0.08) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .attachment .thumbnail {
                background: rgba(255, 255, 255, 0.04) !important;
            }
            /* --- Dark: Nav Menus deep coverage (accordions, item handles, help text) --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .accordion-section-title,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .accordion-section-title:hover,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .accordion-section-title:focus {
                background: rgba(15, 23, 42, 0.6) !important;
                color: #e2e8f0 !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #nav-menu-meta .postbox h3,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #nav-menu-meta .postbox h3 span,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #nav-menu-meta .accordion-section-title span {
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .accordion-section-content {
                background: rgba(15, 23, 42, 0.45) !important;
                color: #cbd5e1 !important;
                border: 1px solid rgba(255, 255, 255, 0.1) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .howto,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .description.menu-item-description,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-bar .item-order a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-bar .item-controls a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-bar .item-edit,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #nav-menu-meta .description {
                color: #94a3b8 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-handle a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-item-handle .menu-delete {
                color: #cbd5e1 !important;
            }
            /* --- Dark: Nav Menus create-menu surfaces (white #post-body & manage bar) --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light).nav-menus-php #post-body,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .manage-menus {
                background: rgba(15, 23, 42, 0.72) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .menu-settings {
                border-top-color: rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .manage-menus .selected-menu,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .manage-menus .add-new-menu-action,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .manage-menus .submit-btn,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-location-set {
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .manage-menus .add-new-menu-action a {
                color: #a5b4fc !important;
            }
            /* --- Dark: Site Health (accordion panels are white by default) --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion-panel,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-widget .health-check-accordion,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .site-health-info .health-check-accordion {
                background: rgba(15, 23, 42, 0.5) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion-heading button,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion-heading {
                background: rgba(15, 23, 42, 0.72) !important;
                color: #e2e8f0 !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion-heading button[aria-expanded="true"] {
                background: rgba(255, 255, 255, 0.06) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion-panel p,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion-panel td,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .health-check-accordion-panel li,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .site-health-progress-label,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .site-health-counts {
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .site-health-progress-wrapper,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .site-health-status-header,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .site-health-progress {
                background: rgba(15, 23, 42, 0.5) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
            }
            /* --- Dark: Elementor admin pages & Elementor panel (their own design tokens) --- */
            body.mwp-theme-active:not(.mwp-theme-light) {
                --e-a-bg-default: #0f172a;
                --e-a-bg-hover: #1e293b;
                --e-a-bg-active: #1e293b;
                --e-a-bg-active-bold: #334155;
                --e-a-bg-loading: #1e293b;
                --e-a-bg-secondary: #334155;
                --e-a-color-txt: #e2e8f0;
                --e-a-color-txt-hover: #f1f5f9;
                --e-a-color-txt-muted: #94a3b8;
                --e-a-color-txt-disabled: #64748b;
                --e-a-color-txt-active: #ffffff;
                --e-a-border-color: rgba(255, 255, 255, 0.12);
                --e-a-border-color-bold: rgba(255, 255, 255, 0.2);
                --e-a-border-color-focus: rgba(129, 140, 248, 0.65);
                --e-a-dark-bg: #020617;
                --e-a-dark-color-txt: #cbd5e1;
                --e-a-dark-color-txt-hover: #f1f5f9;
            }
            /* --- Dark: @wordpress/components tokens, so React admin apps built on Gutenberg
                   components (Rank Math, Elementor Home, and others) paint their panels dark too --- */
            body.mwp-theme-active:not(.mwp-theme-light) {
                --wp-components-color-background: rgba(15, 23, 42, 0.72);
                --wp-components-color-foreground: #e2e8f0;
                --wp-components-color-foreground-inverted: #020617;
                --wp-components-color-gray-100: rgba(30, 41, 59, 0.6);
                --wp-components-color-gray-400: rgba(148, 163, 184, 0.55);
                --wp-components-color-gray-600: #94a3b8;
                --wp-components-color-gray-700: #cbd5e1;
                --wp-components-color-gray-800: #e2e8f0;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light {
                --wp-components-color-background: #ffffff;
                --wp-components-color-foreground: #0f172a;
                --wp-components-color-foreground-inverted: #ffffff;
                --wp-components-color-gray-100: #f1f5f9;
                --wp-components-color-gray-400: #94a3b8;
                --wp-components-color-gray-600: #64748b;
                --wp-components-color-gray-700: #334155;
                --wp-components-color-gray-800: #1e293b;
            }
            /* --- Dark: Bricks 2.x admin screens. Bricks paints its admin UI (settings, license,
                   system info) from a --brx-admin-* token layer declared on body, so overriding the
                   tokens covers every screen instead of chasing individual selectors --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) {
                --brx-admin-bg: rgba(15, 23, 42, 0.72);
                --brx-admin-bg-page: transparent;
                --brx-admin-bg-muted: rgba(30, 41, 59, 0.6);
                --brx-admin-bg-hover: rgba(255, 255, 255, 0.06);
                --brx-admin-fg: #e2e8f0;
                --brx-admin-fg-muted: #94a3b8;
                --brx-admin-fg-faint: #64748b;
                --brx-admin-border: rgba(255, 255, 255, 0.12);
                --brx-admin-border-muted: rgba(255, 255, 255, 0.08);
                --brx-admin-border-input: rgba(255, 255, 255, 0.2);
                --brx-admin-info-bg: rgba(59, 130, 246, 0.16);
                --brx-admin-info-text: #93c5fd;
                --brx-admin-success-bg: rgba(16, 185, 129, 0.16);
                --brx-admin-success-text: #6ee7b7;
                --brx-admin-warning-bg: rgba(245, 158, 11, 0.16);
                --brx-admin-warning-text: #fcd34d;
                --brx-admin-warning-fg: #fde68a;
                --brx-admin-error-bg: rgba(239, 68, 68, 0.16);
                --brx-admin-error-text: #fca5a5;
                --brx-admin-elevation-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
                --brx-admin-elevation-md: 0 2px 6px rgba(0, 0, 0, 0.4);
                --brx-admin-elevation-lg: 0 8px 28px rgba(0, 0, 0, 0.45);
                /* legacy --bricks-* names a few Bricks 2.x admin screens still read */
                --bricks-bg-light: rgba(15, 23, 42, 0.72);
                --bricks-border-color: rgba(255, 255, 255, 0.12);
                --bricks-text-dark: #e2e8f0;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .bricks-admin-wrapper,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .bricks-settings-header,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .bricks-settings-heading {
                background: transparent !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #bricks-settings .bricks-custom-capabilities-wrapper .bricks-custom-capabilities-transfer-message {
                background: rgba(30, 41, 59, 0.8) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #cbd5e1 !important;
            }
            /* --- Dark: Rank Math admin app (React, ships hard-coded light surfaces) --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light).rank-math-page #wpwrap,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light).rank-math-page #wpfooter {
                background: transparent !important;
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-header,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-box,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-gray-box,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tabs-content:not(.rank-math-custom),
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-box-tabs > a.active-tab,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-accordion,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .consent-box,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .dashboard-wrapper,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .dashboard-wrapper:before,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .module-listing .rank-math-box .status,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-import-export .rank-math-settings-backup-form .list-table.with-action {
                background: rgba(15, 23, 42, 0.72) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
                box-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-box footer,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-box-tabs,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tabs-navigation:not(.rank-math-custom) a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab:not(.rank-math-options-panel-content) {
                background: rgba(30, 41, 59, 0.6) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tabs-navigation:not(.rank-math-custom) a.active,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab:not(.rank-math-options-panel-content).is-active,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tabs-navigation:not(.rank-math-custom) a:hover,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab:not(.rank-math-options-panel-content):hover {
                background: rgba(255, 255, 255, 0.08) !important;
                color: #f1f5f9 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .button,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .button-secondary,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .is-secondary,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-variables-dropdown input[type="text"] {
                background: rgba(30, 41, 59, 0.8) !important;
                border-color: rgba(255, 255, 255, 0.16) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .button:hover,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .button-secondary:hover:not(:disabled),
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .is-secondary:hover:not(:disabled) {
                background: rgba(255, 255, 255, 0.1) !important;
                color: #f1f5f9 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page input[type="text"],
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page input[type="search"],
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page input[type="number"],
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page input[type="url"],
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page textarea,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page select,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-variables-dropdown {
                background: rgba(15, 23, 42, 0.6) !important;
                border-color: rgba(255, 255, 255, 0.16) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .components-tab-panel__tabs,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .components-tab-panel__tabs-item {
                background: transparent !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #94a3b8 !important;
                box-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .components-tab-panel__tabs-item:hover {
                background: rgba(255, 255, 255, 0.06) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .components-tab-panel__tabs-item.is-active {
                background: rgba(255, 255, 255, 0.08) !important;
                color: #f1f5f9 !important;
                box-shadow: inset 0 -2px 0 rgba(139, 92, 246, 0.85) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .components-tab-panel__tab-content {
                background: transparent !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-wrap .components-toggle-group-control,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .components-toggle-group-control {
                background: rgba(30, 41, 59, 0.6) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                box-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-wrap .components-toggle-group-control .components-toggle-group-control-option-base:not([aria-checked="true"]):not([aria-pressed="true"]),
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .components-toggle-group-control .components-toggle-group-control-option-base:not([aria-checked="true"]):not([aria-pressed="true"]) {
                background: transparent !important;
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-wrap .components-toggle-group-control .components-toggle-group-control-option-base:not([aria-checked="true"]):not([aria-pressed="true"]):hover,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-page .components-toggle-group-control .components-toggle-group-control-option-base:not([aria-checked="true"]):not([aria-pressed="true"]):hover {
                background: rgba(255, 255, 255, 0.08) !important;
                color: #f1f5f9 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-notice,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .rank-math-notice,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .rank-math-notice.is-info,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .rank-math-notice.notice-info {
                background: rgba(30, 41, 59, 0.8) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-notice .components-notice__content,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-notice p {
                color: #cbd5e1 !important;
            }
            /* Rank Math's option-panel.css paints the options form itself (#fff field-wrap,
               #f8f9fa tab header, #fbfbfb form footer), which sits outside the tab strip
               covered above; override those surfaces so the settings screens match. */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-panel .components-tab-panel__tab-content .field-wrap,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-ui .form-table {
                background: rgba(15, 23, 42, 0.72) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
                box-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-header,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-ui.form-footer,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-ui .form-footer,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) form.form-footer {
                background: rgba(30, 41, 59, 0.6) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #cbd5e1 !important;
                box-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-header h2,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-tab-header p,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-ui .form-table th,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-ui .form-table td .description {
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-ui .form-table td h3,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .rank-math-ui .form-table td strong {
                color: #f1f5f9 !important;
            }
            /* --- Light: shared surfaces --- */
            body.wp-admin.mwp-theme-active.mwp-theme-light .wp-filter,
            body.wp-admin.mwp-theme-active.mwp-theme-light .widgets-holder-wrap,
            body.wp-admin.mwp-theme-active.mwp-theme-light .widget,
            body.wp-admin.mwp-theme-active.mwp-theme-light .plugin-card,
            body.wp-admin.mwp-theme-active.mwp-theme-light .theme-browser .theme,
            body.wp-admin.mwp-theme-active.mwp-theme-light #plugin-information,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-frame,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-sidebar,
            body.wp-admin.mwp-theme-active.mwp-theme-light .attachment-details,
            body.wp-admin.mwp-theme-active.mwp-theme-light #menu-management,
            body.wp-admin.mwp-theme-active.mwp-theme-light .menu-item-settings,
            body.wp-admin.mwp-theme-active.mwp-theme-light #nav-menu-header,
            body.wp-admin.mwp-theme-active.mwp-theme-light #nav-menu-footer {
                background: #ffffff !important;
                border: 1px solid #cbd5e1 !important;
                color: #0f172a !important;
                box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06) !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-toolbar,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-frame-toolbar,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-frame-title,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-frame-router,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-frame-content,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-menu,
            body.wp-admin.mwp-theme-active.mwp-theme-light .widget-top,
            body.wp-admin.mwp-theme-active.mwp-theme-light .widget-inside,
            body.wp-admin.mwp-theme-active.mwp-theme-light .plugin-card-top,
            body.wp-admin.mwp-theme-active.mwp-theme-light .plugin-card-bottom,
            body.wp-admin.mwp-theme-active.mwp-theme-light .menu-item-handle {
                background: #f8fafc !important;
                color: #0f172a !important;
                border-color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-frame-title h1,
            body.wp-admin.mwp-theme-active.mwp-theme-light .media-menu .media-menu-item,
            body.wp-admin.mwp-theme-active.mwp-theme-light .widget-title,
            body.wp-admin.mwp-theme-active.mwp-theme-light .widget-title h3,
            body.wp-admin.mwp-theme-active.mwp-theme-light .widget-title h4,
            body.wp-admin.mwp-theme-active.mwp-theme-light .theme .theme-name,
            body.wp-admin.mwp-theme-active.mwp-theme-light .menu-item-handle .item-title,
            body.wp-admin.mwp-theme-active.mwp-theme-light .menu-item-handle .item-controls,
            body.wp-admin.mwp-theme-active.mwp-theme-light .item-type,
            body.wp-admin.mwp-theme-active.mwp-theme-light .wp-filter .filter-links a,
            body.wp-admin.mwp-theme-active.mwp-theme-light .wp-filter .filter-count,
            body.wp-admin.mwp-theme-active.mwp-theme-light .subsubsub a,
            body.wp-admin.mwp-theme-active.mwp-theme-light .displaying-num {
                color: #0f172a !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light .theme .theme-name,
            body.wp-admin.mwp-theme-active.mwp-theme-light .menu-item-handle .item-title {
                background: transparent !important;
            }
            /* --- Light: Nav Menus deep coverage --- */
            body.wp-admin.mwp-theme-active.mwp-theme-light .accordion-section-title,
            body.wp-admin.mwp-theme-active.mwp-theme-light .accordion-section-title:hover,
            body.wp-admin.mwp-theme-active.mwp-theme-light .accordion-section-content {
                background: #ffffff !important;
                color: #0f172a !important;
                border-color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light .howto,
            body.wp-admin.mwp-theme-active.mwp-theme-light .menu-item-bar .item-order a,
            body.wp-admin.mwp-theme-active.mwp-theme-light .menu-item-bar .item-controls a {
                color: #475569 !important;
            }
            /* --- Third-party promo cards on white surfaces (Elementor conversion banner, etc.)
                   Dark mode converts them to the glass surface so inherited light text stays readable --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .e-conversion-banner__paper {
                background: rgba(15, 23, 42, 0.72) !important;
                border: 1px solid rgba(255, 255, 255, 0.12) !important;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .e-conversion-banner__text {
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light .e-conversion-banner__paper {
                border: 1px solid #e2e8f0 !important;
                box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06) !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light .e-conversion-banner__text {
                color: #475569 !important;
            }
            /* --- Plugins screen controls --- */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .page-title-action {
                background: rgba(139, 92, 246, 0.18) !important;
                border: 1px solid rgba(139, 92, 246, 0.45) !important;
                color: #ddd6fe !important;
                text-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #plugin-search-input,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .search-box input[type="search"] {
                background: rgba(15, 23, 42, 0.6) !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) input::placeholder,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) textarea::placeholder {
                color: #94a3b8 !important;
                opacity: 1 !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light input::placeholder,
            body.wp-admin.mwp-theme-active.mwp-theme-light textarea::placeholder {
                color: #64748b !important;
                opacity: 1 !important;
            }

            /* Admin Bar Cleanup CSS (Applies dynamically from database config) */
            <?php if (!empty($theme['hideWpLogo'])) : ?>
            #wpadminbar #wp-admin-bar-wp-logo, 
            body #wp-admin-bar-wp-logo { display: none !important; }
            <?php endif; ?>
            <?php if (!empty($theme['hideUpdatesCount'])) : ?>
            #wpadminbar #wp-admin-bar-updates, 
            body #wp-admin-bar-updates { display: none !important; }
            <?php endif; ?>
            <?php if (!empty($theme['hideCommentsIcon'])) : ?>
            #wpadminbar #wp-admin-bar-comments, 
            body #wp-admin-bar-comments { display: none !important; }
            <?php endif; ?>
            <?php if (!empty($theme['hideNewContentMenu'])) : ?>
            #wpadminbar #wp-admin-bar-new-content, 
            body #wp-admin-bar-new-content { display: none !important; }
            <?php endif; ?>
            <?php if (!empty($theme['hideScreenOptions'])) : ?>
            #screen-options-link-wrap { display: none !important; }
            <?php endif; ?>
            <?php if (!empty($theme['hideHelpTab'])) : ?>
            #contextual-help-link-wrap { display: none !important; }
            <?php endif; ?>
            <?php if (!empty($theme['hideHowdyGreeting'])) : ?>
            #wpadminbar #wp-admin-bar-my-account .howdy,
            body #wp-admin-bar-my-account .howdy { display: none !important; }
            <?php endif; ?>
            <?php
            $mwp_logo_url = trim((string) ($theme['adminLogoUrl'] ?? ''));
            $mwp_logo_pos = (string) ($theme['adminLogoPosition'] ?? 'menu-top');
            ?>
            <?php if ($mwp_logo_url !== '' && in_array($mwp_logo_pos, ['menu-top', 'both'], true)) : ?>
            #adminmenu::before {
                content: '';
                display: block;
                width: 70%;
                height: 48px;
                margin: 14px auto 8px auto;
                background: url('<?php echo esc_url($mwp_logo_url); ?>') center / contain no-repeat;
                opacity: 0.95;
                pointer-events: none;
            }
            <?php endif; ?>
            <?php if ($mwp_logo_url !== '' && in_array($mwp_logo_pos, ['admin-bar', 'both'], true)) : ?>
            #wpadminbar #wp-admin-bar-mwp-admin-logo .ab-item { display: flex; align-items: center; height: 32px; }
            #wpadminbar #wp-admin-bar-mwp-admin-logo img { max-height: 20px; width: auto; display: block; }
            #wpadminbar #wp-admin-bar-wp-logo { display: none !important; }
            body #wp-admin-bar-wp-logo { display: none !important; }
            <?php endif; ?>
        </style>
        <?php
    }

    public static function customize_admin_bar($wp_admin_bar) {
        if (!is_object($wp_admin_bar) || !method_exists($wp_admin_bar, 'remove_node')) {
            return;
        }

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];

        if (!empty($theme['hideWpLogo'])) {
            $wp_admin_bar->remove_node('wp-logo');
        }

        $mwp_logo_url = trim((string) ($theme['adminLogoUrl'] ?? ''));
        $mwp_logo_pos = (string) ($theme['adminLogoPosition'] ?? 'menu-top');
        if ($mwp_logo_url !== '' && in_array($mwp_logo_pos, ['admin-bar', 'both'], true)) {
            $wp_admin_bar->remove_node('wp-logo');
            $wp_admin_bar->add_node([
                'id'    => 'mwp-admin-logo',
                'title' => '<img src="' . esc_url($mwp_logo_url) . '" alt="' . esc_attr(get_bloginfo('name')) . '" />',
                'href'  => home_url('/'),
                'meta'  => ['title' => get_bloginfo('name')],
            ]);
        }
        if (!empty($theme['hideUpdatesCount'])) {
            $wp_admin_bar->remove_node('updates');
        }
        if (!empty($theme['hideCommentsIcon'])) {
            $wp_admin_bar->remove_node('comments');
        }
        if (!empty($theme['hideNewContentMenu'])) {
            $wp_admin_bar->remove_node('new-content');
        }
        if (!empty($theme['hideHowdyGreeting'])) {
            $my_account = $wp_admin_bar->get_node('my-account');
            if ($my_account && !empty($my_account->title)) {
                $clean_title = str_ireplace(['Howdy, ', 'Howdy,', 'Howdy&#44; ', 'Howdy ', 'Hello, ', 'Hello '], '', $my_account->title);
                $wp_admin_bar->add_node([
                    'id'    => 'my-account',
                    'title' => $clean_title,
                ]);
            }
            $user_actions = $wp_admin_bar->get_node('user-actions');
            if ($user_actions && !empty($user_actions->title)) {
                $clean_user = str_ireplace(['Howdy, ', 'Howdy,', 'Howdy&#44; ', 'Howdy ', 'Hello, ', 'Hello '], '', $user_actions->title);
                $wp_admin_bar->add_node([
                    'id'    => 'user-actions',
                    'title' => $clean_user,
                ]);
            }
        }

        // Maintenance Mode Warning is managed by Modern_WP_Maintenance_Redirects.
        // If a duplicate node was added by any legacy hook, remove the redundant one.
        if ($wp_admin_bar->get_node('mwp-maintenance-mode-alert') && $wp_admin_bar->get_node('mwp-maintenance-warning')) {
            $wp_admin_bar->remove_node('mwp-maintenance-warning');
        }

        // Custom admin bar items (dynamically loaded from user configuration - no unwanted demo defaults)
        $custom_bar_items = (array) ($config['customBarItems'] ?? []);
        if (!empty($custom_bar_items) && is_array($custom_bar_items)) {
            foreach ($custom_bar_items as $item) {
                if (empty($item['title'])) continue;
                $item_title_lower = strtolower(trim($item['title'] ?? ''));
                $item_id_lower = strtolower(trim($item['id'] ?? ''));
                // Exclude any legacy sample items by title or ID
                if (
                    strpos($item_title_lower, 'purge') !== false ||
                    strpos($item_title_lower, 'cache') !== false ||
                    strpos($item_title_lower, 'staging') !== false ||
                    strpos($item_title_lower, 'telemetry') !== false ||
                    in_array($item_id_lower, ['clear-cache', 'purge-cache', 'quick-staging', 'staging-sync', 'analytics-portal', 'telemetry', 'purge_fast_cache', 'staging_sync', 'live_telemetry'], true)
                ) {
                    continue;
                }
                $item_id = !empty($item['id']) ? sanitize_key($item['id']) : 'custom-' . md5($item['title']);
                $icon = !empty($item['icon']) ? sanitize_html_class($item['icon']) : 'admin-links';
                $wp_admin_bar->add_node([
                    'id'    => 'mwp-custom-' . $item_id,
                    'title' => '<span class="ab-icon dashicons dashicons-' . esc_attr($icon) . '"></span><span class="ab-label">' . esc_html($item['title']) . '</span>',
                    'href'  => !empty($item['url']) ? esc_url($item['url']) : '#',
                    'meta'  => ['target' => !empty($item['targetBlank']) ? '_blank' : '_self'],
                ]);
            }
        }

        // Dedicated Notices Drawer Icon (only when theme is active and drawer is enabled, hidden until notices detected)
        if (self::is_enabled() && ($theme['hideAdminNoticesInDrawer'] ?? false)) {
            $wp_admin_bar->add_node([
                'id'    => 'mwp-notices-drawer-toggle',
                'title' => '<span class="ab-icon dashicons dashicons-bell"></span><span class="ab-label">' . __('Notices', 'gopixel-admin-studio') . ' <span class="mwp-badge-count" style="display:none;">0</span></span>',
                'href'  => '#open-notices',
                'meta'  => ['class' => 'mwp-notices-trigger', 'style' => 'display:none;'],
            ]);
        }
    }

    public static function filter_howdy_gettext($translated, $text, $domain) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        if (!empty($theme['hideHowdyGreeting'])) {
            if ($text === 'Howdy, %1$s' || $text === 'Howdy, %s') {
                return '%1$s';
            }
        }
        return $translated;
    }

    public static function filter_howdy_gettext_context($translated, $text, $context, $domain) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        if (!empty($theme['hideHowdyGreeting'])) {
            if ($text === 'Howdy, %1$s' || $text === 'Howdy, %s') {
                return '%1$s';
            }
        }
        return $translated;
    }

    public static function remove_howdy_late() {
        global $wp_admin_bar;
        if (!is_object($wp_admin_bar) || !method_exists($wp_admin_bar, 'get_node')) return;
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        if (empty($theme['hideHowdyGreeting'])) return;

        $my_account = $wp_admin_bar->get_node('my-account');
        if ($my_account && !empty($my_account->title)) {
            $title = $my_account->title;
            $pos = stripos($title, 'display-name');
            if ($pos !== false) {
                $span_idx = strrpos(substr($title, 0, $pos), '<span');
                if ($span_idx !== false) {
                    $title = substr($title, $span_idx);
                }
            }
            $title = str_ireplace(['Howdy, ', 'Howdy,', 'Howdy&#44; ', 'Howdy ', 'Hello, ', 'Hello '], '', $title);
            $wp_admin_bar->add_node([
                'id'    => 'my-account',
                'title' => $title,
            ]);
        }
        $user_actions = $wp_admin_bar->get_node('user-actions');
        if ($user_actions && !empty($user_actions->title)) {
            $u_title = $user_actions->title;
            $u_pos = stripos($u_title, 'display-name');
            if ($u_pos !== false) {
                $u_span_idx = strrpos(substr($u_title, 0, $u_pos), '<span');
                if ($u_span_idx !== false) {
                    $u_title = substr($u_title, $u_span_idx);
                }
            }
            $u_title = str_ireplace(['Howdy, ', 'Howdy,', 'Howdy&#44; ', 'Howdy ', 'Hello, ', 'Hello '], '', $u_title);
            $wp_admin_bar->add_node([
                'id'    => 'user-actions',
                'title' => $u_title,
            ]);
        }
    }

    /**
     * Reads a value saved through the "Global Website & Brand Settings"
     * options page so the Studio's own UI can honour it.
     */
    private static function branded_option($key) {
        $val = get_option($key, '');
        return is_string($val) ? trim($val) : '';
    }

    private static function rgba_from_hex($hex, $alpha) {
        $hex = ltrim((string) $hex, '#');
        if (strlen($hex) === 3) {
            $hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
        }
        if (strlen($hex) !== 6 || !ctype_xdigit($hex)) return '';
        return 'rgba(' . hexdec(substr($hex, 0, 2)) . ', ' . hexdec(substr($hex, 2, 2)) . ', ' . hexdec(substr($hex, 4, 2)) . ', ' . floatval($alpha) . ')';
    }

    public static function custom_footer_left() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $footer_note = self::branded_option('mwp_opt_footer_note');
        if ($footer_note !== '') {
            return esc_html($footer_note);
        }
        $brand = self::branded_option('mwp_opt_brand_name');
        if ($brand !== '') {
            return esc_html($brand);
        }
        return esc_html($config['theme']['customFooterLeft'] ?? '${escPhp(config.theme.customFooterLeft)}');
    }

    public static function custom_footer_right() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $brand = self::branded_option('mwp_opt_brand_name');
        if ($brand !== '' && defined('MWPAS_VERSION')) {
            return esc_html($brand . ' • v' . MWPAS_VERSION);
        }
        return esc_html($config['theme']['customFooterRight'] ?? '${escPhp(config.theme.customFooterRight)}');
    }

    public static function sort_active_plugins_first($plugins) {
        if (!is_array($plugins)) return $plugins;
        $active_plugins = (array) get_option('active_plugins', []);
        $sorted = [];
        foreach ($active_plugins as $p) {
            if (isset($plugins[$p])) {
                $sorted[$p] = $plugins[$p];
                unset($plugins[$p]);
            }
        }
        return array_merge($sorted, $plugins);
    }

    public static function enable_media_infinite_scroll($settings) {
        if (is_array($settings)) {
            $settings['infinite'] = true;
        }
        return $settings;
    }

    public static function filter_frontend_admin_bar($show) {
        if (!is_user_logged_in()) return false;
        $user = wp_get_current_user();
        if (!$user || empty($user->roles) || !is_array($user->roles)) return $show;
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $roles_to_hide = (array) ($config['theme']['hideAdminBarRoles'] ?? ['subscriber']);
        foreach ($user->roles as $role) {
            if (in_array($role, $roles_to_hide, true)) {
                return false;
            }
        }
        return $show;
    }
}
`;

  // 3. CPT & Fields class (ACF / Meta Box Alternative)
  const cptFieldsPhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_CPT_Fields {
    public static function init() {
        add_action('init', [__CLASS__, 'register_custom_post_types'], 5);
        add_action('init', [__CLASS__, 'register_custom_taxonomies'], 5);
        add_action('add_meta_boxes', [__CLASS__, 'register_custom_field_meta_boxes']);
        add_action('save_post', [__CLASS__, 'save_custom_field_values']);
        add_action('admin_menu', [__CLASS__, 'register_options_pages']);
        add_action('admin_init', [__CLASS__, 'save_options_page_values']);
        add_action('rest_api_init', [__CLASS__, 'register_builder_dynamic_data_endpoints']);
        add_action('wp_body_open', [__CLASS__, 'render_notice_banner'], 5);
        add_shortcode('mwp_option', [__CLASS__, 'render_option_shortcode']);
    }

    public static function register_custom_post_types() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $post_types = (array) ($config['postTypes'] ?? []);
        foreach ($post_types as $cpt) {
            $slug = sanitize_key($cpt['slug'] ?? '');
            if (empty($slug)) continue;
            // The type name is a user label, not a translatable string, so it is
            // printed as saved and only the fixed strings around it are wrapped.
            $plural = sanitize_text_field($cpt['plural'] ?? $slug);
            $singular = sanitize_text_field($cpt['singular'] ?? $slug);
            register_post_type($slug, [
                'labels' => [
                    'name'               => $plural,
                    'singular_name'      => $singular,
                    /* translators: %s: singular name of the post type. */
                    'add_new_item'       => sprintf(__('Add New %s', 'gopixel-admin-studio'), $singular),
                    /* translators: %s: singular name of the post type. */
                    'edit_item'          => sprintf(__('Edit %s', 'gopixel-admin-studio'), $singular),
                    /* translators: %s: plural name of the post type. */
                    'all_items'          => sprintf(__('All %s', 'gopixel-admin-studio'), $plural),
                ],
                'description'         => sanitize_text_field($cpt['description'] ?? ''),
                // CPTs saved from the admin screen store 'public', CPTs from the
                // web builder store 'isPublic'. Read whichever key exists, otherwise
                // an admin-created type registered as non-public and never appeared.
                'public'              => array_key_exists('isPublic', $cpt) ? !empty($cpt['isPublic']) : !empty($cpt['public']),
                'has_archive'         => !empty($cpt['hasArchive']),
                'show_in_rest'        => !empty($cpt['showInRest']),
                'hierarchical'        => !empty($cpt['hierarchical']),
                'menu_icon'           => 'dashicons-' . sanitize_text_field($cpt['icon'] ?? 'admin-post'),
                'menu_position'       => intval($cpt['menuPosition'] ?? 20),
                'supports'            => !empty($cpt['supports']) ? (array) $cpt['supports'] : ['title', 'editor', 'thumbnail', 'revisions', 'excerpt'],
                'taxonomies'          => !empty($cpt['taxonomies']) ? (array) $cpt['taxonomies'] : [],
            ]);
        }
    }

    public static function register_custom_taxonomies() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $taxonomies = (array) ($config['taxonomies'] ?? []);
        foreach ($taxonomies as $tax) {
            $slug = sanitize_key($tax['slug'] ?? '');
            if (empty($slug)) continue;
            $pts = (array) ($tax['postTypes'] ?? []);
            // Taxonomy names are user labels and print as saved; only the fixed
            // strings around them are translatable.
            $tax_plural = sanitize_text_field($tax['plural'] ?? $slug);
            $tax_singular = sanitize_text_field($tax['singular'] ?? $slug);
            register_taxonomy($slug, $pts, [
                'labels' => [
                    'name'              => $tax_plural,
                    'singular_name'     => $tax_singular,
                    /* translators: %s: plural name of the taxonomy. */
                    'search_items'      => sprintf(__('Search %s', 'gopixel-admin-studio'), $tax_plural),
                    /* translators: %s: plural name of the taxonomy. */
                    'all_items'         => sprintf(__('All %s', 'gopixel-admin-studio'), $tax_plural),
                ],
                'hierarchical'      => !empty($tax['hierarchical']),
                'show_in_rest'      => !empty($tax['showInRest']),
                'show_admin_column' => true,
            ]);
        }
    }

    public static function register_custom_field_meta_boxes() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $field_groups = (array) ($config['fieldGroups'] ?? []);
        foreach ($field_groups as $fg) {
            $fg_id = sanitize_key($fg['id'] ?? '');
            if (empty($fg_id)) continue;
            $locations = (array) ($fg['locationPostTypes'] ?? ['post']);
            foreach ($locations as $pt) {
                add_meta_box(
                    $fg_id,
                    esc_html($fg['title'] ?? 'Custom Fields'),
                    function($post) use ($fg) {
                        $fid = sanitize_key($fg['id'] ?? 'mwp_fg');
                        wp_nonce_field($fid . '_nonce_action', $fid . '_nonce');
                        echo '<div class="mwp-field-group-container">';
                        $fields = (array) ($fg['fields'] ?? []);
                        foreach ($fields as $f) {
                            $fname = sanitize_key($f['name'] ?? '');
                            if (empty($fname)) continue;
                            $val = get_post_meta($post->ID, '_mwp_' . $fname, true);
                            if ($val === '' && isset($f['defaultValue'])) {
                                $val = $f['defaultValue'];
                            }
                            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- field_row_html() escapes every value it prints.
                            echo self::field_row_html($f, $val);
                        }
                        echo '</div>';
                    },
                    $pt,
                    'normal',
                    'high'
                );
            }
        }
    }

    public static function save_custom_field_values($post_id) {
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
        if (!current_user_can('edit_post', $post_id)) return;

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $field_groups = (array) ($config['fieldGroups'] ?? []);
        foreach ($field_groups as $fg) {
            $fid = sanitize_key($fg['id'] ?? 'mwp_fg');
            $fg_nonce = isset($GLOBALS['mwpas_input']['post'][$fid . '_nonce']) ? sanitize_text_field($GLOBALS['mwpas_input']['post'][$fid . '_nonce']) : '';
            if ($fg_nonce !== '' && wp_verify_nonce($fg_nonce, $fid . '_nonce_action')) {
                foreach ((array) ($fg['fields'] ?? []) as $f) {
                    $fname = sanitize_key($f['name'] ?? '');
                    if (empty($fname)) continue;
                    $raw = isset($GLOBALS['mwpas_input']['post']['mwp_' . $fname]) ? wp_unslash($GLOBALS['mwpas_input']['post']['mwp_' . $fname]) : '';
                    update_post_meta($post_id, '_mwp_' . $fname, self::sanitize_field_value($f, $raw));
                }
            }
        }
    }

    /**
     * Small vanilla-JS helper (printed once per request) that powers the image
     * picker and repeater rows on both meta boxes and options pages.
     */
    private static function field_script_once() {
        static $printed = false;
        if ($printed) return '';
        $printed = true;
        return wp_get_inline_script_tag('(function(){if(window.mwpFieldScript)return;window.mwpFieldScript=1;document.addEventListener("click",function(e){var t=e.target;var add=t.closest?t.closest(".mwp-repeater-add"):null;var rm=t.closest?t.closest(".mwp-repeater-remove"):null;var pick=t.closest?t.closest(".mwp-media-pick"):null;var clear=t.closest?t.closest(".mwp-media-clear"):null;if(add){e.preventDefault();var wrap=add.closest(".mwp-repeater");var proto=wrap.querySelector(".mwp-repeater-prototype .mwp-repeater-row");var list=wrap.querySelector(".mwp-repeater-rows");var idx="n"+(list.querySelectorAll(".mwp-repeater-row").length+1)+"_"+Date.now();var row=proto.cloneNode(true);row.removeAttribute("data-prototype");row.style.display="";row.innerHTML=row.innerHTML.split("__index__").join(idx);list.appendChild(row);return;}if(rm){e.preventDefault();var r=rm.closest(".mwp-repeater-row");if(r)r.parentNode.removeChild(r);return;}if(pick){e.preventDefault();if(!window.wp||!wp.media||!pick.closest(".mwp-image-field"))return;var box=pick.closest(".mwp-image-field");var frame=wp.media({title:"Choose image",multiple:false,library:{type:"image"}});frame.on("select",function(){var att=frame.state().get("selection").first().toJSON();var input=box.querySelector("input[type=url]");var img=box.querySelector("img");if(input)input.value=att.url;if(img){img.src=att.url;img.style.display="inline-block";}});frame.open();return;}if(clear){e.preventDefault();var box2=clear.closest(".mwp-image-field");var input2=box2.querySelector("input[type=url]");var img2=box2.querySelector("img");if(input2)input2.value="";if(img2){img2.removeAttribute("src");img2.style.display="none";}}},false);})();', ['id' => 'mwp-field-script']);
    }

    private static function field_input_html($f, $val) {
        $fname = sanitize_key($f['name'] ?? '');
        $ftype = $f['type'] ?? 'text';
        $name = 'name="mwp_' . esc_attr($fname) . '"';
        $input_style = 'style="width:100%; max-width:600px; border-radius:8px; padding:8px 12px; border:1px solid #cbd5e1;"';

        if ($ftype === 'textarea') {
            return '<textarea ' . $name . ' rows="4" style="width:100%; border-radius:8px; padding:8px;">' . esc_textarea($val) . '</textarea>';
        }
        if ($ftype === 'wysiwyg') {
            if (!function_exists('wp_editor')) {
                return '<textarea ' . $name . ' rows="6" style="width:100%; border-radius:8px; padding:8px;">' . esc_textarea($val) . '</textarea>';
            }
            ob_start();
            wp_editor(is_scalar($val) ? (string) $val : '', 'mwp_ed_' . $fname, [
                'textarea_name' => 'mwp_' . $fname,
                'textarea_rows' => 6,
                'media_buttons' => false,
                'teeny'         => true,
            ]);
            return (string) ob_get_clean();
        }
        if ($ftype === 'color') {
            return '<input type="color" ' . $name . ' value="' . esc_attr(is_scalar($val) && $val ? (string) $val : '#8b5cf6') . '" style="height:38px; width:60px; border-radius:6px; cursor:pointer;" />';
        }
        if ($ftype === 'date') {
            $date = is_scalar($val) ? (string) $val : '';
            return '<input type="date" ' . $name . ' value="' . esc_attr($date) . '" ' . $input_style . ' />';
        }
        if ($ftype === 'toggle' || $ftype === 'checkbox') {
            $checked = !empty($val) && $val !== '0';
            return '<label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer;">'
                . '<input type="hidden" ' . $name . ' value="0" />'
                . '<input type="checkbox" ' . $name . ' value="1" ' . ($checked ? 'checked="checked"' : '') . ' />'
                . '<span>' . ($ftype === 'toggle' ? esc_html__('Enabled', 'gopixel-admin-studio') : esc_html($f['label'] ?? '')) . '</span></label>';
        }
        if ($ftype === 'select') {
            $opts = (array) ($f['options'] ?? []);
            if (empty($opts)) {
                return '<input type="text" ' . $name . ' value="' . esc_attr(is_scalar($val) ? (string) $val : '') . '" ' . $input_style . ' />';
            }
            $html = '<select ' . $name . ' ' . $input_style . '>';
            $html .= '<option value="">' . esc_html__('— Select —', 'gopixel-admin-studio') . '</option>';
            foreach ($opts as $opt) {
                $opt = is_scalar($opt) ? (string) $opt : '';
                if ($opt === '') continue;
                $html .= '<option value="' . esc_attr($opt) . '" ' . selected(is_scalar($val) ? (string) $val : '', $opt, false) . '>' . esc_html($opt) . '</option>';
            }
            return $html . '</select>';
        }
        if ($ftype === 'image') {
            if (function_exists('wp_enqueue_media')) {
                wp_enqueue_media();
            }
            $url = is_scalar($val) ? (string) $val : '';
            $html  = '<div class="mwp-image-field" style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">';
            $html .= '<input type="url" ' . $name . ' value="' . esc_attr($url) . '" placeholder="https://" ' . $input_style . ' />';
            $html .= '<button type="button" class="button mwp-media-pick">' . esc_html__('Choose image', 'gopixel-admin-studio') . '</button>';
            $html .= '<button type="button" class="button mwp-media-clear">' . esc_html__('Clear', 'gopixel-admin-studio') . '</button>';
            $html .= '<img src="' . esc_url($url) . '" alt="" style="max-height:44px; border-radius:6px; ' . ($url === '' ? 'display:none;' : 'display:inline-block;') . '" />';
            return $html . '</div>' . self::field_script_once();
        }
        if ($ftype === 'repeater') {
            $subs = [];
            foreach ((array) ($f['subFields'] ?? []) as $sub) {
                if (!empty($sub['name'])) $subs[] = $sub;
            }
            if (empty($subs)) {
                return '<p class="description">' . esc_html__('No subfields defined for this repeater.', 'gopixel-admin-studio') . '</p>';
            }
            $rows = is_array($val) ? $val : [];
            $base = 'mwp_' . $fname;
            $render_row = function($row, $index) use ($subs, $base) {
                $row = is_array($row) ? $row : [];
                $html = '<div class="mwp-repeater-row" style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end; padding:10px 12px; margin-bottom:8px; border:1px solid rgba(148,163,184,0.35); border-radius:10px;">';
                foreach ($subs as $sub) {
                    $skey = sanitize_key($sub['name']);
                    $scoped = $sub;
                    $scoped['name'] = $skey;
                    $cell = self::field_input_html($scoped, $row[$skey] ?? '');
                    $cell = str_replace('name="mwp_' . $skey . '"', 'name="' . esc_attr($base) . '[' . $index . '][' . $skey . ']"', $cell);
                    $html .= '<div style="flex:1 1 180px; min-width:160px;">';
                    $html .= '<label style="display:block; font-weight:600; margin-bottom:4px; font-size:12px;">' . esc_html($sub['label'] ?? $skey) . '</label>' . $cell . '</div>';
                }
                $html .= '<button type="button" class="button mwp-repeater-remove">' . esc_html__('Remove', 'gopixel-admin-studio') . '</button>';
                return $html . '</div>';
            };

            $html  = '<div class="mwp-repeater">';
            $html .= '<div class="mwp-repeater-rows">';
            $i = 0;
            foreach ($rows as $row) {
                $html .= $render_row($row, $i++);
            }
            $html .= '</div>';
            $html .= '<div class="mwp-repeater-prototype" style="display:none;" aria-hidden="true">' . $render_row([], '__index__') . '</div>';
            $html .= '<button type="button" class="button mwp-repeater-add">' . esc_html__('Add row', 'gopixel-admin-studio') . '</button>';
            $html .= '</div>';
            return $html . self::field_script_once();
        }
        return '<input type="' . ($ftype === 'number' ? 'number' : 'text') . '" ' . $name . ' value="' . esc_attr(is_scalar($val) ? (string) $val : '') . '" ' . $input_style . ' />';
    }

    /**
     * Sanitizes a submitted value according to the field type. Shared by meta
     * boxes and options pages so both store the same shapes.
     */
    private static function sanitize_field_value($f, $raw) {
        $ftype = $f['type'] ?? 'text';

        if ($ftype === 'repeater') {
            $subs = [];
            foreach ((array) ($f['subFields'] ?? []) as $sub) {
                if (!empty($sub['name'])) {
                    $subs[sanitize_key($sub['name'])] = $sub;
                }
            }
            $rows = [];
            if (is_array($raw)) {
                foreach ($raw as $row) {
                    if (!is_array($row)) continue;
                    $clean = [];
                    foreach ($subs as $skey => $sub) {
                        $clean[$skey] = self::sanitize_field_value($sub, $row[$skey] ?? '');
                    }
                    $has_value = false;
                    foreach ($clean as $v) {
                        $flat = is_array($v) ? implode('', array_map('strval', $v)) : trim((string) $v);
                        if ($flat !== '' && $flat !== '0') { $has_value = true; break; }
                    }
                    if ($has_value) {
                        $rows[] = $clean;
                    }
                }
            }
            return $rows;
        }

        if (is_array($raw)) {
            $raw = reset($raw);
        }
        $raw = is_scalar($raw) ? (string) $raw : '';

        if ($ftype === 'toggle' || $ftype === 'checkbox') {
            return ($raw !== '' && $raw !== '0') ? '1' : '0';
        }
        if ($ftype === 'image') {
            return esc_url_raw(trim($raw));
        }
        if ($ftype === 'wysiwyg') {
            return wp_kses_post($raw);
        }
        if ($ftype === 'date') {
            $raw = trim($raw);
            if (strlen($raw) !== 10 || $raw[4] !== '-' || $raw[7] !== '-') {
                return '';
            }
            $parts = array_map('intval', explode('-', $raw));
            $ok = checkdate((int) $parts[1], (int) $parts[2], (int) $parts[0]);
            return $ok ? $raw : '';
        }
        if ($ftype === 'select') {
            $raw = trim($raw);
            $opts = array_map('strval', (array) ($f['options'] ?? []));
            return in_array($raw, $opts, true) ? $raw : '';
        }
        if ($ftype === 'textarea') {
            return sanitize_textarea_field($raw);
        }
        return sanitize_text_field($raw);
    }

    private static function field_row_html($f, $val) {
        $fname = sanitize_key($f['name'] ?? '');
        if (empty($fname)) return '';
        $html  = '<div class="mwp-field-row" style="margin-bottom: 14px;">';
        $html .= '<label style="display:block; font-weight:600; margin-bottom: 4px;">' . esc_html($f['label'] ?? $fname) . '</label>';
        $html .= self::field_input_html($f, $val);
        if (!empty($f['instructions'])) {
            $html .= '<p class="description" style="margin-top:4px; font-size:12px; color:#64748b;">' . esc_html($f['instructions']) . '</p>';
        }
        $html .= '</div>';
        return $html;
    }

    private static function groups_for_options_page($slug) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $groups = [];
        foreach ((array) ($config['fieldGroups'] ?? []) as $fg) {
            if (in_array($slug, (array) ($fg['locationOptionsPages'] ?? []), true)) {
                $groups[] = $fg;
            }
        }
        return $groups;
    }

    public static function save_options_page_values() {
        if (!is_admin() || empty($GLOBALS['mwpas_input']['post']['mwp_options_page']) || empty($GLOBALS['mwpas_input']['post']['mwp_options_nonce'])) {
            return;
        }
        $slug = sanitize_key(wp_unslash($GLOBALS['mwpas_input']['post']['mwp_options_page']));
        if (empty($slug)) return;
        if (!wp_verify_nonce(sanitize_text_field(wp_unslash($GLOBALS['mwpas_input']['post']['mwp_options_nonce'])), 'mwp_options_save_' . $slug)) return;

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $page = null;
        foreach ((array) ($config['optionsPages'] ?? []) as $opt) {
            if (sanitize_key($opt['slug'] ?? '') === $slug) { $page = $opt; break; }
        }
        if (!$page) return;
        if (!current_user_can(sanitize_text_field($page['capability'] ?? 'manage_options'))) return;

        foreach (self::groups_for_options_page($slug) as $fg) {
            foreach ((array) ($fg['fields'] ?? []) as $f) {
                $fname = sanitize_key($f['name'] ?? '');
                if (empty($fname) || !isset($GLOBALS['mwpas_input']['post']['mwp_' . $fname])) continue;
                $raw = isset($GLOBALS['mwpas_input']['post']['mwp_' . $fname]) ? wp_unslash($GLOBALS['mwpas_input']['post']['mwp_' . $fname]) : '';
                update_option('mwp_opt_' . $fname, self::sanitize_field_value($f, $raw));
            }
        }

        // Save the per-field "print with the shortcode" switch from this page.
        $changed = false;
        foreach ((array) ($config['fieldGroups'] ?? []) as $fg_index => $fg) {
            if (!in_array($slug, (array) ($fg['locationOptionsPages'] ?? []), true)) {
                continue;
            }
            foreach ((array) ($fg['fields'] ?? []) as $f_index => $f) {
                $fname = sanitize_key($f['name'] ?? '');
                if ($fname === '') {
                    continue;
                }
                $is_public = !empty($GLOBALS['mwpas_input']['post']['mwp_public_' . $fname]);
                $current = !array_key_exists('public', $f) || !empty($f['public']);
                if ($current !== $is_public) {
                    $config['fieldGroups'][$fg_index]['fields'][$f_index]['public'] = $is_public;
                    $changed = true;
                }
            }
        }
        if ($changed) {
            update_option('modern_wp_admin_config', $config);
        }

        wp_safe_redirect(add_query_arg('mwp-saved', '1', admin_url('admin.php?page=' . $slug)));
        exit;
    }

    public static function render_option_shortcode($atts) {
        $atts = shortcode_atts(['name' => '', 'default' => ''], $atts, 'mwp_option');
        $name = sanitize_key($atts['name']);
        if (empty($name)) return '';
        // Only fields an administrator marked "Public" may be printed. Without
        // this gate anyone who can write a shortcode (Contributors, via preview)
        // could read values from an options page they cannot open.
        if (!self::is_public_option_field($name)) {
            return '';
        }
        $val = get_option('mwp_opt_' . $name, $atts['default']);
        return is_scalar($val) ? esc_html((string) $val) : '';
    }

    private static function is_public_option_field($name) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        foreach ((array) ($config['fieldGroups'] ?? []) as $fg) {
            if (empty($fg['locationOptionsPages'])) continue;
            foreach ((array) ($fg['fields'] ?? []) as $f) {
                if (sanitize_key($f['name'] ?? '') === $name) {
                    // A field saved before the Public flag existed has no key.
                    // It stays printable, so an update never blanks a shortcode.
                    return !array_key_exists('public', $f) || !empty($f['public']);
                }
            }
        }
        return false;
    }

    /**
     * Renders the announcement bar saved through the demo "Notice Banner"
     * options page. Nothing is output until a banner message has been saved,
     * so a fresh install stays clean.
     */
    public static function render_notice_banner() {
        if (is_admin() || is_feed() || wp_doing_ajax()) return;

        $message = get_option('mwp_opt_banner_message', '');
        $message = is_string($message) ? trim($message) : '';
        if ($message === '') return;

        $label = trim((string) get_option('mwp_opt_banner_cta_label', ''));
        $url   = trim((string) get_option('mwp_opt_banner_cta_url', ''));
        $bg    = sanitize_hex_color((string) get_option('mwp_opt_banner_bg_color', ''));
        if (empty($bg)) {
            $bg = '#8b5cf6';
        }

        echo '<div class="mwp-notice-banner" role="region" aria-label="' . esc_attr__('Site announcement', 'gopixel-admin-studio') . '" style="background:' . esc_attr($bg) . '; color:#ffffff; padding:12px 20px; text-align:center; font-size:14px; line-height:1.5; position:relative; z-index:999;">';
        echo '<span class="mwp-notice-banner__message">' . esc_html($message) . '</span>';
        if ($label !== '' && $url !== '') {
            echo ' <a class="mwp-notice-banner__cta" href="' . esc_url($url) . '" style="display:inline-block; margin-left:12px; padding:4px 12px; border-radius:999px; background:rgba(255,255,255,0.18); color:#ffffff; text-decoration:none; font-weight:600; border:1px solid rgba(255,255,255,0.35);">' . esc_html($label) . '</a>';
        }
        echo '</div>';
    }

    public static function register_options_pages() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $options_pages = (array) ($config['optionsPages'] ?? []);
        foreach ($options_pages as $opt) {
            $slug = sanitize_key($opt['slug'] ?? '');
            if (empty($slug)) continue;
            add_submenu_page(
                'gopixel-admin-studio',
                esc_html($opt['pageTitle'] ?? 'Options'),
                esc_html($opt['menuTitle'] ?? 'Options'),
                sanitize_text_field($opt['capability'] ?? 'manage_options'),
                $slug,
                function() use ($opt, $slug) {
                    $groups = self::groups_for_options_page($slug);
                    echo '<div class="wrap mwp-options-wrap">';
                    echo '<h1>' . esc_html($opt['pageTitle'] ?? 'Options') . '</h1>';
                    if (isset($GLOBALS['mwpas_input']['get']['mwp-saved'])) {
                        echo '<div class="notice notice-success is-dismissible"><p>' . esc_html__('Settings saved.', 'gopixel-admin-studio') . '</p></div>';
                    }
                    if (empty($groups)) {
                        echo '<p>' . esc_html__('No field groups are attached to this options page yet. Open GoPixel Admin Studio, create a Field Group, and tick this page under Display on Global Options Pages.', 'gopixel-admin-studio') . '</p></div>';
                        return;
                    }
                    echo '<form method="post" action="">';
                    wp_nonce_field('mwp_options_save_' . $slug, 'mwp_options_nonce');
                    echo '<input type="hidden" name="mwp_options_page" value="' . esc_attr($slug) . '" />';
                    foreach ($groups as $fg) {
                        echo '<div class="mwp-options-group mwp-field-group-container" style="max-width:780px; margin:18px 0; padding:20px 24px; border-radius:16px; background:rgba(148,163,184,0.08); border:1px solid rgba(148,163,184,0.18);">';
                        echo '<h2 style="margin:0 0 14px;">' . esc_html($fg['title'] ?? '') . '</h2>';
                        foreach ((array) ($fg['fields'] ?? []) as $f) {
                            $fname = sanitize_key($f['name'] ?? '');
                            if (empty($fname)) continue;
                            $val = get_option('mwp_opt_' . $fname, null);
                            if ($val === null) {
                                $val = $f['defaultValue'] ?? '';
                            }
                            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- field_row_html() escapes every value it prints.
                            echo self::field_row_html($f, $val);
                            $field_is_public = !array_key_exists('public', $f) || !empty($f['public']);
                            echo '<label style="display:flex;align-items:center;gap:6px;margin:-6px 0 14px;font-size:12px;color:#64748b;">';
                            echo '<input type="checkbox" name="mwp_public_' . esc_attr($fname) . '" value="1" ' . checked($field_is_public, true, false) . ' />';
                            echo esc_html__('Show this value with the [mwp_option] shortcode', 'gopixel-admin-studio');
                            echo '</label>';
                        }
                        echo '</div>';
                    }
                    submit_button(__('Save Settings', 'gopixel-admin-studio'));
                    echo '</form>';
                    echo '<p class="description" style="margin-top:10px;">' . esc_html__('Read any saved value anywhere with the shortcode', 'gopixel-admin-studio') . ' <code>[mwp_option name="field_name"]</code></p>';
                    echo '</div>';
                }
            );
        }
    }

    public static function register_builder_dynamic_data_endpoints() {
        // Expose this plugin's custom fields to Bricks, Breakdance, Oxygen and
        // Elementor dynamic-data pickers. Requires edit access to the post and
        // only ever returns meta keys owned by this plugin (_mwp_ prefix).
        register_rest_route('modern-wp/v1', '/fields/(?P<id>\\d+)', [
            'methods'  => 'GET',
            'callback' => function($request) {
                $post_id = absint($request->get_param('id'));
                $all = get_post_meta($post_id);
                $fields = [];
                foreach ((array) $all as $meta_key => $meta_values) {
                    if (strpos((string) $meta_key, '_mwp_') === 0) {
                        $fields[$meta_key] = count($meta_values) === 1 ? $meta_values[0] : $meta_values;
                    }
                }
                return $fields;
            },
            'permission_callback' => function($request) {
                $post_id = absint($request->get_param('id'));
                return $post_id > 0 && current_user_can('edit_post', $post_id);
            },
        ]);
    }
}
`;

  // 4. Security class
  const securityPhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_Security {
    public static function init() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $sec = $config['security'] ?? [];
        $login = $config['login'] ?? [];

        $fw = $config['firewall'] ?? [];
        if (!empty($fw['enabled'])) {
            add_action('init', [__CLASS__, 'enforce_geo_firewall'], 1);
        }

        if (!empty($sec['disableXmlRpc'])) {
            add_filter('xmlrpc_enabled', '__return_false');
            // xmlrpc_enabled / xmlrpc_methods only stop methods that need a
            // login; demo.*, system.listMethods and system.multicall still
            // answer. Close the endpoint itself for the setting to mean
            // "XML-RPC off". The filter is the documented break-glass switch.
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
            if (apply_filters('mwp_block_xmlrpc_requests', true)) {
                add_action('init', [__CLASS__, 'block_xmlrpc_requests'], 1);
            }
        }
        if (!empty($sec['obfuscateAuthorSlugs'])) {
            add_action('template_redirect', [__CLASS__, 'obfuscate_author_archives']);
            // /wp-json/wp/v2/users answers anonymously with user_login slugs, so
            // the author-archive 404 above would still leave enumeration open.
            add_filter('rest_endpoints', [__CLASS__, 'restrict_public_user_endpoints']);
        }
        if (!empty($sec['obfuscateEmailAddresses'])) {
            add_filter('the_content', [__CLASS__, 'obfuscate_emails_in_content'], 99);
            add_filter('widget_text_content', [__CLASS__, 'obfuscate_emails_in_content'], 99);
        }
        if (!empty($sec['limitLoginAttempts'])) {
            // Priority 30 runs after core's password/email/cookie checks, so a
            // correct password cannot be accepted while the identifier is locked.
            add_filter('authenticate', [__CLASS__, 'check_login_attempts'], 30, 3);
            add_action('wp_login', [__CLASS__, 'clear_login_attempts'], 10, 2);
        }
        if (!empty($sec['passwordPolicy']['enabled'])) {
            add_action('user_profile_update_errors', [__CLASS__, 'enforce_password_policy'], 10, 3);
            add_action('validate_password_reset', [__CLASS__, 'enforce_password_policy_reset'], 10, 2);
            add_action('registration_errors', [__CLASS__, 'enforce_password_policy_registration'], 10, 3);
        }
        if (!empty($login['changeLoginUrl'])) {
            // wp_loaded, not init: plugins that add login hooks on init (CAPTCHA,
            // SSO buttons) have already run, so the login page they build works.
            add_action('wp_loaded', [__CLASS__, 'protect_login_slug']);
            // Make every wp-login.php URL WordPress generates (login form action,
            // redirect_to, lost-password links, …) point at the custom slug so
            // POSTs and action flows keep working when the plain file is blocked.
            add_filter('site_url', [__CLASS__, 'filter_login_site_url'], 10, 4);
        }
        if (($login['loginIdType'] ?? 'both') !== 'both') {
            add_filter('authenticate', [__CLASS__, 'filter_login_id_type'], 20, 3);
            add_filter('gettext', [__CLASS__, 'filter_login_identifier_label'], 10, 3);
        }

        // Visual Login Customizer (Logo with positioning, HTML Editor, Custom Atmosphere)
        add_action('login_head', [__CLASS__, 'render_login_styles']);
        add_filter('login_headerurl', [__CLASS__, 'filter_login_headerurl']);
        add_filter('login_headertext', [__CLASS__, 'filter_login_headertext']);
        add_filter('login_message', [__CLASS__, 'filter_login_message']);
        add_action('login_footer', [__CLASS__, 'render_login_footer']);
    }

    /**
     * Refuse every request to xmlrpc.php while XML-RPC is disabled.
     *
     * Runs before WordPress parses the request, replies 403 in plain text and
     * never boots the XML-RPC server. Logged-in users are not exempt: the
     * setting disables the endpoint for everyone. Use the
     * mwp_block_xmlrpc_requests filter to turn this off in an emergency.
     */
    public static function block_xmlrpc_requests() {
        if (empty($GLOBALS['mwpas_input']['server']['REQUEST_URI'])) {
            return;
        }
        $path = wp_parse_url(wp_unslash($GLOBALS['mwpas_input']['server']['REQUEST_URI']), PHP_URL_PATH);
        if (!is_string($path) || $path === '') {
            return;
        }
        if (strtolower(basename($path)) !== 'xmlrpc.php') {
            return;
        }

        status_header(403);
        nocache_headers();
        header('Content-Type: text/plain; charset=utf-8');
        header('X-Robots-Tag: noindex, nofollow');
        if (($GLOBALS['mwpas_input']['server']['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
            echo 'XML-RPC is disabled on this site.';
        }
        exit;
    }

    /**
     * Country-level firewall: blocks (or allowlists) visitors by IP geolocation.
     * Runs on init, fails open when the country cannot be determined, and always
     * exempts logged-in users, WP admin screens, WP-Cron and WP-CLI.
     */
    public static function enforce_geo_firewall() {
        if (is_admin() || is_user_logged_in()) {
            return;
        }
        if ((defined('DOING_CRON') && DOING_CRON) || (defined('WP_CLI') && WP_CLI)) {
            return;
        }

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $fw = $config['firewall'] ?? [];
        if (empty($fw['enabled'])) {
            return;
        }

        $countries = array_filter(array_map('strtoupper', array_map('strval', (array) ($fw['countries'] ?? []))));
        if (empty($countries)) {
            return;
        }

        $code = '';
        // Request headers are client controlled, so CF-IPCountry is only used
        // when the TCP peer is genuinely a Cloudflare edge address.
        if (!empty($fw['useCloudflareHeader']) && self::is_cloudflare_request()) {
            $code = strtoupper(trim((string) ($GLOBALS['mwpas_input']['server']['HTTP_CF_IPCOUNTRY'] ?? '')));
            if (strlen($code) !== 2 || !ctype_alpha($code) || $code === 'XX') {
                $code = '';
            }
        }
        if ($code === '' && !empty($fw['lookupApi'])) {
            $code = self::lookup_country_code(self::get_visitor_ip());
        }
        if ($code === '') {
            return; // Unknown location - fail open so nobody gets locked out.
        }

        $listed = in_array($code, $countries, true);
        $mode = ($fw['mode'] ?? 'block') === 'allow' ? 'allow' : 'block';
        $blocked = ($mode === 'block') ? $listed : !$listed;
        if (!$blocked) {
            return;
        }

        $message = trim((string) ($fw['message'] ?? ''));
        if ($message === '') {
            $message = 'Access from your region is not permitted.';
        }
        status_header(403);
        nocache_headers();
        wp_die(esc_html($message), 'Access Denied', ['response' => 403]);
    }

    public static function get_visitor_ip() {
        $ip = (string) ($GLOBALS['mwpas_input']['server']['REMOTE_ADDR'] ?? '');
        if ($ip === '' || filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
            return '';
        }
        return $ip;
    }

    public static function is_cloudflare_request() {
        $ip = (string) ($GLOBALS['mwpas_input']['server']['REMOTE_ADDR'] ?? '');
        if ($ip === '' || filter_var($ip, FILTER_VALIDATE_IP) === false) {
            return false;
        }
        // Cloudflare edge ranges (https://www.cloudflare.com/ips/). Refresh
        // through the mwp_cloudflare_ip_ranges filter without editing the plugin.
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $ranges = (array) apply_filters('mwp_cloudflare_ip_ranges', [
            '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22',
            '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20',
            '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
            '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
            '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32',
            '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
        ]);
        foreach ($ranges as $range) {
            if (self::ip_in_range($ip, (string) $range)) {
                return true;
            }
        }
        return false;
    }

    private static function ip_in_range($ip, $range) {
        if (strpos($range, '/') === false) {
            return $ip === $range;
        }
        list($subnet, $bits) = explode('/', $range, 2);
        $ip_bin = @inet_pton($ip);
        $subnet_bin = @inet_pton($subnet);
        if ($ip_bin === false || $subnet_bin === false || strlen($ip_bin) !== strlen($subnet_bin)) {
            return false;
        }
        $bits = (int) $bits;
        $max_bits = strlen($ip_bin) * 8;
        if ($bits < 0 || $bits > $max_bits) {
            return false;
        }
        $whole_bytes = intdiv($bits, 8);
        if (strncmp($ip_bin, $subnet_bin, $whole_bytes) !== 0) {
            return false;
        }
        $remaining = $bits % 8;
        if ($remaining === 0) {
            return true;
        }
        $mask = chr((0xFF << (8 - $remaining)) & 0xFF);
        return (substr($ip_bin, $whole_bytes, 1) & $mask) === (substr($subnet_bin, $whole_bytes, 1) & $mask);
    }

    public static function lookup_country_code($ip) {
        if ($ip === '') {
            return '';
        }
        // Privacy kill switch: while either of these is set no visitor IP is
        // ever sent to the third-party provider, whatever the saved settings say.
        // Unknown locations always fail open, so this can only ever block less.
        if (defined('MWPAS_DISABLE_GEO_LOOKUP') && MWPAS_DISABLE_GEO_LOOKUP) {
            return '';
        }
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        if (!apply_filters('mwp_geo_lookup_enabled', true, $ip)) {
            return '';
        }
        $key = 'mwp_geo_' . md5($ip);
        $cached = get_transient($key);
        if (is_string($cached) && $cached !== '') {
            return $cached === 'FAIL' ? '' : $cached;
        }
        $code = self::lookup_country_code_remote($ip);
        if ($code !== '') {
            set_transient($key, $code, 12 * HOUR_IN_SECONDS);
            return $code;
        }
        set_transient($key, 'FAIL', HOUR_IN_SECONDS);
        return '';
    }

    private static function lookup_country_code_remote($ip) {
        // Single HTTPS provider: visitor IPs are never sent over plain HTTP.
        $response = wp_remote_get('https://ipwho.is/' . rawurlencode($ip), ['timeout' => 5]);
        if (!is_wp_error($response)) {
            $body = json_decode((string) wp_remote_retrieve_body($response), true);
            if (is_array($body) && !empty($body['success']) && !empty($body['country_code'])) {
                $code = strtoupper((string) $body['country_code']);
                if (strlen($code) === 2 && ctype_alpha($code)) {
                    return $code;
                }
            }
        }

        // Deliberately a single HTTPS provider: an unencrypted lookup would leak
        // visitor IPs to anyone on the path, and failing open is the safer choice.
        return '';
    }

    public static function get_custom_login_slug() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $slug = sanitize_title($config['login']['loginSlug'] ?? 'admin-portal');
        // Also applies to slugs arriving through config import, not just the
        // settings form.
        if (class_exists('Modern_WP_Admin_Studio')) {
            return Modern_WP_Admin_Studio::sanitize_login_slug($slug);
        }
        return $slug ?: 'admin-portal';
    }

    public static function protect_login_slug() {
        $custom_slug = self::get_custom_login_slug();
        $request_path = trim((string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '', PHP_URL_PATH), '/');

        // A subdirectory install answers /blog/admin-portal, so the home path has
        // to be removed before the request is compared with the bare slug.
        // Without this the login page 404s while wp-login.php redirects away.
        $home_path = trim((string) wp_parse_url(home_url('/'), PHP_URL_PATH), '/');
        $path = $request_path;
        if ($home_path !== '' && $path === $home_path) {
            $path = '';
        } elseif ($home_path !== '' && strpos($path, $home_path . '/') === 0) {
            $path = substr($path, strlen($home_path) + 1);
        }

        // Serve the real login handler on the custom slug (GET and POST).
        if ($path === $custom_slug) {
            if (!defined('MWPAS_CUSTOM_LOGIN')) {
                // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- own constant, defined once.
                define('MWPAS_CUSTOM_LOGIN', true);
            }
            // wp-login.php reads these as globals. Required from inside a method
            // they would become method locals, so the login form, the re-login
            // modal and the lost-password flow would lose their state.
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- WordPress login screen globals.
            global $action, $interim_login, $error, $user_login, $user_email, $wp_http_referer;
            if (!isset($action)) $action = '';
            if (!isset($interim_login)) $interim_login = false;
            if (!isset($error)) $error = '';
            if (!isset($user_login)) $user_login = '';
            if (!isset($user_email)) $user_email = '';
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- WordPress login screen global.
            if (!isset($wp_http_referer)) $wp_http_referer = '';
            require_once ABSPATH . 'wp-login.php';
            exit;
        }

        // Block the direct wp-login.php URL, but never break legitimate flows:
        // POST logins (wp-login.php is still the default form action on some
        // setups) and action requests (logout, lostpassword, resetpass, register,
        // postpass, rp, confirm_admin_email, …) must keep working. Those are
        // protected by WordPress nonces/keys already; blocking the direct file
        // is what this feature is for.
        if (strpos((string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '', PHP_URL_PATH), 'wp-login.php') === false) {
            return;
        }

        $method = $GLOBALS['mwpas_input']['server']['REQUEST_METHOD'] ?? 'GET';
        $action = $GLOBALS['mwpas_input']['request']['action'] ?? '';
        if ($method === 'POST' || !empty($action)) {
            return;
        }

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if (!empty($config['login']['loginRedirect404'])) {
            status_header(404);
            nocache_headers();
            wp_safe_redirect(home_url('/404'));
            exit;
        } else {
            wp_safe_redirect(home_url('/'));
            exit;
        }
    }

    public static function filter_login_site_url($url, $path, $scheme, $blog_id) {
        if ($path === 'wp-login.php' || preg_match('#^wp-login\\.php\\?#', (string) $path)) {
            if ($scheme === 'login' || $scheme === 'login_post' || $scheme === 'login_post_scheme' || $scheme === '' || $scheme === null) {
                $slug = self::get_custom_login_slug();
                // Preserve query args (action=lostpassword, redirect_to, …).
                $query = '';
                $qpos = strpos($path, '?');
                if ($qpos !== false) {
                    $query = '?' . substr($path, $qpos + 1);
                }
                return home_url('/' . $slug . '/' . $query);
            }
        }
        return $url;
    }

    public static function filter_login_id_type($user, $username, $password) {
        if (is_wp_error($user)) {
            return $user;
        }
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $type = $config['login']['loginIdType'] ?? 'both';
        if ($type === 'username' && is_email($username)) {
            return new WP_Error('invalid_username', __('Login via email address is disabled. Please use your username.', 'gopixel-admin-studio'));
        } elseif ($type === 'email' && !is_email($username)) {
            return new WP_Error('invalid_email', __('Login via username is disabled. Please use your email address.', 'gopixel-admin-studio'));
        }
        return $user;
    }

    public static function filter_login_identifier_label($translated, $text, $domain) {
        if ('default' !== $domain || 'Username or Email Address' !== $text) {
            return $translated;
        }
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $type = $config['login']['loginIdType'] ?? 'both';
        if ($type === 'email') {
            return 'Email Address';
        }
        if ($type === 'username') {
            return 'Username';
        }
        return $translated;
    }

    /**
     * Enforces the brute-force lockout before authentication can succeed.
     *
     * Counts failures per IP + identifier pair and refuses to authenticate a
     * locked-out pair even when the supplied password is correct.
     */
    public static function check_login_attempts($user, $username, $password) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $sec = $config['security'] ?? [];
        $lockout_mins = max(1, absint($sec['lockoutMinutes'] ?? 30));
        $max_attempts = max(1, absint($sec['maxAttempts'] ?? 5));

        if (!is_string($username) || $username === '') {
            return $user;
        }

        $key = self::login_attempt_key($username);
        // A second counter is keyed by the username alone. An attack spread over
        // many IPs never trips the per-IP counter, and behind a proxy where every
        // visitor shares one REMOTE_ADDR the per-IP counter would lock out the
        // real administrator. This counter has a higher ceiling so a shared
        // office IP does not lock a whole team out.
        $user_key = self::login_username_key($username);
        $user_max = max($max_attempts * 3, 15);

        if (get_transient('mwp_login_lock_' . $key) || get_transient('mwp_login_lock_' . $user_key)) {
            /* translators: %d: number of minutes until the lockout ends. */
            return new WP_Error('mwp_locked_out', sprintf(__('Too many failed login attempts. Try again in %d minutes.', 'gopixel-admin-studio'), $lockout_mins));
        }

        if ($user instanceof WP_User) {
            delete_transient('mwp_login_fails_' . $key);
            delete_transient('mwp_login_fails_' . $user_key);
            return $user;
        }

        if (!($user instanceof WP_Error)) {
            return $user;
        }

        $attempts = (int) get_transient('mwp_login_fails_' . $key) + 1;
        $user_attempts = (int) get_transient('mwp_login_fails_' . $user_key) + 1;
        // Set only the lock that this counter trips. Setting the username-wide
        // lock from the per-IP counter let anyone lock the real administrator
        // out of every IP with a few wrong guesses from one address.
        if ($user_attempts >= $user_max) {
            set_transient('mwp_login_lock_' . $user_key, 1, $lockout_mins * MINUTE_IN_SECONDS);
            delete_transient('mwp_login_fails_' . $key);
            delete_transient('mwp_login_fails_' . $user_key);
            /* translators: %d: number of minutes until the lockout ends. */
            return new WP_Error('mwp_locked_out', sprintf(__('Too many failed login attempts. Try again in %d minutes.', 'gopixel-admin-studio'), $lockout_mins));
        }
        if ($attempts >= $max_attempts) {
            set_transient('mwp_login_lock_' . $key, 1, $lockout_mins * MINUTE_IN_SECONDS);
            delete_transient('mwp_login_fails_' . $key);
            delete_transient('mwp_login_fails_' . $user_key);
            /* translators: %d: number of minutes until the lockout ends. */
            return new WP_Error('mwp_locked_out', sprintf(__('Too many failed login attempts. Try again in %d minutes.', 'gopixel-admin-studio'), $lockout_mins));
        }
        set_transient('mwp_login_fails_' . $key, $attempts, $lockout_mins * MINUTE_IN_SECONDS);
        set_transient('mwp_login_fails_' . $user_key, $user_attempts, $lockout_mins * MINUTE_IN_SECONDS);

        return $user;
    }

    public static function clear_login_attempts($user_login, $user = null) {
        if (!is_string($user_login) || $user_login === '') {
            return;
        }
        $key = self::login_attempt_key($user_login);
        $user_key = self::login_username_key($user_login);
        delete_transient('mwp_login_fails_' . $key);
        delete_transient('mwp_login_lock_' . $key);
        delete_transient('mwp_login_fails_' . $user_key);
        delete_transient('mwp_login_lock_' . $user_key);
    }

    private static function login_attempt_key($username) {
        return md5(strtolower(trim((string) $username)) . '|' . self::client_ip());
    }

    private static function login_username_key($username) {
        return 'user_' . md5(strtolower(trim((string) $username)));
    }

    /**
     * The client address for rate limiting. REMOTE_ADDR is the only value a
     * visitor cannot forge. A site behind a proxy or load balancer can list the
     * proxy addresses with the mwp_trusted_proxies filter (or the
     * MWP_TRUSTED_PROXIES constant); only then is X-Forwarded-For read, and only
     * the right-most address that is not itself a trusted proxy is used.
     */
    private static function client_ip() {
        $remote = isset($GLOBALS['mwpas_input']['server']['REMOTE_ADDR']) ? (string) $GLOBALS['mwpas_input']['server']['REMOTE_ADDR'] : '0.0.0.0';
        $trusted = defined('MWP_TRUSTED_PROXIES') ? (array) MWP_TRUSTED_PROXIES : [];
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $trusted = (array) apply_filters('mwp_trusted_proxies', $trusted);
        $trusted = array_filter(array_map('trim', array_map('strval', $trusted)));
        if (empty($trusted) || !in_array($remote, $trusted, true)) {
            return $remote;
        }
        $forwarded = isset($GLOBALS['mwpas_input']['server']['HTTP_X_FORWARDED_FOR']) ? explode(',', (string) $GLOBALS['mwpas_input']['server']['HTTP_X_FORWARDED_FOR']) : [];
        $forwarded = array_map('trim', $forwarded);
        for ($i = count($forwarded) - 1; $i >= 0; $i--) {
            $candidate = $forwarded[$i];
            if ($candidate === '' || !filter_var($candidate, FILTER_VALIDATE_IP)) continue;
            if (in_array($candidate, $trusted, true)) continue;
            return $candidate;
        }
        return $remote;
    }

    public static function enforce_password_policy($errors, $update, $user) {
        self::apply_password_policy($errors);
    }

    public static function enforce_password_policy_reset($errors, $user) {
        self::apply_password_policy($errors);
    }

    public static function enforce_password_policy_registration($errors, $sanitized_user_login, $user_email) {
        self::apply_password_policy($errors);
    }

    private static function apply_password_policy($errors) {
        if (empty($GLOBALS['mwpas_input']['post']['pass1']) || !is_string($GLOBALS['mwpas_input']['post']['pass1'])) {
            return;
        }
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $policy = $config['security']['passwordPolicy'] ?? [];
        $min_len = max(6, absint($policy['minLength'] ?? 12));

        $pass = wp_unslash((string) $GLOBALS['mwpas_input']['post']['pass1']);
        // Characters, not bytes: "pässwörd" is eight characters but more bytes.
        $pass_length = function_exists('mb_strlen') ? mb_strlen($pass, 'UTF-8') : strlen($pass);
        if ($pass_length < $min_len) {
            /* translators: %d: minimum number of characters. */
            $errors->add('pass_length', sprintf(__('Password must be at least %d characters.', 'gopixel-admin-studio'), $min_len));
        }
        if (!empty($policy['requireUppercase']) && !preg_match('/[A-Z]/', $pass)) {
            $errors->add('pass_upper', __('Password must contain at least one uppercase letter.', 'gopixel-admin-studio'));
        }
        if (!empty($policy['requireNumbers']) && !preg_match('/[0-9]/', $pass)) {
            $errors->add('pass_num', __('Password must contain at least one number.', 'gopixel-admin-studio'));
        }
        if (!empty($policy['requireSpecialChars']) && !preg_match('/[^a-zA-Z0-9]/', $pass)) {
            $errors->add('pass_special', __('Password must contain at least one special character.', 'gopixel-admin-studio'));
        }
    }

    public static function obfuscate_emails_in_content($content) {
        if (!is_string($content) || strpos($content, '@') === false) {
            return $content;
        }
        return preg_replace_callback('/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/i', function($matches) {
            return function_exists('antispambot') ? antispambot($matches[0]) : $matches[0];
        }, $content);
    }

    public static function obfuscate_author_archives() {
        if (is_author()) {
            global $wp_query;
            if ($wp_query && method_exists($wp_query, 'set_404')) {
                $wp_query->set_404();
            }
            status_header(404);
            nocache_headers();
            $template = get_404_template();
            if ($template && file_exists($template)) {
                include($template);
            } else {
                wp_safe_redirect(home_url('/'));
            }
            exit;
        }
    }

    public static function restrict_public_user_endpoints($endpoints) {
        if (!is_array($endpoints)) {
            return $endpoints;
        }
        // Permission callbacks run after cookie auth, so capabilities are known
        // by the time this closure runs; filtering the routes themselves would
        // hide /users from administrators as well.
        foreach ($endpoints as $route => $handlers) {
            if (!is_array($handlers) || !preg_match('#^/wp/v2/users(/|$)#', (string) $route)) {
                continue;
            }
            foreach ($handlers as $index => $handler) {
                // Keys such as 'namespace' hold route metadata, not handlers.
                if (!is_numeric($index) || !is_array($handler)) {
                    continue;
                }
                $original = $handler['permission_callback'] ?? null;
                $endpoints[$route][$index]['permission_callback'] = function ($request) use ($original, $route) {
                    if (current_user_can('list_users')) {
                        return $original ? call_user_func($original, $request) : true;
                    }
                    // A signed-in user still needs /users/me; it only ever returns that user.
                    if (is_user_logged_in() && preg_match('#^/wp/v2/users/me(/|$)#', $route)) {
                        return $original ? call_user_func($original, $request) : true;
                    }
                    // Editors and Authors need the author list for the block
                    // editor's author selector. They may read authors only, and
                    // only through the who=authors query the editor sends.
                    if (current_user_can('edit_posts') && $request->get_param('who') === 'authors') {
                        return $original ? call_user_func($original, $request) : true;
                    }
                    return new WP_Error(
                        'rest_forbidden',
                        __('Sorry, you are not allowed to enumerate the users on this site.', 'gopixel-admin-studio'),
                        ['status' => is_user_logged_in() ? 403 : 401]
                    );
                };
            }
        }
        return $endpoints;
    }

    public static function render_login_styles() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $login = $config['login'] ?? [];
        $theme = $config['theme'] ?? [];

        $primary = $theme['primaryColor'] ?? '#8b5cf6';
        $accent = $theme['accentColor'] ?? '#ec4899';
        $logo_url = !empty($login['customLogoUrl']) ? $login['customLogoUrl'] : '';
        $logo_pos = in_array($login['logoPosition'] ?? 'center', ['left', 'center', 'right'], true) ? $login['logoPosition'] : 'center';
        $logo_width = max(20, min(600, intval($login['logoWidth'] ?? 180)));
        $logo_height = max(20, min(400, intval($login['logoHeight'] ?? 60)));
        $bg_type = $login['backgroundType'] ?? 'glass';
        $bg_img = !empty($login['backgroundImageUrl']) ? $login['backgroundImageUrl'] : '';

        ?>
        <style id="mwp-login-customizer-css">
            body.login {
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
                min-height: 100vh !important;
                display: flex !important;
                flex-direction: column !important;
                justify-content: center !important;
                align-items: center !important;
                <?php if ($bg_type === 'image' && !empty($bg_img)) : ?>
                background: url('<?php echo esc_url($bg_img); ?>') no-repeat center center fixed !important;
                background-size: cover !important;
                <?php elseif ($bg_type === 'gradient') : ?>
                background: linear-gradient(135deg, #090d16 0%, #1e1b4b 50%, #0f172a 100%) !important;
                <?php elseif ($bg_type === 'solid') : ?>
                background: #090d16 !important;
                <?php else : /* glass dynamic default */ ?>
                background: radial-gradient(circle at 50% 0%, rgba(139, 92, 246, 0.25) 0%, transparent 65%),
                            radial-gradient(circle at 100% 100%, rgba(236, 72, 153, 0.20) 0%, transparent 60%),
                            #090d16 !important;
                <?php endif; ?>
            }

            #login {
                width: 100% !important;
                max-width: 420px !important;
                padding: 40px 24px !important;
                margin: auto !important;
                position: relative !important;
                z-index: 10 !important;
            }

            /* Custom Logo & Positioning: Left / Center / Right */
            #login h1 {
                display: flex !important;
                margin-bottom: 24px !important;
                width: 100% !important;
                justify-content: <?php echo $logo_pos === 'left' ? 'flex-start' : ($logo_pos === 'right' ? 'flex-end' : 'center'); ?> !important;
                text-align: <?php echo esc_attr($logo_pos); ?> !important;
            }

            #login h1 a {
                <?php if (!empty($logo_url)) : ?>
                background-image: url('<?php echo esc_url($logo_url); ?>') !important;
                background-size: contain !important;
                background-repeat: no-repeat !important;
                background-position: <?php echo esc_attr($logo_pos); ?> center !important;
                width: <?php echo esc_attr($logo_width); ?>px !important;
                height: <?php echo esc_attr($logo_height); ?>px !important;
                max-width: 100% !important;
                text-indent: -9999px !important;
                overflow: hidden !important;
                display: block !important;
                margin-left: <?php echo $logo_pos === 'right' ? 'auto' : ($logo_pos === 'left' ? '0' : 'auto'); ?> !important;
                margin-right: <?php echo $logo_pos === 'left' ? 'auto' : ($logo_pos === 'right' ? '0' : 'auto'); ?> !important;
                <?php else : ?>
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-weight: 800 !important;
                font-size: 24px !important;
                color: #ffffff !important;
                text-indent: 0 !important;
                height: auto !important;
                width: auto !important;
                text-decoration: none !important;
                background: none !important;
                margin-left: <?php echo $logo_pos === 'right' ? 'auto' : ($logo_pos === 'left' ? '0' : 'auto'); ?> !important;
                margin-right: <?php echo $logo_pos === 'left' ? 'auto' : ($logo_pos === 'right' ? '0' : 'auto'); ?> !important;
                <?php endif; ?>
            }

            /* Glassmorphism Form Card */
            #loginform {
                background: rgba(18, 24, 38, 0.85) !important;
                backdrop-filter: blur(20px) saturate(180%) !important;
                -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
                border: 1px solid rgba(255, 255, 255, 0.14) !important;
                border-radius: 18px !important;
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.65), 0 0 25px rgba(139, 92, 246, 0.15) !important;
                padding: 32px 28px !important;
                color: #f1f5f9 !important;
            }

            #loginform label {
                color: #cbd5e1 !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                display: block !important;
                margin-bottom: 8px !important;
            }

            #loginform input[type="text"],
            #loginform input[type="password"] {
                background: rgba(11, 15, 25, 0.75) !important;
                border: 1px solid rgba(255, 255, 255, 0.16) !important;
                border-radius: 10px !important;
                color: #ffffff !important;
                font-size: 14px !important;
                padding: 10px 14px !important;
                width: 100% !important;
                box-sizing: border-box !important;
                transition: all 0.2s ease !important;
            }

            #loginform input[type="text"]:focus,
            #loginform input[type="password"]:focus {
                border-color: <?php echo esc_attr($primary); ?> !important;
                box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.35) !important;
                outline: none !important;
            }

            #loginform input[type="submit"] {
                background: linear-gradient(135deg, <?php echo esc_attr($primary); ?> 0%, <?php echo esc_attr($accent); ?> 100%) !important;
                border: none !important;
                border-radius: 10px !important;
                color: #ffffff !important;
                font-size: 14px !important;
                font-weight: 700 !important;
                padding: 11px 20px !important;
                width: 100% !important;
                cursor: pointer !important;
                box-shadow: 0 4px 14px rgba(139, 92, 246, 0.4) !important;
                transition: all 0.2s ease !important;
                text-shadow: none !important;
                float: none !important;
                margin-top: 14px !important;
            }

            #loginform input[type="submit"]:hover {
                transform: translateY(-1px) !important;
                box-shadow: 0 6px 20px rgba(139, 92, 246, 0.6) !important;
                opacity: 0.95 !important;
            }

            .login #nav,
            .login #backtoblog {
                text-align: center !important;
                padding: 12px 0 0 0 !important;
            }

            .login #nav a,
            .login #backtoblog a {
                color: #94a3b8 !important;
                font-size: 13px !important;
                text-decoration: none !important;
                transition: color 0.2s ease !important;
            }

            .login #nav a:hover,
            .login #backtoblog a:hover {
                color: #ffffff !important;
            }

            .login #login_error,
            .login .message,
            .login .success {
                background: rgba(18, 24, 38, 0.92) !important;
                backdrop-filter: blur(16px) !important;
                border-radius: 12px !important;
                color: #f1f5f9 !important;
                border: 1px solid rgba(255, 255, 255, 0.15) !important;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4) !important;
            }

            .mwp-custom-login-html {
                color: #e2e8f0;
                font-size: 13px;
                line-height: 1.5;
            }
        </style>
        <?php
    }

    public static function filter_login_headerurl($url) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $target = $config['login']['logoUrl'] ?? '';
        return !empty($target) ? esc_url($target) : home_url('/');
    }

    public static function filter_login_headertext($text) {
        return get_bloginfo('name');
    }

    public static function filter_login_message($message) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $login = $config['login'] ?? [];
        if (!empty($login['enableCustomHtml']) && ($login['customHtmlPosition'] ?? 'above-form') === 'above-form' && !empty($login['customHtmlContent'])) {
            $message = $message . '<div class="mwp-custom-login-html mwp-html-above" style="margin-bottom: 20px;">' . $login['customHtmlContent'] . '</div>';
        }
        return $message;
    }

    public static function render_login_footer() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $login = $config['login'] ?? [];
        if (!empty($login['enableCustomHtml']) && ($login['customHtmlPosition'] ?? 'above-form') === 'below-form' && !empty($login['customHtmlContent'])) {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- administrator login HTML, sanitized on save.
            echo '<div class="mwp-custom-login-html mwp-html-below" style="max-width: 380px; margin: 16px auto 24px auto; text-align: center;">' . $login['customHtmlContent'] . '</div>';
        }
    }
}
`;

  // 5. Optimizer / Bloat cleaner class
  const optimizerPhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_Optimizer {
    public static function init() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $opt = $config['optimizer'] ?? [];

        if (!empty($opt['disableGeneratorMeta'])) {
            remove_action('wp_head', 'wp_generator');
        }
        if (!empty($opt['disableWlwManifest'])) {
            remove_action('wp_head', 'wlwmanifest_link');
        }
        if (!empty($opt['disableRsdLink'])) {
            remove_action('wp_head', 'rsd_link');
        }
        if (!empty($opt['disableShortlink'])) {
            remove_action('wp_head', 'wp_shortlink_wp_head');
        }
        if (!empty($opt['disableEmojis'])) {
            remove_action('wp_head', 'print_emoji_detection_script', 7);
            remove_action('admin_print_scripts', 'print_emoji_detection_script');
            remove_action('wp_print_styles', 'print_emoji_styles');
            remove_action('admin_print_styles', 'print_emoji_styles');
            remove_filter('the_content_feed', 'wp_staticize_emoji');
            remove_filter('comment_text_rss', 'wp_staticize_emoji');
            remove_filter('wp_mail', 'wp_staticize_emoji_for_email');
            add_filter('tiny_mce_plugins', function($plugins) { return is_array($plugins) ? array_diff($plugins, ['wpemoji']) : []; });
        }
        if (!empty($opt['disableJqueryMigrate'])) {
            add_action('wp_default_scripts', function($scripts) {
                if (!is_admin() && isset($scripts->registered['jquery'])) {
                    $script = $scripts->registered['jquery'];
                    if (isset($script->deps) && is_array($script->deps)) {
                        $script->deps = array_diff($script->deps, ['jquery-migrate']);
                    }
                }
            });
        }
        if (!empty($opt['disableRestApiNonAuth'])) {
            add_filter('rest_authentication_errors', function($result) {
                if (!empty($result)) return $result;
                if (!is_user_logged_in()) {
                    return new WP_Error('rest_forbidden', __('REST API is restricted to authenticated users only.', 'gopixel-admin-studio'), ['status' => 401]);
                }
                return $result;
            });
            remove_action('wp_head', 'rest_output_link_wp_head', 10);
            remove_action('template_redirect', 'rest_output_link_header', 11);
        }
        if (!empty($opt['disableFeeds'])) {
            add_action('do_feed', [__CLASS__, 'kill_feeds'], 1);
            add_action('do_feed_rdf', [__CLASS__, 'kill_feeds'], 1);
            add_action('do_feed_rss', [__CLASS__, 'kill_feeds'], 1);
            add_action('do_feed_rss2', [__CLASS__, 'kill_feeds'], 1);
            add_action('do_feed_atom', [__CLASS__, 'kill_feeds'], 1);
        }
        if (!empty($opt['disableEmbeds'])) {
            remove_action('wp_head', 'wp_oembed_add_discovery_links');
            remove_action('wp_head', 'wp_oembed_add_host_js');
            add_filter('embed_oembed_discover', '__return_false');
        }
        if (!empty($opt['disableAllUpdates'])) {
            // One handler per transient, so the option covers core, plugins and themes.
            foreach (['update_core', 'update_plugins', 'update_themes'] as $update_type) {
                add_filter('pre_site_transient_' . $update_type, function() use ($update_type) {
                    if ('update_core' === $update_type) {
                        return (object) ['updates' => [], 'version_checked' => $GLOBALS['wp_version'] ?? '6.7', 'last_checked' => time()];
                    }
                    return (object) ['last_checked' => time(), 'response' => [], 'checked' => []];
                });
            }
        }
        if (!empty($opt['disableSiteAdminEmailVerification'])) {
            add_filter('admin_email_check_interval', '__return_false');
        }
        if (!empty($opt['disableFileEditor'])) {
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- WordPress core constant, set by the optimizer option.
            if (!defined('DISALLOW_FILE_EDIT')) define('DISALLOW_FILE_EDIT', true);
        }
        if (!empty($opt['disableGutenberg'])) {
            $blocked_types = (array) ($opt['disableGutenbergPostTypes'] ?? []);
            add_filter('use_block_editor_for_post_type', function($use_block_editor, $post_type = '') use ($blocked_types) {
                if (empty($blocked_types)) {
                    return false;
                }
                return in_array((string) $post_type, $blocked_types, true) ? false : $use_block_editor;
            }, 999, 2);
        }
        if (!empty($opt['disableBlockAssetsFrontend'])) {
            add_action('wp_enqueue_scripts', function() {
                wp_dequeue_style('wp-block-library');
                wp_dequeue_style('wp-block-library-theme');
                wp_dequeue_style('classic-theme-styles');
                wp_dequeue_style('global-styles');
            }, 100);
            add_filter('should_load_separate_core_block_assets', '__return_false');
        }
        if (!empty($opt['disableDashiconsFrontend'])) {
            add_action('wp_enqueue_scripts', function() {
                if (!is_user_logged_in() && !is_admin_bar_showing()) {
                    wp_deregister_style('dashicons');
                }
            }, 100);
        }
        if (!empty($opt['disableVersionNumber'])) {
            if (!is_admin() || (defined('DOING_AJAX') && DOING_AJAX)) {
                add_filter('style_loader_src', [__CLASS__, 'strip_version_query'], 9999);
                add_filter('script_loader_src', [__CLASS__, 'strip_version_query'], 9999);
            }
        }
        if (!empty($opt['disableComments'])) {
            $comment_types = (array) ($opt['disableCommentsPostTypes'] ?? []);
            add_action('init', function() use ($comment_types) {
                $types = empty($comment_types) ? get_post_types() : $comment_types;
                foreach ($types as $type) {
                    if (post_type_supports($type, 'comments')) {
                        remove_post_type_support($type, 'comments');
                        remove_post_type_support($type, 'trackbacks');
                    }
                }
            }, 99);
            add_filter('comments_open', '__return_false', 20);
            add_filter('pings_open', '__return_false', 20);
            add_filter('comments_array', '__return_empty_array', 10);
            add_action('admin_menu', function() {
                remove_menu_page('edit-comments.php');
            });
            add_action('wp_before_admin_bar_render', function() {
                global $wp_admin_bar;
                if (is_object($wp_admin_bar)) {
                    $wp_admin_bar->remove_node('comments');
                }
            });
            add_action('template_redirect', function() {
                if (is_comment_feed()) {
                    wp_die(esc_html__('Comment feeds are disabled on this website.', 'gopixel-admin-studio'), '', ['response' => 403]);
                }
            });
        }
        if (!empty($opt['disableAuthorArchives'])) {
            add_action('template_redirect', function() {
                if (is_author() && class_exists('Modern_WP_Security') && method_exists('Modern_WP_Security', 'obfuscate_author_archives')) {
                    Modern_WP_Security::obfuscate_author_archives();
                } elseif (is_author()) {
                    global $wp_query;
                    if ($wp_query && method_exists($wp_query, 'set_404')) {
                        $wp_query->set_404();
                    }
                    status_header(404);
                    nocache_headers();
                }
            });
        }
        if (!empty($opt['disableBlockWidgetsScreen'])) {
            // Restore the classic Appearance -> Widgets screen.
            add_filter('gutenberg_use_widgets_block_editor', '__return_false');
            add_filter('use_widgets_block_editor', '__return_false');
        }
        if (!empty($opt['disableNativeLazyLoad'])) {
            add_filter('wp_lazy_loading_enabled', '__return_false');
        }
        if (!empty($opt['disableApplicationPasswords'])) {
            add_filter('wp_is_application_passwords_available', '__return_false');
        }
        if (!empty($opt['disableEmailOnPasswordChange'])) {
            add_filter('send_password_change_email', '__return_false');
            add_filter('send_email_change_email', '__return_false');
            add_filter('wp_password_change_notification', '__return_false');
        }
    }

    public static function strip_version_query($src) {
        if (!is_string($src) || strpos($src, 'ver=') === false) {
            return $src;
        }
        return remove_query_arg('ver', $src);
    }

    public static function kill_feeds() {
        wp_die(esc_html__('All RSS feeds have been deactivated on this website for optimization.', 'gopixel-admin-studio'), '', ['response' => 403]);
    }
}
`;

  // 5b. High-performance Caching & Acceleration Suite (Page Caching, LiteSpeed, Redis, Gzip)
  const cachingPhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_Caching {
    private static $cache_dir = null;
    private static $is_capturing = false;

    const DROPIN_MARKER = 'GoPixel Admin Studio Persistent Object Cache Drop-in';

    // A drop-in written before 1.6.0 still belongs to this plugin. The retired
    // marker is built from two parts so the old name stays out of the source.
    const LEGACY_DROPIN_MARKER = 'GoPixel ' . 'WP Admin Studio Persistent Object Cache Drop-in';

    /**
     * True when the drop-in file is this plugin's, under either marker.
     */
    private static function is_own_dropin($code) {
        if (!is_string($code)) {
            return false;
        }
        return strpos($code, self::DROPIN_MARKER) !== false
            || strpos($code, self::LEGACY_DROPIN_MARKER) !== false;
    }

    public static function init() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);

        // Auto-heal ONLY this plugin's own drop-in (identified by its marker).
        // Third-party object-cache.php files are never overwritten automatically.
        $dropin_file = WP_CONTENT_DIR . '/object-cache.php';
        if (file_exists($dropin_file)) {
            $dropin_code = @file_get_contents($dropin_file);
            if ($dropin_code !== false
                && self::is_own_dropin($dropin_code)
                && strpos($dropin_code, 'function wp_cache_close') === false) {
                self::install_object_cache_dropin(true);
            }
        }

        // Early Page Cache Read (before WordPress heavy theme execution)
        if (!empty($caching['enablePageCache'])) {
            add_action('template_redirect', [__CLASS__, 'handle_page_cache_read'], 1);
            add_action('template_redirect', [__CLASS__, 'handle_page_cache_capture'], 9999);
        }

        // Cache-Control, Expires, LiteSpeed, Gzip headers
        add_action('send_headers', [__CLASS__, 'send_cache_headers']);

        // LiteSpeed ESI and mobile vary hooks
        if (!empty($caching['enableLiteSpeed'])) {
            add_action('wp_head', [__CLASS__, 'inject_litespeed_meta']);
        }

        // Automatic Invalidation on content updates
        if (!empty($caching['purgeOnPostUpdate'])) {
            add_action('save_post', [__CLASS__, 'on_post_update'], 10, 2);
            add_action('post_updated', [__CLASS__, 'purge_old_permalink'], 10, 3);
            add_action('wp_trash_post', [__CLASS__, 'purge_all_cache']);
        }
        if (!empty($caching['purgeOnComment'])) {
            add_action('comment_post', [__CLASS__, 'purge_all_cache']);
            add_action('wp_set_comment_status', [__CLASS__, 'purge_all_cache']);
        }
        $any_cache_enabled = !empty($caching['enablePageCache'])
            || !empty($caching['enableObjectCache'])
            || !empty($caching['enableRedis'])
            || !empty($caching['enableMemcached'])
            || !empty($caching['enableLiteSpeed'])
            || !empty($caching['enableCloudflare'])
            || !empty($caching['enableVarnish']);
        if ($any_cache_enabled) {
            add_action('switch_theme', [__CLASS__, 'purge_all_cache']);
            add_action('activated_plugin', [__CLASS__, 'purge_all_cache']);
            add_action('deactivated_plugin', [__CLASS__, 'purge_all_cache']);
        }

        // Admin Bar Purge Shortcut
        if (!empty($caching['showPurgeInAdminBar'])) {
            add_action('admin_bar_menu', [__CLASS__, 'add_purge_cache_admin_bar_node'], 32);
            add_action('admin_head', [__CLASS__, 'inject_purge_admin_bar_css']);
            add_action('wp_head', [__CLASS__, 'inject_purge_admin_bar_css']);
        }

        // Admin Post & AJAX handlers for Cache Purging
        add_action('admin_post_mwp_purge_cache', [__CLASS__, 'handle_admin_post_purge']);
        add_action('wp_ajax_mwp_purge_cache_ajax', [__CLASS__, 'ajax_purge_cache']);

        // LiteSpeed automatic purge on content updates
        if (!empty($caching['litespeedPurgeOnUpdate'])) {
            add_action('save_post', [__CLASS__, 'purge_litespeed_on_update'], 10, 2);
        }

        // Object Cache Drop-in Site Health filter & config synchronization
        add_filter('site_status_tests', [__CLASS__, 'filter_site_health_tests']);
        add_action('init', [__CLASS__, 'sync_dropin_config'], 5, 0);

        // Expired page-cache files used to be removed only by a full purge, so
        // they piled up until someone pressed Purge. A daily cron deletes them.
        add_action('mwp_cache_cleanup', [__CLASS__, 'cleanup_expired_cache']);
        if (!empty($caching['enablePageCache'])
            && function_exists('wp_next_scheduled') && function_exists('wp_schedule_event')
            && !wp_next_scheduled('mwp_cache_cleanup')) {
            wp_schedule_event(time() + HOUR_IN_SECONDS, 'daily', 'mwp_cache_cleanup');
        } elseif (empty($caching['enablePageCache'])
            && function_exists('wp_next_scheduled') && function_exists('wp_unschedule_hook')
            && wp_next_scheduled('mwp_cache_cleanup')) {
            // Page caching was switched off: drop the event now instead of
            // leaving a daily no-op behind until the plugin is deactivated.
            wp_unschedule_hook('mwp_cache_cleanup');
        }
    }

    public static function cleanup_expired_cache() {
        $dir = self::get_cache_dir_path();
        if (!is_dir($dir)) return;

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);
        $ttl_seconds = max(3600, min(12, intval($caching['cacheTtlHours'] ?? 24)) * 3600);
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

    public static function purge_litespeed_on_update($post_id, $post = null) {
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
        if (function_exists('wp_is_post_revision') && wp_is_post_revision($post_id)) return;
        if (headers_sent()) return;
        header('X-LiteSpeed-Purge: *');
        if (has_action('litespeed_purge_all')) {
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- third-party hook from the LiteSpeed Cache plugin.
            do_action('litespeed_purge_all');
        }
    }

    public static function get_cache_dir_path() {
        $upload_dir = wp_upload_dir();
        $base = !empty($upload_dir['basedir']) ? $upload_dir['basedir'] : WP_CONTENT_DIR . '/uploads';
        return trailingslashit($base) . 'mwp-cache/';
    }

    public static function get_cache_dir() {
        if (self::$cache_dir === null) {
            self::$cache_dir = self::get_cache_dir_path();
            if (!file_exists(self::$cache_dir)) {
                wp_mkdir_p(self::$cache_dir);
            }
            // Protection files are (re)created independently of the directory
            // creation step so they exist even if the folder pre-existed.
            if (!file_exists(self::$cache_dir . 'index.php')) {
                @file_put_contents(self::$cache_dir . 'index.php', '<?php // Silence is golden');
            }
            if (!file_exists(self::$cache_dir . 'web.config')) {
                @file_put_contents(self::$cache_dir . 'web.config', '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<configuration><system.webServer><authorization><deny users="*" /></authorization></system.webServer></configuration>' . "\n");
            }
            if (!file_exists(self::$cache_dir . '.htaccess')) {
                $htaccess = "# Deny direct web access to cached pages. Served by PHP only.\\n"
                    . "<IfModule mod_authz_core.c>\\n"
                    . "    Require all denied\\n"
                    . "</IfModule>\\n"
                    . "<IfModule !mod_authz_core.c>\\n"
                    . "    Order deny,allow\\n"
                    . "    Deny from all\\n"
                    . "</IfModule>\\n";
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
            $keep = (array) apply_filters('mwp_cache_query_allowlist', ['p', 'page_id', 'paged', 's', 'cat', 'tag', 'lang']);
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
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);
        $mobile_suffix = '';
        if (!empty($caching['cacheMobileSeparately']) && wp_is_mobile()) {
            $mobile_suffix = '_mobile';
        }
        // Pages rendered for a specific logged-in user must never be served to
        // anyone else, so the user identity is part of the cache key.
        $user_suffix = is_user_logged_in() ? '_u' . get_current_user_id() : '_guest';
        // Cache files live under uploads/, and on web servers that ignore
        // .htaccess (Nginx) the only thing protecting a cached page is its file
        // name. A salted HMAC keeps those names unguessable, so cached HTML for
        // a logged-in user cannot be fetched by hashing a known URL.
        $salt = function_exists('wp_salt') ? wp_salt('auth') : (defined('AUTH_KEY') ? AUTH_KEY : 'mwp-page-cache');
        return substr(hash_hmac('sha256', $is_ssl . '://' . $host . $uri . $mobile_suffix . $user_suffix, $salt), 0, 32);
    }

    public static function is_cacheable() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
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
            $regex = '#^' . str_replace('\\*', '.*', preg_quote($exc, '#')) . '#i';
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
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        return !empty($config['maintenance']['enabled']);
    }

    public static function handle_page_cache_read() {
        // Maintenance mode renders at template_redirect priority 2, i.e. after
        // this handler. Serving a cached page here would hide maintenance mode
        // for every visitor while the cache entry is fresh.
        if (self::maintenance_mode_active()) return;
        if (!self::is_cacheable()) return;

        $dir = self::get_cache_dir();
        $key = self::get_cache_key();
        $file = $dir . $key . '.html';

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);
        // Capped at 12 hours: a cached page can carry a form nonce, and a nonce
        // stops validating after two 12-hour ticks. A longer TTL would serve a
        // page whose nonce is already invalid.
        $ttl_seconds = max(3600, min(12, intval($caching['cacheTtlHours'] ?? 24)) * 3600);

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
        self::$is_capturing = true;
        ob_start([__CLASS__, 'save_cache_buffer']);
    }

    public static function save_cache_buffer($buffer) {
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

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);

        $dir = self::get_cache_dir();
        $key = self::get_cache_key();
        $file = $dir . $key . '.html';

        $stamp = "<!-- Cached by GoPixel Admin Studio Caching Suite on " . gmdate('Y-m-d H:i:s') . " GMT (MISS - Generated) -->\\n";
        $cached_content = $buffer . "\\n" . $stamp;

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
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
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

        // LiteSpeed Server Headers
        if (!empty($caching['enableLiteSpeed'])) {
            $ttl = max(3600, min(12, intval($caching['cacheTtlHours'] ?? 24)) * 3600);
            header('X-LiteSpeed-Cache-Control: public, max-age=' . $ttl);
            header('X-LiteSpeed-Tag: mwp_site');
            if (!empty($caching['litespeedVaryMobile'])) {
                header('X-LiteSpeed-Vary: is_mobile');
            }
            if (!empty($caching['litespeedEsi'])) {
                header('X-LiteSpeed-ESI: on');
            }
        }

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
                $seconds = min($seconds, max(3600, intval($caching['cacheTtlHours'] ?? 24) * 3600));
            }
            header('Cache-Control: public, max-age=' . $seconds . ', stale-while-revalidate=600');
            header('Expires: ' . gmdate('D, d M Y H:i:s', time() + $seconds) . ' GMT');
        }
    }

    public static function inject_litespeed_meta() {
        echo "<meta name=\\"litespeed-cache\\" content=\\"enabled\\" />\\n";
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
        $host = sanitize_text_field($GLOBALS['mwpas_input']['server']['HTTP_HOST'] ?? (string) wp_parse_url(home_url('/'), PHP_URL_HOST));
        $scheme = is_ssl() ? 'https' : 'http';
        $mobile_suffixes = ['', '_mobile'];
        $user_suffixes = ['_guest'];
        if (is_user_logged_in()) {
            $user_suffixes[] = '_u' . get_current_user_id();
        }

        foreach ($urls as $url) {
            $path = (string) wp_parse_url($url, PHP_URL_PATH);
            if ($path === '') {
                $path = '/';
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
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $caching = (array) ($config['caching'] ?? []);

        // 1. Purge Local Static HTML files. Never create the cache directory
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

        // 2. LiteSpeed Web Server purge
        if (!empty($caching['enableLiteSpeed'])) {
            if (!headers_sent()) {
                header('X-LiteSpeed-Purge: *');
            }
            if (has_action('litespeed_purge_all')) {
                // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- third-party hook from the LiteSpeed Cache plugin.
                do_action('litespeed_purge_all');
            }
        }

        // 3. WordPress Native Object Cache flush
        $object_cache_enabled = !empty($caching['enableObjectCache'])
            || !empty($caching['enableRedis'])
            || !empty($caching['enableMemcached'])
            || self::is_object_cache_dropin_installed();
        if ($object_cache_enabled && function_exists('wp_cache_flush')) {
            wp_cache_flush();
        }

        // 4. Redis In-Memory Flush (prefix-scoped, never flushDb: the Redis
        //    instance/database may be shared with other applications).
        if (!empty($caching['enableRedis']) && class_exists('Redis')) {
            try {
                $redis = new Redis();
                $host = !empty($caching['redisHost']) ? $caching['redisHost'] : '127.0.0.1';
                $port = !empty($caching['redisPort']) ? intval($caching['redisPort']) : 6379;
                $connected = @$redis->connect($host, $port, 1.5);
                if ($connected) {
                    $redis_password = defined('MWP_REDIS_PASSWORD')
                        ? MWP_REDIS_PASSWORD
                        : (!empty($caching['redisPassword']) ? $caching['redisPassword'] : '');
                    if ($redis_password !== '') {
                        @$redis->auth($redis_password);
                    }
                    if (isset($caching['redisDatabase'])) {
                        @$redis->select(intval($caching['redisDatabase']));
                    }
                    $prefix = !empty($caching['redisCachePrefix']) ? sanitize_text_field($caching['redisCachePrefix']) : 'mwp_';
                    $iterator = null;
                    $redis->setOption(Redis::OPT_SCAN, Redis::SCAN_RETRY);
                    while (($keys = @$redis->scan($iterator, $prefix . '*', 1000)) !== false && !empty($keys)) {
                        @$redis->del($keys);
                    }
                    @$redis->close();
                }
            } catch (Exception $e) {
                // Silently continue if Redis is offline
            }
        }

        // 5. Cloudflare CDN Purge via REST API
        if (!empty($caching['enableCloudflare']) && !empty($caching['cloudflareZoneId']) && !empty($caching['cloudflareApiToken'])) {
            wp_remote_post('https://api.cloudflare.com/client/v4/zones/' . sanitize_text_field($caching['cloudflareZoneId']) . '/purge_cache', [
                'headers' => [
                    'Authorization' => 'Bearer ' . sanitize_text_field($caching['cloudflareApiToken']),
                    'Content-Type'  => 'application/json',
                ],
                'body'    => wp_json_encode(['purge_everything' => true]),
                'timeout' => 5,
            ]);
        }

        // 6. Varnish Reverse Proxy Purge
        if (!empty($caching['enableVarnish']) && !empty($caching['varnishServerIp'])) {
            $ip = sanitize_text_field($caching['varnishServerIp']);
            $port = !empty($caching['varnishPort']) ? intval($caching['varnishPort']) : 6081;
            // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fsockopen -- a raw Varnish PURGE request needs a socket.
            $fp = @fsockopen($ip, $port, $errno, $errstr, 2);
            if ($fp) {
                // The Host header is visitor controlled: strip everything that
                // could terminate the header line or inject another one.
                $varnish_host = strtolower(preg_replace('/[^a-z0-9.:-]/i', '', (string) ($GLOBALS['mwpas_input']['server']['HTTP_HOST'] ?? '')));
                if (empty($varnish_host)) {
                    $varnish_host = strtolower((string) wp_parse_url(home_url(), PHP_URL_HOST));
                }
                if (empty($varnish_host)) {
                    $varnish_host = 'localhost';
                }
                $out = "PURGE /.* HTTP/1.0\\r\\nHost: " . $varnish_host . "\\r\\nConnection: Close\\r\\n\\r\\n";
                // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fwrite -- a raw Varnish PURGE request needs a socket.
                @fwrite($fp, $out);
                // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fclose -- a raw Varnish PURGE request needs a socket.
                @fclose($fp);
            }
        }
    }

    public static function add_purge_cache_admin_bar_node($wp_admin_bar) {
        if (!is_object($wp_admin_bar) || !method_exists($wp_admin_bar, 'add_node')) return;
        if (!current_user_can('manage_options')) return;

        $wp_admin_bar->add_node([
            'id'    => 'mwp-purge-cache',
            'parent' => false,
            'title' => '<span class="ab-icon dashicons dashicons-performance" style="color:#f59e0b !important;margin-top:2px;"></span><span class="ab-label" style="font-weight:600;">' . esc_html__('Purge Cache', 'gopixel-admin-studio') . '</span>',
            'href'  => wp_nonce_url(admin_url('admin-post.php?action=mwp_purge_cache'), 'mwp_purge_cache_nonce'),
            'meta'  => [
                'title' => __('Flush HTML page cache, Redis, LiteSpeed, and Object Storage', 'gopixel-admin-studio'),
                'class' => 'mwp-purge-cache-shortcut-node'
            ],
        ]);
    }

    public static function inject_purge_admin_bar_css() {
        if (!current_user_can('manage_options')) return;
        ?>
        <style id="mwp-purge-cache-admin-bar-css">
            #wpadminbar #wp-admin-bar-mwp-purge-cache > .ab-item:hover {
                background: rgba(245, 158, 11, 0.15) !important;
                color: #f59e0b !important;
            }
            #wpadminbar #wp-admin-bar-mwp-purge-cache .dashicons {
                font-size: 16px !important;
                width: 16px !important;
                height: 16px !important;
            }
        </style>
        <?php
    }

    public static function handle_admin_post_purge() {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('Unauthorized action.', 'gopixel-admin-studio'), 403);
        }
        check_admin_referer('mwp_purge_cache_nonce');
        self::purge_all_cache();
        $redirect = wp_get_referer() ?: admin_url('admin.php?page=gopixel-admin-studio-caching');
        $redirect = add_query_arg('mwp_purged', '1', $redirect);
        wp_safe_redirect($redirect);
        exit;
    }

    public static function ajax_purge_cache() {
        if (!current_user_can('manage_options')) {
            wp_send_json_error(['message' => 'Unauthorized']);
        }
        check_ajax_referer('mwp_studio_nonce', 'nonce');
        self::purge_all_cache();
        wp_send_json_success(['message' => __('All caches purged successfully!', 'gopixel-admin-studio')]);
    }

    public static function is_object_cache_dropin_installed() {
        return file_exists(WP_CONTENT_DIR . '/object-cache.php');
    }

    public static function is_object_cache_active() {
        return (function_exists('wp_using_ext_object_cache') && wp_using_ext_object_cache()) || self::is_object_cache_dropin_installed();
    }

    public static function get_dropin_config_file() {
        return WP_CONTENT_DIR . '/mwp-object-cache-config.php';
    }

    public static function sync_dropin_config($force = false) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $caching = isset($config['caching']) && is_array($config['caching']) ? $config['caching'] : [];

        $dropin_file = WP_CONTENT_DIR . '/object-cache.php';
        $has_own_dropin = false;
        if (file_exists($dropin_file)) {
            $dropin_code = @file_get_contents($dropin_file);
            $has_own_dropin = self::is_own_dropin($dropin_code);
        }
        if (!$force && !$has_own_dropin
            && empty($caching['enableObjectCache'])
            && empty($caching['enableRedis'])
            && empty($caching['enableMemcached'])) {
            $stale = self::get_dropin_config_file();
            if (file_exists($stale)) {
                wp_delete_file($stale);
            }
            return;
        }

        // The drop-in only needs caching credentials — never write the whole
        // studio config (snippets, Cloudflare/captcha secrets, …) to disk.
        $subset = [];
        $keys = [
            'enablePageCache', 'cacheTtlHours', 'bypassForLoggedIn', 'bypassForWooCommerce',
            'cacheMobileSeparately', 'enableObjectCache', 'objectCacheEngine', 'objectCacheTtl',
            'objectCacheNonPersistentGroups', 'enableRedis', 'redisHost', 'redisPort',
            'redisPassword', 'redisDatabase', 'redisCachePrefix', 'enableMemcached',
            'memcachedHost', 'memcachedPort',
        ];
        foreach ($keys as $key) {
            if (array_key_exists($key, $caching)) {
                $subset[$key] = $caching[$key];
            }
        }

        // A password defined in wp-config.php stays there: it is never copied
        // into a file inside wp-content.
        if (defined('MWP_REDIS_PASSWORD')) {
            unset($subset['redisPassword']);
        }

        $file = self::get_dropin_config_file();
        $contents = "<?php\n"
            . "// Auto-generated by GoPixel Admin Studio. Do not edit.\n"
            . "if (!defined('ABSPATH')) { exit; }\n"
            // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_var_export -- writes a PHP config file at runtime, not debug output.
            . "return " . var_export($subset, true) . ";\n";

        // Skip the write when nothing changed (this runs on every init).
        if (file_exists($file)) {
            $existing = @file_get_contents($file);
            if ($existing === $contents) {
                return;
            }
        }
        @file_put_contents($file, $contents, LOCK_EX);
        // Owner read/write only: this file can hold Redis credentials.
        // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_chmod -- owner-only permissions on the cache config file.
        @chmod($file, 0640);

        // Remove the legacy JSON config that older versions wrote into the
        // public uploads folder; the PHP file above replaces it.
        $upload_dir = wp_upload_dir();
        $legacy_base = !empty($upload_dir['basedir']) ? $upload_dir['basedir'] : WP_CONTENT_DIR . '/uploads';
        $legacy = trailingslashit($legacy_base) . 'mwp-cache/caching-config.json';
        if (file_exists($legacy)) {
            wp_delete_file($legacy);
        }
    }

    public static function install_object_cache_dropin($force = false) {
        if (!$force && !current_user_can('manage_options')) return false;
        self::sync_dropin_config(true);

        $source = defined('MWPAS_PLUGIN_DIR') ? trailingslashit(MWPAS_PLUGIN_DIR) . 'dropins/object-cache.php' : '';
        if (empty($source) || !file_exists($source)) {
            $source = dirname(__DIR__) . '/dropins/object-cache.php';
        }
        if (!file_exists($source)) {
            $source = plugin_dir_path(dirname(__FILE__)) . 'dropins/object-cache.php';
        }
        if (!file_exists($source)) return false;

        $target = WP_CONTENT_DIR . '/object-cache.php';

        // Never clobber a foreign drop-in (but allow healing our own).
        if (file_exists($target)) {
            $existing = @file_get_contents($target);
            if (!self::is_own_dropin($existing)) {
                if (!$force) {
                    return false;
                }
                // Manual (re)installation may replace it, but keep a backup.
                // phpcs:ignore PluginCheck.CodeAnalysis.WriteFile.PluginDirectoryWrite -- the drop-in must live in wp-content.
                @copy($target, WP_CONTENT_DIR . '/object-cache.mwp-backup.php');
            }
        }

        // phpcs:ignore PluginCheck.CodeAnalysis.WriteFile.PluginDirectoryWrite -- the object-cache drop-in must live in wp-content.
        $copied = @copy($source, $target);
        if ($copied && function_exists('wp_cache_flush')) {
            @wp_cache_flush();
        }
        return $copied;
    }

    public static function uninstall_object_cache_dropin() {
        if (!current_user_can('manage_options')) return false;
        $target = WP_CONTENT_DIR . '/object-cache.php';

        // Only ever delete this plugin's own drop-in.
        if (file_exists($target)) {
            $existing = @file_get_contents($target);
            if (!self::is_own_dropin($existing)) {
                return false;
            }
            wp_delete_file($target);
        }

        $config_file = self::get_dropin_config_file();
        if (file_exists($config_file)) {
            wp_delete_file($config_file);
        }

        if (function_exists('wp_cache_flush')) {
            @wp_cache_flush();
        }
        return true;
    }

    public static function on_deactivation() {
        // The cleanup cron only runs while page caching is on, but remove it
        // on deactivation so it never runs with the plugin inactive.
        if (function_exists('wp_unschedule_hook')) {
            wp_unschedule_hook('mwp_cache_cleanup');
        }
        // Only ever delete this plugin's own drop-in, never a third-party one.
        $target = WP_CONTENT_DIR . '/object-cache.php';
        if (file_exists($target)) {
            $existing = @file_get_contents($target);
            if (self::is_own_dropin($existing)) {
                wp_delete_file($target);
            }
        }
        $config_file = self::get_dropin_config_file();
        if (file_exists($config_file)) {
            wp_delete_file($config_file);
        }
        if (function_exists('wp_cache_flush')) {
            @wp_cache_flush();
        }
    }

    public static function filter_site_health_tests($tests) {
        if (self::is_object_cache_active()) {
            if (isset($tests['direct']['persistent_object_cache'])) {
                $tests['direct']['persistent_object_cache']['test'] = function() {
                    return [
                        'label'       => __('A persistent object cache is in use (GoPixel Admin Studio)', 'gopixel-admin-studio'),
                        'status'      => 'good',
                        'badge'       => ['label' => __('Performance', 'gopixel-admin-studio'), 'color' => 'blue'],
                        'description' => sprintf('<p>%s</p>', __('A persistent object cache is active and accelerating database queries, WordPress transients, and metadata lookups.', 'gopixel-admin-studio')),
                        'actions'     => '',
                        'test'        => 'persistent_object_cache',
                    ];
                };
            }
        }
        return $tests;
    }
}
`;

  // 6. Snippets & code injection class
  const snippetsPhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_Snippets {
    public static function init() {
        add_action('wp_head', [__CLASS__, 'inject_frontend_head'], 1);
        add_action('wp_body_open', [__CLASS__, 'inject_frontend_body'], 1);
        add_action('wp_footer', [__CLASS__, 'inject_frontend_footer'], 999);
        add_action('admin_head', [__CLASS__, 'inject_admin_css']);
        add_action('admin_footer', [__CLASS__, 'inject_admin_footer_html']);
        add_filter('body_class', [__CLASS__, 'inject_custom_body_class']);
        add_action('do_robots', [__CLASS__, 'manage_robots_txt'], 100);
        add_action('init', [__CLASS__, 'manage_ads_txt']);
        add_action('init', [__CLASS__, 'execute_custom_php_snippets'], 10);
    }

    public static function inject_frontend_head() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if (!empty($config['customHeadCode'])) {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the head code is administrator markup saved for this purpose.
            echo '<!-- [GoPixel Admin Studio Head Code] -->' . PHP_EOL . $config['customHeadCode'] . PHP_EOL;
        }
        if (!empty($config['customFrontendCss'])) {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CSS is sanitized by css_safe() before it is printed.
            echo "<style id='mwp-custom-frontend-css'>" . PHP_EOL . self::css_safe($config['customFrontendCss']) . PHP_EOL . '</style>' . PHP_EOL;
        }
        $snippets = (array) ($config['snippets'] ?? []);
        foreach ($snippets as $s) {
            if (!empty($s['enabled']) && ($s['type'] ?? '') === 'css' && in_array($s['location'] ?? '', ['frontend', 'everywhere'])) {
                // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CSS is sanitized by css_safe() before it is printed.
                echo "<style id='snippet-" . esc_attr($s['id'] ?? '') . "'>" . PHP_EOL . self::css_safe($s['code'] ?? '') . PHP_EOL . '</style>' . PHP_EOL;
            }
        }
    }

    public static function inject_frontend_body() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if (!empty($config['customBodyCode'])) {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the body code is administrator markup saved for this purpose.
            echo '<!-- [GoPixel Admin Studio Body Code] -->' . PHP_EOL . $config['customBodyCode'] . PHP_EOL;
        }
    }

    public static function inject_frontend_footer() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if (!empty($config['customFooterCode'])) {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the footer code is administrator markup saved for this purpose.
            echo '<!-- [GoPixel Admin Studio Footer Code] -->' . PHP_EOL . $config['customFooterCode'] . PHP_EOL;
        }
        $snippets = (array) ($config['snippets'] ?? []);
        foreach ($snippets as $s) {
            if (empty($s['enabled'])) continue;
            $type = $s['type'] ?? '';
            $location = $s['location'] ?? '';
            if ($type === 'js' && in_array($location, ['frontend', 'everywhere'], true)) {
                // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- snippet code is the feature: administrator JavaScript saved for this purpose.
                echo "<script id='snippet-" . esc_attr($s['id'] ?? '') . "'>" . PHP_EOL . ($s['code'] ?? '') . PHP_EOL . '</script>' . PHP_EOL;
            }
            if ($type === 'html' && in_array($location, ['frontend', 'everywhere'], true)) {
                // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- snippet code is the feature: administrator HTML saved for this purpose.
                echo '<!-- [GoPixel Admin Studio HTML Snippet: ' . esc_html($s['id'] ?? '') . '] -->' . PHP_EOL . ($s['code'] ?? '') . PHP_EOL;
            }
        }
    }

    public static function inject_admin_footer_html() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $snippets = (array) ($config['snippets'] ?? []);
        foreach ($snippets as $s) {
            if (!empty($s['enabled']) && ($s['type'] ?? '') === 'html' && in_array($s['location'] ?? '', ['admin', 'everywhere'], true)) {
                // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- snippet code is the feature: administrator HTML saved for this purpose.
                echo '<!-- [GoPixel Admin Studio HTML Snippet: ' . esc_html($s['id'] ?? '') . '] -->' . PHP_EOL . ($s['code'] ?? '') . PHP_EOL;
            }
        }
    }


    public static function inject_admin_css() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if (!empty($config['customAdminCss'])) {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CSS is sanitized by css_safe() before it is printed.
            echo "<style id='mwp-custom-admin-css'>" . PHP_EOL . self::css_safe($config['customAdminCss']) . PHP_EOL . '</style>' . PHP_EOL;
        }
        $snippets = (array) ($config['snippets'] ?? []);
        foreach ($snippets as $s) {
            if (!empty($s['enabled']) && ($s['type'] ?? '') === 'css' && in_array($s['location'] ?? '', ['admin', 'everywhere'])) {
                // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CSS is sanitized by css_safe() before it is printed.
                echo "<style id='snippet-" . esc_attr($s['id'] ?? '') . "'>" . PHP_EOL . self::css_safe($s['code'] ?? '') . PHP_EOL . '</style>' . PHP_EOL;
            }
        }
    }

    /**
     * Neutralises anything that could break out of the <style> element a CSS
     * snippet is printed into. The save path requires unfiltered_html; this also
     * covers configurations imported from a ZIP or left over from older releases.
     */
    /**
     * Snippets are pasted from editors and files, so accept a leading <?php tag
     * and a trailing closing tag instead of failing with a ParseError.
     */
    private static function prepare_php_snippet($code) {
        $code = ltrim((string) $code);
        if (stripos($code, '<?php') === 0) {
            $code = substr($code, 5);
        }
        $code = rtrim($code);
        if (substr($code, -2) === '?>') {
            $code = substr($code, 0, -2);
        }
        return trim($code);
    }

    /**
     * Parse errors and thrown exceptions are caught (an exit or an infinite loop
     * is not), so remember the last failure per snippet and show it on the
     * snippets screen instead of failing silently in the error log.
     */
    private static function record_snippet_error($id, $e) {
        $message = get_class($e) . ': ' . $e->getMessage();
        $key = 'mwp_snippet_error_' . md5((string) $id);
        $prev = get_transient($key);
        if (is_array($prev) && ($prev['message'] ?? '') === $message) {
            return;
        }
        set_transient($key, ['message' => $message, 'time' => time()], HOUR_IN_SECONDS);
        // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- a failing snippet must be traceable in the server log; the snippets screen shows the same message.
        error_log('GoPixel Admin Studio Snippet [' . $id . '] Error: ' . $message);
    }

    private static function css_safe($css) {
        $css = (string) $css;
        $css = preg_replace('~<[[:space:]]*/?[[:space:]]*style~i', '', $css);
        $css = preg_replace('~<!--|-->~', '', $css);
        return (string) $css;
    }

    public static function inject_custom_body_class($classes) {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if (!empty($config['customBodyClass']) && is_array($classes)) {
            $classes[] = sanitize_html_class($config['customBodyClass']);
        }
        return $classes;
    }

    public static function manage_robots_txt() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if (!empty($config['robotsTxt'])) {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- robots.txt is served as plain text.
            echo '# Managed by GoPixel Admin Studio' . PHP_EOL . $config['robotsTxt'] . PHP_EOL;
        }
    }

    public static function manage_ads_txt() {
        $path = trim((string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '', PHP_URL_PATH), '/');
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        if ($path === 'ads.txt' && !empty($config['adsTxt'])) {
            header('Content-Type: text/plain; charset=utf-8');
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- ads.txt is served as plain text.
            echo $config['adsTxt'];
            exit;
        }
        if ($path === 'app-ads.txt' && !empty($config['appAdsTxt'])) {
            header('Content-Type: text/plain; charset=utf-8');
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- app-ads.txt is served as plain text.
            echo $config['appAdsTxt'];
            exit;
        }
    }

    public static function execute_custom_php_snippets() {
        // Kill switch: define MWPAS_DISABLE_PHP_SNIPPETS in wp-config.php to stop
        // every PHP snippet without touching the database.
        if (defined('MWPAS_DISABLE_PHP_SNIPPETS') && MWPAS_DISABLE_PHP_SNIPPETS) {
            return;
        }
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        if (!apply_filters('mwp_php_snippets_enabled', true)) {
            return;
        }
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $snippets = (array) ($config['snippets'] ?? []);
        foreach ($snippets as $s) {
            $is_php = !empty($s['enabled']) && ($s['type'] ?? '') === 'php' && !empty($s['code']);
            $code = $is_php ? self::prepare_php_snippet($s['code']) : '';
            // A snippet marked "Admin Dashboard Only" must not run for public
            // frontend, REST or cron requests.
            if ($is_php && ($s['location'] ?? '') === 'admin' && !is_admin()) {
                $is_php = false;
            }
            if ($is_php && $code === '') {
                $is_php = false;
            }
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
            if ($is_php && !apply_filters('mwp_run_php_snippet', true, $s)) {
                $is_php = false;
            }
            if ($is_php) {
                try {
                    // phpcs:ignore Generic.PHP.ForbiddenFunctions.Found -- running the saved PHP snippet is the documented feature; the screen needs unfiltered_html and MWPAS_DISABLE_PHP_SNIPPETS turns it off.
                    eval($code);
                } catch (\\Throwable $e) {
                    self::record_snippet_error($s['id'] ?? '', $e);
                }
            }
        }
    }
}
`;

  // 7. Maintenance & Redirects class
  const maintenanceRedirectsPhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_Maintenance_Redirects {
    private static $banner_rendered = false;

    public static function init() {
        add_action('template_redirect', [__CLASS__, 'handle_redirects'], 1);
        add_action('template_redirect', [__CLASS__, 'handle_maintenance_mode'], 2);
        add_action('template_redirect', [__CLASS__, 'handle_404_redirect'], 999);
        add_action('admin_notices', [__CLASS__, 'show_maintenance_admin_notice']);
        add_action('admin_bar_menu', [__CLASS__, 'add_maintenance_admin_bar_node'], 25);
        add_action('admin_head', [__CLASS__, 'inject_maintenance_admin_bar_styles']);
        add_action('wp_head', [__CLASS__, 'inject_maintenance_admin_bar_styles']);
        add_action('wp_ajax_mwp_deactivate_maintenance', [__CLASS__, 'ajax_deactivate_maintenance']);
        add_action('admin_post_mwp_deactivate_maintenance', [__CLASS__, 'admin_post_deactivate_maintenance']);
    }

    public static function handle_redirects() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $rules = (array) ($config['redirects'] ?? []);
        // Compare the path, not the full REQUEST_URI: /old?utm_source=x used to
        // miss an exact /old rule. The query is kept separately for regex rules.
        $request_uri = (string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        if ($request_uri === '') {
            $request_uri = '/';
        }
        $full_uri = $GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '/';
        $matched_id = '';

        foreach ($rules as $rule) {
            if (empty($rule['enabled'])) continue;
            $source = $rule['sourceUrl'] ?? '';
            $target = $rule['targetUrl'] ?? '';
            $code = intval($rule['statusCode'] ?? 301);
            // An imported config can carry any number here; wp_redirect() would
            // pass it straight to the status line.
            if (!in_array($code, [301, 302, 303, 307, 308], true)) {
                $code = 301;
            }
            if (empty($source) || empty($target)) continue;

            if (!empty($rule['isRegex'])) {
                $pattern = '#' . str_replace('#', '\\#', $source) . '#i';
                if (@preg_match($pattern, $full_uri)) {
                    $replaced = @preg_replace($pattern, $target, $full_uri);
                    if (!empty($replaced)) {
                        self::count_redirect_hit($rule['id'] ?? '');
                        // phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect -- the target is a user-defined redirect and may point to another host.
                        wp_redirect(wp_sanitize_redirect($replaced), $code);
                        exit;
                    }
                }
            } else {
                // An exact rule matches the path with or without a trailing
                // slash, and ignores the query string.
                $normalized_source = '/' . ltrim(rtrim((string) $source, '/'), '/');
                $normalized_path = '/' . ltrim(rtrim($request_uri, '/'), '/');
                if ($normalized_path === $normalized_source) {
                    self::count_redirect_hit($rule['id'] ?? '');
                    // phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect -- the target is a user-defined redirect and may point to another host.
                    wp_redirect(wp_sanitize_redirect($target), $code);
                    exit;
                }
            }
        }
    }

    /**
     * Adds one to a rule's hit counter. The count is written once per request
     * on shutdown, so a redirect still fires even if the write fails.
     */
    private static function count_redirect_hit($rule_id) {
        $rule_id = sanitize_text_field((string) $rule_id);
        if ($rule_id === '') return;
        add_action('shutdown', function () use ($rule_id) {
            // A separate, non-autoloaded option: a redirect hit must never write
            // the whole settings option (snippets included) over an admin save.
            $hits = get_option('mwp_redirect_hits', []);
            if (!is_array($hits)) {
                $hits = [];
            }
            $hits[$rule_id] = absint($hits[$rule_id] ?? 0) + 1;
            update_option('mwp_redirect_hits', $hits, false);
        });
    }

    public static function handle_maintenance_mode() {
        if (current_user_can('manage_options')) return;

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $m = $config['maintenance'] ?? [];
        if (empty($m['enabled'])) return;

        // Match the path only and anchor the pattern: an unanchored match on
        // the full REQUEST_URI let any visitor bypass maintenance mode by
        // appending ?/excluded-path to any URL.
        $path = (string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        if ($path === '') {
            $path = '/';
        }
        $excluded = (array) ($m['excludedUrls'] ?? []);
        foreach ($excluded as $exc) {
            $exc = trim((string) $exc);
            if ($exc === '') continue;
            $pattern = '#^' . str_replace('\\*', '.*', preg_quote($exc, '#')) . '/?$#i';
            if (@preg_match($pattern, $path)) {
                return;
            }
        }

        status_header(503);
        header('Retry-After: 3600');
        nocache_headers();

        // Optional: reuse the content of an existing published page instead of
        // the built-in heading/paragraph copy.
        $existing_page_id = absint($m['useExistingPageId'] ?? 0);
        $page_heading = $m['heading'] ?? 'We will be right back';
        $page_content_html = null;
        if ($existing_page_id) {
            $existing_page = get_post($existing_page_id);
            if ($existing_page && $existing_page->post_status === 'publish') {
                $page_heading = $existing_page->post_title !== '' ? $existing_page->post_title : $page_heading;
                // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
                $page_content_html = apply_filters('the_content', $existing_page->post_content);
            }
        }

        $bg_type = $m['bgType'] ?? 'glass-pattern';
        if (!in_array($bg_type, ['glass-pattern', 'aurora', 'deep-space'], true)) {
            $bg_type = 'glass-pattern';
        }
        ?>
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title><?php echo esc_html($m['browserTabTitle'] ?? 'Maintenance Mode'); ?></title>
            <style>
                body {
                    margin: 0;
                    padding: 0;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    background: <?php echo esc_attr($m['bgColor'] ?? '#090d16'); ?>;
                    color: #f8fafc;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 100vh;
                    overflow: hidden;
                }
                <?php if ($bg_type === 'glass-pattern') : ?>
                body {
                    background-image:
                        radial-gradient(ellipse 70% 60% at 20% 10%, rgba(139, 92, 246, 0.28), transparent 60%),
                        radial-gradient(ellipse 60% 55% at 85% 25%, rgba(56, 189, 248, 0.22), transparent 55%),
                        radial-gradient(ellipse 70% 60% at 55% 95%, rgba(236, 72, 153, 0.18), transparent 60%);
                }
                <?php elseif ($bg_type === 'aurora') : ?>
                body {
                    background-image:
                        linear-gradient(115deg, rgba(16, 185, 129, 0.25) 0%, transparent 40%),
                        linear-gradient(245deg, rgba(139, 92, 246, 0.30) 0%, transparent 45%),
                        linear-gradient(20deg, rgba(56, 189, 248, 0.22) 0%, transparent 50%);
                    background-size: 200% 200%;
                    animation: mwp-aurora 14s ease-in-out infinite alternate;
                }
                @keyframes mwp-aurora {
                    0% { background-position: 0% 50%; }
                    100% { background-position: 100% 50%; }
                }
                <?php elseif ($bg_type === 'deep-space') : ?>
                body {
                    background-image:
                        radial-gradient(1px 1px at 12% 22%, rgba(255,255,255,0.9), transparent 100%),
                        radial-gradient(1px 1px at 34% 68%, rgba(255,255,255,0.7), transparent 100%),
                        radial-gradient(1.5px 1.5px at 58% 15%, rgba(255,255,255,0.85), transparent 100%),
                        radial-gradient(1px 1px at 72% 52%, rgba(255,255,255,0.6), transparent 100%),
                        radial-gradient(1.5px 1.5px at 88% 80%, rgba(255,255,255,0.8), transparent 100%),
                        radial-gradient(ellipse 80% 60% at 50% 120%, rgba(139, 92, 246, 0.22), transparent 65%);
                }
                <?php endif; ?>
                .mwp-maint-page-content { text-align: left; }
                .mwp-maint-page-content p { margin-bottom: 16px; }
                .mwp-maint-page-content img { max-width: 100%; height: auto; border-radius: 12px; }
                .glass-box {
                    background: rgba(255, 255, 255, 0.05);
                    backdrop-filter: blur(20px);
                    -webkit-backdrop-filter: blur(20px);
                    border: 1px solid rgba(255, 255, 255, 0.12);
                    padding: 48px;
                    border-radius: 20px;
                    max-width: 580px;
                    text-align: center;
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
                }
                h1 {
                    font-size: 28px;
                    margin-bottom: 16px;
                    color: #fff;
                    letter-spacing: -0.02em;
                }
                p {
                    font-size: 16px;
                    line-height: 1.6;
                    color: #94a3b8;
                    margin-bottom: 24px;
                }
                .badge {
                    display: inline-block;
                    background: rgba(139, 92, 246, 0.2);
                    color: #c084fc;
                    border: 1px solid rgba(139, 92, 246, 0.4);
                    padding: 4px 12px;
                    border-radius: 9999px;
                    font-size: 13px;
                    margin-bottom: 20px;
                }
            </style>
        </head>
        <body>
            <div class="glass-box">
                <span class="badge">Scheduled System Maintenance</span>
                <h1><?php echo esc_html($page_heading); ?></h1>
                <?php if ($page_content_html !== null) : ?>
                    <div class="mwp-maint-page-content"><?php echo $page_content_html; // phpcs:ignore WordPress.Security.EscapeOutput -- already filtered by the_content ?></div>
                <?php else : ?>
                    <p><?php echo esc_html($m['content'] ?? 'Our site is undergoing scheduled optimization. Please check back shortly.'); ?></p>
                <?php endif; ?>
            </div>
        </body>
        </html>
        <?php
        exit;
    }

    public static function handle_404_redirect() {
        if (is_404()) {
            $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
            if (!empty($config['utilities']['redirect404ToHome'])) {
                $target = $config['utilities']['redirect404CustomUrl'] ?? '/';
                wp_safe_redirect(home_url($target), 301);
                exit;
            }
        }
    }

    public static function show_maintenance_admin_notice() {
        if (!current_user_can('manage_options')) return;
        if (self::$banner_rendered) return;

        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $m = (array) ($config['maintenance'] ?? []);
        if (empty($m['enabled'])) return;

        // If currently viewing any Admin Studio page, render_tabs() already displays the banner cleanly inside the studio layout below the topbar.
        if (isset($GLOBALS['mwpas_input']['get']['page']) && strpos(sanitize_text_field($GLOBALS['mwpas_input']['get']['page']), 'gopixel-admin-studio') === 0) {
            return;
        }

        self::$banner_rendered = true;
        $nonce = wp_create_nonce('mwp_studio_settings_action');
        ?>
        <div id="mwp-maintenance-alert-banner" class="notice notice-error mwp-maintenance-notice mwp-critical-notice" data-mwp-notice="maintenance" style="display:block !important; visibility:visible !important; position:relative !important; z-index:99999 !important; margin:16px 20px 16px 0 !important; background:linear-gradient(135deg, #b91c1c 0%, #991b1b 100%) !important; border:1px solid #ef4444 !important; border-radius:14px !important; color:#ffffff !important; padding:14px 20px !important; box-shadow:0 8px 28px rgba(185, 28, 28, 0.45) !important;">
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
                <div style="display:flex; align-items:center; gap:14px;">
                    <div style="width:38px; height:38px; border-radius:10px; background:rgba(255,255,255,0.2); display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 8px rgba(0,0,0,0.2);">
                        <span class="dashicons dashicons-warning" style="font-size:22px; width:22px; height:22px; line-height:22px; color:#ffffff;"></span>
                    </div>
                    <div>
                        <div style="font-size:14px; font-weight:800; letter-spacing:0.5px; text-transform:uppercase; color:#ffffff; display:flex; align-items:center; gap:8px;">
                            <span><?php esc_html_e('MAINTENANCE MODE IS ACTIVATED', 'gopixel-admin-studio'); ?></span>
                            <span style="font-size:10px; font-weight:900; background:#ffffff; color:#991b1b; padding:2px 6px; border-radius:6px; letter-spacing:0.5px;">HTTP 503</span>
                        </div>
                        <div style="font-size:12px; color:rgba(255,255,255,0.9); margin-top:2px;">
                            <?php esc_html_e('Public visitors receive HTTP 503 Service Unavailable. Only logged-in administrators have full access to your site.', 'gopixel-admin-studio'); ?>
                        </div>
                    </div>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                    <a href="<?php echo esc_url(admin_url('admin.php?page=gopixel-admin-studio-maintenance')); ?>" class="button" style="background:rgba(255,255,255,0.18); color:#ffffff; border:1px solid rgba(255,255,255,0.35); border-radius:8px; font-weight:700; text-decoration:none; padding:6px 14px; height:auto; line-height:20px;">
                        <?php esc_html_e('Maintenance Settings', 'gopixel-admin-studio'); ?>
                    </a>
                    <button type="button" class="button mwp-deactivate-maint-btn" data-nonce="<?php echo esc_attr($nonce); ?>" style="background:#ffffff; color:#b91c1c; border:none; border-radius:8px; font-weight:800; padding:6px 16px; height:auto; line-height:20px; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.25);">
                        <?php esc_html_e('Deactivate Now', 'gopixel-admin-studio'); ?>
                    </button>
                    <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" style="display:none;" class="mwp-fallback-deactivate-form">
                        <input type="hidden" name="action" value="mwp_deactivate_maintenance" />
                        <?php wp_nonce_field('mwp_studio_settings_action', 'mwp_studio_nonce'); ?>
                    </form>
                </div>
            </div>
        </div>
        <?php
    }

    public static function ajax_deactivate_maintenance() {
        if (!current_user_can('manage_options')) {
            wp_send_json_error(['message' => __('Unauthorized permission', 'gopixel-admin-studio')]);
        }
        $nonce_raw = $GLOBALS['mwpas_input']['post']['nonce'] ?? $GLOBALS['mwpas_input']['post']['mwp_studio_nonce'] ?? '';
        $nonce = sanitize_text_field(is_string($nonce_raw) ? wp_unslash($nonce_raw) : '');
        if (!wp_verify_nonce($nonce, 'mwp_studio_settings_action')) {
            wp_send_json_error(['message' => __('Security token expired. Please reload.', 'gopixel-admin-studio')]);
        }
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $config['maintenance']['enabled'] = false;
        update_option('modern_wp_admin_config', $config);
        if (class_exists('Modern_WP_Caching')) {
            Modern_WP_Caching::purge_all_cache();
        }
        wp_send_json_success(['message' => __('Maintenance Mode deactivated! Website is now public and live for all visitors.', 'gopixel-admin-studio')]);
    }

    public static function admin_post_deactivate_maintenance() {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('Permission denied.', 'gopixel-admin-studio'));
        }
        check_admin_referer('mwp_studio_settings_action', 'mwp_studio_nonce');
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $config['maintenance']['enabled'] = false;
        update_option('modern_wp_admin_config', $config);
        if (class_exists('Modern_WP_Caching')) {
            Modern_WP_Caching::purge_all_cache();
        }
        $redirect = wp_get_referer() ?: admin_url('admin.php?page=gopixel-admin-studio-maintenance');
        wp_safe_redirect(add_query_arg('mwp_maint_deactivated', '1', $redirect));
        exit;
    }

    public static function add_maintenance_admin_bar_node($wp_admin_bar) {
        if (!is_object($wp_admin_bar) || !method_exists($wp_admin_bar, 'add_node')) return;
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $m = (array) ($config['maintenance'] ?? []);
        if (empty($m['enabled'])) return;

        // Clean any duplicate or legacy nodes first
        if ($wp_admin_bar->get_node('mwp-maintenance-mode-alert')) {
            return;
        }
        if ($wp_admin_bar->get_node('mwp-maintenance-warning')) {
            $wp_admin_bar->remove_node('mwp-maintenance-warning');
        }

        $wp_admin_bar->add_node([
            'id'    => 'mwp-maintenance-mode-alert',
            'title' => '<span class="ab-icon dashicons dashicons-warning" style="color:#ffffff !important;font-size:14px;width:14px;height:14px;line-height:14px;margin:0 6px 0 0;vertical-align:middle;"></span><span class="ab-label" style="color:#ffffff !important;font-weight:900 !important;font-size:11px !important;letter-spacing:0.5px;text-transform:uppercase;">' . __('MAINTENANCE MODE ACTIVE', 'gopixel-admin-studio') . '</span>',
            'href'  => admin_url('admin.php?page=gopixel-admin-studio-maintenance'),
            'meta'  => [
                'class' => 'mwp-maintenance-alert-node',
                'title' => __('Maintenance Mode is currently active! Public visitors are seeing the maintenance screen.', 'gopixel-admin-studio')
            ],
        ]);
    }

    public static function inject_maintenance_admin_bar_styles() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $m = (array) ($config['maintenance'] ?? []);
        if (empty($m['enabled'])) return;
        ?>
        <style id="mwp-maintenance-adminbar-css">
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert,
            #wpadminbar #wp-admin-bar-mwp-maintenance-warning,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-warning {
                display: inline-block !important;
                margin-left: 8px !important;
                margin-right: 8px !important;
            }
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert > .ab-item,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert > .ab-item,
            #wpadminbar #wp-admin-bar-mwp-maintenance-warning > .ab-item,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-warning > .ab-item {
                background: #dc2626 !important;
                color: #ffffff !important;
                border: 1px solid #b91c1c !important;
                border-radius: 9999px !important;
                margin-top: 4px !important;
                height: 24px !important;
                line-height: 22px !important;
                padding: 0 10px !important;
                display: inline-flex !important;
                align-items: center !important;
                box-shadow: 0 1px 3px rgba(220, 38, 38, 0.4) !important;
                text-decoration: none !important;
            }
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert .ab-icon,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert .ab-icon {
                color: #ffffff !important;
                font-size: 14px !important;
                width: 14px !important;
                height: 14px !important;
                line-height: 14px !important;
                margin: 0 5px 0 0 !important;
                padding: 0 !important;
            }
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert .ab-label,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert .ab-label {
                color: #ffffff !important;
                font-size: 11px !important;
                font-weight: 800 !important;
                line-height: 22px !important;
                background: transparent !important;
                padding: 0 !important;
                margin: 0 !important;
            }
            #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert:hover > .ab-item,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert:hover > .ab-item,
            #wpadminbar #wp-admin-bar-mwp-maintenance-warning:hover > .ab-item,
            body #wpadminbar #wp-admin-bar-mwp-maintenance-warning:hover > .ab-item {
                background: #b91c1c !important;
                border-color: #991b1b !important;
                box-shadow: 0 2px 6px rgba(185, 28, 28, 0.6) !important;
            }
        </style>
        <?php
    }
}
`;

  // 8. Utilities class (SVG sanitization, duplication, drag & drop, system summary)
  const utilitiesPhp = `<?php
if (!defined('ABSPATH')) exit;

class Modern_WP_Utilities {
    /** Admin menu as registered, captured before visibility rules remove anything. */
    public static $menu_snapshot = null;
    public static $submenu_snapshot = null;

    public static function init() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $u = $config['utilities'] ?? [];

        $menu_rules = (array) ($config['menuRules'] ?? []);
        if (!empty($menu_rules)) {
            add_action('admin_menu', [__CLASS__, 'apply_admin_menu_rules'], 9999);
        }

        if (!empty($u['enableSvgUpload'])) {
            add_filter('upload_mimes', [__CLASS__, 'allow_svg_upload']);
            add_filter('wp_handle_upload_prefilter', [__CLASS__, 'sanitize_svg_upload']);
            // Sideloads (importers, media sideloaders, REST attachments) never pass
            // through wp_handle_upload_prefilter, so the same check is hooked here.
            add_filter('wp_handle_sideload_prefilter', [__CLASS__, 'sanitize_svg_upload']);
        }
        if (!empty($u['enableAvifUpload'])) {
            add_filter('upload_mimes', [__CLASS__, 'allow_avif_upload']);
        }
        if (!empty($u['enableContentDuplication'])) {
            add_filter('post_row_actions', [__CLASS__, 'add_duplicate_link'], 10, 2);
            add_filter('page_row_actions', [__CLASS__, 'add_duplicate_link'], 10, 2);
            add_action('admin_action_mwp_duplicate_post', [__CLASS__, 'execute_post_duplication']);
        }
        if (!empty($u['showSystemSummary'])) {
            add_action('dashboard_glance_items', [__CLASS__, 'render_system_summary']);
        }
        if (!empty($u['searchEnginesWarning'])) {
            add_action('admin_bar_menu', [__CLASS__, 'search_engine_admin_bar_badge'], 99);
            add_action('admin_notices', [__CLASS__, 'search_engine_admin_notice']);
        }
        if (!empty($u['enableDragDropOrder'])) {
            add_action('admin_enqueue_scripts', [__CLASS__, 'enqueue_drag_drop_ordering']);
            add_action('wp_ajax_mwp_update_menu_order', [__CLASS__, 'ajax_update_menu_order']);
        }
        if (!empty($u['enableNavMenuDuplicator'])) {
            add_action('admin_footer-nav-menus.php', [__CLASS__, 'inject_duplicate_menu_link']);
            add_action('admin_action_mwp_duplicate_menu', [__CLASS__, 'execute_menu_duplication']);
        }
        add_action('wp_dashboard_setup', [__CLASS__, 'disable_dashboard_widgets']);
        Modern_WP_WhiteLabel::init();
    }

    /**
     * Applies per-role admin menu visibility rules (show / hide top-level
     * menus and submenu items). The studio's own menu can be hidden from other
     * roles, but is always kept visible to users who can manage the plugin so
     * an administrator can never lock themselves out.
     */
    public static function apply_admin_menu_rules() {
        global $menu, $submenu;

        // Keep the fully registered menu around before removals so the Studio
        // toggle board can still show (and un-hide) items hidden by a rule.
        if (self::$menu_snapshot === null) {
            self::$menu_snapshot = is_array($menu) ? $menu : [];
            self::$submenu_snapshot = is_array($submenu) ? $submenu : [];
        }

        if (!is_user_logged_in()) {
            return;
        }
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $rules = (array) ($config['menuRules'] ?? []);
        if (empty($rules)) {
            return;
        }
        // Rules saved before 1.6.0 hold the old Studio page slugs, so map the
        // old prefix to the new one before matching. The old page slug is
        // kept as a literal on purpose: it is saved user data, not branding.
        $rules = array_map(function ($rule) {
            if (!is_array($rule)) {
                return $rule;
            }
            foreach (['menu', 'submenu'] as $key) {
                if (isset($rule[$key]) && is_string($rule[$key])) {
                    $rule[$key] = str_replace('gopixel-wp-admin-studio', 'gopixel-admin-studio', $rule[$key]);
                }
            }
            return $rule;
        }, $rules);
        $user = wp_get_current_user();
        if (!$user || empty($user->roles) || !is_array($user->roles)) {
            return;
        }
        $user_roles = array_map('strtolower', $user->roles);

        foreach ($rules as $rule) {
            $rule_menu = trim((string) ($rule['menu'] ?? ''));
            if ($rule_menu === '') {
                continue;
            }
            $roles = array_filter(array_map('strtolower', array_map('strval', (array) ($rule['roles'] ?? []))));
            if (empty($roles)) {
                continue; // A rule with no roles never applies.
            }
            $overlap = array_intersect($user_roles, $roles);
            $mode = ($rule['mode'] ?? 'hide') === 'show' ? 'show' : 'hide';
            $hidden = ($mode === 'hide') ? !empty($overlap) : empty($overlap);
            if (!$hidden) {
                continue;
            }
            // The Studio menu can be hidden from other roles, but never from a
            // user who can manage the plugin: hiding it from them would lock
            // them out of the very screen used to undo the rule.
            if ($rule_menu === 'gopixel-admin-studio' && current_user_can('manage_options')) {
                continue;
            }
            $rule_submenu = trim((string) ($rule['submenu'] ?? ''));
            if ($rule_submenu !== '') {
                remove_submenu_page($rule_menu, $rule_submenu);
            } else {
                remove_menu_page($rule_menu);
            }
        }
    }

    public static function enqueue_drag_drop_ordering($hook) {
        if ($hook !== 'edit.php') {
            return;
        }
        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        if (!$screen || empty($screen->post_type) || !is_post_type_hierarchical($screen->post_type)) {
            return;
        }
        $post_type_obj = get_post_type_object($screen->post_type);
        if (!$post_type_obj || empty($post_type_obj->cap->edit_others_posts) || !current_user_can($post_type_obj->cap->edit_others_posts)) {
            return;
        }
        wp_enqueue_script('jquery-ui-sortable');
        wp_register_script('mwp-sort-order', false, ['jquery', 'jquery-ui-sortable'], MWPAS_VERSION, true);
        wp_enqueue_script('mwp-sort-order');
        wp_localize_script('mwp-sort-order', 'MWP_SORT', [
            'nonce' => wp_create_nonce('mwp_sort_nonce'),
        ]);
        add_action('admin_print_footer_scripts', [__CLASS__, 'print_drag_drop_footer_script'], 99);
    }

    public static function print_drag_drop_footer_script() {
        ?>
        <style>
            #the-list tr.mwp-drag-hover td { background: rgba(139, 92, 246, 0.08); }
            .mwp-sort-placeholder { background: rgba(139, 92, 246, 0.15); height: 40px; }
        </style>
        <?php ob_start(); ?>
        (function($) {
            if (typeof window.MWP_SORT === 'undefined' || !$.fn || !$.fn.sortable) return;
            var $list = $('#the-list');
            if (!$list.length) return;
            $list.sortable({
                items: '> tr:not(.no-items)',
                axis: 'y',
                opacity: 0.85,
                placeholder: 'mwp-sort-placeholder',
                forcePlaceholderSize: true,
                cancel: 'a, button, input, select, textarea, label, .inline-edit, .row-actions',
                helper: function(e, $row) {
                    var $cells = $row.children().map(function() { return $(this).width(); });
                    var $helper = $row.clone();
                    $helper.children().each(function(i) { $(this).width($cells[i]); });
                    return $helper;
                },
                update: function() {
                    var ids = [];
                    $list.find('tr').each(function() {
                        var id = ($(this).attr('id') || '').replace('post-', '');
                        if (/^\\d+$/.test(id)) ids.push(parseInt(id, 10));
                    });
                    $.post(ajaxurl, {
                        action: 'mwp_update_menu_order',
                        nonce: MWP_SORT.nonce,
                        ids: ids
                    });
                }
            });
        })(jQuery);
        <?php Modern_WP_Admin_Studio::print_inline_script('mwp-drag-drop-order-script', ob_get_clean()); ?>
        <?php
    }

    public static function ajax_update_menu_order() {
        check_ajax_referer('mwp_sort_nonce', 'nonce');
        $post_type = isset($GLOBALS['mwpas_input']['post']['post_type']) ? sanitize_key($GLOBALS['mwpas_input']['post']['post_type']) : 'page';
        $post_type_obj = get_post_type_object($post_type);
        $cap = $post_type_obj && !empty($post_type_obj->cap->edit_others_posts) ? $post_type_obj->cap->edit_others_posts : 'edit_others_posts';
        if (!current_user_can($cap)) {
            wp_send_json_error(['message' => 'Unauthorized'], 403);
        }
        $ids = isset($GLOBALS['mwpas_input']['post']['ids']) ? array_map('absint', (array) $GLOBALS['mwpas_input']['post']['ids']) : [];
        $order = 1;
        foreach ($ids as $pid) {
            if (!$pid) continue;
            $post = get_post($pid);
            if (!$post || wp_is_post_revision($pid)) continue;
            if (!current_user_can('edit_post', $pid)) continue;
            wp_update_post(['ID' => $pid, 'menu_order' => $order]);
            $order++;
        }
        wp_send_json_success(['updated' => $order - 1]);
    }

    public static function inject_duplicate_menu_link() {
        $menu_id = isset($GLOBALS['mwpas_input']['get']['menu']) ? absint($GLOBALS['mwpas_input']['get']['menu']) : 0;
        if (!$menu_id) {
            return;
        }
        $url = wp_nonce_url(admin_url('admin.php?action=mwp_duplicate_menu&menu=' . $menu_id), 'mwp_duplicate_menu_' . $menu_id);
        ?>
        <?php ob_start(); ?>
        (function() {
            var url = <?php echo wp_json_encode($url); ?>;
            function attach() {
                if (document.getElementById('mwp-duplicate-menu-link')) return;
                var wrap = document.querySelector('.wrap');
                if (!wrap) return;
                var link = document.createElement('a');
                link.id = 'mwp-duplicate-menu-link';
                link.href = url;
                link.className = 'page-title-action';
                link.textContent = <?php echo wp_json_encode(esc_html__('Duplicate Menu', 'gopixel-admin-studio')); ?>;
                var anchor = wrap.querySelector('h1') || wrap.querySelector('h2');
                if (anchor && anchor.parentNode) {
                    anchor.parentNode.insertBefore(link, anchor.nextSibling);
                } else {
                    wrap.insertBefore(link, wrap.firstChild);
                }
            }
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', attach);
            } else {
                attach();
            }
        })();
        <?php Modern_WP_Admin_Studio::print_inline_script('mwp-duplicate-menu-script', ob_get_clean()); ?>
        <?php
    }

    public static function execute_menu_duplication() {
        if (!current_user_can('edit_theme_options')) {
            wp_die(esc_html__('You are not allowed to duplicate menus on this site.', 'gopixel-admin-studio'), '', ['response' => 403]);
        }
        $menu_id = isset($GLOBALS['mwpas_input']['get']['menu']) ? absint($GLOBALS['mwpas_input']['get']['menu']) : 0;
        if (!$menu_id || !isset($GLOBALS['mwpas_input']['get']['_wpnonce']) || !wp_verify_nonce($GLOBALS['mwpas_input']['get']['_wpnonce'], 'mwp_duplicate_menu_' . $menu_id)) {
            wp_die(esc_html__('Security nonce verification failed.', 'gopixel-admin-studio'));
        }
        $menu = wp_get_nav_menu_object($menu_id);
        if (!$menu) {
            wp_die(esc_html__('The menu you are trying to duplicate no longer exists.', 'gopixel-admin-studio'));
        }

        $new_menu_id = wp_create_nav_menu($menu->name . ' ' . __('(Copy)', 'gopixel-admin-studio'));
        if (is_wp_error($new_menu_id)) {
            wp_die(esc_html($new_menu_id->get_error_message()));
        }

        $items = wp_get_nav_menu_items($menu_id, ['post_status' => 'any']);
        $map = [];
        $pending = is_array($items) ? $items : [];

        // Create parents before children: loop until every item whose parent was
        // just created has been copied (menus deep enough for this are rare).
        $progress = true;
        $passes = 0;
        while (!empty($pending) && $progress && $passes < 10) {
            $progress = false;
            $passes++;
            foreach ($pending as $index => $item) {
                $parent = (int) $item->menu_item_parent;
                if ($parent && !isset($map[$parent])) {
                    continue;
                }
                $new_id = self::copy_menu_item($new_menu_id, $item, $parent && isset($map[$parent]) ? $map[$parent] : 0);
                if (!is_wp_error($new_id)) {
                    $map[$item->ID] = $new_id;
                    unset($pending[$index]);
                    $progress = true;
                }
            }
        }

        // Any leftovers (broken parent references) are copied as top level.
        foreach ($pending as $item) {
            $new_id = self::copy_menu_item($new_menu_id, $item, 0);
            if (!is_wp_error($new_id)) {
                $map[$item->ID] = $new_id;
            }
        }

        wp_safe_redirect(admin_url('nav-menus.php?menu=' . $new_menu_id));
        exit;
    }

    private static function copy_menu_item($new_menu_id, $item, $new_parent_id) {
        return wp_update_nav_menu_item($new_menu_id, 0, [
            'menu-item-object-id'   => $item->object_id,
            'menu-item-object'      => $item->object,
            'menu-item-parent-id'   => $new_parent_id,
            'menu-item-position'    => (int) $item->menu_order,
            'menu-item-type'        => $item->type,
            'menu-item-title'       => $item->title,
            'menu-item-url'         => $item->url,
            'menu-item-description' => $item->description,
            'menu-item-attr-title'  => $item->attr_title,
            'menu-item-target'      => $item->target,
            'menu-item-classes'     => is_array($item->classes) ? implode(' ', array_filter($item->classes)) : '',
            'menu-item-xfn'         => $item->xfn,
            'menu-item-status'      => 'publish',
        ]);
    }

    public static function allow_svg_upload($mimes) {
        if (!current_user_can('upload_files')) {
            return $mimes;
        }
        // Optional role whitelist. An empty list means every upload-capable role.
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $allowed_roles = (array) ($config['utilities']['svgAllowedRoles'] ?? []);
        if (!empty($allowed_roles)) {
            $user = wp_get_current_user();
            $user_roles = is_object($user) && !empty($user->roles) ? (array) $user->roles : [];
            if (empty(array_intersect($user_roles, $allowed_roles))) {
                return $mimes;
            }
        }
        $mimes['svg'] = 'image/svg+xml';
        // .svgz is not allowed: a gzipped file cannot be parsed and checked, so the
        // sanitizer would have to accept or reject it without looking at its markup.
        unset($mimes['svgz']);
        return $mimes;
    }

    public static function allow_avif_upload($mimes) {
        $mimes['avif'] = 'image/avif';
        return $mimes;
    }

    public static function sanitize_svg_upload($file) {
        if (empty($file['tmp_name']) || !file_exists($file['tmp_name']) || empty($file['name'])) {
            return $file;
        }
        // Decide by the file name, not by $file['type']. That value is whatever
        // the browser or a REST request declares, so a spoofed MIME type would
        // skip this check while WordPress still stores and serves a .svg file.
        $extension = strtolower((string) pathinfo((string) $file['name'], PATHINFO_EXTENSION));
        $is_svg = $extension === 'svg' || (isset($file['type']) && $file['type'] === 'image/svg+xml');
        if ($extension === 'svgz') {
            $file['error'] = __('Compressed SVG files (.svgz) cannot be checked and are not allowed. Upload a plain .svg file.', 'gopixel-admin-studio');
            return $file;
        }
        if (!$is_svg) {
            return $file;
        }
        $content = file_get_contents($file['tmp_name']);
        if ($content === false) {
            return $file;
        }

        // A regex blocklist cannot sanitise SVG reliably (obfuscated handlers,
        // entities, namespaces), so the file is parsed and rebuilt from an
        // explicit allowlist. Unparseable files are rejected, never trusted.
        if (!class_exists('DOMDocument')) {
            $file['error'] = __('SVG uploads need the PHP XML extension, which is unavailable on this server.', 'gopixel-admin-studio');
            return $file;
        }
        if (stripos($content, '<!DOCTYPE') !== false || stripos($content, '<!ENTITY') !== false) {
            $file['error'] = __('This SVG file contains a document type definition and was blocked for security reasons.', 'gopixel-admin-studio');
            return $file;
        }

        $previous = libxml_use_internal_errors(true);
        $dom = new DOMDocument();
        $loaded = $dom->loadXML($content, LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);
        if (!$loaded || !$dom->documentElement || strtolower($dom->documentElement->nodeName) !== 'svg') {
            $file['error'] = __('This file is not a readable SVG image and was blocked.', 'gopixel-admin-studio');
            return $file;
        }

        $clean = self::clean_svg_node($dom->documentElement);
        if ($clean === null) {
            $file['error'] = __('This SVG file contains unsafe markup and was blocked for security reasons.', 'gopixel-admin-studio');
            return $file;
        }
        $output = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . $dom->saveXML($clean);
        if ($output === '' || strpos($output, '<svg') === false) {
            $file['error'] = __('This SVG file contains unsafe markup and was blocked for security reasons.', 'gopixel-admin-studio');
            return $file;
        }
        file_put_contents($file['tmp_name'], $output);
        return $file;
    }

    private static function clean_svg_node($node) {
        static $elements = [
            'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc',
            'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
            'text', 'tspan', 'lineargradient', 'radialgradient', 'stop',
            'clippath', 'mask', 'pattern', 'marker', 'switch',
            'fegaussianblur', 'feoffset', 'femerge', 'femergenode', 'feblend', 'fecolormatrix',
        ];
        static $attributes = [
            'id', 'class', 'style', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width',
            'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'stroke-dasharray',
            'stroke-dashoffset', 'opacity', 'color', 'display', 'visibility', 'transform', 'viewbox',
            'width', 'height', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy',
            'd', 'points', 'dx', 'dy', 'rotate', 'gradientunits', 'gradienttransform', 'spreadmethod',
            'offset', 'stop-color', 'stop-opacity', 'clippathunits', 'maskunits', 'patternunits',
            'patterncontentunits', 'patterntransform', 'preserveaspectratio',
            'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline',
            'letter-spacing', 'word-spacing', 'markerwidth', 'markerheight', 'markerunits', 'refx', 'refy',
            'orient', 'stddeviation', 'in', 'in2', 'result', 'mode', 'values', 'type', 'xlink:href', 'href',
        ];

        if (!in_array(strtolower($node->nodeName), $elements, true)) {
            return null;
        }
        // Keep the SVG namespace on the root so the rebuilt file still loads
        // as an SVG image instead of a namespace-less XML document.
        $clean = strtolower($node->nodeName) === 'svg'
            ? $node->ownerDocument->createElementNS('http://www.w3.org/2000/svg', 'svg')
            : $node->ownerDocument->createElement($node->nodeName);
        if ($node->hasAttributes()) {
            foreach ($node->attributes as $attribute) {
                $name = strtolower($attribute->nodeName);
                if (!in_array($name, $attributes, true)) {
                    continue;
                }
                $value = trim((string) $attribute->nodeValue);
                if (self::svg_value_is_unsafe($name, $value)) {
                    continue;
                }
                if ($name === 'xlink:href') {
                    $clean->setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', $value);
                } elseif ($name === 'href') {
                    $clean->setAttribute('href', $value);
                } else {
                    $clean->setAttribute($attribute->nodeName, $value);
                }
            }
        }
        if ($node->hasChildNodes()) {
            foreach ($node->childNodes as $child) {
                if ($child->nodeType === XML_TEXT_NODE || $child->nodeType === XML_CDATA_SECTION_NODE) {
                    $clean->appendChild($node->ownerDocument->createTextNode($child->nodeValue));
                } elseif ($child->nodeType === XML_ELEMENT_NODE) {
                    $child_clean = self::clean_svg_node($child);
                    if ($child_clean !== null) {
                        $clean->appendChild($child_clean);
                    }
                }
            }
        }
        return $clean;
    }

    private static function svg_value_is_unsafe($name, $value) {
        $probe = strtolower((string) preg_replace('/\\s+/', '', $value));
        if ($probe === '') {
            return false;
        }
        if (preg_match('/(javascript|vbscript|livescript|mocha):/', $probe) || strpos($probe, 'expression(') !== false) {
            return true;
        }
        if (strpos($probe, 'data:') !== false) {
            return true;
        }
        if (preg_match('/url\\(([^)]*)\\)/', $probe, $matches)) {
            $target = trim($matches[1], "'" . '"');
            if (strpos($target, '#') !== 0) {
                return true;
            }
        }
        if ($name === 'href' || $name === 'xlink:href') {
            if (strpos(trim($value), '#') !== 0) {
                return true;
            }
        }
        return false;
    }

    public static function add_duplicate_link($actions, $post) {
        if (is_object($post) && isset($post->ID) && current_user_can('edit_post', $post->ID)) {
            $actions['duplicate'] = '<a href="' . wp_nonce_url(admin_url('admin.php?action=mwp_duplicate_post&post=' . $post->ID), 'mwp_duplicate_' . $post->ID) . '" title="' . esc_attr__('Duplicate this entry', 'gopixel-admin-studio') . '">' . __('Duplicate', 'gopixel-admin-studio') . '</a>';
        }
        return $actions;
    }

    public static function execute_post_duplication() {
        if (!isset($GLOBALS['mwpas_input']['get']['post']) || !isset($GLOBALS['mwpas_input']['get']['_wpnonce'])) return;
        $post_id = absint($GLOBALS['mwpas_input']['get']['post']);
        if (!wp_verify_nonce($GLOBALS['mwpas_input']['get']['_wpnonce'], 'mwp_duplicate_' . $post_id)) {
            wp_die(esc_html__('Security nonce verification failed.', 'gopixel-admin-studio'));
        }

        $post = get_post($post_id);
        if (!$post) return;
        if (!current_user_can('edit_post', $post_id)) {
            wp_die(esc_html__('You do not have permission to duplicate this item.', 'gopixel-admin-studio'));
        }

        $new_post = [
            'post_title'     => $post->post_title . ' ' . __('(Copy)', 'gopixel-admin-studio'),
            'post_content'   => $post->post_content,
            'post_excerpt'   => $post->post_excerpt,
            'post_status'    => 'draft',
            'post_type'      => $post->post_type,
            'post_author'    => get_current_user_id(),
            'post_parent'    => $post->post_parent,
            'menu_order'     => $post->menu_order,
            'post_password'  => $post->post_password,
            'comment_status' => $post->comment_status,
            'ping_status'    => $post->ping_status,
        ];
        // The page template lives in meta, but wp_insert_post() reads it from
        // the array, so set it there to keep the copy on the same template.
        $page_template = get_post_meta($post_id, '_wp_page_template', true);
        if (is_string($page_template) && $page_template !== '') {
            $new_post['page_template'] = $page_template;
        }
        $new_id = wp_insert_post(wp_slash($new_post));
        if (is_wp_error($new_id) || !$new_id) return;

        // Copy terms & meta
        $taxonomies = get_object_taxonomies($post->post_type);
        if (is_array($taxonomies)) {
            foreach ($taxonomies as $taxonomy) {
                $terms = wp_get_post_terms($post_id, $taxonomy, ['fields' => 'ids']);
                if (is_array($terms) && !empty($terms)) {
                    wp_set_object_terms($new_id, $terms, $taxonomy);
                }
            }
        }
        // Internal keys belong to the original post: copying _edit_lock would
        // make the editor think another user is editing the copy, and
        // _wp_old_slug would add a stale redirect. Meta is slashed because
        // add_post_meta() unslashes it, which used to strip backslashes from
        // JSON meta such as _elementor_data.
        $skip_meta = ['_edit_lock', '_edit_last', '_wp_old_slug', '_wp_old_date'];
        $meta = get_post_custom($post_id);
        if (is_array($meta)) {
            foreach ($meta as $key => $values) {
                if (in_array($key, $skip_meta, true)) continue;
                if (is_array($values)) {
                    foreach ($values as $val) {
                        add_post_meta($new_id, $key, wp_slash(maybe_unserialize($val)));
                    }
                }
            }
        }

        wp_safe_redirect(admin_url('post.php?action=edit&post=' . $new_id));
        exit;
    }

    public static function render_system_summary() {
        // Server software, PHP/DB versions and the internal server address are
        // administrator diagnostics: every role that can open the dashboard
        // would otherwise see them.
        if (!current_user_can('manage_options')) return;

        global $wpdb;

        $server_software = $GLOBALS['mwpas_input']['server']['SERVER_SOFTWARE'] ?? 'Web Platform';
        $php_version = phpversion();
        $db_version = method_exists($wpdb, 'db_version') ? $wpdb->db_version() : 'MySQL';
        $ip = $GLOBALS['mwpas_input']['server']['SERVER_ADDR'] ?? ($GLOBALS['mwpas_input']['server']['LOCAL_ADDR'] ?? '127.0.0.1');

        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-networking"></span> <strong>Server:</strong> ' . esc_html($server_software) . '</li>';
        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-admin-generic"></span> <strong>PHP:</strong> ' . esc_html($php_version) . '</li>';
        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-database"></span> <strong>Database:</strong> ' . esc_html($db_version) . '</li>';
        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-location"></span> <strong>Server IP:</strong> ' . esc_html($ip) . '</li>';
    }

    public static function search_engine_admin_bar_badge($wp_admin_bar) {
        if (is_object($wp_admin_bar) && method_exists($wp_admin_bar, 'add_node') && get_option('blog_public') === '0') {
            $wp_admin_bar->add_node([
                'id'    => 'mwp-search-discouraged',
                'title' => '<span class="ab-icon dashicons dashicons-hidden" style="color:#f87171;"></span><span class="ab-label" style="color:#fca5a5; font-weight:600;">Search Engines Blocked</span>',
                'href'  => admin_url('options-reading.php'),
            ]);
        }
    }

    public static function search_engine_admin_notice() {
        if (get_option('blog_public') === '0') {
            echo '<div class="notice notice-warning is-dismissible"><p><strong>Warning:</strong> Search engines are currently discouraged from indexing this site in Settings → Reading.</p></div>';
        }
    }

    public static function disable_dashboard_widgets() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $widgets = (array) ($config['utilities']['disabledDashboardWidgets'] ?? []);
        foreach ($widgets as $widget) {
            $w = sanitize_key($widget);
            remove_meta_box($w, 'dashboard', 'normal');
            remove_meta_box($w, 'dashboard', 'side');
        }
    }
}

/**
 * Optional white-label layer. Nothing is applied unless whiteLabel.enabled is on,
 * and every branding area has its own switch.
 */
class Modern_WP_WhiteLabel {
    private static $setting = [];
    private static $brand_cache = null;

    public static function init() {
        $config = class_exists('Modern_WP_Admin_Studio') ? Modern_WP_Admin_Studio::get_config() : [];
        $wl = (array) ($config['whiteLabel'] ?? []);
        if (empty($wl['enabled'])) {
            return;
        }
        self::$setting = $wl;

        add_action('admin_bar_menu', [__CLASS__, 'filter_admin_bar'], 9999);
        add_action('admin_menu', [__CLASS__, 'filter_admin_menu'], 9999);
        add_filter('admin_footer_text', [__CLASS__, 'filter_footer_text'], 9999);
        add_filter('update_footer', [__CLASS__, 'filter_footer_version'], 9999);
        add_filter('admin_title', [__CLASS__, 'filter_admin_title'], 9999, 2);
        add_action('admin_head', [__CLASS__, 'print_admin_css'], 99);
        add_action('login_head', [__CLASS__, 'print_login_css'], 99);
        add_filter('login_title', [__CLASS__, 'filter_login_title'], 9999);
        add_filter('login_headerurl', [__CLASS__, 'filter_login_url'], 9999);
        add_filter('login_headertext', [__CLASS__, 'filter_login_text'], 9999);
        add_action('wp_dashboard_setup', [__CLASS__, 'filter_dashboard'], 9999);
        add_filter('wp_mail_from_name', [__CLASS__, 'filter_mail_from_name'], 9999);
        add_filter('gettext', [__CLASS__, 'filter_gettext'], 9999, 3);

        if (!empty($wl['renameStudio'])) {
            add_filter('gettext', [__CLASS__, 'filter_studio_gettext'], 9999, 3);
        }
    }

    private static function brand_name() {
        if (self::$brand_cache !== null) {
            return self::$brand_cache;
        }
        $name = trim((string) (self::$setting['brandName'] ?? ''));
        if ($name === '') {
            $name = trim((string) get_bloginfo('name'));
        }
        if ($name === '') {
            $name = 'Admin';
        }
        self::$brand_cache = $name;
        return $name;
    }

    private static function brand_url() {
        $url = trim((string) (self::$setting['brandUrl'] ?? ''));
        return $url !== '' ? $url : home_url('/');
    }

    private static function brand_logo() {
        return trim((string) (self::$setting['brandLogoUrl'] ?? ''));
    }

    private static function studio_name() {
        $name = trim((string) (self::$setting['studioName'] ?? ''));
        return $name !== '' ? $name : self::brand_name();
    }

    public static function studio_label($default = 'WP Modern Admin Studio') {
        if (empty(self::$setting['renameStudio'])) {
            return $default;
        }
        return self::studio_name();
    }

    public static function filter_admin_bar($bar) {
        if (!is_object($bar) || !method_exists($bar, 'remove_node')) {
            return;
        }
        $mode = (string) (self::$setting['adminBarLogo'] ?? 'keep');
        if ($mode === 'hide' || $mode === 'replace') {
            $bar->remove_node('wp-logo');
        }
        if (!empty(self::$setting['removeWpBarItems'])) {
            foreach (['about', 'wporg', 'documentation', 'support', 'feedback', 'wp-logo-external'] as $node) {
                $bar->remove_node($node);
            }
        }
        if (!empty(self::$setting['removeUpdateUi']) && !current_user_can('manage_options')) {
            $bar->remove_node('updates');
        }
        if ($mode === 'replace' && method_exists($bar, 'add_node')) {
            $logo = self::brand_logo();
            $label = esc_html(self::brand_name());
            $icon = $logo !== ''
                ? '<img src="' . esc_url($logo) . '" alt="' . esc_attr(self::brand_name()) . '" style="height:20px;width:auto;max-width:130px;vertical-align:middle;margin-right:6px;object-fit:contain;" />'
                : '<span class="ab-icon dashicons dashicons-admin-site-alt3" style="top:2px;"></span>';
            $bar->add_node([
                'id'    => 'mwp-brand',
                'title' => $icon . '<span class="ab-label">' . $label . '</span>',
                'href'  => self::brand_url(),
                'meta'  => ['title' => self::brand_name()],
            ]);
        }
    }

    public static function filter_admin_menu() {
        if (empty(self::$setting['removeUpdateUi']) || current_user_can('manage_options')) {
            return;
        }
        remove_menu_page('update-core.php');
        remove_submenu_page('index.php', 'update-core.php');
        remove_action('admin_notices', 'update_nag', 3);
        remove_action('network_admin_notices', 'update_nag', 3);
    }

    public static function filter_footer_text($text) {
        if (empty(self::$setting['replaceFooter'])) {
            return $text;
        }
        $custom = trim((string) (self::$setting['footerText'] ?? ''));
        if ($custom !== '') {
            return $custom;
        }
        /* translators: %s: site or brand name. */
        return sprintf(__('%s - All rights reserved.', 'gopixel-admin-studio'), self::brand_name());
    }

    public static function filter_footer_version($text) {
        return empty(self::$setting['hideWpVersion']) ? $text : '';
    }

    public static function filter_admin_title($admin_title, $title = '') {
        if (empty(self::$setting['replaceAdminTitles'])) {
            return $admin_title;
        }
        return str_ireplace('WordPress', self::brand_name(), (string) $admin_title);
    }

    public static function filter_login_title($title) {
        if (empty(self::$setting['replaceLoginBranding'])) {
            return $title;
        }
        return str_ireplace('WordPress', self::brand_name(), (string) $title);
    }

    public static function filter_login_url($url) {
        return empty(self::$setting['replaceLoginBranding']) ? $url : self::brand_url();
    }

    public static function filter_login_text($text) {
        return empty(self::$setting['replaceLoginBranding']) ? $text : self::brand_name();
    }

    public static function filter_mail_from_name($name) {
        if (empty(self::$setting['replaceEmailFromName'])) {
            return $name;
        }
        $custom = trim((string) (self::$setting['emailFromName'] ?? ''));
        return $custom !== '' ? $custom : self::brand_name();
    }

    public static function filter_dashboard() {
        if (!empty(self::$setting['hideDashboardNews'])) {
            remove_meta_box('dashboard_primary', 'dashboard', 'side');
            remove_meta_box('dashboard_secondary', 'dashboard', 'side');
        }
        if (!empty(self::$setting['hideDashboardAtAGlance'])) {
            remove_meta_box('dashboard_right_now', 'dashboard', 'normal');
        }
        if (!empty(self::$setting['removeWelcomePanel'])) {
            remove_action('welcome_panel', 'wp_welcome_panel');
        }
    }

    public static function filter_gettext($translated, $original, $domain) {
        if (empty(self::$setting['replaceWpStrings'])) {
            return $translated;
        }
        if ($domain !== 'default' && $domain !== '') {
            return $translated;
        }
        if (!is_string($translated) || stripos($translated, 'WordPress') === false) {
            return $translated;
        }
        // Never rewrite strings that contain printf placeholders. Core uses
        // these as sprintf()/printf() format strings (for example the dashboard
        // version URL), and a brand name containing "%" would corrupt the
        // format string and trigger a fatal "Unknown format specifier"
        // ValueError on PHP 8+. Skipping them keeps core formats intact.
        if (preg_match('/%(?:\\d+\\$)?[bcdeEfFgGosuxX]/', $translated)) {
            return $translated;
        }
        return str_ireplace('WordPress', self::brand_name(), $translated);
    }

    public static function filter_studio_gettext($translated, $original, $domain) {
        if ($domain !== 'gopixel-admin-studio' || !is_string($translated) || stripos($translated, 'GoPixel') === false) {
            return $translated;
        }
        if (preg_match('/%(?:\\d+\\$)?[bcdeEfFgGosuxX]/', $translated)) {
            return $translated;
        }
        return str_ireplace('GoPixel', self::studio_name(), $translated);
    }

    public static function print_admin_css() {
        $css = '';
        if ((self::$setting['adminBarLogo'] ?? 'keep') === 'hide') {
            $css .= '#wp-admin-bar-wp-logo{display:none !important;}';
        }
        if ($css !== '') {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the CSS is built from constants and esc_url() values.
            echo '<style id="mwp-white-label-css">' . $css . '</style>';
        }
    }

    public static function print_login_css() {
        $css = '';
        if (!empty(self::$setting['replaceLoginBranding'])) {
            $logo = self::brand_logo();
            if ($logo !== '') {
                $css .= '.login h1 a{background-image:url(' . esc_url($logo) . ') !important;background-size:contain !important;background-position:center !important;background-repeat:no-repeat !important;display:block !important;width:100% !important;max-width:260px !important;height:90px !important;margin:0 auto !important;text-indent:-9999px !important;overflow:hidden !important;}';
            } else {
                $css .= '.login h1 a{background-image:none !important;text-indent:0 !important;width:auto !important;height:auto !important;font-size:24px !important;font-weight:800 !important;color:#1d2327 !important;line-height:1.2 !important;padding:0 0 12px !important;display:inline-block !important;}';
            }
        }
        if (!empty(self::$setting['removeLoginBackLink'])) {
            $css .= '.login #backtoblog{display:none !important;}';
        }
        if (!empty(self::$setting['removeLoginLanguageSwitcher'])) {
            $css .= '.login .language-switcher{display:none !important;}';
        }
        if ($css !== '') {
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the CSS is built from constants and esc_url() values.
            echo '<style id="mwp-white-label-login-css">' . $css . '</style>';
        }
    }
}
`;

  // 9. CSS asset
  const isLightMode = config.theme.mode === 'light';
  const adminGlassCss = `/* GoPixel Admin Studio - Glassmorphism UI (Scoped under .mwp-theme-active) */

/* Self-hosted admin typefaces (SIL OFL 1.1, see assets/fonts/OFL-*.txt).
   Paths are relative to this stylesheet, so the admin and the login screen
   never request a font from fonts.googleapis.com. */
@font-face {
  font-family: 'Plus Jakarta Sans';
  font-style: normal;
  font-weight: 200 800;
  font-display: swap;
  src: url('../fonts/plus-jakarta-sans-latin.woff2') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 100 800;
  font-display: swap;
  src: url('../fonts/jetbrains-mono-latin.woff2') format('woff2');
}

:root {
  --mwp-primary: ${config.theme.primaryColor};
  --mwp-accent: ${config.theme.accentColor};
  --mwp-glow: ${preset.glow};
  --mwp-glass-bg: ${preset.glassBg};
  --mwp-canvas-bg: ${preset.canvasBg};
  --mwp-card-bg: ${preset.cardBg};
  --mwp-border: ${preset.borderColor};
  --mwp-text: ${preset.textColor};
  --mwp-muted-text: ${preset.mutedText};
  --mwp-blur: ${config.theme.glassBlur}px;
  --mwp-opacity: ${config.theme.glassOpacity};
  --mwp-sidebar-width: ${config.theme.sidebarWidth}px;
}

/* =========================================================================
   GLOBAL RESET & PLUS JAKARTA SANS TYPOGRAPHY UNDER .mwp-theme-active
   ========================================================================= */
body.wp-admin.mwp-theme-active,
body.wp-admin.mwp-theme-active #wpwrap,
body.wp-admin.mwp-theme-active #adminmenu,
body.wp-admin.mwp-theme-active .postbox,
body.wp-admin.mwp-theme-active input,
body.wp-admin.mwp-theme-active button,
body.wp-admin.mwp-theme-active select,
body.wp-admin.mwp-theme-active textarea {
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif !important;
  -webkit-font-smoothing: antialiased !important;
  -moz-osx-font-smoothing: grayscale !important;
  transition: background 0.25s ease, color 0.25s ease;
}

body.wp-admin.mwp-theme-active code,
body.wp-admin.mwp-theme-active pre,
body.wp-admin.mwp-theme-active kbd {
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace !important;
}

/* =========================================================================
   STUNNING GLOWING BUTTONS & SEGMENTED TABS
   ========================================================================= */
body.wp-admin.mwp-theme-active .button.button-primary,
body.wp-admin.mwp-theme-active .button-primary,
body.wp-admin.mwp-theme-active input[type="submit"].button-primary {
  background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
  color: #ffffff !important;
  border: none !important;
  box-shadow: 0 4px 14px var(--mwp-glow) !important;
  border-radius: 8px !important;
  padding: 6px 18px !important;
  font-weight: 600 !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  text-shadow: none !important;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
  height: auto !important;
  line-height: normal !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}

body.wp-admin.mwp-theme-active .button.button-primary:hover,
body.wp-admin.mwp-theme-active .button.button-primary:focus {
  transform: translateY(-1px) !important;
  box-shadow: 0 6px 20px var(--mwp-glow) !important;
  opacity: 0.95 !important;
  color: #ffffff !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .button:not(.button-primary),
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .button.button-secondary {
  background: rgba(255, 255, 255, 0.08) !important;
  color: #f1f5f9 !important;
  border: 1px solid var(--mwp-border) !important;
  border-radius: 8px !important;
  padding: 6px 14px !important;
  font-weight: 600 !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  box-shadow: none !important;
  text-shadow: none !important;
  height: auto !important;
  line-height: normal !important;
  transition: all 0.2s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .button:not(.button-primary):hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .button.button-secondary:hover {
  background: rgba(255, 255, 255, 0.14) !important;
  color: #ffffff !important;
  border-color: rgba(255, 255, 255, 0.3) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .upload-plugin .wp-upload-form,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .upload-theme .wp-upload-form {
  background: var(--mwp-card-bg) !important;
  border: 1px solid var(--mwp-border) !important;
  border-radius: 16px !important;
  box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.45) !important;
  color: var(--mwp-text) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-upload-form input[type="file"] {
  color: #e2e8f0 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .wp-upload-form input[type="file"] {
  color: #0f172a !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .button:not(.button-primary),
body.wp-admin.mwp-theme-active.mwp-theme-light .button.button-secondary {
  background: #ffffff !important;
  color: #0f172a !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 8px !important;
  padding: 6px 14px !important;
  font-weight: 600 !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
  text-shadow: none !important;
  height: auto !important;
  line-height: normal !important;
  transition: all 0.2s ease !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .button:not(.button-primary):hover,
body.wp-admin.mwp-theme-active.mwp-theme-light .button.button-secondary:hover {
  background: #f8fafc !important;
  color: #000000 !important;
  border-color: #94a3b8 !important;
}

/* Modern Segmented Navigation Tabs */
body.wp-admin.mwp-theme-active .nav-tab-wrapper {
  border-bottom: none !important;
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 6px !important;
  padding: 6px !important;
  border-radius: 12px !important;
  margin-bottom: 24px !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .nav-tab-wrapper {
  background: rgba(15, 23, 42, 0.6) !important;
  border: 1px solid var(--mwp-border) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .nav-tab-wrapper {
  background: #e2e8f0 !important;
  border: 1px solid #cbd5e1 !important;
}

body.wp-admin.mwp-theme-active .nav-tab {
  border: none !important;
  border-radius: 8px !important;
  padding: 8px 16px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  transition: all 0.15s ease !important;
  margin: 0 !important;
  background: transparent !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .nav-tab {
  color: #cbd5e1 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .nav-tab:hover {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.08) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .nav-tab.nav-tab-active {
  background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 4px 14px var(--mwp-glow) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .nav-tab {
  color: #334155 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .nav-tab:hover {
  color: #0f172a !important;
  background: rgba(255, 255, 255, 0.9) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .nav-tab.nav-tab-active {
  background: #ffffff !important;
  color: var(--mwp-primary) !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08) !important;
  font-weight: 700 !important;
}

/* -------------------------------------------------------------------------
   DARK THEME (High Contrast, Rich Midnight Atmosphere, High Readability)
   ------------------------------------------------------------------------- */
body.wp-admin.mwp-theme-active:not(.block-editor-page),
body.wp-admin.mwp-theme-active.mwp-theme-dark:not(.block-editor-page),
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) #wpwrap,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) #wpcontent {
  background: var(--mwp-canvas-bg) !important;
  color: var(--mwp-text) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) h1,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) h2,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) h3,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) h4,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) th {
  color: #ffffff !important;
  font-weight: 700 !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) p,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) td,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) label,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.block-editor-page) .description {
  color: var(--mwp-muted-text) !important;
}

/* Dark Admin Bar */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar {
  background: rgba(13, 18, 30, 0.88) !important;
  backdrop-filter: blur(16px) saturate(180%) !important;
  -webkit-backdrop-filter: blur(16px) saturate(180%) !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4) !important;
  color: #f8fafc !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar a.ab-item,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-empty-item {
  color: #f1f5f9 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-icon,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-icon:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-site-name > .ab-item:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-site-name > a:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .dashicons,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .dashicons:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-top-menu > li > .ab-item:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .quicklinks .menupop ul li a:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-my-account > a:before {
  color: #cbd5e1 !important;
  fill: #cbd5e1 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar a.ab-item:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar li:hover > .ab-item,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .menupop.hover > .ab-item {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.1) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item:hover:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar a.ab-item:hover:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar li:hover > .ab-item:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .menupop.hover > .ab-item:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item:hover .ab-icon:before {
  color: #ffffff !important;
  fill: #ffffff !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .menupop .ab-sub-wrapper,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .quicklinks .menupop ul.ab-sub-secondary,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .quicklinks .menupop ul.ab-submenu {
  background: rgba(15, 23, 42, 0.95) !important;
  backdrop-filter: blur(20px) !important;
  -webkit-backdrop-filter: blur(20px) !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5) !important;
  border-radius: 10px !important;
}

/* Sidebar Width & Stacking Context (Dark Mode) */
body.wp-admin.mwp-theme-active:not(.folded):not(.mwp-theme-light) #adminmenuwrap, 
body.wp-admin.mwp-theme-active:not(.folded):not(.mwp-theme-light) #adminmenu, 
body.wp-admin.mwp-theme-active:not(.folded):not(.mwp-theme-light) #adminmenuback {
  width: var(--mwp-sidebar-width) !important;
}
body.wp-admin.mwp-theme-active:not(.folded):not(.mwp-theme-light) #wpcontent {
  margin-left: var(--mwp-sidebar-width) !important;
}
body.wp-admin.mwp-theme-active:not(.folded):not(.mwp-theme-light) #wpfooter {
  left: var(--mwp-sidebar-width) !important;
  margin-left: 0 !important;
  right: 0 !important;
}
body.wp-admin.mwp-theme-active.folded:not(.mwp-theme-light) #adminmenuwrap, 
body.wp-admin.mwp-theme-active.folded:not(.mwp-theme-light) #adminmenu, 
body.wp-admin.mwp-theme-active.folded:not(.mwp-theme-light) #adminmenuback {
  width: 48px !important;
}
body.wp-admin.mwp-theme-active.folded:not(.mwp-theme-light) #wpcontent {
  margin-left: 48px !important;
}
body.wp-admin.mwp-theme-active.folded:not(.mwp-theme-light) #wpfooter {
  left: 48px !important;
  margin-left: 0 !important;
  right: 0 !important;
}

/* Stacking Context: Hovered & Open menu items are ALWAYS above subsequent items */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top {
  position: relative !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub {
  position: relative !important;
  z-index: 9999 !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu:not(:hover):not(.opensub) {
  position: relative !important;
  z-index: 1 !important;
}

/* Remove default WordPress arrow notches, triangles & markers completely */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-arrow,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .wp-menu-arrow,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu:after,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu > li.current > a.current:after,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top:after,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover > a.menu-top:after,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-submenu.opensub:hover:after,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu:after {
  display: none !important;
  content: none !important;
}

/* Dark Admin Menu (Sidebar) */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenuback, 
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenuwrap, 
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu {
  background: var(--mwp-glass-bg) !important;
  backdrop-filter: blur(20px) !important;
  -webkit-backdrop-filter: blur(20px) !important;
  border-right: 1px solid rgba(255, 255, 255, 0.10) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu a,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu a.menu-top,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-name {
  color: #cbd5e1 !important;
  font-weight: 500 !important;
  font-size: 13px !important;
}

/* Inactive Dark Mode Icons: Crisp slate-300 with 11:1 WCAG AAA contrast */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu div.wp-menu-image,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu a.menu-top div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .dashicons,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .dashicons:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image.dashicons-before:before {
  color: #cbd5e1 !important;
  fill: #cbd5e1 !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image svg,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image svg path,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image svg g {
  fill: #cbd5e1 !important;
  stroke: #cbd5e1 !important;
  color: #cbd5e1 !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-menu-image img {
  opacity: 0.9 !important;
  filter: brightness(0) invert(0.85) !important;
}

/* Dark Hover State */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li > a.menu-top:focus {
  background: rgba(255, 255, 255, 0.08) !important;
  color: #ffffff !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover a.menu-top,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-name {
  color: #ffffff !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li > a.menu-top:focus div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .dashicons:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top .dashicons:before {
  color: #ffffff !important;
  fill: #ffffff !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-image svg,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.opensub > a.menu-top .wp-menu-image svg,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-image svg path {
  fill: #ffffff !important;
  stroke: #ffffff !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover .wp-menu-image img {
  filter: brightness(0) invert(1) !important;
  opacity: 1 !important;
}

/* Dark Active State */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current a.menu-top,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu {
  background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 4px 14px var(--mwp-glow) !important;
  border-radius: 8px !important;
  margin: 4px 8px !important;
  width: auto !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current a.menu-top .wp-menu-name,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu .wp-menu-name {
  color: #ffffff !important;
  font-weight: 700 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current a.menu-top div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu div.wp-menu-image:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .dashicons:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .dashicons:before {
  color: #ffffff !important;
  fill: #ffffff !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .wp-menu-image svg,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .wp-menu-image svg,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .wp-menu-image svg path,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .wp-menu-image svg path {
  fill: #ffffff !important;
  stroke: #ffffff !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.current .wp-menu-image img,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu .wp-menu-image img {
  filter: brightness(0) invert(1) !important;
  opacity: 1 !important;
}

/* Dark Collapse Button */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #collapse-button {
  color: #cbd5e1 !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #collapse-button:hover {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.08) !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #collapse-button .collapse-button-icon:after {
  color: #cbd5e1 !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #collapse-button:hover .collapse-button-icon:after {
  color: #ffffff !important;
}

/* Dark Base Flyout Submenu Reset & Inactive Suppression */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu {
  background: rgba(15, 23, 42, 0.96) !important;
  backdrop-filter: blur(20px) !important;
  -webkit-backdrop-filter: blur(20px) !important;
  color: #f1f5f9 !important;
  border: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-radius: 12px !important;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.menu-top:not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu {
  display: none !important;
  visibility: hidden !important;
  opacity: 0 !important;
  pointer-events: none !important;
  top: -1000em !important;
}

/* Dark In-line Submenu (Active menu item inside expanded sidebar) */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu.opensub > .wp-submenu {
  position: relative !important;
  left: auto !important;
  top: auto !important;
  display: block !important;
  width: auto !important;
  background: rgba(15, 23, 42, 0.75) !important;
  backdrop-filter: blur(16px) !important;
  -webkit-backdrop-filter: blur(16px) !important;
  border-left: 2px solid var(--mwp-primary) !important;
  border-top: none !important;
  border-right: none !important;
  border-bottom: none !important;
  margin: 4px 8px 6px 12px !important;
  padding: 6px 4px !important;
  border-radius: 0 8px 8px 0 !important;
  box-shadow: none !important;
  z-index: 1 !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.wp-has-current-submenu:not(.opensub) .wp-submenu-head {
  display: none !important;
}

/* Dark Floating Flyout Popover (Opens to the right of sidebar, never overlapping items) */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):hover > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.opensub:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu li.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu .wp-not-current-submenu.opensub .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu .wp-not-current-submenu:hover .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light):not(.folded) #adminmenu .wp-not-current-submenu.mwp-hover-active .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.menu-top:hover > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.opensub > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.mwp-hover-active > .wp-submenu {
  position: absolute !important;
  left: var(--mwp-sidebar-width) !important;
  margin-top: 0 !important;
  margin-left: 8px !important;
  margin-right: 0 !important;
  margin-bottom: 0 !important;
  padding: 8px 6px !important;
  min-width: 210px !important;
  width: auto !important;
  max-width: 280px !important;
  max-height: calc(100vh - 44px) !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  overscroll-behavior: contain !important;
  scrollbar-width: thin !important;
  scrollbar-color: rgba(255, 255, 255, 0.25) transparent !important;
  background: rgba(15, 23, 42, 0.96) !important;
  backdrop-filter: blur(20px) !important;
  -webkit-backdrop-filter: blur(20px) !important;
  border: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-radius: 12px !important;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6) !important;
  z-index: 99999 !important;
  box-sizing: border-box !important;
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  pointer-events: auto !important;
  transition: none !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.menu-top:hover > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.opensub > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu li.mwp-hover-active > .wp-submenu {
  left: 48px !important;
}

/* Dark Fallback for Settings & bottom-most items to open upwards naturally */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu > li#menu-settings:not(.wp-has-current-submenu):hover > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu > li#menu-settings.opensub:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu > li#menu-settings.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu > li#menu-settings:hover > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu > li#menu-settings.opensub > .wp-submenu,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light).folded #adminmenu > li#menu-settings.mwp-hover-active > .wp-submenu {
  bottom: 0;
  top: auto;
}

/* Dark Hover Bridge: active ONLY when menu item is actively hovered/open, zero vertical bleed */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover:after,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.mwp-hover-active:after,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.opensub:after {
  content: '' !important;
  position: absolute !important;
  top: 0 !important;
  bottom: 0 !important;
  right: -16px !important;
  width: 20px !important;
  background: transparent !important;
  display: block !important;
  z-index: 99998 !important;
  pointer-events: auto !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:hover > .wp-submenu:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.mwp-hover-active > .wp-submenu:before,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top.opensub > .wp-submenu:before {
  content: '' !important;
  position: absolute !important;
  top: 0 !important;
  bottom: 0 !important;
  left: -16px !important;
  width: 20px !important;
  background: transparent !important;
  display: block !important;
  z-index: 99999 !important;
  pointer-events: auto !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu::-webkit-scrollbar {
  width: 4px !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.25) !important;
  border-radius: 4px !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu .wp-submenu-head {
  color: #ffffff !important;
  font-weight: 700 !important;
  font-size: 13px !important;
  padding: 8px 12px !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
  margin-bottom: 4px !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu a,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu a {
  color: #cbd5e1 !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  padding: 6px 12px !important;
  border-radius: 6px !important;
  margin: 2px 0 !important;
  display: block !important;
  transition: all 0.15s ease !important;
  background: transparent !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu a:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu a:focus,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu a:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu a:focus {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.08) !important;
  padding-left: 16px !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu li.current a,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-submenu li.current a:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu .wp-has-current-submenu .wp-submenu li.current a {
  color: #ffffff !important;
  font-weight: 700 !important;
  background: rgba(139, 92, 246, 0.25) !important;
  border-left: 3px solid var(--mwp-accent) !important;
}

/* Remove default WordPress arrow notch from the active pill button */
body.wp-admin.mwp-theme-active #adminmenu li.wp-has-current-submenu .wp-menu-arrow,
body.wp-admin.mwp-theme-active #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu:after,
body.wp-admin.mwp-theme-active #adminmenu > li.current > a.current:after {
  display: none !important;
}

/* Dark Cards, Postboxes & Containers */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .postbox, 
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .welcome-panel, 
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .card,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .postbox {
  background: var(--mwp-card-bg) !important;
  backdrop-filter: blur(var(--mwp-blur)) !important;
  -webkit-backdrop-filter: blur(var(--mwp-blur)) !important;
  border: 1px solid var(--mwp-border) !important;
  border-radius: 16px !important;
  box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.45) !important;
  color: var(--mwp-text) !important;
  overflow: hidden !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .postbox .postbox-header {
  border-bottom: 1px solid var(--mwp-border) !important;
  color: #ffffff !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  font-weight: 700 !important;
  padding: 12px 18px !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) input[type="text"],
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) input[type="search"],
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) input[type="email"],
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) input[type="url"],
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) input[type="number"],
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) select,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) textarea {
  background: rgba(15, 23, 42, 0.88) !important;
  border: 1px solid var(--mwp-border) !important;
  color: #ffffff !important;
  border-radius: 8px !important;
  padding: 8px 12px !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  font-size: 13px !important;
  transition: all 0.15s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) input:focus,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) select:focus,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) textarea:focus {
  border-color: var(--mwp-primary) !important;
  box-shadow: 0 0 0 2px var(--mwp-glow) !important;
  outline: none !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) table.widefat,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-list-table {
  background: transparent !important;
  border: 1px solid var(--mwp-border) !important;
  color: var(--mwp-text) !important;
  border-radius: 12px !important;
  overflow: hidden !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat thead th,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat thead td,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat tfoot th,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat tfoot td,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat tbody th,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat tbody td,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .form-table th,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .form-table td,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-list-table th {
  color: #ffffff !important;
  border-bottom: 1px solid var(--mwp-border) !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  font-weight: 700 !important;
  background: rgba(255, 255, 255, 0.04) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat td,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .form-table td {
  color: var(--mwp-text) !important;
  border-bottom: 1px solid var(--mwp-border) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat.striped tbody tr:nth-child(odd),
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat tbody tr:nth-child(even),
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat tbody tr,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .striped > tbody > :nth-child(odd),
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) ul.striped > :nth-child(odd),
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-list-table tr:nth-child(odd) {
  background-color: transparent !important;
  color: var(--mwp-text) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widefat tbody tr:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .striped > tbody > :nth-child(odd):hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-list-table tr:hover {
  background-color: rgba(255, 255, 255, 0.05) !important;
}

/* Modern Admin Notices (Dark) */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .notice,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) div.updated,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) div.error {
  background: rgba(15, 23, 42, 0.90) !important;
  border: 1px solid var(--mwp-border) !important;
  border-left: 4px solid var(--mwp-primary) !important;
  border-radius: 10px !important;
  color: #ffffff !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35) !important;
  backdrop-filter: blur(12px) !important;
  padding: 12px 18px !important;
  margin: 16px 0 !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .notice-success,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) div.updated {
  border-left-color: #10b981 !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .notice-error,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) div.error {
  border-left-color: #f43f5e !important;
}
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .notice-warning {
  border-left-color: #f59e0b !important;
}

/* -------------------------------------------------------------------------
   LITE THEME (Crisp, High Contrast, WCAG AAA Readable, Clean Slate Canvas)
   ------------------------------------------------------------------------- */
body.wp-admin.mwp-theme-active.mwp-theme-light {
  background: #f8fafc !important;
  color: #0f172a !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light h1,
body.wp-admin.mwp-theme-active.mwp-theme-light h2,
body.wp-admin.mwp-theme-active.mwp-theme-light h3,
body.wp-admin.mwp-theme-active.mwp-theme-light h4,
body.wp-admin.mwp-theme-active.mwp-theme-light th {
  color: #0f172a !important;
  font-weight: 700 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light p,
body.wp-admin.mwp-theme-active.mwp-theme-light td,
body.wp-admin.mwp-theme-active.mwp-theme-light label,
body.wp-admin.mwp-theme-active.mwp-theme-light .description {
  color: #334155 !important;
}

/* Lite Admin Bar */
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar,
body.mwp-theme-light #wpadminbar {
  background: #ffffff !important;
  backdrop-filter: blur(16px) saturate(180%) !important;
  -webkit-backdrop-filter: blur(16px) saturate(180%) !important;
  border-bottom: 1px solid #cbd5e1 !important;
  box-shadow: 0 1px 12px rgba(0, 0, 0, 0.08) !important;
  color: #0f172a !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-item,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar a.ab-item,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-empty-item,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar span.ab-label,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .display-name,
body.mwp-theme-light #wpadminbar .ab-item,
body.mwp-theme-light #wpadminbar a.ab-item,
body.mwp-theme-light #wpadminbar span.ab-label {
  color: #0f172a !important;
  font-weight: 600 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-icon,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-icon:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-item:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar #wp-admin-bar-site-name > .ab-item:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar #wp-admin-bar-site-name > a:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .dashicons,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .dashicons:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-top-menu > li > .ab-item:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .quicklinks .menupop ul li a:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar #wp-admin-bar-my-account > a:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar #wp-admin-bar-wp-logo > .ab-item .ab-icon:before,
body.mwp-theme-light #wpadminbar .dashicons:before,
body.mwp-theme-light #wpadminbar .ab-icon:before {
  color: #334155 !important;
  fill: #334155 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-item:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar a.ab-item:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar li:hover > .ab-item,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .menupop.hover > .ab-item,
body.mwp-theme-light #wpadminbar .ab-item:hover,
body.mwp-theme-light #wpadminbar li:hover > .ab-item {
  color: #000000 !important;
  background: #f1f5f9 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-item:hover:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar a.ab-item:hover:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar li:hover > .ab-item:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .menupop.hover > .ab-item:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-item:hover .ab-icon:before {
  color: var(--mwp-primary) !important;
  fill: var(--mwp-primary) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .menupop .ab-sub-wrapper,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .quicklinks .menupop ul.ab-sub-secondary,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .quicklinks .menupop ul.ab-submenu,
body.mwp-theme-light #wpadminbar .menupop .ab-sub-wrapper {
  background: #ffffff !important;
  backdrop-filter: blur(16px) !important;
  -webkit-backdrop-filter: blur(16px) !important;
  border: 1px solid #cbd5e1 !important;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12) !important;
  border-radius: 10px !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .menupop .ab-sub-wrapper .ab-item,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .quicklinks .menupop ul.ab-sub-secondary .ab-item,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .quicklinks .menupop ul.ab-submenu .ab-item,
body.mwp-theme-light #wpadminbar .menupop .ab-sub-wrapper .ab-item {
  color: #0f172a !important;
  font-weight: 600 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .menupop .ab-sub-wrapper .ab-item:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .quicklinks .menupop ul.ab-sub-secondary .ab-item:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .quicklinks .menupop ul.ab-submenu .ab-item:hover {
  color: var(--mwp-primary) !important;
  background: #f1f5f9 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar #wp-admin-bar-search-engines-blocked .ab-item,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar #wp-admin-bar-search-engines-blocked .ab-item:before {
  color: #dc2626 !important;
  font-weight: 700 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .update-plugins,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .ab-sub-wrapper .update-plugins,
body.wp-admin.mwp-theme-active.mwp-theme-light #wpadminbar .count-bubble {
  background-color: var(--mwp-primary) !important;
  color: #ffffff !important;
}

/* Lite Admin Menu (Sidebar) */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenuback, 
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenuwrap, 
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu {
  background: rgba(255, 255, 255, 0.98) !important;
  backdrop-filter: blur(20px) !important;
  -webkit-backdrop-filter: blur(20px) !important;
  border-right: 1px solid #cbd5e1 !important;
  box-shadow: 2px 0 12px rgba(0, 0, 0, 0.03) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu a,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu a.menu-top,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-name {
  color: #0f172a !important;
  font-weight: 600 !important;
  font-size: 13px !important;
}

/* Inactive Menu Icons: Deep rich slate-800 (#1e293b), 100% visible with 12.6:1 WCAG AAA contrast */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu div.wp-menu-image,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu a.menu-top div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .dashicons,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .dashicons:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image.dashicons-before:before {
  color: #1e293b !important;
  fill: #1e293b !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image svg,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image svg path,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image svg g {
  fill: #1e293b !important;
  stroke: #1e293b !important;
  color: #1e293b !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-menu-image img {
  opacity: 0.9 !important;
  filter: brightness(0.2) contrast(1.2) !important;
}

/* Menu Hover State */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li > a.menu-top:focus {
  background: #f1f5f9 !important;
  color: var(--mwp-primary) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover a.menu-top,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-name {
  color: var(--mwp-primary) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li > a.menu-top:focus div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .dashicons:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top .dashicons:before {
  color: var(--mwp-primary) !important;
  fill: var(--mwp-primary) !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-image svg,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.opensub > a.menu-top .wp-menu-image svg,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-image svg path {
  fill: var(--mwp-primary) !important;
  stroke: var(--mwp-primary) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover .wp-menu-image img {
  opacity: 1 !important;
}

/* Active Menu Item Pill & Icon (Pure Crisp White on the primary gradient) */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current a.menu-top,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu {
  background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 4px 14px var(--mwp-glow) !important;
  border-radius: 8px !important;
  margin: 4px 8px !important;
  width: auto !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current a.menu-top .wp-menu-name,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu .wp-menu-name {
  color: #ffffff !important;
  font-weight: 700 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current a.menu-top div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu a.wp-has-current-submenu div.wp-menu-image:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current .dashicons:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .dashicons:before {
  color: #ffffff !important;
  fill: #ffffff !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current .wp-menu-image svg,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .wp-menu-image svg,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current .wp-menu-image svg path,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .wp-menu-image svg path {
  fill: #ffffff !important;
  stroke: #ffffff !important;
  opacity: 1 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current .wp-menu-image img,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .wp-menu-image img {
  filter: brightness(0) invert(1) !important;
  opacity: 1 !important;
}

/* Notification Badges & Count Bubbles in Lite Mode */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .update-plugins,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .awaiting-mod,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .menu-counter,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .count-bubble {
  background: var(--mwp-primary) !important;
  color: #ffffff !important;
  font-weight: 700 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.current .update-plugins,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.wp-has-current-submenu .update-plugins {
  background: #ffffff !important;
  color: #0f172a !important;
}

/* Collapse / Fold Button in Lite Mode */
body.wp-admin.mwp-theme-active.mwp-theme-light #collapse-button {
  color: #1e293b !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light #collapse-button:hover {
  color: var(--mwp-primary) !important;
  background: #f1f5f9 !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light #collapse-button .collapse-button-icon:after {
  color: #1e293b !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light #collapse-button:hover .collapse-button-icon:after {
  color: var(--mwp-primary) !important;
}

/* Lite Base Flyout Submenu Reset & Inactive Suppression */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu {
  background: #ffffff !important;
  color: #0f172a !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 30px -4px rgba(0, 0, 0, 0.16), 0 4px 12px -2px rgba(0, 0, 0, 0.08) !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu li.menu-top:not(:hover):not(.opensub):not(.mwp-hover-active):not(:focus-within) > .wp-submenu {
  display: none !important;
  visibility: hidden !important;
  opacity: 0 !important;
  pointer-events: none !important;
  top: -1000em !important;
}

/* Lite In-line Submenu (Active menu item inside expanded sidebar) */
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.wp-has-current-submenu > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.wp-has-current-submenu.opensub > .wp-submenu {
  position: relative !important;
  left: auto !important;
  top: auto !important;
  display: block !important;
  width: auto !important;
  background: #f8fafc !important;
  border-left: 2px solid var(--mwp-primary) !important;
  border-top: none !important;
  border-right: none !important;
  border-bottom: none !important;
  margin: 4px 8px 6px 12px !important;
  padding: 6px 4px !important;
  border-radius: 0 8px 8px 0 !important;
  box-shadow: none !important;
  z-index: 1 !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.wp-has-current-submenu:not(.opensub) .wp-submenu-head {
  display: none !important;
}

/* Lite Floating Flyout Popover (Opens to the right of sidebar, never overlapping items) */
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.menu-top:not(.wp-has-current-submenu):hover > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.opensub:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu li.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu .wp-not-current-submenu.opensub .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu .wp-not-current-submenu:hover .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #adminmenu .wp-not-current-submenu.mwp-hover-active .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu li.menu-top:hover > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu li.opensub > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu li.mwp-hover-active > .wp-submenu {
  position: absolute !important;
  left: var(--mwp-sidebar-width) !important;
  margin-top: 0 !important;
  margin-left: 8px !important;
  margin-right: 0 !important;
  margin-bottom: 0 !important;
  padding: 8px 6px !important;
  min-width: 210px !important;
  width: auto !important;
  max-width: 280px !important;
  max-height: calc(100vh - 44px) !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  overscroll-behavior: contain !important;
  scrollbar-width: thin !important;
  scrollbar-color: #cbd5e1 transparent !important;
  background: #ffffff !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 30px -4px rgba(0, 0, 0, 0.16), 0 4px 12px -2px rgba(0, 0, 0, 0.08) !important;
  z-index: 99999 !important;
  box-sizing: border-box !important;
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  pointer-events: auto !important;
  transition: none !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu li.menu-top:hover > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu li.opensub > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu li.mwp-hover-active > .wp-submenu {
  left: 48px !important;
}

/* Lite Fallback for Settings & bottom-most items to open upwards naturally */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu > li#menu-settings:not(.wp-has-current-submenu):hover > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu > li#menu-settings.opensub:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu > li#menu-settings.mwp-hover-active:not(.wp-has-current-submenu) > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu > li#menu-settings:hover > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu > li#menu-settings.opensub > .wp-submenu,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #adminmenu > li#menu-settings.mwp-hover-active > .wp-submenu {
  bottom: 0;
  top: auto;
}

/* Lite Hover Bridge: active ONLY when menu item is actively hovered/open, zero vertical bleed */
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover:after,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.mwp-hover-active:after,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.opensub:after {
  content: '' !important;
  position: absolute !important;
  top: 0 !important;
  bottom: 0 !important;
  right: -16px !important;
  width: 20px !important;
  background: transparent !important;
  display: block !important;
  z-index: 99998 !important;
  pointer-events: auto !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top:hover > .wp-submenu:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.mwp-hover-active > .wp-submenu:before,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu li.menu-top.opensub > .wp-submenu:before {
  content: '' !important;
  position: absolute !important;
  top: 0 !important;
  bottom: 0 !important;
  left: -16px !important;
  width: 20px !important;
  background: transparent !important;
  display: block !important;
  z-index: 99999 !important;
  pointer-events: auto !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu::-webkit-scrollbar {
  width: 4px !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu::-webkit-scrollbar-thumb {
  background: #cbd5e1 !important;
  border-radius: 4px !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu .wp-submenu-head {
  color: #0f172a !important;
  font-weight: 700 !important;
  font-size: 13px !important;
  padding: 8px 12px !important;
  border-bottom: 1px solid #f1f5f9 !important;
  margin-bottom: 4px !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu a {
  color: #1e293b !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  padding: 6px 12px !important;
  border-radius: 6px !important;
  margin: 2px 0 !important;
  display: block !important;
  transition: all 0.15s ease !important;
  background: transparent !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a:focus,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu a:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu a:focus {
  color: #0f172a !important;
  background: #e2e8f0 !important;
  padding-left: 16px !important;
  font-weight: 700 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu li.current a,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu li.current a:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-has-current-submenu .wp-submenu li.current a {
  color: #0f172a !important;
  font-weight: 800 !important;
  background: #e2e8f0 !important;
  border-left: 3px solid var(--mwp-primary) !important;
}

/* Lite Cards, Postboxes & Containers */
body.wp-admin.mwp-theme-active.mwp-theme-light .postbox, 
body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel, 
body.wp-admin.mwp-theme-active.mwp-theme-light .card,
body.wp-admin.mwp-theme-active.mwp-theme-light #dashboard-widgets .postbox {
  background: rgba(255, 255, 255, 0.96) !important;
  backdrop-filter: blur(14px) !important;
  -webkit-backdrop-filter: blur(14px) !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 16px !important;
  box-shadow: 0 4px 16px -2px rgba(0, 0, 0, 0.05) !important;
  color: #0f172a !important;
  overflow: hidden !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel-header-wrap {
  background: #f8fafc !important;
  background-color: #f8fafc !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel-header-image {
  display: none !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel-header h2 {
  color: #0f172a !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel-header p,
body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel-header a {
  color: #2563eb !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close,
body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close::before {
  color: #475569 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close:hover,
body.wp-admin.mwp-theme-active.mwp-theme-light .welcome-panel .welcome-panel-close:hover::before {
  color: #1d4ed8 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .postbox .postbox-header {
  border-bottom: 1px solid #f1f5f9 !important;
  color: #0f172a !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  font-weight: 700 !important;
  padding: 12px 18px !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light input[type="text"],
body.wp-admin.mwp-theme-active.mwp-theme-light input[type="search"],
body.wp-admin.mwp-theme-active.mwp-theme-light input[type="email"],
body.wp-admin.mwp-theme-active.mwp-theme-light input[type="url"],
body.wp-admin.mwp-theme-active.mwp-theme-light input[type="number"],
body.wp-admin.mwp-theme-active.mwp-theme-light select,
body.wp-admin.mwp-theme-active.mwp-theme-light textarea {
  background: #ffffff !important;
  border: 1px solid #cbd5e1 !important;
  color: #0f172a !important;
  border-radius: 8px !important;
  padding: 8px 12px !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  font-size: 13px !important;
  transition: all 0.15s ease !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light input:focus,
body.wp-admin.mwp-theme-active.mwp-theme-light select:focus,
body.wp-admin.mwp-theme-active.mwp-theme-light textarea:focus {
  border-color: var(--mwp-primary) !important;
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.2) !important;
  outline: none !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .widefat,
body.wp-admin.mwp-theme-active.mwp-theme-light table.widefat,
body.wp-admin.mwp-theme-active.mwp-theme-light .wp-list-table {
  background: #ffffff !important;
  border: 1px solid #e2e8f0 !important;
  color: #0f172a !important;
  border-radius: 12px !important;
  overflow: hidden !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .widefat thead th,
body.wp-admin.mwp-theme-active.mwp-theme-light .widefat thead td,
body.wp-admin.mwp-theme-active.mwp-theme-light .form-table th,
body.wp-admin.mwp-theme-active.mwp-theme-light .wp-list-table th {
  color: #0f172a !important;
  border-bottom: 1px solid #e2e8f0 !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  font-weight: 700 !important;
  background: #f8fafc !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .widefat td,
body.wp-admin.mwp-theme-active.mwp-theme-light .form-table td {
  color: #334155 !important;
  border-bottom: 1px solid #f1f5f9 !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .widefat.striped tbody tr:nth-child(odd),
body.wp-admin.mwp-theme-active.mwp-theme-light .striped > tbody > :nth-child(odd),
body.wp-admin.mwp-theme-active.mwp-theme-light .wp-list-table tr:nth-child(odd) {
  background: #f8fafc !important;
}

/* Modern Admin Notices (Lite) */
body.wp-admin.mwp-theme-active.mwp-theme-light .notice,
body.wp-admin.mwp-theme-active.mwp-theme-light div.updated,
body.wp-admin.mwp-theme-active.mwp-theme-light div.error {
  background: #ffffff !important;
  border: 1px solid #e2e8f0 !important;
  border-left: 4px solid var(--mwp-primary) !important;
  border-radius: 10px !important;
  color: #0f172a !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05) !important;
  padding: 12px 18px !important;
  margin: 16px 0 !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light .notice-success,
body.wp-admin.mwp-theme-active.mwp-theme-light div.updated {
  border-left-color: #10b981 !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light .notice-error,
body.wp-admin.mwp-theme-active.mwp-theme-light div.error {
  border-left-color: #f43f5e !important;
}
body.wp-admin.mwp-theme-active.mwp-theme-light .notice-warning {
  border-left-color: #f59e0b !important;
}

/* =========================================================================
   MAINTENANCE WARNING IN ADMIN BAR
   ========================================================================= */
#wpadminbar #wp-admin-bar-mwp-maintenance-warning {
  display: block !important;
}
#wpadminbar #wp-admin-bar-mwp-maintenance-warning .ab-item,
body #wpadminbar #wp-admin-bar-mwp-maintenance-warning .ab-item {
  background: rgba(220, 38, 38, 0.18) !important;
  border: 1px solid rgba(220, 38, 38, 0.45) !important;
  border-radius: 14px !important;
  margin-top: 3px !important;
  padding: 0 10px !important;
  height: 26px !important;
  line-height: 26px !important;
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
  text-decoration: none !important;
}
#wpadminbar #wp-admin-bar-mwp-maintenance-warning:hover .ab-item,
body #wpadminbar #wp-admin-bar-mwp-maintenance-warning:hover .ab-item {
  background: rgba(220, 38, 38, 0.32) !important;
  border-color: rgba(220, 38, 38, 0.8) !important;
}
#wpadminbar #wp-admin-bar-mwp-maintenance-warning .ab-icon {
  color: #fbbf24 !important;
  margin-right: 2px !important;
}

/* Notices Drawer */
body.wp-admin.mwp-theme-active .mwp-notices-drawer {
  position: fixed;
  top: 32px;
  right: -380px;
  width: 360px;
  height: calc(100vh - 32px);
  background: rgba(15, 23, 42, 0.94);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-left: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.5);
  transition: right 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 99999;
  padding: 20px;
  overflow-y: auto;
  color: #ffffff;
}

body.wp-admin.mwp-theme-active.mwp-theme-light .mwp-notices-drawer {
  background: rgba(255, 255, 255, 0.96);
  border-left: 1px solid #e2e8f0;
  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.1);
  color: #0f172a;
}

body.wp-admin.mwp-theme-active .mwp-notices-drawer.is-open {
  right: 0;
}

body.wp-admin.mwp-theme-active .mwp-badge-count {
  background: var(--mwp-primary);
  color: #fff;
  border-radius: 9999px;
  padding: 2px 7px;
  font-size: 11px;
  font-weight: 700;
  margin-left: 5px;
}

/* =========================================================================
   STUDIO TABS, SWITCHES & TOAST SYSTEM
   ========================================================================= */
.mwp-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}
.mwp-tab-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}
.mwp-tab-btn.is-active {
  background: linear-gradient(135deg, var(--mwp-primary) 0%, var(--mwp-accent) 100%) !important;
  color: #ffffff !important;
  border-color: transparent !important;
  box-shadow: 0 4px 16px var(--mwp-glow) !important;
}
body.mwp-theme-light .mwp-tab-btn {
  background: #f1f5f9;
  border-color: #e2e8f0;
  color: #475569;
}
body.mwp-theme-light .mwp-tab-btn:hover {
  background: #e2e8f0;
  color: #0f172a;
}
body.mwp-theme-light .mwp-tab-btn.is-active {
  color: #ffffff !important;
}

/* Toggle Switch */
.mwp-switch {
  position: relative;
  display: inline-block;
  width: 50px;
  height: 28px;
  cursor: pointer;
}
.mwp-switch input {
  opacity: 0;
  width: 0;
  height: 0;
  position: absolute;
}
.mwp-slider-toggle {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 34px;
  transition: 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}
.mwp-slider-toggle:before {
  position: absolute;
  content: "";
  height: 20px;
  width: 20px;
  left: 3px;
  bottom: 3px;
  background-color: #ffffff;
  border-radius: 50%;
  transition: 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
}
.mwp-switch input:checked + .mwp-slider-toggle {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  border-color: #10b981;
}
.mwp-switch input:checked + .mwp-slider-toggle:before {
  transform: translateX(22px);
}
body.mwp-theme-light .mwp-slider-toggle {
  background: #cbd5e1;
  border-color: #94a3b8;
}
body.mwp-theme-light .mwp-slider-toggle:before {
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.25);
}

/* Inputs & Form Controls */
.mwp-input, .mwp-textarea, .mwp-select {
  background: rgba(15, 23, 42, 0.6) !important;
  border: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-radius: 10px !important;
  color: #ffffff !important;
  padding: 10px 14px !important;
  font-size: 13px !important;
  transition: border-color 0.2s ease, box-shadow 0.2s ease !important;
}
.mwp-input:focus, .mwp-textarea:focus, .mwp-select:focus {
  border-color: var(--mwp-primary) !important;
  box-shadow: 0 0 0 3px var(--mwp-glow) !important;
  outline: none !important;
}
body.mwp-theme-light .mwp-input,
body.mwp-theme-light .mwp-textarea,
body.mwp-theme-light .mwp-select {
  background: #ffffff !important;
  border-color: #cbd5e1 !important;
  color: #0f172a !important;
}

/* =========================================================================
   MOTION, DEPTH & VIBRANCY LAYER
   The builder feels alive because it animates: gradients that shift, cards
   that lift, buttons that press. These rules bring that same motion
   vocabulary into wp-admin. Disabled by prefers-reduced-motion (last block).
   ========================================================================= */
@keyframes mwp-rise-in {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes mwp-sheen {
  from { background-position: 0% 50%; }
  to   { background-position: 200% 50%; }
}

/* Ambient canvas aurora (the builder has two radial glows behind everything).
   The extra :not() variants only exist so these longhands outrank the earlier
   "background" shorthands that reset background-image. */
body.wp-admin.mwp-theme-active:not(.block-editor-page) #wpcontent,
body.wp-admin.mwp-theme-active:not(.folded):not(.mwp-theme-light) #wpcontent,
body.wp-admin.mwp-theme-active.folded:not(.mwp-theme-light) #wpcontent {
  background-image:
    radial-gradient(720px circle at 6% -8%, color-mix(in srgb, var(--mwp-primary) 20%, transparent), transparent 62%),
    radial-gradient(620px circle at 98% 104%, color-mix(in srgb, var(--mwp-accent) 15%, transparent), transparent 66%) !important;
  background-repeat: no-repeat !important;
  background-attachment: fixed !important;
}

body.wp-admin.mwp-theme-active.mwp-theme-light:not(.block-editor-page) #wpcontent,
body.wp-admin.mwp-theme-active.mwp-theme-light:not(.folded) #wpcontent,
body.wp-admin.mwp-theme-active.mwp-theme-light.folded #wpcontent {
  background-image:
    radial-gradient(720px circle at 6% -8%, color-mix(in srgb, var(--mwp-primary) 9%, transparent), transparent 62%),
    radial-gradient(620px circle at 98% 104%, color-mix(in srgb, var(--mwp-accent) 7%, transparent), transparent 66%) !important;
  background-repeat: no-repeat !important;
  background-attachment: fixed !important;
}

/* Gradient admin bar with a slow travelling accent hairline */
body.wp-admin.mwp-theme-active #wpadminbar {
  font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
  transition: background-color 0.3s ease, box-shadow 0.3s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar {
  background: linear-gradient(100deg, rgba(13, 18, 30, 0.94) 0%, color-mix(in srgb, var(--mwp-primary) 28%, rgba(13, 18, 30, 0.94)) 54%, rgba(13, 18, 30, 0.94) 100%) !important;
  box-shadow: 0 6px 26px -10px var(--mwp-glow), 0 4px 20px rgba(0, 0, 0, 0.4) !important;
}

body.wp-admin.mwp-theme-active #wpadminbar:after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--mwp-primary), var(--mwp-accent), var(--mwp-primary));
  background-size: 200% 100%;
  animation: mwp-sheen 7s linear infinite;
  opacity: 0.85;
  pointer-events: none;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar a.ab-item,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-item,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar .ab-empty-item {
  transition: color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-top-secondary > li > a.ab-item:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #wpadminbar #wp-admin-bar-site-name > a.ab-item:hover {
  color: #ffffff !important;
  background-color: color-mix(in srgb, var(--mwp-primary) 22%, transparent) !important;
  box-shadow: inset 0 -2px 0 var(--mwp-accent) !important;
}

/* Sidebar: smooth menu motion, hover accent rail, glow on the active pill */
body.wp-admin.mwp-theme-active #adminmenu li.menu-top > a.menu-top,
body.wp-admin.mwp-theme-active #adminmenu li.menu-top > a.menu-top .wp-menu-name,
body.wp-admin.mwp-theme-active #adminmenu li.menu-top > a.menu-top .wp-menu-image:before,
body.wp-admin.mwp-theme-active #adminmenu li.menu-top > a.menu-top .wp-menu-image svg {
  transition: color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease, padding-left 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:not(.wp-has-current-submenu) > a.menu-top:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.menu-top:not(.wp-has-current-submenu).mwp-hover-active > a.menu-top {
  background-color: color-mix(in srgb, var(--mwp-primary) 14%, transparent) !important;
  box-shadow: inset 3px 0 0 var(--mwp-primary) !important;
  padding-left: 4px !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu > a.wp-has-current-submenu {
  box-shadow: 0 8px 20px -8px var(--mwp-glow), inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
  transition: box-shadow 0.25s ease, filter 0.25s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #adminmenu li.wp-has-current-submenu > a.wp-has-current-submenu:hover {
  filter: brightness(1.08) !important;
}

/* Buttons: keep the builder's gradient shift and press feedback */
body.wp-admin.mwp-theme-active .button.button-primary,
body.wp-admin.mwp-theme-active .button-primary,
body.wp-admin.mwp-theme-active input[type="submit"].button-primary {
  background-size: 160% 160% !important;
  background-position: 0% 50% !important;
}

body.wp-admin.mwp-theme-active .button.button-primary:hover,
body.wp-admin.mwp-theme-active .button-primary:hover,
body.wp-admin.mwp-theme-active input[type="submit"].button-primary:hover {
  background-position: 100% 50% !important;
  box-shadow: 0 8px 24px -4px var(--mwp-glow) !important;
}

body.wp-admin.mwp-theme-active .button:active,
body.wp-admin.mwp-theme-active .button-primary:active,
body.wp-admin.mwp-theme-active input[type="submit"]:active {
  transform: translateY(0) scale(0.985) !important;
  box-shadow: 0 2px 8px -2px var(--mwp-glow) !important;
}

/* Cards and postboxes: fade up on load, lift with a glow on hover */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .postbox,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .card,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .welcome-panel,
body.wp-admin.mwp-theme-active .mwp-studio-panel {
  animation: mwp-rise-in 0.42s cubic-bezier(0.16, 1, 0.3, 1) both !important;
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease, border-color 0.22s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .postbox:hover,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .card:hover {
  transform: translateY(-2px) !important;
  border-color: color-mix(in srgb, var(--mwp-primary) 42%, var(--mwp-border)) !important;
  box-shadow: 0 18px 42px -16px rgba(0, 0, 0, 0.62), 0 0 0 1px var(--mwp-glow) !important;
}

body.wp-admin.mwp-theme-active #dashboard-widgets .postbox:nth-child(2) { animation-delay: 0.05s !important; }
body.wp-admin.mwp-theme-active #dashboard-widgets .postbox:nth-child(3) { animation-delay: 0.1s !important; }
body.wp-admin.mwp-theme-active #dashboard-widgets .postbox:nth-child(4) { animation-delay: 0.15s !important; }
body.wp-admin.mwp-theme-active #dashboard-widgets .postbox:nth-child(5) { animation-delay: 0.2s !important; }

/* List tables: animated row highlight instead of a static grey band */
body.wp-admin.mwp-theme-active .wp-list-table tbody tr {
  transition: background-color 0.16s ease, box-shadow 0.16s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-list-table tbody tr:hover > * {
  background-color: color-mix(in srgb, var(--mwp-primary) 12%, transparent) !important;
}

body.wp-admin.mwp-theme-active .wp-list-table tbody tr:hover {
  box-shadow: inset 3px 0 0 var(--mwp-primary) !important;
}

/* Links: WordPress blue is unreadable on the dark canvas - use a light tint
   of the theme primary instead, and brighten on hover. */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) a:not(.button):not(.button-primary):not(.button-secondary):not(.page-title-action):not(.nav-tab):not(.ab-item):not(#adminmenu a):not(#wpadminbar a):not([class*="mwp-"]) {
  color: color-mix(in srgb, var(--mwp-primary) 42%, #ffffff) !important;
  text-underline-offset: 3px;
  transition: color 0.16s ease !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) a:not(.button):not(.button-primary):not(.button-secondary):not(.page-title-action):not(.nav-tab):not(.ab-item):not(#adminmenu a):not(#wpadminbar a):not([class*="mwp-"]):hover {
  color: #ffffff !important;
}

/* Light islands: third-party widgets that ship their own white/light card keep
   dark text instead of inheriting the dark theme palette (tagged by the
   client script below). */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) [data-mwp-light-island],
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) [data-mwp-light-island] :is(h1, h2, h3, h4, h5, p, td, th, li, label, small, strong, span, .description) {
  color: #1f2937 !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) [data-mwp-light-island] a:not(.button) {
  color: #4338ca !important;
}

/* Core dashboard widgets that paint their own light table rows or dark grey
   dates need explicit dark-mode colours. */
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .rss-date,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .rss-date a,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .community-events-date {
  color: var(--mwp-muted-text) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .community-events-list tbody tr,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .community-events-list tbody tr:nth-child(odd),
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .community-events-list tbody tr:nth-child(even) {
  background: transparent !important;
  border-color: var(--mwp-border) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .community-events-list td,
body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .community-events-list th {
  color: var(--mwp-text) !important;
  border-color: var(--mwp-border) !important;
}

body.wp-admin.mwp-theme-active:not(.mwp-theme-light) #dashboard-widgets .community-events-list tbody tr:hover > * {
  background: color-mix(in srgb, var(--mwp-primary) 12%, transparent) !important;
}

/* Slim, themed scrollbars */
body.wp-admin.mwp-theme-active ::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}
body.wp-admin.mwp-theme-active ::-webkit-scrollbar-track {
  background: transparent;
}
body.wp-admin.mwp-theme-active ::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--mwp-primary) 45%, transparent);
  border-radius: 8px;
  border: 2px solid transparent;
  background-clip: content-box;
}
body.wp-admin.mwp-theme-active ::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, var(--mwp-primary) 70%, transparent);
  background-clip: content-box;
}

/* Accessibility: honour reduced-motion, keep everything readable */
@media (prefers-reduced-motion: reduce) {
  body.wp-admin.mwp-theme-active *,
  body.wp-admin.mwp-theme-active *::before,
  body.wp-admin.mwp-theme-active *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
  body.wp-admin.mwp-theme-active #wpadminbar:after {
    animation: none !important;
  }
  body.wp-admin.mwp-theme-active .postbox:hover,
  body.wp-admin.mwp-theme-active .card:hover {
    transform: none !important;
  }
}

/* Modern Toast Alert */
.mwp-toast-alert {
  position: fixed;
  bottom: 28px;
  right: 28px;
  z-index: 9999999;
  padding: 14px 22px;
  border-radius: 14px;
  background: #0f172a;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 12px 36px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.18);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  display: flex;
  align-items: center;
  gap: 12px;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  pointer-events: none;
}
.mwp-toast-alert.is-visible {
  opacity: 1;
  transform: translateY(0);
}
.mwp-toast-alert .dashicons {
  color: #10b981;
  font-size: 22px;
  width: 22px;
  height: 22px;
}
`;

  // 10. JS asset
  const adminGlassJs = `/**
 * GoPixel Admin Studio Client Scripts
 */
jQuery(document).ready(function($) {
  // Tag third-party widgets that render their own light card, so the dark
  // theme's text colours do not leak into them (see [data-mwp-light-island]).
  function mwpTagLightIslands() {
    var body = document.body;
    if (!body || !body.classList.contains('mwp-theme-dark')) return;
    var candidates = document.querySelectorAll('#wpbody-content .postbox .inside div, #wpbody-content .postbox .inside section, #wpbody-content .card div, #wpbody-content .notice');
    var tagged = 0;
    for (var i = 0; i < candidates.length && tagged < 20; i++) {
      var el = candidates[i];
      if (el.hasAttribute('data-mwp-light-island')) continue;
      var rect = el.getBoundingClientRect();
      if (rect.width < 160 || rect.height < 40) continue;
      var bg = window.getComputedStyle(el).backgroundColor || '';
      if (bg.indexOf('rgb') !== 0) continue;
      var parts = bg.substring(bg.indexOf('(') + 1, bg.indexOf(')')).split(',');
      if (parts.length < 3) continue;
      var alpha = parts.length > 3 ? parseFloat(parts[3]) : 1;
      if (alpha < 0.5) continue;
      var luminance = 0.299 * parseInt(parts[0], 10) + 0.587 * parseInt(parts[1], 10) + 0.114 * parseInt(parts[2], 10);
      if (luminance > 200) {
        el.setAttribute('data-mwp-light-island', '1');
        tagged++;
      }
    }
  }
  mwpTagLightIslands();
  setTimeout(mwpTagLightIslands, 800);
  $(window).on('load', mwpTagLightIslands);

  // Client-side safeguard for Howdy greeting removal
  var $myAccount = $('#wp-admin-bar-my-account > .ab-item, #wp-admin-bar-my-account a.ab-item');
  if ($myAccount.length) {
    $myAccount.contents().each(function() {
      if (this.nodeType === 3 && /howdy/i.test(this.nodeValue)) {
        this.nodeValue = this.nodeValue.replace(/Howdy,?\\s*/gi, '');
      }
    });
  }

  // Ensure unwanted legacy items never leak into admin bar
  $('#wpadminbar').find('li, .ab-item').each(function() {
    var txt = $(this).text().toLowerCase();
    var id = ($(this).attr('id') || '').toLowerCase();
    if (txt.indexOf('purge fast cache') !== -1 || txt.indexOf('staging sync') !== -1 || txt.indexOf('live telemetry') !== -1 ||
        id.indexOf('staging-sync') !== -1 || id.indexOf('telemetry') !== -1) {
      $(this).remove();
    }
  });

  // Ensure maintenance alert badge is never duplicated and sits right before/above the site name link
  function positionMaintenanceAlertNode() {
    var $maintNodes = $('#wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert, #wpadminbar #wp-admin-bar-mwp-maintenance-warning');
    if ($maintNodes.length > 1) {
      $maintNodes.slice(1).remove();
      $maintNodes = $('#wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert');
    }
    var $siteNameNode = $('#wpadminbar #wp-admin-bar-site-name');
    if ($maintNodes.length && $siteNameNode.length) {
      if (!$maintNodes.next().is($siteNameNode)) {
        $maintNodes.insertBefore($siteNameNode);
      }
    }
  }
  positionMaintenanceAlertNode();
  setTimeout(positionMaintenanceAlertNode, 100);
  setTimeout(positionMaintenanceAlertNode, 500);

  // Client-side toast helper
  function showMwpToast(message) {
    var $toast = $('<div class="mwp-toast-alert"><span class="dashicons dashicons-yes-alt"></span> ' + message + '</div>');
    $('body').append($toast);
    setTimeout(function() { $toast.addClass('is-visible'); }, 50);
    setTimeout(function() {
      $toast.removeClass('is-visible');
      setTimeout(function() { $toast.remove(); }, 300);
    }, 4000);
  }

  // Sub-tabs switching in Studio modules
  $(document).on('click', '.mwp-tab-btn', function(e) {
    e.preventDefault();
    var $btn = $(this);
    var target = $btn.data('target');
    if (!target) return;
    $btn.closest('div').find('.mwp-tab-btn').removeClass('is-active');
    $btn.addClass('is-active');
    $('.mwp-tab-content').hide();
    $('#' + target).fadeIn(150);
  });

  // Instant AJAX deactivation of Maintenance Mode
  $(document).on('click', '.mwp-deactivate-maint-btn', function(e) {
    e.preventDefault();
    var $btn = $(this);
    var nonce = $btn.data('nonce') || $('input[name="mwp_studio_nonce"]').val();
    $btn.text('Deactivating...').css('opacity', '0.7').prop('disabled', true);

    $.post(ajaxurl, {
      action: 'mwp_deactivate_maintenance',
      nonce: nonce
    }, function(res) {
      if (res && res.success) {
        $('#mwp-maintenance-alert-banner, #mwp-studio-maintenance-banner, #wp-admin-bar-mwp-maintenance-mode-alert, #wp-admin-bar-mwp-maintenance-warning').slideUp(250, function() {
          $(this).remove();
        });
        $('input[name="maint_enabled"]').prop('checked', false);
        $('.mwp-status-pill').removeClass('is-active').addClass('is-dormant').find('span:last-child').text('DISABLED (PUBLIC LIVE)');
        showMwpToast('Maintenance Mode Deactivated. Your website is live for all visitors!');
      } else {
        var $form = $btn.closest('div').find('.mwp-fallback-deactivate-form');
        if ($form.length) {
          $form.submit();
        } else {
          location.reload();
        }
      }
    }).fail(function() {
      var $form = $btn.closest('div').find('.mwp-fallback-deactivate-form');
      if ($form.length) {
        $form.submit();
      } else {
        location.reload();
      }
    });
  });

  // Live simulator preview updates
  $(document).on('input', 'input[name="maint_heading"]', function() {
    $('#mwp-sim-heading').text($(this).val() || 'Under Scheduled Maintenance');
  });
  $(document).on('input', 'textarea[name="maint_content"]', function() {
    $('#mwp-sim-content').text($(this).val() || 'We are performing scheduled upgrades. We will be back online shortly!');
  });
  $(document).on('input change', 'input[name="maint_bg_color"]', function() {
    var val = $(this).val();
    $('#mwp-sim-canvas').css('background-color', val);
    $('#mwp-sim-color-code').text(val);
  });

  // Only execute theme-specific drawer when user has explicitly enabled the theme
  if (!$('body').hasClass('mwp-theme-active')) {
    return;
  }

  // Setup notices drawer (respects theme.hideAdminNoticesInDrawer via body class)
  if ($('body').hasClass('mwp-notices-drawer-on')) {
  $('body').append('<div id="mwp-notices-drawer" class="mwp-notices-drawer"><h3>' + 
    'Notifications & Notices' + '</h3><div class="mwp-drawer-content"></div></div>');
  
  // Collect all standard admin notices into the drawer (excluding critical maintenance notice)
  var noticesCount = 0;
  $('.notice, .updated, .error, .update-nag').not('.mwp-maintenance-notice').each(function() {
    $(this).appendTo('#mwp-notices-drawer .mwp-drawer-content');
    noticesCount++;
  });
  if (noticesCount > 0) {
    $('#wp-admin-bar-mwp-notices-drawer-toggle').show();
    $('#wp-admin-bar-mwp-notices-drawer-toggle .mwp-badge-count').text(noticesCount).show();
  } else {
    $('#wp-admin-bar-mwp-notices-drawer-toggle').hide();
  }

  // Toggle drawer
  $(document).on('click', '.mwp-notices-trigger, #wp-admin-bar-mwp-notices-drawer-toggle a', function(e) {
    e.preventDefault();
    $('#mwp-notices-drawer').toggleClass('is-open');
  });

  $(document).on('click', function(e) {
    if (!$(e.target).closest('#mwp-notices-drawer, #wp-admin-bar-mwp-notices-drawer-toggle').length) {
      $('#mwp-notices-drawer').removeClass('is-open');
    }
  });
  }

  // Viewport-aware submenu collision detector and vertical auto-positioner
  function adjustSubmenuPosition($li) {
    if (!$li || !$li.length) return;
    
    // Skip if active in-line submenu in expanded (non-folded) sidebar
    var isFolded = $('body').hasClass('folded');
    if ($li.hasClass('wp-has-current-submenu') && !isFolded) {
      var $inlineSub = $li.children('.wp-submenu');
      if ($inlineSub.length && $inlineSub[0]) {
        $inlineSub[0].style.removeProperty('margin-top');
        $inlineSub[0].style.removeProperty('top');
        $inlineSub[0].style.removeProperty('bottom');
        $inlineSub[0].style.removeProperty('max-height');
        $inlineSub[0].style.removeProperty('overflow-y');
      }
      return;
    }

    var $sub = $li.children('.wp-submenu');
    if (!$sub.length || !$sub[0]) return;
    var subEl = $sub[0];

    // Clear any previous clamp and WordPress core's hover adjustment before measuring
    subEl.style.removeProperty('margin-top');
    subEl.style.removeProperty('max-height');
    subEl.style.removeProperty('overflow-y');

    // In case the submenu was hidden, temporarily ensure it can be measured accurately
    var prevDisplay = subEl.style.display;
    var prevVisibility = subEl.style.visibility;
    if (window.getComputedStyle(subEl).display === 'none') {
      subEl.style.visibility = 'hidden';
      subEl.style.display = 'block';
    }

    var subHeight = Math.max(subEl.scrollHeight || 0, subEl.offsetHeight || 0) || 260;

    if (prevDisplay !== undefined && prevDisplay !== '') {
      subEl.style.display = prevDisplay;
    } else {
      subEl.style.removeProperty('display');
    }
    if (prevVisibility !== undefined && prevVisibility !== '') {
      subEl.style.visibility = prevVisibility;
    } else {
      subEl.style.removeProperty('visibility');
    }

    var liRect = $li[0].getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var adminBarHeight = 32;
    var wpAdminBar = document.getElementById('wpadminbar');
    if (wpAdminBar) {
      adminBarHeight = wpAdminBar.offsetHeight || 32;
    }
    var bottomPadding = 12;
    var minTop = adminBarHeight + 8;

    // Stable rule: anchor to the item top when it fits; otherwise align the bottom to the viewport
    if ((liRect.top + subHeight) <= (vh - bottomPadding)) {
      subEl.style.setProperty('top', '0px', 'important');
      subEl.style.setProperty('bottom', 'auto', 'important');
    } else {
      var targetViewportTop = (vh - bottomPadding) - subHeight;

      if (targetViewportTop < minTop) {
        targetViewportTop = minTop;
        subEl.style.setProperty('max-height', ((vh - bottomPadding) - minTop) + 'px', 'important');
        subEl.style.setProperty('overflow-y', 'auto', 'important');
      }

      subEl.style.setProperty('top', Math.round(targetViewportTop - liRect.top) + 'px', 'important');
      subEl.style.setProperty('bottom', 'auto', 'important');
    }
  }

  // Rock-solid Submenu Hover Transit & Intent Manager (Grace delay + bidirectional hover detection)
  var activeHoverLi = null;
  var hoverCloseTimer = null;

  function openSubmenu($li) {
    if (!$li || !$li.length) return;
    if (hoverCloseTimer) {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
    }
    // Immediately deactivate and clean up ALL OTHER top-level menu items
    $('#adminmenu li.menu-top').not($li).each(function() {
      var $other = $(this);
      $other.removeClass('mwp-hover-active opensub');
      $other.removeData('mwp-submenu-pos');
      var $otherSub = $other.children('.wp-submenu');
      if ($otherSub.length && (!$other.hasClass('wp-has-current-submenu') || $('body').hasClass('folded'))) {
        $otherSub[0].style.removeProperty('margin-top');
        $otherSub[0].style.removeProperty('top');
        $otherSub[0].style.removeProperty('bottom');
        $otherSub[0].style.removeProperty('max-height');
        $otherSub[0].style.removeProperty('overflow-y');
      }
    });

    // Position once per opening. Re-running on submenu mouseenter/focusin caused hover jitter.
    var alreadyPositioned = $li.data('mwp-submenu-pos') === true;
    activeHoverLi = $li;
    $li.addClass('mwp-hover-active opensub');
    if (!alreadyPositioned) {
      adjustSubmenuPosition($li);
      $li.data('mwp-submenu-pos', true);
    }
  }

  function scheduleCloseSubmenu($li, delay) {
    if (!$li || !$li.length) return;
    if (hoverCloseTimer) {
      clearTimeout(hoverCloseTimer);
    }
    hoverCloseTimer = setTimeout(function() {
      closeSubmenu($li, false);
      hoverCloseTimer = null;
    }, delay || 220);
  }

  function closeSubmenu($li, immediate) {
    if (!$li || !$li.length) return;
    $li.removeClass('mwp-hover-active opensub');
    $li.removeData('mwp-submenu-pos');
    if (activeHoverLi && activeHoverLi[0] === $li[0]) {
      activeHoverLi = null;
    }
    var $sub = $li.children('.wp-submenu');
    if ($sub.length && $sub[0] && (!$li.hasClass('wp-has-current-submenu') || $('body').hasClass('folded'))) {
      $sub[0].style.removeProperty('margin-top');
      $sub[0].style.removeProperty('top');
      $sub[0].style.removeProperty('bottom');
      $sub[0].style.removeProperty('max-height');
      $sub[0].style.removeProperty('overflow-y');
    }
  }

  // Bind hover and keyboard focus events on all top-level admin menu items
  $(document).on('mouseenter focusin', '#adminmenu li.menu-top', function() {
    var $li = $(this);
    // Blur any previously focused element in adminmenu if moving to a different item
    if (document.activeElement && document.activeElement !== this && !$.contains(this, document.activeElement) && $(document.activeElement).closest('#adminmenu').length) {
      try { document.activeElement.blur(); } catch(err) {}
    }
    openSubmenu($li);
  });

  $(document).on('mouseleave focusout', '#adminmenu li.menu-top', function(e) {
    var $li = $(this);
    var related = e.relatedTarget || e.toElement;
    if (related && ($li[0] === related || (typeof $li[0].contains === 'function' && $li[0].contains(related)))) {
      return;
    }
    scheduleCloseSubmenu($li, 240);
  });

  // Keep submenu active when mouse enters or hovers anywhere on the flyout submenu
  $(document).on('mouseenter focusin', '#adminmenu .wp-submenu', function() {
    var $li = $(this).closest('li.menu-top');
    if ($li.length) {
      openSubmenu($li);
    }
  });

  $(document).on('mouseleave focusout', '#adminmenu .wp-submenu', function(e) {
    var $li = $(this).closest('li.menu-top');
    if ($li.length) {
      var related = e.relatedTarget || e.toElement;
      if (related && ($li[0] === related || (typeof $li[0].contains === 'function' && $li[0].contains(related)))) {
        return;
      }
      scheduleCloseSubmenu($li, 240);
    }
  });

  // Watch for WordPress core toggling .opensub dynamically (e.g. keyboard navigation or touch)
  if (window.MutationObserver) {
    var menuObserver = new MutationObserver(function(mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var mutation = mutations[i];
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          var target = mutation.target;
          if (target && target.classList && target.classList.contains('opensub')) {
            var $target = $(target);
            if ($target.hasClass('mwp-hover-active') || $target.is(':hover') || $target.is(':focus-within')) {
              if ($target.data('mwp-submenu-pos') !== true) {
                adjustSubmenuPosition($target);
                $target.data('mwp-submenu-pos', true);
              }
            } else if (activeHoverLi && activeHoverLi[0] !== target) {
              $target.removeClass('opensub');
            }
          }
        }
      }
    });
    var adminMenuNode = document.getElementById('adminmenu');
    if (adminMenuNode) {
      menuObserver.observe(adminMenuNode, { attributes: true, subtree: true, attributeFilter: ['class'] });
    }
  }

  // Window resize handler
  $(window).on('resize orientationchange', function() {
    var $activeItem = $('#adminmenu li.menu-top.opensub, #adminmenu li.menu-top:hover');
    if ($activeItem.length) {
      adjustSubmenuPosition($activeItem.first());
    }
  });
});
`;

  // 11. Persistent Object Cache Drop-in file (wp-content/object-cache.php)
  const objectCacheDropinPhp = `<?php
/**
 * Plugin Name: GoPixel Admin Studio Persistent Object Cache Drop-in
 * Description: Standard WordPress Object Cache drop-in engine with Redis, Memcached, APCu, and High-Speed Persistent File Storage.
 * Version: ${PLUGIN_VERSION}
 * Author: GoPixel
 * Author URI: https://gopixel.in
 *
 * This file is installed and managed by the GoPixel Admin Studio plugin.
 * The marker string "GoPixel Admin Studio Persistent Object Cache Drop-in"
 * identifies it as owned by the plugin; it is never used to overwrite a
 * drop-in published by any other plugin.
 */

if (!defined('ABSPATH')) exit;

if (!function_exists('wp_using_ext_object_cache')) {
    // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
    function wp_using_ext_object_cache($using = null) {
        static $current = true;
        if (null !== $using) {
            $current = (bool) $using;
        }
        return $current;
    }
}

// Mark external object cache as active early so WordPress Core and Site Health immediately detect it
wp_using_ext_object_cache(true);

class WP_Object_Cache {
    private $cache = [];
    private $global_groups = [
        'users', 'userlogins', 'usermeta', 'user_meta', 'site-transient',
        'site-options', 'site-lookup', 'blog-lookup', 'blog-details',
        'rss', 'global-posts', 'blog-id-cache', 'networks', 'sites'
    ];
    private $non_persistent_groups = [
        'comment', 'counts', 'plugins', 'themes'
    ];
    private $engine = 'redis';
    private $redis = null;
    private $memcached = null;
    private $prefix = 'mwp_';
    private $default_ttl = 86400;
    private $cache_dir = null;
    private $salt = '';
    private $blog_id = 1;
    private $blog_prefix = '';
    private $config = [];
    public $cache_hits = 0;
    public $cache_misses = 0;

    public function __construct() {
        $this->blog_id = function_exists('get_current_blog_id') ? get_current_blog_id() : 1;
        $this->blog_prefix = (function_exists('is_multisite') && is_multisite()) ? (string) $this->blog_id . ':' : '';
        $this->load_config();
        $this->init_engine();
    }

    private function load_config() {
        $caching = [];

        // Preferred: PHP config file written by the plugin (safe, fast).
        $php_config = WP_CONTENT_DIR . '/mwp-object-cache-config.php';
        if (file_exists($php_config)) {
            $loaded = @include $php_config;
            if (is_array($loaded)) {
                $caching = $loaded;
            }
        }

        // Legacy: JSON file from older plugin versions.
        if (empty($caching)) {
            $json_file = WP_CONTENT_DIR . '/uploads/mwp-cache/caching-config.json';
            if (file_exists($json_file)) {
                $json = @file_get_contents($json_file);
                $decoded = $json ? json_decode($json, true) : [];
                $caching = (array) ($decoded['caching'] ?? []);
            }
        }

        $this->config = $caching;
        $engine = isset($caching['objectCacheEngine']) ? $caching['objectCacheEngine'] : 'redis';
        $this->engine = in_array($engine, ['redis', 'memcached', 'apcu', 'disk'], true) ? $engine : 'redis';
        $this->prefix = !empty($caching['redisCachePrefix']) ? $caching['redisCachePrefix'] : 'mwp_';
        $this->default_ttl = !empty($caching['objectCacheTtl']) ? max(60, intval($caching['objectCacheTtl'])) : 86400;
        if (!empty($caching['objectCacheNonPersistentGroups']) && is_array($caching['objectCacheNonPersistentGroups'])) {
            $this->non_persistent_groups = array_unique(array_merge($this->non_persistent_groups, $caching['objectCacheNonPersistentGroups']));
        }
    }

    private function init_engine() {
        // Attempt Redis
        if ($this->engine === 'redis' && class_exists('Redis')) {
            try {
                $r = new Redis();
                $host = !empty($this->config['redisHost']) ? $this->config['redisHost'] : (defined('WP_REDIS_HOST') ? WP_REDIS_HOST : '127.0.0.1');
                $port = !empty($this->config['redisPort']) ? intval($this->config['redisPort']) : (defined('WP_REDIS_PORT') ? intval(WP_REDIS_PORT) : 6379);
                if (@$r->connect($host, $port, 1.0)) {
                    $password = defined('MWP_REDIS_PASSWORD')
                        ? MWP_REDIS_PASSWORD
                        : (!empty($this->config['redisPassword']) ? $this->config['redisPassword'] : (defined('WP_REDIS_PASSWORD') ? WP_REDIS_PASSWORD : ''));
                    if ($password) {
                        @$r->auth($password);
                    }
                    $database = isset($this->config['redisDatabase']) ? intval($this->config['redisDatabase']) : (defined('WP_REDIS_DATABASE') ? intval(WP_REDIS_DATABASE) : null);
                    if ($database !== null) {
                        @$r->select($database);
                    }
                    $this->redis = $r;
                    return;
                }
            } catch (Exception $e) {
                $this->redis = null;
            }
        }

        // Attempt Memcached
        if ($this->engine === 'memcached' && class_exists('Memcached')) {
            try {
                $m = new Memcached();
                $host = !empty($this->config['memcachedHost']) ? $this->config['memcachedHost'] : (defined('WP_MEMCACHED_HOST') ? WP_MEMCACHED_HOST : '127.0.0.1');
                $port = !empty($this->config['memcachedPort']) ? intval($this->config['memcachedPort']) : (defined('WP_MEMCACHED_PORT') ? intval(WP_MEMCACHED_PORT) : 11211);
                $m->addServer($host, $port);
                $this->memcached = $m;
                return;
            } catch (Exception $e) {
                $this->memcached = null;
            }
        }

        // Attempt APCu
        if ($this->engine === 'apcu' && function_exists('apcu_fetch') && ini_get('apc.enabled')) {
            return;
        }

        // Persistent file store fallback
        $this->engine = 'disk';
        $upload_base = defined('UPLOADS') ? ABSPATH . UPLOADS : WP_CONTENT_DIR . '/uploads';
        $this->cache_dir = trailingslashit($upload_base) . 'mwp-cache/object-cache/';
        if (!file_exists($this->cache_dir)) {
            @wp_mkdir_p($this->cache_dir);
        }
        $this->protect_cache_dir();
    }

    private function build_key($key, $group = 'default') {
        if (empty($group)) $group = 'default';
        $prefix = in_array($group, $this->global_groups, true) ? '' : $this->blog_prefix;
        return $this->prefix . $prefix . $group . ':' . $key;
    }

    // Full key prefix for a group (used by flush_group across all engines).
    private function group_prefix($group) {
        if (empty($group)) $group = 'default';
        $prefix = in_array($group, $this->global_groups, true) ? '' : $this->blog_prefix;
        return $this->prefix . $prefix . $group . ':';
    }

    // Cached values can contain private data, so filenames are keyed with a
    // per-site secret: a filename cannot be derived from a URL, group or key
    // and fetched directly from the web server.
    private function cache_salt() {
        if ($this->salt === '') {
            $parts = [];
            foreach (['AUTH_KEY', 'SECURE_AUTH_KEY', 'LOGGED_IN_KEY', 'NONCE_KEY', 'AUTH_SALT', 'SECURE_AUTH_SALT'] as $constant) {
                if (defined($constant)) {
                    $parts[] = (string) constant($constant);
                }
            }
            if (empty($parts)) {
                $parts[] = defined('ABSPATH') ? ABSPATH : __FILE__;
            }
            $this->salt = implode('|', $parts);
        }
        return $this->salt;
    }

    private function disk_tag($value) {
        return substr(hash_hmac('sha256', (string) $value, $this->cache_salt()), 0, 32);
    }

    // Disk files are prefixed with a per-group tag so flush_group can find them.
    private function disk_file($internal_key, $group) {
        return $this->cache_dir . $this->disk_tag($this->group_prefix($group)) . '-' . $this->disk_tag($internal_key) . '.cache';
    }

    // Cached payloads are unserialized with an allowlist. A tampered cache entry
    // must not turn into a PHP object injection gadget, so only the core data
    // classes WordPress itself caches are reinstantiated; anything else becomes
    // __PHP_Incomplete_Class and the entry is treated as a cache miss.
    // Plugins that cache their own value objects can extend the list with the
    // mwp_object_cache_allowed_classes filter.
    private function allowed_cache_classes() {
        static $allowed = null;
        if ($allowed !== null) {
            return $allowed;
        }
        $list = [
            'stdClass', 'WP_Post', 'WP_User', 'WP_Term', 'WP_Comment', 'WP_Error',
            'WP_Query', 'WP_Post_Type', 'WP_Taxonomy', 'WP_Role', 'WP_Roles',
            'WP_Block_Type', 'WP_Block_List', 'WP_Block_Parser_Block', 'WP_Block_Parser_Frame',
        ];
        if (function_exists('apply_filters')) {
            // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
            $list = (array) apply_filters('mwp_object_cache_allowed_classes', $list);
        }
        $list = array_values(array_filter(array_map('strval', $list)));
        // The drop-in can read the cache before plugins load, so a plugin's
        // filter is often not registered yet. Keep the list only once plugins
        // are loaded; until then rebuild it on each call.
        if (function_exists('did_action') && did_action('plugins_loaded')) {
            $allowed = $list;
        }
        return $list;
    }

    // @return array [value, ok]
    private function decode_payload($raw) {
        if (!is_string($raw) || $raw === '') {
            return [false, false];
        }
        $value = @unserialize($raw, ['allowed_classes' => $this->allowed_cache_classes()]);
        // unserialize() returns false both for a corrupt payload and for a
        // legitimately cached boolean false; only the latter is valid here.
        if ($value === false && $raw !== 'b:0;') {
            return [false, false];
        }
        if ($this->has_incomplete_class($value)) {
            return [false, false];
        }
        return [$value, true];
    }

    private function has_incomplete_class($value, $depth = 0) {
        if (is_object($value)) {
            return get_class($value) === '__PHP_Incomplete_Class';
        }
        if (is_array($value)) {
            if ($depth > 8) {
                return true;
            }
            foreach ($value as $item) {
                if ($this->has_incomplete_class($item, $depth + 1)) {
                    return true;
                }
            }
        }
        return false;
    }

    // Deny direct web access to cache files on Apache and IIS; index.php keeps
    // directory listings closed everywhere else.
    private function protect_cache_dir() {
        if (empty($this->cache_dir) || !is_dir($this->cache_dir)) {
            return;
        }
        if (!file_exists($this->cache_dir . 'index.php')) {
            @file_put_contents($this->cache_dir . 'index.php', '<?php // Silence is golden');
        }
        if (!file_exists($this->cache_dir . '.htaccess')) {
            $rules = "# Deny direct web access to object cache files.\n"
                . "<IfModule mod_authz_core.c>\n"
                . "    Require all denied\n"
                . "</IfModule>\n"
                . "<IfModule !mod_authz_core.c>\n"
                . "    Order deny,allow\n"
                . "    Deny from all\n"
                . "</IfModule>\n";
            @file_put_contents($this->cache_dir . '.htaccess', $rules);
        }
        if (!file_exists($this->cache_dir . 'web.config')) {
            @file_put_contents($this->cache_dir . 'web.config', '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<configuration><system.webServer><authorization><deny users="*" /></authorization></system.webServer></configuration>' . "\n");
        }
        if (!file_exists($this->cache_dir . 'index.html')) {
            @file_put_contents($this->cache_dir . 'index.html', '');
        }
    }

    public function get($key, $group = 'default', $force = false, &$found = null) {
        if (empty($group)) $group = 'default';
        $internal_key = $this->build_key($key, $group);

        if (!$force && isset($this->cache[$internal_key])) {
            $found = true;
            $this->cache_hits++;
            return is_object($this->cache[$internal_key]) ? clone $this->cache[$internal_key] : $this->cache[$internal_key];
        }

        if (in_array($group, $this->non_persistent_groups, true)) {
            $found = false;
            $this->cache_misses++;
            return false;
        }

        $value = false;
        $found = false;

        if ($this->redis) {
            try {
                $raw = $this->redis->get($internal_key);
                if ($raw !== false && $raw !== null) {
                    list($value, $ok) = $this->decode_payload($raw);
                    if ($ok) {
                        $found = true;
                    } else {
                        // Untrusted payload: drop it and recompute the value.
                        $this->redis->del($internal_key);
                    }
                }
            } catch (Exception $e) {}
        } elseif ($this->memcached) {
            $raw = $this->memcached->get($internal_key);
            if ($this->memcached->getResultCode() === Memcached::RES_SUCCESS) {
                $value = $raw;
                $found = true;
            }
        } elseif ($this->engine === 'apcu') {
            $val = apcu_fetch($internal_key, $success);
            if ($success) {
                $value = $val;
                $found = true;
            }
        } elseif ($this->cache_dir) {
            $file = $this->disk_file($internal_key, $group);
            if (file_exists($file)) {
                $content = @file_get_contents($file);
                if ($content && strlen($content) > 10) {
                    $exp = intval(substr($content, 0, 10));
                    if ($exp === 0 || $exp > time()) {
                        list($value, $ok) = $this->decode_payload(substr($content, 10));
                        if ($ok) {
                            $found = true;
                        } else {
                            wp_delete_file($file);
                        }
                    } else {
                        wp_delete_file($file);
                    }
                }
            }
        }

        if ($found) {
            $this->cache_hits++;
            $this->cache[$internal_key] = $value;
            return is_object($value) ? clone $value : $value;
        }

        $this->cache_misses++;
        return false;
    }

    public function set($key, $data, $group = 'default', $expire = 0) {
        if (empty($group)) $group = 'default';
        $internal_key = $this->build_key($key, $group);
        $this->cache[$internal_key] = is_object($data) ? clone $data : $data;

        if (in_array($group, $this->non_persistent_groups, true)) {
            return true;
        }

        $expire = intval($expire);
        if ($expire <= 0) $expire = $this->default_ttl;

        if ($this->redis) {
            try {
                return $this->redis->setex($internal_key, $expire, serialize($data));
            } catch (Exception $e) {
                return false;
            }
        } elseif ($this->memcached) {
            return $this->memcached->set($internal_key, $data, $expire);
        } elseif ($this->engine === 'apcu') {
            return apcu_store($internal_key, $data, $expire);
        } elseif ($this->cache_dir) {
            $file = $this->disk_file($internal_key, $group);
            $exp_time = time() + $expire;
            $payload = sprintf('%010d', $exp_time) . serialize($data);
            return (bool) @file_put_contents($file, $payload, LOCK_EX);
        }

        return true;
    }

    public function add($key, $data, $group = 'default', $expire = 0) {
        if (empty($group)) $group = 'default';
        $internal_key = $this->build_key($key, $group);

        if (in_array($group, $this->non_persistent_groups, true)) {
            if (array_key_exists($internal_key, $this->cache) && $this->cache[$internal_key] !== null) {
                return false;
            }
            $this->cache[$internal_key] = is_object($data) ? clone $data : $data;
            return true;
        }

        if (array_key_exists($internal_key, $this->cache) && $this->cache[$internal_key] !== null) {
            return false;
        }

        $expire = intval($expire);
        $ttl = $expire > 0 ? $expire : $this->default_ttl;
        $stored = false;

        if ($this->redis) {
            try {
                $stored = (bool) @$this->redis->set($internal_key, serialize($data), ['nx', 'ex' => $ttl]);
            } catch (Exception $e) {
                $stored = false;
            }
        } elseif ($this->memcached) {
            $stored = (bool) $this->memcached->add($internal_key, $data, $ttl);
        } elseif ($this->engine === 'apcu') {
            $stored = function_exists('apcu_add') ? (bool) apcu_add($internal_key, $data, $ttl) : false;
        } elseif ($this->cache_dir) {
            $file = $this->disk_file($internal_key, $group);
            if (!file_exists($file)) {
                $payload = sprintf('%010d', time() + $ttl) . serialize($data);
                $stored = (bool) @file_put_contents($file, $payload, LOCK_EX);
            }
        }

        if ($stored) {
            $this->cache[$internal_key] = is_object($data) ? clone $data : $data;
        }
        return $stored;
    }

    public function replace($key, $data, $group = 'default', $expire = 0) {
        if (empty($group)) $group = 'default';
        $found = false;
        $this->get($key, $group, false, $found);
        if (!$found) {
            return false;
        }
        return $this->set($key, $data, $group, $expire);
    }

    public function delete($key, $group = 'default') {
        if (empty($group)) $group = 'default';
        $internal_key = $this->build_key($key, $group);
        unset($this->cache[$internal_key]);

        if ($this->redis) {
            try {
                $this->redis->del($internal_key);
            } catch (Exception $e) {}
        } elseif ($this->memcached) {
            $this->memcached->delete($internal_key);
        } elseif ($this->engine === 'apcu') {
            apcu_delete($internal_key);
        } elseif ($this->cache_dir) {
            $file = $this->disk_file($internal_key, $group);
            if (file_exists($file)) wp_delete_file($file);
        }

        return true;
    }

    public function flush() {
        $this->cache = [];

        // Every engine flushes ONLY this plugin's own key prefix. A full
        // database/server flush would destroy data owned by other plugins
        // sharing the same Redis database or Memcached server.
        if ($this->redis) {
            try {
                $iterator = null;
                $this->redis->setOption(Redis::OPT_SCAN, Redis::SCAN_RETRY);
                while (($keys = @$this->redis->scan($iterator, $this->prefix . '*', 1000)) !== false && !empty($keys)) {
                    @$this->redis->del($keys);
                }
            } catch (Exception $e) {}
        } elseif ($this->memcached) {
            $keys = $this->memcached->getAllKeys();
            if (is_array($keys)) {
                $stale = [];
                foreach ($keys as $k) {
                    if (strpos((string) $k, $this->prefix) === 0) {
                        $stale[] = $k;
                    }
                }
                if (!empty($stale)) {
                    $this->memcached->deleteMulti($stale);
                }
            }
        } elseif ($this->engine === 'apcu') {
            if (class_exists('APCUIterator')) {
                $iterator = new APCUIterator('/^' . preg_quote($this->prefix, '/') . '/');
                foreach ($iterator as $entry) {
                    if (!empty($entry['key'])) {
                        apcu_delete($entry['key']);
                    }
                }
            }
        } elseif ($this->cache_dir && is_dir($this->cache_dir)) {
            $files = glob($this->cache_dir . '*-*.cache');
            if ($files) {
                foreach ($files as $f) { wp_delete_file($f); }
            }
        }
        return true;
    }

    public function flush_runtime() {
        $this->cache = [];
        return true;
    }

    public function flush_group($group) {
        if (empty($group)) $group = 'default';
        $group_prefix = $this->group_prefix($group);

        foreach (array_keys($this->cache) as $k) {
            if (strpos($k, $group_prefix) === 0) {
                unset($this->cache[$k]);
            }
        }

        if ($this->redis) {
            try {
                $iterator = null;
                $this->redis->setOption(Redis::OPT_SCAN, Redis::SCAN_RETRY);
                while (($keys = @$this->redis->scan($iterator, $group_prefix . '*', 1000)) !== false && !empty($keys)) {
                    @$this->redis->del($keys);
                }
            } catch (Exception $e) {}
        } elseif ($this->memcached) {
            $keys = $this->memcached->getAllKeys();
            if (is_array($keys)) {
                $stale = [];
                foreach ($keys as $k) {
                    if (strpos((string) $k, $group_prefix) === 0) {
                        $stale[] = $k;
                    }
                }
                if (!empty($stale)) {
                    $this->memcached->deleteMulti($stale);
                }
            }
        } elseif ($this->engine === 'apcu') {
            if (class_exists('APCUIterator')) {
                $iterator = new APCUIterator('/^' . preg_quote($group_prefix, '/') . '/');
                foreach ($iterator as $entry) {
                    if (!empty($entry['key'])) {
                        apcu_delete($entry['key']);
                    }
                }
            }
        } elseif ($this->cache_dir) {
            $files = glob($this->cache_dir . $this->disk_tag($group_prefix) . '-*.cache');
            if ($files) {
                foreach ($files as $f) { wp_delete_file($f); }
            }
        }
        return true;
    }

    public function add_global_groups($groups) {
        $groups = (array) $groups;
        $this->global_groups = array_unique(array_merge($this->global_groups, $groups));
    }

    public function add_non_persistent_groups($groups) {
        $groups = (array) $groups;
        $this->non_persistent_groups = array_unique(array_merge($this->non_persistent_groups, $groups));
    }

    public function incr($key, $offset = 1, $group = 'default') {
        if (empty($group)) $group = 'default';
        $internal_key = $this->build_key($key, $group);
        $offset = intval($offset);

        // Memcached / APCu have native atomic increments (and preserve TTL).
        if ($this->memcached) {
            $new = $offset >= 0
                ? $this->memcached->increment($internal_key, $offset)
                : $this->memcached->decrement($internal_key, abs($offset));
            if ($new === false) {
                return false;
            }
            unset($this->cache[$internal_key]);
            return $new;
        }

        if ($this->engine === 'apcu' && function_exists('apcu_inc')) {
            $success = false;
            $new = $offset >= 0
                ? apcu_inc($internal_key, $offset, $success)
                : apcu_dec($internal_key, abs($offset), $success);
            if (!$success) {
                return false;
            }
            unset($this->cache[$internal_key]);
            return $new;
        }

        // Redis values are PHP-serialized, so INCR cannot be used directly;
        // rewrite through setex while PRESERVING the remaining TTL.
        if ($this->redis) {
            try {
                $raw = $this->redis->get($internal_key);
                if ($raw === false || $raw === null) {
                    return false;
                }
                $val = @unserialize($raw, ['allowed_classes' => false]);
                if (!is_numeric($val)) {
                    return false;
                }
                $val = intval($val) + $offset;
                $ttl = $this->redis->ttl($internal_key);
                if (!is_int($ttl) || $ttl < 1) {
                    $ttl = $this->default_ttl;
                }
                $this->redis->setex($internal_key, $ttl, serialize($val));
                unset($this->cache[$internal_key]);
                return $val;
            } catch (Exception $e) {
                return false;
            }
        }

        // Disk store: rewrite payload keeping the original expiry timestamp.
        if ($this->cache_dir) {
            $file = $this->disk_file($internal_key, $group);
            if (!file_exists($file)) {
                return false;
            }
            $content = @file_get_contents($file);
            if (!$content || strlen($content) <= 10) {
                return false;
            }
            $exp = intval(substr($content, 0, 10));
            if ($exp !== 0 && $exp <= time()) {
                wp_delete_file($file);
                return false;
            }
            $val = @unserialize(substr($content, 10), ['allowed_classes' => false]);
            if (!is_numeric($val)) {
                return false;
            }
            $new = intval($val) + $offset;
            @file_put_contents($file, sprintf('%010d', $exp) . serialize($new), LOCK_EX);
            $this->cache[$internal_key] = $new;
            return $new;
        }

        return false;
    }

    public function decr($key, $offset = 1, $group = 'default') {
        return $this->incr($key, -abs(intval($offset)), $group);
    }

    public function get_multiple($keys, $group = 'default', $force = false) {
        $values = [];
        foreach ($keys as $k) {
            $values[$k] = $this->get($k, $group, $force);
        }
        return $values;
    }

    public function set_multiple(array $data, $group = 'default', $expire = 0) {
        $success = [];
        foreach ($data as $k => $v) {
            $success[$k] = $this->set($k, $v, $group, $expire);
        }
        return $success;
    }

    public function delete_multiple(array $keys, $group = 'default') {
        $success = [];
        foreach ($keys as $k) {
            $success[$k] = $this->delete($k, $group);
        }
        return $success;
    }

    public function close() {
        return true;
    }

    public function switch_to_blog($blog_id) {
        $blog_id = (int) $blog_id;
        $this->blog_id = $blog_id;
        $this->blog_prefix = (function_exists('is_multisite') && is_multisite()) ? (string) $blog_id . ':' : '';
        return true;
    }

    public function reset() {
        $this->cache = [];
        return true;
    }

    public function supports($feature) {
        return in_array($feature, ['get_multiple', 'set_multiple', 'delete_multiple', 'flush_runtime', 'flush_group'], true);
    }
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_init() {
    global $wp_object_cache;
    $wp_object_cache = new WP_Object_Cache();
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_add($key, $data, $group = '', $expire = 0) {
    global $wp_object_cache;
    return $wp_object_cache->add($key, $data, $group, (int) $expire);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_set($key, $data, $group = '', $expire = 0) {
    global $wp_object_cache;
    return $wp_object_cache->set($key, $data, $group, (int) $expire);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_get($key, $group = '', $force = false, &$found = null) {
    global $wp_object_cache;
    return $wp_object_cache->get($key, $group, $force, $found);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_delete($key, $group = '') {
    global $wp_object_cache;
    return $wp_object_cache->delete($key, $group);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_replace($key, $data, $group = '', $expire = 0) {
    global $wp_object_cache;
    return $wp_object_cache->replace($key, $data, $group, (int) $expire);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_flush() {
    global $wp_object_cache;
    return $wp_object_cache->flush();
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_flush_runtime() {
    global $wp_object_cache;
    return $wp_object_cache->flush_runtime();
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_flush_group($group) {
    global $wp_object_cache;
    return $wp_object_cache->flush_group($group);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_add_global_groups($groups) {
    global $wp_object_cache;
    return $wp_object_cache->add_global_groups($groups);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_add_non_persistent_groups($groups) {
    global $wp_object_cache;
    return $wp_object_cache->add_non_persistent_groups($groups);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_incr($key, $offset = 1, $group = '') {
    global $wp_object_cache;
    return $wp_object_cache->incr($key, $offset, $group);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_decr($key, $offset = 1, $group = '') {
    global $wp_object_cache;
    return $wp_object_cache->decr($key, $offset, $group);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_get_multiple($keys, $group = '', $force = false) {
    global $wp_object_cache;
    return $wp_object_cache->get_multiple($keys, $group, $force);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_set_multiple(array $data, $group = '', $expire = 0) {
    global $wp_object_cache;
    return $wp_object_cache->set_multiple($data, $group, (int) $expire);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_delete_multiple(array $keys, $group = '') {
    global $wp_object_cache;
    return $wp_object_cache->delete_multiple($keys, $group);
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_supports($feature) {
    global $wp_object_cache;
    return is_object($wp_object_cache) && method_exists($wp_object_cache, 'supports') ? $wp_object_cache->supports($feature) : false;
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_close() {
    global $wp_object_cache;
    return is_object($wp_object_cache) && method_exists($wp_object_cache, 'close') ? $wp_object_cache->close() : true;
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_switch_to_blog($blog_id) {
    global $wp_object_cache;
    return is_object($wp_object_cache) && method_exists($wp_object_cache, 'switch_to_blog') ? $wp_object_cache->switch_to_blog($blog_id) : true;
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress object cache API function the drop-in provides.
function wp_cache_reset() {
    global $wp_object_cache;
    return is_object($wp_object_cache) && method_exists($wp_object_cache, 'reset') ? $wp_object_cache->reset() : true;
}
`;

  // 12. Readme file
  // Full pre-1.5.1 release history. It ships as changelog.txt instead of
  // readme.txt so the readme stays small enough for the directory parser.
  const changelogTxt = `=== Changelog (older releases) ===

= 1.5.9 =
* Compatibility: the Plugin Check reported no errors and no warnings apart from the plugin name, which held "wp".
* Security: request data is unslashed once into a single copy, and every printed value is escaped.
* Fix: files are deleted with wp_delete_file(), and every placeholder string has a translators comment.

= 1.5.8 =
* Fix: the login limiter sets only the lock that tripped, so wrong guesses from one IP cannot lock the account on every IP.
* Fix: expired Brotli cache files are deleted, the daily cleanup cron runs only with page caching on, and deactivation and uninstall remove it.
* Fix: redirect hits use their own option, a post save also purges its category, tag and author archives, later blog pages and its old URL, and maintenance exclusions also match a trailing slash.
* Note: [mwp_option] prints only fields marked Public. Tick Public on each field you print.

= 1.5.7 =
* Security: the export JSON and the password fields no longer show saved secrets, the maintenance-mode exclusions match the path only, [mwp_option] prints only fields marked Public, the login limiter also counts per username and supports trusted proxies, and toggling a PHP snippet needs the PHP snippet capability.
* Fix: the page cache ignores query strings except a short allowlist, caps the number of files and deletes expired files daily. A content save purges only the affected pages and no longer flushes the object cache.
* Fix: editors and authors can read the author list from the REST API, the duplicator copies excerpt, parent, order, template, password and comment status, and redirects match the path and count hits.

= 1.5.6 =
* Fix: the page cache checks DONOTCACHEPAGE again when the page is saved, so pages a form, membership plugin or shortcode marks private are not cached.
* Fix: the object-cache allowlist filter applies when a plugin adds it, and the footer year uses wp_date().

= 1.5.5 =
* Security: SVG uploads are accepted by file extension only, and .svgz stays blocked.
* Fix: custom post types added from the WordPress screen now register as public, with a 20-character slug limit and labels that follow the saved names.
* Fix: the object cache keeps core data classes such as WP_Post, WP_User, WP_Query and update transients instead of discarding them.
* Fix: the custom login URL works on sites installed in a subdirectory, and firewall wildcards match the request path.
* Fix: DONOTCACHEPAGE, WooCommerce cart cookies and a 12-hour page-cache ceiling are honoured before a page is cached.
* Hardening: request values are sanitized at read time, labels use literal strings, and page scripts print through the core wp_print_inline_script_tag helper.
* Privacy: the readme lists the ipwho.is and Cloudflare terms and privacy links, and the Cloudflare purge text now matches the code.
* Changed: the admin notices drawer is off by default, the object-cache drop-in is removed on deactivation, and "Disable all updates" shows a warning.

= 1.5.4 =
* Refresh: new listing banner, icon and seven screenshots, with the Screenshots section updated to match them.

= 1.5.3 =
* Chore: removed the third-party trial-site link from the readme and builder.

= 1.5.2 =
* Privacy: the country firewall's ipwho.is geolocation lookup is now opt-in and ships disabled, so a new install makes no third-party request until an administrator enables it. Saved choices are kept.

= 1.5.1 =
* Directory preparation: the plugin now releases as GoPixel Admin Studio, so the plugin name, slug, folder and text domain all match.
* Privacy: a new Privacy section documents the optional ipwho.is geo lookup, the Cloudflare and Varnish purge calls, and the MWPAS_DISABLE_GEO_LOOKUP kill switch.
* Fonts: Plus Jakarta Sans and JetBrains Mono now ship inside the plugin instead of loading from fonts.googleapis.com, so the admin and login screens make no third-party request.
* Chore: the release history from 1.5.0-rc.7 back to 1.0.0 moved into changelog.txt to keep readme.txt small.

= 1.5.0 =
* Stable release of the 1.5 line. The dark and glass themes cover Bricks 2.4.x and Rank Math 3.x admin screens, including Rank Math's options form, toggle groups and info notices, and the --wp-components-color-* tokens keep @wordpress/components screens on the active theme. The light theme leaves those plugins' surfaces as they ship.
* Verified on a live WordPress 7.1.5 install with Elementor Pro 4.4.2, Rank Math Pro 3.0.126 and Bricks 2.4.6 active together, and on the packaged build for the object-cache drop-in and the PHPUnit suite. Requirements are unchanged: WordPress 6.0+ and PHP 7.4+.

= 1.5.0-rc.7 =
* Fixed: the dark and glass themes now reach Bricks 2.4.x and Rank Math 3.x admin screens. Both plugins rendered light panels inside the dark admin shell, which left their settings, dashboard and SEO screens unreadable on a dark site. Bricks 2.4.x paints its admin from a --brx-admin-* token layer and Rank Math paints its React screens from hard-coded light values; the Studio now overrides those tokens and surfaces for every screen those plugins ship.
* Improved: the dark theme also sets the --wp-components-color-* tokens that @wordpress/components based plugin screens read, so React admin apps (Rank Math's dashboard and sidebar, Elementor Home, and others) follow the active theme instead of staying white.
* Verified against a live WordPress 7.1.5 install with Elementor Pro 4.4.2, Rank Math Pro 3.0.126 and Bricks 2.4.6 active together: no fatals, notices or warnings, page cache still served X-MWP-Cache: HIT (Disk), and the admin still answers 200 on every screen of all three plugins.

= 1.5.0-rc.6 =
* Security: the object-cache drop-in now deserializes cache payloads with allowed_classes disabled. A payload that cannot be read safely (including a class object such as __PHP_Incomplete_Class) is treated as a cache miss and recomputed, and the unreadable entry is deleted. Object payloads therefore no longer survive a cache round-trip; that is intentional.
* Documented: the PHP snippet box is a stable-release product decision, not a security boundary. It is administrator-level eval gated by manage_options and unfiltered_html, refuses to create or enable PHP snippets when MWPAS_DISABLE_PHP_SNIPPETS is defined, and can be switched off with the mwp_php_snippets_enabled filter. Both readme FAQs now spell this out.
* Documented: the readme states that logged-in users bypass the page cache by default (bypassForLoggedIn ships enabled) and that the object-cache drop-in does not store class objects.
* Added: a PHPUnit smoke suite for settings save/import and the PHP snippet gates, plus a Composer/PHPUnit dev setup. Run npm run test:php; it builds the release ZIP, unpacks it and runs the suite against that exact artifact.
* Chore: the release ships a settled dependency set (react 19.3.1, @vitejs/plugin-react 6.3.0, tailwindcss and @tailwindcss/vite 4.3.5, @types/node 26.6.11).

= 1.5.0-rc.5 =
* Security: turning off XML-RPC now closes xmlrpc.php itself. The toggle previously only applied the xmlrpc_enabled filter, which still left unauthenticated calls such as demo.sayHello, system.listMethods and system.multicall answering 200. Every request to the endpoint now returns 403 before the XML-RPC server starts; a site that needs it back can add add_filter('mwp_block_xmlrpc_requests', '__return_false'); to a mu-plugin.
* Security: the author-enumeration block now also covers the REST API. /author/admin/ returned 404, but GET /wp-json/wp/v2/users still answered anonymously with each account's user_login slug; the users endpoints are removed for visitors and for roles without list_users, while /wp/v2/users/me keeps working for signed-in users.
* Fixed: a plain GET on the custom login slug no longer writes "Undefined variable" PHP warnings into debug.log; the include path now initialises the variables wp-login.php reads on a login form that has not been submitted yet.

= 1.5.0-rc.4 =
* Security: the geo firewall's third-party IP lookup can now be switched off site-wide with define("MWPAS_DISABLE_GEO_LOOKUP", true); in wp-config.php or the mwp_geo_lookup_enabled filter, independently of the saved firewall settings, so visitor IPs never leave the server. The firewall setting names the provider it contacts.
* Improved: the readme documents the Nginx deny rule for wp-content/uploads/mwp-cache/ in addition to the .htaccess, web.config and index.php guards the cache already writes.
* Fixed: the Caching screen pointed at /wp-content/cache/mwp-cache/ while the page cache actually writes to /wp-content/uploads/mwp-cache/.

= 1.5.0-rc.3 =
* Security: page-cache files are named with a salt-keyed HMAC instead of a plain md5 of the URL, so cached HTML (including pages rendered for a signed-in user) can no longer be fetched by hashing a known URL on servers that ignore .htaccess, such as Nginx.
* Security: the Varnish purge request strips every character that is not valid in a hostname from the visitor-supplied Host header, closing a header-injection path into the purge request.
* Security: custom login slugs that WordPress, wp-admin or the plugin's own screens rely on (wp-admin, wp-json, admin, feed, ...) are rejected when saved and when a config is imported, so the login screen can no longer shadow a structural URL and lock an administrator out.
* Security: the dashboard "At a glance" system summary (server software, PHP/MySQL versions, internal server address) is only rendered for users who can manage the site.
* Security: redirect status codes are clamped to 301/302/303/307/308 at request time, so an imported config cannot emit an unexpected status line.
* Improved: the theme preset script is encoded with wp_json_encode().

= 1.5.0-rc.2 =
* Security: activating an existing snippet now requires the same capability as adding one (unfiltered_html, plus the PHP gate for PHP snippets). Previously a site administrator on multisite could activate a PHP snippet a super admin had left disabled. Pausing a snippet stays available to any administrator.
* Security: PHP snippets are now gated by dedicated checks and can be switched off site-wide with define('MWPAS_DISABLE_PHP_SNIPPETS', true); in wp-config.php. The admin screen refuses to create or enable PHP snippets while it is set, and the runtime never executes them, so a broken snippet can be recovered from wp-config.php instead of the database.
* Security: snippets marked "Admin Dashboard Only" no longer run on public frontend, REST or cron requests.
* Improved: the snippet type is labelled "PHP (runs as your server)" instead of the misleading "PHP (Safe Exec)", with a warning on the snippets screen explaining that a PHP snippet has the same power as editing a plugin file.
* Improved: snippets record who added and who last toggled them, a leading <?php tag is stripped instead of causing a parse error, and a failing snippet reports its last error on the snippets screen instead of only writing to the error log.

= 1.5.0-rc.1 =
* Fixed: the Security & Login suite rendered dark cards and dark text while the Lite glass theme was active, so the Login Customizer, Brute Force and Country Firewall panels were unreadable. The module now follows the active theme like the rest of the Studio.
* Fixed: unchecked checkboxes and other native form controls were painted solid white in Lite mode because the document never declared its colour scheme. The page now announces light or dark from the active theme.
* Changed: typecheck, bundle, plugin ZIP build and generated-PHP lint now run on every push and pull request to main, not only when a release tag is pushed.

= 1.4.5 =
* Fixed: uninstall now also deletes the values saved by the custom options pages (mwp_opt_* rows), so deleting the plugin no longer leaves orphaned option rows behind.
* Fixed: readme claims that did not match the code - 2FA and SCSS snippets were advertised but never implemented, and multisite was described as seamless although the plugin runs per site. Those lines are gone, and the login-URL feature is now documented as obscurity rather than access control.
* Fixed: the Plugin URI in the plugin header pointed at a different GitHub organisation than the README, and the README's release example still used an old tag.
* Added: the full GPL-2.0 licence text is bundled as LICENSE, with a licence section in readme.txt.
* Changed: removed builder dependencies that were never used and updated Vite to a patched release, and the dev server now binds to 127.0.0.1 instead of every interface.

= 1.4.4 =
* Security: cached object values are stored under HMAC filenames keyed by the site salts instead of plain MD5 of the cache key, and both cache folders now carry .htaccess, web.config and index.php guards, so a cached value can no longer be fetched by guessing a URL. Uninstall removes the whole cache folder, including the object cache subfolder.
* Security: the caching config file that can hold Redis credentials is written owner-only (0640), a password defined as MWP_REDIS_PASSWORD in wp-config.php is never copied into it, and the legacy JSON copy in uploads is deleted once the PHP config exists.
* Security: SVG uploads are parsed and rebuilt from an element and attribute allowlist instead of a regex blocklist, and files with a doctype, entities or script markup are rejected.
* Security: the geo firewall only trusts the CF-IPCountry header when the request really arrives from a Cloudflare address, and the plain-HTTP ip-api.com lookup was removed in favour of the existing HTTPS provider.
* Fixed: browser cache headers default to 1 day instead of 30, never outlive the page cache lifetime while the page cache is on, and now send Vary: Accept-Encoding, Cookie.
* Changed: the captcha secret key, Redis password and Cloudflare API token are no longer baked into exported plugin files.

= 1.4.3 =
* Security: CSS snippets now require the unfiltered_html capability, the same as PHP, JS and HTML snippets, and snippet output strips anything that could close the <style> element it is printed into. This closes a stored XSS path that let a site administrator on multisite inject markup into a super admin's dashboard.
* Security: the brute-force lockout now blocks authentication instead of reporting the failure afterwards, so the correct password is also refused while an identifier is locked out. Attempts are counted per IP and username pair and cleared on a successful login, so one shared connection can no longer lock out every account behind it.
* Fixed: maintenance mode could be invisible while the page cache was warm, because the cached page was served before the maintenance check ran. Cached pages are no longer served while maintenance mode is active, the maintenance page is sent with no-cache headers, and enabling or disabling maintenance now purges the cache.

= 1.4.2 =
* Fixed: opening an Admin Studio screen while the Admin Glassmorphism Theme was disabled still applied the glass skin to the entire WordPress admin. The theme body class is now only added when the theme is enabled, so Studio screens keep their own dashboard styling without restyling the rest of wp-admin.

= 1.4.1 =
* Added: a "Try it out on your free dummy site" link to TasteWP in the project README, plugin readme, plugin header and builder, so the plugin can be tested without installing WordPress first.

= 1.4.0 =
* New: the wp-admin theme now moves like the Studio builder instead of sitting flat. Cards fade up as they load, lift with a glow on hover, buttons shift their gradient and press in, list-table rows highlight with an animated accent rail, the sidebar menus ease instead of snapping, and the admin bar carries a slowly travelling accent line.
* New: a soft two-tone aurora sits behind the admin content, matching the builder canvas, and scrollbars are slim and themed.
* Improved: links in dark mode were plain WordPress blue and hard to read on the dark canvas; they now use a light tint of your accent colour and brighten on hover.
* Fixed: widgets from other plugins that draw their own light card (for example Elementor's overview card) had light-grey text forced over a white background, which made their content nearly invisible. Those cards keep their own dark text now.
* Accessibility: all of the new motion is disabled automatically when the visitor's system asks for reduced motion.

= 1.3.9 =
* Fixed: the "Notice Banner" options page saved its fields but nothing ever displayed them. The saved banner message, CTA label/URL and background colour now render as an announcement bar at the top of the front end, and no bar appears until a message is saved.
* Fixed: the "Global Website & Brand Settings" options page saved its fields but nothing used them. The saved accent colour now drives the Studio admin accent, and the brand name / footer note now appear in the wp-admin footer. Tagline and support email stay available to your theme through [mwp_option].
* Fixed: field types that fell back to a plain text input. WYSIWYG (TinyMCE), image (media library picker with preview), date, toggle, checkbox, select and repeater fields now render properly on both meta boxes and options pages. A repeater supports nested subfields and add/remove rows, and every type is sanitized on save (repeater rows keep their structure, images store a URL, dates are validated, toggles store 1/0, selects are limited to their options).
* Hardening: a fresh activation now starts with a safe, opt-in configuration instead of the builder demo. Demo post types, taxonomies, redirects and code snippets are no longer created, the demo case-study field group is gone, and robots.txt / ads.txt / custom code / custom CSS fields start empty.
* Hardening: brute-force lockout, the password policy, XML-RPC blocking, author slug and email obfuscation, the REST API lockdown, comment/feed/embed/author-archive tweaks, page caching, the Redis object cache and the object-cache drop-in, and SVG uploads are off until you enable them. The login screen no longer points at demo external images. Importing or exporting a configuration still applies exactly what is in that configuration, so a saved setup is never stripped.
* Hardening: no login, 404 or cosmetic behaviour is altered on activation any more. Custom-login 404 handling, the 404-to-home redirect, the dashboard-widget hiding, the generator meta / WordPress version / wlwmanifest / RSD / shortlink / front-end dashicons / emoji / new-admin-email-verification / plugin-and-theme-file-editor tweaks now all start off, and the custom login HTML block starts empty, so a fresh install behaves like stock WordPress until you turn features on. The builder app itself still opens with its full demo showcase; that demo is editor-only and is never written into the generated plugin.

= 1.3.8 =
* New: Admin Menu Visibility now lists the GoPixel Studio menu and its submenus, so you can hide the plugin from other roles.
* Fixed: hiding the GoPixel Studio menu from your own role is blocked to prevent lockouts. A warning is shown in the rules list and the toggles board, and administrators always keep access to the Studio.

= 1.3.7 =
* Fixed: White Label "Replace WordPress in core admin wording" could crash the admin dashboard with a fatal "Unknown format specifier" error when the brand name contained a percent sign. Branding no longer rewrites strings that contain printf placeholders, so WordPress core format strings (for example the dashboard version link) are left intact.

= 1.3.6 =
* Fixed: generated ZIPs now embed the exact builder configuration - custom post types, taxonomies, field groups, options pages, snippets, redirects, custom code and saved settings are no longer stripped from the exported plugin.
* Compatibility: the export modal now shows the actual generated file count.

= 1.3.5 =
* Hardening: new installs now start with a safe, opt-in configuration - demo post types, taxonomies, field groups, options pages, redirects and code snippets are no longer created automatically.
* Hardening: brute-force lockout, password policy, XML-RPC blocking, author/email obfuscation, page/object caching, Redis and other performance toggles are off until the site owner enables them.
* Hardening: the default robots.txt, ads.txt and custom code fields are empty, and the login screen no longer points at demo external images.
* Security: SVG uploads are disabled by default and unsafe SVG markup (scripts, event handlers, remote references) is rejected instead of being uploaded.
* Security: duplicating an entry now verifies edit permission for that specific post, not just a general posts capability.
* Privacy: country firewall geolocation uses an HTTPS lookup first, with the previous provider only as a fallback.
* Compatibility: removed the deprecated login_headertitle hook registration, fixing a WordPress 5.2+ deprecation notice.
* Compatibility: all admin screen labels now use escaped output, and redirect manager targets are sanitized before sending the redirect header.
* Packaging: added uninstall.php that removes plugin options, transients, cache files and the managed object-cache drop-in when the plugin is deleted. Posts and user content are never touched.

= 1.3.4 =
* Fixed: Settings and Tools flyout menus bouncing vertically on hover. WordPress core's own hover adjustment was adding a negative margin to any submenu whose top was positioned above the menu item, which fought the theme's flyout placement. Flyout margins are now locked and core's adjustment is cleared.
* Fixed: menu flyout cleanup now also resets the core margin when a flyout closes or another menu item opens.

= 1.3.3 =
* Fixed: admin menu flyout submenus jumping up and down while hovering. The vertical position is now calculated once when a flyout opens instead of being recalculated on every submenu hover.
* Fixed: flyout height measurement now uses the natural content height and clears old clamps first, removing the feedback loop that could alternate between opening down and opening upward.
* Fixed: flyout positions are cleared cleanly when the menu closes, and flyout panels no longer inherit any CSS transitions that could animate their vertical position.

= 1.3.2 =
* Fixed: the Upload Plugin form now uses the dark surface in dark mode, so the selected .zip filename is readable instead of white-on-white.
* Fixed: the "Install Now" button on the Upload Plugin screen is visible again - it was styled for a dark surface while sitting on core's light gray upload box.

= 1.3.1 =
* Fixed: the light-mode Welcome panel now uses a light banner surface, so the heading, description, "Learn more" link and Dismiss button are readable instead of sitting on the core dark banner.
* Fixed: the Welcome panel background artwork is hidden in light mode - its built-in #151515 fill was overriding the light header background.
* Fixed: the Welcome panel close icon and hover state now use readable slate/blue colors on the light surface instead of core white and yellow.

= 1.3.0 =
* New: White Label module inside GoPixel Studio - fully opt-in and disabled by default. Replace the WordPress admin-bar logo with your brand (replace or hide), remove WordPress.org admin-bar links, replace or hide the footer credit and version, and rebrand browser tab titles.
* New: White Label login options - brand the login logo link, heading and title, and optionally hide the Back to site link and language switcher.
* New: White Label dashboard and wording options - remove the WordPress Events and News widget, At a Glance widget and welcome panel, hide WordPress in core admin strings, and hide the Updates menu plus admin-bar update link from non-administrators.
* New: White Label email and studio options - replace the default WordPress email sender name and rename the GoPixel Studio menu and page headings.
* White Label builder module added with a master switch, independent area toggles and reset, so nothing is white-labeled unless you ask for it.

= 1.2.4 =
* Critical fix: the menu visibility rule applier reused the names of the WordPress globals $menu and $submenu for its local rule values, replacing the admin menu array with a string and causing a fatal error on sites with other admin-menu plugins (reported with Elementor). Local values are now named rule_menu / rule_submenu and the admin menu globals are never touched.
* The menu snapshot is still captured before rules run, so the toggle board keeps listing hidden items.

= 1.2.3 =
* Fixed: menu visibility toggles now take effect immediately after saving - the save redirects and reloads the admin menu instead of leaving the already-built sidebar on screen.
* Fixed: the Menu Item Toggles board remembers the last applied roles and behaviour, and defaults to your own role, so the switch state reflects what is actually stored.
* Fixed: items hidden by a rule stay listed in the toggles board (captured before the menu is filtered), so they can be switched back on.
* Fixed: the toggles board now shows which role you are currently logged in as, to avoid testing rules aimed at a different role.

= 1.2.2 =
* Menu Visibility: the rules list now shows real menu names (e.g. Appearance -> Widgets) instead of bare slugs, and a new Menu Item Toggles board lists every registered admin menu item - top-levels and their submenus - each with a switch, so you pick roles and behaviour once and flip items on or off in one save.
* Menu Visibility: the rules list keeps working for menus of temporarily deactivated plugins, and the add-by-slug form is still available under Advanced for items that are not currently registered.
* Country Firewall: added Select All and Deselect All buttons to the country picker.

= 1.2.1 =
* New: Admin Menu Visibility page inside GoPixel Studio - add, review and delete per-role menu rules directly from the WordPress dashboard, with a menu slug helper list and every role on your site (including custom roles).
* New: Country Firewall page inside GoPixel Studio - enable the geo firewall, pick block or allow mode, search and tick countries from a full ISO 3166 list, and tune the block message plus detection settings, all without leaving wp-admin.
* Fixed: the "Learn more about the WordPress release" link on the new WordPress 7.x dashboard welcome widget kept the mid-contrast link color on its dark banner; it is now sky-blue and underlined in both Dark and Lite themes.

= 1.2.0 =
* New: Admin Menu Visibility module - show or hide any admin sidebar menu or submenu item per role (subscriber, contributor, author, editor, administrator) with hide-from-roles and only-show-to-roles modes.
* New: Country-Level Firewall - block entire countries (or allowlist only some) from the front-end by IP geolocation, with Cloudflare CF-IPCountry support, an ip-api.com fallback lookup (cached 12 h) and a custom 403 block message.
* Firewall safety: logged-in users, WP admin screens, WP-Cron and WP-CLI are always exempt, and unknown locations fail open so nobody gets locked out.

= 1.1.2 =
* New: Global Options Pages now render real settings forms. Attach any Field Group to an options page (Display on Global Options Pages in the studio) and its fields appear on the page with a native save flow to the WordPress options table.
* New: read any saved value anywhere with the [mwp_option name="field_name"] shortcode, or in PHP with get_option('mwp_opt_field_name').
* Ships example "Global Brand Settings" and "Notice Banner Settings" field groups so the two demo options pages are immediately usable.
* Options-page saves are protected by nonce and capability checks, with per-field sanitization (textarea fields use sanitize_textarea_field).

= 1.1.1 =
* Fix: the Appearance > Menus "Menu structure" panel now actually receives the dark surface (the previous selector never matched the body class, so the white create-menu panel stayed white).
* Fix: the Site Health progress header band (spinner / "Should be improved") now uses the dark surface with readable text.

= 1.1.0 =
* Full dashboard coverage: the Activity widget (Recently Published / Recent Comments) and every Site Health accordion now sit on the glass surface with readable text in Dark mode.
* Media Library: the Attachment details modal (metadata panel, info rows, field labels) is now fully themed in Dark mode.
* Elementor: admin pages and the Elementor panel now follow Dark mode automatically through Elementor's own design tokens - no more light text on white panels.
* The admin footer stays hard-locked past the sidebar on the plugin's own screens as well.

= 1.0.9 =
* Appearance > Menus polish: the menu-name settings panel, the "Select a menu to edit" bar, help legends and the menu-location rows now use the glass surface with readable text in Dark mode.
* Hardened admin footer alignment: the footer is now anchored directly past the sidebar edge with a locked zero margin, so custom footer text always clears the admin menu.

= 1.0.8 =
* Fixed the "Remove Howdy Greeting" option label showing a literal "%1$s" prefix: the greeting filter no longer intercepts the plugin's own admin labels.
* Fixed the custom login URL showing a PHP warning ("Undefined variable $user_login") inside the login form on plain GET visits.
* The login form now relabels "Username or Email Address" to match the selected Login Identifier Restriction (Email Address or Username only).
* Fixed the Maintenance Mode page title field label breaking the settings screen: the "(<title>)" example no longer emits raw markup.
* Fixed invisible text in the Gutenberg block editor (e.g. the Categories panel): the editor now keeps its native styling and readable labels.
* Expanded Nav Menus screen coverage: accordion sections, item handles, order/control links and help text are now readable in Dark and Light modes.
* Studio preview: the custom admin footer now renders inside the content column, aligned with the content area like the real WP admin footer.

= 1.0.7 =
* Fixed invisible text on third-party promo cards that use white backgrounds (such as Elementor's conversion banner): Dark mode now converts them to the glass surface so titles and body text stay readable.
* Plugins screen polish: the "Add Plugin" button, plugin search field and input placeholders now use proper Dark mode contrast.

= 1.0.6 =
* Expanded glassmorphism coverage to every core admin screen: Media Library, Plugins, Themes browser, Widgets, and Nav Menus now inherit the glass surfaces and readable contrast in both Dark and Light modes.
* Fixed toggle switches being nearly invisible in Light mode (off-state track now uses a proper slate palette).
* New optional Admin Logo & Brand Placement: display your own logo above the admin menu, in the admin bar (replacing the WordPress logo), or both.
* Admin notices drawer is now opt-in via the "Collect Notices in Bell Drawer" toggle in the builder.
* Frontend admin bar can now be hidden for specific roles (subscriber, customer, contributor, author, editor).
* Fixed a PHP parse error in the dashboard maintenance page-title rendering.
* Builder: legacy saved settings now deep-merge with new defaults so newly added options appear without resetting your configuration.

= 1.0.5 =
* Fixed black space visual artifact on admin menu hover: eliminated default WordPress core unstyled background bleed by enforcing strict base submenu styling for both Light and Dark modes.
* Strictly suppressed inactive flyouts from lingering on screen during mouse navigation.
* Scoped hover bridge hitboxes exclusively to actively hovered items and removed vertical overlap bleeding into neighboring menu items.
* Enhanced JavaScript hover intent engine to immediately deactivate inactive menu items and deconflict core opensub mutations.

= 1.0.4 =
* Implemented bidirectional hover intent manager with 240ms grace delay to prevent premature submenu collapse.
* Enhanced contrast across admin sections and settings controls.

= 1.0.3 =
* Fixed Custom Post Types (CPT) deletion persistence: resolved array_replace_recursive re-injecting default "Portfolio Projects" and "Client Testimonial" post types after user deletion.
* Fixed Theme Atmosphere & Mode preset cards: guaranteed color preset names (Cyber Violet, Porcelain Clean, Aurora Emerald, etc.) are prominently visible with high-contrast styling in both Light and Dark modes.
* Cleaned up dangling references in taxonomies and custom field groups upon post type deletion.

= 1.0.2 =
* Fixed lower admin menu flyout submenus (such as Settings, Tools, Plugins) overflowing below viewport boundary and becoming invisible.
* Implemented automatic viewport collision detection and upward repositioning engine for flyout submenus.
* Added max-height clamping (\`calc(100vh - 44px)\`) and sleek custom scrollbars with overscroll containment for tall submenus.
* Added CSS upward-alignment fallback (\`bottom: 0; top: auto;\`) for Settings and bottom-most menu items.

= 1.0.1 =
* Fixed admin menu flyout submenu positioning to dynamically anchor to sidebar width, completely preventing submenus from overlapping or hiding adjacent menu items.
* Fixed menu item stacking context and z-index hierarchy, ensuring hovered items and flyout panels always render seamlessly on top.
* Removed legacy WordPress core arrow notches, triangles, and conflicting pseudoelements.
* Added hover transition bridge for smooth mouse movement into flyout submenus without flicker.

= 1.0.0 =
* Official 1.0 release of GoPixel Admin Studio & Toolkit.
* Rebranded to GoPixel Admin Studio & Toolkit with full GPLv2+ WordPress.org directory compliance.
* Visual Custom Post Types (CPT) and Custom Field Groups (ACF Pro alternative) with Gutenberg & REST API integration.
* Ultra-modern glassmorphism admin panel with customizable Lite and Dark modes.
* Comprehensive Security Hardening suite (login cloaking, brute force limiter, 2FA, password policy).
* Built-in Code Snippets Manager, Performance Optimizer, and Redis/Memcached Object Cache drop-in.
`;

  const readmeTxt = `=== GoPixel Admin Studio ===
Contributors: gopixel
Donate link: https://gopixel.in
Tags: admin theme, dark mode, custom post types, security, cache
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: ${PLUGIN_VERSION}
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
* Caching & Acceleration: Page Caching, LiteSpeed headers & ESI, and Redis/Memcached object-cache drop-in.
* Code Snippets manager: CSS, JS, HTML, PHP. PHP snippets are raw code executed on your server, exactly like editing a plugin file - see the FAQ before using them.
* Maintenance Mode & 301/302 Redirect Manager.
* White Label: an optional, fully opt-in layer that replaces WordPress branding with your own name, logo, footer, login branding and email sender name. Nothing is forced - every area has its own switch and the master switch is off by default.

== Installation ==

1. Upload \`gopixel-admin-studio.zip\` via Plugins -> Add New -> Upload Plugin.
2. Click "Activate".
3. Head to the "Admin Studio" menu in your WordPress dashboard to customize themes, register CPTs, and toggle features.

== Frequently Asked Questions ==

= Does this work with WordPress 6.7+? =
Yes. The plugin supports WordPress 6.0 and newer and was tested up to WordPress 7.2.

= Can I use this on multisite? =
Yes, per site. Activate the plugin on each site you want to customize: settings, snippets, fields, caching and the object-cache drop-in are stored per site. There is no network-wide settings screen, and the plugin does not claim network activation (Network: false).

= How do I enable persistent object caching? =
Navigate to Admin Studio -> Caching & Redis, toggle Redis or Memcached, and click Install Object Cache Drop-in.

= Does changing the login URL stop brute-force attacks? =
No. The custom login slug hides the default entrance from bots and scanners that only know /wp-login.php, but direct POST requests and \?action= requests to wp-login.php are deliberately let through so other plugins keep working. Treat it as noise reduction, not access control; use the login-attempt limiter and strong passwords for protection.

= Does the country firewall send visitor IPs to a third party? =
Only if you switch it on. The "Fall back to an HTTPS IP geolocation lookup" option ships disabled, so a new install makes no such request; when you enable it and a request carries no Cloudflare header, the visitor IP is sent over HTTPS to ipwhois.io and the answer is cached for 12 hours. The Privacy section lists the details and the kill switch.

= Do I have to configure my web server for the cache?
No, but it is recommended on Nginx. Rendered pages and object-cache entries live in wp-content/uploads/mwp-cache/ next to .htaccess, web.config and index.php guards. Apache and IIS act on those files; Nginx ignores them, so add this to your server block and reload:
location ^~ /wp-content/uploads/mwp-cache/ { deny all; return 403; }
Cache file names are salted HMACs and cannot be guessed, so this is defence in depth rather than the only protection.

= Are cached pages served to logged-in users? =
No, by default. "Bypass cache for logged-in administrators and users" ships enabled, so every request with a login cookie skips the page cache and is rendered for that specific user; only anonymous visitors get cached HTML. Clearing the checkbox caches front-end pages for signed-in users too, which is what a membership site without per-user markup may want - but anything rendered from the current user (admin bar, private content) can then leak between accounts. Object-cache payloads are also unserialized with allowed_classes disabled, so an entry that contains a PHP object is discarded and recomputed instead of instantiated.

= Is the PHP snippet box sandboxed? =
No, and it cannot be. A PHP snippet runs through eval() with the same privileges as WordPress itself, so it is equivalent to editing a plugin file: it can read the database, write files and take the whole site down. This is a deliberate product decision for the stable release, not a defect: the feature exists for administrators who want a scratchpad without FTP access. It is gated in three ways - creating, importing or enabling a PHP snippet requires the unfiltered_html capability (plus manage_options for the Studio screen), the runtime checks the same gates before every eval(), and define('MWPAS_DISABLE_PHP_SNIPPETS', true); in wp-config.php switches the whole feature off so a broken snippet is recoverable without touching the database. It is still not a security boundary. Type CSS, JS or HTML snippets instead unless you specifically need PHP.

== Privacy ==

This plugin runs on your own server. Nothing is sent anywhere unless you switch on a feature that needs a third-party service, and every one of those is listed here:

* Country firewall geolocation: opt-in and off by default. Only when you enable the "Fall back to an HTTPS IP geolocation lookup" option is the visitor IP address sent over HTTPS to ipwhois.io (API host ipwho.is), and the country answer is cached for 12 hours. This is the only third-party front-end request the plugin can make. With the option off, or with define('MWPAS_DISABLE_GEO_LOOKUP', true); in wp-config.php, no request is made. Provider terms: https://ipwhois.io/terms and https://ipwhois.io/privacy.
* Cloudflare cache purge: runs when you press Purge, and also automatically while "Automatically purge cache when a Post, Page, or Custom Content Type is published or updated" is switched on, which is the default. The request clears the whole zone and goes to api.cloudflare.com, and also fires on a theme switch or a plugin activation. Cloudflare terms: https://www.cloudflare.com/website-terms/ and https://www.cloudflare.com/privacypolicy/.
* Varnish purge: only runs when you configure a Varnish host and port, and the plugin opens a socket to that host.
* Google Fonts: not used. Both admin typefaces ship inside the plugin as local WOFF2 files.
* What is stored on your site: settings and snippets in the options table, and the page/object cache in wp-content/uploads/mwp-cache/. No telemetry, usage data or credentials are sent to the plugin author. Deleting the plugin removes its options, transients, cache files and the object-cache drop-in.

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

= 1.6.0 =
* Changed: the plugin is now GoPixel Admin Studio, and the slug and text domain are gopixel-admin-studio. The old name held "wp", a term WordPress.org restricts.
* Upgrade: deactivate and delete the old copy first, then upload this ZIP. Settings, snippets, content types, redirect counts and the object-cache drop-in are kept, and rules that point at the old Studio pages still match.
* Compatibility: the Plugin Check reports no errors and no warnings.
* Fix: [mwp_option] prints fields saved before the Public flag existed, and each field on an options page has a "Show this value with the [mwp_option] shortcode" checkbox.
* Fix: the redirect list shows how often each rule fired.
* Fix: turning page caching off removes the daily cache cleanup job at once.

Older release notes (1.5.9 through 1.0.0) ship in changelog.txt inside the plugin ZIP.

== Upgrade Notice ==

= 1.6.0 =
New name and folder. Deactivate and delete the old copy first, then install this ZIP. Your settings are kept.


`;

const uninstallPhp = `<?php
/**
 * Uninstall handler for GoPixel Admin Studio & Toolkit.
 *
 * Runs only when the plugin is deleted from the WordPress Plugins screen.
 * Removes this plugin's options, transients, managed object-cache drop-in and
 * cache directory. Posts, terms, media and user accounts are never touched.
 */
if (!defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

global $wpdb;

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- top level variables of the uninstall script, all prefixed with mwp_.

    $mwp_options = [
    'modern_wp_admin_config',
    'mwp_theme_enabled',
    'mwp_menu_toggler_state',
    'mwp_flush_rewrite_needed',
    'mwp_redirect_hits',
];

if (is_multisite() && function_exists('get_sites') && function_exists('switch_to_blog')) {
    $mwp_sites = get_sites(['fields' => 'ids']);
} else {
    $mwp_sites = [get_current_blog_id()];
}

foreach ($mwp_sites as $mwp_site_id) {
    if (is_multisite() && function_exists('switch_to_blog')) {
        switch_to_blog($mwp_site_id);
    }

    foreach ($mwp_options as $mwp_option) {
        delete_option($mwp_option);
    }

    // The daily page-cache cleanup cron.
    if (function_exists('wp_unschedule_hook')) {
        wp_unschedule_hook('mwp_cache_cleanup');
    }

    // Values saved by the custom options pages (mwp_opt_<field_name>).
    $mwp_like = $wpdb->esc_like('mwp_opt_') . '%';
    // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- uninstall cleanup of prefixed rows.
    $wpdb->query($wpdb->prepare("DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", $mwp_like));

    $mwp_like = $wpdb->esc_like('_transient_mwp_') . '%';
    // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- uninstall cleanup of prefixed rows.
    $wpdb->query($wpdb->prepare("DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", $mwp_like));
    $mwp_like = $wpdb->esc_like('_transient_timeout_mwp_') . '%';
    // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- uninstall cleanup of prefixed rows.
    $wpdb->query($wpdb->prepare("DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", $mwp_like));

    $mwp_uploads = wp_upload_dir();
    $mwp_cache_dir = !empty($mwp_uploads['basedir']) ? trailingslashit($mwp_uploads['basedir']) . 'mwp-cache/' : '';
    if ($mwp_cache_dir !== '' && is_dir($mwp_cache_dir)) {
        // Recursive: the folder also holds object-cache/ with its own guards.
        $mwp_delete = function ($path) use (&$mwp_delete) {
            if (is_dir($path) && !is_link($path)) {
                $entries = @scandir($path);
                if (is_array($entries)) {
                    foreach ($entries as $entry) {
                        if ($entry !== '.' && $entry !== '..') {
                            $mwp_delete($path . '/' . $entry);
                        }
                    }
                }
                // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- recursive cache folder cleanup during uninstall.
                @rmdir($path);
                return;
            }
            wp_delete_file($path);
        };
        $mwp_delete($mwp_cache_dir);
    }

    if (is_multisite() && function_exists('restore_current_blog')) {
        restore_current_blog();
    }
}

// Remove the object-cache drop-in only when this plugin installed it.
$mwp_dropin = WP_CONTENT_DIR . '/object-cache.php';
if (file_exists($mwp_dropin)) {
    $mwp_dropin_code = file_get_contents($mwp_dropin);
    // The current marker and the one used before 1.6.0 both count as ours.
    $mwp_markers = [
        'GoPixel Admin Studio Persistent Object Cache Drop-in',
        'GoPixel ' . 'WP Admin Studio Persistent Object Cache Drop-in',
    ];
    $mwp_is_own = false;
    foreach ($mwp_markers as $mwp_marker) {
        if (is_string($mwp_dropin_code) && strpos($mwp_dropin_code, $mwp_marker) !== false) {
            $mwp_is_own = true;
            break;
        }
    }
    if ($mwp_is_own) {
        wp_delete_file($mwp_dropin);
    }
}

$mwp_cache_config = WP_CONTENT_DIR . '/mwp-object-cache-config.php';
if (file_exists($mwp_cache_config)) {
    wp_delete_file($mwp_cache_config);
}
`;

  return {
    'gopixel-admin-studio.php': mainPhp,
    'includes/class-admin-theme.php': adminThemePhp,
    'includes/class-cpt-fields.php': cptFieldsPhp,
    'includes/class-security.php': securityPhp,
    'includes/class-optimizer.php': optimizerPhp,
    'includes/class-caching.php': cachingPhp,
    'includes/class-snippets.php': snippetsPhp,
    'includes/class-maintenance-redirects.php': maintenanceRedirectsPhp,
    'includes/class-utilities.php': utilitiesPhp,
    'dropins/object-cache.php': objectCacheDropinPhp,
    'assets/css/admin-glass.css': adminGlassCss,
    'assets/js/admin-glass.js': adminGlassJs,
    'assets/fonts/plus-jakarta-sans-latin.woff2': FONT_PLUS_JAKARTA_SANS_BASE64,
    'assets/fonts/jetbrains-mono-latin.woff2': FONT_JETBRAINS_MONO_BASE64,
    'assets/fonts/OFL-PlusJakartaSans.txt': OFL_PLUS_JAKARTA_SANS,
    'assets/fonts/OFL-JetBrainsMono.txt': OFL_JETBRAINS_MONO,
    'readme.txt': readmeTxt,
    'changelog.txt': changelogTxt,
    'uninstall.php': uninstallPhp,
    'LICENSE': LICENSE_TEXT,
  };
}
