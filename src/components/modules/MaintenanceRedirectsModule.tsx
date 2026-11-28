import React, { useState } from 'react';
import { MaintenanceSettings, RedirectRule, UtilitiesSettings } from '../../types';
import { AlertOctagon, CornerDownRight, Eye, Plus, Trash2, CheckCircle2, RefreshCw } from 'lucide-react';

interface MaintenanceRedirectsModuleProps {
  maintenance: MaintenanceSettings;
  redirects: RedirectRule[];
  utilities: UtilitiesSettings;
  onUpdateMaintenance: (updated: Partial<MaintenanceSettings>) => void;
  onUpdateRedirects: (redirects: RedirectRule[]) => void;
  onUpdateUtilities: (updated: Partial<UtilitiesSettings>) => void;
}

export const MaintenanceRedirectsModule: React.FC<MaintenanceRedirectsModuleProps> = ({
  maintenance,
  redirects,
  utilities,
  onUpdateMaintenance,
  onUpdateRedirects,
  onUpdateUtilities,
}) => {
  const [activeTab, setActiveTab] = useState<'maintenance' | 'redirects' | 'preview'>('maintenance');
  const [excludedUrlsDraft, setExcludedUrlsDraft] = useState(maintenance.excludedUrls.join(', '));
  const [pageIdDraft, setPageIdDraft] = useState(
    maintenance.useExistingPageId ? String(maintenance.useExistingPageId) : ''
  );

  const handleAddRedirect = () => {
    const newRule: RedirectRule = {
      id: 'red-' + Date.now(),
      sourceUrl: '/old-path',
      targetUrl: '/new-path',
      statusCode: 301,
      isRegex: false,
      isWildcard: false,
      enabled: true,
      hits: 0,
    };
    onUpdateRedirects([...redirects, newRule]);
  };

  const handleRemoveRedirect = (id: string) => {
    onUpdateRedirects(redirects.filter(r => r.id !== id));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-900/70 border border-white/10 w-fit">
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'maintenance'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <AlertOctagon className="w-4 h-4" /> Maintenance Mode & Coming Soon
        </button>
        <button
          onClick={() => setActiveTab('redirects')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'redirects'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <CornerDownRight className="w-4 h-4" /> 301/302 Redirects & 404 Handler ({redirects.length})
        </button>
        <button
          onClick={() => setActiveTab('preview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'preview'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Eye className="w-4 h-4" /> Live Maintenance Page Preview
        </button>
      </div>

      {/* 1. Maintenance Mode */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6">
          {/* Prominent Active Warning Banner */}
          {maintenance.enabled && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-red-400/50 animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
                  <AlertOctagon className="w-5 h-5 text-white animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2 font-black text-sm tracking-wide">
                    <span>MAINTENANCE MODE IS ACTIVATED</span>
                    <span className="bg-white text-red-700 text-[10px] font-black px-2 py-0.5 rounded shadow">HTTP 503</span>
                  </div>
                  <p className="text-xs text-white/90 mt-0.5">
                    Your public visitors currently see the maintenance screen. Only logged-in administrators have full website access.
                  </p>
                </div>
              </div>
              <button
                onClick={() => onUpdateMaintenance({ enabled: false })}
                className="px-4 py-2 bg-white text-red-700 hover:bg-red-50 text-xs font-black rounded-xl shadow-lg transition-all shrink-0 cursor-pointer"
              >
                Deactivate Mode Now
              </button>
            </div>
          )}

          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">Maintenance Mode Status</h3>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    maintenance.enabled ? 'bg-red-500/20 text-red-300 border border-red-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}>
                    {maintenance.enabled ? 'ENABLED (503)' : 'DISABLED (PUBLIC LIVE)'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Sends HTTP 503 (Service Unavailable) to visitors while allowing admins access</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={maintenance.enabled}
                onClick={() => onUpdateMaintenance({ enabled: !maintenance.enabled })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  maintenance.enabled ? 'bg-red-600' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    maintenance.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Page Heading</label>
                <input
                  type="text"
                  value={maintenance.heading}
                  onChange={e => onUpdateMaintenance({ heading: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Browser Tab Title</label>
                <input
                  type="text"
                  value={maintenance.browserTabTitle}
                  onChange={e => onUpdateMaintenance({ browserTabTitle: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Notice Description / Content</label>
              <textarea
                rows={3}
                value={maintenance.content}
                onChange={e => onUpdateMaintenance({ content: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Excluded URL Paths (Wildcard Support)
                </label>
                <textarea
                  rows={2}
                  value={excludedUrlsDraft}
                  onChange={e => setExcludedUrlsDraft(e.target.value)}
                  onBlur={() =>
                    onUpdateMaintenance({
                      excludedUrls: excludedUrlsDraft.split(',').map(s => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="/api/*, /webhook/*, /stripe/*"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono resize-none"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">Comma-separated URLs to keep accessible to guests (saved when you leave the field)</span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Use Existing Page ID (Builder/Gutenberg)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={pageIdDraft}
                  onChange={e => setPageIdDraft(e.target.value.replace(/[^0-9]/g, ''))}
                  onBlur={() =>
                    onUpdateMaintenance({
                      useExistingPageId: pageIdDraft ? Number(pageIdDraft) : 0,
                    })
                  }
                  placeholder="Optional Page ID (e.g. 42)"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Redirects Manager & 404 */}
      {activeTab === 'redirects' && (
        <div className="space-y-6">
          {/* 404 Redirect Handler */}
          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Smart 404 Redirection</h3>
                <p className="text-xs text-slate-400">Perform 301 permanent redirect on any non-existent page to protect SEO rankings</p>
              </div>
              <input
                type="checkbox"
                checked={utilities.redirect404ToHome}
                onChange={e => onUpdateUtilities({ redirect404ToHome: e.target.checked })}
                className="w-4 h-4 rounded accent-violet-500"
              />
            </div>

            {utilities.redirect404ToHome && (
              <div className="pt-2">
                <label className="text-xs font-semibold text-slate-300 block mb-1">Custom 404 Target URL</label>
                <input
                  type="text"
                  value={utilities.redirect404CustomUrl}
                  onChange={e => onUpdateUtilities({ redirect404CustomUrl: e.target.value })}
                  className="w-full max-w-md px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono"
                />
              </div>
            )}
          </div>

          {/* Redirects Rules Table */}
          <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Redirect Rules (3xx, 4xx)</h3>
                <p className="text-xs text-slate-400">Manage permanent and temporary redirects with regex & wildcard support</p>
              </div>
              <button
                onClick={handleAddRedirect}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md transition-all"
              >
                <Plus className="w-4 h-4" /> Add Redirect Rule
              </button>
            </div>

            <div className="space-y-3">
              {redirects.map((rule, idx) => (
                <div
                  key={rule.id}
                  className="p-3.5 rounded-xl bg-slate-800/40 border border-white/5 flex flex-col lg:flex-row items-center gap-3"
                >
                  <span className="text-xs font-mono text-slate-400 w-6">#{idx + 1}</span>
                  <input
                    type="text"
                    value={rule.sourceUrl}
                    onChange={e => {
                      const updated = [...redirects];
                      updated[idx].sourceUrl = e.target.value;
                      onUpdateRedirects(updated);
                    }}
                    placeholder="/source-url/(.*)"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs font-mono text-white"
                  />
                  <span className="text-slate-500 font-bold">→</span>
                  <input
                    type="text"
                    value={rule.targetUrl}
                    onChange={e => {
                      const updated = [...redirects];
                      updated[idx].targetUrl = e.target.value;
                      onUpdateRedirects(updated);
                    }}
                    placeholder="/destination/$1"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs font-mono text-cyan-300"
                  />

                  <select
                    value={rule.statusCode}
                    onChange={e => {
                      const updated = [...redirects];
                      updated[idx].statusCode = Number(e.target.value) as any;
                      onUpdateRedirects(updated);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white"
                  >
                    <option value={301}>301 Moved Permanently</option>
                    <option value={302}>302 Found (Temporary)</option>
                    <option value={307}>307 Temporary Redirect</option>
                    <option value={410}>410 Gone</option>
                  </select>

                  <label className="flex items-center gap-1.5 text-xs text-slate-300 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.isRegex}
                      onChange={e => {
                        const updated = [...redirects];
                        updated[idx].isRegex = e.target.checked;
                        onUpdateRedirects(updated);
                      }}
                      className="rounded accent-violet-500"
                    />
                    Regex
                  </label>

                  <span className="px-2.5 py-1 rounded bg-violet-500/10 text-violet-300 text-xs font-mono shrink-0">
                    {rule.hits} hits
                  </span>

                  <button
                    onClick={() => handleRemoveRedirect(rule.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. Live Maintenance Page Simulator */}
      {activeTab === 'preview' && (
        <div className="p-8 rounded-3xl bg-slate-950 border border-white/10 shadow-2xl relative overflow-hidden flex flex-col items-center justify-center min-h-[460px]">
          {/* Subtle animated background orb */}
          <div className="absolute w-96 h-96 rounded-full bg-violet-600/20 blur-3xl -top-20 -left-20 pointer-events-none" />
          <div className="absolute w-96 h-96 rounded-full bg-pink-600/20 blur-3xl -bottom-20 -right-20 pointer-events-none" />

          {/* Floating Glass Card */}
          <div className="relative z-10 max-w-lg w-full p-8 rounded-3xl bg-white/5 backdrop-blur-2xl border border-white/15 shadow-2xl text-center space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-500/30 text-violet-300 text-xs font-semibold">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Scheduled System Maintenance
            </span>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">{maintenance.heading}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{maintenance.content}</p>
            <div className="pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <span>HTTP 503 • Service Temporarily Unavailable</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
