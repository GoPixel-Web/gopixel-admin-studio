import React, { useState } from 'react';
import { PluginConfig, GlassPreset } from '../types';
import { GLASS_PRESETS } from '../data/initialConfig';
import { APP_VERSION } from '../version';
import { NoticesDrawer } from './NoticesDrawer';
import { PluginExportModal } from './modules/PluginExportModal';
import { ThemeAppearanceModule } from './modules/ThemeAppearanceModule';
import { AdminBarCleanupModule } from './modules/AdminBarCleanupModule';
import { MenuVisibilityModule } from './modules/MenuVisibilityModule';
import { AdminFooterModule } from './modules/AdminFooterModule';
import { WhiteLabelModule } from './modules/WhiteLabelModule';
import { CptFieldsModule } from './modules/CptFieldsModule';
import { SecurityLoginModule } from './modules/SecurityLoginModule';
import { OptimizerDisableModule } from './modules/OptimizerDisableModule';
import { CodeSnippetsModule } from './modules/CodeSnippetsModule';
import { MaintenanceRedirectsModule } from './modules/MaintenanceRedirectsModule';
import { UtilitiesDuplicatorModule } from './modules/UtilitiesDuplicatorModule';
import { LoginCustomizerModule } from './modules/LoginCustomizerModule';
import { CachingModule } from './modules/CachingModule';
import {
  LayoutDashboard,
  Sparkles,
  Sliders,
  Footprints,
  KeyRound,
  Database,
  Shield,
  Zap,
  Code2,
  AlertOctagon,
  Wrench,
  Gauge,
  Home,
  Download,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  AlertTriangle,
  Server,
  Layers,
  FileText,
  ExternalLink,
  ChevronRight,
  Search,
  PlusCircle,
  BarChart3,
  HardDrive,
  Sun,
  Moon,
  Check,
  EyeOff,
  Tag,
  Rocket,
} from 'lucide-react';

interface WpAdminLayoutProps {
  config: PluginConfig;
  onUpdateConfig: (updated: Partial<PluginConfig>) => void;
}

export type ActiveStudioSection =
  | 'dashboard'
  | 'theme-appearance'
  | 'admin-bar'
  | 'menu-visibility'
  | 'admin-footer'
  | 'white-label'
  | 'login-customizer'
  | 'cpt-fields'
  | 'security-login'
  | 'optimizer'
  | 'caching'
  | 'code-snippets'
  | 'maintenance-redirects'
  | 'utilities';

export const WpAdminLayout: React.FC<WpAdminLayoutProps> = ({ config, onUpdateConfig }) => {
  const [activeSection, setActiveSection] = useState<ActiveStudioSection>('dashboard');
  const [isNoticesOpen, setIsNoticesOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const preset = GLASS_PRESETS[config.theme.preset] || GLASS_PRESETS['cyber-violet'];
  const isLight = config.theme.mode === 'light';

  const optimizerTweakCount = Object.entries(config.optimizer).filter(
    ([key, value]) => key.startsWith('disable') && value === true
  ).length;

  // Sub-updaters
  const updateTheme = (updated: Partial<typeof config.theme>) => {
    onUpdateConfig({ theme: { ...config.theme, ...updated } });
  };

  const navMenuItems = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'theme-appearance', label: 'Theme & Appearance', icon: Sparkles },
    { id: 'admin-bar', label: 'Admin Bar & Shortcuts', icon: Sliders },
    { id: 'menu-visibility', label: 'Admin Menu Visibility', icon: EyeOff, badge: config.menuRules?.length ? `${config.menuRules.length} RULES` : undefined },
    { id: 'admin-footer', label: 'Custom Admin Footer', icon: Footprints },
    { id: 'white-label', label: 'White Label', icon: Tag, badge: config.whiteLabel?.enabled ? 'ON' : undefined },
    { id: 'login-customizer', label: 'Login Customizer', icon: KeyRound, badge: 'NEW' },
    { id: 'cpt-fields', label: 'Custom Content & Fields', icon: Database, badge: `${config.postTypes.length} CPT` },
    { id: 'security-login', label: 'Security & Login Suite', icon: Shield },
    { id: 'optimizer', label: 'Optimizer & Bloat Cleaner', icon: Zap },
    { id: 'caching', label: 'Caching & Acceleration', icon: Gauge, badge: config.caching?.enablePageCache ? 'FAST' : undefined },
    { id: 'code-snippets', label: 'Code Snippets & CSS', icon: Code2 },
    { id: 'maintenance-redirects', label: 'Maintenance & Redirects', icon: AlertOctagon, badge: config.maintenance.enabled ? 'ACTIVE' : undefined },
    { id: 'utilities', label: 'Utilities & Duplicator', icon: Wrench },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col selection:bg-violet-500 selection:text-white transition-colors duration-300 ${
        isLight ? 'text-slate-900 bg-slate-50' : 'text-slate-100 bg-[#090d16]'
      }`}
      style={{
        backgroundColor: isLight ? (preset.canvasBg || '#f8fafc') : (preset.canvasBg || '#090d16'),
        backgroundImage: isLight
          ? `radial-gradient(circle at 10% 20%, ${config.theme.primaryColor}12 0%, transparent 45%), radial-gradient(circle at 90% 80%, ${config.theme.accentColor}08 0%, transparent 50%)`
          : `radial-gradient(circle at 10% 20%, ${config.theme.primaryColor}20 0%, transparent 45%), radial-gradient(circle at 90% 80%, ${config.theme.accentColor}15 0%, transparent 50%)`,
      }}
    >
      {/* 1. Ultra Modern WordPress Admin Bar */}
      <header
        className={`h-12 sticky top-0 z-40 flex items-center justify-between px-4 text-xs select-none backdrop-blur-xl transition-all ${
          isLight
            ? 'border-b border-slate-300 shadow-sm text-slate-900'
            : 'border-b border-white/10 shadow-lg text-slate-100'
        }`}
        style={{
          backgroundColor: isLight ? '#ffffff' : 'rgba(11, 16, 28, 0.88)',
          boxShadow: isLight ? '0 1px 12px rgba(0,0,0,0.08)' : `0 4px 20px ${preset.glow}`,
        }}
      >
        {/* Left Side of Admin Bar */}
        <div className="flex items-center gap-3">
          {/* Collapse sidebar toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`p-1.5 rounded-lg transition-colors ${
              isLight
                ? 'text-slate-900 hover:text-black hover:bg-slate-200 font-medium'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
            title="Toggle Admin Menu"
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          {/* WordPress Logo (toggleable) */}
          {!config.theme.hideWpLogo && (
            <div className={`flex items-center gap-2 pr-2 border-r ${isLight ? 'border-slate-300' : 'border-white/10'}`}>
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center font-extrabold text-white text-[11px] shadow-sm"
                style={{ backgroundColor: config.theme.primaryColor }}
              >
                W
              </div>
              <span className={`font-bold tracking-tight hidden sm:inline ${isLight ? 'text-slate-950' : 'text-white'}`}>
                WordPress Admin
              </span>
              <span
                className={`hidden xl:inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono font-bold ${
                  isLight
                    ? 'bg-violet-100 text-violet-900 border border-violet-300'
                    : 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                }`}
                title={`GoPixel WP Admin Studio Engine v${APP_VERSION}`}
              >
                v{APP_VERSION}
              </span>
            </div>
          )}

          {/* Admin Bar Brand Logo if placement is admin-bar or both */}
          {(config.theme.adminLogoPosition === 'admin-bar' || config.theme.adminLogoPosition === 'both') &&
            config.theme.adminLogoUrl && (
              <img
                src={config.theme.adminLogoUrl}
                alt="Brand Logo"
                className="h-6 w-auto max-w-[100px] object-contain rounded"
              />
            )}

          {/* Maintenance Mode Warning in Admin Bar (positioned BEFORE Website Link) */}
          {config.maintenance.enabled && (
            <button
              onClick={() => setActiveSection('maintenance-redirects')}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold shadow-md transition-all cursor-pointer animate-pulse"
              title="Maintenance Mode is ACTIVE! Public visitors see maintenance page. Click to manage."
            >
              <AlertOctagon className="w-3.5 h-3.5 text-amber-300 fill-amber-300/20 shrink-0" />
              <span className="text-white px-1 py-0.2 text-[10px] tracking-wider uppercase font-extrabold">
                Maintenance Mode Active
              </span>
            </button>
          )}

          {/* WordPress Website Link (Visit Site) */}
          <a
            href="/"
            onClick={(e) => e.preventDefault()}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors border ${
              isLight
                ? 'text-slate-800 hover:text-slate-950 hover:bg-slate-200/80 border-slate-300/80'
                : 'text-slate-200 hover:text-white hover:bg-white/10 border-white/10'
            }`}
            title="My WordPress Site — Visit Website Link"
          >
            <Home className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-semibold">My Website</span>
            <ExternalLink className="w-2.5 h-2.5 opacity-60 ml-0.5" />
          </a>

          {/* Purge Cache Shortcut in Admin Bar */}
          {config.caching?.showPurgeInAdminBar && (
            <button
              onClick={() => setActiveSection('caching')}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                isLight
                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 shadow-sm'
                  : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
              title="Caching Suite Active — Click to manage or flush cache"
            >
              <Gauge className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-bold">Purge Cache</span>
            </button>
          )}

          {/* Search Engines Visibility Status Badge */}
          {config.utilities.searchEnginesWarning && (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-[11px] font-bold">
              <AlertTriangle className="w-3 h-3" />
              <span>Search Engines Discouraged</span>
            </div>
          )}

          {/* Custom Admin Bar Items (filtered to exclude demo options) */}
          {config.customBarItems && config.customBarItems.length > 0 && (
            <div className="hidden lg:flex items-center gap-2">
              {config.customBarItems
                .filter(item => {
                  const titleLower = (item.title || '').toLowerCase();
                  const idLower = (item.id || '').toLowerCase();
                  return !(
                    titleLower.includes('purge') ||
                    titleLower.includes('fast cache') ||
                    titleLower.includes('staging sync') ||
                    titleLower.includes('live telemetry') ||
                    titleLower.includes('telemetry') ||
                    ['clear-cache', 'purge-cache', 'quick-staging', 'staging-sync', 'analytics-portal', 'telemetry', 'purge_fast_cache', 'staging_sync', 'live_telemetry'].includes(idLower)
                  );
                })
                .map(item => (
                  <a
                    key={item.id}
                    href={item.url}
                    target={item.targetBlank ? '_blank' : undefined}
                    rel="noreferrer"
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      isLight
                        ? 'text-slate-900 hover:text-black hover:bg-slate-200'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {item.title}
                  </a>
                ))}
            </div>
          )}
        </div>

        {/* Right Side of Admin Bar */}
        <div className="flex items-center gap-2.5">
          {/* Quick 1-Click Dual Lite / Dark Segmented Switcher */}
          <div
            className={`flex items-center p-1 rounded-xl border text-xs font-bold transition-all shadow-sm ${
              isLight ? 'bg-slate-100/95 border-slate-300' : 'bg-slate-900/90 border-white/20'
            }`}
          >
            <button
              onClick={() => {
                const targetPreset = 'porcelain-clean';
                const p = GLASS_PRESETS[targetPreset];
                updateTheme({
                  enabled: true,
                  mode: 'light',
                  preset: targetPreset,
                  primaryColor: p.primary,
                  accentColor: p.accent,
                });
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
                isLight
                  ? 'bg-amber-400 text-slate-950 font-extrabold shadow'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Switch to Lite Glass Theme"
            >
              <Sun className="w-3.5 h-3.5 text-amber-900" />
              <span>Lite</span>
            </button>
            <button
              onClick={() => {
                const targetPreset = 'cyber-violet';
                const p = GLASS_PRESETS[targetPreset];
                updateTheme({
                  enabled: true,
                  mode: 'dark',
                  preset: targetPreset,
                  primaryColor: p.primary,
                  accentColor: p.accent,
                });
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
                !isLight
                  ? 'bg-violet-600 text-white font-extrabold shadow'
                  : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200'
              }`}
              title="Switch to Dark Glass Theme"
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>

          {/* Theme Activation Status Quick Toggle */}
          <button
            onClick={() => updateTheme({ enabled: !config.theme.enabled })}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              config.theme.enabled
                ? isLight
                  ? 'bg-violet-100 border-violet-300 text-violet-900 hover:bg-violet-200'
                  : 'bg-violet-600/30 border-violet-500/50 text-violet-200 hover:bg-violet-600/40'
                : isLight
                ? 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-900'
                : 'bg-slate-800/80 border-white/10 text-slate-200 hover:text-white hover:bg-slate-700/80'
            }`}
            title={config.theme.enabled ? "Theme Active - Click to revert to native WP styling" : "Theme Disabled (Native WP) - Click to activate"}
          >
            <span className={`w-2 h-2 rounded-full ${config.theme.enabled ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-400'}`} />
            <span className="hidden md:inline">
              {config.theme.enabled ? (isLight ? 'Theme: Active' : 'Theme: Active') : 'Theme: Native WP'}
            </span>
          </button>

          {/* Free Dummy Site (TasteWP) */}
          <a
            href="https://tastewp.com/r/0Ju0wOa5"
            target="_blank"
            rel="noreferrer"
            title="Try it out on your free dummy site: Click here => https://tastewp.com"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Try Free Dummy Site</span>
          </a>

          {/* Export WordPress Plugin ZIP button */}
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Plugin (.zip)</span>
          </button>

          {/* Dedicated Notices Drawer Bell */}
          <button
            onClick={() => setIsNoticesOpen(true)}
            className={`relative p-1.5 rounded-xl border transition-all ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                : 'bg-slate-800/80 hover:bg-slate-750 border-white/10 text-slate-300 hover:text-white'
            }`}
            title="Open Admin Notices Drawer"
          >
            <Bell className="w-4 h-4" />
            <span
              className={`absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-bold text-white flex items-center justify-center shadow-md ${
                config.maintenance.enabled ? 'bg-red-600 animate-pulse' : 'animate-bounce'
              }`}
              style={{ backgroundColor: config.maintenance.enabled ? '#dc2626' : config.theme.primaryColor }}
            >
              {3 + (config.maintenance.enabled ? 1 : 0)}
            </span>
          </button>

          {/* Howdy User greeting */}
          <div className={`flex items-center gap-2 pl-2 border-l ${isLight ? 'border-slate-300' : 'border-white/10'}`}>
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">
              A
            </div>
            <span className={`hidden sm:inline font-semibold ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>
              {!config.theme.hideHowdyGreeting && 'Howdy, '}
              <strong className={isLight ? 'text-slate-950 font-bold' : 'text-white'}>Admin</strong>
            </span>
          </div>
        </div>
      </header>

      {/* 2. Main Work Area: Collapsible Sidebar + Dynamic Studio Canvas */}
      <div className="flex-1 flex overflow-hidden">
        {/* Modern Glass Sidebar (Custom Width up to 300px!) */}
        <aside
          className={`shrink-0 transition-all duration-300 flex flex-col justify-between select-none z-20 backdrop-blur-2xl ${
            isLight ? 'border-r border-slate-200/80' : 'border-r border-white/10'
          }`}
          style={{
            width: isCollapsed ? 68 : config.theme.sidebarWidth,
            backgroundColor: isLight ? (preset.glassBg || 'rgba(255, 255, 255, 0.95)') : (preset.glassBg || 'rgba(15, 23, 42, 0.85)'),
          }}
        >
          {/* Logo on Top of Admin Menu if configured */}
          {(config.theme.adminLogoPosition === 'menu-top' || config.theme.adminLogoPosition === 'both') &&
            config.theme.adminLogoUrl &&
            !isCollapsed && (
              <div className={`p-4 border-b flex items-center gap-3 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
                <img
                  src={config.theme.adminLogoUrl}
                  alt="Admin Logo"
                  className="w-8 h-8 rounded-lg object-cover shadow-sm"
                />
                <div className="truncate">
                  <div className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>Enterprise Admin</div>
                  <div className={`text-[10px] truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>WordPress 6.7 Studio</div>
                </div>
              </div>
            )}

          {/* Sidebar Menu Items */}
          <div className="py-3 px-2 space-y-1.5 flex-1 overflow-y-auto">
            {navMenuItems.map(item => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id as ActiveStudioSection)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 group relative ${
                    isActive
                      ? 'text-white shadow-lg'
                      : isLight
                      ? 'text-slate-900 hover:text-black hover:bg-slate-200/80 font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                  style={{
                    background: isActive
                      ? `linear-gradient(135deg, ${config.theme.primaryColor} 0%, ${config.theme.accentColor} 100%)`
                      : undefined,
                    boxShadow: isActive ? `0 4px 14px ${preset.glow}` : undefined,
                  }}
                  title={item.label}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : isLight ? 'text-slate-800 group-hover:text-black stroke-[2.2]' : 'text-slate-300 group-hover:text-white'}`} />
                  {!isCollapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                  {!isCollapsed && item.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        item.badge === 'ACTIVE'
                          ? 'bg-amber-500 text-slate-950 animate-pulse'
                          : isActive
                          ? 'bg-white/25 text-white'
                          : isLight
                          ? 'bg-slate-200 text-slate-900 border border-slate-300'
                          : 'bg-white/15 text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Sidebar Footer Info */}
          {!isCollapsed && (
            <div className={`p-4 border-t ${isLight ? 'border-slate-200 bg-slate-100/60 text-slate-600' : 'border-white/10 bg-black/20 text-slate-400'}`}>
              <div className="flex items-center justify-between text-[11px]">
                <span>Menu Width:</span>
                <span className="font-mono text-violet-500 dark:text-violet-300 font-bold">{config.theme.sidebarWidth}px</span>
              </div>
              <div className="flex items-center justify-between text-[11px] mt-1">
                <span>Glass Blur:</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-300 font-bold">{config.theme.glassBlur}px</span>
              </div>
            </div>
          )}
        </aside>

        {/* Studio Content View (scrollable column + WP-style footer) */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <main className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-7xl mx-auto w-full">
          {/* Persistent Maintenance Mode Alert Banner if active */}
          {config.maintenance.enabled && (
            <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-red-400/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
                  <AlertOctagon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 font-extrabold text-sm uppercase tracking-wider">
                    <span>Maintenance Mode is Activated</span>
                    <span className="bg-white text-red-700 text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">HTTP 503</span>
                  </div>
                  <p className="text-xs text-white/90 mt-0.5">
                    Public visitors receive HTTP 503 Service Unavailable. Only logged-in administrators can access the website.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setActiveSection('maintenance-redirects')}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all border border-white/25"
                >
                  Maintenance Settings
                </button>
                <button
                  onClick={() => {
                    onUpdateConfig({
                      maintenance: { ...config.maintenance, enabled: false }
                    });
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-red-700 hover:bg-red-50 text-xs font-black shadow transition-all cursor-pointer"
                >
                  Deactivate Now
                </button>
              </div>
            </div>
          )}

          {/* Breadcrumb Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className={`flex items-center gap-2 text-xs mb-1 ${isLight ? 'text-slate-500' : 'text-slate-300'}`}>
                <span>Modern WP Admin</span>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-violet-600 dark:text-violet-400 capitalize font-semibold">
                  {navMenuItems.find(m => m.id === activeSection)?.label}
                </span>
              </div>
              <h1 className={`text-2xl font-extrabold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {navMenuItems.find(m => m.id === activeSection)?.label}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsExportModalOpen(true)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold shadow-md transition-all ${
                  isLight
                    ? 'bg-white hover:bg-slate-100 border border-slate-300 text-slate-800'
                    : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white'
                }`}
              >
                <FileText className="w-4 h-4 text-violet-400" />
                <span>View Generated Plugin PHP</span>
              </button>
            </div>
          </div>

          {/* 1. Dashboard Overview */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              {/* Glass Hero Welcome Banner */}
              <div
                className={`p-8 rounded-3xl border shadow-xl relative overflow-hidden backdrop-blur-2xl transition-all ${
                  isLight
                    ? 'border-slate-200/90 text-slate-900 bg-white/90'
                    : 'border-white/15 text-white bg-slate-900/85'
                }`}
                style={{
                  background: isLight
                    ? `linear-gradient(135deg, ${config.theme.primaryColor}14 0%, rgba(255, 255, 255, 0.95) 60%)`
                    : `linear-gradient(135deg, ${config.theme.primaryColor}25 0%, rgba(15, 23, 42, 0.85) 60%)`,
                }}
              >
                <div className="relative z-10 max-w-2xl space-y-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                      isLight
                        ? 'bg-violet-100 border-violet-300 text-violet-800'
                        : 'bg-violet-500/20 border-violet-500/30 text-violet-300'
                    }`}
                  >
                    WordPress 6.x Next-Gen Engine v{APP_VERSION}
                  </span>
                  <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    Welcome to GoPixel WP Admin Studio &amp; Toolkit
                  </h2>
                  <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                    A comprehensive WordPress redesign suite combining glassmorphic visuals, Lite and Dark themes, custom post types & fields (ACF Pro alternative), login hardening, code snippets manager, and bloat cleaner.
                  </p>
                  <a
                    href="https://tastewp.com/r/0Ju0wOa5"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all border ${
                      isLight
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 hover:bg-emerald-100'
                        : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                    }`}
                  >
                    <Rocket className="w-4 h-4" />
                    <span>🚀 Try it out on your free dummy site: Click here =&gt; https://tastewp.com</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => setActiveSection('theme-appearance')}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg transition-all"
                    >
                      Theme & Appearance
                    </button>
                    <button
                      onClick={() => setActiveSection('admin-bar')}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg transition-all"
                    >
                      Admin Bar Cleanup
                    </button>
                    <button
                      onClick={() => setActiveSection('admin-footer')}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg transition-all"
                    >
                      Custom Admin Footer
                    </button>
                    <button
                      onClick={() => setIsExportModalOpen(true)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs shadow-lg transition-all"
                    >
                      Download Plugin (.zip)
                    </button>
                  </div>
                </div>
              </div>

              {/* Master Theme Activation Card - User Opt-In Notice */}
              <div
                className={`p-6 rounded-2xl border transition-all duration-300 ${
                  config.theme.enabled
                    ? isLight
                      ? 'bg-white/95 border-violet-500/50 shadow-md ring-1 ring-violet-500/20'
                      : 'bg-violet-950/40 border-violet-500/30 shadow-[0_0_20px_rgba(139,92,246,0.15)]'
                    : isLight
                    ? 'bg-white/90 border-slate-200 shadow-sm'
                    : 'bg-slate-900/70 border-white/10'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-3 h-3 rounded-full ${
                          config.theme.enabled
                            ? 'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse'
                            : 'bg-slate-400'
                        }`}
                      />
                      <h3 className={`text-base font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                        Visual Theme Status:{' '}
                        <span className={config.theme.enabled ? 'text-emerald-500 font-bold' : isLight ? 'text-slate-600' : 'text-slate-300'}>
                          {config.theme.enabled ? (isLight ? 'Lite Glass Theme Active' : 'Dark Glass Theme Active') : 'Native WordPress Look (Opt-In Dormant)'}
                        </span>
                      </h3>
                    </div>
                    <p className={`text-xs max-w-2xl leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      {config.theme.enabled
                        ? 'Custom glassmorphic effects, backdrop filters, sidebar styling, and palette colors are actively rendering across wp-admin.'
                        : 'No visual changes apply without your explicit confirmation. Your WordPress admin retains 100% native appearance until you toggle this switch.'}
                    </p>
                  </div>
                  <button
                    onClick={() => updateTheme({ enabled: !config.theme.enabled })}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 whitespace-nowrap shadow-lg ${
                      config.theme.enabled
                        ? isLight
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10'
                        : 'bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-95 text-white'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{config.theme.enabled ? 'Disable Theme (Revert to Native WP)' : 'Enable Modern Theme'}</span>
                  </button>
                </div>
              </div>

              {/* Theme Atmosphere & Quick Switcher Card */}
              <div
                className={`p-6 rounded-2xl border transition-all ${
                  isLight
                    ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
                    : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl border ${
                      isLight ? 'bg-amber-100/80 border-amber-300 text-amber-900' : 'bg-violet-600/20 border-violet-500/30 text-violet-300'
                    }`}>
                      {isLight ? <Sun className="w-5 h-5 text-amber-600" /> : <Moon className="w-5 h-5 text-violet-400" />}
                    </div>
                    <div>
                      <h3 className={`text-base font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                        Theme Atmosphere & Mode: <span className={isLight ? 'text-amber-700' : 'text-violet-400'}>{isLight ? '☀️ Lite Glass' : '🌙 Dark Glass'}</span>
                      </h3>
                      <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                        Choose between bright high-contrast Lite themes or immersive Dark neon glassmorphic themes.
                      </p>
                    </div>
                  </div>

                  {/* Mode Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const targetPreset = 'porcelain-clean';
                        const p = GLASS_PRESETS[targetPreset];
                        updateTheme({
                          enabled: true,
                          mode: 'light',
                          preset: targetPreset,
                          primaryColor: p.primary,
                          accentColor: p.accent,
                        });
                      }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                        isLight
                          ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-md ring-2 ring-amber-400/40'
                          : 'bg-slate-800 border-white/15 text-slate-200 hover:text-white hover:bg-slate-700'
                      }`}
                    >
                      <Sun className="w-4 h-4 text-amber-800" />
                      <span>☀️ Switch to Lite Mode</span>
                    </button>
                    <button
                      onClick={() => {
                        const targetPreset = 'cyber-violet';
                        const p = GLASS_PRESETS[targetPreset];
                        updateTheme({
                          enabled: true,
                          mode: 'dark',
                          preset: targetPreset,
                          primaryColor: p.primary,
                          accentColor: p.accent,
                        });
                      }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                        !isLight
                          ? 'bg-violet-600 text-white border-violet-500 shadow-md ring-2 ring-violet-500/40'
                          : 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950 hover:bg-slate-200'
                      }`}
                    >
                      <Moon className="w-4 h-4" />
                      <span>🌙 Switch to Dark Mode</span>
                    </button>
                  </div>
                </div>

                {/* Quick Presets Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 pt-2">
                  {(Object.keys(GLASS_PRESETS) as GlassPreset[])
                    .filter(key => isLight ? GLASS_PRESETS[key].category === 'light' : GLASS_PRESETS[key].category === 'dark')
                    .map(key => {
                      const p = GLASS_PRESETS[key];
                      const isSelected = config.theme.preset === key;
                      return (
                        <button
                          key={key}
                          onClick={() =>
                            updateTheme({
                              enabled: true,
                              preset: key,
                              primaryColor: p.primary,
                              accentColor: p.accent,
                            })
                          }
                          className={`p-2.5 rounded-xl border text-left transition-all text-xs flex flex-col justify-between gap-1.5 ${
                            isSelected
                              ? isLight
                                ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/30 font-bold'
                                : 'bg-violet-950/60 border-violet-500 ring-2 ring-violet-500/30 font-bold'
                              : isLight
                              ? 'bg-slate-50 border-slate-300 hover:bg-white text-slate-800'
                              : 'bg-slate-800/60 border-white/10 hover:bg-slate-800 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="truncate">{p.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: p.primary }} />
                            <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: p.accent }} />
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Status Metric Cards with High Contrast */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  className={`p-5 rounded-2xl border shadow-sm space-y-2 transition-all ${
                    isLight
                      ? 'bg-white/95 border-slate-200/90 text-slate-900'
                      : 'bg-slate-900/80 border-white/15 text-white'
                  }`}
                >
                  <div className={`flex items-center justify-between ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span className="text-xs font-bold">Custom Content Types</span>
                    <Database className="w-4 h-4 text-violet-500" />
                  </div>
                  <div className={`text-2xl font-black ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    {config.postTypes.length} CPTs
                  </div>
                  <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    {config.taxonomies.length} Taxonomies • {config.fieldGroups.length} Field Groups
                  </p>
                </div>

                <div
                  className={`p-5 rounded-2xl border shadow-sm space-y-2 transition-all ${
                    isLight
                      ? 'bg-white/95 border-slate-200/90 text-slate-900'
                      : 'bg-slate-900/80 border-white/15 text-white'
                  }`}
                >
                  <div className={`flex items-center justify-between ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span className="text-xs font-bold">Security Hardening</span>
                    <Shield className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-2xl font-black text-emerald-500">
                    {config.login.changeLoginUrl ? 'Cloaked' : 'Standard'}
                  </div>
                  <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Slug: /{config.login.loginSlug} • {config.security.limitLoginAttempts ? 'Brute Force Active' : 'Brute Force Off'}
                  </p>
                </div>

                <div
                  className={`p-5 rounded-2xl border shadow-sm space-y-2 transition-all ${
                    isLight
                      ? 'bg-white/95 border-slate-200/90 text-slate-900'
                      : 'bg-slate-900/80 border-white/15 text-white'
                  }`}
                >
                  <div className={`flex items-center justify-between ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span className="text-xs font-bold">Bloat Stripped</span>
                    <Zap className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className={`text-2xl font-black ${isLight ? 'text-amber-600' : 'text-amber-300'}`}>
                    {optimizerTweakCount} Subsystems
                  </div>
                  <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    {optimizerTweakCount > 0 ? 'Optimizer tweaks enabled' : 'Nothing disabled yet'}
                  </p>
                </div>

                <div
                  className={`p-5 rounded-2xl border shadow-sm space-y-2 transition-all ${
                    isLight
                      ? 'bg-white/95 border-slate-200/90 text-slate-900'
                      : 'bg-slate-900/80 border-white/15 text-white'
                  }`}
                >
                  <div className={`flex items-center justify-between ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span className="text-xs font-bold">Redirect Rules</span>
                    <BarChart3 className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div className={`text-2xl font-black ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`}>
                    {config.redirects.length} Rules
                  </div>
                  <p className={`text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    {config.redirects.filter(r => r.enabled).length} Active • {config.utilities.redirect404ToHome ? '404 Auto-Redirect' : '404s left as-is'}
                  </p>
                </div>
              </div>

              {/* At a Glance with System Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* System Summary Widget */}
                <div
                  className={`p-6 rounded-2xl border shadow-sm space-y-4 transition-all ${
                    isLight
                      ? 'bg-white/95 border-slate-200/90 text-slate-900'
                      : 'bg-slate-900/80 border-white/15 text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-blue-600/20 text-blue-500 border border-blue-500/30">
                      <Server className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className={`text-base font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                        System Summary & Engine Telemetry
                      </h3>
                      <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        Integrated into WordPress &ldquo;At a Glance&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-white/10'
                      }`}
                    >
                      <span className={isLight ? 'text-slate-700 font-semibold' : 'text-slate-300'}>
                        Web Server Software:
                      </span>
                      <span className={`font-mono font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                        Nginx 1.25 / Cloud Run
                      </span>
                    </div>
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-white/10'
                      }`}
                    >
                      <span className={isLight ? 'text-slate-700 font-semibold' : 'text-slate-300'}>
                        PHP Runtime:
                      </span>
                      <span className="font-mono font-bold text-emerald-500">8.3.6 (FPM)</span>
                    </div>
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-white/10'
                      }`}
                    >
                      <span className={isLight ? 'text-slate-700 font-semibold' : 'text-slate-300'}>
                        Database Engine:
                      </span>
                      <span className={`font-mono font-bold ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>
                        MariaDB 11.2 (InnoDB)
                      </span>
                    </div>
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-white/10'
                      }`}
                    >
                      <span className={isLight ? 'text-slate-700 font-semibold' : 'text-slate-300'}>
                        Server Ingress IP:
                      </span>
                      <span className={`font-mono font-bold ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
                        104.28.19.42
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Plugin Actions */}
                <div
                  className={`p-6 rounded-2xl border shadow-sm space-y-4 transition-all ${
                    isLight
                      ? 'bg-white/95 border-slate-200/90 text-slate-900'
                      : 'bg-slate-900/80 border-white/15 text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className={`text-base font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                        Quick Module Configurator
                      </h3>
                      <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        Dedicated panels with separate save buttons
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    {[
                      { title: 'Theme & Appearance', sec: 'theme-appearance', color: isLight ? 'text-violet-700' : 'text-violet-300' },
                      { title: 'Admin Bar Cleanup', sec: 'admin-bar', color: isLight ? 'text-blue-700' : 'text-blue-300' },
                      { title: 'Login Customizer', sec: 'login-customizer', color: isLight ? 'text-indigo-700' : 'text-indigo-300' },
                      { title: 'Custom Admin Footer', sec: 'admin-footer', color: isLight ? 'text-emerald-700' : 'text-emerald-300' },
                      { title: 'ACF Pro Alt (CPT)', sec: 'cpt-fields', color: isLight ? 'text-amber-700' : 'text-amber-300' },
                      { title: 'Secret Login URL', sec: 'security-login', color: isLight ? 'text-rose-700' : 'text-rose-300' },
                      { title: 'Bloat Cleaner Off', sec: 'optimizer', color: isLight ? 'text-pink-700' : 'text-pink-300' },
                      { title: 'Caching & Redis', sec: 'caching', color: isLight ? 'text-orange-700' : 'text-orange-300' },
                    ].map(item => (
                      <button
                        key={item.sec}
                        onClick={() => setActiveSection(item.sec as ActiveStudioSection)}
                        className={`p-3 rounded-xl border text-left transition-all group ${
                          isLight
                            ? 'bg-slate-50 hover:bg-white border-slate-200 hover:border-slate-300'
                            : 'bg-slate-800/40 hover:bg-slate-800/80 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className={`text-xs font-bold ${item.color} group-hover:underline`}>{item.title}</div>
                        <div className={`text-[10px] mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          Configure →
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Theme & Appearance Module */}
          {activeSection === 'theme-appearance' && (
            <ThemeAppearanceModule
              theme={config.theme}
              onUpdateTheme={updateTheme}
            />
          )}

          {/* 2b. Admin Bar & Shortcuts Module */}
          {activeSection === 'admin-bar' && (
            <AdminBarCleanupModule
              theme={config.theme}
              customBarItems={config.customBarItems}
              onUpdateTheme={updateTheme}
              onUpdateBarItems={items => onUpdateConfig({ customBarItems: items })}
            />
          )}

          {/* 2b-2. Admin Menu Visibility Module */}
          {activeSection === 'menu-visibility' && (
            <MenuVisibilityModule
              menuRules={config.menuRules || []}
              postTypes={config.postTypes}
              theme={config.theme}
              onUpdateMenuRules={rules => onUpdateConfig({ menuRules: rules })}
            />
          )}

          {/* 2c. Custom Admin Footer Module */}
          {activeSection === 'admin-footer' && (
            <AdminFooterModule
              theme={config.theme}
              onUpdateTheme={updateTheme}
            />
          )}

          {/* 2c-2. White Label Module */}
          {activeSection === 'white-label' && (
            <WhiteLabelModule
              whiteLabel={config.whiteLabel}
              theme={config.theme}
              onUpdateWhiteLabel={wl => onUpdateConfig({ whiteLabel: { ...config.whiteLabel, ...wl } })}
            />
          )}

          {/* 2d. Dedicated Login Page Customizer Module */}
          {activeSection === 'login-customizer' && (
            <LoginCustomizerModule
              login={config.login}
              theme={config.theme}
              onUpdateLogin={log => onUpdateConfig({ login: { ...config.login, ...log } })}
            />
          )}

          {/* 3. CPT & Fields Module */}
          {activeSection === 'cpt-fields' && (
            <CptFieldsModule
              postTypes={config.postTypes}
              taxonomies={config.taxonomies}
              fieldGroups={config.fieldGroups}
              optionsPages={config.optionsPages}
              onUpdatePostTypes={pts => onUpdateConfig({ postTypes: pts })}
              onUpdateTaxonomies={taxes => onUpdateConfig({ taxonomies: taxes })}
              onUpdateFieldGroups={fgs => onUpdateConfig({ fieldGroups: fgs })}
              onUpdateOptionsPages={opts => onUpdateConfig({ optionsPages: opts })}
            />
          )}

          {/* 4. Security & Login Module */}
          {activeSection === 'security-login' && (
            <SecurityLoginModule
              security={config.security}
              login={config.login}
              firewall={config.firewall}
              onUpdateSecurity={sec => onUpdateConfig({ security: { ...config.security, ...sec } })}
              onUpdateLogin={log => onUpdateConfig({ login: { ...config.login, ...log } })}
              onUpdateFirewall={fw => onUpdateConfig({ firewall: { ...config.firewall, ...fw } })}
              isLight={isLight}
            />
          )}

          {/* 5. Optimizer & Disable Components Module */}
          {activeSection === 'optimizer' && (
            <OptimizerDisableModule
              optimizer={config.optimizer}
              onUpdateOptimizer={opt => onUpdateConfig({ optimizer: { ...config.optimizer, ...opt } })}
            />
          )}

          {/* 5b. Caching & Acceleration Suite Module */}
          {activeSection === 'caching' && (
            <CachingModule
              caching={config.caching}
              onUpdateCaching={c => onUpdateConfig({ caching: { ...config.caching, ...c } })}
              isLight={isLight}
            />
          )}

          {/* 6. Code Snippets Module */}
          {activeSection === 'code-snippets' && (
            <CodeSnippetsModule
              snippets={config.snippets}
              customAdminCss={config.customAdminCss}
              customFrontendCss={config.customFrontendCss}
              customHeadCode={config.customHeadCode}
              customBodyCode={config.customBodyCode}
              customFooterCode={config.customFooterCode}
              customBodyClass={config.customBodyClass}
              adsTxt={config.adsTxt}
              appAdsTxt={config.appAdsTxt}
              robotsTxt={config.robotsTxt}
              onUpdateSnippets={snips => onUpdateConfig({ snippets: snips })}
              onUpdateCode={(key, val) => onUpdateConfig({ [key]: val })}
            />
          )}

          {/* 7. Maintenance & Redirects Module */}
          {activeSection === 'maintenance-redirects' && (
            <MaintenanceRedirectsModule
              maintenance={config.maintenance}
              redirects={config.redirects}
              utilities={config.utilities}
              onUpdateMaintenance={m => onUpdateConfig({ maintenance: { ...config.maintenance, ...m } })}
              onUpdateRedirects={reds => onUpdateConfig({ redirects: reds })}
              onUpdateUtilities={u => onUpdateConfig({ utilities: { ...config.utilities, ...u } })}
            />
          )}

          {/* 8. Utilities & Duplicator Module */}
          {activeSection === 'utilities' && (
            <UtilitiesDuplicatorModule
              utilities={config.utilities}
              onUpdateUtilities={u => onUpdateConfig({ utilities: { ...config.utilities, ...u } })}
            />
          )}
          </main>

          {/* 3. Custom Admin Footer Text (inside the content column, like WP admin) */}
          <footer
            className={`h-10 shrink-0 border-t px-6 flex items-center justify-between gap-4 text-[11px] backdrop-blur-md transition-colors ${
              isLight
                ? 'bg-white/95 border-slate-200/90 text-slate-800'
                : 'bg-slate-950/80 border-white/10 text-slate-300'
            }`}
          >
            <div className="font-medium truncate min-w-0">{config.theme.customFooterLeft}</div>
            <div className={`font-mono shrink-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              {config.theme.customFooterRight}
            </div>
          </footer>
        </div>
      </div>

      {/* Modals & Drawers */}
      <NoticesDrawer
        isOpen={isNoticesOpen}
        onClose={() => setIsNoticesOpen(false)}
        primaryColor={config.theme.primaryColor}
        maintenanceEnabled={config.maintenance.enabled}
        onDeactivateMaintenance={() => {
          onUpdateConfig({
            maintenance: { ...config.maintenance, enabled: false }
          });
        }}
        onNavigateMaintenance={() => setActiveSection('maintenance-redirects')}
      />

      <PluginExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        config={config}
      />
    </div>
  );
};
