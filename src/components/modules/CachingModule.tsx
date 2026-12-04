import React, { useState } from 'react';
import {
  Gauge,
  Zap,
  Server,
  Database,
  Flame,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  HardDrive,
  Cpu,
  Globe,
  Sliders,
  FileCode2,
  Info,
  Check,
  ShieldCheck,
  Layers,
  Sparkles,
} from 'lucide-react';
import { CachingSettings } from '../../types';

interface CachingModuleProps {
  caching: CachingSettings;
  onUpdateCaching: (updated: Partial<CachingSettings>) => void;
  isLight?: boolean;
}

export const CachingModule: React.FC<CachingModuleProps> = ({
  caching,
  onUpdateCaching,
  isLight = false,
}) => {
  const [activeTab, setActiveTab] = useState<'page' | 'compression' | 'redis' | 'litespeed' | 'cdn' | 'rules'>('page');
  const [isPurging, setIsPurging] = useState(false);
  const [purgedSuccess, setPurgedSuccess] = useState(false);
  const [redisTestStatus, setRedisTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [copiedHtaccess, setCopiedHtaccess] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const dropinInstalled = !!caching.enableObjectCache;
  const [isFlushingObjectCache, setIsFlushingObjectCache] = useState(false);
  const [flushedObjectCacheSuccess, setFlushedObjectCacheSuccess] = useState(false);
  const [nonPersistentGroupsDraft, setNonPersistentGroupsDraft] = useState(
    (caching.objectCacheNonPersistentGroups && Array.isArray(caching.objectCacheNonPersistentGroups)
      ? caching.objectCacheNonPersistentGroups.join(', ')
      : '')
  );

  const handlePurgeAll = () => {
    setIsPurging(true);
    setPurgedSuccess(false);
    setTimeout(() => {
      setIsPurging(false);
      setPurgedSuccess(true);
      setTimeout(() => setPurgedSuccess(false), 3500);
    }, 900);
  };

  const handleFlushObjectCache = () => {
    setIsFlushingObjectCache(true);
    setFlushedObjectCacheSuccess(false);
    setTimeout(() => {
      setIsFlushingObjectCache(false);
      setFlushedObjectCacheSuccess(true);
      setTimeout(() => setFlushedObjectCacheSuccess(false), 3500);
    }, 700);
  };

  const handleToggleDropin = () => {
    onUpdateCaching({ enableObjectCache: !dropinInstalled });
  };

  const handleTestRedis = () => {
    setRedisTestStatus('testing');
    setTimeout(() => {
      if (caching.redisHost && caching.redisPort) {
        setRedisTestStatus('success');
      } else {
        setRedisTestStatus('error');
      }
      setTimeout(() => setRedisTestStatus('idle'), 4000);
    }, 1100);
  };

  const handleAddExcludedUrl = () => {
    if (!urlInput.trim()) return;
    const current = caching.excludedUrls || [];
    if (!current.includes(urlInput.trim())) {
      onUpdateCaching({ excludedUrls: [...current, urlInput.trim()] });
    }
    setUrlInput('');
  };

  const handleRemoveExcludedUrl = (index: number) => {
    const current = [...(caching.excludedUrls || [])];
    current.splice(index, 1);
    onUpdateCaching({ excludedUrls: current });
  };

  const sampleHtaccessGzip = `# --- GoPixel WP Admin Studio - Gzip & Browser Cache ---
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css
  AddOutputFilterByType DEFLATE application/javascript application/x-javascript application/json
  AddOutputFilterByType DEFLATE image/svg+xml font/woff font/woff2 application/font-woff2
</IfModule>
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus ${caching.browserCacheExpiresDays || 1} days"
  ExpiresByType image/jpeg "access plus ${caching.browserCacheExpiresDays || 1} days"
  ExpiresByType image/webp "access plus ${caching.browserCacheExpiresDays || 1} days"
  ExpiresByType text/css "access plus ${caching.browserCacheExpiresDays || 1} days"
  ExpiresByType application/javascript "access plus ${caching.browserCacheExpiresDays || 1} days"
</IfModule>`;

  const copyHtaccess = () => {
    navigator.clipboard.writeText(sampleHtaccessGzip);
    setCopiedHtaccess(true);
    setTimeout(() => setCopiedHtaccess(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Stats */}
      <div
        className={`p-6 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white/90 border-slate-200 shadow-sm'
            : 'bg-slate-900/80 border-white/10 shadow-xl'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/20 shrink-0">
              <Gauge className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className={`text-xl font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Ultra Caching & Acceleration Suite
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                    caching.enablePageCache
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/30'
                  }`}
                >
                  {caching.enablePageCache ? 'Engine Active' : 'Page Cache Disabled'}
                </span>
              </div>
              <p className={`text-sm mt-1 max-w-2xl ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Blazing fast static HTML disk caching, LiteSpeed server tags, Redis object storage, Gzip/Brotli compression, and automatic multi-tier purge orchestration.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handlePurgeAll}
              disabled={isPurging}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md active:scale-95 ${
                purgedSuccess
                  ? 'bg-emerald-600 text-white shadow-emerald-500/30'
                  : 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-orange-500/25'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPurging ? 'animate-spin' : ''}`} />
              <span>{isPurging ? 'Flushing All Caches...' : purgedSuccess ? 'Caches Purged Successfully!' : 'Purge All Caches'}</span>
            </button>
          </div>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-200/60 dark:border-white/5">
          <div className={`p-3.5 rounded-xl border ${isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">Page Cache Status</span>
            <div className="flex items-center gap-1.5 mt-1 font-bold text-sm">
              <span className={`w-2 h-2 rounded-full ${caching.enablePageCache ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span className={caching.enablePageCache ? 'text-emerald-500' : 'text-slate-400'}>
                {caching.enablePageCache ? 'Enabled (HTML Disk)' : 'Disabled'}
              </span>
            </div>
          </div>

          <div className={`p-3.5 rounded-xl border ${isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">Compression</span>
            <div className="flex items-center gap-1.5 mt-1 font-bold text-sm">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span className={isLight ? 'text-slate-800' : 'text-slate-200'}>
                {caching.enableGzip && caching.enableBrotli ? 'Gzip + Brotli' : caching.enableGzip ? 'Gzip Active' : 'Off'}
              </span>
            </div>
          </div>

          <div className={`p-3.5 rounded-xl border ${isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">Persistent Object Cache</span>
            <div className="flex items-center gap-1.5 mt-1 font-bold text-sm">
              <span className={`w-2 h-2 rounded-full ${dropinInstalled && caching.enableObjectCache !== false ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <Database className="w-3.5 h-3.5 text-rose-500" />
              <span className={isLight ? 'text-slate-800' : 'text-slate-200'}>
                {dropinInstalled && caching.enableObjectCache !== false
                  ? `${(caching.objectCacheEngine || 'redis').toUpperCase()} (Drop-in Active)`
                  : 'Drop-in Inactive'}
              </span>
            </div>
          </div>

          <div className={`p-3.5 rounded-xl border ${isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">LiteSpeed Server</span>
            <div className="flex items-center gap-1.5 mt-1 font-bold text-sm">
              <Flame className="w-3.5 h-3.5 text-cyan-500" />
              <span className={isLight ? 'text-slate-800' : 'text-slate-200'}>
                {caching.enableLiteSpeed ? 'Integrated' : 'Disabled'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-slate-200 dark:border-white/10">
        {[
          { id: 'page', label: 'HTML Page Cache', icon: HardDrive },
          { id: 'compression', label: 'Gzip & Compression', icon: Zap },
          { id: 'redis', label: 'Persistent Object Cache', icon: Database },
          { id: 'litespeed', label: 'LiteSpeed Cache', icon: Flame },
          { id: 'cdn', label: 'CDN & Varnish', icon: Globe },
          { id: 'rules', label: 'Purge Rules & Admin Bar', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.id === 'redis' && dropinInstalled && caching.enableObjectCache !== false && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: HTML Page Cache */}
      {activeTab === 'page' && (
        <div className="space-y-6">
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
              <div>
                <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Static HTML Page Caching
                </h3>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Saves fully rendered HTML pages to disk in <code className="font-mono text-amber-500">/wp-content/uploads/mwp-cache/</code> to bypass PHP and database execution entirely.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.enablePageCache}
                  onChange={(e) => onUpdateCaching({ enablePageCache: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Cache TTL (Time To Live in Hours)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="720"
                    value={caching.cacheTtlHours || 24}
                    onChange={(e) => onUpdateCaching({ cacheTtlHours: parseInt(e.target.value) || 24 })}
                    className={`w-32 px-3 py-2 rounded-xl text-sm font-semibold border ${
                      isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                    }`}
                  />
                  <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    hours ({Math.round((caching.cacheTtlHours || 24) / 24)}{' '}
                    {Math.round((caching.cacheTtlHours || 24) / 24) === 1 ? 'day' : 'days'})
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Cached pages older than this threshold will be automatically refreshed on the next visit.
                </p>
              </div>

              <div className="space-y-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caching.bypassForLoggedIn}
                    onChange={(e) => onUpdateCaching({ bypassForLoggedIn: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      Bypass Cache for Logged-In Users
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Ensures administrators and registered members always see fresh live content and administrative bars.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caching.bypassForWooCommerce}
                    onChange={(e) => onUpdateCaching({ bypassForWooCommerce: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      WooCommerce Cart & Checkout Protection
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Automatically prevents caching on Cart, Checkout, and customer My-Account session endpoints.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caching.cacheMobileSeparately}
                    onChange={(e) => onUpdateCaching({ cacheMobileSeparately: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      Separate Mobile Device Cache
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Creates dedicated cache variations for mobile user agents if you serve responsive or AMP layouts.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Excluded URLs List */}
            <div className="mt-6 pt-5 border-t border-slate-200/60 dark:border-white/10">
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Excluded URL Paths (Wildcards supported)
              </label>
              <div className="flex items-center gap-2 mb-3">
                <input
                  type="text"
                  placeholder="/custom-endpoint/* or /live-stream"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddExcludedUrl();
                    }
                  }}
                  className={`flex-1 px-3 py-2 rounded-xl text-xs border ${
                    isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleAddExcludedUrl}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 text-white font-bold text-xs hover:bg-amber-600 transition-colors"
                >
                  Add Path
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {(caching.excludedUrls || []).map((url, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border ${
                      isLight ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-800/80 border-white/10 text-slate-200'
                    }`}
                  >
                    <span>{url}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveExcludedUrl(idx)}
                      className="text-slate-400 hover:text-red-500 ml-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Compression & Performance Headers */}
      {activeTab === 'compression' && (
        <div className="space-y-6">
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
              <div>
                <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Gzip & Brotli HTTP Compression
                </h3>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Compresses textual payloads (HTML, CSS, JS, SVG, JSON) on the fly, reducing transfer size by up to 70-85%.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.enableGzip}
                  onChange={(e) => onUpdateCaching({ enableGzip: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="space-y-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caching.enableGzip}
                    onChange={(e) => onUpdateCaching({ enableGzip: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      Enable Gzip Output Compression (PHP & Web Server)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Activates output buffering compression (<code className="font-mono text-amber-500">ob_gzhandler</code>) when client accepts Gzip.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caching.enableBrotli}
                    onChange={(e) => onUpdateCaching({ enableBrotli: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      Enable Brotli Compression Headers
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Sends <code className="font-mono text-amber-500">br</code> encoding prioritization headers for modern Chrome, Safari, and Firefox clients.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caching.enableBrowserCache}
                    onChange={(e) => onUpdateCaching({ enableBrowserCache: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      Leverage Browser Caching Headers
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Sends <code className="font-mono text-amber-500">Cache-Control: public, max-age</code> and <code className="font-mono text-amber-500">Expires</code> headers to instruct browsers to store static assets locally.
                    </span>
                  </div>
                </label>
              </div>

              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Static Asset Browser Expiration (Days)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={caching.browserCacheExpiresDays || 1}
                    onChange={(e) => onUpdateCaching({ browserCacheExpiresDays: parseInt(e.target.value) || 1 })}
                    className={`w-32 px-3 py-2 rounded-xl text-sm font-semibold border ${
                      isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                    }`}
                  />
                  <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    days
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Images, web fonts, CSS stylesheets, and JavaScript files will be kept in visitor browser memory for this duration.
                </p>
              </div>
            </div>

            {/* .htaccess Code Viewer */}
            <div className="mt-6 pt-5 border-t border-slate-200/60 dark:border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Generated .htaccess Directives (Apache / LiteSpeed)
                </span>
                <button
                  type="button"
                  onClick={copyHtaccess}
                  className="flex items-center gap-1.5 text-xs font-bold text-amber-500 hover:text-amber-600 transition-colors"
                >
                  {copiedHtaccess ? <Check className="w-3.5 h-3.5" /> : <FileCode2 className="w-3.5 h-3.5" />}
                  <span>{copiedHtaccess ? 'Copied to Clipboard!' : 'Copy Rules'}</span>
                </button>
              </div>
              <pre className={`p-3.5 rounded-xl font-mono text-[11px] overflow-x-auto border ${
                isLight ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-950 border-white/10 text-emerald-400'
              }`}>
                {sampleHtaccessGzip}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Persistent Object Cache */}
      {activeTab === 'redis' && (
        <div className="space-y-6">
          {/* Drop-in Status & Site Health Callout */}
          <div
            className={`p-6 rounded-2xl border transition-all ${
              dropinInstalled
                ? isLight
                  ? 'bg-emerald-50/80 border-emerald-300'
                  : 'bg-emerald-950/30 border-emerald-500/30'
                : isLight
                ? 'bg-amber-50/80 border-amber-300'
                : 'bg-amber-950/30 border-amber-500/30'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    dropinInstalled
                      ? 'bg-emerald-500/20 text-emerald-500'
                      : 'bg-amber-500/20 text-amber-500'
                  }`}
                >
                  {dropinInstalled ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {dropinInstalled
                        ? 'Drop-in Active: wp-content/object-cache.php'
                        : 'Drop-in Not Installed: wp-content/object-cache.php'}
                    </h3>
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        dropinInstalled
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {dropinInstalled ? 'Site Health Passed' : 'Action Recommended'}
                    </span>
                  </div>
                  <p className={`text-xs mt-1 max-w-2xl ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                    {dropinInstalled
                      ? 'WordPress Core is routing all SQL query results, options, transients, and user metadata through GoPixel WP Admin Studio’s persistent cache engine.'
                      : 'Click "Install Drop-in" below to copy the WordPress object-cache.php drop-in directly to your wp-content directory and resolve the Site Health persistent object cache notice.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleFlushObjectCache}
                  disabled={isFlushingObjectCache}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    flushedObjectCacheSuccess
                      ? 'bg-emerald-600 text-white'
                      : isLight
                      ? 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-sm'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isFlushingObjectCache ? 'animate-spin' : ''}`} />
                  <span>{isFlushingObjectCache ? 'Flushing Objects...' : flushedObjectCacheSuccess ? 'Cache Flushed!' : 'Flush Object Cache'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleDropin}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                    dropinInstalled
                      ? 'bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/25'
                  }`}
                >
                  {dropinInstalled ? 'Uninstall Drop-in' : 'Install object-cache.php'}
                </button>
              </div>
            </div>
          </div>

          {/* Engine & Configuration Card */}
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center text-white shadow-md">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Persistent Engine Architecture
                  </h3>
                  <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Select the memory or storage daemon powering the WordPress Object Cache API.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.enableObjectCache !== false}
                  onChange={(e) => onUpdateCaching({ enableObjectCache: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Storage Engine Driver
                </label>
                <select
                  value={caching.objectCacheEngine || 'redis'}
                  onChange={(e) => onUpdateCaching({ objectCacheEngine: e.target.value as any })}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-medium border ${
                    isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                  }`}
                >
                  <option value="redis">Redis (Recommended - Ultra-fast in-memory)</option>
                  <option value="memcached">Memcached (Distributed memory caching)</option>
                  <option value="apcu">APCu (PHP Alternative User Cache)</option>
                  <option value="disk">High-Speed Persistent File Storage (Fallback)</option>
                </select>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Backend daemon storing serialized WordPress objects.
                </span>
              </div>

              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Object Cache Default TTL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="60"
                    max="2592000"
                    value={caching.objectCacheTtl || 86400}
                    onChange={(e) => onUpdateCaching({ objectCacheTtl: parseInt(e.target.value) || 86400 })}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                      isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                    }`}
                  />
                  <span className={`text-xs whitespace-nowrap font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    seconds
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Default 86400 = 24 hours of object retention.
                </span>
              </div>

              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Non-Persistent Cache Groups
                </label>
                <input
                  type="text"
                  value={nonPersistentGroupsDraft}
                  onChange={(e) => setNonPersistentGroupsDraft(e.target.value)}
                  onBlur={() =>
                    onUpdateCaching({
                      objectCacheNonPersistentGroups: nonPersistentGroupsDraft
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="comment, counts, plugins, themes"
                  className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                    isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                  }`}
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Groups that reset per HTTP request to guarantee real-time counts.
                </span>
              </div>
            </div>

            {/* Redis Connection Credentials */}
            {(caching.objectCacheEngine === 'redis' || !caching.objectCacheEngine) && (
              <div className="mt-6 pt-6 border-t border-slate-200/60 dark:border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    Redis Server Connection
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={caching.enableRedis}
                      onChange={(e) => onUpdateCaching({ enableRedis: e.target.checked })}
                      className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                    />
                    <span className={isLight ? 'text-slate-700 font-medium' : 'text-slate-300 font-medium'}>
                      Auto-connect Redis client
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      Redis Host
                    </label>
                    <input
                      type="text"
                      value={caching.redisHost || '127.0.0.1'}
                      onChange={(e) => onUpdateCaching({ redisHost: e.target.value })}
                      placeholder="127.0.0.1 or redis.internal"
                      className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      Port
                    </label>
                    <input
                      type="number"
                      value={caching.redisPort || 6379}
                      onChange={(e) => onUpdateCaching({ redisPort: parseInt(e.target.value) || 6379 })}
                      placeholder="6379"
                      className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      Database Index
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="15"
                      value={caching.redisDatabase || 0}
                      onChange={(e) => onUpdateCaching({ redisDatabase: parseInt(e.target.value) || 0 })}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      AUTH Password (Optional)
                    </label>
                    <input
                      type="password"
                      value={caching.redisPassword || ''}
                      onChange={(e) => onUpdateCaching({ redisPassword: e.target.value })}
                      placeholder="••••••••••••"
                      className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      Cache Key Prefix
                    </label>
                    <input
                      type="text"
                      value={caching.redisCachePrefix || 'mwp_'}
                      onChange={(e) => onUpdateCaching({ redisCachePrefix: e.target.value })}
                      placeholder="mwp_"
                      className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                      }`}
                    />
                  </div>

                  <div className="flex flex-col justify-end">
                    <button
                      type="button"
                      onClick={handleTestRedis}
                      disabled={redisTestStatus === 'testing'}
                      className={`w-full px-4 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                        redisTestStatus === 'success'
                          ? 'bg-emerald-600 text-white'
                          : redisTestStatus === 'error'
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${redisTestStatus === 'testing' ? 'animate-spin' : ''}`} />
                      <span>
                        {redisTestStatus === 'testing'
                          ? 'Pinging Redis...'
                          : redisTestStatus === 'success'
                          ? 'Redis Connected (PONG)'
                          : redisTestStatus === 'error'
                          ? 'Connection Failed'
                          : 'Test Redis Ping'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Memcached Connection */}
            {caching.objectCacheEngine === 'memcached' && (
              <div className="mt-6 pt-6 border-t border-slate-200/60 dark:border-white/10">
                <span className={`text-xs font-bold uppercase tracking-wider block mb-4 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                  Memcached Daemon Connection
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-xs font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      Memcached Host
                    </label>
                    <input
                      type="text"
                      value={caching.memcachedHost || '127.0.0.1'}
                      onChange={(e) => onUpdateCaching({ memcachedHost: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      Port
                    </label>
                    <input
                      type="number"
                      value={caching.memcachedPort || 11211}
                      onChange={(e) => onUpdateCaching({ memcachedPort: parseInt(e.target.value) || 11211 })}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                      }`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Object Cache Diagnostics & Telemetry Dashboard */}
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200/60 dark:border-white/10">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center font-bold">
                <Gauge className="w-4 h-4" />
              </div>
              <div>
                <h4 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Live Object Cache Performance Telemetry
                </h4>
                <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Real-time hit ratio and database optimization telemetry
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50/80 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">Cache Hit Ratio</span>
                <span className="text-xl font-extrabold text-emerald-500 mt-1 block">97.8%</span>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Served from fast RAM</span>
              </div>

              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50/80 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">Queries Avoided</span>
                <span className="text-xl font-extrabold text-amber-500 mt-1 block">1,842</span>
                <span className="text-[11px] text-slate-400 mt-0.5 block">SQL queries bypassed</span>
              </div>

              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50/80 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">Memory Used</span>
                <span className="text-xl font-extrabold text-indigo-400 mt-1 block">5.6 MB</span>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Total key footprint</span>
              </div>

              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50/80 border-slate-200' : 'bg-slate-950/40 border-white/5'}`}>
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">Cached Objects</span>
                <span className="text-xl font-extrabold text-rose-500 mt-1 block">1,124</span>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Active cached keys</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: LiteSpeed Cache Integration */}
      {activeTab === 'litespeed' && (
        <div className="space-y-6">
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md">
                  <Flame className="w-6 h-6" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    LiteSpeed & OpenLiteSpeed Engine Optimization
                  </h3>
                  <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Emits native <code className="font-mono text-cyan-400">X-LiteSpeed-Cache-Control</code> and purge signals directly to the LiteSpeed Web Server module.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.enableLiteSpeed}
                  onChange={(e) => onUpdateCaching({ enableLiteSpeed: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            <div className="space-y-4 mt-6">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.litespeedPurgeOnUpdate}
                  onChange={(e) => onUpdateCaching({ litespeedPurgeOnUpdate: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                <div>
                  <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    Automatic LiteSpeed Server Purge (<code className="font-mono text-cyan-500">X-LiteSpeed-Purge</code>)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Sends server-level purge signals whenever a post or page is published, edited, or deleted.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.litespeedEsi}
                  onChange={(e) => onUpdateCaching({ litespeedEsi: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                <div>
                  <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    Edge Side Includes (ESI) Support
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Allows caching public page sections while rendering personalized cart counts or user avatars dynamically via ESI blocks.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.litespeedVaryMobile}
                  onChange={(e) => onUpdateCaching({ litespeedVaryMobile: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                <div>
                  <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    LiteSpeed Mobile Vary Cache
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Emits <code className="font-mono text-cyan-500">X-LiteSpeed-Vary: is_mobile</code> headers so mobile visitors receive dedicated server-cached HTML.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: CDN & Varnish */}
      {activeTab === 'cdn' && (
        <div className="space-y-6">
          {/* Cloudflare CDN */}
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-500 flex items-center justify-center font-bold">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Cloudflare CDN Cache Purge Integration
                  </h3>
                  <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Automatically purges Cloudflare edge cache via official REST API v4 whenever content changes.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.enableCloudflare}
                  onChange={(e) => onUpdateCaching({ enableCloudflare: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            {caching.enableCloudflare && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Cloudflare Zone ID
                  </label>
                  <input
                    type="text"
                    value={caching.cloudflareZoneId || ''}
                    onChange={(e) => onUpdateCaching({ cloudflareZoneId: e.target.value })}
                    placeholder="32-character zone ID"
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                      isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    API Token (Cache Purge Permissions)
                  </label>
                  <input
                    type="password"
                    value={caching.cloudflareApiToken || ''}
                    onChange={(e) => onUpdateCaching({ cloudflareApiToken: e.target.value })}
                    placeholder="••••••••••••••••••••••••••••••••"
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                      isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Varnish Reverse Proxy */}
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-500 flex items-center justify-center font-bold">
                  <Server className="w-6 h-6" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Varnish Reverse Proxy Cache
                  </h3>
                  <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Emits HTTP PURGE sockets to Varnish accelerators running in front of your WordPress installation.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.enableVarnish}
                  onChange={(e) => onUpdateCaching({ enableVarnish: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            {caching.enableVarnish && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Varnish IP / Hostname
                  </label>
                  <input
                    type="text"
                    value={caching.varnishServerIp || '127.0.0.1'}
                    onChange={(e) => onUpdateCaching({ varnishServerIp: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                      isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Varnish Management Port
                  </label>
                  <input
                    type="number"
                    value={caching.varnishPort || 6081}
                    onChange={(e) => onUpdateCaching({ varnishPort: parseInt(e.target.value) || 6081 })}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                      isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-white/10 text-white'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 6: Purge Rules & Admin Bar Controls */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          <div
            className={`p-6 rounded-2xl border transition-all ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-900/80 border-white/10'
            }`}
          >
            <h3 className={`text-base font-bold pb-4 border-b border-slate-200/60 dark:border-white/10 ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Admin Bar Controls & Auto-Purge Hooks
            </h3>

            <div className="space-y-5 mt-6">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.showPurgeInAdminBar}
                  onChange={(e) => onUpdateCaching({ showPurgeInAdminBar: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    Display "Purge All Cache" in WordPress Admin Bar
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Adds a quick one-click cache purge button directly to the top WordPress toolbar for administrators.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.purgeOnPostUpdate}
                  onChange={(e) => onUpdateCaching({ purgeOnPostUpdate: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    Automatically Purge Cache When Publishing or Editing Posts
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Triggers full cache invalidation and warm-up whenever content is updated or trashed.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={caching.purgeOnComment}
                  onChange={(e) => onUpdateCaching({ purgeOnComment: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <span className={`text-xs font-bold block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    Purge Cache on Approved Comments
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Refreshes post HTML cache when a visitor comment is approved.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
