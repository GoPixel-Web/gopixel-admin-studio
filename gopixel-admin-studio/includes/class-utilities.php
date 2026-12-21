<?php
if (!defined('ABSPATH')) exit;

class MWPAS_Utilities {
    /** Admin menu as registered, captured before visibility rules remove anything. */
    public static $menu_snapshot = null;
    public static $submenu_snapshot = null;

    public static function init() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
            add_action('admin_action_mwpas_duplicate_post', [__CLASS__, 'execute_post_duplication']);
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
            add_action('wp_ajax_mwpas_update_menu_order', [__CLASS__, 'ajax_update_menu_order']);
        }
        if (!empty($u['enableNavMenuDuplicator'])) {
            add_action('admin_footer-nav-menus.php', [__CLASS__, 'inject_duplicate_menu_link']);
            add_action('admin_action_mwpas_duplicate_menu', [__CLASS__, 'execute_menu_duplication']);
        }
        add_action('wp_dashboard_setup', [__CLASS__, 'disable_dashboard_widgets']);
        MWPAS_WhiteLabel::init();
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        MWPAS_Admin_Studio::add_inline_style('mwpas-drag-drop', '#the-list tr.mwp-drag-hover td { background: rgba(139, 92, 246, 0.08); } .mwp-sort-placeholder { background: rgba(139, 92, 246, 0.15); height: 40px; }');
        wp_enqueue_script('jquery-ui-sortable');
        wp_register_script('mwpas-sort-order', false, ['jquery', 'jquery-ui-sortable'], MWPAS_VERSION, true);
        wp_enqueue_script('mwpas-sort-order');
        wp_localize_script('mwpas-sort-order', 'MWPAS_SORT', [
            'nonce'     => wp_create_nonce('mwpas_sort_nonce'),
            'post_type' => $screen->post_type,
        ]);
        add_action('admin_print_footer_scripts', [__CLASS__, 'print_drag_drop_footer_script'], 99);
    }

    public static function print_drag_drop_footer_script() {
        ?>
        <?php ob_start(); ?>
        (function($) {
            if (typeof window.MWPAS_SORT === 'undefined' || !$.fn || !$.fn.sortable) return;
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
                        if (/^\d+$/.test(id)) ids.push(parseInt(id, 10));
                    });
                    $.post(ajaxurl, {
                        action: 'mwpas_update_menu_order',
                        nonce: MWPAS_SORT.nonce,
                        post_type: MWPAS_SORT.post_type,
                        ids: ids
                    });
                }
            });
        })(jQuery);
        <?php MWPAS_Admin_Studio::print_inline_script('mwpas-drag-drop-order-script', ob_get_clean()); ?>
        <?php
    }

    public static function ajax_update_menu_order() {
        check_ajax_referer('mwpas_sort_nonce', 'nonce');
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
        $url = wp_nonce_url(admin_url('admin.php?action=mwpas_duplicate_menu&menu=' . $menu_id), 'mwpas_duplicate_menu_' . $menu_id);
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
        <?php MWPAS_Admin_Studio::print_inline_script('mwpas-duplicate-menu-script', ob_get_clean()); ?>
        <?php
    }

    public static function execute_menu_duplication() {
        if (!current_user_can('edit_theme_options')) {
            wp_die(esc_html__('You are not allowed to duplicate menus on this site.', 'gopixel-admin-studio'), '', ['response' => 403]);
        }
        $menu_id = isset($GLOBALS['mwpas_input']['get']['menu']) ? absint($GLOBALS['mwpas_input']['get']['menu']) : 0;
        if (!$menu_id || !isset($GLOBALS['mwpas_input']['get']['_wpnonce']) || !wp_verify_nonce($GLOBALS['mwpas_input']['get']['_wpnonce'], 'mwpas_duplicate_menu_' . $menu_id)) {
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        $output = '<?xml version="1.0" encoding="UTF-8"?>' . "
" . $dom->saveXML($clean);
        if ($output === '' || strpos($output, '<svg') === false) {
            $file['error'] = __('This SVG file contains unsafe markup and was blocked for security reasons.', 'gopixel-admin-studio');
            return $file;
        }
        // The cleaned markup replaces the upload in place. A failed write must
        // stop the upload, because half a file is not an image.
        // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- writes over the temporary upload file PHP created; WP_Filesystem cannot reach it.
        if (false === file_put_contents($file['tmp_name'], $output)) {
            $file['error'] = __('The cleaned SVG file could not be saved. Check the folder permissions and try again.', 'gopixel-admin-studio');
        }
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
        $raw = (string) $value;
        if ($name === 'style') {
            if (strpos($raw, '\\') !== false || strpos($raw, '/*') !== false) {
                return true;
            }
            $raw = (string) preg_replace('/\/\*.*?\*\//s', '', $raw);
        }
        $probe = strtolower((string) preg_replace('/\s+/', '', $raw));
        if ($probe === '') {
            return false;
        }
        if (preg_match('/(javascript|vbscript|livescript|mocha|http|https):/', $probe)
            || strpos($probe, '//') !== false
            || strpos($probe, 'expression(') !== false
            || strpos($probe, '@import') !== false
            || strpos($probe, 'behavior:') !== false
            || strpos($probe, '-moz-binding') !== false
            || strpos($probe, 'data:') !== false) {
            return true;
        }
        $url_count = substr_count($probe, 'url(');
        if ($url_count > 0) {
            if (!preg_match_all('/url\(([^)]*)\)/', $probe, $matches) || count($matches[1]) !== $url_count) {
                return true;
            }
            foreach ($matches[1] as $raw_target) {
                $target = trim($raw_target, "'" . '"');
                if (!preg_match('/^#[a-z0-9_-]+$/i', $target)) {
                    return true;
                }
            }
        }
        if ($name === 'href' || $name === 'xlink:href') {
            if (!preg_match('/^#[a-z0-9_-]+$/i', trim($raw))) {
                return true;
            }
        }
        return false;
    }

    public static function add_duplicate_link($actions, $post) {
        if (is_object($post) && isset($post->ID) && current_user_can('edit_post', $post->ID)) {
            $actions['duplicate'] = '<a href="' . esc_url(wp_nonce_url(admin_url('admin.php?action=mwpas_duplicate_post&post=' . $post->ID), 'mwpas_duplicate_' . $post->ID)) . '" title="' . esc_attr__('Duplicate this entry', 'gopixel-admin-studio') . '">' . esc_html__('Duplicate', 'gopixel-admin-studio') . '</a>';
        }
        return $actions;
    }

    public static function execute_post_duplication() {
        if (!isset($GLOBALS['mwpas_input']['get']['post']) || !isset($GLOBALS['mwpas_input']['get']['_wpnonce'])) return;
        $post_id = absint($GLOBALS['mwpas_input']['get']['post']);
        if (!wp_verify_nonce($GLOBALS['mwpas_input']['get']['_wpnonce'], 'mwpas_duplicate_' . $post_id)) {
            wp_die(esc_html__('Security nonce verification failed.', 'gopixel-admin-studio'));
        }

        $post = get_post($post_id);
        if (!$post) return;
        if (!current_user_can('edit_post', $post_id)) {
            wp_die(esc_html__('You do not have permission to duplicate this item.', 'gopixel-admin-studio'), '', ['response' => 403]);
        }
        // Editing an item is not enough: the user must be allowed to create one too.
        $post_type_object = get_post_type_object($post->post_type);
        if (!$post_type_object || empty($post_type_object->cap->create_posts) || !current_user_can($post_type_object->cap->create_posts)) {
            wp_die(esc_html__('You do not have permission to create new items of this type.', 'gopixel-admin-studio'), '', ['response' => 403]);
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

        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-networking"></span> <strong>' . esc_html__('Server:', 'gopixel-admin-studio') . '</strong> ' . esc_html($server_software) . '</li>';
        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-admin-generic"></span> <strong>' . esc_html__('PHP:', 'gopixel-admin-studio') . '</strong> ' . esc_html($php_version) . '</li>';
        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-database"></span> <strong>' . esc_html__('Database:', 'gopixel-admin-studio') . '</strong> ' . esc_html($db_version) . '</li>';
        echo '<li class="mwp-sys-item"><span class="dashicons dashicons-location"></span> <strong>' . esc_html__('Server IP:', 'gopixel-admin-studio') . '</strong> ' . esc_html($ip) . '</li>';
    }

    public static function search_engine_admin_bar_badge($wp_admin_bar) {
        if (is_object($wp_admin_bar) && method_exists($wp_admin_bar, 'add_node') && get_option('blog_public') === '0') {
            $wp_admin_bar->add_node([
                'id'    => 'mwp-search-discouraged',
                'title' => '<span class="ab-icon dashicons dashicons-hidden" style="color:#f87171;"></span><span class="ab-label" style="color:#fca5a5; font-weight:600;">' . esc_html__('Search Engines Blocked', 'gopixel-admin-studio') . '</span>',
                'href'  => admin_url('options-reading.php'),
            ]);
        }
    }

    public static function search_engine_admin_notice() {
        if (get_option('blog_public') === '0') {
            echo '<div class="notice notice-warning is-dismissible"><p><strong>' . esc_html__('Warning:', 'gopixel-admin-studio') . '</strong> ' . esc_html__('Search engines are currently discouraged from indexing this site in Settings → Reading.', 'gopixel-admin-studio') . '</p></div>';
        }
    }

    public static function disable_dashboard_widgets() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
class MWPAS_WhiteLabel {
    private static $setting = [];
    private static $brand_cache = null;

    public static function init() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        add_action('admin_enqueue_scripts', [__CLASS__, 'print_admin_css'], 99);
        add_action('login_enqueue_scripts', [__CLASS__, 'print_login_css'], 99);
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

    public static function studio_label($default = 'GoPixel Admin Studio') {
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
                'href'  => esc_url(self::brand_url()),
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
            return esc_html($custom);
        }
        /* translators: %s: site or brand name. */
        return esc_html(sprintf(__('%s - All rights reserved.', 'gopixel-admin-studio'), self::brand_name()));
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
        if (preg_match('/%(?:\d+\$)?[bcdeEfFgGosuxX]/', $translated)) {
            return $translated;
        }
        return str_ireplace('WordPress', self::brand_name(), $translated);
    }

    public static function filter_studio_gettext($translated, $original, $domain) {
        if ($domain !== 'gopixel-admin-studio' || !is_string($translated) || stripos($translated, 'GoPixel') === false) {
            return $translated;
        }
        if (preg_match('/%(?:\d+\$)?[bcdeEfFgGosuxX]/', $translated)) {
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
            MWPAS_Admin_Studio::add_inline_style('mwpas-white-label', $css);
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
            MWPAS_Admin_Studio::add_inline_style('mwpas-white-label-login', $css);
        }
    }
}
