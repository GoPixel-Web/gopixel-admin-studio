<?php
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
        // miss an exact /old rule.
        $request_uri = (string) wp_parse_url($GLOBALS['mwpas_input']['server']['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        if ($request_uri === '') {
            $request_uri = '/';
        }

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

            // Regex, wildcard and 410 rules belong to the Pro add-on. Skip
            // them here, so the free plugin only fires plain path rules and a
            // site without Pro falls back to those.
            if (!empty($rule['isRegex']) || !empty($rule['isWildcard']) || $code === 410) {
                continue;
            }

            // An exact rule matches the path with or without a trailing slash,
            // and ignores the query string.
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
            $pattern = '#^' . str_replace('\*', '.*', preg_quote($exc, '#')) . '/?$#i';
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
