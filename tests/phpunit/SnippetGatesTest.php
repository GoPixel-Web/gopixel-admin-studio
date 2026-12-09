<?php
/**
 * Smoke tests for the PHP snippet gates: default-on feature flag, the
 * unfiltered_html + manage_options capability pair, and the
 * MWPAS_DISABLE_PHP_SNIPPETS kill switch.
 *
 * @package GoPixel_WP_Admin_Studio_Tests
 */

declare(strict_types=1);

use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use PHPUnit\Framework\TestCase;

final class SnippetGatesTest extends TestCase
{
    protected function setUp(): void
    {
        mwpas_test_reset();
    }

    private function asAdmin(bool $unfilteredHtml = true): void
    {
        $caps = ['manage_options' => true];
        if ($unfilteredHtml) {
            $caps['unfiltered_html'] = true;
        }
        mwpas_test_set_caps($caps);
        wp_set_current_user(1);
    }

    private function save(array $post): void
    {
        $_POST = array_merge(
            [
                'mwp_studio_action' => '',
                'mwp_studio_nonce' => 'test-nonce',
            ],
            $post
        );
        // A real request fills the plugin's unslashed copy before plugins load.
        $GLOBALS['mwpas_input'] = [
            'get'     => $_GET,
            'post'    => $_POST,
            'request' => $_REQUEST,
            'server'  => $_SERVER,
        ];
        Modern_WP_Admin_Studio::instance()->handle_settings_save();
    }

    public function testPhpSnippetsAreEnabledByDefault(): void
    {
        $this->assertTrue(Modern_WP_Admin_Studio::php_snippets_enabled());
    }

    public function testFilterCanDisablePhpSnippets(): void
    {
        add_filter('mwp_php_snippets_enabled', static fn() => false);

        $this->assertFalse(Modern_WP_Admin_Studio::php_snippets_enabled());
    }

    public function testCanManageRequiresManageOptionsAndUnfilteredHtml(): void
    {
        mwpas_test_set_caps(['manage_options' => true]);
        $this->assertFalse(Modern_WP_Admin_Studio::can_manage_php_snippets());

        mwpas_test_set_caps(['unfiltered_html' => true]);
        $this->assertFalse(Modern_WP_Admin_Studio::can_manage_php_snippets());

        mwpas_test_set_caps(['manage_options' => true, 'unfiltered_html' => true]);
        $this->assertTrue(Modern_WP_Admin_Studio::can_manage_php_snippets());
    }

    public function testCanManageHonoursFilter(): void
    {
        mwpas_test_set_caps(['manage_options' => true, 'unfiltered_html' => true]);
        add_filter('mwp_can_manage_php_snippets', static fn() => false, 10, 2);

        $this->assertFalse(Modern_WP_Admin_Studio::can_manage_php_snippets());
    }

    #[RunInSeparateProcess]
    public function testKillSwitchDisablesFeatureAndRefusesPhpSnippets(): void
    {
        define('MWPAS_DISABLE_PHP_SNIPPETS', true);
        $this->asAdmin(true);

        $this->assertFalse(Modern_WP_Admin_Studio::php_snippets_enabled());
        $this->assertFalse(Modern_WP_Admin_Studio::can_manage_php_snippets());

        $this->save([
            'mwp_studio_action' => 'add_snippet',
            'new_snippet_title' => 'Danger',
            'new_snippet_type' => 'php',
            'new_snippet_location' => 'everywhere',
            'new_snippet_code' => 'echo "should not be stored";',
        ]);

        $this->assertSame([], Modern_WP_Admin_Studio::get_config()['snippets']);
        $messages = implode(' ', array_column(mwpas_test_settings_errors(), 'message'));
        $this->assertStringContainsString('PHP snippets are disabled', $messages);
    }

    #[RunInSeparateProcess]
    public function testKillSwitchDropsImportedPhpSnippetsButKeepsCss(): void
    {
        define('MWPAS_DISABLE_PHP_SNIPPETS', true);
        $this->asAdmin(true);

        $this->save([
            'mwp_studio_action' => 'import_config',
            'mwp_import_config_json' => json_encode([
                'snippets' => [
                    ['id' => 'snip-php', 'type' => 'php', 'code' => 'echo 1;', 'enabled' => true],
                    ['id' => 'snip-css', 'type' => 'css', 'code' => 'body{}', 'enabled' => true],
                ],
            ]),
        ]);

        $snippets = Modern_WP_Admin_Studio::get_config()['snippets'];
        $this->assertCount(1, $snippets);
        $this->assertSame('snip-css', $snippets[0]['id']);
    }

    #[RunInSeparateProcess]
    public function testKillSwitchPreventsEnablingAnExistingPhpSnippet(): void
    {
        define('MWPAS_DISABLE_PHP_SNIPPETS', true);
        $this->asAdmin(true);

        $config = Modern_WP_Admin_Studio::get_default_config();
        $config['snippets'] = [
            ['id' => 'snip-php', 'title' => 'PHP', 'type' => 'php', 'code' => 'echo 1;', 'enabled' => false],
        ];
        update_option('modern_wp_admin_config', $config);

        $this->save([
            'mwp_studio_action' => 'toggle_snippet',
            'toggle_snippet_id' => 'snip-php',
        ]);

        $this->assertFalse(Modern_WP_Admin_Studio::get_config()['snippets'][0]['enabled']);
    }
}
