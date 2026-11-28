import React, { useState } from 'react';
import { ThemeSettings, CustomAdminBarItem } from '../../types';
import {
  Sliders,
  EyeOff,
  Plus,
  Trash2,
  ExternalLink,
  Check,
  CheckCircle2,
  Save,
  Undo2,
  HelpCircle,
  Layers,
  Sparkles,
  Link,
} from 'lucide-react';

interface AdminBarCleanupModuleProps {
  theme: ThemeSettings;
  customBarItems: CustomAdminBarItem[];
  onUpdateTheme: (updated: Partial<ThemeSettings>) => void;
  onUpdateBarItems: (items: CustomAdminBarItem[]) => void;
}

export const AdminBarCleanupModule: React.FC<AdminBarCleanupModuleProps> = ({
  theme,
  customBarItems,
  onUpdateTheme,
  onUpdateBarItems,
}) => {
  const [saveToast, setSaveToast] = useState(false);
  const isLight = theme.mode === 'light';

  const handleAddBarItem = () => {
    const newItem: CustomAdminBarItem = {
      id: 'item-' + Date.now(),
      title: 'Quick Link',
      url: 'https://example.com',
      targetBlank: true,
      icon: 'admin-links',
    };
    onUpdateBarItems([...customBarItems, newItem]);
  };

  const handleRemoveBarItem = (id: string) => {
    onUpdateBarItems(customBarItems.filter(item => item.id !== id));
  };

  const handleUpdateBarItem = (id: string, updated: Partial<CustomAdminBarItem>) => {
    onUpdateBarItems(
      customBarItems.map(item => (item.id === id ? { ...item, ...updated } : item))
    );
  };

  const handleSave = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleReset = () => {
    onUpdateTheme({
      hideWpLogo: true,
      hideUpdatesCount: false,
      hideCommentsIcon: true,
      hideNewContentMenu: false,
      hideHowdyGreeting: true,
      hideScreenOptions: false,
      hideHelpTab: true,
      hideAdminBarFrontend: true,
      hideAdminNoticesInDrawer: true,
      hideAdminBarRoles: ['subscriber', 'customer'],
      activePluginsFirst: true,
      mediaInfiniteScroll: true,
    });
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const adminBarCleanupToggles = [
    {
      id: 'hideWpLogo',
      label: 'Hide WordPress Logo',
      desc: 'Removes the default WordPress logo icon from the top left corner of the admin bar.',
      checked: !!theme.hideWpLogo,
      key: 'hideWpLogo' as keyof ThemeSettings,
    },
    {
      id: 'hideUpdatesCount',
      label: 'Hide Plugin & Core Updates Bubble',
      desc: 'Removes the circular plugin, theme, and core update counter icon from the admin bar.',
      checked: !!theme.hideUpdatesCount,
      key: 'hideUpdatesCount' as keyof ThemeSettings,
    },
    {
      id: 'hideCommentsIcon',
      label: 'Hide Pending Comments Icon',
      desc: 'Hides the comments bubble indicator and pending count from the top bar.',
      checked: !!theme.hideCommentsIcon,
      key: 'hideCommentsIcon' as keyof ThemeSettings,
    },
    {
      id: 'hideNewContentMenu',
      label: 'Hide "+ New" Content Menu',
      desc: 'Removes the quick-create menu (+ New Post, Page, User, Media) from the admin bar.',
      checked: !!theme.hideNewContentMenu,
      key: 'hideNewContentMenu' as keyof ThemeSettings,
    },
    {
      id: 'hideHowdyGreeting',
      label: 'Remove "Howdy," Greeting',
      desc: 'Strips out the informal "Howdy," greeting in the user profile menu, showing only the display name or avatar.',
      checked: !!theme.hideHowdyGreeting,
      key: 'hideHowdyGreeting' as keyof ThemeSettings,
    },
    {
      id: 'hideScreenOptions',
      label: 'Hide "Screen Options" Tab',
      desc: 'Hides the pull-down Screen Options tray from the top right of all admin screens.',
      checked: !!theme.hideScreenOptions,
      key: 'hideScreenOptions' as keyof ThemeSettings,
    },
    {
      id: 'hideHelpTab',
      label: 'Hide "Help" Tab',
      desc: 'Hides the default WordPress Help drawer button from all dashboard screens.',
      checked: !!theme.hideHelpTab,
      key: 'hideHelpTab' as keyof ThemeSettings,
    },
    {
      id: 'hideAdminBarFrontend',
      label: 'Hide Admin Bar on Public Frontend',
      desc: 'Prevents the black admin bar from displaying on public pages for non-administrator visitors.',
      checked: !!theme.hideAdminBarFrontend,
      key: 'hideAdminBarFrontend' as keyof ThemeSettings,
    },
    {
      id: 'hideAdminNoticesInDrawer',
      label: 'Collect Notices in Bell Drawer',
      desc: 'Redirects intrusive admin banner notices into a clean bell drawer in the admin bar.',
      checked: theme.hideAdminNoticesInDrawer !== false,
      key: 'hideAdminNoticesInDrawer' as keyof ThemeSettings,
    },
    {
      id: 'activePluginsFirst',
      label: 'Sort Active Plugins First',
      desc: 'Automatically sorts activated plugins to the very top of the Plugins table list.',
      checked: !!theme.activePluginsFirst,
      key: 'activePluginsFirst' as keyof ThemeSettings,
    },
    {
      id: 'mediaInfiniteScroll',
      label: 'Media Library Infinite Scroll',
      desc: 'Enables smooth infinite scrolling in the WordPress Media Library grid view.',
      checked: !!theme.mediaInfiniteScroll,
      key: 'mediaInfiniteScroll' as keyof ThemeSettings,
    },
  ];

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
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`text-lg font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Admin Bar Cleanup & Shortcuts Manager
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                Streamline WordPress top bar icons, declutter redundant controls, and add custom agency shortcut links.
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
              <span>Reset Admin Bar</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
            >
              {saveToast ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
              <span>{saveToast ? 'Admin Bar Saved!' : 'Save Admin Bar Settings'}</span>
            </button>
          </div>
        </div>

        {/* Success Banner */}
        {saveToast && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-between text-xs font-semibold animate-fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>Admin bar cleanup toggles and shortcut nodes successfully saved to WordPress!</span>
            </div>
            <span className="text-[11px] font-mono text-emerald-300/80">Hooked to admin_bar_menu</span>
          </div>
        )}
      </div>

      {/* Live Admin Bar Simulation Preview */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-sm font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Live WordPress Admin Bar Simulation
              </h3>
              <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                Real-time visual preview of your configured WordPress top bar items and visibility toggles.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 font-bold">
            Live Preview
          </span>
        </div>

        {/* Mock WordPress Admin Bar */}
        <div className="overflow-x-auto pb-2">
          <div
            className={`min-w-[700px] h-11 px-4 rounded-xl flex items-center justify-between text-xs select-none transition-all shadow-md ${
              isLight
                ? 'bg-slate-900 text-slate-200 border border-slate-800'
                : 'bg-slate-950/90 text-slate-200 border border-white/10'
            }`}
          >
            {/* Left side items */}
            <div className="flex items-center gap-3">
              {/* WordPress Logo */}
              {!theme.hideWpLogo ? (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-white/10 text-white font-bold text-xs border border-white/15 animate-fade-in">
                  <span className="w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center text-[11px] font-extrabold">
                    W
                  </span>
                  <span>WordPress</span>
                </div>
              ) : (
                <div className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-white/5 border border-dashed border-white/10 line-through">
                  WP Logo (Hidden)
                </div>
              )}

              {/* Site Name */}
              <div className="flex items-center gap-1 text-slate-300 hover:text-white px-2 py-1">
                <span className="font-semibold">My WordPress Site</span>
              </div>

              {/* Updates Count */}
              {!theme.hideUpdatesCount ? (
                <div className="flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10 text-amber-400 font-bold animate-fade-in">
                  <span className="w-4 h-4 rounded-full bg-amber-500/20 flex items-center justify-center text-[10px]">
                    ↻
                  </span>
                  <span className="text-[11px]">3</span>
                </div>
              ) : (
                <div className="px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-500 line-through">
                  Updates (Hidden)
                </div>
              )}

              {/* Comments Icon */}
              {!theme.hideCommentsIcon ? (
                <div className="flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10 text-sky-400 font-bold animate-fade-in">
                  <span>💬</span>
                  <span className="text-[11px]">1</span>
                </div>
              ) : (
                <div className="px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-500 line-through">
                  Comments (Hidden)
                </div>
              )}

              {/* "+ New" menu */}
              {!theme.hideNewContentMenu ? (
                <div className="flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10 text-slate-300 animate-fade-in">
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </div>
              ) : (
                <div className="px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-500 line-through">
                  + New (Hidden)
                </div>
              )}

              {/* Custom Bar Items */}
              {customBarItems.map(item => (
                <div
                  key={item.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-violet-600/30 border border-violet-500/40 text-violet-200 font-medium text-xs"
                >
                  <Link className="w-3 h-3 text-violet-400" />
                  <span>{item.title}</span>
                </div>
              ))}
            </div>

            {/* Right side items */}
            <div className="flex items-center gap-3">
              {/* User Greeting */}
              <div className="flex items-center gap-2 px-2 py-1 rounded bg-white/5 border border-white/10">
                <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-violet-500 to-pink-500 flex items-center justify-center text-[10px] font-bold text-white">
                  A
                </div>
                <div className="flex items-center gap-1.5">
                  {!theme.hideHowdyGreeting ? (
                    <span className="text-slate-200 font-medium">
                      Howdy, <strong className="text-white font-bold">Admin</strong>
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <strong className="text-white font-bold">Admin</strong>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Howdy Removed
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Declutter & Cleanup Toggles Grid */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
            <EyeOff className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-base font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
              Admin Bar Decluttering Options
            </h3>
            <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Toggle visibility of default WordPress admin bar nodes, greetings, and screen trays.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {adminBarCleanupToggles.map(toggle => {
            const isChecked = toggle.checked;
            return (
              <button
                type="button"
                key={toggle.id}
                onClick={() => onUpdateTheme({ [toggle.key]: !isChecked })}
                className={`p-4 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 ${
                  isChecked
                    ? isLight
                      ? 'bg-violet-50/90 border-violet-500/60 shadow-sm ring-1 ring-violet-500/20'
                      : 'bg-violet-950/40 border-violet-500/50 shadow-md ring-1 ring-violet-500/30'
                    : isLight
                    ? 'bg-slate-50 border-slate-300 hover:bg-white hover:border-slate-400'
                    : 'bg-slate-800/40 border-white/10 hover:bg-slate-800/80 hover:border-white/20'
                }`}
              >
                <div className="flex items-start justify-between gap-3 w-full">
                  <div className="space-y-1 pr-2">
                    <div className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                      {toggle.label}
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                      {toggle.desc}
                    </p>
                  </div>

                  {/* Accessible Animated Toggle Switch */}
                  <div
                    role="switch"
                    aria-checked={isChecked}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isChecked ? 'bg-violet-600' : isLight ? 'bg-slate-300' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        isChecked ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-inherit/40 text-[10px] font-semibold">
                  <span className={isChecked ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'}>
                    {isChecked ? '● Active in WordPress' : '○ Default visible'}
                  </span>
                  <span className="font-mono text-slate-400">
                    {isChecked ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Frontend Admin Bar Visibility by Role */}
        <div className={`mt-6 pt-5 border-t ${isLight ? 'border-slate-300' : 'border-white/10'}`}>
          <div className="mb-3">
            <span className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
              Hide Frontend Admin Bar by Role
            </span>
            <p className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Select which user roles should not see the admin bar on the public frontend. Requires "Hide Admin Bar on Public Frontend" to be enabled.
            </p>
          </div>
          {theme.hideAdminBarFrontend ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {['subscriber', 'customer', 'contributor', 'author', 'editor'].map(role => {
                const isSelected = (theme.hideAdminBarRoles || []).includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      const current = theme.hideAdminBarRoles || [];
                      onUpdateTheme({
                        hideAdminBarRoles: isSelected ? current.filter(r => r !== role) : [...current, role],
                      });
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-all ${
                      isSelected
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-500 dark:text-rose-300 shadow-sm'
                        : isLight
                        ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-white hover:text-slate-950'
                        : 'bg-slate-800/60 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '} {role}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className={`text-[11px] italic ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              Enable the frontend toggle above to configure per-role hiding.
            </p>
          )}
        </div>
      </div>

      {/* 2. Custom Admin Bar Shortcuts Builder */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900'
            : 'bg-slate-900/80 border-white/15 shadow-xl text-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Link className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Custom Admin Bar Shortcuts ({customBarItems.length})
              </h3>
              <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                Inject quick navigation buttons, external client portals, or internal docs into the top admin bar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddBarItem}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-md transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Shortcut Link</span>
          </button>
        </div>

        {customBarItems.length === 0 ? (
          <div
            className={`p-8 text-center rounded-xl border border-dashed ${
              isLight ? 'border-slate-300 bg-slate-50' : 'border-white/15 bg-slate-800/30'
            }`}
          >
            <Link className={`w-8 h-8 mx-auto mb-2 ${isLight ? 'text-slate-500' : 'text-slate-300'}`} />
            <div className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              No custom admin bar shortcuts configured yet
            </div>
            <p className={`text-[11px] max-w-sm mx-auto mt-1 ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              Add one-click quick links to client dashboards, staging environments, documentation, or analytics.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {customBarItems.map((item, idx) => (
              <div
                key={item.id}
                className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${
                  isLight ? 'bg-slate-50 border-slate-300 shadow-sm' : 'bg-slate-800/50 border-white/10'
                }`}
              >
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3 w-full">
                  <div className="sm:col-span-4">
                    <label className={`block text-[11px] font-bold mb-1 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                      Link Title
                    </label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={e => handleUpdateBarItem(item.id, { title: e.target.value })}
                      placeholder="e.g. Agency Portal"
                      className={`w-full px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                        isLight
                          ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                          : 'bg-slate-900 border-white/20 text-white focus:border-violet-400'
                      }`}
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <label className={`block text-[11px] font-bold mb-1 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                      Destination URL
                    </label>
                    <input
                      type="text"
                      value={item.url}
                      onChange={e => handleUpdateBarItem(item.id, { url: e.target.value })}
                      placeholder="https://client-portal.com"
                      className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono ${
                        isLight
                          ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                          : 'bg-slate-900 border-white/20 text-white focus:border-violet-400'
                      }`}
                    />
                  </div>

                  <div className="sm:col-span-3 flex items-center gap-2 pt-6">
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.targetBlank}
                        onChange={e => handleUpdateBarItem(item.id, { targetBlank: e.target.checked })}
                        className="w-4 h-4 rounded accent-violet-600"
                      />
                      <span className={isLight ? 'text-slate-800' : 'text-slate-300'}>Open new tab</span>
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveBarItem(item.id)}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                  title="Delete shortcut"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Save Action */}
        <div className="mt-6 pt-4 border-t border-inherit flex items-center justify-between">
          <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
            Shortcut items render live in the top preview admin bar.
          </p>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all"
          >
            {saveToast ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            <span>{saveToast ? 'Admin Bar Saved!' : 'Save Admin Bar Settings'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
