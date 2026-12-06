# Developer Instructions & Workspace Directives

## Versioning & Build Directive
- **Current Baseline Version**: `1.0.0` (or `1.0`).
- **Mandatory Rule**: With every build or major update, continuously increment the version number in `src/version.ts` and `package.json` (e.g., 1.0.1, 1.0.2, etc.).
- **Synchronization**:
  - Keep `APP_VERSION` and `PLUGIN_VERSION` in `src/version.ts` in sync.
  - Keep `package.json` `"version"` in sync.
  - Keep `MWPAS_VERSION` and the `* Version: ` header in `gopixel-wp-admin-studio.php` in sync.
  - Keep `Stable tag:` and changelog in `readme.txt` in sync.
  - Keep plugin tags in `gopixel-wp-admin-studio.php` matching: `admin theme, glassmorphism, custom post types, acf alternative, security, login customizer, bloat cleaner, cache, dark mode, redis, code snippets, white label`.
  - WordPress.org allows at most five readme tags, so `readme.txt` `Tags:` carries the first five of that list in a deliberately trimmed form: `admin theme, dark mode, custom post types, security, cache`.
