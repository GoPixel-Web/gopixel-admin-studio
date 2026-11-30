import { PluginConfig } from '../types';
import { INITIAL_CONFIG } from './initialConfig';

/**
 * Demo content used only by the builder app's fresh (unsaved) state so the
 * studio opens with a populated showcase.
 *
 * The shipped INITIAL_CONFIG stays intentionally empty/safe: it is what the
 * generated plugin serves to WordPress on first activation. Only the builder
 * showcase uses DEMO_CONFIG, so no demo post types, fields, snippets,
 * redirects or custom code are ever generated into the release ZIP.
 */
export const DEMO_CONFIG: PluginConfig = {
  ...INITIAL_CONFIG,
  postTypes: [
    {
      id: 'cpt-portfolio',
      slug: 'portfolio',
      singular: 'Portfolio Project',
      plural: 'Portfolio Projects',
      icon: 'briefcase',
      description: 'Case studies, visual client deliverables, and portfolio entries.',
      isPublic: true,
      hasArchive: true,
      showInRest: true,
      hierarchical: false,
      menuPosition: 20,
      supports: ['title', 'editor', 'thumbnail', 'excerpt', 'custom-fields'],
      taxonomies: ['portfolio-category', 'skills-used'],
    },
    {
      id: 'cpt-testimonials',
      slug: 'testimonials',
      singular: 'Client Testimonial',
      plural: 'Client Testimonials',
      icon: 'message-square',
      description: 'Customer ratings, client feedback quotes, and verification badges.',
      isPublic: true,
      hasArchive: false,
      showInRest: true,
      hierarchical: false,
      menuPosition: 22,
      supports: ['title', 'editor', 'thumbnail'],
      taxonomies: ['service-type'],
    },
  ],
  taxonomies: [
    {
      id: 'tax-portfolio-category',
      slug: 'portfolio-category',
      singular: 'Project Category',
      plural: 'Project Categories',
      hierarchical: true,
      postTypes: ['portfolio'],
      showInRest: true,
    },
    {
      id: 'tax-skills-used',
      slug: 'skills-used',
      singular: 'Skill / Tech',
      plural: 'Skills & Technologies',
      hierarchical: false,
      postTypes: ['portfolio'],
      showInRest: true,
    },
  ],
  fieldGroups: [
    {
      id: 'fg-project-meta',
      title: 'Project Case Study Details',
      locationPostTypes: ['portfolio'],
      integrations: {
        bricks: true,
        breakdance: true,
        oxygen: true,
        elementor: true,
        wpml: true,
        translatePress: true,
      },
      fields: [
        {
          id: 'client_name',
          name: 'client_name',
          label: 'Client / Company Name',
          type: 'text',
          instructions: 'Legal organization or brand name for this project.',
          required: true,
          defaultValue: 'Acme International Corp.',
        },
        {
          id: 'project_year',
          name: 'project_year',
          label: 'Delivery Year',
          type: 'number',
          required: false,
          defaultValue: '2026',
        },
        {
          id: 'live_url',
          name: 'live_url',
          label: 'Live Production Website URL',
          type: 'text',
          required: false,
          defaultValue: 'https://example.com',
        },
        {
          id: 'highlight_color',
          name: 'highlight_color',
          label: 'Accent Brand Hex',
          type: 'color',
          required: false,
          defaultValue: '#8b5cf6',
        },
        {
          id: 'featured_stats',
          name: 'featured_stats',
          label: 'Key Metric Callout',
          type: 'text',
          instructions: 'e.g. "+340% conversion increase"',
          required: false,
          defaultValue: '+280% organic engagement',
        },
      ],
    },
    ...INITIAL_CONFIG.fieldGroups,
  ],
  snippets: [
    {
      id: 'snip-smooth-scroll',
      title: 'Modern CSS Smooth Scrolling & Selection',
      type: 'css',
      location: 'frontend',
      code: `html { scroll-behavior: smooth; }\n::selection { background: #8b5cf6; color: #ffffff; }`,
      enabled: true,
      priority: 10,
    },
    {
      id: 'snip-console-badge',
      title: 'Console Security Watermark',
      type: 'js',
      location: 'frontend',
      code: `console.log("%c⚡ GoPixel WP Admin Studio Running", "background: #8b5cf6; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;");`,
      enabled: true,
      priority: 20,
    },
    {
      id: 'snip-login-logo-url',
      title: 'Fix Login Logo URL to Site Homepage',
      type: 'php',
      location: 'everywhere',
      code: `add_filter('login_headerurl', fn() => home_url('/'));`,
      enabled: true,
      priority: 5,
    },
  ],
  customAdminCss: `/* Custom Glass Enhancements in WP-Admin */
#wpadminbar {
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}
.wrap h1 {
  font-weight: 700;
  letter-spacing: -0.02em;
}`,
  customFrontendCss: `/* Custom Frontend Utility Overrides */
.admin-bar-custom-banner {
  display: flex;
  align-items: center;
}`,
  customHeadCode: `<!-- Meta Pixel & GTM Snippet placeholder -->\n<meta name="generator-security" content="protected">`,
  customBodyCode: `<!-- Body tracking scripts -->`,
  customFooterCode: `<!-- Global Footer scripts -->`,
  customBodyClass: 'wp-glass-experience modern-ui-v2',
  adsTxt: `google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0`,
  appAdsTxt: `google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0`,
  robotsTxt: `User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\nSitemap: https://yoursite.com/sitemap_index.xml`,
  redirects: [
    {
      id: 'red-old-blog',
      sourceUrl: '/old-news/(.*)',
      targetUrl: '/blog/$1',
      statusCode: 301,
      isRegex: true,
      isWildcard: false,
      enabled: true,
      hits: 142,
    },
    {
      id: 'red-temp-promo',
      sourceUrl: '/blackfriday',
      targetUrl: '/special-offer',
      statusCode: 302,
      isRegex: false,
      isWildcard: false,
      enabled: true,
      hits: 58,
    },
  ],
  login: {
    ...INITIAL_CONFIG.login,
    customLogoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80',
    backgroundImageUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1600&auto=format&fit=crop&q=80',
    customHtmlContent:
      '<div class="mwp-login-announcement" style="background: rgba(139, 92, 246, 0.15); border: 1px solid rgba(139, 92, 246, 0.3); border-radius: 12px; padding: 12px; margin-bottom: 16px; color: #cbd5e1; font-size: 13px; text-align: center;">\n  <strong style="color: #ffffff; display: block; margin-bottom: 4px;">Authorized Personnel Only</strong>\n  Welcome to our secure administrative portal. Please enter your credentials below.\n</div>',
    roleRedirects: [
      {
        role: 'administrator',
        loginRedirect: '/wp-admin/',
        logoutRedirect: '/admin-portal?loggedout=true',
      },
      {
        role: 'subscriber',
        loginRedirect: '/my-account/',
        logoutRedirect: '/',
      },
    ],
  },
  utilities: {
    ...INITIAL_CONFIG.utilities,
    disabledDashboardWidgets: ['dashboard_quick_press', 'dashboard_primary'],
  },
};
