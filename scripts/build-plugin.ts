import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { generatePluginFiles, isBase64PluginFile } from '../src/generator/pluginPhpGenerator';
import { INITIAL_CONFIG } from '../src/data/initialConfig';
import { PLUGIN_VERSION } from '../src/version';

const PLUGIN_SLUG = 'gopixel-wp-admin-studio';

async function main() {
  const outDir = path.resolve(process.argv[2] ?? 'release');
  const files = generatePluginFiles(INITIAL_CONFIG);

  const zip = new JSZip();
  const folder = zip.folder(PLUGIN_SLUG);
  if (!folder) throw new Error('Failed to create zip root folder');

  Object.entries(files).forEach(([filePath, content]) => {
    folder.file(filePath, content, { base64: isBase64PluginFile(filePath) });
  });

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${PLUGIN_SLUG}-${PLUGIN_VERSION}.zip`);
  fs.writeFileSync(outFile, buffer);

  console.log(`Built ${outFile} (${Object.keys(files).length} files, ${buffer.length} bytes)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
