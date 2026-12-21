<?php
if (!defined('ABSPATH')) exit;

class MWPAS_CPT_Fields {
    public static function init() {
        add_action('init', [__CLASS__, 'register_custom_post_types'], 5);
        add_action('init', [__CLASS__, 'register_custom_taxonomies'], 5);
        add_action('add_meta_boxes', [__CLASS__, 'register_custom_field_meta_boxes']);
        add_action('save_post', [__CLASS__, 'save_custom_field_values']);
        add_action('admin_menu', [__CLASS__, 'register_options_pages']);
        add_action('admin_init', [__CLASS__, 'save_options_page_values']);
        add_action('rest_api_init', [__CLASS__, 'register_builder_dynamic_data_endpoints']);
        add_action('wp_body_open', [__CLASS__, 'render_notice_banner'], 5);
        add_shortcode('mwpas_option', [__CLASS__, 'render_option_shortcode']);
    }

    public static function register_custom_post_types() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
                        $fid = sanitize_key($fg['id'] ?? 'mwpas_fg');
                        wp_nonce_field($fid . '_nonce_action', $fid . '_nonce');
                        echo '<div class="mwp-field-group-container">';
                        $fields = (array) ($fg['fields'] ?? []);
                        foreach ($fields as $f) {
                            $fname = sanitize_key($f['name'] ?? '');
                            if (empty($fname)) continue;
                            $val = get_post_meta($post->ID, '_mwpas_' . $fname, true);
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

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $field_groups = (array) ($config['fieldGroups'] ?? []);
        foreach ($field_groups as $fg) {
            $fid = sanitize_key($fg['id'] ?? 'mwpas_fg');
            $fg_nonce = isset($GLOBALS['mwpas_input']['post'][$fid . '_nonce']) ? sanitize_text_field($GLOBALS['mwpas_input']['post'][$fid . '_nonce']) : '';
            if ($fg_nonce !== '' && wp_verify_nonce($fg_nonce, $fid . '_nonce_action')) {
                foreach ((array) ($fg['fields'] ?? []) as $f) {
                    $fname = sanitize_key($f['name'] ?? '');
                    if (empty($fname)) continue;
                    // phpcs:ignore WordPress.Security.NonceVerification.Missing -- the field group nonce was verified above.
                    // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- sanitize_field_value() runs on the next line.
                    $raw = isset($_POST['mwpas_' . $fname]) ? wp_unslash($_POST['mwpas_' . $fname]) : '';
                    update_post_meta($post_id, '_mwpas_' . $fname, self::sanitize_field_value($f, $raw));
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
        return wp_get_inline_script_tag('(function(){if(window.mwpFieldScript)return;window.mwpFieldScript=1;document.addEventListener("click",function(e){var t=e.target;var add=t.closest?t.closest(".mwp-repeater-add"):null;var rm=t.closest?t.closest(".mwp-repeater-remove"):null;var pick=t.closest?t.closest(".mwp-media-pick"):null;var clear=t.closest?t.closest(".mwp-media-clear"):null;if(add){e.preventDefault();var wrap=add.closest(".mwp-repeater");var proto=wrap.querySelector(".mwp-repeater-prototype .mwp-repeater-row");var list=wrap.querySelector(".mwp-repeater-rows");var idx="n"+(list.querySelectorAll(".mwp-repeater-row").length+1)+"_"+Date.now();var row=proto.cloneNode(true);row.removeAttribute("data-prototype");row.style.display="";row.innerHTML=row.innerHTML.split("__index__").join(idx);list.appendChild(row);return;}if(rm){e.preventDefault();var r=rm.closest(".mwp-repeater-row");if(r)r.parentNode.removeChild(r);return;}if(pick){e.preventDefault();if(!window.wp||!wp.media||!pick.closest(".mwp-image-field"))return;var box=pick.closest(".mwp-image-field");var frame=wp.media({title:"Choose image",multiple:false,library:{type:"image"}});frame.on("select",function(){var att=frame.state().get("selection").first().toJSON();var input=box.querySelector("input[type=url]");var img=box.querySelector("img");if(input)input.value=att.url;if(img){img.src=att.url;img.style.display="inline-block";}});frame.open();return;}if(clear){e.preventDefault();var box2=clear.closest(".mwp-image-field");var input2=box2.querySelector("input[type=url]");var img2=box2.querySelector("img");if(input2)input2.value="";if(img2){img2.removeAttribute("src");img2.style.display="none";}}},false);})();', ['id' => 'mwpas-field-script']);
    }

    private static function field_input_html($f, $val, $in_repeater = false) {
        $fname = sanitize_key($f['name'] ?? '');
        $ftype = $f['type'] ?? 'text';
        $name = 'name="mwpas_' . esc_attr($fname) . '"';
        $input_style = 'style="width:100%; max-width:600px; border-radius:8px; padding:8px 12px; border:1px solid #cbd5e1;"';

        // The Pro add-on draws its own field types (relationship, gallery,
        // flexible content) here. It returns null for every other type.
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $pro_html = apply_filters('mwpas_field_input_html', null, $f, $val);
        if ($pro_html !== null) {
            return (string) $pro_html;
        }

        if ($ftype === 'textarea') {
            return '<textarea ' . $name . ' rows="4" style="width:100%; border-radius:8px; padding:8px;">' . esc_textarea($val) . '</textarea>';
        }
        if ($ftype === 'wysiwyg') {
            if ($in_repeater || !function_exists('wp_editor')) {
                return '<textarea ' . $name . ' rows="6" style="width:100%; border-radius:8px; padding:8px;">' . esc_textarea($val) . '</textarea>';
            }
            ob_start();
            wp_editor(is_scalar($val) ? (string) $val : '', 'mwpas_ed_' . $fname, [
                'textarea_name' => 'mwpas_' . $fname,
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
            $base = 'mwpas_' . $fname;
            $render_row = function($row, $index) use ($subs, $base) {
                $row = is_array($row) ? $row : [];
                $html = '<div class="mwp-repeater-row" style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end; padding:10px 12px; margin-bottom:8px; border:1px solid rgba(148,163,184,0.35); border-radius:10px;">';
                foreach ($subs as $sub) {
                    $skey = sanitize_key($sub['name']);
                    $scoped = $sub;
                    $scoped['name'] = $skey;
                    $cell = self::field_input_html($scoped, $row[$skey] ?? '', true);
                    $cell = str_replace('name="mwpas_' . $skey . '"', 'name="' . esc_attr($base) . '[' . $index . '][' . $skey . ']"', $cell);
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

        // The Pro add-on cleans the values of the field types it owns. It
        // returns null when the type belongs to the free plugin.
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $pro_value = apply_filters('mwpas_sanitize_field_value', null, $f, $raw);
        if ($pro_value !== null) {
            return $pro_value;
        }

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
            if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $raw, $m)) {
                return '';
            }
            $year = (int) $m[1];
            $month = (int) $m[2];
            $day = (int) $m[3];
            return checkdate($month, $day, $year) ? sprintf('%04d-%02d-%02d', $year, $month, $day) : '';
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
        // The Pro add-on uses this hook to add the attributes that carry a
        // conditional-logic rule on the row.
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $row_attrs = (string) apply_filters('mwpas_field_row_attributes', '', $f, $val);
        $html  = '<div class="mwp-field-row" style="margin-bottom: 14px;"' . ($row_attrs !== '' ? ' ' . $row_attrs : '') . '>';
        $html .= '<label style="display:block; font-weight:600; margin-bottom: 4px;">' . esc_html($f['label'] ?? $fname) . '</label>';
        $html .= self::field_input_html($f, $val);
        if (!empty($f['instructions'])) {
            $html .= '<p class="description" style="margin-top:4px; font-size:12px; color:#64748b;">' . esc_html($f['instructions']) . '</p>';
        }
        $html .= '</div>';
        return $html;
    }

    private static function groups_for_options_page($slug) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $groups = [];
        foreach ((array) ($config['fieldGroups'] ?? []) as $fg) {
            if (in_array($slug, (array) ($fg['locationOptionsPages'] ?? []), true)) {
                $groups[] = $fg;
            }
        }
        return $groups;
    }

    public static function save_options_page_values() {
        if (!is_admin() || empty($GLOBALS['mwpas_input']['post']['mwpas_options_page']) || empty($GLOBALS['mwpas_input']['post']['mwpas_options_nonce'])) {
            return;
        }
        $slug = sanitize_key((string) $GLOBALS['mwpas_input']['post']['mwpas_options_page']);
        if (empty($slug)) return;
        if (!wp_verify_nonce(sanitize_text_field((string) $GLOBALS['mwpas_input']['post']['mwpas_options_nonce']), 'mwpas_options_save_' . $slug)) return;

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $page = null;
        foreach ((array) ($config['optionsPages'] ?? []) as $opt) {
            if (sanitize_key($opt['slug'] ?? '') === $slug) { $page = $opt; break; }
        }
        if (!$page) return;
        if (!current_user_can(sanitize_text_field($page['capability'] ?? 'manage_options'))) return;

        foreach (self::groups_for_options_page($slug) as $fg) {
            foreach ((array) ($fg['fields'] ?? []) as $f) {
                $fname = sanitize_key($f['name'] ?? '');
                if (empty($fname)) continue;
                // phpcs:ignore WordPress.Security.NonceVerification.Missing -- the options page nonce was verified above.
                // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- sanitize_field_value() runs on the next line.
                $raw = isset($_POST['mwpas_' . $fname]) ? wp_unslash($_POST['mwpas_' . $fname]) : '';
                update_option('mwpas_opt_' . $fname, self::sanitize_field_value($f, $raw));
            }
        }

        // Save the per-field "print with the shortcode" switch from this page.
        // Updating mwpas_config itself stays restricted to Studio administrators.
        if (current_user_can('manage_options')) {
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
                    $is_public = !empty($GLOBALS['mwpas_input']['post']['mwpas_public_' . $fname]);
                    $current = !array_key_exists('public', $f) || !empty($f['public']);
                    if ($current !== $is_public) {
                        $config['fieldGroups'][$fg_index]['fields'][$f_index]['public'] = $is_public;
                        $changed = true;
                    }
                }
            }
            if ($changed) {
                update_option('mwpas_config', $config);
            }
        }

        wp_safe_redirect(add_query_arg('mwp-saved', '1', admin_url('admin.php?page=' . $slug)));
        exit;
    }

    public static function render_option_shortcode($atts) {
        $atts = shortcode_atts(['name' => '', 'default' => ''], $atts, 'mwpas_option');
        $name = sanitize_key($atts['name']);
        if (empty($name)) return '';
        // Only fields an administrator marked "Public" may be printed. Without
        // this gate anyone who can write a shortcode (Contributors, via preview)
        // could read values from an options page they cannot open.
        if (!self::is_public_option_field($name)) {
            return '';
        }
        $val = get_option('mwpas_opt_' . $name, $atts['default']);
        return is_scalar($val) ? esc_html((string) $val) : '';
    }

    private static function is_public_option_field($name) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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

        $message = get_option('mwpas_opt_banner_message', '');
        $message = is_string($message) ? trim($message) : '';
        if ($message === '') return;

        $label = trim((string) get_option('mwpas_opt_banner_cta_label', ''));
        $url   = trim((string) get_option('mwpas_opt_banner_cta_url', ''));
        $bg    = sanitize_hex_color((string) get_option('mwpas_opt_banner_bg_color', ''));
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
                    wp_nonce_field('mwpas_options_save_' . $slug, 'mwpas_options_nonce');
                    echo '<input type="hidden" name="mwpas_options_page" value="' . esc_attr($slug) . '" />';
                    foreach ($groups as $fg) {
                        echo '<div class="mwp-options-group mwp-field-group-container" style="max-width:780px; margin:18px 0; padding:20px 24px; border-radius:16px; background:rgba(148,163,184,0.08); border:1px solid rgba(148,163,184,0.18);">';
                        echo '<h2 style="margin:0 0 14px;">' . esc_html($fg['title'] ?? '') . '</h2>';
                        foreach ((array) ($fg['fields'] ?? []) as $f) {
                            $fname = sanitize_key($f['name'] ?? '');
                            if (empty($fname)) continue;
                            $val = get_option('mwpas_opt_' . $fname, null);
                            if ($val === null) {
                                $val = $f['defaultValue'] ?? '';
                            }
                            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- field_row_html() escapes every value it prints.
                            echo self::field_row_html($f, $val);
                            $field_is_public = !array_key_exists('public', $f) || !empty($f['public']);
                            echo '<label style="display:flex;align-items:center;gap:6px;margin:-6px 0 14px;font-size:12px;color:#64748b;">';
                            echo '<input type="checkbox" name="mwpas_public_' . esc_attr($fname) . '" value="1" ' . checked($field_is_public, true, false) . ' />';
                            echo esc_html__('Show this value with the [mwpas_option] shortcode', 'gopixel-admin-studio');
                            echo '</label>';
                        }
                        echo '</div>';
                    }
                    submit_button(__('Save Settings', 'gopixel-admin-studio'));
                    echo '</form>';
                    echo '<p class="description" style="margin-top:10px;">' . esc_html__('Read any saved value anywhere with the shortcode', 'gopixel-admin-studio') . ' <code>[mwpas_option name="field_name"]</code></p>';
                    echo '</div>';
                }
            );
        }
    }

    public static function register_builder_dynamic_data_endpoints() {
        // Expose this plugin's custom fields to Bricks, Breakdance, Oxygen and
        // Elementor dynamic-data pickers. Requires edit access to the post and
        // only ever returns meta keys owned by this plugin (_mwpas_ prefix).
        register_rest_route('mwpas/v1', '/fields/(?P<id>\d+)', [
            'methods'  => 'GET',
            'callback' => function($request) {
                $post_id = absint($request->get_param('id'));
                $all = get_post_meta($post_id);
                $fields = [];
                foreach ((array) $all as $meta_key => $meta_values) {
                    if (strpos((string) $meta_key, '_mwpas_') === 0) {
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
