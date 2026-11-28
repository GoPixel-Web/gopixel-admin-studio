export type GlassPreset = 
  // Dark Themes
  | 'cyber-violet'
  | 'aurora-emerald'
  | 'frosted-dark'
  | 'sunset-coral'
  | 'ocean-cyan'
  | 'velvet-crimson'
  | 'obsidian-gold'
  // Lite / Light Themes
  | 'porcelain-clean'
  | 'nordic-frost'
  | 'pure-ivory'
  | 'lavender-mist'
  | 'slate-clean';

export type ThemeMode = 'dark' | 'light';

export interface ThemeSettings {
  enabled: boolean; // Master toggle: when false, ZERO visual changes are applied to WP Admin
  mode: ThemeMode; // 'dark' | 'light'
  preset: GlassPreset;
  primaryColor: string;
  accentColor: string;
  glassBlur: number; // 4 to 24px
  glassOpacity: number; // 0.2 to 0.95
  borderOpacity: number; // 0.05 to 0.4
  sidebarWidth: number; // 180 to 300px
  isCollapsed: boolean;
  adminLogoUrl: string;
  adminLogoPosition: 'menu-top' | 'admin-bar' | 'both';
  customFooterLeft: string;
  customFooterRight: string;
  enableVibrantGlows: boolean;
  hideWpLogo: boolean;
  hideUpdatesCount: boolean;
  hideCommentsIcon: boolean;
  hideNewContentMenu: boolean;
  hideHowdyGreeting: boolean;
  hideScreenOptions: boolean;
  hideHelpTab: boolean;
  hideAdminBarFrontend: boolean;
  hideAdminBarRoles: string[]; // ['subscriber', 'customer']
  hideAdminNoticesInDrawer: boolean;
  activePluginsFirst: boolean;
  mediaInfiniteScroll: boolean;
}

export interface CustomAdminBarItem {
  id: string;
  title: string;
  url: string;
  targetBlank: boolean;
  icon: string;
  parent?: string;
}

export interface CustomPostType {
  id: string;
  slug: string;
  singular: string;
  plural: string;
  icon: string;
  description: string;
  isPublic: boolean;
  hasArchive: boolean;
  showInRest: boolean; // Gutenberg support
  hierarchical: boolean;
  menuPosition: number;
  supports: string[]; // ['title', 'editor', 'thumbnail', 'excerpt', 'custom-fields', 'page-attributes']
  taxonomies: string[];
}

export interface CustomTaxonomy {
  id: string;
  slug: string;
  singular: string;
  plural: string;
  hierarchical: boolean; // true = category, false = tag
  postTypes: string[];
  showInRest: boolean;
}

export type FieldType = 
  | 'text' 
  | 'textarea' 
  | 'wysiwyg' 
  | 'number' 
  | 'select' 
  | 'checkbox' 
  | 'toggle' 
  | 'color' 
  | 'image' 
  | 'date' 
  | 'relationship' 
  | 'repeater';

export interface CustomField {
  id: string;
  name: string;
  label: string;
  type: FieldType;
  instructions?: string;
  required: boolean;
  defaultValue?: string;
  options?: string[]; // for select/checkbox
  subFields?: CustomField[]; // for repeater
}

export interface FieldGroup {
  id: string;
  title: string;
  locationPostTypes: string[];
  locationOptionsPages?: string[]; // options page slugs this group renders its form on
  fields: CustomField[];
  integrations: {
    bricks: boolean;
    breakdance: boolean;
    oxygen: boolean;
    elementor: boolean;
    wpml: boolean;
    translatePress: boolean;
  };
}

export interface OptionsPage {
  id: string;
  menuTitle: string;
  pageTitle: string;
  slug: string;
  icon: string;
  capability: string;
}

export interface MenuVisibilityRule {
  id: string;
  menu: string;          // top-level menu slug, e.g. "themes.php" or "edit.php?post_type=portfolio"
  submenu?: string;      // optional submenu slug; empty = the whole top-level menu
  mode: 'hide' | 'show'; // "hide" = hidden for the listed roles; "show" = only the listed roles keep it
  roles: string[];       // WordPress role slugs the rule applies to
}

export interface WhiteLabelSettings {
  enabled: boolean;                    // master switch; when off, no white-label output at all
  brandName: string;                   // replaces "WordPress"; empty = site name
  brandUrl: string;                    // brand link target; empty = home URL
  brandLogoUrl: string;                // admin-bar / login logo; empty = text brand
  adminBarLogo: 'keep' | 'replace' | 'hide';
  removeWpBarItems: boolean;           // remove WordPress.org / About / Docs / Support / Feedback nodes
  replaceFooter: boolean;              // replace "Thank you for creating with WordPress."
  footerText: string;                  // custom left footer text; empty = brand name + rights
  hideWpVersion: boolean;              // hide the WordPress version in the footer
  replaceAdminTitles: boolean;         // replace "WordPress" in browser tab titles
  replaceWpStrings: boolean;           // replace "WordPress" in core admin strings (default domain only)
  replaceLoginBranding: boolean;       // replace login logo link, title and heading with the brand
  removeLoginBackLink: boolean;        // hide "Back to site" on wp-login
  removeLoginLanguageSwitcher: boolean;// hide the login language switcher
  hideDashboardNews: boolean;          // remove the WordPress News / Events and News widget
  hideDashboardAtAGlance: boolean;     // remove the At a Glance widget (shows the WP version)
  removeWelcomePanel: boolean;         // remove the dashboard welcome panel
  removeUpdateUi: boolean;             // hide the Updates menu + admin-bar link from non-administrators
  replaceEmailFromName: boolean;       // replace the default "WordPress" mail sender name
  emailFromName: string;               // custom sender name; empty = brand name
  renameStudio: boolean;               // replace "GoPixel" in the Studio menu and pages
  studioName: string;                  // replacement studio name; empty = brand name
}

export interface GeoFirewallSettings {
  enabled: boolean;
  mode: 'block' | 'allow';
  countries: string[];          // ISO 3166-1 alpha-2 codes
  message: string;              // shown on the 403 block screen
  useCloudflareHeader: boolean; // trust CF-IPCountry when the site is behind Cloudflare
  lookupApi: boolean;           // fallback IP -> country lookup when no Cloudflare header is present
}

export interface CodeSnippet {
  id: string;
  title: string;
  type: 'css' | 'scss' | 'js' | 'html' | 'php';
  location: 'admin' | 'frontend' | 'everywhere';
  code: string;
  enabled: boolean;
  priority: number;
}

export interface RedirectRule {
  id: string;
  sourceUrl: string;
  targetUrl: string;
  statusCode: 301 | 302 | 307 | 410;
  isRegex: boolean;
  isWildcard: boolean;
  enabled: boolean;
  hits: number;
}

export interface SecuritySettings {
  limitLoginAttempts: boolean;
  maxAttempts: number;
  lockoutMinutes: number;
  passwordPolicy: {
    enabled: boolean;
    minLength: number;
    requireUppercase: boolean;
    requireLowercase: boolean;
    requireNumbers: boolean;
    requireSpecialChars: boolean;
  };
  captcha: {
    enabled: boolean;
    provider: 'altcha' | 'recaptcha_v2' | 'recaptcha_v3' | 'turnstile';
    siteKey: string;
    secretKey: string;
    applyTo: {
      login: boolean;
      registration: boolean;
      lostPassword: boolean;
      comments: boolean;
      woocommerce: boolean;
    };
  };
  twoFactor: {
    enabled: boolean;
    roles: string[];
    methods: ('totp' | 'email' | 'recovery')[];
    gracePeriodDays: number;
  };
  obfuscateAuthorSlugs: boolean;
  obfuscateEmailAddresses: boolean;
  disableXmlRpc: boolean;
}

export interface LoginCustomizerSettings {
  changeLoginUrl: boolean;
  loginSlug: string; // e.g., 'secret-portal'
  loginRedirect404: boolean;
  wooCommerceCompat: boolean;
  loginIdType: 'both' | 'username' | 'email';
  useSiteIdentity: boolean;
  customLogoUrl: string;
  logoPosition: 'left' | 'center' | 'right';
  logoWidth: number;
  logoHeight: number;
  logoUrl: string;
  enableCustomHtml: boolean;
  customHtmlContent: string;
  customHtmlPosition: 'above-form' | 'below-form';
  backgroundType: 'glass' | 'gradient' | 'image' | 'solid';
  backgroundColor: string;
  backgroundImageUrl: string;
  dynamicLoginMenuItem: boolean;
  loginMenuText: string;
  logoutMenuText: string;
  showRegistrationColumn: boolean;
  showLastLoginColumn: boolean;
  roleRedirects: {
    role: string;
    loginRedirect: string;
    logoutRedirect: string;
  }[];
  disabledUserIds: string[];
}

export interface BloatOptimizerSettings {
  disableGutenberg: boolean;
  disableGutenbergPostTypes: string[];
  disableBlockAssetsFrontend: boolean;
  disableComments: boolean;
  disableCommentsPostTypes: string[];
  disableRestApiNonAuth: boolean;
  disableFeeds: boolean;
  disableEmbeds: boolean;
  disableAllUpdates: boolean;
  disableAuthorArchives: boolean;
  // Smaller components
  disableGeneratorMeta: boolean;
  disableVersionNumber: boolean;
  disableWlwManifest: boolean;
  disableRsdLink: boolean;
  disableShortlink: boolean;
  disableDashiconsFrontend: boolean;
  disableEmojis: boolean;
  disableJqueryMigrate: boolean;
  disableBlockWidgetsScreen: boolean;
  disableNativeLazyLoad: boolean;
  disableApplicationPasswords: boolean;
  disableSiteAdminEmailVerification: boolean;
  disableEmailOnPasswordChange: boolean;
  disableFileEditor: boolean;
}

export interface MaintenanceSettings {
  enabled: boolean;
  pageTitle: string;
  browserTabTitle: string;
  heading: string;
  content: string;
  bgType: 'glass-pattern' | 'aurora' | 'deep-space';
  bgColor: string;
  bgImageUrl: string;
  customCss: string;
  useExistingPageId?: number;
  excludedUrls: string[]; // e.g. ['/api/*', '/stripe/*']
  bypassRoles: string[]; // ['administrator', 'editor']
}

export interface CachingSettings {
  // Page / HTML Disk Cache
  enablePageCache: boolean;
  cacheTtlHours: number;
  cacheMobileSeparately: boolean;
  preloadCache: boolean;
  bypassForLoggedIn: boolean;
  bypassForWooCommerce: boolean;
  excludedUrls: string[];

  // Compression & Performance Headers
  enableGzip: boolean;
  enableBrotli: boolean;
  enableBrowserCache: boolean;
  browserCacheExpiresDays: number;

  // Persistent Object Cache (WordPress Site Health Standard)
  enableObjectCache: boolean;
  objectCacheEngine: 'redis' | 'memcached' | 'apcu' | 'disk';
  objectCacheDropinInstalled: boolean;
  objectCacheNonPersistentGroups: string[];
  objectCacheTtl: number;
  objectCacheStrictSiteHealth: boolean;

  // Redis Object Caching
  enableRedis: boolean;
  redisHost: string;
  redisPort: number;
  redisPassword?: string;
  redisDatabase: number;
  redisTimeout: number;
  redisCachePrefix: string;

  // LiteSpeed Cache Integration
  enableLiteSpeed: boolean;
  litespeedPurgeOnUpdate: boolean;
  litespeedEsi: boolean;
  litespeedVaryMobile: boolean;

  // Memcached Object Caching (Alternative)
  enableMemcached: boolean;
  memcachedHost: string;
  memcachedPort: number;

  // Reverse Proxy CDN & Varnish
  enableCloudflare: boolean;
  cloudflareZoneId?: string;
  cloudflareApiToken?: string;
  enableVarnish: boolean;
  varnishServerIp: string;
  varnishPort: number;

  // Admin Controls & Auto-Purge
  showPurgeInAdminBar: boolean;
  purgeOnPostUpdate: boolean;
  purgeOnComment: boolean;
}

export interface UtilitiesSettings {
  enableSvgUpload: boolean;
  svgAllowedRoles: string[];
  enableAvifUpload: boolean;
  enableContentDuplication: boolean;
  enableDragDropOrder: boolean;
  enableNavMenuDuplicator: boolean;
  redirect404ToHome: boolean;
  redirect404CustomUrl: string;
  showSystemSummary: boolean;
  searchEnginesWarning: boolean;
  disabledDashboardWidgets: string[];
}

export interface PluginConfig {
  theme: ThemeSettings;
  customBarItems: CustomAdminBarItem[];
  postTypes: CustomPostType[];
  taxonomies: CustomTaxonomy[];
  fieldGroups: FieldGroup[];
  optionsPages: OptionsPage[];
  menuRules: MenuVisibilityRule[];
  firewall: GeoFirewallSettings;
  whiteLabel: WhiteLabelSettings;
  snippets: CodeSnippet[];
  customAdminCss: string;
  customFrontendCss: string;
  customHeadCode: string;
  customBodyCode: string;
  customFooterCode: string;
  customBodyClass: string;
  adsTxt: string;
  appAdsTxt: string;
  robotsTxt: string;
  redirects: RedirectRule[];
  security: SecuritySettings;
  login: LoginCustomizerSettings;
  optimizer: BloatOptimizerSettings;
  caching: CachingSettings;
  maintenance: MaintenanceSettings;
  utilities: UtilitiesSettings;
}
