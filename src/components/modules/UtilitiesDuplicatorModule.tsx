import React, { useState } from 'react';
import { UtilitiesSettings } from '../../types';
import { Copy, ArrowUpDown, FileCheck, Server, AlertTriangle, LayoutGrid, CheckCircle2, ShieldCheck, Image as ImageIcon } from 'lucide-react';

interface UtilitiesDuplicatorModuleProps {
  utilities: UtilitiesSettings;
  onUpdateUtilities: (updated: Partial<UtilitiesSettings>) => void;
}

export const UtilitiesDuplicatorModule: React.FC<UtilitiesDuplicatorModuleProps> = ({
  utilities,
  onUpdateUtilities,
}) => {
  // Simulator state for content duplication
  const [demoPosts, setDemoPosts] = useState([
    { id: 101, title: 'Quarterly Financial Summary 2026', type: 'Page', author: 'Admin' },
    { id: 102, title: 'High Velocity Landing Page', type: 'Portfolio', author: 'Admin' },
    { id: 103, title: 'Global Enterprise Case Study', type: 'Post', author: 'Editor' },
  ]);

  const handleDuplicatePost = (id: number) => {
    const target = demoPosts.find(p => p.id === id);
    if (!target) return;
    const duplicated = {
      id: Date.now(),
      title: `${target.title} (Duplicate Draft)`,
      type: target.type,
      author: 'Admin',
    };
    setDemoPosts([duplicated, ...demoPosts]);
  };

  const dashboardWidgets = [
    { id: 'dashboard_quick_press', name: 'Quick Draft', desc: 'Draft new post from dashboard' },
    { id: 'dashboard_primary', name: 'WordPress Events and News', desc: 'Official meetup feeds & announcements' },
    { id: 'dashboard_right_now', name: 'At a Glance', desc: 'Summary of posts, pages, and themes' },
    { id: 'dashboard_activity', name: 'Activity Stream', desc: 'Recent posts and pending comments' },
    { id: 'dashboard_site_health', name: 'Site Health Status', desc: 'Security tests and recommendations' },
  ];

  const handleToggleWidget = (widgetId: string) => {
    const current = [...utilities.disabledDashboardWidgets];
    if (current.includes(widgetId)) {
      onUpdateUtilities({ disabledDashboardWidgets: current.filter(w => w !== widgetId) });
    } else {
      onUpdateUtilities({ disabledDashboardWidgets: [...current, widgetId] });
    }
  };

  const handleRoleToggle = (role: string) => {
    const current = [...utilities.svgAllowedRoles];
    if (current.includes(role)) {
      onUpdateUtilities({ svgAllowedRoles: current.filter(r => r !== role) });
    } else {
      onUpdateUtilities({ svgAllowedRoles: [...current, role] });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Media Upload Modernization: SVG & AVIF */}
      <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Media Library Modernization (SVG & AVIF)</h3>
            <p className="text-xs text-slate-400">Enable modern high-compression vector and raster formats securely</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-800/40 border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white">Sanitized SVG Upload Support</span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Allows uploading SVG files with XML sanitization stripping malicious script payloads
                </p>
              </div>
              <input
                type="checkbox"
                checked={utilities.enableSvgUpload}
                onChange={e => onUpdateUtilities({ enableSvgUpload: e.target.checked })}
                className="rounded accent-violet-500"
              />
            </div>

            {utilities.enableSvgUpload && (
              <div className="pt-2 border-t border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                  Allowed User Roles for SVG
                </span>
                <div className="flex flex-wrap gap-2">
                  {['administrator', 'editor', 'author'].map(role => {
                    const isSelected = utilities.svgAllowedRoles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleRoleToggle(role)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium capitalize border transition-all ${
                          isSelected
                            ? 'bg-violet-600/30 border-violet-500 text-white'
                            : 'bg-slate-900/50 border-white/5 text-slate-400'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '} {role}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-800/40 border border-white/5 flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-white">Enable AVIF Format Upload</span>
              <p className="text-[11px] text-slate-400 mt-1">
                Adds <code>image/avif</code> MIME type support to WordPress Media Library for next-generation compression.
              </p>
            </div>
            <input
              type="checkbox"
              checked={utilities.enableAvifUpload}
              onChange={e => onUpdateUtilities({ enableAvifUpload: e.target.checked })}
              className="rounded accent-violet-500 mt-1"
            />
          </div>
        </div>
      </div>

      {/* 2. Content Duplication Simulator */}
      <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
              <Copy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Content & Post Duplicator</h3>
              <p className="text-xs text-slate-400">Clone any Post, Page, or CPT including terms, custom fields, and layout meta</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={utilities.enableContentDuplication}
            onChange={e => onUpdateUtilities({ enableContentDuplication: e.target.checked })}
            className="w-4 h-4 rounded accent-violet-500"
          />
        </div>

        {utilities.enableContentDuplication && (
          <div className="mt-4 p-4 rounded-xl bg-slate-950/60 border border-white/5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-white/10 pb-2">
              <span className="font-semibold uppercase tracking-wider text-[10px]">Title & Post Type</span>
              <span className="font-semibold uppercase tracking-wider text-[10px]">Action</span>
            </div>

            <div className="space-y-2">
              {demoPosts.map(post => (
                <div
                  key={post.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-white/5 hover:border-white/15 transition-all"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">{post.title}</div>
                    <span className="text-[10px] text-slate-400">
                      Type: <span className="text-violet-400">{post.type}</span> • Author: {post.author}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDuplicatePost(post.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-all"
                  >
                    <Copy className="w-3.5 h-3.5" /> Duplicate
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Reordering & Menu Duplication */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Drag-and-Drop Content Order</h3>
              <p className="text-xs text-slate-400 mt-0.5">Custom intuitive ordering of hierarchical posts & pages</p>
            </div>
            <input
              type="checkbox"
              checked={utilities.enableDragDropOrder}
              onChange={e => onUpdateUtilities({ enableDragDropOrder: e.target.checked })}
              className="w-4 h-4 rounded accent-violet-500"
            />
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Navigation Menu Duplicator</h3>
              <p className="text-xs text-slate-400 mt-0.5">1-click menu clone in Appearance → Menus</p>
            </div>
            <input
              type="checkbox"
              checked={utilities.enableNavMenuDuplicator}
              onChange={e => onUpdateUtilities({ enableNavMenuDuplicator: e.target.checked })}
              className="w-4 h-4 rounded accent-violet-500"
            />
          </div>
        </div>
      </div>

      {/* 4. System Summary & Search Engine Visibility Notice */}
      <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">System Summary & Search Engine Alerts</h3>
            <p className="text-xs text-slate-400">Telemetry widgets and indexing safety status</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="p-4 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={utilities.showSystemSummary}
              onChange={e => onUpdateUtilities({ showSystemSummary: e.target.checked })}
              className="mt-1 w-4 h-4 rounded accent-violet-500"
            />
            <div>
              <span className="text-xs font-bold text-white">Display System Summary in "At a Glance"</span>
              <p className="text-[11px] text-slate-400 mt-1">
                Displays web server software (Nginx/Apache), PHP runtime version, database software (MySQL/MariaDB), and server IP.
              </p>
            </div>
          </label>

          <label className="p-4 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={utilities.searchEnginesWarning}
              onChange={e => onUpdateUtilities({ searchEnginesWarning: e.target.checked })}
              className="mt-1 w-4 h-4 rounded accent-violet-500"
            />
            <div>
              <span className="text-xs font-bold text-white">Search Engines Visibility Warning</span>
              <p className="text-[11px] text-slate-400 mt-1">
                Shows a prominent warning badge in the admin bar if "Discourage search engines from indexing this site" is enabled.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* 5. Disable Dashboard Widgets */}
      <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-600/20 text-amber-400 border border-amber-500/30">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Disable Default Dashboard Widgets</h3>
            <p className="text-xs text-slate-400">Completely unregister default WordPress dashboard clutter</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {dashboardWidgets.map(widget => {
            const isDisabled = utilities.disabledDashboardWidgets.includes(widget.id);
            return (
              <label
                key={widget.id}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  isDisabled
                    ? 'bg-rose-500/10 border-rose-500/30'
                    : 'bg-slate-800/40 border-white/5 hover:border-white/15'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isDisabled}
                  onChange={() => handleToggleWidget(widget.id)}
                  className="mt-1 w-4 h-4 rounded accent-rose-500"
                />
                <div>
                  <div className={`text-xs font-bold ${isDisabled ? 'text-rose-300' : 'text-white'}`}>
                    {widget.name}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{widget.desc}</div>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
