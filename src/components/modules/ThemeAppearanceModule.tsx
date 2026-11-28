import React, { useState } from 'react';
import { ThemeSettings, GlassPreset, ThemeMode } from '../../types';
import { GLASS_PRESETS } from '../../data/initialConfig';
import {
  Sparkles,
  Palette,
  Sun,
  Moon,
  Check,
  RotateCcw,
  Sliders,
  CheckCircle2,
  Save,
  Undo2,
  Layout,
  ExternalLink,
  Image,
} from 'lucide-react';

interface ThemeAppearanceModuleProps {
  theme: ThemeSettings;
  onUpdateTheme: (updated: Partial<ThemeSettings>) => void;
}

export const ThemeAppearanceModule: React.FC<ThemeAppearanceModuleProps> = ({
  theme,
  onUpdateTheme,
}) => {
  const [presetCategoryFilter, setPresetCategoryFilter] = useState<'all' | 'light' | 'dark'>(
    theme.mode === 'light' ? 'light' : 'all'
  );
  const [saveToast, setSaveToast] = useState(false);

  const isLight = theme.mode === 'light';
  const currentPreset = GLASS_PRESETS[theme.preset] || GLASS_PRESETS['cyber-violet'];

  const darkPresets = Object.entries(GLASS_PRESETS).filter(([, p]) => p.category === 'dark');
  const lightPresets = Object.entries(GLASS_PRESETS).filter(([, p]) => p.category === 'light');

  const selectPreset = (key: GlassPreset) => {
    const presetConfig = GLASS_PRESETS[key];
    if (!presetConfig) return;
    onUpdateTheme({
      enabled: true,
      preset: key,
      mode: presetConfig.category,
      primaryColor: presetConfig.primary,
      accentColor: presetConfig.accent,
    });
  };

  const toggleThemeMode = (mode: ThemeMode) => {
    const matchingPreset = (Object.keys(GLASS_PRESETS) as GlassPreset[]).find(
      key => GLASS_PRESETS[key].category === mode
    );
    if (matchingPreset) {
      selectPreset(matchingPreset);
    } else {
      onUpdateTheme({ enabled: true, mode });
    }
    setPresetCategoryFilter(mode === 'light' ? 'light' : 'dark');
  };

  const handleSave = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleReset = () => {
    onUpdateTheme({
      enabled: true,
      mode: 'dark',
      preset: 'cyber-violet',
      primaryColor: '#8b5cf6',
      accentColor: '#ec4899',
      glassBlur: 14,
      glassOpacity: 0.75,
      borderOpacity: 0.15,
      sidebarWidth: 260,
    });
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Action Header with Dedicated Save Button */}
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
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`text-lg font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Theme & Appearance System
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                Manage glassmorphic color palettes, Lite & Dark themes, backdrop blurs, and container styling.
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
              <span>Reset Appearance</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
            >
              {saveToast ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
              <span>{saveToast ? 'Appearance Saved!' : 'Save Appearance Settings'}</span>
            </button>
          </div>
        </div>

        {/* Success Banner */}
        {saveToast && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-between text-xs font-semibold animate-fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>Theme appearance settings successfully updated and saved to WordPress options!</span>
            </div>
            <span className="text-[11px] font-mono text-emerald-300/80">update_option(modern_wp_admin_config)</span>
          </div>
        )}
      </div>

      {/* 1. Master Theme Activation Switch */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          theme.enabled
            ? isLight
              ? 'bg-white/95 border-violet-500/40 shadow-xl ring-1 ring-violet-500/20 text-slate-900'
              : 'bg-violet-950/40 border-violet-500/50 shadow-xl ring-1 ring-violet-500/30 text-white'
            : isLight
            ? 'bg-white/90 border-slate-200 shadow-md text-slate-800'
            : 'bg-slate-900/70 border-white/15 shadow-lg text-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <h3 className={`text-base font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Apply Modern Admin Theme to WordPress
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  theme.enabled
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : isLight
                    ? 'bg-slate-200 text-slate-700 border border-slate-300'
                    : 'bg-slate-700/50 text-slate-300 border border-slate-600/40'
                }`}
              >
                {theme.enabled ? 'Active on WP Admin' : 'Disabled (Zero Visual Changes)'}
              </span>
            </div>
            <p className={`text-xs max-w-2xl leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              When disabled, WordPress keeps its standard 100% native appearance. Enable this toggle to apply the modern
              glassmorphism UI, light/dark themes, and custom typography across your WordPress dashboard.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={!!theme.enabled}
              onChange={e => onUpdateTheme({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-14 h-7 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-violet-600 peer-checked:to-pink-600 shadow-inner"></div>
          </label>
        </div>
      </div>

      {/* 2. Light Mode vs Dark Mode Quick Switcher Card */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-inherit">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Theme Mode & Atmosphere
              </h3>
              <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Switch between crisp, high-contrast Lite themes or immersive Dark themes.
              </p>
            </div>
          </div>

          {/* Mode Toggle Pills */}
          <div
            className={`inline-flex p-1 rounded-xl border ${
              isLight ? 'bg-slate-100 border-slate-300' : 'bg-slate-800/80 border-white/10'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleThemeMode('light')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                isLight
                  ? 'bg-amber-400 text-slate-950 shadow-md ring-1 ring-amber-300'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-amber-900" />
              <span>☀️ Lite Themes (5 Presets)</span>
            </button>
            <button
              type="button"
              onClick={() => toggleThemeMode('dark')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                !isLight
                  ? 'bg-violet-600 text-white shadow-md ring-1 ring-violet-400'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>🌙 Dark Themes (7 Presets)</span>
            </button>
          </div>
        </div>

        {/* Presets Filter Buttons */}
        <div className="flex items-center justify-between mt-6 mb-4">
          <div className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-950' : 'text-white'}`}>
            Select a Curated Color Preset ({Object.keys(GLASS_PRESETS).length} Total)
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setPresetCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                presetCategoryFilter === 'all'
                  ? isLight
                    ? 'bg-slate-900 text-white'
                    : 'bg-white/20 text-white'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({Object.keys(GLASS_PRESETS).length})
            </button>
            <button
              type="button"
              onClick={() => setPresetCategoryFilter('light')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                presetCategoryFilter === 'light'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Lite ({lightPresets.length})
            </button>
            <button
              type="button"
              onClick={() => setPresetCategoryFilter('dark')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                presetCategoryFilter === 'dark'
                  ? 'bg-violet-600 text-white font-bold shadow-sm'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Dark ({darkPresets.length})
            </button>
          </div>
        </div>

        {/* Presets Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {Object.entries(GLASS_PRESETS)
            .filter(([, p]) => presetCategoryFilter === 'all' || p.category === presetCategoryFilter)
            .map(([key, p]) => {
              const isSelected = theme.preset === key;
              const isPresetLight = p.category === 'light';
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => selectPreset(key as GlassPreset)}
                  className={`p-3 rounded-xl border text-left transition-all duration-200 relative overflow-hidden group ${
                    isSelected
                      ? isLight
                        ? 'border-violet-600 bg-violet-50/80 shadow-md ring-2 ring-violet-500/40'
                        : 'border-violet-400 bg-white/10 shadow-lg ring-2 ring-violet-500/40'
                      : isLight
                      ? 'border-slate-300 bg-slate-50 hover:bg-white hover:border-slate-400 shadow-sm'
                      : 'border-white/10 bg-slate-800/50 hover:bg-slate-800/90 hover:border-white/25'
                  }`}
                >
                  <div className={`h-8 rounded-lg bg-gradient-to-r ${p.gradient} mb-2.5 shadow-sm flex items-center justify-end px-2`}>
                    <span
                      className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded shadow-sm ${
                        isPresetLight
                          ? 'bg-white text-slate-900 border border-slate-300'
                          : 'bg-black/70 text-white'
                      }`}
                    >
                      {p.category}
                    </span>
                  </div>
                  <div className={`text-xs font-bold truncate leading-snug ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    {p.name}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: p.primary }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: p.accent }}
                    />
                    <span className={`text-[10px] font-mono truncate ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      {p.primary}
                    </span>
                  </div>

                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-violet-600 text-white flex items-center justify-center shadow-sm">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* 3. Glassmorphic Sliders & Color Customization */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-base font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
              Fine-Tuning Controls & Color Overrides
            </h3>
            <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Adjust glass backdrop blur, container opacity, sidebar width, and exact brand colors.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Primary Color Picker */}
          <div
            className={`space-y-2 p-4 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Primary Brand Color
              </label>
              <span className={`text-[11px] font-mono font-bold ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
                {theme.primaryColor}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={theme.primaryColor}
                onChange={e => onUpdateTheme({ primaryColor: e.target.value })}
                className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 p-0"
              />
              <input
                type="text"
                value={theme.primaryColor}
                onChange={e => onUpdateTheme({ primaryColor: e.target.value })}
                className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold uppercase ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                    : 'bg-slate-950/80 border-white/20 text-white focus:border-violet-400'
                }`}
              />
            </div>
            <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              Used for active menu pills, primary submit buttons, and focus halos.
            </p>
          </div>

          {/* Accent Color Picker */}
          <div
            className={`space-y-2 p-4 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Secondary Accent Color
              </label>
              <span className={`text-[11px] font-mono font-bold ${isLight ? 'text-pink-700' : 'text-pink-300'}`}>
                {theme.accentColor}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={theme.accentColor}
                onChange={e => onUpdateTheme({ accentColor: e.target.value })}
                className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 p-0"
              />
              <input
                type="text"
                value={theme.accentColor}
                onChange={e => onUpdateTheme({ accentColor: e.target.value })}
                className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold uppercase ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                    : 'bg-slate-950/80 border-white/20 text-white focus:border-violet-400'
                }`}
              />
            </div>
            <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              Used for gradient stops, notification badges, and highlight borders.
            </p>
          </div>

          {/* Glass Blur Slider */}
          <div
            className={`space-y-2 p-4 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Backdrop Blur Intensity
              </label>
              <span className={`text-xs font-bold font-mono ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
                {theme.glassBlur}px
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="30"
              value={theme.glassBlur}
              onChange={e => onUpdateTheme({ glassBlur: Number(e.target.value) })}
              className="w-full accent-violet-600 cursor-pointer"
            />
            <div className={`flex justify-between text-[10px] font-medium ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              <span>0px (Crisp Flat)</span>
              <span>14px (Recommended)</span>
              <span>30px (Heavy Frosted)</span>
            </div>
          </div>

          {/* Glass Opacity Slider */}
          <div
            className={`space-y-2 p-4 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Panel Surface Opacity
              </label>
              <span className={`text-xs font-bold font-mono ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
                {Math.round(theme.glassOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.2"
              max="1"
              step="0.05"
              value={theme.glassOpacity}
              onChange={e => onUpdateTheme({ glassOpacity: Number(e.target.value) })}
              className="w-full accent-violet-600 cursor-pointer"
            />
            <div className={`flex justify-between text-[10px] font-medium ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              <span>20% (Ultra Sheer)</span>
              <span>75% (Balanced)</span>
              <span>100% (Solid)</span>
            </div>
          </div>

          {/* Sidebar Width Slider */}
          <div
            className={`space-y-2 p-4 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Admin Sidebar Menu Width
              </label>
              <span className={`text-xs font-bold font-mono ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
                {theme.sidebarWidth}px
              </span>
            </div>
            <input
              type="range"
              min="200"
              max="360"
              value={theme.sidebarWidth}
              onChange={e => onUpdateTheme({ sidebarWidth: Number(e.target.value) })}
              className="w-full accent-violet-600 cursor-pointer"
            />
            <div className={`flex justify-between text-[10px] font-medium ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              <span>200px (Compact)</span>
              <span>260px (Standard)</span>
              <span>360px (Expanded)</span>
            </div>
          </div>

          {/* Admin Logo & Brand Placement */}
          <div
            className={`space-y-3 p-4 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center gap-2">
              <Image className={`w-4 h-4 ${isLight ? 'text-pink-600' : 'text-pink-300'}`} />
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Admin Logo & Brand Placement
              </label>
            </div>
            <input
              type="text"
              value={theme.adminLogoUrl}
              onChange={e => onUpdateTheme({ adminLogoUrl: e.target.value })}
              placeholder="https://yoursite.com/logo.svg"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none focus:border-violet-500 ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  : 'bg-slate-900/80 border-white/15 text-white placeholder:text-slate-500'
              }`}
            />
            <div>
              <label className={`text-[11px] font-bold mb-1.5 block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                Logo Display Placement
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'menu-top', label: 'Top of Menu' },
                  { id: 'admin-bar', label: 'Admin Bar' },
                  { id: 'both', label: 'Both' },
                ].map(pos => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onUpdateTheme({ adminLogoPosition: pos.id as ThemeSettings['adminLogoPosition'] })}
                    className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition-all ${
                      theme.adminLogoPosition === pos.id
                        ? 'bg-violet-600/40 border-violet-400 text-violet-700 dark:text-white shadow-sm'
                        : isLight
                        ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-white hover:text-slate-950'
                        : 'bg-slate-800/60 border-white/10 text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>
            <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              SVG or transparent PNG recommended for crisp display on both light and dark themes.
            </p>
          </div>

          {/* Border Glow Toggle */}
          <div
            className={`space-y-2 p-4 rounded-xl border ${
              isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-800/60 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Vibrant Glow Accents
              </label>
              <input
                type="checkbox"
                checked={theme.enableVibrantGlows}
                onChange={e => onUpdateTheme({ enableVibrantGlows: e.target.checked })}
                className="w-4 h-4 rounded accent-violet-600"
              />
            </div>
            <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              Renders subtle neon radial reflections behind active buttons and container card headers.
            </p>
          </div>
        </div>

        {/* Live Visual Sandbox Card */}
        <div className="mt-6 pt-6 border-t border-inherit">
          <div className={`text-xs font-bold uppercase tracking-wider mb-3 ${isLight ? 'text-slate-950' : 'text-white'}`}>
            Live Glassmorphism Component Sandbox
          </div>
          <div
            className={`p-5 rounded-xl border transition-all ${
              isLight
                ? 'bg-white/95 border-slate-300 shadow-sm text-slate-900'
                : 'bg-slate-950/80 border-white/20 shadow-xl text-white'
            }`}
            style={{
              backdropFilter: `blur(${theme.glassBlur}px)`,
              WebkitBackdropFilter: `blur(${theme.glassBlur}px)`,
            }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-white font-bold text-xs shadow-md transition-all"
                style={{
                  background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.accentColor})`,
                  boxShadow: `0 4px 14px ${theme.primaryColor}55`,
                }}
              >
                Primary Button
              </button>

              <button
                type="button"
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-900 hover:bg-slate-200'
                    : 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                }`}
              >
                Secondary Glass
              </button>

              <div
                className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border"
                style={{
                  backgroundColor: `${theme.primaryColor}22`,
                  borderColor: `${theme.primaryColor}55`,
                  color: theme.primaryColor,
                }}
              >
                Badge Tag
              </div>

              <span className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Selected: <strong>{currentPreset.name}</strong> ({theme.mode.toUpperCase()})
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Save Action */}
        <div className="mt-6 pt-4 border-t border-inherit flex items-center justify-between">
          <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
            Changes take effect in live preview immediately and export with the plugin zip.
          </p>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all"
          >
            {saveToast ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            <span>{saveToast ? 'Appearance Saved!' : 'Save Appearance Settings'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
