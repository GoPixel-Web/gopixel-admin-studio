import React, { useState } from 'react';
import { CodeSnippet } from '../../types';
import { Code2, Plus, Trash2, CheckCircle2, FileText, Globe, Terminal } from 'lucide-react';

interface CodeSnippetsModuleProps {
  snippets: CodeSnippet[];
  customAdminCss: string;
  customFrontendCss: string;
  customHeadCode: string;
  customBodyCode: string;
  customFooterCode: string;
  customBodyClass: string;
  adsTxt: string;
  appAdsTxt: string;
  robotsTxt: string;
  onUpdateSnippets: (snippets: CodeSnippet[]) => void;
  onUpdateCode: (key: string, val: string) => void;
}

export const CodeSnippetsModule: React.FC<CodeSnippetsModuleProps> = ({
  snippets,
  customAdminCss,
  customFrontendCss,
  customHeadCode,
  customBodyCode,
  customFooterCode,
  customBodyClass,
  adsTxt,
  appAdsTxt,
  robotsTxt,
  onUpdateSnippets,
  onUpdateCode,
}) => {
  const [activeTab, setActiveTab] = useState<'snippets' | 'custom-css' | 'head-footer' | 'ads-robots'>('snippets');

  const handleAddSnippet = () => {
    const newSnippet: CodeSnippet = {
      id: 'snip-' + Date.now(),
      title: 'Custom Script Snippet',
      type: 'js',
      location: 'frontend',
      code: `console.log("Snippet executed");`,
      enabled: true,
      priority: 10,
    };
    onUpdateSnippets([...snippets, newSnippet]);
  };

  const handleRemoveSnippet = (id: string) => {
    onUpdateSnippets(snippets.filter(s => s.id !== id));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-900/70 border border-white/10 w-fit">
        <button
          onClick={() => setActiveTab('snippets')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'snippets'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Code2 className="w-4 h-4" /> Code Snippets Manager ({snippets.length})
        </button>
        <button
          onClick={() => setActiveTab('custom-css')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'custom-css'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Terminal className="w-4 h-4" /> Custom Admin & Frontend CSS
        </button>
        <button
          onClick={() => setActiveTab('head-footer')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'head-footer'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Globe className="w-4 h-4" /> &lt;head&gt;, &lt;body&gt; & &lt;footer&gt;
        </button>
        <button
          onClick={() => setActiveTab('ads-robots')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'ads-robots'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" /> ads.txt & robots.txt
        </button>
      </div>

      {/* 1. Code Snippets Manager */}
      {activeTab === 'snippets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Code Snippets Manager</h3>
              <p className="text-xs text-slate-400">Manage CSS, SCSS, JS, HTML, and PHP snippets with location and priority control</p>
            </div>
            <button
              onClick={handleAddSnippet}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" /> Add Snippet
            </button>
          </div>

          <div className="space-y-4">
            {snippets.map((snip, idx) => (
              <div
                key={snip.id}
                className="p-5 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={snip.enabled}
                      onChange={e => {
                        const updated = [...snippets];
                        updated[idx].enabled = e.target.checked;
                        onUpdateSnippets(updated);
                      }}
                      className="w-4 h-4 rounded accent-violet-500"
                    />
                    <input
                      type="text"
                      value={snip.title}
                      onChange={e => {
                        const updated = [...snippets];
                        updated[idx].title = e.target.value;
                        onUpdateSnippets(updated);
                      }}
                      className="text-sm font-bold text-white bg-transparent border-b border-white/20 focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <select
                      value={snip.type}
                      onChange={e => {
                        const updated = [...snippets];
                        updated[idx].type = e.target.value as any;
                        onUpdateSnippets(updated);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 border border-white/10 text-xs font-mono text-violet-300"
                    >
                      <option value="css">CSS</option>
                      <option value="scss">SCSS</option>
                      <option value="js">JavaScript</option>
                      <option value="html">HTML</option>
                      <option value="php">PHP</option>
                    </select>

                    <select
                      value={snip.location}
                      onChange={e => {
                        const updated = [...snippets];
                        updated[idx].location = e.target.value as any;
                        onUpdateSnippets(updated);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 border border-white/10 text-xs text-slate-300"
                    >
                      <option value="frontend">Frontend Only</option>
                      <option value="admin">Admin Dashboard Only</option>
                      <option value="everywhere">Everywhere</option>
                    </select>

                    <button
                      onClick={() => handleRemoveSnippet(snip.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={snip.code}
                  onChange={e => {
                    const updated = [...snippets];
                    updated[idx].code = e.target.value;
                    onUpdateSnippets(updated);
                  }}
                  className="w-full p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-emerald-300 focus:outline-none focus:border-violet-500 leading-relaxed"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Custom CSS tab */}
      {activeTab === 'custom-css' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-white">Custom Admin CSS</h3>
            <p className="text-xs text-slate-400">Styles applied inside wp-admin interface</p>
            <textarea
              rows={12}
              value={customAdminCss}
              onChange={e => onUpdateCode('customAdminCss', e.target.value)}
              className="w-full p-3.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-violet-300 focus:outline-none focus:border-violet-500 leading-relaxed"
            />
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-white">Custom Frontend CSS</h3>
            <p className="text-xs text-slate-400">Global styles injected on public site</p>
            <textarea
              rows={12}
              value={customFrontendCss}
              onChange={e => onUpdateCode('customFrontendCss', e.target.value)}
              className="w-full p-3.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-cyan-300 focus:outline-none focus:border-violet-500 leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* 3. Head, Body, Footer */}
      {activeTab === 'head-footer' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
            <div>
              <label className="text-xs font-bold text-white block mb-1">Insert &lt;head&gt; Code</label>
              <p className="text-[11px] text-slate-400 mb-2">Google Analytics, GTM, Meta Pixel, verification meta tags</p>
              <textarea
                rows={4}
                value={customHeadCode}
                onChange={e => onUpdateCode('customHeadCode', e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-amber-300 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-white block mb-1">Insert &lt;body&gt; Code (Immediately after &lt;body&gt;)</label>
              <p className="text-[11px] text-slate-400 mb-2">Google Tag Manager (noscript), noscript tracking snippets</p>
              <textarea
                rows={3}
                value={customBodyCode}
                onChange={e => onUpdateCode('customBodyCode', e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-amber-300 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-white block mb-1">Insert &lt;footer&gt; Code (Before &lt;/body&gt;)</label>
              <p className="text-[11px] text-slate-400 mb-2">Live chat widgets, cookie consent banners, deferred scripts</p>
              <textarea
                rows={3}
                value={customFooterCode}
                onChange={e => onUpdateCode('customFooterCode', e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-amber-300 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="pt-2">
              <label className="text-xs font-bold text-white block mb-1">Custom Body Class</label>
              <input
                type="text"
                value={customBodyClass}
                onChange={e => onUpdateCode('customBodyClass', e.target.value)}
                placeholder="my-custom-theme-class dark-experience"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* 4. Ads.txt & Robots.txt */}
      {activeTab === 'ads-robots' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white mb-1">Manage ads.txt</h3>
              <p className="text-xs text-slate-400 mb-2">Served directly at yoursite.com/ads.txt</p>
              <textarea
                rows={6}
                value={adsTxt}
                onChange={e => onUpdateCode('adsTxt', e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-emerald-300 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <h3 className="text-sm font-bold text-white mb-1">Manage app-ads.txt</h3>
              <p className="text-xs text-slate-400 mb-2">Served directly at yoursite.com/app-ads.txt</p>
              <textarea
                rows={4}
                value={appAdsTxt}
                onChange={e => onUpdateCode('appAdsTxt', e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-emerald-300 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-white">Manage robots.txt</h3>
            <p className="text-xs text-slate-400">Search engine indexing directives</p>
            <textarea
              rows={14}
              value={robotsTxt}
              onChange={e => onUpdateCode('robotsTxt', e.target.value)}
              className="w-full p-3.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-emerald-300 focus:outline-none focus:border-violet-500 leading-relaxed"
            />
          </div>
        </div>
      )}
    </div>
  );
};
