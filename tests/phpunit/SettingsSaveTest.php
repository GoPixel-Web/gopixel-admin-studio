<?php
/**
 * Smoke tests for handle_settings_save(): capability gates, sanitisation,
 * dropdown clamps and JSON import behaviour.
 *
 * @package GoPixel_WP_Admin_Studio_Tests
 */

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

final class SettingsSaveTest extends TestCase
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

    private function config(): array
    {
        return Modern_WP_Admin_Studio::get_config();
    }

    public function testLoggedInPageCacheBypassShipsEnabled(): void
    {
        $defaults = Modern_WP_Admin_Studio::get_default_config();

        $this->assertTrue(
            $defaults['caching']['bypassForLoggedIn'],
            'The default config must keep logged-in users out of the page cache.'
        );
        $this->assertTrue($this->config()['caching']['bypassForLoggedIn']);
    }

    public function testSaveCachingClampsValuesAndClearsUncheckedBypass(): void
    {
        $this->asAdmin();

        $this->save([
            'mwp_studio_action' => 'save_caching',
            'caching_ttl_hours' => '9999',
            // checkboxes are absent when unchecked
        ]);

        $caching = $this->config()['caching'];
        $this->assertSame(720, $caching['cacheTtlHours']);
        $this->assertFalse($caching['bypassForLoggedIn']);
        $this->assertFalse($caching['enablePageCache']);
    }

    public function testSaveCachingKeepsBypassWhenCheckedAndFloorsTtl(): void
    {
        $this->asAdmin();

        $this->save([
            'mwp_studio_action' => 'save_caching',
            'caching_enable_page_cache' => '1',
            'caching_bypass_logged_in' => '1',
            'caching_ttl_hours' => '0',
        ]);

        $caching = $this->config()['caching'];
        $this->assertSame(1, $caching['cacheTtlHours']);
        $this->assertTrue($caching['bypassForLoggedIn']);
        $this->assertTrue($caching['enablePageCache']);
    }

    public function testSettingsSaveRequiresManageOptions(): void
    {
        mwpas_test_set_caps([]);

        $this->save([
            'mwp_studio_action' => 'save_caching',
            'caching_enable_page_cache' => '1',
        ]);

        $this->assertArrayNotHasKey('modern_wp_admin_config', $GLOBALS['mwpas_test_options']);
    }

    public function testSettingsSaveRequiresValidNonce(): void
    {
        $this->asAdmin();
        $GLOBALS['mwpas_test_nonce_valid'] = false;

        try {
            $this->save(['mwp_studio_action' => 'save_caching']);
            $this->fail('A settings save without a valid nonce must call wp_die().');
        } catch (MWPAS_Test_WpDie $e) {
            $this->assertArrayNotHasKey('modern_wp_admin_config', $GLOBALS['mwpas_test_options']);
        }
    }

    public function testSaveSnippetsStripsTagsAndHonoursHtmlCapability(): void
    {
        $this->asAdmin(false);

        $markup = '<script>alert(1)</script><b>body{}</b>';
        $this->save([
            'mwp_studio_action' => 'save_snippets',
            'custom_admin_css' => $markup,
            'custom_head_code' => '<script>alert(2)</script>',
        ]);

        $config = $this->config();
        $this->assertSame('body{}', $config['customAdminCss']);
        $this->assertSame(
            Modern_WP_Admin_Studio::get_default_config()['customHeadCode'],
            $config['customHeadCode'],
            'Head code must be ignored for users without unfiltered_html.'
        );
    }

    public function testAddSnippetRefusesWithoutUnfilteredHtml(): void
    {
        $this->asAdmin(false);

        $this->save([
            'mwp_studio_action' => 'add_snippet',
            'new_snippet_title' => 'Frontend CSS',
            'new_snippet_type' => 'css',
            'new_snippet_location' => 'frontend',
            'new_snippet_code' => 'body{color:red}',
        ]);

        $this->assertSame([], $this->config()['snippets']);
        $messages = array_column(mwpas_test_settings_errors(), 'message');
        $this->assertNotEmpty($messages);
        $this->assertStringContainsString('not allowed to add code snippets', implode(' ', $messages));
    }

    public function testImportRejectsWithoutUnfilteredHtml(): void
    {
        $this->asAdmin(false);

        $this->save([
            'mwp_studio_action' => 'import_config',
            'mwp_import_config_json' => json_encode(['theme' => ['mode' => 'light']]),
        ]);

        $messages = implode(' ', array_column(mwpas_test_settings_errors(), 'message'));
        $this->assertStringContainsString('not allowed to import configuration JSON', $messages);
    }

    public function testImportAppliesJsonAndRejectsUnknownThemeMode(): void
    {
        $this->asAdmin(true);

        $this->save([
            'mwp_studio_action' => 'import_config',
            'mwp_import_config_json' => json_encode([
                'theme' => ['mode' => 'neon', 'primaryColor' => '#123456'],
                'snippets' => [
                    ['id' => 'snip-css', 'type' => 'css', 'code' => 'body{}', 'enabled' => true],
                ],
            ]),
        ]);

        $config = $this->config();
        $this->assertSame('dark', $config['theme']['mode']);
        $this->assertSame('#123456', $config['theme']['primaryColor']);
        $this->assertCount(1, $config['snippets']);
        $this->assertSame('snip-css', $config['snippets'][0]['id']);
    }
}
