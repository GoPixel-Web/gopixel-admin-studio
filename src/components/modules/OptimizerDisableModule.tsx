import React from 'react';
import { BloatOptimizerSettings } from '../../types';
import { Zap, Ban, Cpu, FileCode2, Sparkles } from 'lucide-react';

interface OptimizerDisableModuleProps {
  optimizer: BloatOptimizerSettings;
  onUpdateOptimizer: (updated: Partial<BloatOptimizerSettings>) => void;
}

export const OptimizerDisableModule: React.FC<OptimizerDisableModuleProps> = ({
  optimizer,
  onUpdateOptimizer,
}) => {
  const handleToggle = (key: keyof BloatOptimizerSettings) => {
    onUpdateOptimizer({ [key]: !optimizer[key] });
  };

  const handleSelectAllBloat = () => {
    onUpdateOptimizer({
      disableGeneratorMeta: true,
      disableVersionNumber: true,
      disableWlwManifest: true,
      disableRsdLink: true,
      disableShortlink: true,
      disableDashiconsFrontend: true,
      disableEmojis: true,
      disableJqueryMigrate: true,
      disableBlockWidgetsScreen: true,
      disableSiteAdminEmailVerification: true,
      disableFileEditor: true,
      disableRestApiNonAuth: true,
      disableFeeds: true,
      disableEmbeds: true,
      disableAuthorArchives: true,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner with One-Click Boost */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-violet-900/40 via-purple-900/30 to-slate-900/60 backdrop-blur-xl border border-violet-500/30 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-violet-600/30 text-violet-300 border border-violet-500/40">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Disable Components & Strip Bloat</h3>
            <p className="text-xs text-slate-300">
              Selectively disable unused WordPress core subsystems to boost TTFB and shave HTTP requests.
            </p>
          </div>
        </div>
        <button
          onClick={handleSelectAllBloat}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-90 text-white text-xs font-bold shadow-lg transition-all shrink-0"
        >
          <Sparkles className="w-4 h-4" /> 1-Click Speed Profile
        </button>
      </div>

      {/* Major Subsystems to Disable */}
      <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-600/20 text-rose-400 border border-rose-500/30">
            <Ban className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Major WordPress Subsystems</h3>
            <p className="text-xs text-slate-400">Completely disable major functional areas</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[
            {
              key: 'disableGutenberg',
              title: 'Disable Gutenberg Block Editor',
              desc: 'Replaces block editor with classic editor and optionally removes frontend block stylesheets.',
            },
            {
              key: 'disableBlockAssetsFrontend',
              title: 'Disable Block Library CSS on Frontend',
              desc: 'Stops loading wp-block-library and theme.min.css on non-block sites.',
            },
            {
              key: 'disableComments',
              title: 'Disable All Comments & Discussion',
              desc: 'Closes comments globally, removes comment admin menus, and blocks comment POST endpoints.',
            },
            {
              key: 'disableRestApiNonAuth',
              title: 'Disable REST API for Non-Authenticated Users',
              desc: 'Restricts REST API access to logged-in users and removes discovery links from <head>.',
            },
            {
              key: 'disableFeeds',
              title: 'Disable All RSS, Atom & RDF Feeds',
              desc: 'Returns 403 Forbidden on /feed/ endpoints and removes feed links from <head>.',
            },
            {
              key: 'disableEmbeds',
              title: 'Disable oEmbed & External Embeds',
              desc: 'Removes wp-embed.min.js script, embed discovery links, and disables embed blocks.',
            },
            {
              key: 'disableAllUpdates',
              title: 'Disable Core, Theme & Plugin Updates',
              desc: 'Disables background update checks, update notification nag banners, and update emails. This also hides core security releases from WordPress, so automatic security updates stop. Use it only on a frozen site you update by hand.',
            },
            {
              key: 'disableAuthorArchives',
              title: 'Disable Author Archives (Return 404)',
              desc: 'Stops revealing author usernames via /author/username archives and sitemaps.',
            },
          ].map(item => {
            const isChecked = Boolean(optimizer[item.key as keyof BloatOptimizerSettings]);
            return (
              <label
                key={item.key}
                className="p-4 rounded-xl bg-slate-800/40 border border-white/5 hover:border-white/15 cursor-pointer flex items-start gap-3.5 transition-all"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggle(item.key as keyof BloatOptimizerSettings)}
                  className="mt-1 w-4 h-4 rounded accent-violet-500"
                />
                <div>
                  <div className="text-xs font-bold text-white">{item.title}</div>
                  <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">{item.desc}</div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Smaller Head Tags & Legacy Bloat Components */}
      <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-600/20 text-amber-400 border border-amber-500/30">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Disable Smaller Components & Head Tags</h3>
            <p className="text-xs text-slate-400">Eliminate legacy meta tags, scripts, and unnecessary dashboard queries</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { key: 'disableGeneratorMeta', label: 'WordPress Generator <meta> Tag', desc: 'Hides WordPress version fingerprint' },
            { key: 'disableVersionNumber', label: 'Version Query Strings (?ver=)', desc: 'Strips version query strings from CSS/JS' },
            { key: 'disableWlwManifest', label: 'WLW Manifest <link> Tag', desc: 'Removes Windows Live Writer XML link' },
            { key: 'disableRsdLink', label: 'RSD (EditURI) <link> Tag', desc: 'Removes Really Simple Discovery endpoint' },
            { key: 'disableShortlink', label: 'WP Shortlink <link> Tag', desc: 'Removes shortlink discovery from <head>' },
            { key: 'disableDashiconsFrontend', label: 'Frontend Dashicons CSS', desc: 'Stops loading 30kb Dashicons font on frontend' },
            { key: 'disableEmojis', label: 'Emoji Scripts & Styles', desc: 'Removes twemoji detection scripts and styles' },
            { key: 'disableJqueryMigrate', label: 'jQuery Migrate Script', desc: 'Stops loading legacy jQuery Migrate layer' },
            { key: 'disableBlockWidgetsScreen', label: 'Block Widgets Settings Screen', desc: 'Re-enables faster Classic Widgets admin UI' },
            { key: 'disableNativeLazyLoad', label: 'Disable Native Lazy Load', desc: 'Optional for custom JS image lazy loaders' },
            { key: 'disableApplicationPasswords', label: 'Disable Application Passwords', desc: 'Blocks application authorization tokens' },
            { key: 'disableSiteAdminEmailVerification', label: 'Admin Email Verification Screen', desc: 'Disables periodic email check nag' },
            { key: 'disableEmailOnPasswordChange', label: 'Email on Password Change', desc: 'Stops sending email alerts on user reset' },
            { key: 'disableFileEditor', label: 'Theme & Plugin File Editor', desc: 'Defines DISALLOW_FILE_EDIT for security' },
          ].map(comp => {
            const isChecked = Boolean(optimizer[comp.key as keyof BloatOptimizerSettings]);
            return (
              <label
                key={comp.key}
                className="p-3.5 rounded-xl bg-slate-800/40 border border-white/5 hover:border-white/15 cursor-pointer flex items-start gap-3 transition-all"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggle(comp.key as keyof BloatOptimizerSettings)}
                  className="mt-1 w-4 h-4 rounded accent-violet-500"
                />
                <div>
                  <div className="text-xs font-semibold text-white">{comp.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{comp.desc}</div>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
