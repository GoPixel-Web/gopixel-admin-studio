import React, { useState } from 'react';
import { LoginCustomizerSettings, ThemeSettings } from '../../types';
import {
  KeyRound,
  Image,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Code2,
  Sliders,
  Eye,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  RotateCcw,
  Smartphone,
  Monitor,
  CheckCircle2,
  FileCode,
  Info,
  HelpCircle,
  AlertTriangle
} from 'lucide-react';

interface LoginCustomizerModuleProps {
  login: LoginCustomizerSettings;
  theme: ThemeSettings;
  onUpdateLogin: (updated: Partial<LoginCustomizerSettings>) => void;
}

const HTML_PRESETS = [
  {
    name: 'Authorized Portal Banner',
    description: 'Security & authorization notice',
    content: `<div style="background: rgba(99, 102, 241, 0.15); border: 1px solid rgba(99, 102, 241, 0.35); border-radius: 12px; padding: 12px 16px; margin-bottom: 16px; color: #cbd5e1; font-size: 13px; text-align: center; backdrop-filter: blur(8px);">
  <strong style="color: #ffffff; display: block; margin-bottom: 2px;">Authorized Access Only</strong>
  This administrative system is restricted to verified team members. All access attempts are monitored.
</div>`,
  },
  {
    name: 'Support & Help Desk Links',
    description: 'Direct links for login assistance',
    content: `<div style="background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 12px; margin-top: 16px; text-align: center; font-size: 12px; color: #94a3b8;">
  <span>Need help signing in?</span>
  <a href="mailto:support@example.com" style="color: #38bdf8; text-decoration: none; font-weight: 600; margin-left: 6px;">Contact Help Desk &rarr;</a>
</div>`,
  },
  {
    name: 'Scheduled Maintenance Notice',
    description: 'Upcoming downtime announcement',
    content: `<div style="background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.4); border-radius: 12px; padding: 12px; margin-bottom: 16px; font-size: 12px; color: #fde68a; display: flex; align-items: center; gap: 8px;">
  <span style="font-size: 16px;">⚠️</span>
  <div><strong>Notice:</strong> Routine system maintenance is scheduled this Sunday from 02:00 to 04:00 UTC.</div>
</div>`,
  },
  {
    name: 'Branded Company Footer',
    description: 'Clean copyright and legal links',
    content: `<div style="text-align: center; margin-top: 20px; font-size: 11px; color: #64748b; line-height: 1.6;">
  &copy; ${new Date().getFullYear()} Your Organization Inc. All rights reserved.<br />
  <a href="/privacy-policy" style="color: #94a3b8; text-decoration: underline;">Privacy Policy</a> &bull; 
  <a href="/terms" style="color: #94a3b8; text-decoration: underline;">Terms of Service</a>
</div>`,
  },
];

export const LoginCustomizerModule: React.FC<LoginCustomizerModuleProps> = ({
  login,
  theme,
  onUpdateLogin,
}) => {
  const [activeTab, setActiveTab] = useState<'branding' | 'html-editor' | 'styling' | 'cloaking'>('branding');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  const logoPosition = login.logoPosition || 'center';
  const logoWidth = login.logoWidth || 180;
  const logoHeight = login.logoHeight || 60;
  const logoUrl = login.logoUrl || '';
  const enableCustomHtml = login.enableCustomHtml || false;
  const customHtmlContent = login.customHtmlContent || '';
  const customHtmlPosition = login.customHtmlPosition || 'above-form';

  const isLight = theme.mode === 'light';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-violet-900/40 via-purple-900/30 to-slate-900/60 border border-violet-500/20 backdrop-blur-xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-violet-600/30 border border-violet-500/40 text-violet-300">
              <KeyRound className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Login Page Customizer</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Active Engine
            </span>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl">
            Fully customize the WordPress <code className="text-violet-300 font-mono">wp-login.php</code> page. Set your custom logo with Left, Center, or Right alignment, inject custom HTML above or below the form, change backdrops, and cloak the secret URL.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onUpdateLogin({
              customLogoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=160&auto=format&fit=crop&q=80',
              logoPosition: 'center',
              logoWidth: 180,
              logoHeight: 60,
              enableCustomHtml: true,
              backgroundType: 'glass',
            })}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-xs font-semibold text-slate-200 border border-white/10 transition-all shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            <span>Load Preset Sample</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-900/70 border border-white/10 w-fit">
        <button
          onClick={() => setActiveTab('branding')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'branding'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Image className="w-4 h-4" /> Logo & Alignment
        </button>
        <button
          onClick={() => setActiveTab('html-editor')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'html-editor'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Code2 className="w-4 h-4" /> HTML Editor on Login
        </button>
        <button
          onClick={() => setActiveTab('styling')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'styling'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" /> Atmosphere & Styling
        </button>
        <button
          onClick={() => setActiveTab('cloaking')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'cloaking'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> Secret URL Cloak
        </button>
      </div>

      {/* Main Grid: Settings & Live Simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-7 space-y-6">
          {/* TAB 1: LOGO & ALIGNMENT */}
          {activeTab === 'branding' && (
            <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-6">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Image className="w-4 h-4 text-violet-400" />
                  Custom Brand Logo & Positioning
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Replace the default WordPress logo with your own brand. Choose exact Left, Center, or Right alignment.
                </p>
              </div>

              {/* Logo URL */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">Custom Logo Image URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={login.customLogoUrl || ''}
                    onChange={e => onUpdateLogin({ customLogoUrl: e.target.value })}
                    placeholder="https://yoursite.com/wp-content/uploads/logo.png"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                  />
                  {login.customLogoUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateLogin({ customLogoUrl: '' })}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 border border-white/10 text-xs transition-colors"
                      title="Clear Logo"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* LOGO POSITIONING: LEFT / CENTER / RIGHT */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">
                  Logo Alignment / Positioning
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ logoPosition: 'left' })}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-bold transition-all ${
                      logoPosition === 'left'
                        ? 'bg-violet-600/30 border-violet-500 text-white shadow-lg shadow-violet-600/20'
                        : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <AlignLeft className="w-4 h-4 text-violet-400" />
                    <span>Left Align</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ logoPosition: 'center' })}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-bold transition-all ${
                      logoPosition === 'center'
                        ? 'bg-violet-600/30 border-violet-500 text-white shadow-lg shadow-violet-600/20'
                        : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <AlignCenter className="w-4 h-4 text-violet-400" />
                    <span>Center Align</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ logoPosition: 'right' })}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-bold transition-all ${
                      logoPosition === 'right'
                        ? 'bg-violet-600/30 border-violet-500 text-white shadow-lg shadow-violet-600/20'
                        : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <AlignRight className="w-4 h-4 text-violet-400" />
                    <span>Right Align</span>
                  </button>
                </div>
              </div>

              {/* Logo Sizing: Width & Height */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-800/40 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Logo Width</span>
                    <span className="font-mono text-violet-400 font-bold">{logoWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min="60"
                    max="360"
                    step="5"
                    value={logoWidth}
                    onChange={e => onUpdateLogin({ logoWidth: parseInt(e.target.value) || 180 })}
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>60px</span>
                    <span>180px</span>
                    <span>360px</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-800/40 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Logo Max Height</span>
                    <span className="font-mono text-violet-400 font-bold">{logoHeight}px</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="160"
                    step="5"
                    value={logoHeight}
                    onChange={e => onUpdateLogin({ logoHeight: parseInt(e.target.value) || 60 })}
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>30px</span>
                    <span>60px</span>
                    <span>160px</span>
                  </div>
                </div>
              </div>

              {/* Logo Click URL & Alt Text */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">Logo Link Destination URL</label>
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={e => onUpdateLogin({ logoUrl: e.target.value })}
                    placeholder="https://yoursite.com (defaults to homepage)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white placeholder:text-slate-500 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">Logo Title / Tooltip</label>
                  <input
                    type="text"
                    value={login.loginMenuText || ''}
                    onChange={e => onUpdateLogin({ loginMenuText: e.target.value })}
                    placeholder="e.g. Powered by Studio"
                    className="w-full px-3 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HTML EDITOR ON LOGIN PAGE */}
          {activeTab === 'html-editor' && (
            <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-violet-400" />
                    HTML Editor on Login Page
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Insert custom HTML, security notices, contact links, or banners directly on the login screen.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableCustomHtml}
                    onChange={e => onUpdateLogin({ enableCustomHtml: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                </label>
              </div>

              {/* HTML Position */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">HTML Content Placement</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ customHtmlPosition: 'above-form' })}
                    className={`p-3 rounded-xl border text-xs font-bold text-left transition-all ${
                      customHtmlPosition === 'above-form'
                        ? 'bg-violet-600/30 border-violet-500 text-white shadow-lg'
                        : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>Above Login Form</span>
                      {customHtmlPosition === 'above-form' && <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" />}
                    </div>
                    <p className="text-[10px] font-normal text-slate-400 mt-0.5">
                      Renders between the logo and the username/password form
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ customHtmlPosition: 'below-form' })}
                    className={`p-3 rounded-xl border text-xs font-bold text-left transition-all ${
                      customHtmlPosition === 'below-form'
                        ? 'bg-violet-600/30 border-violet-500 text-white shadow-lg'
                        : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>Below Login Form</span>
                      {customHtmlPosition === 'below-form' && <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" />}
                    </div>
                    <p className="text-[10px] font-normal text-slate-400 mt-0.5">
                      Renders underneath the login form box as a footer/note
                    </p>
                  </button>
                </div>
              </div>

              {/* Quick Template Insert Buttons */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">Quick HTML Snippet Templates</label>
                  <span className="text-[11px] text-slate-500">Click to load into editor</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HTML_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onUpdateLogin({ enableCustomHtml: true, customHtmlContent: preset.content })}
                      className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-white/5 hover:border-violet-500/40 text-left transition-all group"
                    >
                      <div className="text-xs font-bold text-white group-hover:text-violet-300 flex items-center justify-between">
                        <span>{preset.name}</span>
                        <FileCode className="w-3.5 h-3.5 text-slate-400 group-hover:text-violet-400" />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{preset.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Monospace Code Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-violet-400" />
                    HTML Editor (Raw HTML, Inline CSS, Links & SVG supported)
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">
                    {customHtmlContent.length} chars
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-950 overflow-hidden shadow-inner">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-white/5 text-[11px] font-mono text-slate-400">
                    <span>login-custom-html.html</span>
                    <span className="text-emerald-400">HTML5 + CSS</span>
                  </div>
                  <textarea
                    rows={8}
                    value={customHtmlContent}
                    onChange={e => onUpdateLogin({ customHtmlContent: e.target.value })}
                    placeholder="<div>Enter your custom HTML here...</div>"
                    className="w-full p-3.5 bg-transparent text-xs font-mono text-violet-200 placeholder:text-slate-600 focus:outline-none leading-relaxed resize-y"
                    spellCheck={false}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STYLING & ATMOSPHERE */}
          {activeTab === 'styling' && (
            <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-6">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-violet-400" />
                  Background Atmosphere & Card Styling
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Choose between frosted glassmorphism, glowing radial gradients, a custom backdrop photo, or a solid color.
                </p>
              </div>

              {/* Background Type */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">Backdrop Mode</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(['glass', 'gradient', 'image', 'solid'] as const).map(bg => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => onUpdateLogin({ backgroundType: bg })}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border capitalize transition-all ${
                        login.backgroundType === bg
                          ? 'bg-violet-600/30 border-violet-500 text-white shadow-lg'
                          : 'bg-slate-800/40 border-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              {login.backgroundType === 'image' && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300 block">Backdrop Image URL</label>
                  <input
                    type="text"
                    value={login.backgroundImageUrl || ''}
                    onChange={e => onUpdateLogin({ backgroundImageUrl: e.target.value })}
                    placeholder="https://yoursite.com/background.jpg"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono"
                  />
                </div>
              )}

              {login.backgroundType === 'solid' && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300 block">Background Color</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={login.backgroundColor || '#090d16'}
                      onChange={e => onUpdateLogin({ backgroundColor: e.target.value })}
                      className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0"
                    />
                    <input
                      type="text"
                      value={login.backgroundColor || '#090d16'}
                      onChange={e => onUpdateLogin({ backgroundColor: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono uppercase"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: SECRET URL CLOAKING */}
          {activeTab === 'cloaking' && (
            <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-violet-400" />
                    Cloak wp-login.php with Custom Secret Slug
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Completely hide the standard WordPress login URL from automated brute force attacks and dictionary scanners.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={login.changeLoginUrl}
                    onChange={e => onUpdateLogin({ changeLoginUrl: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                </label>
              </div>

              {login.changeLoginUrl && (
                <div className="space-y-4 pt-2 border-t border-white/5">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">New Secret Login URL</label>
                    <div className="flex items-center">
                      <span className="px-3.5 py-2.5 rounded-l-xl bg-slate-800 border border-r-0 border-white/10 text-xs text-slate-400 font-mono">
                        yoursite.com/
                      </span>
                      <input
                        type="text"
                        value={login.loginSlug || 'admin-portal'}
                        onChange={e => onUpdateLogin({ loginSlug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })}
                        className="flex-1 px-3.5 py-2.5 rounded-r-xl bg-slate-900/90 border border-white/10 text-xs font-mono font-bold text-violet-300 focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="p-3.5 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={login.loginRedirect404}
                        onChange={e => onUpdateLogin({ loginRedirect404: e.target.checked })}
                        className="mt-1 rounded accent-violet-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-white">404 Error on wp-login.php</div>
                        <div className="text-[11px] text-slate-400 leading-snug">
                          Returns HTTP 404 Not Found to any visitor or bot trying standard wp-login.php
                        </div>
                      </div>
                    </label>

                    <label className="p-3.5 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={login.wooCommerceCompat}
                        onChange={e => onUpdateLogin({ wooCommerceCompat: e.target.checked })}
                        className="mt-1 rounded accent-violet-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-white">WooCommerce Safe Mode</div>
                        <div className="text-[11px] text-slate-400 leading-snug">
                          Preserves front-end customer /my-account and checkout login flows
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Login Simulator Column */}
        <div className="xl:col-span-5 sticky top-6">
          <div className="p-4 rounded-2xl bg-slate-900/80 backdrop-blur-xl border border-white/10 shadow-2xl space-y-4">
            {/* Simulator Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-violet-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Live Login Screen Simulator
                </span>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-800/80 border border-white/5">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded text-xs transition-colors ${
                    previewDevice === 'desktop' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Desktop Preview"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded text-xs transition-colors ${
                    previewDevice === 'mobile' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Mobile Preview"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Virtual Browser Window */}
            <div
              className={`mx-auto rounded-2xl border border-white/15 overflow-hidden shadow-2xl relative transition-all duration-300 min-h-[560px] flex flex-col items-center justify-center p-6 ${
                previewDevice === 'mobile' ? 'max-w-[340px]' : 'w-full'
              }`}
              style={{
                backgroundColor: login.backgroundType === 'solid' ? (login.backgroundColor || '#090d16') : '#090d16',
                backgroundImage:
                  login.backgroundType === 'image' && login.backgroundImageUrl
                    ? `url(${login.backgroundImageUrl})`
                    : login.backgroundType === 'gradient'
                    ? `linear-gradient(135deg, #090d16 0%, #1e1b4b 50%, #0f172a 100%)`
                    : `radial-gradient(circle at 20% 20%, ${theme.primaryColor}30 0%, transparent 40%), radial-gradient(circle at 80% 80%, ${theme.accentColor}25 0%, transparent 50%), #090d16`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Virtual URL bar indicator */}
              <div className="absolute top-2 left-3 right-3 px-3 py-1 rounded-lg bg-black/40 border border-white/10 text-[10px] font-mono text-slate-400 flex items-center justify-between">
                <span className="truncate">
                  yoursite.com/{login.changeLoginUrl && login.loginSlug ? login.loginSlug : 'wp-login.php'}
                </span>
                <span className="text-emerald-400 font-bold">HTTPS</span>
              </div>

              {/* Login Container */}
              <div className="w-full max-w-[340px] pt-6 space-y-4">
                {/* 1. BRAND LOGO WITH DYNAMIC ALIGNMENT */}
                <div
                  className={`w-full flex ${
                    logoPosition === 'left'
                      ? 'justify-start text-left'
                      : logoPosition === 'right'
                      ? 'justify-end text-right'
                      : 'justify-center text-center'
                  }`}
                >
                  {login.customLogoUrl ? (
                    <img
                      src={login.customLogoUrl}
                      alt="Brand Logo"
                      style={{
                        maxWidth: `${logoWidth}px`,
                        maxHeight: `${logoHeight}px`,
                      }}
                      className="object-contain drop-shadow-md rounded"
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow-lg border border-white/20"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      W
                    </div>
                  )}
                </div>

                {/* 2. CUSTOM HTML - ABOVE FORM */}
                {enableCustomHtml && customHtmlPosition === 'above-form' && customHtmlContent && (
                  <div
                    className="mwp-preview-html text-xs"
                    dangerouslySetInnerHTML={{ __html: customHtmlContent }}
                  />
                )}

                {/* 3. MODERN FROSTED LOGIN CARD */}
                <div className="p-6 rounded-2xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 shadow-2xl space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300 block">Username or Email Address</label>
                    <input
                      type="text"
                      disabled
                      placeholder="admin"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white placeholder:text-slate-600 cursor-not-allowed"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-300 block">Password</label>
                      <span className="text-[10px] text-violet-400">Forgot?</span>
                    </div>
                    <input
                      type="password"
                      disabled
                      value="••••••••••••"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white cursor-not-allowed"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-violet-500" />
                      <span>Remember Me</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    className="w-full py-2.5 rounded-xl text-white font-bold text-xs shadow-lg transition-all"
                    style={{
                      backgroundColor: theme.primaryColor,
                      boxShadow: `0 4px 14px ${theme.primaryColor}50`,
                    }}
                  >
                    Log In
                  </button>
                </div>

                {/* 4. CUSTOM HTML - BELOW FORM */}
                {enableCustomHtml && customHtmlPosition === 'below-form' && customHtmlContent && (
                  <div
                    className="mwp-preview-html text-xs"
                    dangerouslySetInnerHTML={{ __html: customHtmlContent }}
                  />
                )}

                {/* Back to site / Lost password */}
                <div className="text-center text-[11px] text-slate-400 space-x-3 pt-1">
                  <span className="hover:text-white transition-colors cursor-pointer">&larr; Go to site</span>
                  <span>&bull;</span>
                  <span className="hover:text-white transition-colors cursor-pointer">Lost your password?</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
