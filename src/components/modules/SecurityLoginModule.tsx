import React, { useState } from 'react';
import { SecuritySettings, LoginCustomizerSettings, GeoFirewallSettings } from '../../types';
import { COUNTRY_CODES, COUNTRY_NAME_BY_CODE } from '../../data/countries';
import { Shield, KeyRound, Lock, Eye, CheckCircle2, UserX, LogIn, ExternalLink, AlignLeft, AlignCenter, AlignRight, Code2, Globe2, Search, X } from 'lucide-react';

interface SecurityLoginModuleProps {
  security: SecuritySettings;
  login: LoginCustomizerSettings;
  firewall: GeoFirewallSettings;
  onUpdateSecurity: (updated: Partial<SecuritySettings>) => void;
  onUpdateLogin: (updated: Partial<LoginCustomizerSettings>) => void;
  onUpdateFirewall: (updated: Partial<GeoFirewallSettings>) => void;
  isLight?: boolean;
}

export const SecurityLoginModule: React.FC<SecurityLoginModuleProps> = ({
  security,
  login,
  firewall,
  onUpdateSecurity,
  onUpdateLogin,
  onUpdateFirewall,
  isLight = false,
}) => {
  // Picks the class list that matches the active dashboard theme.
  const c = (light: string, dark: string) => (isLight ? light : dark);
  const [activeTab, setActiveTab] = useState<'login-customizer' | 'auth-rules' | 'security-hardening' | 'geo-firewall'>('login-customizer');
  const [countrySearch, setCountrySearch] = useState('');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub Tabs */}
      <div className={c('flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-white/95 border border-slate-200 w-fit', 'flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-900/70 border border-white/10 w-fit')}>
        <button
          onClick={() => setActiveTab('login-customizer')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'login-customizer'
              ? 'bg-violet-600 text-white shadow-lg'
              : c('text-slate-600 hover:text-slate-900', 'text-slate-400 hover:text-white')
          }`}
        >
          <KeyRound className="w-4 h-4" /> Login URL & Page Customizer
        </button>
        <button
          onClick={() => setActiveTab('auth-rules')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'auth-rules'
              ? 'bg-violet-600 text-white shadow-lg'
              : c('text-slate-600 hover:text-slate-900', 'text-slate-400 hover:text-white')
          }`}
        >
          <LogIn className="w-4 h-4" /> Auth Rules & User Columns
        </button>
        <button
          onClick={() => setActiveTab('security-hardening')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'security-hardening'
              ? 'bg-violet-600 text-white shadow-lg'
              : c('text-slate-600 hover:text-slate-900', 'text-slate-400 hover:text-white')
          }`}
        >
          <Shield className="w-4 h-4" /> Brute Force & Hardening
        </button>
        <button
          onClick={() => setActiveTab('geo-firewall')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'geo-firewall'
              ? 'bg-violet-600 text-white shadow-lg'
              : c('text-slate-600 hover:text-slate-900', 'text-slate-400 hover:text-white')
          }`}
        >
          <Globe2 className="w-4 h-4" /> Country Firewall
        </button>
      </div>

      {/* 1. Login Customizer Tab */}
      {activeTab === 'login-customizer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-6">
            {/* Change Login URL */}
            <div className={c('p-6 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl space-y-4', 'p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4')}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={c('text-base font-bold text-slate-900', 'text-base font-bold text-white')}>Change Secret Login URL</h3>
                  <p className={c('text-xs text-slate-600', 'text-xs text-slate-400')}>Shield wp-login.php from bots and brute force dictionary scans</p>
                </div>
                <input
                  type="checkbox"
                  checked={login.changeLoginUrl}
                  onChange={e => onUpdateLogin({ changeLoginUrl: e.target.checked })}
                  className="w-4 h-4 rounded accent-violet-500"
                />
              </div>

              {login.changeLoginUrl && (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className={c('text-xs font-semibold text-slate-700 block mb-1', 'text-xs font-semibold text-slate-300 block mb-1')}>New Secret Slug</label>
                    <div className="flex items-center">
                      <span className={c('px-3 py-2 rounded-l-xl bg-slate-100 border border-r-0 border-slate-200 text-xs text-slate-600 font-mono', 'px-3 py-2 rounded-l-xl bg-slate-800 border border-r-0 border-white/10 text-xs text-slate-400 font-mono')}>
                        yoursite.com/
                      </span>
                      <input
                        type="text"
                        value={login.loginSlug}
                        onChange={e => onUpdateLogin({ loginSlug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })}
                        className={c('flex-1 px-3 py-2 rounded-r-xl bg-white border border-slate-200 text-xs font-mono text-violet-700 focus:outline-none focus:border-violet-500', 'flex-1 px-3 py-2 rounded-r-xl bg-slate-900/80 border border-white/10 text-xs font-mono text-violet-300 focus:outline-none focus:border-violet-500')}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 cursor-pointer', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-2.5 cursor-pointer')}>
                      <input
                        type="checkbox"
                        checked={login.loginRedirect404}
                        onChange={e => onUpdateLogin({ loginRedirect404: e.target.checked })}
                        className="mt-0.5 rounded accent-violet-500"
                      />
                      <div>
                        <div className={c('text-xs font-semibold text-slate-900', 'text-xs font-semibold text-white')}>Custom 404 on wp-login.php</div>
                        <div className={c('text-[11px] text-slate-600 leading-snug', 'text-[11px] text-slate-400 leading-snug')}>Returns 404 Not Found to unauthorized visitors</div>
                      </div>
                    </label>

                    <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 cursor-pointer', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-2.5 cursor-pointer')}>
                      <input
                        type="checkbox"
                        checked={login.wooCommerceCompat}
                        onChange={e => onUpdateLogin({ wooCommerceCompat: e.target.checked })}
                        className="mt-0.5 rounded accent-violet-500"
                      />
                      <div>
                        <div className={c('text-xs font-semibold text-slate-900', 'text-xs font-semibold text-white')}>WooCommerce Safe Mode</div>
                        <div className={c('text-[11px] text-slate-600 leading-snug', 'text-[11px] text-slate-400 leading-snug')}>Preserves /my-account and checkout redirects</div>
                      </div>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Login Design Settings */}
            <div className={c('p-6 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl space-y-4', 'p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4')}>
              <h3 className={c('text-base font-bold text-slate-900', 'text-base font-bold text-white')}>Login Page Aesthetics</h3>

              <div>
                <label className={c('text-xs font-semibold text-slate-700 block mb-1', 'text-xs font-semibold text-slate-300 block mb-1')}>Custom Brand Logo URL</label>
                <input
                  type="text"
                  value={login.customLogoUrl}
                  onChange={e => onUpdateLogin({ customLogoUrl: e.target.value })}
                  placeholder="https://yoursite.com/logo.png"
                  className={c('w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 font-mono', 'w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono')}
                />
              </div>

              {/* Logo Positioning */}
              <div>
                <label className={c('text-xs font-semibold text-slate-700 block mb-2', 'text-xs font-semibold text-slate-300 block mb-2')}>Logo Alignment</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ logoPosition: 'left' })}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                      login.logoPosition === 'left'
                        ? 'bg-violet-600/30 border-violet-500 text-white'
                        : c('bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900', 'bg-slate-800/40 border-white/5 text-slate-400 hover:text-white')
                    }`}
                  >
                    <AlignLeft className="w-3.5 h-3.5" /> Left
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ logoPosition: 'center' })}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                      (!login.logoPosition || login.logoPosition === 'center')
                        ? 'bg-violet-600/30 border-violet-500 text-white'
                        : c('bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900', 'bg-slate-800/40 border-white/5 text-slate-400 hover:text-white')
                    }`}
                  >
                    <AlignCenter className="w-3.5 h-3.5" /> Center
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateLogin({ logoPosition: 'right' })}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                      login.logoPosition === 'right'
                        ? 'bg-violet-600/30 border-violet-500 text-white'
                        : c('bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900', 'bg-slate-800/40 border-white/5 text-slate-400 hover:text-white')
                    }`}
                  >
                    <AlignRight className="w-3.5 h-3.5" /> Right
                  </button>
                </div>
              </div>

              {/* HTML Editor on Login */}
              <div className={c('p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3', 'p-4 rounded-xl bg-slate-800/40 border border-white/5 space-y-3')}>
                <div className="flex items-center justify-between">
                  <span className={c('text-xs font-bold text-slate-900 flex items-center gap-1.5', 'text-xs font-bold text-white flex items-center gap-1.5')}>
                    <Code2 className="w-3.5 h-3.5 text-violet-400" /> Custom HTML on Login
                  </span>
                  <input
                    type="checkbox"
                    checked={login.enableCustomHtml || false}
                    onChange={e => onUpdateLogin({ enableCustomHtml: e.target.checked })}
                    className="w-4 h-4 rounded accent-violet-500"
                  />
                </div>
                {login.enableCustomHtml && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onUpdateLogin({ customHtmlPosition: 'above-form' })}
                        className={`p-1.5 rounded-lg border text-[11px] font-semibold ${
                          (!login.customHtmlPosition || login.customHtmlPosition === 'above-form')
                            ? 'bg-violet-600/30 border-violet-500 text-white'
                            : c('bg-white border-slate-200 text-slate-600', 'bg-slate-900 border-white/5 text-slate-400')
                        }`}
                      >
                        Above Form
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateLogin({ customHtmlPosition: 'below-form' })}
                        className={`p-1.5 rounded-lg border text-[11px] font-semibold ${
                          login.customHtmlPosition === 'below-form'
                            ? 'bg-violet-600/30 border-violet-500 text-white'
                            : c('bg-white border-slate-200 text-slate-600', 'bg-slate-900 border-white/5 text-slate-400')
                        }`}
                      >
                        Below Form
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={login.customHtmlContent || ''}
                      onChange={e => onUpdateLogin({ customHtmlContent: e.target.value })}
                      placeholder="<div style='...'>Custom banner or announcement</div>"
                      className={c('w-full p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono text-violet-700 focus:outline-none', 'w-full p-2.5 rounded-lg bg-slate-950 border border-white/10 text-[11px] font-mono text-violet-200 focus:outline-none')}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className={c('text-xs font-semibold text-slate-700 block mb-2', 'text-xs font-semibold text-slate-300 block mb-2')}>Background Atmosphere</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['glass', 'gradient', 'image', 'solid'] as const).map(bg => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => onUpdateLogin({ backgroundType: bg })}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border capitalize transition-all ${
                        login.backgroundType === bg
                          ? 'bg-violet-600/30 border-violet-500 text-white'
                          : c('bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900', 'bg-slate-800/40 border-white/5 text-slate-400 hover:text-white')
                      }`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              {login.backgroundType === 'image' && (
                <div>
                  <label className={c('text-xs font-semibold text-slate-700 block mb-1', 'text-xs font-semibold text-slate-300 block mb-1')}>Backdrop Image URL</label>
                  <input
                    type="text"
                    value={login.backgroundImageUrl}
                    onChange={e => onUpdateLogin({ backgroundImageUrl: e.target.value })}
                    className={c('w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 font-mono', 'w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-white font-mono')}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Live Login Preview Screen */}
          <div className="lg:col-span-5">
            <div className={c('sticky top-6 p-6 rounded-2xl bg-white border border-slate-200 shadow-2xl relative overflow-hidden min-h-[440px] flex flex-col items-center justify-center', 'sticky top-6 p-6 rounded-2xl bg-slate-950 border border-white/10 shadow-2xl relative overflow-hidden min-h-[440px] flex flex-col items-center justify-center')}>
              {/* Background preview */}
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-30"
                style={{
                  backgroundImage: login.backgroundType === 'image' && login.backgroundImageUrl 
                    ? `url(${login.backgroundImageUrl})` 
                    : undefined,
                  background: login.backgroundType === 'gradient'
                    ? 'linear-gradient(135deg, #1e1b4b 0%, #311042 50%, #0f172a 100%)'
                    : undefined,
                }}
              />
              <div className={c('absolute top-3 left-4 text-[10px] uppercase font-bold tracking-wider text-slate-600 flex items-center gap-1.5', 'absolute top-3 left-4 text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1.5')}>
                <Eye className="w-3 h-3 text-violet-400" /> Live Login Page Simulator
              </div>

              {/* Glass Login Card */}
              <div className="relative z-10 w-full max-w-[290px] p-5 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl space-y-3">
                {/* Logo with Dynamic Positioning */}
                <div
                  className={`w-full flex ${
                    login.logoPosition === 'left'
                      ? 'justify-start'
                      : login.logoPosition === 'right'
                      ? 'justify-end'
                      : 'justify-center'
                  }`}
                >
                  {login.customLogoUrl ? (
                    <img
                      src={login.customLogoUrl}
                      alt="Login Logo"
                      className="h-10 w-auto max-w-[160px] object-contain rounded-md shadow-md"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center text-white font-bold text-sm">
                      WP
                    </div>
                  )}
                </div>

                {/* Custom HTML Above Form */}
                {login.enableCustomHtml && (!login.customHtmlPosition || login.customHtmlPosition === 'above-form') && login.customHtmlContent && (
                  <div
                    className={c('text-[10px] leading-tight text-slate-800', 'text-[10px] leading-tight text-slate-200')}
                    dangerouslySetInnerHTML={{ __html: login.customHtmlContent }}
                  />
                )}

                <div className="space-y-2 text-left">
                  <div>
                    <label className={c('text-[10px] font-semibold text-slate-800', 'text-[10px] font-semibold text-slate-200')}>
                      {login.loginIdType === 'username' ? 'Username' : login.loginIdType === 'email' ? 'Email Address' : 'Username or Email'}
                    </label>
                    <div className="w-full h-7 rounded-lg bg-black/30 border border-white/15 px-2 text-[11px] text-white flex items-center font-mono">
                      admin@site.com
                    </div>
                  </div>

                  <div>
                    <label className={c('text-[10px] font-semibold text-slate-800', 'text-[10px] font-semibold text-slate-200')}>Password</label>
                    <div className="w-full h-7 rounded-lg bg-black/30 border border-white/15 px-2 text-[11px] text-white flex items-center font-mono">
                      ••••••••••••
                    </div>
                  </div>

                  <button
                    type="button"
                    className="w-full py-1.5 mt-2 rounded-lg bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-bold shadow-lg"
                  >
                    Log In
                  </button>
                </div>

                {/* Custom HTML Below Form */}
                {login.enableCustomHtml && login.customHtmlPosition === 'below-form' && login.customHtmlContent && (
                  <div
                    className={c('text-[10px] leading-tight text-slate-800 pt-1', 'text-[10px] leading-tight text-slate-200 pt-1')}
                    dangerouslySetInnerHTML={{ __html: login.customHtmlContent }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Auth Rules & User Columns */}
      {activeTab === 'auth-rules' && (
        <div className="space-y-6">
          <div className={c('p-6 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl space-y-4', 'p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4')}>
            <h3 className={c('text-base font-bold text-slate-900', 'text-base font-bold text-white')}>Login ID Type Restriction</h3>
            <p className={c('text-xs text-slate-600', 'text-xs text-slate-400')}>Strictly enforce how users identify themselves at login</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'both', label: 'Username or Email Address (Default)', desc: 'Standard WordPress flexibility' },
                { id: 'username', label: 'Username Only', desc: 'Blocks logging in using email address' },
                { id: 'email', label: 'Email Address Only', desc: 'Blocks logging in using username' },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => onUpdateLogin({ loginIdType: opt.id as any })}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    login.loginIdType === opt.id
                      ? 'bg-violet-600/20 border-violet-500 text-white shadow-md'
                      : c('bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900', 'bg-slate-800/40 border-white/5 text-slate-400 hover:text-white')
                  }`}
                >
                  <div className={c('text-xs font-bold text-slate-900 mb-1', 'text-xs font-bold text-white mb-1')}>{opt.label}</div>
                  <div className={c('text-[11px] text-slate-600', 'text-[11px] text-slate-400')}>{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* User List Columns & Dynamic Menus */}
          <div className={c('p-6 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl space-y-4', 'p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4')}>
            <h3 className={c('text-base font-bold text-slate-900', 'text-base font-bold text-white')}>User Columns & Navigation Items</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={c('p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3 cursor-pointer', 'p-3.5 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-3 cursor-pointer')}>
                <input
                  type="checkbox"
                  checked={login.showRegistrationColumn}
                  onChange={e => onUpdateLogin({ showRegistrationColumn: e.target.checked })}
                  className="mt-0.5 rounded accent-violet-500"
                />
                <div>
                  <div className={c('text-xs font-semibold text-slate-900', 'text-xs font-semibold text-white')}>Show Registration Date Column</div>
                  <div className={c('text-[11px] text-slate-600', 'text-[11px] text-slate-400')}>Adds user sign-up date and time in wp-admin Users table</div>
                </div>
              </label>

              <label className={c('p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3 cursor-pointer', 'p-3.5 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-3 cursor-pointer')}>
                <input
                  type="checkbox"
                  checked={login.showLastLoginColumn}
                  onChange={e => onUpdateLogin({ showLastLoginColumn: e.target.checked })}
                  className="mt-0.5 rounded accent-violet-500"
                />
                <div>
                  <div className={c('text-xs font-semibold text-slate-900', 'text-xs font-semibold text-white')}>Show Last Login Column</div>
                  <div className={c('text-[11px] text-slate-600', 'text-[11px] text-slate-400')}>Tracks and displays last active timestamp for each user</div>
                </div>
              </label>

              <label className={c('p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3 cursor-pointer', 'p-3.5 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-3 cursor-pointer')}>
                <input
                  type="checkbox"
                  checked={login.dynamicLoginMenuItem}
                  onChange={e => onUpdateLogin({ dynamicLoginMenuItem: e.target.checked })}
                  className="mt-0.5 rounded accent-violet-500"
                />
                <div>
                  <div className={c('text-xs font-semibold text-slate-900', 'text-xs font-semibold text-white')}>Dynamic Log In / Log Out Menu Item</div>
                  <div className={c('text-[11px] text-slate-600', 'text-[11px] text-slate-400')}>Shows "Log In" to guests and "Log Out" to active members</div>
                </div>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* 3. Security Hardening Tab */}
      {activeTab === 'security-hardening' && (
        <div className="space-y-6">
          {/* Limit Login Attempts & XML-RPC */}
          <div className={c('p-6 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl space-y-4', 'p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4')}>
            <h3 className={c('text-base font-bold text-slate-900', 'text-base font-bold text-white')}>Brute Force & Protocol Protection</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={c('p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3', 'p-4 rounded-xl bg-slate-800/40 border border-white/5 space-y-3')}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className={c('text-xs font-bold text-slate-900', 'text-xs font-bold text-white')}>Limit Login Attempts</span>
                    <p className={c('text-[11px] text-slate-600', 'text-[11px] text-slate-400')}>Lock out malicious IPs after repeated failed authentications</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={security.limitLoginAttempts}
                    onChange={e => onUpdateSecurity({ limitLoginAttempts: e.target.checked })}
                    className="rounded accent-violet-500"
                  />
                </div>

                {security.limitLoginAttempts && (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div>
                      <span className={c('text-[10px] text-slate-600', 'text-[10px] text-slate-400')}>Max Failed Retries</span>
                      <input
                        type="number"
                        min="2"
                        max="10"
                        value={security.maxAttempts}
                        onChange={e => onUpdateSecurity({ maxAttempts: Number(e.target.value) })}
                        className={c('w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900', 'w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-mono text-white')}
                      />
                    </div>
                    <div>
                      <span className={c('text-[10px] text-slate-600', 'text-[10px] text-slate-400')}>Lockout Duration (Mins)</span>
                      <input
                        type="number"
                        min="5"
                        max="1440"
                        value={security.lockoutMinutes}
                        onChange={e => onUpdateSecurity({ lockoutMinutes: Number(e.target.value) })}
                        className={c('w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900', 'w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-mono text-white')}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className={c('p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3', 'p-4 rounded-xl bg-slate-800/40 border border-white/5 flex items-start justify-between gap-3')}>
                <div>
                  <span className={c('text-xs font-bold text-slate-900', 'text-xs font-bold text-white')}>Disable XML-RPC Protocol</span>
                  <p className={c('text-[11px] text-slate-600 mt-1', 'text-[11px] text-slate-400 mt-1')}>
                    Blocks <code>xmlrpc.php</code> against DDoS attacks, pingback exploits, and credential stuffing
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={security.disableXmlRpc}
                  onChange={e => onUpdateSecurity({ disableXmlRpc: e.target.checked })}
                  className="rounded accent-violet-500 mt-1"
                />
              </div>

              <div className={c('p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3', 'p-4 rounded-xl bg-slate-800/40 border border-white/5 flex items-start justify-between gap-3')}>
                <div>
                  <span className={c('text-xs font-bold text-slate-900', 'text-xs font-bold text-white')}>Obfuscate Author Slugs</span>
                  <p className={c('text-[11px] text-slate-600 mt-1', 'text-[11px] text-slate-400 mt-1')}>
                    Blocks user enumeration via <code>/?author=1</code> and returns 404
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={security.obfuscateAuthorSlugs}
                  onChange={e => onUpdateSecurity({ obfuscateAuthorSlugs: e.target.checked })}
                  className="rounded accent-violet-500 mt-1"
                />
              </div>

              <div className={c('p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3', 'p-4 rounded-xl bg-slate-800/40 border border-white/5 flex items-start justify-between gap-3')}>
                <div>
                  <span className={c('text-xs font-bold text-slate-900', 'text-xs font-bold text-white')}>Email Address Obfuscator</span>
                  <p className={c('text-[11px] text-slate-600 mt-1', 'text-[11px] text-slate-400 mt-1')}>
                    Converts public email addresses into anti-scraping entities to stop bot harvesters
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={security.obfuscateEmailAddresses}
                  onChange={e => onUpdateSecurity({ obfuscateEmailAddresses: e.target.checked })}
                  className="rounded accent-violet-500 mt-1"
                />
              </div>
            </div>
          </div>

          {/* Password Policy & Two-Factor Authentication */}
          <div className={c('p-6 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl space-y-4', 'p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4')}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={c('text-base font-bold text-slate-900', 'text-base font-bold text-white')}>Strict Password Policy</h3>
                <p className={c('text-xs text-slate-600', 'text-xs text-slate-400')}>Enforce minimum length and complexity rules across user roles</p>
              </div>
              <input
                type="checkbox"
                checked={security.passwordPolicy.enabled}
                onChange={e =>
                  onUpdateSecurity({
                    passwordPolicy: { ...security.passwordPolicy, enabled: e.target.checked },
                  })
                }
                className="w-4 h-4 rounded accent-violet-500"
              />
            </div>

            {security.passwordPolicy.enabled && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-800', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-center gap-2 text-xs text-slate-200')}>
                  <input
                    type="checkbox"
                    checked={security.passwordPolicy.requireUppercase}
                    onChange={e =>
                      onUpdateSecurity({
                        passwordPolicy: { ...security.passwordPolicy, requireUppercase: e.target.checked },
                      })
                    }
                    className="rounded accent-violet-500"
                  />
                  Uppercase
                </label>
                <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-800', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-center gap-2 text-xs text-slate-200')}>
                  <input
                    type="checkbox"
                    checked={security.passwordPolicy.requireLowercase}
                    onChange={e =>
                      onUpdateSecurity({
                        passwordPolicy: { ...security.passwordPolicy, requireLowercase: e.target.checked },
                      })
                    }
                    className="rounded accent-violet-500"
                  />
                  Lowercase
                </label>
                <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-800', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-center gap-2 text-xs text-slate-200')}>
                  <input
                    type="checkbox"
                    checked={security.passwordPolicy.requireNumbers}
                    onChange={e =>
                      onUpdateSecurity({
                        passwordPolicy: { ...security.passwordPolicy, requireNumbers: e.target.checked },
                      })
                    }
                    className="rounded accent-violet-500"
                  />
                  Numbers
                </label>
                <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-800', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-center gap-2 text-xs text-slate-200')}>
                  <input
                    type="checkbox"
                    checked={security.passwordPolicy.requireSpecialChars}
                    onChange={e =>
                      onUpdateSecurity({
                        passwordPolicy: { ...security.passwordPolicy, requireSpecialChars: e.target.checked },
                      })
                    }
                    className="rounded accent-violet-500"
                  />
                  Special Symbols
                </label>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Country Firewall Tab */}
      {activeTab === 'geo-firewall' && (
        <div className="space-y-6">
          <div className={c('p-6 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl space-y-5', 'p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-5')}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={c('text-base font-bold text-slate-900 flex items-center gap-2', 'text-base font-bold text-white flex items-center gap-2')}>
                  <Globe2 className="w-5 h-5 text-violet-400" /> Country-Level Firewall
                </h3>
                <p className={c('text-xs text-slate-600 mt-1', 'text-xs text-slate-400 mt-1')}>
                  Block entire countries (or allow only a few) from reaching the front-end based on visitor IP geolocation.
                </p>
              </div>
              <input
                type="checkbox"
                checked={firewall.enabled}
                onChange={e => onUpdateFirewall({ enabled: e.target.checked })}
                className="w-4 h-4 rounded accent-violet-500"
              />
            </div>

            {firewall.enabled && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className={c('block text-[11px] font-bold text-slate-700 mb-1', 'block text-[11px] font-bold text-slate-300 mb-1')}>Firewall Mode</label>
                    <select
                      value={firewall.mode}
                      onChange={e => onUpdateFirewall({ mode: e.target.value as 'block' | 'allow' })}
                      className={c('w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-semibold cursor-pointer', 'w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/20 text-white text-xs font-semibold cursor-pointer')}
                    >
                      <option value="block">Block the selected countries</option>
                      <option value="allow">Only allow the selected countries</option>
                    </select>
                  </div>

                  <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer')}>
                    <input
                      type="checkbox"
                      checked={firewall.useCloudflareHeader}
                      onChange={e => onUpdateFirewall({ useCloudflareHeader: e.target.checked })}
                      className="rounded accent-violet-500 mt-0.5"
                    />
                    <span>
                      <strong className={c('block text-slate-900', 'block text-white')}>Trust Cloudflare header</strong>
                      Use the CF-IPCountry header when the site runs behind Cloudflare (most accurate + fastest). Only honoured when the request itself arrives from a Cloudflare address.
                    </span>
                  </label>

                  <label className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer')}>
                    <input
                      type="checkbox"
                      checked={firewall.lookupApi}
                      onChange={e => onUpdateFirewall({ lookupApi: e.target.checked })}
                      className="rounded accent-violet-500 mt-0.5"
                    />
                    <span>
                      <strong className={c('block text-slate-900', 'block text-white')}>Fallback IP lookup (off by default)</strong>
                      Opt-in. When enabled and no Cloudflare header is present, the visitor country is looked up over HTTPS (cached 12 h), which sends visitor IPs to ipwho.is. Leave it off if they must never leave your server.
                    </span>
                  </label>
                </div>

                <div>
                  <label className={c('block text-[11px] font-bold text-slate-700 mb-1', 'block text-[11px] font-bold text-slate-300 mb-1')}>
                    Blocked Message (shown with a 403 status)
                  </label>
                  <textarea
                    rows={2}
                    value={firewall.message}
                    onChange={e => onUpdateFirewall({ message: e.target.value })}
                    placeholder="Access from your region is not permitted."
                    className={c('w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs', 'w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/20 text-white text-xs')}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className={c('block text-[11px] font-bold text-slate-700', 'block text-[11px] font-bold text-slate-300')}>
                      {firewall.mode === 'block' ? 'Blocked Countries' : 'Allowed Countries'}
                    </label>
                    <span className="text-[11px] font-bold text-violet-400">
                      {(firewall.countries || []).length} selected
                    </span>
                  </div>

                  {(firewall.countries || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {[...(firewall.countries || [])].sort().map(code => (
                        <button
                          key={code}
                          type="button"
                          onClick={() =>
                            onUpdateFirewall({ countries: (firewall.countries || []).filter(c => c !== code) })
                          }
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-bold hover:bg-rose-600 hover:text-white transition-all"
                          title={`Remove ${COUNTRY_NAME_BY_CODE[code] || code}`}
                        >
                          {code} {COUNTRY_NAME_BY_CODE[code] ? `- ${COUNTRY_NAME_BY_CODE[code]}` : ''}
                          <X className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={countrySearch}
                      onChange={e => setCountrySearch(e.target.value)}
                      placeholder="Search countries by name or code..."
                      className={c('w-full pl-8 pr-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs', 'w-full pl-8 pr-3 py-2 rounded-lg bg-slate-900 border border-white/20 text-white text-xs')}
                    />
                  </div>

                  <div className={c('max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-200', 'max-h-56 overflow-y-auto rounded-xl border border-white/10 bg-slate-900/80 divide-y divide-white/5')}>
                    {COUNTRY_CODES.filter(([code, name]) => {
                      const q = countrySearch.trim().toLowerCase();
                      return q === '' || name.toLowerCase().includes(q) || code.toLowerCase().includes(q);
                    }).map(([code, name]) => {
                      const selected = (firewall.countries || []).includes(code);
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() =>
                            onUpdateFirewall({
                              countries: selected
                                ? (firewall.countries || []).filter(c => c !== code)
                                : [...(firewall.countries || []), code],
                            })
                          }
                          className={`w-full flex items-center justify-between px-3 py-1.5 text-left text-xs transition-all ${
                            selected ? 'bg-violet-600/25 text-white font-bold' : c('text-slate-700 hover:bg-slate-100', 'text-slate-300 hover:bg-white/5')
                          }`}
                        >
                          <span>
                            <span className="font-mono text-[11px] text-violet-400 mr-2">{code}</span>
                            {name}
                          </span>
                          {selected && <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={c('p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed', 'p-3 rounded-xl bg-slate-800/40 border border-white/5 text-[11px] text-slate-400 leading-relaxed')}>
                  <strong className={c('text-slate-800', 'text-slate-200')}>How it works:</strong>{' '}
                  {firewall.mode === 'block' ? 'Visitors from the selected countries get a 403 block page' : 'Only visitors from the selected countries can browse the site - everyone else gets a 403'}
                  {firewall.useCloudflareHeader ? ', resolved from the CF-IPCountry header' : ''}
                  {firewall.lookupApi ? (firewall.useCloudflareHeader ? ' with an HTTPS fallback lookup' : ' resolved through an HTTPS lookup') : ''}
                  . Logged-in users, WP-Cron and WP-CLI are always exempt, and unknown locations fail open (never locked out).
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
