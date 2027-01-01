<?php
if (!defined('ABSPATH')) exit;

class MWPAS_Security {
    public static function init() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
            if (apply_filters('mwpas_block_xmlrpc_requests', true)) {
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
        if (!empty($sec['spamControl']['enabled'])) {
            add_action('comment_form_after_fields', [__CLASS__, 'render_comment_spam_fields']);
            add_filter('preprocess_comment', [__CLASS__, 'verify_comment_spam'], 9);
            if (!empty($sec['spamControl']['blockTrackbacks'])) {
                add_filter('pings_open', '__return_false', 20);
                add_filter('xmlrpc_methods', [__CLASS__, 'disable_pingback_methods']);
                add_filter('wp_headers', [__CLASS__, 'strip_pingback_header']);
            }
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
        add_action('login_enqueue_scripts', [__CLASS__, 'render_login_styles']);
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
     * mwpas_block_xmlrpc_requests filter to turn this off in an emergency.
     */
    public static function block_xmlrpc_requests() {
        if (empty($GLOBALS['mwpas_input']['server']['REQUEST_URI'])) {
            return;
        }
        $path = wp_parse_url((string) $GLOBALS['mwpas_input']['server']['REQUEST_URI'], PHP_URL_PATH);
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

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        // through the mwpas_cloudflare_ip_ranges filter without editing the plugin.
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $ranges = (array) apply_filters('mwpas_cloudflare_ip_ranges', [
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
        if (!apply_filters('mwpas_geo_lookup_enabled', true, $ip)) {
            return '';
        }
        $key = 'mwpas_geo_' . md5($ip);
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $slug = sanitize_title($config['login']['loginSlug'] ?? 'admin-portal');
        // Also applies to slugs arriving through config import, not just the
        // settings form.
        if (class_exists('MWPAS_Admin_Studio')) {
            return MWPAS_Admin_Studio::sanitize_login_slug($slug);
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
        $action = sanitize_key((string) ($GLOBALS['mwpas_input']['request']['action'] ?? ''));
        $allowed_actions = ['logout', 'lostpassword', 'retrievepassword', 'resetpass', 'rp', 'register', 'postpass', 'confirm_admin_email', 'confirmaction', 'entered_recovery_mode', 'checkemail'];
        // Plugins such as two-factor, SSO and social-login add custom GET
        // actions on wp-login.php; extend this allowlist via filter.
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $allowed_actions = array_map('sanitize_key', array_filter((array) apply_filters('mwpas_login_allowed_actions', $allowed_actions), 'is_scalar'));
        $is_interim = !empty($GLOBALS['mwpas_input']['request']['interim-login']);
        if ($method === 'POST' || $is_interim || ($action !== '' && in_array($action, $allowed_actions, true))) {
            return;
        }

        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        if ($path === 'wp-login.php' || preg_match('#^wp-login\.php\?#', (string) $path)) {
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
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

        if (get_transient('mwpas_login_lock_' . $key) || get_transient('mwpas_login_lock_' . $user_key)) {
            /* translators: %d: number of minutes until the lockout ends. */
            return new WP_Error('mwpas_locked_out', sprintf(__('Too many failed login attempts. Try again in %d minutes.', 'gopixel-admin-studio'), $lockout_mins));
        }

        if ($user instanceof WP_User) {
            delete_transient('mwpas_login_fails_' . $key);
            delete_transient('mwpas_login_fails_' . $user_key);
            return $user;
        }

        if (!($user instanceof WP_Error)) {
            return $user;
        }

        $attempts = (int) get_transient('mwpas_login_fails_' . $key) + 1;
        $user_attempts = (int) get_transient('mwpas_login_fails_' . $user_key) + 1;
        // Set only the lock that this counter trips. Setting the username-wide
        // lock from the per-IP counter let anyone lock the real administrator
        // out of every IP with a few wrong guesses from one address.
        if ($user_attempts >= $user_max) {
            set_transient('mwpas_login_lock_' . $user_key, 1, $lockout_mins * MINUTE_IN_SECONDS);
            delete_transient('mwpas_login_fails_' . $key);
            delete_transient('mwpas_login_fails_' . $user_key);
            /* translators: %d: number of minutes until the lockout ends. */
            return new WP_Error('mwpas_locked_out', sprintf(__('Too many failed login attempts. Try again in %d minutes.', 'gopixel-admin-studio'), $lockout_mins));
        }
        if ($attempts >= $max_attempts) {
            set_transient('mwpas_login_lock_' . $key, 1, $lockout_mins * MINUTE_IN_SECONDS);
            delete_transient('mwpas_login_fails_' . $key);
            delete_transient('mwpas_login_fails_' . $user_key);
            /* translators: %d: number of minutes until the lockout ends. */
            return new WP_Error('mwpas_locked_out', sprintf(__('Too many failed login attempts. Try again in %d minutes.', 'gopixel-admin-studio'), $lockout_mins));
        }
        set_transient('mwpas_login_fails_' . $key, $attempts, $lockout_mins * MINUTE_IN_SECONDS);
        set_transient('mwpas_login_fails_' . $user_key, $user_attempts, $lockout_mins * MINUTE_IN_SECONDS);

        return $user;
    }

    public static function clear_login_attempts($user_login, $user = null) {
        if (!is_string($user_login) || $user_login === '') {
            return;
        }
        $key = self::login_attempt_key($user_login);
        $user_key = self::login_username_key($user_login);
        delete_transient('mwpas_login_fails_' . $key);
        delete_transient('mwpas_login_lock_' . $key);
        delete_transient('mwpas_login_fails_' . $user_key);
        delete_transient('mwpas_login_lock_' . $user_key);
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
     * proxy addresses with the mwpas_trusted_proxies filter (or the
     * MWP_TRUSTED_PROXIES constant); only then is X-Forwarded-For read, and only
     * the right-most address that is not itself a trusted proxy is used.
     */
    private static function client_ip() {
        $remote = isset($GLOBALS['mwpas_input']['server']['REMOTE_ADDR']) ? (string) $GLOBALS['mwpas_input']['server']['REMOTE_ADDR'] : '0.0.0.0';
        $trusted = defined('MWP_TRUSTED_PROXIES') ? (array) MWP_TRUSTED_PROXIES : [];
        // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- public filter name kept for backward compatibility.
        $trusted = (array) apply_filters('mwpas_trusted_proxies', $trusted);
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
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $policy = $config['security']['passwordPolicy'] ?? [];
        $min_len = max(6, absint($policy['minLength'] ?? 12));

        $pass = (string) $GLOBALS['mwpas_input']['post']['pass1'];
        // Characters, not bytes: "pässwörd" is eight characters but more bytes.
        $pass_length = function_exists('mb_strlen') ? mb_strlen($pass, 'UTF-8') : strlen($pass);
        if ($pass_length < $min_len) {
            /* translators: %d: minimum number of characters. */
            $errors->add('pass_length', sprintf(__('Password must be at least %d characters.', 'gopixel-admin-studio'), $min_len));
        }
        if (!empty($policy['requireUppercase']) && !preg_match('/[A-Z]/', $pass)) {
            $errors->add('pass_upper', __('Password must contain at least one uppercase letter.', 'gopixel-admin-studio'));
        }
        if (!empty($policy['requireLowercase']) && !preg_match('/[a-z]/', $pass)) {
            $errors->add('pass_lower', __('Password must contain at least one lowercase letter.', 'gopixel-admin-studio'));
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
        // Only obfuscate email addresses inside visible text segments so
        // HTML attributes (including mailto: links), <script>, and <style>
        // blocks are never corrupted.
        $parts = preg_split('/(<script\b[^>]*>.*?<\/script>|<style\b[^>]*>.*?<\/style>|<[^>]+>)/is', $content, -1, PREG_SPLIT_DELIM_CAPTURE);
        if (!is_array($parts)) {
            return $content;
        }
        foreach ($parts as $idx => $part) {
            if ($idx % 2 === 1 || strpos($part, '@') === false) {
                continue;
            }
            $parts[$idx] = preg_replace_callback('/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i', function($matches) {
                return function_exists('antispambot') ? antispambot($matches[0]) : $matches[0];
            }, $part);
        }
        return implode('', $parts);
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

    /**
     * Build a signed HMAC timing token for local spam timing checks.
     */
    public static function build_spam_timing_token($context = 'comment', $timestamp = null) {
        $ts = $timestamp !== null ? (int) $timestamp : time();
        $ctx = sanitize_key((string) $context);
        $sig = hash_hmac('sha256', $ts . ':' . $ctx, wp_salt('auth'));
        return $ts . '.' . $ctx . '.' . $sig;
    }

    /**
     * Verify a signed timing token has not been tampered with and met minimum form dwell time.
     */
    public static function verify_spam_timing_token($token, $min_seconds = 3, $context = 'comment') {
        $token = (string) $token;
        if (substr_count($token, '.') !== 2) {
            return false;
        }
        [$ts, $ctx, $sig] = explode('.', $token, 3);
        if (!ctype_digit($ts) || $ctx !== sanitize_key((string) $context)) {
            return false;
        }
        $expected = hash_hmac('sha256', $ts . ':' . $ctx, wp_salt('auth'));
        if (!hash_equals($expected, $sig)) {
            return false;
        }
        $elapsed = time() - (int) $ts;
        $min_seconds = max(1, min(30, (int) $min_seconds));
        return $elapsed >= $min_seconds && $elapsed <= 86400;
    }

    /**
     * Print local honeypot and signed timing fields inside frontend comment forms.
     */
    public static function render_comment_spam_fields() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $spam = (array) ($config['security']['spamControl'] ?? []);
        if (empty($spam['enabled'])) {
            return;
        }
        if (!empty($spam['commentHoneypot'])) {
            echo '<p class="mwpas-hp-wrap" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;">';
            echo '<label for="mwpas_comment_website">' . esc_html__('Leave this field empty', 'gopixel-admin-studio') . '</label>';
            echo '<input type="text" name="mwpas_comment_website" id="mwpas_comment_website" value="" tabindex="-1" autocomplete="off" />';
            echo '</p>';
        }
        echo '<input type="hidden" name="mwpas_spam_token" value="' . esc_attr(self::build_spam_timing_token('comment')) . '" />';
    }

    private static function reject_spam_comment($code, $commentdata, $message) {
        do_action('mwpas_spam_blocked', sanitize_key((string) $code), $commentdata, (string) $message);
        wp_die(
            esc_html((string) $message),
            esc_html__('Comment Rejected', 'gopixel-admin-studio'),
            ['response' => 403, 'back_link' => true]
        );
    }

    /**
     * Validate frontend comments against honeypot, submit timing, link ceiling, and Pro spam filters.
     */
    public static function verify_comment_spam($commentdata) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $spam = (array) ($config['security']['spamControl'] ?? []);
        if (empty($spam['enabled']) || is_admin()) {
            return $commentdata;
        }

        $ctype = (string) ($commentdata['comment_type'] ?? '');
        if (!empty($spam['blockTrackbacks']) && in_array($ctype, ['trackback', 'pingback'], true)) {
            self::reject_spam_comment('trackback_blocked', $commentdata, __('Trackbacks and pingbacks are disabled on this site.', 'gopixel-admin-studio'));
        }

        // Anonymous frontend comment forms include honeypot & signed dwell-time token.
        if (!is_user_logged_in()) {
            $post = isset($GLOBALS['mwpas_input']['post']) && is_array($GLOBALS['mwpas_input']['post']) ? $GLOBALS['mwpas_input']['post'] : [];
            if (!empty($spam['commentHoneypot'])) {
                $hp = trim(sanitize_text_field((string) ($post['mwpas_comment_website'] ?? '')));
                if ($hp !== '') {
                    self::reject_spam_comment('comment_honeypot', $commentdata, __('Your comment could not be submitted.', 'gopixel-admin-studio'));
                }
            }

            $min_seconds = max(1, min(30, absint($spam['minSubmitSeconds'] ?? 3)));
            $token = sanitize_text_field((string) ($post['mwpas_spam_token'] ?? ''));
            if (!self::verify_spam_timing_token($token, $min_seconds, 'comment')) {
                self::reject_spam_comment('comment_timing', $commentdata, __('Please wait a moment before submitting your comment.', 'gopixel-admin-studio'));
            }
        }

        if (!current_user_can('moderate_comments')) {
            $max_links = max(0, min(20, absint($spam['maxCommentLinks'] ?? 2)));
            $content = (string) ($commentdata['comment_content'] ?? '');
            preg_match_all('#(?:https?://|<as+[^>]*href=)#i', $content, $matches);
            $link_count = isset($matches[0]) && is_array($matches[0]) ? count($matches[0]) : 0;
            if ($link_count > $max_links) {
                self::reject_spam_comment(
                    'comment_links',
                    $commentdata,
                    sprintf(
                        /* translators: %d: maximum allowed links per comment. */
                        __('Comments are limited to %d links.', 'gopixel-admin-studio'),
                        $max_links
                    )
                );
            }
        }

        /**
         * Allow add-ons to run additional spam checks on a comment before saving.
         *
         * @param bool|WP_Error $allowed     True to allow, or false/WP_Error to reject.
         * @param array         $commentdata Comment submission array.
         */
        $allowed = apply_filters('mwpas_comment_spam_check', true, $commentdata);
        if (is_wp_error($allowed)) {
            self::reject_spam_comment('pro_comment_spam', $commentdata, $allowed->get_error_message());
        } elseif ($allowed === false) {
            self::reject_spam_comment('pro_comment_spam', $commentdata, __('Your comment was flagged by spam protection.', 'gopixel-admin-studio'));
        }

        return $commentdata;
    }

    public static function disable_pingback_methods($methods) {
        if (!is_array($methods)) {
            return $methods;
        }
        unset($methods['pingback.ping'], $methods['pingback.extensions.getPingbacks']);
        return $methods;
    }

    public static function strip_pingback_header($headers) {
        if (is_array($headers)) {
            unset($headers['X-Pingback']);
        }
        return $headers;
    }

    public static function render_login_styles() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $login = $config['login'] ?? [];
        $theme = $config['theme'] ?? [];

        $primary = sanitize_hex_color($theme['primaryColor'] ?? '') ?: '#8b5cf6';
        $accent = sanitize_hex_color($theme['accentColor'] ?? '') ?: '#ec4899';
        $logo_url = !empty($login['customLogoUrl']) ? $login['customLogoUrl'] : '';
        $logo_pos = in_array($login['logoPosition'] ?? 'center', ['left', 'center', 'right'], true) ? $login['logoPosition'] : 'center';
        $logo_width = max(20, min(600, intval($login['logoWidth'] ?? 180)));
        $logo_height = max(20, min(400, intval($login['logoHeight'] ?? 60)));
        $bg_type = $login['backgroundType'] ?? 'glass';
        $bg_img = !empty($login['backgroundImageUrl']) ? $login['backgroundImageUrl'] : '';

        ob_start();
        ?>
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
        <?php
        $mwpas_login_css = (string) ob_get_clean();
        MWPAS_Admin_Studio::add_inline_style('mwpas-login', $mwpas_login_css);
    }

    public static function filter_login_headerurl($url) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $target = $config['login']['logoUrl'] ?? '';
        return !empty($target) ? esc_url($target) : home_url('/');
    }

    public static function filter_login_headertext($text) {
        return get_bloginfo('name');
    }

    public static function filter_login_message($message) {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $login = $config['login'] ?? [];
        if (!empty($login['enableCustomHtml']) && ($login['customHtmlPosition'] ?? 'above-form') === 'above-form' && !empty($login['customHtmlContent'])) {
            $message = $message . '<div class="mwp-custom-login-html mwp-html-above" style="margin-bottom: 20px;">' . wp_kses_post($login['customHtmlContent']) . '</div>';
        }
        return $message;
    }

    public static function render_login_footer() {
        $config = class_exists('MWPAS_Admin_Studio') ? MWPAS_Admin_Studio::get_config() : [];
        $login = $config['login'] ?? [];
        if (!empty($login['enableCustomHtml']) && ($login['customHtmlPosition'] ?? 'above-form') === 'below-form' && !empty($login['customHtmlContent'])) {
            echo '<div class="mwp-custom-login-html mwp-html-below" style="max-width: 380px; margin: 16px auto 24px auto; text-align: center;">';
            echo wp_kses_post($login['customHtmlContent']);
            echo '</div>';
        }
    }
}
