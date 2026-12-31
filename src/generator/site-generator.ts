import type { ContentManifest, NavigationItem, ResolvedContent } from '../core/types.js';
import { themeRegistry } from './theme-registry.js';
import type { GeneratedSiteFile, SiteGenerationResult, SiteGeneratorOptions, ThemeRenderContext } from './types.js';
import {
  applyBuiltInThemeSlotOverrides,
  discoverCustomComponents,
  discoverCustomLayouts,
  discoverCustomTheme,
  expandCustomComponents,
  renderCustomLayout,
} from './custom-engine.js';
import {
  detectLocales,
  getI18nDictionary,
  resolvePageLocale,
  resolveTargetLocaleUrl,
} from './i18n.js';
import {
  escapeHtml,
  injectAnnouncementBanner,
  renderHead,
  renderRedirectPageHtml,
} from './themes/base/html.js';
import { buildUserTokenOverridesCss, injectUserTokenOverrides } from './design-tokens.js';
import {
  COLLECTION_FEED_PLACEHOLDER,
  injectCollectionFeedIntoHtml,
  renderCollectionFeedHtml,
} from './collection-renderer.js';
import {
  HOMEPAGE_SECTIONS_PLACEHOLDER,
  injectHomepageSectionsStyles,
  renderHomepageSectionsHtml,
  type HomepageSection,
} from './homepage-sections.js';

function escapeXml(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function joinPublicUrl(siteOrigin: string, basePath: string, relPath: string, cleanUrls = false): string {
  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  const cleanBase = basePath.startsWith('http://') || basePath.startsWith('https://')
    ? ''
    : basePath.replace(/\/+$/, '').replace(/^\/+/, '');

  let cleanRel = relPath.replace(/^\/+/, '');
  let trailingSlash = false;
  if (cleanRel === 'index.html') {
    cleanRel = '';
    trailingSlash = true;
  } else if (cleanUrls && cleanRel.endsWith('/index.html')) {
    cleanRel = cleanRel.slice(0, -'/index.html'.length);
    trailingSlash = true;
  }

  const pathParts = [cleanBase, cleanRel].filter(Boolean);
  let pathStr = pathParts.length > 0 ? `/${pathParts.join('/')}` : '/';
  if (trailingSlash && !pathStr.endsWith('/')) {
    pathStr += '/';
  }

  if (cleanOrigin) {
    return `${cleanOrigin}${pathStr}`;
  }
  return pathStr;
}

function slugifyTag(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeNavigationForCleanUrls(items: NavigationItem[]): NavigationItem[] {
  return items.map((item) => {
    const children = item.children ? normalizeNavigationForCleanUrls(item.children) : undefined;
    let href = item.href;
    const isExternal =
      typeof href === 'string' &&
      (href.startsWith('http://') ||
        href.startsWith('https://') ||
        href.startsWith('mailto:') ||
        href.startsWith('#'));

    if (!isExternal) {
      if (href) {
        const stripped = href.replace(/^\/+/, '').replace(/\/+$/, '');
        if (stripped === '' || stripped === 'index' || stripped === 'index.html') {
          href = '/';
        } else if (stripped.endsWith('/index.html')) {
          href = `/${stripped.slice(0, -'/index.html'.length)}/`;
        } else if (stripped.endsWith('.html')) {
          href = `/${stripped.slice(0, -'.html'.length)}/`;
        } else {
          href = `/${stripped}/`;
        }
      } else if (!children || children.length === 0) {
        const src = (item.sourceId || item.relativePath || '')
          .replace(/^\/+/, '')
          .replace(/\.(md|markdown|html)$/i, '')
          .replace(/\/index$/i, '');
        href = src === '' || src === 'index' ? '/' : `/${src}/`;
      }
    }

    return {
      ...item,
      href,
      children,
    };
  });
}

/**
 * Filters navigation tree to only include items belonging to the target locale.
 */
/**
 * Helper to sort pages naturally for navigation sidebar:
 * 1. Home page / index first
 * 2. Frontmatter order attribute (asc)
 * 3. Numeric filename prefix (01-..., 02-...)
 * 4. Alphabetical title
 */
function sortPagesForNavigation(pages: ResolvedContent[]): ResolvedContent[] {
  return [...pages].sort((a, b) => {
    const aIsHome = a.unlocalizedSlug === '' || a.slug === '' || a.slug === 'index' || a.relativePath.endsWith('index.md');
    const bIsHome = b.unlocalizedSlug === '' || b.slug === '' || b.slug === 'index' || b.relativePath.endsWith('index.md');
    if (aIsHome && !bIsHome) return -1;
    if (!aIsHome && bIsHome) return 1;

    const aOrder = typeof a.order === 'number' ? a.order : (typeof (a.frontmatter as Record<string, unknown> | undefined)?.order === 'number' ? (a.frontmatter as Record<string, unknown>).order as number : 9999);
    const bOrder = typeof b.order === 'number' ? b.order : (typeof (b.frontmatter as Record<string, unknown> | undefined)?.order === 'number' ? (b.frontmatter as Record<string, unknown>).order as number : 9999);
    if (aOrder !== bOrder) return aOrder - bOrder;

    const aNumMatch = a.relativePath.match(/(?:^|\/)(\d+)[-_.]/);
    const bNumMatch = b.relativePath.match(/(?:^|\/)(\d+)[-_.]/);
    if (aNumMatch && bNumMatch) {
      const aNum = parseInt(aNumMatch[1], 10);
      const bNum = parseInt(bNumMatch[1], 10);
      if (aNum !== bNum) return aNum - bNum;
    } else if (aNumMatch && !bNumMatch) {
      return -1;
    } else if (!aNumMatch && bNumMatch) {
      return 1;
    }

    return (a.title || '').localeCompare(b.title || '');
  });
}

function getItemUnlocalizedSlug(item: NavigationItem, locales: Array<{ code: string; path?: string }>): string {
  const raw = (item.sourceId || item.relativePath || item.href || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.(md|markdown|html)$/i, '');
  if (!raw || raw === 'index') return '';
  const segs = raw.split('/');
  if (locales.some((l) => l.code.toLowerCase() === segs[0].toLowerCase() || (l.path && l.path.toLowerCase() === segs[0].toLowerCase()))) {
    const remaining = segs.slice(1);
    if (remaining.length === 0 || (remaining.length === 1 && (remaining[0] === 'index' || remaining[0] === 'readme'))) return '';
    return remaining.map((s) => s.replace(/^\d+[-_.]\s*/, '').toLowerCase()).join('/').replace(/\/index$/, '');
  }
  return segs.map((s) => s.replace(/^\d+[-_.]\s*/, '').toLowerCase()).join('/').replace(/\/index$/, '');
}

/**
 * Filters and structures navigation items for the active locale.
 * Supports:
 * - Direct locale-specific navigation from config.yaml (e.g. locales.vi.navigation)
 * - Locale group sections (e.g. group with source: "vi" or title: "Tiếng Việt")
 * - Smart cross-locale page mapping (inherits hierarchy, titles and links for translated docs)
 * - Missing page filtering (only shows pages that actually exist in the target language)
 * - Auto-discovery & natural sorting (Home first, order, numeric prefix)
 */
function filterNavigationForLocale(
  items: NavigationItem[] | undefined,
  targetLocale: string,
  defaultLocale: string,
  locales: Array<{ code: string; path?: string }>,
  pagesInTargetLocale: ResolvedContent[],
  siteConfig?: Record<string, unknown>
): NavigationItem[] {
  const isDefault = targetLocale.toLowerCase() === defaultLocale.toLowerCase();
  const targetLocObj = locales.find((l) => l.code.toLowerCase() === targetLocale.toLowerCase());
  const targetPrefix = `${(targetLocObj?.path || targetLocale).toLowerCase()}/`;

  // 1. Explicit locale-specific navigation defined in config.yaml under locales.<locale>.navigation
  let explicitLocaleConfig: Record<string, unknown> | undefined;
  if (siteConfig?.locales) {
    if (Array.isArray(siteConfig.locales)) {
      explicitLocaleConfig = siteConfig.locales.find(
        (l: any) => l && l.code && l.code.toLowerCase() === targetLocale.toLowerCase()
      ) as Record<string, unknown> | undefined;
    } else if (typeof siteConfig.locales === 'object') {
      const explicitLocales = siteConfig.locales as Record<string, Record<string, unknown>>;
      explicitLocaleConfig = explicitLocales[targetLocale] || explicitLocales[targetLocale.toLowerCase()];
    }
  }

  if (explicitLocaleConfig && Array.isArray(explicitLocaleConfig.navigation) && explicitLocaleConfig.navigation.length > 0) {
    const rawNav = explicitLocaleConfig.navigation as Array<{ source?: string; sourceId?: string; id?: string; title?: string; href?: string; items?: unknown[] }>;
    const parseExplicitNav = (navArr: typeof rawNav): NavigationItem[] => {
      return navArr.map((it) => {
        const itemSource = (it.source || it.sourceId || '').trim();
        const normSource = itemSource.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.(md|markdown)$/i, '');
        const unlocSource = normSource.toLowerCase().startsWith(targetPrefix.toLowerCase())
          ? normSource.slice(targetPrefix.length)
          : normSource;

        const matchingPage = pagesInTargetLocale.find((p) => {
          const pRelNorm = p.relativePath.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.(md|markdown)$/i, '');
          const pUnlocNorm = (p.unlocalizedSlug || '').replace(/^\/+/, '');
          const pSlugNorm = (p.slug || '').replace(/^\/+/, '');
          return (
            p.relativePath === itemSource ||
            p.id === itemSource ||
            pRelNorm === normSource ||
            pUnlocNorm === unlocSource ||
            pSlugNorm === normSource ||
            (unlocSource === '' && pUnlocNorm === '') ||
            (unlocSource === 'index' && pUnlocNorm === '')
          );
        });
        const hasChildren = Array.isArray(it.items) && it.items.length > 0;
        return {
          id: matchingPage?.id || it.id || it.source || it.title || 'nav-item',
          type: (hasChildren ? 'group' : 'page') as 'group' | 'page',
          title: it.title || matchingPage?.title || 'Page',
          href: it.href || (matchingPage ? (isDefault ? (matchingPage.unlocalizedSlug === '' ? 'index.html' : `${matchingPage.unlocalizedSlug}.html`) : (matchingPage.unlocalizedSlug === '' ? `${targetLocale}/index.html` : `${targetLocale}/${matchingPage.unlocalizedSlug}.html`)) : undefined),
          sourceId: matchingPage?.id || it.source,
          relativePath: matchingPage?.relativePath || it.source,
          children: hasChildren ? parseExplicitNav(it.items as typeof rawNav) : undefined,
        };
      });
    };
    return parseExplicitNav(rawNav);
  }

  const hasExplicitNav =
    (Array.isArray(siteConfig?.navigation) && siteConfig.navigation.length > 0) ||
    Boolean(explicitLocaleConfig && Array.isArray(explicitLocaleConfig.navigation) && explicitLocaleConfig.navigation.length > 0);

  // 2. Direct group matching in global items (e.g. configured group with source: "vi" or title: "Tiếng Việt")
  if (items && items.length > 0) {
    const directMatch = items.find((it) => {
      if (hasExplicitNav && it.id?.startsWith('auto:')) {
        return false;
      }
      const norm = (it.sourceId || it.relativePath || it.href || it.title || '').toLowerCase().replace(/^\/+/, '');
      return norm === targetLocale.toLowerCase() || norm === (targetLocObj?.path || '').toLowerCase();
    });
    if (directMatch && directMatch.children && directMatch.children.length > 0) {
      return directMatch.children;
    }
  }

  // 3. Smart filtering & mapping of global navigation items
  const matchedPageIds = new Set<string>();

  const filterAndMapItems = (navItems: NavigationItem[]): NavigationItem[] => {
    const result: NavigationItem[] = [];

    for (const item of navItems) {
      if (hasExplicitNav && item.id?.startsWith('auto:')) {
        continue;
      }

      const itemPath = (item.relativePath || item.sourceId || item.href || '').toLowerCase().replace(/\\/g, '/').replace(/^\/+/, '');

      if (isDefault) {
        // Exclude pages that explicitly belong to other locale subfolders
        const belongsToOtherLocale = locales.some(
          (l) => l.code !== defaultLocale && itemPath.startsWith(`${(l.path || l.code).toLowerCase()}/`)
        );
        if (!belongsToOtherLocale) {
          const children = item.children ? filterAndMapItems(item.children) : undefined;
          if (item.sourceId) matchedPageIds.add(item.sourceId);
          result.push({
            ...item,
            children,
          });
        }
      } else {
        // For non-default locale:
        // Case A: Item already starts with target prefix (e.g. "vi/guides/install.md")
        if (itemPath.startsWith(targetPrefix)) {
          const matchingPage = pagesInTargetLocale.find(
            (p) => p.relativePath.toLowerCase() === itemPath || p.id.toLowerCase().includes(itemPath)
          );
          if (matchingPage) matchedPageIds.add(matchingPage.id);
          const children = item.children ? filterAndMapItems(item.children) : undefined;
          const pageH1 = matchingPage?.toc?.find((h) => h.level === 1)?.title || matchingPage?.content.match(/^#\s+(.+)$/m)?.[1]?.trim();
          const localizedTitle = (matchingPage?.frontmatter?.title as string) || pageH1 || matchingPage?.title || item.title;
          result.push({
            ...item,
            title: localizedTitle,
            href: item.href || (matchingPage ? (matchingPage.unlocalizedSlug === '' ? `${targetLocale}/index.html` : `${targetLocale}/${matchingPage.unlocalizedSlug}.html`) : undefined),
            sourceId: matchingPage?.id || item.sourceId,
            relativePath: matchingPage?.relativePath || item.relativePath,
            children,
          });
        } else {
          // Case B: Cross-locale unlocalizedSlug match against target locale pages
          const itemUnlocalized = getItemUnlocalizedSlug(item, locales);
          const matchingPage = pagesInTargetLocale.find(
            (p) => (p.unlocalizedSlug || '').toLowerCase() === itemUnlocalized
          );

          const mappedChildren = item.children ? filterAndMapItems(item.children) : undefined;

          if (matchingPage) {
            matchedPageIds.add(matchingPage.id);
            const pageH1 = matchingPage.toc?.find((h) => h.level === 1)?.title || matchingPage.content.match(/^#\s+(.+)$/m)?.[1]?.trim();
            const localizedTitle = (matchingPage.frontmatter?.title as string) || pageH1 || matchingPage.title || item.title;
            result.push({
              ...item,
              id: matchingPage.id,
              title: localizedTitle,
              href: matchingPage.unlocalizedSlug === '' ? `${targetLocale}/index.html` : `${targetLocale}/${matchingPage.unlocalizedSlug}.html`,
              sourceId: matchingPage.id,
              relativePath: matchingPage.relativePath,
              order: matchingPage.order ?? item.order,
              children: mappedChildren,
            });
          } else if (mappedChildren && mappedChildren.length > 0) {
            // Keep parent category/folder if it has translated children
            result.push({
              ...item,
              children: mappedChildren,
            });
          }
        }
      }
    }

    return result;
  };

  const filtered = items && items.length > 0 ? filterAndMapItems(items) : [];

  // 4. In pure auto-discovery mode (no explicit navigation in config.yaml), discover and append remaining pages
  if (!hasExplicitNav) {
    const remainingPages = pagesInTargetLocale.filter(
      (p) => !p.hidden && !matchedPageIds.has(p.id)
    );

    if (remainingPages.length > 0) {
      const sortedRemaining = sortPagesForNavigation(remainingPages);
      // If filtered was empty, replace with sorted pages
      if (filtered.length === 0) {
        return sortedRemaining.map((p) => ({
          id: p.id,
          type: 'page' as const,
          title: p.title,
          href: isDefault
            ? (p.unlocalizedSlug === '' ? 'index.html' : `${p.unlocalizedSlug}.html`)
            : (p.unlocalizedSlug === '' ? `${targetLocale}/index.html` : `${targetLocale}/${p.unlocalizedSlug}.html`),
          sourceId: p.id,
          relativePath: p.relativePath,
          order: p.order,
        }));
      }

      // Append extra pages to navigation
      for (const p of sortedRemaining) {
        filtered.push({
          id: p.id,
          type: 'page' as const,
          title: p.title,
          href: isDefault
            ? (p.unlocalizedSlug === '' ? 'index.html' : `${p.unlocalizedSlug}.html`)
            : (p.unlocalizedSlug === '' ? `${targetLocale}/index.html` : `${targetLocale}/${p.unlocalizedSlug}.html`),
          sourceId: p.id,
          relativePath: p.relativePath,
          order: p.order,
        });
      }
    }

    // 5. Final fallback if filtered is still empty and no explicit navigation was configured
    if (filtered.length === 0 && pagesInTargetLocale.length > 0) {
      return sortPagesForNavigation(pagesInTargetLocale)
        .filter((p) => !p.hidden)
        .map((p) => ({
          id: p.id,
          type: 'page' as const,
          title: p.title,
          href: isDefault
            ? (p.unlocalizedSlug === '' ? 'index.html' : `${p.unlocalizedSlug}.html`)
            : (p.unlocalizedSlug === '' ? `${targetLocale}/index.html` : `${targetLocale}/${p.unlocalizedSlug}.html`),
          sourceId: p.id,
          relativePath: p.relativePath,
          order: p.order,
        }));
    }
  }

  return filtered;
}

/**
 * Transforms a compiled ContentManifest into a ready-to-deploy static website.
 * Supports:
 * - Built-in and folder-based pluggable themes
 * - Multilingual and multi-locale sites (root-as-default or dedicated locale folders)
 * - In-repo custom themes (theme/ or .voludoc/theme/)
 * - In-repo custom page layouts (layouts/*.html, .voludoc/layouts/*.html)
 * - In-repo reusable components & shortcodes (components/*.html, .voludoc/components/*.html)
 * - Custom CSS and JS injection & auto-discovery
 */
export function generateStaticSite(
  manifest: ContentManifest,
  options: SiteGeneratorOptions = {}
): SiteGenerationResult {
  const themeId = options.theme || (manifest.siteConfig?.theme as string) || 'portfolio';

  // 1. Resolve Theme: options.customTheme -> In-repo custom theme -> Theme Registry -> Fallback 'portfolio'
  const inRepoTheme = !options.customTheme && (!options.theme || options.theme.includes('/') || options.theme === 'custom' || options.theme === 'theme')
    ? discoverCustomTheme(manifest)
    : null;

  const theme =
    options.customTheme ||
    inRepoTheme ||
    themeRegistry.get(themeId) ||
    discoverCustomTheme(manifest) ||
    themeRegistry.get('portfolio')!;

  const baseUrl = options.baseUrl || manifest.baseUrl || '';
  const rawSiteUrl =
    options.siteUrl ||
    (typeof manifest.siteConfig?.siteUrl === 'string' ? manifest.siteConfig.siteUrl : '') ||
    (options.cname ? `https://${options.cname.trim()}` : '') ||
    (baseUrl.startsWith('http://') || baseUrl.startsWith('https://') ? baseUrl : '');
  const siteUrl = rawSiteUrl.replace(/\/+$/, '');
  const cleanUrls = options.cleanUrls ?? Boolean(manifest.siteConfig?.cleanUrls);
  const siteTitle = manifest.title || 'My Site';
  const allPages = manifest.content;
  const files: GeneratedSiteFile[] = [];

  // 2. Multilingual & Locale Detection
  const { isMultilingual, defaultLocale, locales } = detectLocales(manifest);

  // 3. Discover in-repo custom layouts and components
  const customLayouts = discoverCustomLayouts(manifest.assets);
  const customComponents = discoverCustomComponents(manifest.assets);

  // 4. Resolve custom CSS paths (from options, config, or auto-discovery in assets)
  const rawCustomCss = options.customCss || manifest.siteConfig?.customCss;
  const configuredCssList: string[] = rawCustomCss
    ? Array.isArray(rawCustomCss)
      ? rawCustomCss
      : [rawCustomCss]
    : [];

  const customCssPaths = new Set<string>(configuredCssList);

  if (configuredCssList.length === 0 && manifest.assets) {
    for (const asset of manifest.assets) {
      if (asset.extension === '.css' || asset.relativePath.endsWith('.css')) {
        customCssPaths.add(asset.relativePath);
      }
    }
  }

  const customStylesArray: string[] = [];
  if (manifest.assets) {
    for (const asset of manifest.assets) {
      if (customCssPaths.has(asset.relativePath) && asset.rawContent) {
        const text = typeof asset.rawContent === 'string' ? asset.rawContent : new TextDecoder().decode(asset.rawContent);
        customStylesArray.push(`/* Custom CSS: ${asset.relativePath} */\n${text}`);
      }
    }
  }
  const aggregatedCustomStyles = customStylesArray.length > 0 ? customStylesArray.join('\n\n') : undefined;
  const finalCustomCssList = Array.from(customCssPaths);

  // 5. Resolve custom JS paths (from options, config, or auto-discovery in assets)
  const rawCustomJs = options.customJs || manifest.siteConfig?.customJs;
  const configuredJsList: string[] = rawCustomJs
    ? Array.isArray(rawCustomJs)
      ? rawCustomJs
      : [rawCustomJs]
    : [];

  const customJsPaths = new Set<string>(configuredJsList);

  if (configuredJsList.length === 0 && manifest.assets) {
    for (const asset of manifest.assets) {
      const rel = asset.relativePath.replace(/\\/g, '/');
      if (rel === 'script.js' || rel === 'custom.js' || rel.endsWith('/custom.js') || rel.endsWith('/script.js')) {
        customJsPaths.add(asset.relativePath);
      }
    }
  }

  const customScriptsArray: string[] = [];
  if (manifest.assets) {
    for (const asset of manifest.assets) {
      if (customJsPaths.has(asset.relativePath) && asset.rawContent) {
        const text = typeof asset.rawContent === 'string' ? asset.rawContent : new TextDecoder().decode(asset.rawContent);
        customScriptsArray.push(`/* Custom JS: ${asset.relativePath} */\n${text}`);
      }
    }
  }
  const aggregatedCustomScripts = customScriptsArray.length > 0 ? customScriptsArray.join('\n\n') : undefined;
  const finalCustomJsList = Array.from(customJsPaths);

  // 6. Pre-process all pages with resolved locale metadata
  interface LocalizedPageEntry {
    raw: ResolvedContent;
    locale: string;
    unlocalizedSlug: string;
    unlocalizedPath: string;
    outPath: string;
  }

  const localizedPages: LocalizedPageEntry[] = [];
  for (const page of allPages) {
    const { locale, unlocalizedSlug, unlocalizedPath } = resolvePageLocale(page, locales, defaultLocale);
    let outPath: string;
    if (locale === defaultLocale) {
      if (unlocalizedSlug === '' || unlocalizedSlug === 'index') {
        outPath = 'index.html';
      } else {
        outPath = cleanUrls ? `${unlocalizedSlug}/index.html` : `${unlocalizedSlug}.html`;
      }
    } else {
      if (unlocalizedSlug === '' || unlocalizedSlug === 'index') {
        outPath = `${locale}/index.html`;
      } else {
        outPath = cleanUrls ? `${locale}/${unlocalizedSlug}/index.html` : `${locale}/${unlocalizedSlug}.html`;
      }
    }

    localizedPages.push({
      raw: {
        ...page,
        locale,
        unlocalizedSlug,
      },
      locale,
      unlocalizedSlug,
      unlocalizedPath,
      outPath,
    });
  }

  // 7. Pre-compile theme styles, scripts, and user --volu-* design token overrides
  const themeCompiledCss = theme.renderStyles();
  const themeCompiledJs = theme.renderScripts();
  const userTokenOverridesCss = buildUserTokenOverridesCss(
    manifest.siteConfig?.themeConfig as Record<string, unknown> | undefined
  );

  // 8. Render all HTML pages
  for (const item of localizedPages) {
    const rawPage = item.raw;
    // If repo components exist, expand them in page content before HTML generation
    const page: ResolvedContent = customComponents.size > 0
      ? {
          ...rawPage,
          content: expandCustomComponents(rawPage.content, customComponents),
        }
      : rawPage;

    const currentLocale = locales.find((l) => l.code === item.locale) || locales[0];
    const siteConfigDict = (manifest.siteConfig?.dict as Record<string, string>) || {};
    const themeConfigLabels = ((manifest.siteConfig?.themeConfig as Record<string, unknown>)?.labels as Record<string, string>) || {};
    const mergedOverrides = {
      ...siteConfigDict,
      ...themeConfigLabels,
      ...(currentLocale.dict || {}),
    };
    const dict = getI18nDictionary(currentLocale.code, mergedOverrides);

    // Cross-locale translations list for language switcher:
    const translations = isMultilingual
      ? locales.map((loc) => {
          const pagesInTarget = localizedPages.filter((p) => p.locale === loc.code).map((p) => ({
            unlocalizedSlug: p.unlocalizedSlug,
            slug: p.raw.slug,
            relativePath: p.raw.relativePath,
          }));
          const url = resolveTargetLocaleUrl(loc, item.unlocalizedSlug, pagesInTarget, defaultLocale, baseUrl, cleanUrls);
          return {
            locale: loc,
            url,
            isCurrent: loc.code === item.locale,
          };
        })
      : undefined;

    // Filter pages and navigation for the active locale
    const pagesInSameLocale = isMultilingual
      ? localizedPages.filter((p) => p.locale === item.locale).map((p) => p.raw)
      : allPages;

    const rawLocaleNavigation = isMultilingual
      ? filterNavigationForLocale(manifest.navigation, item.locale, defaultLocale, locales, pagesInSameLocale, manifest.siteConfig as Record<string, unknown> | undefined)
      : manifest.navigation;
    const localeNavigation = cleanUrls ? normalizeNavigationForCleanUrls(rawLocaleNavigation) : rawLocaleNavigation;

    const localeSearchIndex = options.includeSearchIndex === false
      ? undefined
      : isMultilingual && manifest.searchIndex
      ? manifest.searchIndex.filter((rec) => {
          const doc = manifest.content.find((c) => c.id === rec.documentId || c.relativePath === rec.documentId || c.slug === rec.slug);
          if (!doc) return item.locale === defaultLocale;
          const { locale } = resolvePageLocale(doc, locales, defaultLocale);
          return locale === item.locale;
        })
      : manifest.searchIndex;

    const isCollectionPage = page.kind === 'collection';
    const rawSections = Array.isArray(page.frontmatter?.sections)
      ? (page.frontmatter.sections as HomepageSection[])
      : [];
    const hasHomepageSections = rawSections.length > 0;

    // For collection pages, attach a placeholder marker so the rendered interactive feed
    // lands directly inside the theme's main article container regardless of theme.
    // For non-landing themes with `sections:`, also attach a placeholder so sections render everywhere.
    let renderPageObj = page;
    if (isCollectionPage) {
      renderPageObj = {
        ...renderPageObj,
        content: `${renderPageObj.content || ''}\n\n${COLLECTION_FEED_PLACEHOLDER}`,
      };
    }

    const context: ThemeRenderContext = {
      manifest: { ...manifest, searchIndex: localeSearchIndex },
      currentPage: renderPageObj,
      allPages: pagesInSameLocale,
      navigation: localeNavigation,
      assets: manifest.assets || [],
      siteTitle: currentLocale.title || siteTitle,
      baseUrl,
      siteUrl: siteUrl || undefined,
      canonicalUrl: siteUrl ? joinPublicUrl(siteUrl, baseUrl, item.outPath, cleanUrls) : undefined,
      cleanUrls,
      themeConfig: (manifest.siteConfig?.themeConfig as Record<string, unknown>) || {},
      customCss: finalCustomCssList.length > 0 ? finalCustomCssList : undefined,
      customStyles: aggregatedCustomStyles,
      customJs: finalCustomJsList.length > 0 ? finalCustomJsList : undefined,
      customScripts: aggregatedCustomScripts,
      layouts: Object.fromEntries(customLayouts),
      components: Object.fromEntries(customComponents),
      currentLocale,
      locales: isMultilingual ? locales : undefined,
      translations,
      dict,
    };

    // Check for custom layout override
    const frontmatter = page.frontmatter || {};
    const layoutName = ((frontmatter.layout as string) || (page as any).layout || '').toLowerCase();

    let html: string;
    if (layoutName && customLayouts.has(layoutName)) {
      html = renderCustomLayout(customLayouts.get(layoutName)!, context, theme, themeCompiledCss, themeCompiledJs);
    } else if (customLayouts.has('default')) {
      html = renderCustomLayout(customLayouts.get('default')!, context, theme, themeCompiledCss, themeCompiledJs);
    } else {
      html = theme.renderPage(context);
      if (customComponents.size > 0) {
        html = applyBuiltInThemeSlotOverrides(
          html,
          context,
          theme,
          themeCompiledCss,
          themeCompiledJs,
          customComponents
        );
      }
    }

    // Inject interactive collection items + filter controls for `kind: collection` pages
    if (isCollectionPage) {
      const entryById = new Map(localizedPages.map((lp) => [lp.raw.id, lp]));
      const feedHtml = renderCollectionFeedHtml(page, pagesInSameLocale, {
        baseUrl,
        cleanUrls,
        resolveItemHref: (target) => {
          const targetEntry = entryById.get(target.id);
          const outPath = targetEntry ? targetEntry.outPath : `${target.slug}.html`;
          return joinPublicUrl('', baseUrl, outPath, cleanUrls);
        },
      });
      html = injectCollectionFeedIntoHtml(html, feedHtml);
    }

    // Inject Homepage Sections styles (and render sections fallback for themes without {{{homepageSections}}})
    if (hasHomepageSections) {
      if (!html.includes('class="voludoc-homepage-sections"')) {
        const entryById = new Map(localizedPages.map((lp) => [lp.raw.id, lp]));
        const localePosts = pagesInSameLocale
          .filter((p) => p.kind === 'post' && !p.hidden)
          .sort((a, b) => {
            const da = a.kind === 'post' && a.publishedAt ? Date.parse(String(a.publishedAt)) : 0;
            const db = b.kind === 'post' && b.publishedAt ? Date.parse(String(b.publishedAt)) : 0;
            return db - da;
          })
          .map((p) => {
            const targetEntry = entryById.get(p.id);
            const outPath = targetEntry ? targetEntry.outPath : `${p.slug}.html`;
            return {
              title: p.title,
              href: joinPublicUrl('', baseUrl, outPath, cleanUrls),
              description: p.description || p.excerpt || '',
              date: p.kind === 'post' && p.publishedAt ? String(p.publishedAt).slice(0, 10) : '',
              author: p.frontmatter?.author ? String(p.frontmatter.author) : '',
              readingTime: p.readingTime?.text || '',
            };
          });
        const sectionsHtml = renderHomepageSectionsHtml(rawSections, {
          baseUrl,
          siteTitle: currentLocale.title || siteTitle,
          posts: localePosts,
        });
        if (html.includes(HOMEPAGE_SECTIONS_PLACEHOLDER)) {
          html = html.replace(HOMEPAGE_SECTIONS_PLACEHOLDER, sectionsHtml);
        } else if (/<article[^>]*>/i.test(html)) {
          html = html.replace(/(<article[^>]*>)/i, `$1\n${sectionsHtml}\n`);
        } else if (/<main[^>]*>/i.test(html)) {
          html = html.replace(/(<main[^>]*>)/i, `$1\n${sectionsHtml}\n`);
        }
      }
      html = injectHomepageSectionsStyles(html);
    }

    if (userTokenOverridesCss) {
      html = injectUserTokenOverrides(html, userTokenOverridesCss);
    }

    if (manifest.siteConfig?.announcement) {
      html = injectAnnouncementBanner(html, manifest.siteConfig.announcement, baseUrl);
    }

    files.push({
      path: item.outPath,
      content: html,
      mimeType: 'text/html',
    });

    // If sub-locale index page (e.g. vi/index.html), also provide alias vi.html for static server convenience
    if (item.locale !== defaultLocale && item.unlocalizedSlug === '') {
      files.push({
        path: `${item.locale}.html`,
        content: html,
        mimeType: 'text/html',
      });
    }
  }

  // 9. Search index JSON generation (global + per-locale if multilingual)
  if (options.includeSearchIndex !== false && manifest.searchIndex && manifest.searchIndex.length > 0) {
    // Comprehensive/default search index
    files.push({
      path: 'search-index.json',
      content: JSON.stringify(manifest.searchIndex, null, 2),
      mimeType: 'application/json',
    });

    // Per-locale search indexes when multilingual
    if (isMultilingual) {
      for (const loc of locales) {
        const recordsForLocale = manifest.searchIndex.filter((rec) => {
          const doc = manifest.content.find((c) => c.id === rec.documentId || c.relativePath === rec.documentId || c.slug === rec.slug);
          if (!doc) return loc.code === defaultLocale;
          const { locale } = resolvePageLocale(doc, locales, defaultLocale);
          return locale === loc.code;
        });

        if (recordsForLocale.length > 0) {
          files.push({
            path: `search-index-${loc.code}.json`,
            content: JSON.stringify(recordsForLocale, null, 2),
            mimeType: 'application/json',
          });
        }
      }
    }
  }

  // 10. CNAME file if domain provided
  if (options.cname) {
    files.push({
      path: 'CNAME',
      content: options.cname.trim(),
      mimeType: 'text/plain',
    });
  }

  // 11. GitHub Pages .nojekyll marker
  files.push({
    path: '.nojekyll',
    content: '',
    mimeType: 'text/plain',
  });

  // 11b. Auto-generated Tag Archive Pages (/tags/index.html + /tags/<tag>...) whenever content has tags
  const indexablePages = localizedPages.filter(
    (p) => !p.raw.hidden && p.raw.slug !== '404' && p.outPath !== '404.html'
  );
  const defaultLocaleObj = locales.find((l) => l.code === defaultLocale) || locales[0];
  const defaultDict = getI18nDictionary(defaultLocaleObj.code, {
    ...((manifest.siteConfig?.dict as Record<string, string>) || {}),
    ...(((manifest.siteConfig?.themeConfig as Record<string, unknown>)?.labels as Record<string, string>) || {}),
    ...(defaultLocaleObj.dict || {}),
  });
  const cleanBaseHref = baseUrl.replace(/\/+$/, '');
  const rootHomeHref = cleanUrls
    ? (cleanBaseHref ? `${cleanBaseHref}/` : '/')
    : (cleanBaseHref ? `${cleanBaseHref}/index.html` : '/index.html');

  const shouldGenerateTagPages =
    options.generateTagPages !== false && manifest.siteConfig?.generateTagPages !== false;
  const generatedTagOutPaths: string[] = [];

  if (shouldGenerateTagPages) {
    const tagMap = new Map<string, { label: string; slug: string; entries: LocalizedPageEntry[] }>();
    for (const entry of indexablePages) {
      const fmTags = Array.isArray(entry.raw.frontmatter?.tags)
        ? (entry.raw.frontmatter.tags as unknown[]).map(String)
        : [];
      const rawTags = Array.isArray(entry.raw.tags) && entry.raw.tags.length > 0
        ? entry.raw.tags.map(String)
        : fmTags;
      const seenForPage = new Set<string>();
      for (const rawTag of rawTags) {
        const trimmed = rawTag.trim();
        if (!trimmed) continue;
        const slug = slugifyTag(trimmed);
        if (!slug || seenForPage.has(slug)) continue;
        seenForPage.add(slug);
        if (!tagMap.has(slug)) {
          tagMap.set(slug, { label: trimmed, slug, entries: [] });
        }
        tagMap.get(slug)!.entries.push(entry);
      }
    }

    if (tagMap.size > 0) {
      const existingPaths = new Set(files.map((f) => f.path));
      const sortedTags = Array.from(tagMap.values()).sort((a, b) => a.label.localeCompare(b.label));
      const tagsIndexOutPath = cleanUrls ? 'tags/index.html' : 'tags.html';
      const tagsIndexHref = joinPublicUrl('', baseUrl, tagsIndexOutPath, cleanUrls);

      const renderTagArchiveShell = (title: string, description: string, outPath: string, bodyInner: string): string => {
        const syntheticPage: ResolvedContent = {
          id: outPath.replace(/\.html$/, ''),
          kind: 'page',
          title,
          description,
          slug: outPath.replace(/\.html$/, ''),
          sourcePath: outPath,
          relativePath: outPath,
          hidden: false,
          content: '',
          frontmatter: {},
        };
        const tagCtx: ThemeRenderContext = {
          manifest,
          currentPage: syntheticPage,
          allPages,
          navigation: cleanUrls ? normalizeNavigationForCleanUrls(manifest.navigation) : manifest.navigation,
          assets: manifest.assets || [],
          siteTitle: defaultLocaleObj.title || siteTitle,
          baseUrl,
          siteUrl: siteUrl || undefined,
          canonicalUrl: siteUrl ? joinPublicUrl(siteUrl, baseUrl, outPath, cleanUrls) : undefined,
          cleanUrls,
          themeConfig: (manifest.siteConfig?.themeConfig as Record<string, unknown>) || {},
          customCss: finalCustomCssList.length > 0 ? finalCustomCssList : undefined,
          customStyles: aggregatedCustomStyles,
          currentLocale: defaultLocaleObj,
          locales: isMultilingual ? locales : undefined,
          dict: defaultDict,
        };
        const pageHtml = `<!DOCTYPE html>
<html lang="${escapeHtml(defaultLocaleObj.lang || defaultLocaleObj.code || 'en')}" dir="${escapeHtml(defaultLocaleObj.dir || 'ltr')}">
<head>
${renderHead(tagCtx, { mermaidCdn: false, katexCdn: false })}
  <style>
${themeCompiledCss}
    .voludoc-tags-shell {
      min-height: 100vh;
      background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
      color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
      font-family: var(--font-sans, var(--volu-font-sans, 'Plus Jakarta Sans', system-ui, sans-serif));
      padding: 3rem 1.5rem 5rem;
    }
    .voludoc-tags-container {
      max-width: 820px;
      margin: 0 auto;
    }
    .voludoc-tags-nav {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 0.875rem;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin-bottom: 2rem;
    }
    .voludoc-tags-nav a {
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      text-decoration: none;
      font-weight: 600;
    }
    .voludoc-tags-nav a:hover { text-decoration: underline; }
    .voludoc-tags-header {
      margin-bottom: 2rem;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
    }
    .voludoc-tags-title {
      font-size: clamp(1.75rem, 3vw, 2.4rem);
      font-weight: 800;
      letter-spacing: -0.03em;
      margin: 0 0 0.5rem;
    }
    .voludoc-tags-subtitle {
      font-size: 0.95rem;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin: 0;
    }
    .voludoc-tag-cloud {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .voludoc-tag-card {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      padding: 0.65rem 1rem;
      border-radius: var(--volu-radius, 10px);
      border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
      background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #f8fafc)));
      color: inherit;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.925rem;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .voludoc-tag-card:hover {
      border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      transform: translateY(-1px);
    }
    .voludoc-tag-count {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 0.12rem 0.5rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent, var(--volu-accent, #2563eb)) 14%, transparent);
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
    }
    .voludoc-tag-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .voludoc-tag-article {
      padding: 1.25rem 1.4rem;
      border-radius: var(--volu-radius, 12px);
      border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
      background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #f8fafc)));
    }
    .voludoc-tag-article a {
      color: inherit;
      text-decoration: none;
      font-size: 1.125rem;
      font-weight: 700;
    }
    .voludoc-tag-article a:hover {
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
    }
    .voludoc-tag-article-meta {
      font-size: 0.8rem;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin-top: 0.3rem;
    }
    .voludoc-tag-article-desc {
      margin: 0.5rem 0 0;
      font-size: 0.925rem;
      line-height: 1.6;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
    }
  </style>
</head>
<body>
  <main class="voludoc-tags-shell">
    <div class="voludoc-tags-container">
      ${bodyInner}
    </div>
  </main>
</body>
</html>`;
        return userTokenOverridesCss ? injectUserTokenOverrides(pageHtml, userTokenOverridesCss) : pageHtml;
      };

      // Tags index page
      if (!existingPaths.has(tagsIndexOutPath)) {
        const cloudHtml = sortedTags
          .map((t) => {
            const detailOutPath = cleanUrls ? `tags/${t.slug}/index.html` : `tags/${t.slug}.html`;
            const detailHref = joinPublicUrl('', baseUrl, detailOutPath, cleanUrls);
            return `<a class="voludoc-tag-card" href="${escapeHtml(detailHref)}"><span>#${escapeHtml(t.label)}</span><span class="voludoc-tag-count">${t.entries.length}</span></a>`;
          })
          .join('\n');

        const tagsLabel = defaultDict.tags || 'Tags';
        const indexBody = `
      <nav class="voludoc-tags-nav" aria-label="Breadcrumb">
        <a href="${escapeHtml(rootHomeHref)}">${escapeHtml(defaultDict.home || 'Home')}</a>
        <span>/</span>
        <span>${escapeHtml(tagsLabel)}</span>
      </nav>
      <header class="voludoc-tags-header">
        <h1 class="voludoc-tags-title">${escapeHtml(tagsLabel)}</h1>
        <p class="voludoc-tags-subtitle">${sortedTags.length} ${sortedTags.length === 1 ? 'topic' : 'topics'} across ${escapeHtml(siteTitle)}.</p>
      </header>
      <div class="voludoc-tag-cloud">
        ${cloudHtml}
      </div>`;

        files.push({
          path: tagsIndexOutPath,
          content: renderTagArchiveShell(tagsLabel, `Browse all ${tagsLabel.toLowerCase()} in ${siteTitle}.`, tagsIndexOutPath, indexBody),
          mimeType: 'text/html',
        });
        existingPaths.add(tagsIndexOutPath);
        generatedTagOutPaths.push(tagsIndexOutPath);
      }

      // Per-tag archive pages
      for (const tagGroup of sortedTags) {
        const detailOutPath = cleanUrls ? `tags/${tagGroup.slug}/index.html` : `tags/${tagGroup.slug}.html`;
        if (existingPaths.has(detailOutPath)) continue;

        const sortedEntries = [...tagGroup.entries].sort((a, b) => {
          const da = a.raw.kind === 'post' && a.raw.publishedAt ? Date.parse(String(a.raw.publishedAt)) : 0;
          const db = b.raw.kind === 'post' && b.raw.publishedAt ? Date.parse(String(b.raw.publishedAt)) : 0;
          if (da !== db) return db - da;
          return (a.raw.title || '').localeCompare(b.raw.title || '');
        });

        const articlesHtml = sortedEntries
          .map((entry) => {
            const href = joinPublicUrl('', baseUrl, entry.outPath, cleanUrls);
            const dateStr =
              entry.raw.kind === 'post' && entry.raw.publishedAt
                ? String(entry.raw.publishedAt)
                : typeof entry.raw.frontmatter?.date === 'string'
                  ? entry.raw.frontmatter.date
                  : '';
            const desc = entry.raw.description || entry.raw.excerpt || '';
            return `<li class="voludoc-tag-article">
          <a href="${escapeHtml(href)}">${escapeHtml(entry.raw.title)}</a>
          ${dateStr ? `<div class="voludoc-tag-article-meta">${escapeHtml(dateStr)}</div>` : ''}
          ${desc ? `<p class="voludoc-tag-article-desc">${escapeHtml(desc)}</p>` : ''}
        </li>`;
          })
          .join('\n');

        const tagsLabel = defaultDict.tags || 'Tags';
        const detailBody = `
      <nav class="voludoc-tags-nav" aria-label="Breadcrumb">
        <a href="${escapeHtml(rootHomeHref)}">${escapeHtml(defaultDict.home || 'Home')}</a>
        <span>/</span>
        <a href="${escapeHtml(tagsIndexHref)}">${escapeHtml(tagsLabel)}</a>
        <span>/</span>
        <span>#${escapeHtml(tagGroup.label)}</span>
      </nav>
      <header class="voludoc-tags-header">
        <h1 class="voludoc-tags-title">#${escapeHtml(tagGroup.label)}</h1>
        <p class="voludoc-tags-subtitle">${sortedEntries.length} ${sortedEntries.length === 1 ? 'entry' : 'entries'} tagged with "${escapeHtml(tagGroup.label)}".</p>
      </header>
      <ul class="voludoc-tag-list">
        ${articlesHtml}
      </ul>`;

        files.push({
          path: detailOutPath,
          content: renderTagArchiveShell(
            `Tag: ${tagGroup.label}`,
            `Pages and posts tagged with ${tagGroup.label} in ${siteTitle}.`,
            detailOutPath,
            detailBody
          ),
          mimeType: 'text/html',
        });
        existingPaths.add(detailOutPath);
        generatedTagOutPaths.push(detailOutPath);
      }
    }
  }

  // 12. SEO sitemap.xml (with xhtml:link hreflang alternates when multilingual)
  const sitemapOrigin = siteUrl || 'https://example.com';
  const defaultLastMod = (manifest.generatedAt || new Date().toISOString()).slice(0, 10);

  const sitemapUrlEntries = indexablePages.map((entry) => {
    const loc = joinPublicUrl(sitemapOrigin, baseUrl, entry.outPath, cleanUrls);
    const lastmod =
      entry.raw.kind === 'post' && entry.raw.publishedAt
        ? String(entry.raw.publishedAt).slice(0, 10)
        : defaultLastMod;

    let hreflangXml = '';
    if (isMultilingual) {
      const siblingEntries = indexablePages.filter(
        (other) => other.unlocalizedSlug === entry.unlocalizedSlug
      );
      if (siblingEntries.length > 1) {
        hreflangXml = siblingEntries
          .map((sib) => {
            const sibHref = joinPublicUrl(sitemapOrigin, baseUrl, sib.outPath, cleanUrls);
            return `\n    <xhtml:link rel="alternate" hreflang="${escapeXml(sib.locale)}" href="${escapeXml(sibHref)}" />`;
          })
          .join('');
      }
    }

    return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>${hreflangXml}\n  </url>`;
  });

  for (const tagOutPath of generatedTagOutPaths) {
    const loc = joinPublicUrl(sitemapOrigin, baseUrl, tagOutPath, cleanUrls);
    sitemapUrlEntries.push(`  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(defaultLastMod)}</lastmod>\n  </url>`);
  }

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${isMultilingual ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ''}>\n${sitemapUrlEntries.join('\n')}\n</urlset>\n`;
  files.push({
    path: 'sitemap.xml',
    content: sitemapXml,
    mimeType: 'application/xml',
  });

  // 13. robots.txt
  const sitemapPublicUrl = joinPublicUrl(siteUrl, baseUrl, 'sitemap.xml', cleanUrls);
  const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapPublicUrl}\n`;
  files.push({
    path: 'robots.txt',
    content: robotsTxt,
    mimeType: 'text/plain',
  });

  // 14. RSS 2.0 Feed (auto-generated whenever blog posts exist)
  const postEntries = indexablePages
    .filter((p): p is LocalizedPageEntry & { raw: Extract<ResolvedContent, { kind: 'post' }> } => p.raw.kind === 'post')
    .sort((a, b) => {
      const da = a.raw.publishedAt ? Date.parse(String(a.raw.publishedAt)) : 0;
      const db = b.raw.publishedAt ? Date.parse(String(b.raw.publishedAt)) : 0;
      return db - da;
    });

  if (postEntries.length > 0) {
    const channelLink = joinPublicUrl(sitemapOrigin, baseUrl, 'index.html', cleanUrls);
    const feedSelfLink = joinPublicUrl(sitemapOrigin, baseUrl, 'rss.xml', cleanUrls);
    const rssItemsXml = postEntries
      .map((entry) => {
        const post = entry.raw;
        const itemLink = joinPublicUrl(sitemapOrigin, baseUrl, entry.outPath, cleanUrls);
        const pubDate = post.publishedAt
          ? new Date(String(post.publishedAt)).toUTCString()
          : new Date(manifest.generatedAt || Date.now()).toUTCString();
        const desc = post.description || '';
        const categories = [...(post.categories || []), ...(post.tags || [])]
          .map((cat) => `      <category>${escapeXml(cat)}</category>`)
          .join('\n');

        return [
          '    <item>',
          `      <title>${escapeXml(post.title)}</title>`,
          `      <link>${escapeXml(itemLink)}</link>`,
          `      <guid isPermaLink="true">${escapeXml(itemLink)}</guid>`,
          `      <description>${escapeXml(desc)}</description>`,
          `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
          ...(categories ? [categories] : []),
          '    </item>',
        ].join('\n');
      })
      .join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${escapeXml(siteTitle)}</title>\n    <link>${escapeXml(channelLink)}</link>\n    <description>${escapeXml(manifest.description || `${siteTitle} RSS Feed`)}</description>\n    <atom:link href="${escapeXml(feedSelfLink)}" rel="self" type="application/rss+xml" />\n    <lastBuildDate>${escapeXml(new Date(manifest.generatedAt || Date.now()).toUTCString())}</lastBuildDate>\n${rssItemsXml}\n  </channel>\n</rss>\n`;
    files.push({
      path: 'rss.xml',
      content: rssXml,
      mimeType: 'application/rss+xml',
    });
  }

  // 14b. llms.txt index for AI agents & LLMs (unless disabled or user supplied their own llms.txt)
  const shouldGenerateLlmsTxt =
    options.generateLlmsTxt !== false && manifest.siteConfig?.generateLlmsTxt !== false;
  const hasUserLlmsTxt = Boolean(
    manifest.assets?.some((a) => a.relativePath.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase() === 'llms.txt')
  );
  if (shouldGenerateLlmsTxt && !hasUserLlmsTxt) {
    const llmsLines: string[] = [`# ${siteTitle}`, ''];
    if (manifest.description) {
      llmsLines.push(`> ${manifest.description}`, '');
    }

    const pageEntries = indexablePages.filter((e) => e.raw.kind !== 'post');
    if (pageEntries.length > 0) {
      llmsLines.push('## Pages', '');
      for (const entry of pageEntries) {
        const url = joinPublicUrl(siteUrl, baseUrl, entry.outPath, cleanUrls);
        const desc = (entry.raw.description || entry.raw.excerpt || '').replace(/\s+/g, ' ').trim();
        llmsLines.push(desc ? `- [${entry.raw.title}](${url}): ${desc}` : `- [${entry.raw.title}](${url})`);
      }
      llmsLines.push('');
    }

    if (postEntries.length > 0) {
      llmsLines.push('## Posts', '');
      for (const entry of postEntries) {
        const url = joinPublicUrl(siteUrl, baseUrl, entry.outPath, cleanUrls);
        const desc = (entry.raw.description || entry.raw.excerpt || '').replace(/\s+/g, ' ').trim();
        llmsLines.push(desc ? `- [${entry.raw.title}](${url}): ${desc}` : `- [${entry.raw.title}](${url})`);
      }
      llmsLines.push('');
    }

    if (generatedTagOutPaths.length > 0) {
      llmsLines.push('## Tags', '');
      const tagsIndexPath = generatedTagOutPaths[0];
      llmsLines.push(`- [All Tags](${joinPublicUrl(siteUrl, baseUrl, tagsIndexPath, cleanUrls)})`);
      llmsLines.push('');
    }

    files.push({
      path: 'llms.txt',
      content: llmsLines.join('\n').trimEnd() + '\n',
      mimeType: 'text/plain',
    });
  }

  // 14b. Static Redirect Pages (frontmatter `redirect_from` + `config.yaml` `redirects`)
  const redirectPairs: Array<{ from: string; to: string }> = [];

  for (const item of localizedPages) {
    const fm = item.raw.frontmatter || {};
    const rawFrom = fm.redirect_from ?? fm.redirectFrom;
    if (!rawFrom) continue;
    const sources = Array.isArray(rawFrom) ? rawFrom : [rawFrom];
    const targetUrl = joinPublicUrl('', baseUrl, item.outPath, cleanUrls);
    for (const src of sources) {
      if (typeof src === 'string' && src.trim()) {
        redirectPairs.push({ from: src.trim(), to: targetUrl });
      }
    }
  }

  const configRedirects = manifest.siteConfig?.redirects;
  if (configRedirects && typeof configRedirects === 'object') {
    for (const [fromRaw, toRaw] of Object.entries(configRedirects)) {
      if (!fromRaw || typeof toRaw !== 'string' || !toRaw.trim()) continue;
      const trimmedTo = toRaw.trim();
      const isExternal = /^https?:\/\//i.test(trimmedTo);
      let targetUrl: string;
      if (isExternal) {
        targetUrl = trimmedTo;
      } else {
        const cleanTo = trimmedTo.replace(/^\/+/, '');
        const hasExt = /\.[a-z0-9]+$/i.test(cleanTo);
        const relOut = !cleanTo
          ? 'index.html'
          : hasExt
          ? cleanTo
          : cleanUrls
          ? `${cleanTo.replace(/\/+$/, '')}/index.html`
          : `${cleanTo.replace(/\/+$/, '')}.html`;
        targetUrl = joinPublicUrl('', baseUrl, relOut, cleanUrls);
      }
      redirectPairs.push({ from: fromRaw.trim(), to: targetUrl });
    }
  }

  if (redirectPairs.length > 0) {
    const occupiedPaths = new Set(files.map((f) => f.path));
    for (const { from, to } of redirectPairs) {
      const cleaned = from.replace(/^\/+/, '').replace(/\/+$/, '');
      if (!cleaned) continue;

      const candidatePaths: string[] = [];
      if (/\.html?$/i.test(cleaned)) {
        candidatePaths.push(cleaned);
      } else {
        // Emit folder index.html so /old-path/ resolves cleanly on any static host,
        // and when cleanUrls is off also emit old-path.html if free.
        candidatePaths.push(`${cleaned}/index.html`);
        if (!cleanUrls) {
          candidatePaths.push(`${cleaned}.html`);
        }
      }

      const redirectHtml = renderRedirectPageHtml(to, siteTitle);
      for (const outPath of candidatePaths) {
        if (occupiedPaths.has(outPath)) continue;
        occupiedPaths.add(outPath);
        files.push({
          path: outPath,
          content: redirectHtml,
          mimeType: 'text/html',
        });
      }
    }
  }

  // 15. Static 404.html fallback page (unless user authored a custom 404.md)
  const hasCustom404 = files.some((f) => f.path === '404.html');
  if (!hasCustom404) {
    const notFoundPage: ResolvedContent = {
      id: '404',
      kind: 'page',
      title: '404 — Page Not Found',
      description: 'The requested page could not be found.',
      slug: '404',
      sourcePath: '404.md',
      relativePath: '404.md',
      hidden: true,
      content: '',
      frontmatter: {},
    };
    const notFoundCtx: ThemeRenderContext = {
      manifest,
      currentPage: notFoundPage,
      allPages,
      navigation: cleanUrls ? normalizeNavigationForCleanUrls(manifest.navigation) : manifest.navigation,
      assets: manifest.assets || [],
      siteTitle: defaultLocaleObj.title || siteTitle,
      baseUrl,
      siteUrl: siteUrl || undefined,
      cleanUrls,
      themeConfig: (manifest.siteConfig?.themeConfig as Record<string, unknown>) || {},
      customCss: finalCustomCssList.length > 0 ? finalCustomCssList : undefined,
      customStyles: aggregatedCustomStyles,
      currentLocale: defaultLocaleObj,
      locales: isMultilingual ? locales : undefined,
      dict: defaultDict,
    };

    const homeHref = rootHomeHref;

    const notFoundHtml = theme.renderNotFound
      ? theme.renderNotFound(notFoundCtx)
      : `<!DOCTYPE html>
<html lang="${escapeHtml(defaultLocaleObj.lang || defaultLocaleObj.code || 'en')}" dir="${escapeHtml(defaultLocaleObj.dir || 'ltr')}">
<head>
${renderHead(notFoundCtx, { mermaidCdn: false, katexCdn: false })}
  <style>
${themeCompiledCss}
    .voludoc-404-shell {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      text-align: center;
      background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
      color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
      font-family: var(--font-sans, var(--volu-font-sans, 'Plus Jakarta Sans', system-ui, sans-serif));
    }
    .voludoc-404-card {
      max-width: 480px;
      padding: 2.5rem 2rem;
      border-radius: 16px;
      border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
      background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #f8fafc)));
    }
    .voludoc-404-code {
      font-size: 4rem;
      font-weight: 800;
      line-height: 1;
      letter-spacing: -0.04em;
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      margin-bottom: 0.75rem;
    }
    .voludoc-404-title {
      font-size: 1.35rem;
      font-weight: 700;
      margin: 0 0 0.75rem;
    }
    .voludoc-404-desc {
      font-size: 0.95rem;
      line-height: 1.6;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin: 0 0 1.75rem;
    }
    .voludoc-404-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.65rem 1.25rem;
      border-radius: var(--volu-radius, 8px);
      background: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      color: #ffffff;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9rem;
    }
    .voludoc-404-btn:hover { opacity: 0.92; }
  </style>
</head>
<body>
  <main class="voludoc-404-shell">
    <div class="voludoc-404-card">
      <div class="voludoc-404-code">404</div>
      <h1 class="voludoc-404-title">${escapeHtml(defaultDict.notFoundTitle || 'Page Not Found')}</h1>
      <p class="voludoc-404-desc">${escapeHtml(defaultDict.notFoundDescription || 'The page you are looking for might have been moved, renamed, or deleted.')}</p>
      <a href="${escapeHtml(homeHref)}" class="voludoc-404-btn">&larr; ${escapeHtml(defaultDict.home || 'Home')}</a>
    </div>
  </main>
</body>
</html>`;

    files.push({
      path: '404.html',
      content: userTokenOverridesCss ? injectUserTokenOverrides(notFoundHtml, userTokenOverridesCss) : notFoundHtml,
      mimeType: 'text/html',
    });
  }

  // 16. Copy raw static assets (images, SVGs, custom css/js, etc.)
  if (manifest.assets) {
    for (const asset of manifest.assets) {
      if (asset.rawContent) {
        files.push({
          path: asset.relativePath,
          content: asset.rawContent,
          mimeType: asset.mimeType,
        });
      }
    }
  }

  return {
    files,
    stats: {
      totalPages: allPages.length,
      totalFiles: files.length,
      themeUsed: theme.meta.name,
      generatedAt: new Date().toISOString(),
    },
  };
}
