import React, { useState, useEffect } from 'react';
import { PluginConfig } from './types';
import { INITIAL_CONFIG, GLASS_PRESETS } from './data/initialConfig';
import { DEMO_CONFIG } from './data/demoConfig';
import { WpAdminLayout } from './components/WpAdminLayout';

const STORAGE_KEY = 'mwp_admin_studio_config_v2_9_2';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const mergeDeep = <T,>(base: T, override: unknown): T => {
  if (!isPlainObject(override)) return base;
  if (!isPlainObject(base)) return override as T;
  const merged: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const baseValue = merged[key];
    const overrideValue = (override as Record<string, unknown>)[key];
    merged[key] = isPlainObject(baseValue) && isPlainObject(overrideValue)
      ? mergeDeep(baseValue, overrideValue)
      : overrideValue;
  }
  return merged as T;
};

const looksLikeShippedSafeDefaults = (cfg: any): boolean =>
  !!cfg &&
  Array.isArray(cfg.postTypes) && cfg.postTypes.length === 0 &&
  Array.isArray(cfg.taxonomies) && cfg.taxonomies.length === 0 &&
  Array.isArray(cfg.snippets) && cfg.snippets.length === 0 &&
  Array.isArray(cfg.redirects) && cfg.redirects.length === 0 &&
  !cfg.customAdminCss &&
  !cfg.customHeadCode;

export default function App() {
  const [config, setConfig] = useState<PluginConfig>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem('mwp_admin_studio_config_v2_9') ||
        localStorage.getItem('mwp_admin_studio_config_v2_8');
      if (saved) {
        const parsed = JSON.parse(saved);
        // An old draft that only holds the previously shipped empty defaults is
        // not a real custom setup - show the showcase instead of a blank studio.
        if (looksLikeShippedSafeDefaults(parsed)) {
          return DEMO_CONFIG;
        }
        const rawBarItems = Array.isArray(parsed.customBarItems) ? parsed.customBarItems : [];
        const cleanedBarItems = rawBarItems.filter(
          (item: any) =>
            !['clear-cache', 'purge-cache', 'quick-staging', 'staging-sync', 'analytics-portal', 'telemetry'].includes(item.id)
        );
        const merged = mergeDeep(INITIAL_CONFIG, parsed);
        const legacyLogoUrl =
          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80';
        return {
          ...merged,
          customBarItems: cleanedBarItems,
          theme: {
            ...merged.theme,
            hideHowdyGreeting: (parsed.theme || {}).hideHowdyGreeting ?? true,
            adminLogoUrl: merged.theme.adminLogoUrl === legacyLogoUrl ? '' : merged.theme.adminLogoUrl,
          },
        };
      }
    } catch {
      // Fallback
    }
    // Fresh/unsaved state opens with the demo showcase; the shipped
    // INITIAL_CONFIG stays empty and safe for the generated plugin.
    return DEMO_CONFIG;
  });

  const isLight = config.theme.mode === 'light';
  const currentPreset = GLASS_PRESETS[config.theme.preset] || GLASS_PRESETS['cyber-violet'];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }, [config]);

  // Synchronize document body and html background color to match active theme mode
  useEffect(() => {
    const canvasBg = isLight
      ? (currentPreset.canvasBg || '#f8fafc')
      : (currentPreset.canvasBg || '#090d16');

    document.body.style.backgroundColor = canvasBg;
    document.documentElement.style.backgroundColor = canvasBg;

    if (isLight) {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, [isLight, currentPreset.canvasBg]);

  const handleUpdateConfig = (updated: Partial<PluginConfig>) => {
    setConfig(prev => {
      const next = { ...prev, ...updated };
      if (updated.theme) {
        next.theme = { ...prev.theme, ...updated.theme };
      }
      return next;
    });
  };

  return (
    <div
      className="w-full min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: isLight
          ? (currentPreset.canvasBg || '#f8fafc')
          : (currentPreset.canvasBg || '#090d16'),
      }}
    >
      <WpAdminLayout config={config} onUpdateConfig={handleUpdateConfig} />
    </div>
  );
}
