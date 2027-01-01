<?php
if (!defined('ABSPATH')) exit;

class MWPAS_Admin_Theme {
    public static function is_enabled() {
        return (bool) get_option('mwpas_theme_enabled', 1);
    }

    public static function init() {
        // Safe filters that do not alter visual styling
        add_filter('admin_footer_text', [__CLASS__, 'custom_footer_left']);
        add_filter('update_footer', [__CLASS__, 'custom_footer_right'], 999);
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        add_filter('admin_body_class', [__CLASS__, 'add_theme_body_class']);
        // Enqueue the stylesheet first so inject_dynamic_glass_css() never
        // pre-registers mwpas-admin-glass without its stylesheet URL.
        add_action('admin_enqueue_scripts', [__CLASS__, 'enqueue_glass_assets'], 10);
        add_action('admin_enqueue_scripts', [__CLASS__, 'inject_dynamic_glass_css'], 20);
        // On the front end the block only styles the admin bar.
        add_action('wp_enqueue_scripts', [__CLASS__, 'inject_dynamic_glass_css'], 20);

        if (self::is_enabled()) {
            add_action('login_enqueue_scripts', [__CLASS__, 'enqueue_login_glass']);
        }
    }

    public static function add_theme_body_class($classes) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $is_studio = isset($GLOBALS['mwpas_input']['get']['page']) && strpos(sanitize_text_field($GLOBALS['mwpas_input']['get']['page']), 'gopixel-admin-studio') === 0;
        $theme = $config['theme'] ?? [];
        $mode = ($theme['mode'] ?? 'dark') === 'light' ? 'light' : 'dark';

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
            'mwpas-admin-glass',
            MWPAS_PLUGIN_URL . 'assets/css/admin-glass.css',
            [],
            MWPAS_VERSION
        );
        wp_enqueue_script(
            'mwpas-admin-glass-js',
            MWPAS_PLUGIN_URL . 'assets/js/admin-glass.js',
            ['jquery'],
            MWPAS_VERSION,
            true
        );
    }

    public static function enqueue_login_glass() {
        wp_enqueue_style(
            'mwpas-login-glass',
            MWPAS_PLUGIN_URL . 'assets/css/admin-glass.css',
            [],
            MWPAS_VERSION
        );
    }

    public static function inject_dynamic_glass_css() {
        // A visitor without the admin bar gets no value from this block, only bytes.
        if (!is_admin() && !(function_exists('is_admin_bar_showing') && is_admin_bar_showing())) {
            return;
        }

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        $is_theme_enabled = self::is_enabled();

        $mode = ($theme['mode'] ?? 'dark') === 'light' ? 'light' : 'dark';
        $preset_key = $theme['preset'] ?? 'cyber-violet';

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
        $brand_accent = sanitize_hex_color(self::branded_option('mwpas_opt_accent_color'));
        if (!empty($brand_accent)) {
            $accent = $brand_accent;
            $brand_glow = self::rgba_from_hex($brand_accent, 0.22);
            if ($brand_glow !== '') {
                $glow = $brand_glow;
            }
        }

        $blur = absint($theme['glassBlur'] ?? 14);
        $opacity = max(0.1, min(1.0, floatval($theme['glassOpacity'] ?? 0.75)));
        $sidebar_width = absint($theme['sidebarWidth'] ?? 260);
        ob_start();
        ?>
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
            /* The Pro entry is an upgrade link, not a module. Keep it gold so a
               user sees it without reading every pill. */
            .mwp-nav-pill-pro {
                color: #fbbf24 !important;
                background: rgba(251, 191, 36, 0.10);
                border: 1px solid rgba(251, 191, 36, 0.40);
            }
            .mwp-nav-pill-pro:hover {
                background: rgba(251, 191, 36, 0.22) !important;
                color: #fde68a !important;
                border-color: rgba(251, 191, 36, 0.75);
            }
            .mwp-nav-pill-pro .mwp-pill-badge {
                background: rgba(251, 191, 36, 0.95);
                color: #3b2a03;
            }
            #adminmenu a[href*="page=gopixel-admin-studio-pro"] {
                color: #fbbf24 !important;
                font-weight: 600;
            }
            /* The light theme paints the menu white and sets its own link
               colour, so gold needs a darker shade and a closer selector. */
            body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a[href*="page=gopixel-admin-studio-pro"],
            body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu li.current a[href*="page=gopixel-admin-studio-pro"] {
                color: #b45309 !important;
            }
            body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a[href*="page=gopixel-admin-studio-pro"]:hover,
            body.wp-admin.mwp-theme-active.mwp-theme-light #adminmenu .wp-submenu a[href*="page=gopixel-admin-studio-pro"]:focus {
                color: #92400e !important;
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
            /* Status text that is printed with a colour meant for a dark card.
               On the white light-mode card those colours fall under 3:1, so they
               are darkened here. The attribute match keeps the change scoped to
               the few inline colours that need it. */
            .mwp-studio-page-wrap.mwp-mode-light [style*="94a3b8"],
            body.mwp-theme-light .mwp-studio-page-wrap [style*="94a3b8"] {
                color: #64748b !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light [style*="f59e0b"],
            body.mwp-theme-light .mwp-studio-page-wrap [style*="f59e0b"] {
                color: #b45309 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light [style*="10b981"],
            body.mwp-theme-light .mwp-studio-page-wrap [style*="10b981"] {
                color: #047857 !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light [style*="34d399"],
            body.mwp-theme-light .mwp-studio-page-wrap [style*="34d399"] {
                color: #047857 !important;
            }
            /* Module badges on the dashboard are printed with a pale tint on a
               translucent accent fill. On a white card the tint is unreadable,
               so light mode gives them a solid grey pill with dark text. */
            .mwp-studio-page-wrap.mwp-mode-light span[style*="padding: 2px 7px"],
            body.mwp-theme-light .mwp-studio-page-wrap span[style*="padding: 2px 7px"] {
                background: #e2e8f0 !important;
                color: #1e293b !important;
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
            .mwp-studio-page-wrap.mwp-mode-light .mwp-nav-pill-pro,
            body.mwp-theme-light .mwp-nav-pill-pro {
                color: #b45309 !important;
                background: #fffbeb !important;
                border-color: #fcd34d !important;
            }
            .mwp-studio-page-wrap.mwp-mode-light .mwp-nav-pill-pro .mwp-pill-badge,
            body.mwp-theme-light .mwp-nav-pill-pro .mwp-pill-badge {
                background: #fcd34d !important;
                color: #3b2a03 !important;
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
            body.mwp-theme-active:not(.mwp-theme-light) #wpbody-content .wrap > p,
            body.mwp-theme-active:not(.mwp-theme-light) #wpbody-content p:not([class*="mwp-"]),
            body.mwp-theme-active:not(.mwp-theme-light) .form-table th {
                color: #cbd5e1 !important;
            }
            body.mwp-theme-active:not(.mwp-theme-light) .wrap h1,
            body.mwp-theme-active:not(.mwp-theme-light) .wrap h2,
            body.mwp-theme-active:not(.mwp-theme-light) .wrap h3,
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
            /* Preserve dark readable text inside third-party light surfaces, cards, and modals */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container),
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) :is(h1, h2, h3, h4, h5, h6, th) {
                color: #0f172a !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) :is(p, td, li, label, .description, .fs-permissions, .fs-permissions p, .fs-permissions li) {
                color: #334155 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) a:not(.button):not(.button-primary):not([class*="MuiButton"]) {
                color: #4338ca !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) .button:not(.button-primary),
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) .button-secondary {
                background: #f8fafc !important;
                color: #1e293b !important;
                border-color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) .button:not(.button-primary):hover,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) .button-secondary:hover {
                background: #e2e8f0 !important;
                color: #0f172a !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) .button-primary {
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .fs-modal .fs-modal-header .fs-close {
                color: #475569 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) :is(input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="number"], input[type="password"], select, textarea) {
                background: #ffffff !important;
                color: #0f172a !important;
                border-color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) :is(#wpwrap [data-mwp-light-island], [data-mwp-light-island], .fs-modal .fs-modal-dialog, #fs_connect .fs-box-container) :is(input::placeholder, textarea::placeholder) {
                color: #64748b !important;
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
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .filter-links li > a {
                color: #cbd5e1 !important;
                border-bottom-color: transparent !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .filter-links li > a:hover,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .filter-links li > a:focus,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .filter-links li > a.current {
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .wp-filter .filter-links li > a.current {
                border-bottom-color: var(--mwp-primary) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .plugin-icon {
                background: rgba(248, 250, 252, 0.92) !important;
                border-radius: 12px !important;
                padding: 6px !important;
                box-sizing: border-box !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .name a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card h3 a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .plugin-name a {
                color: #e0e7ff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .desc,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .desc p,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .column-description p,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .authors,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .authors cite,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .column-updated,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .column-downloaded,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .column-compatibility,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .num-ratings,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .plugin-card-bottom,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-browser .theme .theme-description,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .widget .widget-description {
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card strong,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .column-compatibility .compatibility-compatible {
                color: #f8fafc !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .compatibility-compatible:before {
                color: #34d399 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .authors a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .action-links a:not(.button) {
                color: #7dd3fc !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .action-links .button:not(.button-primary) {
                background: rgba(255, 255, 255, 0.10) !important;
                color: #f8fafc !important;
                border-color: rgba(255, 255, 255, 0.25) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugin-card .action-links .button:not(.button-primary):hover {
                background: rgba(255, 255, 255, 0.18) !important;
                color: #ffffff !important;
            }
            /* Dark: Themes grid actions & Theme Details modal (.theme-overlay) */
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-browser .theme .theme-actions {
                background: rgba(15, 23, 42, 0.82) !important;
                border-left-color: rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-backdrop {
                background: rgba(2, 6, 23, 0.72) !important;
                backdrop-filter: blur(8px) !important;
                -webkit-backdrop-filter: blur(8px) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-wrap {
                background: rgba(15, 23, 42, 0.96) !important;
                border: 1px solid rgba(255, 255, 255, 0.14) !important;
                color: #e2e8f0 !important;
                box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-header {
                background: rgba(15, 23, 42, 0.90) !important;
                border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-header button {
                background: transparent !important;
                color: #e2e8f0 !important;
                border-color: rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-header button:hover,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-header button:focus {
                background: rgba(255, 255, 255, 0.10) !important;
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-header button.disabled,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-header button.disabled:hover {
                background: transparent !important;
                color: rgba(148, 163, 184, 0.4) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-about {
                background: transparent !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-name {
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-version,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-author,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-description,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-tags {
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-tags span {
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-author a,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-autoupdate,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-autoupdate a {
                color: #7dd3fc !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .parent-theme {
                background: rgba(255, 255, 255, 0.06) !important;
                border-color: rgba(255, 255, 255, 0.14) !important;
                color: #e2e8f0 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .screenshot {
                border-color: rgba(255, 255, 255, 0.14) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-actions {
                background: rgba(15, 23, 42, 0.90) !important;
                border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-actions .button:not(.button-primary):not(.delete-theme) {
                background: rgba(255, 255, 255, 0.10) !important;
                color: #f8fafc !important;
                border: 1px solid rgba(255, 255, 255, 0.25) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-actions .button:not(.button-primary):not(.delete-theme):hover {
                background: rgba(255, 255, 255, 0.18) !important;
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-actions .delete-theme {
                background: rgba(239, 68, 68, 0.16) !important;
                color: #fca5a5 !important;
                border: 1px solid rgba(239, 68, 68, 0.45) !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .theme-overlay .theme-actions .delete-theme:hover {
                background: rgba(239, 68, 68, 0.28) !important;
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins tbody tr.inactive th,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins tbody tr.inactive td {
                background: rgba(15, 23, 42, 0.45) !important;
                color: #cbd5e1 !important;
                box-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins tbody tr.active th,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins tbody tr.active td {
                background: rgba(139, 92, 246, 0.10) !important;
                color: #f1f5f9 !important;
                border-left-color: var(--mwp-primary) !important;
                box-shadow: none !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins .plugin-title strong {
                color: #ffffff !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins .plugin-description p,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins .plugin-version-author-uri {
                color: #cbd5e1 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins .row-actions,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins .second {
                color: #94a3b8 !important;
            }
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins tr.plugin-update-tr td,
            body.wp-admin.mwp-theme-active:not(.mwp-theme-light) .plugins .update-message.notice-warning {
                background: rgba(245, 158, 11, 0.14) !important;
                color: #fde68a !important;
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
            $mwpas_logo_url = trim((string) ($theme['adminLogoUrl'] ?? ''));
            $mwpas_logo_pos = (string) ($theme['adminLogoPosition'] ?? 'menu-top');
            ?>
            <?php if ($mwpas_logo_url !== '' && in_array($mwpas_logo_pos, ['menu-top', 'both'], true)) : ?>
            #adminmenu::before {
                content: '';
                display: block;
                width: 70%;
                height: 48px;
                margin: 14px auto 8px auto;
                background: url('<?php echo esc_url($mwpas_logo_url); ?>') center / contain no-repeat;
                opacity: 0.95;
                pointer-events: none;
            }
            <?php endif; ?>
            <?php if ($mwpas_logo_url !== '' && in_array($mwpas_logo_pos, ['admin-bar', 'both'], true)) : ?>
            #wpadminbar #wp-admin-bar-mwp-admin-logo .ab-item { display: flex; align-items: center; height: 32px; }
            #wpadminbar #wp-admin-bar-mwp-admin-logo img { max-height: 20px; width: auto; display: block; }
            #wpadminbar #wp-admin-bar-wp-logo { display: none !important; }
            body #wp-admin-bar-wp-logo { display: none !important; }
            <?php endif; ?>
        <?php
        $mwpas_dynamic_css = (string) ob_get_clean();
        MWPAS_Admin_Studio::add_inline_style('mwpas-dynamic-glass', $mwpas_dynamic_css);
    }

    public static function customize_admin_bar($wp_admin_bar) {
        if (!is_object($wp_admin_bar) || !method_exists($wp_admin_bar, 'remove_node')) {
            return;
        }

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];

        if (!empty($theme['hideWpLogo'])) {
            $wp_admin_bar->remove_node('wp-logo');
        }

        $mwpas_logo_url = trim((string) ($theme['adminLogoUrl'] ?? ''));
        $mwpas_logo_pos = (string) ($theme['adminLogoPosition'] ?? 'menu-top');
        if ($mwpas_logo_url !== '' && in_array($mwpas_logo_pos, ['admin-bar', 'both'], true)) {
            $wp_admin_bar->remove_node('wp-logo');
            $wp_admin_bar->add_node([
                'id'    => 'mwp-admin-logo',
                'title' => '<img src="' . esc_url($mwpas_logo_url) . '" alt="' . esc_attr(get_bloginfo('name')) . '" />',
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

        // Maintenance Mode Warning is managed by MWPAS_Maintenance_Redirects.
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
                'title' => '<span class="ab-icon dashicons dashicons-bell"></span><span class="ab-label">' . esc_html__('Notices', 'gopixel-admin-studio') . ' <span class="mwp-badge-count" style="display:none;">0</span></span>',
                'href'  => '#open-notices',
                'meta'  => ['class' => 'mwp-notices-trigger', 'style' => 'display:none;'],
            ]);
        }
    }

    public static function filter_howdy_gettext($translated, $text, $domain) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        if (!empty($theme['hideHowdyGreeting'])) {
            if ($text === 'Howdy, %1$s' || $text === 'Howdy, %s') {
                return '%1$s';
            }
        }
        return $translated;
    }

    public static function filter_howdy_gettext_context($translated, $text, $context, $domain) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        if (!empty($theme['hideHowdyGreeting'])) {
            if ($text === 'Howdy, %1$s' || $text === 'Howdy, %s') {
                return '%1$s';
            }
        }
        return $translated;
    }

    private static function strip_howdy_from_node($wp_admin_bar, $node_id) {
        $node = $wp_admin_bar->get_node($node_id);
        if (!$node || empty($node->title)) {
            return;
        }
        $title = (string) $node->title;
        $pos = stripos($title, 'display-name');
        if ($pos !== false) {
            $span_idx = strrpos(substr($title, 0, $pos), '<span');
            if ($span_idx !== false) {
                $title = substr($title, $span_idx);
            }
        }
        $title = str_ireplace(['Howdy, ', 'Howdy,', 'Howdy&#44; ', 'Howdy ', 'Hello, ', 'Hello '], '', $title);
        $wp_admin_bar->add_node([
            'id'    => $node_id,
            'title' => $title,
        ]);
    }

    public static function remove_howdy_late() {
        global $wp_admin_bar;
        if (!is_object($wp_admin_bar) || !method_exists($wp_admin_bar, 'get_node')) return;
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $theme = $config['theme'] ?? [];
        if (empty($theme['hideHowdyGreeting'])) return;

        self::strip_howdy_from_node($wp_admin_bar, 'my-account');
        self::strip_howdy_from_node($wp_admin_bar, 'user-actions');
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $footer_note = self::branded_option('mwpas_opt_footer_note');
        if ($footer_note !== '') {
            return esc_html($footer_note);
        }
        $brand = self::branded_option('mwpas_opt_brand_name');
        if ($brand !== '') {
            return esc_html($brand);
        }
        return esc_html($config['theme']['customFooterLeft'] ?? 'Crafted with GoPixel Admin Studio • Supercharged WordPress');
    }

    public static function custom_footer_right() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $brand = self::branded_option('mwpas_opt_brand_name');
        if ($brand !== '' && defined('MWPAS_VERSION')) {
            return esc_html($brand . ' • v' . MWPAS_VERSION);
        }
        return esc_html($config['theme']['customFooterRight'] ?? 'v1.9.12 Engine • High Performance');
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $roles_to_hide = (array) ($config['theme']['hideAdminBarRoles'] ?? ['subscriber']);
        foreach ($user->roles as $role) {
            if (in_array($role, $roles_to_hide, true)) {
                return false;
            }
        }
        return $show;
    }
}
