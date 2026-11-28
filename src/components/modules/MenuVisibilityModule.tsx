import React from 'react';
import { MenuVisibilityRule, CustomPostType, ThemeSettings } from '../../types';
import {
  EyeOff,
  Plus,
  Trash2,
  ShieldAlert,
  CheckCircle2,
  PanelLeftClose,
} from 'lucide-react';

interface MenuVisibilityModuleProps {
  menuRules: MenuVisibilityRule[];
  postTypes: CustomPostType[];
  theme: ThemeSettings;
  onUpdateMenuRules: (rules: MenuVisibilityRule[]) => void;
}

const ROLE_OPTIONS = ['administrator', 'editor', 'author', 'contributor', 'subscriber'];

const CORE_MENUS: { value: string; label: string }[] = [
  { value: 'index.php', label: 'Dashboard' },
  { value: 'edit.php', label: 'Posts' },
  { value: 'upload.php', label: 'Media' },
  { value: 'edit.php?post_type=page', label: 'Pages' },
  { value: 'edit-comments.php', label: 'Comments' },
  { value: 'themes.php', label: 'Appearance' },
  { value: 'plugins.php', label: 'Plugins' },
  { value: 'users.php', label: 'Users' },
  { value: 'tools.php', label: 'Tools' },
  { value: 'options-general.php', label: 'Settings' },
  { value: 'gopixel-wp-admin-studio', label: 'GoPixel WP Admin Studio' },
];

const SUBMENU_MAP: Record<string, { value: string; label: string }[]> = {
  'index.php': [
    { value: 'index.php', label: 'Home' },
    { value: 'update-core.php', label: 'Updates' },
  ],
  'edit.php': [
    { value: 'edit.php', label: 'All Posts' },
    { value: 'post-new.php', label: 'Add New Post' },
    { value: 'edit-tags.php?taxonomy=category', label: 'Categories' },
    { value: 'edit-tags.php?taxonomy=post_tag', label: 'Tags' },
  ],
  'upload.php': [
    { value: 'upload.php', label: 'Library' },
    { value: 'media-new.php', label: 'Add New Media' },
  ],
  'edit.php?post_type=page': [
    { value: 'edit.php?post_type=page', label: 'All Pages' },
    { value: 'post-new.php?post_type=page', label: 'Add New Page' },
  ],
  'edit-comments.php': [{ value: 'edit-comments.php', label: 'Comments List' }],
  'themes.php': [
    { value: 'themes.php', label: 'Themes' },
    { value: 'customize.php', label: 'Customize' },
    { value: 'widgets.php', label: 'Widgets' },
    { value: 'nav-menus.php', label: 'Menus' },
    { value: 'theme-editor.php', label: 'Theme File Editor' },
  ],
  'plugins.php': [
    { value: 'plugins.php', label: 'Installed Plugins' },
    { value: 'plugin-install.php', label: 'Add New Plugin' },
    { value: 'plugin-editor.php', label: 'Plugin File Editor' },
  ],
  'users.php': [
    { value: 'users.php', label: 'All Users' },
    { value: 'user-new.php', label: 'Add New User' },
    { value: 'profile.php', label: 'Profile' },
  ],
  'tools.php': [
    { value: 'tools.php', label: 'Available Tools' },
    { value: 'import.php', label: 'Import' },
    { value: 'export.php', label: 'Export' },
    { value: 'site-health.php', label: 'Site Health' },
    { value: 'export-personal-data.php', label: 'Export Personal Data' },
    { value: 'erase-personal-data.php', label: 'Erase Personal Data' },
  ],
  'options-general.php': [
    { value: 'options-general.php', label: 'General' },
    { value: 'options-writing.php', label: 'Writing' },
    { value: 'options-reading.php', label: 'Reading' },
    { value: 'options-discussion.php', label: 'Discussion' },
    { value: 'options-media.php', label: 'Media' },
    { value: 'options-permalink.php', label: 'Permalinks' },
    { value: 'options-privacy.php', label: 'Privacy' },
  ],
  'gopixel-wp-admin-studio': [
    { value: 'gopixel-wp-admin-studio', label: 'Dashboard' },
    { value: 'gopixel-wp-admin-studio-theme', label: 'Theme & Appearance' },
    { value: 'gopixel-wp-admin-studio-admin-bar', label: 'Admin Bar Cleanup' },
    { value: 'gopixel-wp-admin-studio-menu-visibility', label: 'Menu Visibility' },
    { value: 'gopixel-wp-admin-studio-footer', label: 'Custom Admin Footer' },
    { value: 'gopixel-wp-admin-studio-white-label', label: 'White Label' },
    { value: 'gopixel-wp-admin-studio-login', label: 'Login Customizer' },
    { value: 'gopixel-wp-admin-studio-cpt', label: 'Content & Fields' },
    { value: 'gopixel-wp-admin-studio-security', label: 'Security & Login' },
    { value: 'gopixel-wp-admin-studio-firewall', label: 'Country Firewall' },
    { value: 'gopixel-wp-admin-studio-optimizer', label: 'Optimizer' },
    { value: 'gopixel-wp-admin-studio-caching', label: 'Caching & Redis' },
    { value: 'gopixel-wp-admin-studio-snippets', label: 'Code Snippets' },
    { value: 'gopixel-wp-admin-studio-maintenance', label: 'Maintenance & Redirects' },
    { value: 'gopixel-wp-admin-studio-utilities', label: 'Utilities & Tools' },
    { value: 'gopixel-wp-admin-studio-settings', label: 'Settings & Backup' },
  ],
};

export const MenuVisibilityModule: React.FC<MenuVisibilityModuleProps> = ({
  menuRules,
  postTypes,
  theme,
  onUpdateMenuRules,
}) => {
  const isLight = theme.mode === 'light';

  const menuTargets = [
    ...CORE_MENUS,
    ...postTypes.map(cpt => ({
      value: `edit.php?post_type=${cpt.slug}`,
      label: cpt.plural || cpt.slug,
    })),
  ];

  const submenuTargets = (() => {
    const seen = new Set<string>();
    const list: { value: string; label: string }[] = [];
    Object.values(SUBMENU_MAP).forEach(entries =>
      entries.forEach(e => {
        if (!seen.has(e.value)) {
          seen.add(e.value);
          list.push(e);
        }
      })
    );
    postTypes.forEach(cpt => {
      const all = { value: `edit.php?post_type=${cpt.slug}`, label: `All ${cpt.plural || cpt.slug}` };
      const addNew = { value: `post-new.php?post_type=${cpt.slug}`, label: `Add New ${cpt.singular || cpt.slug}` };
      [all, addNew].forEach(e => {
        if (!seen.has(e.value)) {
          seen.add(e.value);
          list.push(e);
        }
      });
    });
    list.push({ value: 'profile.php', label: 'Profile' });
    return list;
  })();

  const handleAddRule = () => {
    const newRule: MenuVisibilityRule = {
      id: 'menu-rule-' + Date.now(),
      menu: 'themes.php',
      submenu: '',
      mode: 'hide',
      roles: ['editor'],
    };
    onUpdateMenuRules([...menuRules, newRule]);
  };

  const handleRemoveRule = (id: string) => {
    onUpdateMenuRules(menuRules.filter(r => r.id !== id));
  };

  const handleUpdateRule = (id: string, updated: Partial<MenuVisibilityRule>) => {
    onUpdateMenuRules(menuRules.map(r => (r.id === id ? { ...r, ...updated } : r)));
  };

  const labelForMenu = (slug: string) =>
    menuTargets.find(m => m.value === slug)?.label || slug;

  const labelForSubmenu = (slug: string) =>
    submenuTargets.find(s => s.value === slug)?.label || slug;

  const describeRule = (rule: MenuVisibilityRule) => {
    const target = `${labelForMenu(rule.menu)}${rule.submenu ? ' > ' + labelForSubmenu(rule.submenu) : ''}`;
    if (rule.roles.length === 0) return `${target}: no roles selected - rule is inactive.`;
    const roles = rule.roles.join(', ');
    return rule.mode === 'hide'
      ? `${roles} will NOT see ${target}.`
      : `Only ${roles} will see ${target}.`;
  };

  const isStudioTarget = (slug: string) =>
    slug === 'gopixel-wp-admin-studio' || slug.startsWith('gopixel-wp-admin-studio-');

  const studioWarning = (rule: MenuVisibilityRule): string | null => {
    if (!isStudioTarget(rule.menu)) return null;
    if (rule.mode === 'hide' && rule.roles.includes('administrator')) {
      return 'Warning: the GoPixel Studio menu cannot be hidden from administrators - it stays visible so you cannot lock yourself out of these settings.';
    }
    return 'The GoPixel Studio menu always stays visible to administrators; this rule only affects non-administrator roles.';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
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
              <PanelLeftClose className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`text-lg font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                Admin Menu Visibility (Per Role)
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                Show or hide any admin sidebar menu or submenu item for subscriber, contributor, author, editor or administrator accounts.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddRule}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-md transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Visibility Rule</span>
          </button>
        </div>
      </div>

      {/* How it works note */}
      <div
        className={`p-4 rounded-2xl border flex items-start gap-3 ${
          isLight
            ? 'bg-amber-50 border-amber-300 text-amber-950'
            : 'bg-amber-950/30 border-amber-500/30 text-amber-100'
        }`}
      >
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
        <div className="text-[11px] leading-relaxed">
          <strong className="block text-xs mb-0.5">Rules apply per role - the GoPixel studio menu stays protected for administrators.</strong>
          A submenu slug can be left empty to target the whole top-level menu. Menus are hidden in the admin sidebar for matching accounts;
          administrators are only affected if you tick <em>administrator</em>. You can now hide the GoPixel Studio menu from other roles, but it is
          always kept visible to administrators so you can never lock yourself out. Leave a rule with no roles ticked to keep it inactive.
        </div>
      </div>

      {/* Datalists */}
      <datalist id="mwp-menu-targets">
        {menuTargets.map(m => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </datalist>
      <datalist id="mwp-submenu-targets">
        {submenuTargets.map(s => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </datalist>

      {/* Rules */}
      {menuRules.length === 0 ? (
        <div
          className={`p-10 text-center rounded-2xl border border-dashed ${
            isLight ? 'border-slate-300 bg-slate-50' : 'border-white/15 bg-slate-800/30'
          }`}
        >
          <EyeOff className={`w-9 h-9 mx-auto mb-2 ${isLight ? 'text-slate-500' : 'text-slate-300'}`} />
          <div className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
            No menu visibility rules yet
          </div>
          <p className={`text-[11px] max-w-md mx-auto mt-1 ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
            Example: hide Appearance {'>'} Widgets from editors, or show Settings only to administrators. Add a rule to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {menuRules.map((rule, idx) => (
            <div
              key={rule.id}
              className={`p-5 rounded-2xl border transition-all space-y-4 ${
                isLight ? 'bg-white/95 border-slate-200/90 shadow-md' : 'bg-slate-900/80 border-white/15 shadow-xl'
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-violet-500/20 text-violet-400 flex items-center justify-center font-mono font-bold text-xs">
                    #{idx + 1}
                  </div>
                  <span className={`text-xs font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    Menu Rule
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveRule(rule.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 transition-all cursor-pointer"
                  title="Delete this rule"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-4">
                  <label className={`block text-[11px] font-bold mb-1 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                    Top-Level Menu
                  </label>
                  <input
                    type="text"
                    list="mwp-menu-targets"
                    value={rule.menu}
                    onChange={e => handleUpdateRule(rule.id, { menu: e.target.value.trim() })}
                    placeholder="e.g. themes.php"
                    className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                        : 'bg-slate-900 border-white/20 text-white focus:border-violet-400'
                    }`}
                  />
                  <span className={`text-[10px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {labelForMenu(rule.menu)}
                  </span>
                </div>

                <div className="md:col-span-4">
                  <label className={`block text-[11px] font-bold mb-1 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                    Submenu Item (optional)
                  </label>
                  <input
                    type="text"
                    list="mwp-submenu-targets"
                    value={rule.submenu || ''}
                    onChange={e => handleUpdateRule(rule.id, { submenu: e.target.value.trim() })}
                    placeholder="Empty = hide the whole menu"
                    className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                        : 'bg-slate-900 border-white/20 text-white focus:border-violet-400'
                    }`}
                  />
                  <span className={`text-[10px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {rule.submenu ? labelForSubmenu(rule.submenu) : 'Targets the entire menu tree'}
                  </span>
                </div>

                <div className="md:col-span-4">
                  <label className={`block text-[11px] font-bold mb-1 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                    Rule Behaviour
                  </label>
                  <select
                    value={rule.mode}
                    onChange={e => handleUpdateRule(rule.id, { mode: e.target.value as MenuVisibilityRule['mode'] })}
                    className={`w-full px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900'
                        : 'bg-slate-900 border-white/20 text-white'
                    }`}
                  >
                    <option value="hide">Hide from the selected roles</option>
                    <option value="show">Only show to the selected roles</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-bold mb-2 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                  Applies To Roles
                </label>
                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map(role => {
                    const isSelected = rule.roles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          const roles = isSelected
                            ? rule.roles.filter(r => r !== role)
                            : [...rule.roles, role];
                          handleUpdateRule(rule.id, { roles });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-all ${
                          isSelected
                            ? 'bg-violet-600/30 border-violet-500 text-white'
                            : isLight
                            ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-white hover:text-slate-950'
                            : 'bg-slate-800/60 border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" /> {role}
                          </span>
                        ) : (
                          `+ ${role}`
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className={`px-3 py-2 rounded-lg text-[11px] font-semibold ${
                  rule.roles.length === 0
                    ? isLight
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-slate-800/60 text-slate-300'
                    : rule.mode === 'hide'
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}
              >
                {describeRule(rule)}
              </div>

              {studioWarning(rule) && (
                <div
                  className={`px-3 py-2 rounded-lg text-[11px] font-semibold flex items-start gap-2 ${
                    isLight
                      ? 'bg-amber-50 text-amber-900 border border-amber-300'
                      : 'bg-amber-950/30 text-amber-100 border border-amber-500/30'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                  <span>{studioWarning(rule)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
