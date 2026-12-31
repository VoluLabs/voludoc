import type { ContentManifest, ResolvedContent, NavigationItem, AssetManifestItem } from '../core/types.js';

export interface ThemeMeta {
  id: string;
  name: string;
  description: string;
  author?: string;
  version?: string;
  category: 'portfolio' | 'docs' | 'blog' | 'minimal' | 'landing';
  extends?: string;
}

export interface ThemeRenderContext {
  manifest: ContentManifest;
  currentPage: ResolvedContent;
  allPages: ResolvedContent[];
  navigation: NavigationItem[];
  assets: AssetManifestItem[];
  siteTitle: string;
  baseUrl: string;
  siteUrl?: string; // Public origin URL (e.g. "https://docs.example.com")
  canonicalUrl?: string; // Full canonical URL for the current page
  cleanUrls?: boolean; // Whether clean trailing-slash URLs (about/index.html -> /about/) are active
  themeConfig?: Record<string, unknown>;
  customCss?: string[]; // Relative CSS paths (e.g. ['custom.css'])
  customStyles?: string; // Inlined CSS rules from custom.css/style.css
  customJs?: string[]; // Relative JS paths (e.g. ['custom.js'])
  customScripts?: string; // Inlined JS from custom.js/script.js
  layouts?: Record<string, string>; // Discovered custom layout templates (name -> HTML)
  components?: Record<string, string>; // Discovered custom component templates (name -> HTML)
  currentLocale?: import('../core/types.js').LocaleConfig;
  locales?: import('../core/types.js').LocaleConfig[];
  translations?: Array<{ locale: import('../core/types.js').LocaleConfig; url: string; isCurrent: boolean }>;
  dict?: Record<string, string>;
}

/**
 * Pluggable Theme Definition interface.
 * Anyone can create a new theme by implementing this interface.
 */
export interface SiteTheme {
  meta: ThemeMeta;
  /**
   * Generates the CSS styles for the theme.
   */
  renderStyles(): string;
  /**
   * Generates the client-side JavaScript for the theme (search, theme toggle, mobile nav).
   */
  renderScripts(): string;
  /**
   * Renders the complete HTML document for a specific content page.
   */
  renderPage(context: ThemeRenderContext): string;
  /**
   * Optional custom 404 page generator.
   */
  renderNotFound?(context: Omit<ThemeRenderContext, 'currentPage'>): string;
}

export interface SiteGeneratorOptions {
  theme?: string; // Theme ID (defaults to 'portfolio')
  customTheme?: SiteTheme; // Direct custom theme implementation (plugin)
  customCss?: string | string[]; // Override or specify custom CSS files
  customJs?: string | string[]; // Override or specify custom JS files
  cname?: string; // Custom domain for CNAME file
  baseUrl?: string; // e.g. "/my-repo/" for GitHub Pages project site
  siteUrl?: string; // Public origin URL (e.g. "https://docs.example.com") for canonical, sitemap, RSS
  outputDir?: string; // Directory to write to (for Node.js)
  includeSearchIndex?: boolean;
  cleanUrls?: boolean; // Emit folder-style clean URLs (about/index.html -> /about/)
  generateTagPages?: boolean; // Auto-generate /tags/ archive pages (default: true)
  generateLlmsTxt?: boolean; // Auto-generate /llms.txt index (default: true)
}

export interface GeneratedSiteFile {
  path: string; // Relative file path in site output, e.g. "index.html", "about/index.html", "assets/style.css"
  content: string | Uint8Array;
  mimeType: string;
}

export interface SiteGenerationResult {
  files: GeneratedSiteFile[];
  stats: {
    totalPages: number;
    totalFiles: number;
    themeUsed: string;
    generatedAt: string;
  };
}
