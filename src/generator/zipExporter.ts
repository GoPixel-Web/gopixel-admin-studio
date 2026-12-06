import JSZip from 'jszip';
import { PluginConfig } from '../types';
import { generatePluginFiles, isBase64PluginFile } from './pluginPhpGenerator';

export async function exportPluginZip(config: PluginConfig, filename = 'gopixel-wp-admin-studio.zip'): Promise<Blob> {
  const zip = new JSZip();
  const pluginFolder = zip.folder('gopixel-wp-admin-studio');

  if (!pluginFolder) {
    throw new Error('Failed to create plugin zip root folder');
  }

  const files = generatePluginFiles(config);

  Object.entries(files).forEach(([filePath, content]) => {
    pluginFolder.file(filePath, content, { base64: isBase64PluginFile(filePath) });
  });

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  return blob;
}

export function triggerBlobDownload(blob: Blob, filename = 'gopixel-wp-admin-studio.zip') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
