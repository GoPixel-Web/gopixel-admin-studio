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

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- top level variables of the uninstall script, all prefixed with mwpas_.

    $mwpas_options = [
    'mwpas_config',
    'mwpas_theme_enabled',
    'mwpas_menu_toggler_state',
    'mwpas_flush_rewrite_needed',
    'mwpas_redirect_hits',
    'mwpas_legacy_options_migrated',
    'mwpas_post_meta_migrated',
    'mwpas_config_cleaned',
];

if (is_multisite() && function_exists('get_sites') && function_exists('switch_to_blog')) {
    $mwpas_sites = get_sites(['fields' => 'ids']);
} else {
    $mwpas_sites = [get_current_blog_id()];
}

foreach ($mwpas_sites as $mwpas_site_id) {
    if (is_multisite() && function_exists('switch_to_blog')) {
        switch_to_blog($mwpas_site_id);
    }

    foreach ($mwpas_options as $mwpas_option) {
        delete_option($mwpas_option);
    }

    // The daily page-cache cleanup cron.
    if (function_exists('wp_unschedule_hook')) {
        wp_unschedule_hook('mwpas_cache_cleanup');
    }

    // Values saved by the custom options pages (mwpas_opt_<field_name>).
    $mwpas_like = $wpdb->esc_like('mwpas_opt_') . '%';
    // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- uninstall cleanup of prefixed rows.
    $wpdb->query($wpdb->prepare("DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", $mwpas_like));

    $mwpas_like = $wpdb->esc_like('_transient_mwpas_') . '%';
    // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- uninstall cleanup of prefixed rows.
    $wpdb->query($wpdb->prepare("DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", $mwpas_like));
    $mwpas_like = $wpdb->esc_like('_transient_timeout_mwpas_') . '%';
    // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- uninstall cleanup of prefixed rows.
    $wpdb->query($wpdb->prepare("DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", $mwpas_like));

    $mwpas_uploads = wp_upload_dir();
    $mwpas_cache_dir = !empty($mwpas_uploads['basedir']) ? trailingslashit($mwpas_uploads['basedir']) . 'gopixel-admin-studio/' : '';
    if ($mwpas_cache_dir !== '' && is_dir($mwpas_cache_dir)) {
        // Recursive: the folder also holds object-cache/ with its own guards.
        $mwpas_delete = function ($path) use (&$mwpas_delete) {
            if (is_dir($path) && !is_link($path)) {
                $entries = @scandir($path);
                if (is_array($entries)) {
                    foreach ($entries as $entry) {
                        if ($entry !== '.' && $entry !== '..') {
                            $mwpas_delete($path . '/' . $entry);
                        }
                    }
                }
                // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- recursive cache folder cleanup during uninstall.
                @rmdir($path);
                return;
            }
            wp_delete_file($path);
        };
        $mwpas_delete($mwpas_cache_dir);
    }

    if (is_multisite() && function_exists('restore_current_blog')) {
        restore_current_blog();
    }
}

// Remove the object-cache drop-in only when this plugin installed it.
$mwpas_dropin = WP_CONTENT_DIR . '/object-cache.php';
if (file_exists($mwpas_dropin)) {
    $mwpas_dropin_code = file_get_contents($mwpas_dropin);
    // The current marker and the one used before 1.6.0 both count as ours.
    $mwpas_markers = [
        'GoPixel Admin Studio Persistent Object Cache Drop-in',
        'GoPixel ' . 'WP Admin Studio Persistent Object Cache Drop-in',
    ];
    $mwpas_is_own = false;
    foreach ($mwpas_markers as $mwpas_marker) {
        if (is_string($mwpas_dropin_code) && strpos($mwpas_dropin_code, $mwpas_marker) !== false) {
            $mwpas_is_own = true;
            break;
        }
    }
    if ($mwpas_is_own) {
        wp_delete_file($mwpas_dropin);
    }
}

$mwpas_cache_config = WP_CONTENT_DIR . '/mwp-object-cache-config.php';
if (file_exists($mwpas_cache_config)) {
    // Only remove the file this plugin wrote. Another plugin may own that name.
    $mwpas_cache_config_code = @file_get_contents($mwpas_cache_config);
    if (is_string($mwpas_cache_config_code) && strpos($mwpas_cache_config_code, 'GoPixel') !== false) {
        wp_delete_file($mwpas_cache_config);
    }
}
