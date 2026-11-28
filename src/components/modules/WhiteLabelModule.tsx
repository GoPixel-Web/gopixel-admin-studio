import React, { useState } from 'react';
import { ThemeSettings, WhiteLabelSettings } from '../../types';
import {
  BadgeCheck,
  Check,
  Globe,
  Image,
  KeyRound,
  LayoutDashboard,
  Mail,
  PanelTop,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Tag,
  AlertTriangle,
} from 'lucide-react';

interface WhiteLabelModuleProps {
  whiteLabel: WhiteLabelSettings;
  theme: ThemeSettings;
  onUpdateWhiteLabel: (updated: Partial<WhiteLabelSettings>) => void;
}

const DEFAULT_WHITE_LABEL: WhiteLabelSettings = {
  enabled: false,
  brandName: '',
  brandUrl: '',
  brandLogoUrl: '',
  adminBarLogo: 'keep',
  removeWpBarItems: false,
  replaceFooter: false,
  footerText: '',
  hideWpVersion: false,
  replaceAdminTitles: false,
  replaceWpStrings: false,
  replaceLoginBranding: false,
  removeLoginBackLink: false,
  removeLoginLanguageSwitcher: false,
  hideDashboardNews: false,
  hideDashboardAtAGlance: false,
  removeWelcomePanel: false,
  removeUpdateUi: false,
  replaceEmailFromName: false,
  emailFromName: '',
  renameStudio: false,
  studioName: '',
};

const Toggle: React.FC<{
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
  isLight: boolean;
  disabled?: boolean;
}> = ({ checked, onChange, label, description, isLight, disabled }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`w-full flex items-start justify-between gap-4 p-3.5 rounded-xl border text-left transition-all ${
      disabled
        ? 'opacity-45 cursor-not-allowed'
        : isLight
          ? 'bg-slate-50 hover:bg-white border-slate-200 hover:border-slate-300'
          : 'bg-slate-800/40 hover:bg-slate-800/70 border-white/10 hover:border-white/20'
    }`}
  >
    <span>
      <span className={`block text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{label}</span>
      <span className={`block text-[11px] mt-0.5 leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
        {description}
      </span>
    </span>
    <span
      className={`relative shrink-0 mt-0.5 w-10 h-5 rounded-full transition-colors ${
        checked ? 'bg-violet-600' : isLight ? 'bg-slate-300' : 'bg-slate-600'
      }`}
    >
      <span
        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${
          checked ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </span>
  </button>
);

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  isLight: boolean;
  disabled?: boolean;
  help?: string;
}> = ({ label, value, onChange, placeholder, isLight, disabled, help }) => (
  <label className="block">
    <span className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
      {label}
    </span>
    <input
      type="text"
      value={value}
      disabled={disabled}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none transition-all ${
        disabled
          ? 'opacity-45 cursor-not-allowed'
          : isLight
            ? 'bg-white border-slate-300 text-slate-900 focus:border-violet-500'
            : 'bg-slate-950/60 border-white/15 text-white placeholder:text-slate-500 focus:border-violet-500'
      }`}
    />
    {help && (
      <span className={`block text-[10px] mt-1 ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>{help}</span>
    )}
  </label>
);

export const WhiteLabelModule: React.FC<WhiteLabelModuleProps> = ({
  whiteLabel,
  theme,
  onUpdateWhiteLabel,
}) => {
  const [saveToast, setSaveToast] = useState(false);
  const isLight = theme.mode === 'light';
  const enabled = whiteLabel.enabled;
  const update = (updated: Partial<WhiteLabelSettings>) => onUpdateWhiteLabel(updated);

  const handleReset = () => {
    onUpdateWhiteLabel({ ...DEFAULT_WHITE_LABEL });
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleSave = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const cardClass = `p-5 rounded-2xl border transition-all ${
    isLight ? 'bg-white/95 border-slate-200/90 shadow-md text-slate-900' : 'bg-slate-900/85 border-white/15 shadow-xl text-white'
  }`;
  const sectionTitle = `flex items-center gap-2 text-sm font-bold ${isLight ? 'text-slate-950' : 'text-white'}`;
  const sectionDesc = `text-[11px] mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className={cardClass}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Tag className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`text-lg font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                White Label
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                Replace WordPress branding with your own. Every option is off by default - nothing is forced.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                isLight
                  ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                  : 'bg-slate-800/80 border-white/15 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
            >
              {saveToast ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
              <span>{saveToast ? 'Settings Ready!' : 'Save White Label'}</span>
            </button>
          </div>
        </div>

        <div className={`mt-5 p-4 rounded-xl border ${enabled ? 'border-emerald-500/40 bg-emerald-500/10' : isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-slate-950/40'}`}>
          <button type="button" onClick={() => update({ enabled: !enabled })} className="w-full flex items-center justify-between gap-4 text-left">
            <span className="flex items-center gap-2.5">
              <BadgeCheck className={`w-5 h-5 ${enabled ? 'text-emerald-400' : isLight ? 'text-slate-500' : 'text-slate-400'}`} />
              <span>
                <span className={`block text-sm font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                  Enable White Label
                </span>
                <span className={`block text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Master switch. When off, no white-label filters or styles are applied.
                </span>
              </span>
            </span>
            <span className={`relative shrink-0 w-12 h-6 rounded-full transition-colors ${enabled ? 'bg-emerald-500' : isLight ? 'bg-slate-300' : 'bg-slate-600'}`}>
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${enabled ? 'left-[26px]' : 'left-0.5'}`} />
            </span>
          </button>
        </div>

        {!enabled && (
          <p className={`mt-3 flex items-center gap-1.5 text-[11px] ${isLight ? 'text-amber-700' : 'text-amber-300'}`}>
            <AlertTriangle className="w-3.5 h-3.5" />
            White label is disabled. Turn it on to activate the options below.
          </p>
        )}
      </div>

      <div className={cardClass}>
        <div className={sectionTitle}>
          <Sparkles className="w-4 h-4 text-violet-400" />
          Brand Identity
        </div>
        <p className={sectionDesc}>Used everywhere a brand name, link or logo is needed. Blank values fall back to the site name and home URL.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Field
            label="Brand Name"
            value={whiteLabel.brandName}
            onChange={v => update({ brandName: v })}
            placeholder="Acme Agency"
            isLight={isLight}
            disabled={!enabled}
            help="Replaces the word WordPress in the areas you enable below."
          />
          <Field
            label="Brand URL"
            value={whiteLabel.brandUrl}
            onChange={v => update({ brandUrl: v })}
            placeholder="https://acme.example"
            isLight={isLight}
            disabled={!enabled}
          />
          <div className="md:col-span-2">
            <Field
              label="Brand Logo URL"
              value={whiteLabel.brandLogoUrl}
              onChange={v => update({ brandLogoUrl: v })}
              placeholder="https://acme.example/logo.svg"
              isLight={isLight}
              disabled={!enabled}
              help="Used in the admin bar and on the login screen when replacing the WordPress logo."
            />
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className={sectionTitle}>
          <PanelTop className="w-4 h-4 text-sky-400" />
          Admin Bar & Footer
        </div>
        <p className={sectionDesc}>Control the WordPress logo, external WordPress links and the default footer credit.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <Toggle
            checked={whiteLabel.adminBarLogo === 'replace'}
            onChange={v => update({ adminBarLogo: v ? 'replace' : 'keep' })}
            label="Replace admin-bar logo"
            description="Swap the WordPress logo for your brand name and logo."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.adminBarLogo === 'hide'}
            onChange={v => update({ adminBarLogo: v ? 'hide' : 'keep' })}
            label="Hide admin-bar logo"
            description="Remove the WordPress logo without adding a replacement."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.removeWpBarItems}
            onChange={v => update({ removeWpBarItems: v })}
            label="Remove WordPress.org links"
            description="Removes About WordPress, WordPress.org, Documentation, Support and Feedback."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.replaceFooter}
            onChange={v => update({ replaceFooter: v })}
            label="Replace admin footer"
            description="Replaces the default Thank you for creating with WordPress credit."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.hideWpVersion}
            onChange={v => update({ hideWpVersion: v })}
            label="Hide WordPress version"
            description="Removes the version number from the admin footer."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.replaceAdminTitles}
            onChange={v => update({ replaceAdminTitles: v })}
            label="Rebrand browser tab titles"
            description="Replaces WordPress with your brand in wp-admin page titles."
            isLight={isLight}
            disabled={!enabled}
          />
        </div>
        <div className="mt-4">
          <Field
            label="Footer Text"
            value={whiteLabel.footerText}
            onChange={v => update({ footerText: v })}
            placeholder="Acme Agency - All rights reserved"
            isLight={isLight}
            disabled={!enabled || !whiteLabel.replaceFooter}
          />
        </div>
      </div>

      <div className={cardClass}>
        <div className={sectionTitle}>
          <KeyRound className="w-4 h-4 text-rose-400" />
          Login Screen
        </div>
        <p className={sectionDesc}>Rebrand wp-login.php without touching the existing Login Customizer styling.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <Toggle
            checked={whiteLabel.replaceLoginBranding}
            onChange={v => update({ replaceLoginBranding: v })}
            label="Replace login branding"
            description="Uses your brand name and logo for the login heading, link and title."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.removeLoginBackLink}
            onChange={v => update({ removeLoginBackLink: v })}
            label="Hide Back to site link"
            description="Removes the link back to the site below the login form."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.removeLoginLanguageSwitcher}
            onChange={v => update({ removeLoginLanguageSwitcher: v })}
            label="Hide language switcher"
            description="Removes the language selector from the login screen."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.replaceWpStrings}
            onChange={v => update({ replaceWpStrings: v })}
            label="Rebrand core admin wording"
            description="Replaces WordPress with your brand in core admin strings. Other plugins are untouched."
            isLight={isLight}
            disabled={!enabled}
          />
        </div>
      </div>

      <div className={cardClass}>
        <div className={sectionTitle}>
          <LayoutDashboard className="w-4 h-4 text-emerald-400" />
          Dashboard & Updates
        </div>
        <p className={sectionDesc}>Remove WordPress-branded dashboard widgets and update prompts for client accounts.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <Toggle
            checked={whiteLabel.hideDashboardNews}
            onChange={v => update({ hideDashboardNews: v })}
            label="Remove WordPress News widget"
            description="Removes the WordPress Events and News dashboard widget."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.hideDashboardAtAGlance}
            onChange={v => update({ hideDashboardAtAGlance: v })}
            label="Remove At a Glance widget"
            description="Removes the widget that prints the WordPress version and site stats."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.removeWelcomePanel}
            onChange={v => update({ removeWelcomePanel: v })}
            label="Remove welcome panel"
            description="Removes the WordPress welcome panel from the dashboard."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.removeUpdateUi}
            onChange={v => update({ removeUpdateUi: v })}
            label="Hide update screens from clients"
            description="Hides the Updates menu and admin-bar update link from everyone except administrators."
            isLight={isLight}
            disabled={!enabled}
          />
        </div>
      </div>

      <div className={cardClass}>
        <div className={sectionTitle}>
          <Mail className="w-4 h-4 text-amber-400" />
          Emails & Studio Name
        </div>
        <p className={sectionDesc}>Change the sender name used by WordPress and optionally rename the Studio menu.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <Toggle
            checked={whiteLabel.replaceEmailFromName}
            onChange={v => update({ replaceEmailFromName: v })}
            label="Replace email sender name"
            description="WordPress sends mail from WordPress by default. Use your brand instead."
            isLight={isLight}
            disabled={!enabled}
          />
          <Toggle
            checked={whiteLabel.renameStudio}
            onChange={v => update({ renameStudio: v })}
            label="Rename the Studio menu"
            description="Replaces GoPixel in the Studio menu and page headings with your own name."
            isLight={isLight}
            disabled={!enabled}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Field
            label="Email Sender Name"
            value={whiteLabel.emailFromName}
            onChange={v => update({ emailFromName: v })}
            placeholder="Acme Support"
            isLight={isLight}
            disabled={!enabled || !whiteLabel.replaceEmailFromName}
            help="Blank uses the brand name."
          />
          <Field
            label="Studio Name"
            value={whiteLabel.studioName}
            onChange={v => update({ studioName: v })}
            placeholder="Client Portal"
            isLight={isLight}
            disabled={!enabled || !whiteLabel.renameStudio}
            help="Blank uses the brand name."
          />
        </div>
        <div className={`mt-4 flex items-center gap-2 text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
          <Globe className="w-3.5 h-3.5" />
          <Image className="w-3.5 h-3.5" />
          <ShieldCheck className="w-3.5 h-3.5" />
          All changes apply only on the exported plugin and only when the master switch is on.
        </div>
      </div>
    </div>
  );
};
