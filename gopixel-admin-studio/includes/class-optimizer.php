<?php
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
