import React, { useMemo, useState } from 'react';
import { PluginConfig } from '../../types';
import { generatePluginFiles, GeneratedPluginFiles } from '../../generator/pluginPhpGenerator';
import { exportPluginZip, triggerBlobDownload } from '../../generator/zipExporter';
import { Download, Copy, Check, X, FileCode, Folder, Terminal, Sparkles, ShieldCheck } from 'lucide-react';

interface PluginExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: PluginConfig;
}

export const PluginExportModal: React.FC<PluginExportModalProps> = ({
  isOpen,
  onClose,
  config,
}) => {
  const files = useMemo(
    () => (isOpen ? generatePluginFiles(config) : ({} as GeneratedPluginFiles)),
    [isOpen, config]
  );
  const fileKeys = Object.keys(files) as (keyof GeneratedPluginFiles)[];
  const [selectedFile, setSelectedFile] = useState<keyof GeneratedPluginFiles>('gopixel-wp-admin-studio.php');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(files[selectedFile]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZip = async () => {
    try {
      setDownloading(true);
      const blob = await exportPluginZip(config, 'gopixel-wp-admin-studio.zip');
      triggerBlobDownload(blob, 'gopixel-wp-admin-studio.zip');
    } catch (err) {
      console.error('Failed to generate ZIP', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-5xl h-[88vh] bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-600 text-white shadow-lg">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-tight">WordPress Plugin Source & ZIP Exporter</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  WP 6.0+ Verified
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Ready-to-upload ZIP package or copyable PHP source code generated from your exact configuration
              </p>
              <p className="text-[11px] text-amber-300/90 mt-1.5 flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                Secrets (Redis password, Cloudflare API token) are never written into the exported files. Supply them on the target site instead, e.g. define MWP_REDIS_PASSWORD in wp-config.php.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadZip}
              disabled={downloading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-bold shadow-xl transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Packing ZIP...' : 'Download Plugin (.zip)'}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: File Explorer + Code Viewer */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* File Tree Explorer Sidebar */}
          <div className="w-full md:w-64 border-r border-white/10 bg-slate-950/50 p-4 flex flex-col overflow-y-auto">
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2.5 px-2">
              Plugin Architecture ({fileKeys.length} Files)
            </div>
            <div className="space-y-1">
              {fileKeys.map(fileName => {
                const isSelected = selectedFile === fileName;
                const isFolder = fileName.includes('/');
                return (
                  <button
                    key={fileName}
                    onClick={() => setSelectedFile(fileName)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-mono transition-all flex items-center gap-2.5 truncate ${
                      isSelected
                        ? 'bg-violet-600/30 text-white border border-violet-500/40 font-semibold shadow-sm'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                    }`}
                  >
                    {isFolder ? (
                      <Folder className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    ) : (
                      <FileCode className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                    )}
                    <span className="truncate">{fileName}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Install Guide Callout */}
            <div className="mt-auto pt-4 border-t border-white/10 text-[11px] text-slate-400 space-y-1.5 px-1">
              <span className="font-bold text-white flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" /> How to Install:
              </span>
              <p>1. Download the generated ZIP.</p>
              <p>2. In your WordPress site, go to <strong>Plugins → Add New → Upload Plugin</strong>.</p>
              <p>3. Choose <code>gopixel-wp-admin-studio.zip</code> and click <strong>Activate</strong>.</p>
              <a
                href="https://tastewp.com/r/0Ju0wOa5"
                target="_blank"
                rel="noreferrer"
                className="mt-2 flex items-start gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 font-semibold leading-snug transition-colors"
              >
                🚀 Try it out on your free dummy site: Click here =&gt; https://tastewp.com
              </a>
            </div>
          </div>

          {/* Main Code Viewer */}
          <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
            <div className="p-3 border-b border-white/10 flex items-center justify-between bg-slate-900/60 px-5">
              <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
                <Terminal className="w-4 h-4 text-violet-400" />
                <span>{selectedFile}</span>
              </div>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-all"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied to Clipboard!' : 'Copy Code'}
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-300 bg-slate-950/90">
              <pre className="whitespace-pre">{files[selectedFile]}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
