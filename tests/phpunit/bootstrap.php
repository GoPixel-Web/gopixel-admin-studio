<?php
/**
 * PHPUnit bootstrap: loads WordPress stubs, then the generated plugin files.
 *
 * The build directory defaults to tests/.build/gopixel-wp-admin-studio, which
 * `npm run test:php` populates by extracting the release ZIP. Point
 * MWPAS_BUILD_DIR elsewhere to test a different build.
 *
 * @package GoPixel_WP_Admin_Studio_Tests
 */

declare(strict_types=1);

$buildDir = getenv('MWPAS_BUILD_DIR');
if ($buildDir === false || $buildDir === '') {
    $buildDir = __DIR__ . '/../.build/gopixel-wp-admin-studio';
}
$buildDir = rtrim(str_replace('\\', '/', $buildDir), '/');

$mainFile = $buildDir . '/gopixel-wp-admin-studio.php';
if (!is_file($mainFile)) {
    fwrite(STDERR, "Generated plugin not found at {$mainFile}\n");
    fwrite(STDERR, "Run `npm run test:php`, which builds the release ZIP and unpacks it first.\n");
    exit(1);
}

require_once __DIR__ . '/wp-stubs.php';

require_once $mainFile;

mwpas_test_reset();
