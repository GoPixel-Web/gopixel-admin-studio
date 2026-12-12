<?php
/**
 * Uninstall handler for GoPixel Admin Studio & Toolkit.
 *
 * Runs only when the plugin is deleted from the WordPress Plugins screen.
 * Removes this plugin's options, transients, managed object-cache drop-in and
 * cache directory. Posts, terms, media and user accounts are never touched.
 */
if (!defined('WP_UNINSTALL_PLUGIN') || !defined('ABSPATH')) {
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
    'mwp_pro_moved_notice_dismissed',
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
    // Only remove the file this plugin wrote. Another plugin may own that name.
    $mwp_cache_config_code = @file_get_contents($mwp_cache_config);
    if (is_string($mwp_cache_config_code) && strpos($mwp_cache_config_code, 'GoPixel') !== false) {
        wp_delete_file($mwp_cache_config);
    }
}
