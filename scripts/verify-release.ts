import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

/**
 * Release gate: every place the version is written must agree, and the ZIP that
 * is about to be published must contain the expected plugin header and readme.
 *
 * Usage: bun run verify:release            (tag read from GITHUB_REF_NAME)
 *        bun run verify:release v1.4.5     (explicit tag)
 */

const PLUGIN_SLUG = 'gopixel-wp-admin-studio';
// The plugin header may list the full feature set; the directory accepts at
// most five readme tags, so the two lists are deliberately different.
const EXPECTED_HEADER_TAGS =
  'admin theme, glassmorphism, custom post types, acf alternative, security, login customizer, bloat cleaner, cache, dark mode, redis, code snippets, white label';
const EXPECTED_README_TAGS = 'admin theme, dark mode, custom post types, security, cache';
const MAX_README_BYTES = 10240;

const failures: string[] = [];

function expect(label: string, actual: string | undefined, expected: string): void {
  if (actual !== expected) {
    failures.push(`${label}: expected ${JSON.stringify(expected)}, found ${JSON.stringify(actual ?? null)}`);
  }
}

function single(re: RegExp, text: string): string | undefined {
  return re.exec(text)?.[1]?.trim();
}

async function main(): Promise<void> {
  const tag = (process.env.GITHUB_REF_NAME ?? process.argv[2] ?? '').trim();
  if (!tag) {
    failures.push('No tag to verify: set GITHUB_REF_NAME or pass the tag as the first argument.');
  }

  const versionSource = fs.readFileSync('src/version.ts', 'utf8');
  const appVersion = single(/APP_VERSION\s*=\s*'([^']+)'/, versionSource);
  const pluginVersion = single(/PLUGIN_VERSION\s*=\s*'([^']+)'/, versionSource);
  const packageVersion = JSON.parse(fs.readFileSync('package.json', 'utf8')).version as string;

  if (!appVersion) {
    failures.push('src/version.ts: APP_VERSION not found.');
    exit();
  }

  expect('src/version.ts PLUGIN_VERSION', pluginVersion, appVersion);
  expect('package.json version', packageVersion, appVersion);
  if (tag && tag !== `v${appVersion}`) {
    failures.push(`Tag ${tag} does not match v${appVersion}. Bump src/version.ts, package.json and readme.txt before tagging.`);
  }

  const releaseDir = 'release';
  const prefix = `${PLUGIN_SLUG}-`;
  const zips = fs.existsSync(releaseDir)
    ? fs.readdirSync(releaseDir).filter((file) => file.endsWith('.zip'))
    : [];

  if (zips.length !== 1) {
    failures.push(`${releaseDir}/ must contain exactly one ZIP, found ${zips.length}: ${zips.join(', ') || 'none'}`);
    exit();
  }

  const zipName = zips[0];
  expect('ZIP filename version', zipName.slice(prefix.length, -'.zip'.length), appVersion);

  const zip = await JSZip.loadAsync(fs.readFileSync(path.join(releaseDir, zipName)));
  const readmeFile = zip.file(`${PLUGIN_SLUG}/readme.txt`);
  const pluginFile = zip.file(`${PLUGIN_SLUG}/${PLUGIN_SLUG}.php`);

  if (!readmeFile || !pluginFile) {
    failures.push(`${zipName}: missing ${PLUGIN_SLUG}/readme.txt or ${PLUGIN_SLUG}/${PLUGIN_SLUG}.php`);
    exit();
  }

  const readme = await readmeFile.async('string');
  const plugin = await pluginFile.async('string');

  expect('readme.txt Stable tag', single(/^Stable tag:\s*(.+)$/m, readme), appVersion);
  expect('plugin header Version', single(/^\s*\*\s*Version:\s*(.+)$/m, plugin), appVersion);
  expect('plugin header Tags', single(/^\s*\*\s*Tags:\s*(.+)$/m, plugin), EXPECTED_HEADER_TAGS);
  expect('readme.txt Tags', single(/^Tags:\s*(.+)$/m, readme), EXPECTED_README_TAGS);

  const readmeBytes = Buffer.byteLength(readme, 'utf8');
  if (readmeBytes > MAX_README_BYTES) {
    failures.push(`readme.txt is ${readmeBytes} bytes, over the ${MAX_README_BYTES}-byte directory limit.`);
  }

  if (!zip.file(`${PLUGIN_SLUG}/changelog.txt`)) {
    failures.push(`${zipName}: full changelog.txt is missing.`);
  }

  expect(
    'readme.txt changelog entry',
    readme.includes(`= ${appVersion} =`) ? appVersion : undefined,
    appVersion,
  );

  const packagedLicense = await zip.file(`${PLUGIN_SLUG}/LICENSE`)?.async('string');
  if (packagedLicense === undefined) {
    failures.push(`${zipName}: GPL licence text is missing (LICENSE).`);
  } else {
    // The generator embeds its own copy; they must not drift apart.
    const repositoryLicense = fs.readFileSync('LICENSE', 'utf8').replace(/\r\n/g, '\n');
    if (packagedLicense !== repositoryLicense) {
      failures.push(`${zipName}: packaged LICENSE differs from the repository LICENSE.`);
    }
  }

  exit();
}

function exit(): never {
  if (failures.length > 0) {
    console.error('Release verification failed:');
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }
  console.log('Release verification passed: all version strings and packaged metadata agree.');
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
