/**
 * Extracts the built release ZIP so the PHPUnit smoke suite can run against
 * the exact artifact that ships (file layout, includes and readme included),
 * rather than a fresh in-memory render of the generator.
 */

import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { PLUGIN_VERSION } from '../src/version';

const PLUGIN_SLUG = 'gopixel-wp-admin-studio';

async function main() {
  const zipPath = path.resolve('release', `${PLUGIN_SLUG}-${PLUGIN_VERSION}.zip`);
  const outRoot = path.resolve('tests', '.build');

  if (!fs.existsSync(zipPath)) {
    console.error(`Release ZIP not found: ${zipPath}`);
    console.error('Run `npm run build:zip release` first.');
    process.exit(1);
  }

  const zip = await JSZip.loadAsync(fs.readFileSync(zipPath));
  fs.rmSync(outRoot, { recursive: true, force: true });
  fs.mkdirSync(outRoot, { recursive: true });

  let written = 0;
  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    const dest = path.resolve(outRoot, name);
    if (!dest.startsWith(outRoot + path.sep)) {
      throw new Error(`Refusing to extract outside ${outRoot}: ${name}`);
    }
    const content = await entry.async('nodebuffer');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content);
    written += 1;
  }

  const pluginDir = path.join(outRoot, PLUGIN_SLUG);
  if (!fs.existsSync(path.join(pluginDir, 'gopixel-wp-admin-studio.php'))) {
    throw new Error(`Extracted plugin is missing its main file in ${pluginDir}`);
  }

  console.log(`Extracted ${written} files from ${path.relative(process.cwd(), zipPath)} to ${path.relative(process.cwd(), pluginDir)}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
