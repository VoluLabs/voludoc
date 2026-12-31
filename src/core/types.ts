/**
 * Core type definitions for the Markdown Folder-to-Site Content Compiler.
 * Strict separation of concerns:
 * Filesystem -> Content Tree / Index -> Page Semantics -> Navigation -> Collections -> Compiled Site Model
 */

// ==========================================
// 1. Source Content Tree Model (Filesystem)
// ==========================================

export interface BaseNode {
  id: string;
  sourcePath: string;
  relativePath: string;
  name: string;
}

export interface FolderNode extends BaseNode {
  type: 'folder';
  children: ContentNode[];
}

export interface FileNode extends BaseNode {
  type: 'file';
  slug: string;
  content: string;
  rawContent: string;
  frontmatter: Record<string, unknown>;
}

export interface AssetNode extends BaseNode {
  type: 'asset';
  extension: string;
  mimeType: string;
  size?: number;
  rawContent?: string;
}

export type ContentNode = FolderNode | FileNode | AssetNode;

// ==========================================
// 2. Content Semantics & Frontmatter Model
// ==========================================

export type ContentKind = 'page' | 'post' | 'collection';

export interface CollectionFilter {
  kind?: ContentKind;
  categories?: string[];
  tags?: string[];
  publishedAfter?: string;
  publishedBefore?: string;
}

export type SortField = 'publishedAt' | 'title' | 'order';
export type SortDirection = 'asc' | 'desc';

export interface CollectionSort {
  field: SortField;
  direction?: SortDirection;
}

export interface CollectionQuery {
  filter?: CollectionFilter;
  sort?: CollectionSort;
  limit?: number;
  pageSize?: number; // Phase 2: Page size for pagination helper chunks
}

export interface BaseFrontmatterData {
  kind?: ContentKind;
  title?: string;
  description?: string;
  layout?: string;
  order?: number;
  hidden?: boolean;
  slug?: string;
  redirect_from?: string | string[];
  redirectFrom?: string | string[];
  [key: string]: unknown;
}

export interface PostFrontmatterData extends BaseFrontmatterData {
  kind: 'post';
  publishedAt?: string;
  categories?: string[];
  tags?: string[];
}

export interface CollectionFrontmatterData extends BaseFrontmatterData {
  kind: 'collection';
  filter?: CollectionFilter;
  sort?: CollectionSort;
  limit?: number;
  pageSize?: number;
}

export type FrontmatterData = BaseFrontmatterData | PostFrontmatterData | CollectionFrontmatterData;

// ==========================================
// 3. Resolved Canonical Content Model (Content Index)
// ==========================================

export interface HeadingNode {
  id: string; // Slugified anchor id e.g. 'getting-started'
  title: string; // Text heading
  level: number; // 1 to 6 (h1 - h6)
  children?: HeadingNode[]; // Hierarchical nested heading children
}

export interface ReadingTime {
  words: number;
  minutes: number;
  text: string;
}

export interface Diagnostic {
  level: 'warning' | 'error' | 'info';
  message: string;
  sourcePath?: string;
  targetPath?: string;
  rule: string;
  line?: number;
  column?: number;
  suggestion?: string;
}

export interface BaseResolvedContent {
  id: string; // Canonical content ID (e.g. 'pages/home', 'posts/compiler', 'collections/engineering')
  sourcePath: string;
  relativePath: string;
  slug: string;
  title: string;
  description?: string;
  excerpt?: string; // Auto-generated or custom excerpt summary
  layout?: string;
  content: string; // Markdown body content
  frontmatter: Record<string, unknown>;
  order?: number;
  hidden: boolean;
  toc?: HeadingNode[]; // Structured Table of Contents
  readingTime?: ReadingTime; // Estimated reading metrics
  links?: string[]; // Outbound canonical content IDs linked from this document
  backlinks?: string[]; // Inbound canonical content IDs that link to this document
  tags?: string[];
  category?: string;
  categories?: string[];
  locale?: string;
  unlocalizedSlug?: string;
}

export interface ResolvedPage extends BaseResolvedContent {
  kind: 'page';
}

export interface ResolvedPost extends BaseResolvedContent {
  kind: 'post';
  publishedAt?: string;
  categories: string[];
  tags: string[];
}

export interface CollectionPage {
  pageNumber: number; // 1-indexed (1, 2, 3...)
  itemIds: string[]; // Canonical IDs of content items on this page
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface CollectionPagination {
  pageSize: number;
  totalPages: number;
  totalItems: number;
  pages: CollectionPage[];
}

export interface ResolvedCollection extends BaseResolvedContent {
  kind: 'collection';
  query: CollectionQuery;
  items: string[]; // Canonical IDs of matching resolved content
  pagination?: CollectionPagination; // Phase 2: Calculated pagination chunks
}

export type ResolvedContent = ResolvedPage | ResolvedPost | ResolvedCollection;

// Legacy alias for backwards compatibility
export type ResolvedMetadata = ResolvedContent;

// ==========================================
// 4. Asset Manifest Model
// ==========================================

export interface AssetManifestItem {
  id: string; // Canonical asset ID e.g. 'images/architecture.svg' or 'assets/logo.png'
  sourcePath: string;
  relativePath: string;
  name: string;
  extension: string; // '.png', '.svg', '.pdf', etc.
  mimeType: string; // 'image/png', 'image/svg+xml', etc.
  size?: number; // In bytes (when available)
  rawContent?: string | Uint8Array; // In-memory or buffer content when available
  referencedBy?: string[]; // Canonical content IDs that reference this asset
}

// ==========================================
// 5. Content Index Interface
// ==========================================

export interface ContentIndex {
  getById(id: string): ResolvedContent | undefined;
  getByPath(pathOrSlug: string): ResolvedContent | undefined;
  all(): ResolvedContent[];
  findByKind(kind: ContentKind): ResolvedContent[];
}

// ==========================================
// 6. Configuration Model (Presentation Only)
// ==========================================

export interface NavigationConfigItem {
  source?: string; // Source file or folder path (optional for virtual groups / dynamic queries)
  title?: string;
  description?: string;
  icon?: string; // User-defined icon or emoji string
  badge?: string; // User-defined badge string
  hidden?: boolean;
  order?: number;
  href?: string;
  query?: CollectionQuery; // Dynamic collection query to populate child items
  collection?: CollectionQuery; // Alias for query
  children?: NavigationConfigItem[];
  [key: string]: unknown;
}

export interface AutoDiscoveryConfig {
  enabled?: boolean; // Default true (if false, unconfigured files are not auto-discovered into navigation)
  exclude?: string[]; // Folder names or path prefixes to exclude from automatic navigation discovery (e.g. ['posts', 'drafts/*'])
}

export interface SearchIndexConfig {
  enabled?: boolean; // Default true
  indexHeadings?: boolean; // Index at heading granularity (default: true)
  minHeadingDepth?: number; // Minimum heading level to index (default: 2)
  maxHeadingDepth?: number; // Maximum heading level to index (default: 4)
  maxSnippetLength?: number; // Maximum text snippet length per record (default: 240)
}

export interface SearchRecord {
  id: string; // Unique record ID (e.g. "guides/getting-started" or "guides/getting-started#prerequisites")
  documentId: string; // Canonical content item ID
  slug: string; // Document permalink
  url: string; // Full relative or absolute URL (e.g. "/guides/getting-started#prerequisites")
  title: string; // Document or heading title
  heading?: string; // Subheading text if chunked by heading
  anchor?: string; // Section anchor slug (e.g. "prerequisites")
  content: string; // Plain-text extracted content snippet
  kind: ContentKind;
  tags?: string[];
  category?: string;
  section?: string;
  hierarchy: string[]; // Breadcrumb trail e.g. ["Guides", "Getting Started", "Prerequisites"]
  tokens?: string[]; // Normalized keywords for fast client-side filtering
}

export interface SearchResult {
  record: SearchRecord;
  score: number; // Relevance score
  matchField: 'title' | 'heading' | 'tags' | 'content';
  snippetHtml?: string; // Highlighted match snippet
}

export interface LinkConfig {
  validate?: boolean; // Validate internal links against ContentIndex (default: true)
  onBrokenLink?: 'warn' | 'error' | 'ignore'; // Action on broken links (default: 'warn')
  rewriteRelativeLinks?: boolean; // Rewrite relative paths to canonical URLs (default: false)
}

export interface LocaleConfig {
  code: string; // e.g. 'en', 'vi', 'fr', 'es'
  label: string; // e.g. 'English', 'Tiếng Việt', 'Français', 'Español'
  lang?: string; // BCP 47 language tag e.g. 'en-US', 'vi-VN', 'fr-FR', 'es-ES'
  dir?: 'ltr' | 'rtl'; // Text direction (default: 'ltr')
  title?: string; // Localized site title
  description?: string; // Localized site description
  path?: string; // Content subfolder name (defaults to code)
  dict?: Record<string, string>; // Localized UI string overrides
  navigation?: NavigationConfigItem[]; // Explicit per-locale navigation tree
}

export interface AnnouncementConfig {
  id?: string; // Unique key for dismissal persistence (auto-derived from text if omitted)
  text: string; // Banner copy
  linkText?: string; // Optional CTA link label
  linkHref?: string; // Optional CTA link URL
  dismissible?: boolean; // Allow users to dismiss (default: true)
  tone?: 'accent' | 'subtle' | 'warning'; // Visual tone (default: 'accent')
}

export interface SiteConfig {
  title?: string;
  description?: string;
  baseUrl?: string;
  siteUrl?: string; // Full public origin URL (e.g. "https://docs.example.com") for canonical URLs, sitemap & RSS
  theme?: string; // Default theme ID (e.g. "docs", "portfolio", "developer", "workspace")
  favicon?: string; // Relative or absolute favicon path (e.g. "assets/favicon.svg")
  ogImage?: string; // Default social share card image (og:image / twitter:image)
  cleanUrls?: boolean; // Emit folder-style clean URLs (about/index.html -> /about/)
  generateTagPages?: boolean; // Auto-generate tag archive pages whenever content has tags (default: true)
  generateLlmsTxt?: boolean; // Auto-generate /llms.txt index for AI agents & LLMs (default: true)
  announcement?: AnnouncementConfig; // Optional site-wide dismissible announcement banner
  redirects?: Record<string, string>; // Static redirect map (e.g. { "/old-url": "/new-url" })
  defaultLocale?: string; // Default locale code (default: 'en')
  locales?: Record<string, Partial<LocaleConfig>> | Array<Partial<LocaleConfig> & { code: string }>; // Configured locales
  dict?: Record<string, string>; // Global UI dictionary overrides
  customCss?: string | string[]; // Custom stylesheet path(s) e.g. "custom.css"
  customJs?: string | string[]; // Custom script path(s) e.g. "custom.js"
  navigation?: NavigationConfigItem[];
  autoDiscovery?: AutoDiscoveryConfig; // Control automatic sidebar fallback discovery
  ordering?: {
    foldersFirst?: boolean;
    autoDiscovery?: AutoDiscoveryConfig;
  };
  links?: LinkConfig;
  search?: SearchIndexConfig;
  [key: string]: unknown;
}

// ==========================================
// 7. Navigation Tree Model (Presentation Layer)
// ==========================================

export type NavigationItemType = 'page' | 'section' | 'group';

export interface NavigationItem {
  id: string; // Unique deterministic navigation ID
  type: NavigationItemType;
  title: string;
  description?: string;
  icon?: string; // User-configured icon (from frontmatter or config item)
  badge?: string; // User-configured badge (from frontmatter or config item)
  href?: string;
  sourceId?: string; // Canonical content ID if source-backed
  relativePath?: string;
  order?: number;
  hidden?: boolean;
  children?: NavigationItem[];
}

// ==========================================
// 8. Manifest & Compilation Output Model
// ==========================================

export interface ManifestStats {
  totalPages: number;
  totalPosts: number;
  totalCollections: number;
  totalSections: number;
  hiddenPages: number;
  brokenLinks?: number;
  totalAssets?: number;
  searchRecords?: number;
}

export interface ContentManifest {
  title: string;
  description?: string;
  baseUrl?: string;
  defaultLocale?: string;
  locales?: Record<string, LocaleConfig>;
  generatedAt: string;
  stats: ManifestStats;
  content: ResolvedContent[];
  assets?: AssetManifestItem[];
  navigation: NavigationItem[];
  searchIndex?: SearchRecord[];
  diagnostics?: Diagnostic[];
  siteConfig?: SiteConfig;
}

export interface CompilerOptions {
  contentDir: string;
  configPath?: string;
  outputPath?: string;
  searchIndexPath?: string; // Optional standalone search index JSON export
  generateSearchIndex?: boolean | SearchIndexConfig; // Force generate search index (default: true)
  virtualFiles?: Record<string, string>; // In-memory filesystem for tests & UI
}

export interface CompilationResult {
  manifest: ContentManifest;
  contentTree: FolderNode;
  contentIndex: ContentIndex;
  assets: AssetManifestItem[];
  searchIndex?: SearchRecord[];
  diagnostics: Diagnostic[];
  config: SiteConfig;
  configPath?: string;
}
