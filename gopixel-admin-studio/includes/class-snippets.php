<?php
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

}
