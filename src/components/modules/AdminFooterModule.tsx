import React, { useState } from 'react';
import { ThemeSettings } from '../../types';
import { APP_VERSION } from '../../version';
import {
  Footprints,
  RotateCcw,
  Check,
  CheckCircle2,
  Save,
  Undo2,
  FileText,
  Sparkles,
  LayoutTemplate,
} from 'lucide-react';

interface AdminFooterModuleProps {
  theme: ThemeSettings;
  onUpdateTheme: (updated: Partial<ThemeSettings>) => void;
}

export const AdminFooterModule: React.FC<AdminFooterModuleProps> = ({
  theme,
  onUpdateTheme,
}) => {
  const [saveToast, setSaveToast] = useState(false);
  const isLight = theme.mode === 'light';

  const footerPresets = [
    {
      name: 'Agency & Client White-Label',
      left: 'Crafted with passion for Acme Global by Studio Digital • All Rights Reserved',
      right: `v${APP_VERSION} Engine • High Availability Core`,
    },
    {
      name: 'Corporate Enterprise Confidential',
      left: 'Confidential Internal Portal • Authorized Personnel Only • Support: ext-4040',
      right: `Secure Cluster WP-01 • v${APP_VERSION} Production`,
    },
    {
      name: 'Minimalist Clean',
      left: 'Acme Portal',
      right: `v${APP_VERSION}`,
    },
    {
      name: 'Native WordPress Default',
      left: 'Thank you for creating with WordPress.',
      right: 'Version 6.7',
    },
  ];

  const applyFooterPreset = (preset: { left: string; right: string }) => {
    onUpdateTheme({
      customFooterLeft: preset.left,
      customFooterRight: preset.right,
    });
  };

  const handleSave = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleReset = () => {
    onUpdateTheme({
      customFooterLeft: 'Crafted with GoPixel WP Admin Studio & Toolkit • Supercharged WordPress',
      customFooterRight: `v${APP_VERSION} Engine • High Performance`,
    });
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Action Bar with Dedicated Save Button */}
      <div
        className={`p-5 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/85 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Footprints className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`text-lg font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Custom Admin Footer
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                Replace default &ldquo;Thank you for creating with WordPress&rdquo; with custom agency branding, client credits, and versioning.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                isLight
                  ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
                  : 'bg-slate-800/80 border-white/15 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Reset Footer</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
            >
              {saveToast ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
              <span>{saveToast ? 'Footer Saved!' : 'Save Footer Settings'}</span>
            </button>
          </div>
        </div>

        {/* Success Banner */}
        {saveToast && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-between text-xs font-semibold animate-fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>Custom footer left and right text successfully saved to WordPress options!</span>
            </div>
            <span className="text-[11px] font-mono text-emerald-300/80">Filtered admin_footer_text</span>
          </div>
        )}
      </div>

      {/* 1. Quick Starter Templates */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-violet-600/20 text-violet-400 border border-violet-500/30">
            <LayoutTemplate className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`text-sm font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
              Footer Starter Templates
            </h3>
            <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Click any preset to load agency, enterprise, or minimalist boilerplate into the fields below.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {footerPresets.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => applyFooterPreset(p)}
              className={`p-3 rounded-xl border text-left transition-all ${
                isLight
                  ? 'bg-slate-50 border-slate-300 hover:bg-white hover:border-violet-400 shadow-sm'
                  : 'bg-slate-800/50 border-white/10 hover:bg-slate-800 hover:border-white/20'
              }`}
            >
              <div className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>{p.name}</div>
              <div className={`text-[11px] truncate mt-1 ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>{p.left}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Footer Text Inputs (Left & Right) */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Footer Left */}
          <div
            className={`space-y-3 p-5 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300 shadow-sm' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Footer Left Text (Branding / Copyright)
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdateTheme({
                    customFooterLeft: 'Crafted with GoPixel WP Admin Studio & Toolkit • Supercharged WordPress',
                  })
                }
                className={`text-[11px] flex items-center gap-1 font-semibold ${
                  isLight ? 'text-violet-700 hover:text-violet-900' : 'text-violet-300 hover:text-violet-200'
                }`}
              >
                <RotateCcw className="w-3 h-3" /> Reset Default
              </button>
            </div>
            <input
              type="text"
              value={theme.customFooterLeft}
              onChange={e => onUpdateTheme({ customFooterLeft: e.target.value })}
              placeholder="e.g. Crafted for Acme Corp by Digital Agency"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                  : 'bg-slate-900 border-white/20 text-white focus:border-violet-400'
              }`}
            />
            <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              Replaces the default WordPress &ldquo;Thank you for creating with WordPress&rdquo; bottom left text.
            </p>
          </div>

          {/* Footer Right */}
          <div
            className={`space-y-3 p-5 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300 shadow-sm' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Footer Right Text (Version / Telemetry)
              </label>
              <button
                type="button"
                onClick={() => onUpdateTheme({ customFooterRight: `v${APP_VERSION} Engine • High Performance` })}
                className={`text-[11px] flex items-center gap-1 font-semibold ${
                  isLight ? 'text-violet-700 hover:text-violet-900' : 'text-violet-300 hover:text-violet-200'
                }`}
              >
                <RotateCcw className="w-3 h-3" /> Reset Default
              </button>
            </div>
            <input
              type="text"
              value={theme.customFooterRight}
              onChange={e => onUpdateTheme({ customFooterRight: e.target.value })}
              placeholder={`e.g. v${APP_VERSION} Studio Engine • Enterprise Edition`}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                  : 'bg-slate-900 border-white/20 text-white focus:border-violet-400'
              }`}
            />
            <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              Replaces the default &ldquo;Version 6.7&rdquo; in the bottom right corner of the dashboard.
            </p>
          </div>
        </div>

        {/* Live Visual Footer Preview */}
        <div className="mt-8 pt-6 border-t border-inherit">
          <div className={`text-xs font-bold uppercase tracking-wider mb-3 ${isLight ? 'text-slate-950' : 'text-white'}`}>
            Live WordPress Admin Footer Preview
          </div>
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs transition-all ${
              isLight
                ? 'bg-white border-slate-300 shadow-sm text-slate-800'
                : 'bg-slate-950/80 border-white/20 shadow-xl text-slate-200'
            }`}
          >
            <div className={`font-medium ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
              {theme.customFooterLeft || 'Thank you for creating with WordPress.'}
            </div>
            <div className={`font-mono text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              {theme.customFooterRight || 'Version 6.7'}
            </div>
          </div>
        </div>

        {/* Bottom Save Action */}
        <div className="mt-6 pt-4 border-t border-inherit flex items-center justify-between">
          <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
            Footer changes render in real-time on the bottom bar of this studio preview.
          </p>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all"
          >
            {saveToast ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            <span>{saveToast ? 'Footer Saved!' : 'Save Footer Settings'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
