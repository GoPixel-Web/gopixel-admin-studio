<?php
/**
 * Minimal WordPress API stand-ins for the PHPUnit smoke suite.
 *
 * These stubs cover only the surface the generated plugin touches while its
 * files load and while the settings-save and snippet-gate code paths run. They
 * are intentionally small: this is not a WordPress test harness, it is a guard
 * against regressions in capability checks, sanitisation and snippet gating.
 *
 * @package GoPixel_WP_Admin_Studio_Tests
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    define('ABSPATH', sys_get_temp_dir() . '/mwpas-phpunit/wp/');
}
if (!defined('WP_CONTENT_DIR')) {
    define('WP_CONTENT_DIR', sys_get_temp_dir() . '/mwpas-phpunit/wp-content');
}
if (!defined('WP_PLUGIN_DIR')) {
    define('WP_PLUGIN_DIR', WP_CONTENT_DIR . '/plugins');
}
if (!defined('MINUTE_IN_SECONDS')) {
    define('MINUTE_IN_SECONDS', 60);
}
if (!defined('HOUR_IN_SECONDS')) {
    define('HOUR_IN_SECONDS', 3600);
}
if (!defined('DAY_IN_SECONDS')) {
    define('DAY_IN_SECONDS', 86400);
}
if (!defined('WEEK_IN_SECONDS')) {
    define('WEEK_IN_SECONDS', 604800);
}

if (!is_dir(WP_CONTENT_DIR)) {
    @mkdir(WP_CONTENT_DIR, 0777, true);
}

$GLOBALS['mwpas_test_options'] = [];
$GLOBALS['mwpas_test_filters'] = [];
$GLOBALS['mwpas_test_actions'] = [];
$GLOBALS['mwpas_test_caps'] = [];
$GLOBALS['mwpas_test_user_id'] = 0;
$GLOBALS['mwpas_test_settings_errors'] = [];
$GLOBALS['mwpas_test_nonce_valid'] = true;
$GLOBALS['mwpas_test_redirects'] = [];
$GLOBALS['mwpas_test_transients'] = [];
$GLOBALS['mwpas_test_cache'] = [];

class MWPAS_Test_WpDie extends RuntimeException
{
}

class WP_Error
{
    private string $code;
    private string $message;

    public function __construct(string $code = '', string $message = '')
    {
        $this->code = $code;
        $this->message = $message;
    }

    public function get_error_code(): string
    {
        return $this->code;
    }

    public function get_error_message(): string
    {
        return $this->message;
    }
}

function is_wp_error($thing): bool
{
    return $thing instanceof WP_Error;
}

/* -------------------------------------------------------------------------
 * Options, transients and object cache
 * ---------------------------------------------------------------------- */

function get_option($name, $default = false)
{
    return array_key_exists($name, $GLOBALS['mwpas_test_options'])
        ? $GLOBALS['mwpas_test_options'][$name]
        : $default;
}

function update_option($name, $value, $autoload = null): bool
{
    $GLOBALS['mwpas_test_options'][$name] = $value;
    return true;
}

function add_option($name, $value = '', $deprecated = '', $autoload = 'yes'): bool
{
    if (array_key_exists($name, $GLOBALS['mwpas_test_options'])) {
        return false;
    }
    return update_option($name, $value);
}

function delete_option($name): bool
{
    unset($GLOBALS['mwpas_test_options'][$name]);
    return true;
}

function get_site_option($name, $default = false)
{
    return get_option('site_' . $name, $default);
}

function update_site_option($name, $value): bool
{
    return update_option('site_' . $name, $value);
}

function get_transient($name)
{
    return $GLOBALS['mwpas_test_transients'][$name] ?? false;
}

function set_transient($name, $value, $expiration = 0): bool
{
    $GLOBALS['mwpas_test_transients'][$name] = $value;
    return true;
}

function delete_transient($name): bool
{
    unset($GLOBALS['mwpas_test_transients'][$name]);
    return true;
}

function wp_cache_get($key, $group = '')
{
    return $GLOBALS['mwpas_test_cache'][$group . ':' . $key] ?? false;
}

function wp_cache_set($key, $value, $group = '', $expire = 0): bool
{
    $GLOBALS['mwpas_test_cache'][$group . ':' . $key] = $value;
    return true;
}

function wp_cache_delete($key, $group = ''): bool
{
    unset($GLOBALS['mwpas_test_cache'][$group . ':' . $key]);
    return true;
}

function wp_cache_flush(): bool
{
    $GLOBALS['mwpas_test_cache'] = [];
    return true;
}

function wp_using_ext_object_cache(): bool
{
    return false;
}

/* -------------------------------------------------------------------------
 * Hooks
 * ---------------------------------------------------------------------- */

function add_filter($tag, $callback, $priority = 10, $accepted_args = 1): bool
{
    $GLOBALS['mwpas_test_filters'][$tag][$priority][] = [$callback, (int) $accepted_args];
    return true;
}

function remove_filter($tag, $callback, $priority = 10): bool
{
    unset($GLOBALS['mwpas_test_filters'][$tag][$priority]);
    return true;
}

function has_filter($tag, $callback = false): bool
{
    if (empty($GLOBALS['mwpas_test_filters'][$tag])) {
        return false;
    }
    if ($callback === false) {
        return true;
    }
    foreach ($GLOBALS['mwpas_test_filters'][$tag] as $callbacks) {
        foreach ($callbacks as [$cb]) {
            if ($cb === $callback) {
                return true;
            }
        }
    }
    return false;
}

function apply_filters($tag, $value, ...$args)
{
    if (empty($GLOBALS['mwpas_test_filters'][$tag])) {
        return $value;
    }
    $registered = $GLOBALS['mwpas_test_filters'][$tag];
    ksort($registered);
    foreach ($registered as $callbacks) {
        foreach ($callbacks as [$callback, $accepted_args]) {
            $pass = array_slice($args, 0, max(0, $accepted_args - 1));
            $value = call_user_func_array($callback, array_merge([$value], $pass));
        }
    }
    return $value;
}

function add_action($tag, $callback, $priority = 10, $accepted_args = 1): bool
{
    return add_filter('action:' . $tag, $callback, $priority, $accepted_args);
}

function remove_action($tag, $callback, $priority = 10): bool
{
    return remove_filter('action:' . $tag, $callback, $priority);
}

function has_action($tag, $callback = false): bool
{
    return has_filter('action:' . $tag, $callback);
}

function do_action($tag, ...$args): void
{
    if (empty($GLOBALS['mwpas_test_filters']['action:' . $tag])) {
        return;
    }
    $registered = $GLOBALS['mwpas_test_filters']['action:' . $tag];
    ksort($registered);
    foreach ($registered as $callbacks) {
        foreach ($callbacks as [$callback, $accepted_args]) {
            call_user_func_array($callback, array_slice($args, 0, max(0, $accepted_args)));
        }
    }
}

function did_action($tag): int
{
    return 0;
}

function add_shortcode($tag, $callback): void
{
}

function register_activation_hook($file, $callback): void
{
}

function register_deactivation_hook($file, $callback): void
{
}

function register_setting(...$args): void
{
}

function add_settings_section(...$args): void
{
}

function add_settings_field(...$args): void
{
}

function add_settings_error($setting, $code, $message, $type = 'error'): void
{
    $GLOBALS['mwpas_test_settings_errors'][] = [
        'setting' => $setting,
        'code' => $code,
        'message' => $message,
        'type' => $type,
    ];
}

function settings_errors($setting = '', $sanitize = false, $hide_on_update = false): void
{
}

/* -------------------------------------------------------------------------
 * Users, capabilities, nonces
 * ---------------------------------------------------------------------- */

function current_user_can($capability, ...$args): bool
{
    return !empty($GLOBALS['mwpas_test_caps'][$capability]);
}

function get_current_user_id(): int
{
    return (int) $GLOBALS['mwpas_test_user_id'];
}

function wp_get_current_user()
{
    return (object) [
        'ID' => get_current_user_id(),
        'user_login' => 'tester',
        'user_email' => 'tester@example.test',
        'roles' => ['administrator'],
        'caps' => $GLOBALS['mwpas_test_caps'],
    ];
}

function get_userdata($user_id)
{
    return wp_get_current_user();
}

function is_user_logged_in(): bool
{
    return get_current_user_id() > 0;
}

function wp_set_current_user($user_id): void
{
    $GLOBALS['mwpas_test_user_id'] = (int) $user_id;
}

function wp_create_nonce($action = -1): string
{
    return 'test-nonce';
}

function wp_verify_nonce($nonce, $action = -1): bool
{
    return $nonce === 'test-nonce';
}

function check_admin_referer($action = -1, $query_arg = '_wpnonce'): bool
{
    if (empty($GLOBALS['mwpas_test_nonce_valid'])) {
        wp_die(__('Security check failed.'));
    }
    return true;
}

function check_ajax_referer($action = -1, $query_arg = false, $die = true): bool
{
    return true;
}

function wp_nonce_field($action = -1, $name = '_wpnonce', $referer = true, $display = true): string
{
    return '';
}

function wp_die($message = ''): void
{
    throw new MWPAS_Test_WpDie(is_string($message) ? $message : 'wp_die');
}

/* -------------------------------------------------------------------------
 * Formatting, sanitisation and escaping
 * ---------------------------------------------------------------------- */

function __($text, $domain = 'default')
{
    return $text;
}

function _e($text, $domain = 'default'): void
{
    echo $text;
}

function esc_html__($text, $domain = 'default')
{
    return esc_html($text);
}

function esc_attr__($text, $domain = 'default')
{
    return esc_attr($text);
}

function esc_html_e($text, $domain = 'default'): void
{
    echo esc_html($text);
}

function esc_attr_e($text, $domain = 'default'): void
{
    echo esc_attr($text);
}

function esc_html($text)
{
    return htmlspecialchars((string) $text, ENT_QUOTES, 'UTF-8');
}

function esc_attr($text)
{
    return htmlspecialchars((string) $text, ENT_QUOTES, 'UTF-8');
}

function esc_textarea($text)
{
    return htmlspecialchars((string) $text, ENT_QUOTES, 'UTF-8');
}

function esc_url($url)
{
    return (string) $url;
}

function esc_url_raw($url)
{
    return (string) $url;
}

function esc_js($text)
{
    return addslashes((string) $text);
}

function wp_kses_post($text)
{
    return (string) $text;
}

function wp_kses($text, $allowed = [])
{
    return (string) $text;
}

function wp_strip_all_tags($text, $remove_breaks = false)
{
    $text = preg_replace('@<(script|style)[^>]*?>.*?</\\1>@si', '', (string) $text);
    $text = strip_tags((string) $text);
    if ($remove_breaks) {
        $text = preg_replace('/[\r\n\t ]+/', ' ', $text);
    }
    return trim((string) $text);
}

function sanitize_text_field($value)
{
    if (is_array($value) || is_object($value)) {
        return '';
    }
    return trim(preg_replace('/[\r\n\t ]+/', ' ', wp_strip_all_tags((string) $value, true)));
}

function sanitize_textarea_field($value)
{
    if (is_array($value) || is_object($value)) {
        return '';
    }
    return trim(wp_strip_all_tags((string) $value));
}

function sanitize_key($key)
{
    return preg_replace('/[^a-z0-9_\-]/', '', strtolower((string) $key));
}

function sanitize_title($title)
{
    $title = strtolower(trim((string) $title));
    $title = preg_replace('/[^a-z0-9]+/', '-', $title);
    return trim((string) $title, '-');
}

function sanitize_html_class($class, $fallback = '')
{
    $sanitized = preg_replace('/[^A-Za-z0-9_-]/', '', (string) $class);
    return $sanitized === '' ? $fallback : $sanitized;
}

function sanitize_hex_color($color)
{
    return preg_match('/^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/', (string) $color) ? (string) $color : null;
}

function sanitize_email($email)
{
    return filter_var((string) $email, FILTER_VALIDATE_EMAIL) ?: '';
}

function sanitize_file_name($name)
{
    return preg_replace('/[^A-Za-z0-9._-]/', '', (string) $name);
}

function absint($value): int
{
    return abs((int) $value);
}

function wp_unslash($value)
{
    if (is_array($value)) {
        return array_map('wp_unslash', $value);
    }
    return is_string($value) ? stripslashes($value) : $value;
}

function wp_slash($value)
{
    if (is_array($value)) {
        return array_map('wp_slash', $value);
    }
    return is_string($value) ? addslashes($value) : $value;
}

function wp_parse_args($args, $defaults = [])
{
    if (is_object($args)) {
        $args = get_object_vars($args);
    }
    if (!is_array($args)) {
        $args = [];
    }
    return array_merge($defaults, $args);
}

function wp_json_encode($data, $options = 0, $depth = 512)
{
    return json_encode($data, $options, $depth);
}

/* -------------------------------------------------------------------------
 * URLs, paths and plugin helpers
 * ---------------------------------------------------------------------- */

function plugin_dir_path($file): string
{
    return rtrim(str_replace('\\', '/', dirname((string) $file)), '/') . '/';
}

function plugin_dir_url($file): string
{
    return 'http://example.test/wp-content/plugins/' . basename(dirname((string) $file)) . '/';
}

function plugin_basename($file): string
{
    return basename(dirname((string) $file)) . '/' . basename((string) $file);
}

function trailingslashit($value): string
{
    return rtrim((string) $value, '/\\') . '/';
}

function untrailingslashit($value): string
{
    return rtrim((string) $value, '/\\');
}

function site_url($path = '', $scheme = null): string
{
    return 'http://example.test' . ($path === '' ? '' : '/' . ltrim((string) $path, '/'));
}

function home_url($path = '', $scheme = null): string
{
    return site_url($path, $scheme);
}

function admin_url($path = '', $scheme = 'admin'): string
{
    return site_url('wp-admin/' . ltrim((string) $path, '/'));
}

function network_admin_url($path = '', $scheme = 'admin'): string
{
    return admin_url($path, $scheme);
}

function content_url($path = ''): string
{
    return 'http://example.test/wp-content/' . ltrim((string) $path, '/');
}

function includes_url($path = ''): string
{
    return 'http://example.test/wp-includes/' . ltrim((string) $path, '/');
}

function plugins_url($path = '', $plugin = ''): string
{
    return 'http://example.test/wp-content/plugins/' . ltrim((string) $path, '/');
}

function wp_upload_dir($time = null, $create_dir = true, $refresh_cache = false): array
{
    $basedir = WP_CONTENT_DIR . '/uploads';
    if ($create_dir && !is_dir($basedir)) {
        @mkdir($basedir, 0777, true);
    }
    return [
        'path' => $basedir,
        'url' => 'http://example.test/wp-content/uploads',
        'subdir' => '',
        'basedir' => $basedir,
        'baseurl' => 'http://example.test/wp-content/uploads',
        'error' => false,
    ];
}

function wp_mkdir_p($target): bool
{
    return is_dir((string) $target) || @mkdir((string) $target, 0777, true);
}

function add_query_arg(...$args): string
{
    $url = is_string($args[0]) ? array_shift($args) : '';
    $params = is_array($args[0]) ? $args[0] : [$args[0] => $args[1] ?? ''];
    $separator = strpos($url, '?') === false ? '?' : '&';
    return $url . $separator . http_build_query($params);
}

function remove_query_arg($keys, $url = ''): string
{
    return (string) $url;
}

function wp_safe_redirect($location, $status = 302, $x_redirect_by = 'WordPress'): bool
{
    $GLOBALS['mwpas_test_redirects'][] = (string) $location;
    return true;
}

function wp_redirect($location, $status = 302, $x_redirect_by = 'WordPress'): bool
{
    return wp_safe_redirect($location, $status, $x_redirect_by);
}

function wp_generate_uuid4(): string
{
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        random_int(0, 0xffff),
        random_int(0, 0xffff),
        random_int(0, 0xffff),
        random_int(0, 0x0fff) | 0x4000,
        random_int(0, 0x3fff) | 0x8000,
        random_int(0, 0xffff),
        random_int(0, 0xffff),
        random_int(0, 0xffff)
    );
}

function wp_rand($min = 0, $max = 0): int
{
    return random_int((int) $min, $max > 0 ? (int) $max : PHP_INT_MAX);
}

function current_time($type, $gmt = 0): string
{
    return $type === 'timestamp' ? (string) time() : date('Y-m-d H:i:s');
}

function get_locale(): string
{
    return 'en_US';
}

function determine_locale(): string
{
    return 'en_US';
}

function load_plugin_textdomain($domain, $deprecated = false, $path = false): bool
{
    return true;
}

function load_textdomain($domain, $mofile, $locale = null): bool
{
    return true;
}

function get_bloginfo($show = '', $filter = 'raw'): string
{
    return $show === 'charset' ? 'UTF-8' : 'Example';
}

function get_blog_id_from_url($domain = '', $path = '') { return 1; }
function get_current_blog_id(): int { return 1; }
function is_multisite(): bool { return false; }
function is_network_admin(): bool { return false; }
function is_admin(): bool { return !empty($GLOBALS['mwpas_test_is_admin']); }
function wp_doing_ajax(): bool { return false; }
function wp_doing_cron(): bool { return false; }
function is_ssl(): bool { return false; }
function wp_is_mobile(): bool { return false; }
function wp_get_environment_type(): string { return 'production'; }
function wp_is_ini_value_changeable($setting): bool { return false; }

function wp_hash($data, $scheme = 'auth'): string
{
    return hash_hmac('sha256', (string) $data, 'test-salt');
}

function wp_salt($scheme = 'auth'): string
{
    return 'test-salt';
}

function wp_mail($to, $subject, $message, $headers = '', $attachments = []): bool
{
    return true;
}

function status_header($code, $description = ''): void
{
}

function nocache_headers(): void
{
}

function get_current_screen()
{
    return null;
}

/* -------------------------------------------------------------------------
 * Registration and admin UI helpers (callbacks are never fired in tests)
 * ---------------------------------------------------------------------- */

function register_post_type($post_type, $args = [])
{
    return (object) ['name' => $post_type];
}

function register_taxonomy($taxonomy, $object_type, $args = [])
{
    return (object) ['name' => $taxonomy];
}

function flush_rewrite_rules($hard = true): void
{
}

function add_meta_box(...$args): void
{
}

function register_rest_route(...$args): void
{
}

function add_menu_page(...$args): string { return ''; }
function add_submenu_page(...$args): string { return ''; }
function add_options_page(...$args): string { return ''; }
function add_management_page(...$args): string { return ''; }
function remove_menu_page(...$args): void {}
function remove_submenu_page(...$args): void {}
function add_admin_bar_menus(...$args): void {}

function wp_enqueue_style(...$args): void {}
function wp_enqueue_script(...$args): void {}
function wp_register_style(...$args): void {}
function wp_register_script(...$args): void {}
function wp_localize_script(...$args): void {}
function wp_add_inline_style(...$args): void {}
function wp_add_inline_script(...$args): void {}
function wp_dequeue_style(...$args): void {}
function wp_deregister_style(...$args): void {}

function get_post_types($args = [], $output = 'names', $operator = 'and'): array
{
    return [];
}

function post_type_exists($post_type): bool
{
    return false;
}

function taxonomy_exists($taxonomy): bool
{
    return false;
}

function get_role($role): ?object
{
    return null;
}

function wp_roles()
{
    return (object) ['roles' => []];
}

function wp_get_theme()
{
    return (object) ['get' => static fn() => ''];
}

function get_stylesheet(): string { return 'twentytwentyfive'; }
function get_template(): string { return 'twentytwentyfive'; }

function wp_get_attachment_image_url($attachment_id, $size = 'thumbnail', $icon = false): string
{
    return '';
}

function get_permalink($post = 0): string { return home_url('/'); }
function get_the_ID(): int { return 0; }
function esc_html_x($text, $context, $domain = 'default') { return esc_html($text); }

/* -------------------------------------------------------------------------
 * Test helpers
 * ---------------------------------------------------------------------- */

function mwpas_test_set_caps(array $caps): void
{
    $GLOBALS['mwpas_test_caps'] = $caps;
}

function mwpas_test_add_filter(string $tag, callable $callback, int $priority = 10, int $accepted_args = 1): void
{
    add_filter($tag, $callback, $priority, $accepted_args);
}

function mwpas_test_settings_errors(): array
{
    return $GLOBALS['mwpas_test_settings_errors'];
}

function mwpas_test_reset(): void
{
    $GLOBALS['mwpas_test_options'] = [];
    $GLOBALS['mwpas_test_filters'] = [];
    $GLOBALS['mwpas_test_settings_errors'] = [];
    $GLOBALS['mwpas_test_caps'] = [];
    $GLOBALS['mwpas_test_user_id'] = 0;
    $GLOBALS['mwpas_test_nonce_valid'] = true;
    $GLOBALS['mwpas_test_redirects'] = [];
    $GLOBALS['mwpas_test_transients'] = [];
    $_POST = [];
    $_GET = [];
    $_REQUEST = [];
}
