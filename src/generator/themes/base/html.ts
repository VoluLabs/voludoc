/**
 * Reusable HTML component builders shared across all VoluDoc themes.
 * Provides HTML head generation, SEO meta tags, navigation tree rendering,
 * breadcrumbs, Table of Contents, Search modal, and pagination footer.
 */

import type { ThemeRenderContext } from '../../types.js';
import type { AnnouncementConfig, NavigationItem, HeadingNode, ResolvedContent } from '../../../core/types.js';
import { hasMathSyntax } from '../../markdown-to-html.js';

export function escapeHtml(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export interface HeadOptions {
  titleSuffix?: string;
  extraMeta?: string[];
  extraLinks?: string[];
  extraStyles?: string[];
  fonts?: string;
  mermaidCdn?: boolean;
  katexCdn?: boolean;
}

/**
 * Builds standard compliant <head> section with SEO tags, OpenGraph, Viewport, Custom CSS & Inlined Styles.
 */
export function renderHead(ctx: ThemeRenderContext, options: HeadOptions = {}): string {
  const pageTitle = ctx.currentPage.title || ctx.siteTitle;
  const fullTitle = options.titleSuffix
    ? `${escapeHtml(pageTitle)} | ${escapeHtml(options.titleSuffix)}`
    : `${escapeHtml(pageTitle)} | ${escapeHtml(ctx.siteTitle)}`;

  const description = ctx.currentPage.description || ctx.manifest.description || 'Built with VoluDoc';
  const cleanBase = ctx.baseUrl.replace(/\/+$/, '');

  const customCssLinks = ctx.customCss && ctx.customCss.length > 0
    ? ctx.customCss.map((cssPath) => {
        const href = cssPath.startsWith('http://') || cssPath.startsWith('https://') || cssPath.startsWith('/')
          ? cssPath
          : `${cleanBase}/${cssPath.replace(/^\/+/, '')}`;
        return `  <link rel="stylesheet" href="${escapeHtml(href)}" />`;
      }).join('\n')
    : '';

  const inlinedCustomStyles = ctx.customStyles
    ? `\n  <style id="voludoc-custom-styles">\n${ctx.customStyles}\n  </style>`
    : '';

  const customJsLinks = ctx.customJs && ctx.customJs.length > 0
    ? ctx.customJs.map((jsPath) => {
        const href = jsPath.startsWith('http://') || jsPath.startsWith('https://') || jsPath.startsWith('/')
          ? jsPath
          : `${cleanBase}/${jsPath.replace(/^\/+/, '')}`;
        return `  <script src="${escapeHtml(href)}" defer></script>`;
      }).join('\n')
    : '';

  const inlinedCustomScripts = ctx.customScripts
    ? `\n  <script id="voludoc-custom-scripts">\n${ctx.customScripts}\n  </script>`
    : '';

  // Detect custom Google Fonts requested via themeConfig.tokens.fontSans so font overrides always load
  const customFontFamily =
    ((ctx.themeConfig?.tokens as Record<string, unknown> | undefined)?.fontSans as string | undefined) ||
    ((ctx.themeConfig?.tokens as Record<string, unknown> | undefined)?.['font-sans'] as string | undefined) ||
    (ctx.themeConfig?.fontSans as string | undefined) ||
    '';
  const extraFontFamilies: string[] = [];
  const knownGoogleFonts: Array<[RegExp, string]> = [
    [/\bDM Sans\b/i, 'DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400'],
    [/\bLora\b/i, 'Lora:ital,wght@0,400;0,500;0,600;0,700;1,400'],
    [/\bMerriweather\b/i, 'Merriweather:ital,wght@0,400;0,700;1,400'],
    [/\bBricolage Grotesque\b/i, 'Bricolage+Grotesque:wght@400;500;600;700'],
    [/\bOutfit\b/i, 'Outfit:wght@400;500;600;700'],
    [/\bManrope\b/i, 'Manrope:wght@400;500;600;700'],
    [/\bIBM Plex Sans\b/i, 'IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400'],
    [/\bIBM Plex Mono\b/i, 'IBM+Plex+Mono:wght@400;500;600'],
  ];
  for (const [pattern, queryPart] of knownGoogleFonts) {
    if (pattern.test(customFontFamily)) {
      extraFontFamilies.push(`family=${queryPart}`);
    }
  }
  const extraGoogleFontTag = extraFontFamilies.length > 0
    ? `\n  <link href="https://fonts.googleapis.com/css2?${extraFontFamilies.join('&')}&display=swap" rel="stylesheet">`
    : '';

  const defaultFonts = (options.fonts ||
    `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">`) + extraGoogleFontTag;

  const mermaidScript = options.mermaidCdn !== false
    ? `  <script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js" defer></script>`
    : '';

  // Lazy-load KaTeX assets ONLY on pages that contain math syntax ($...$ or $$...$$)
  const shouldLoadKatex =
    options.katexCdn === true ||
    (options.katexCdn !== false && hasMathSyntax(ctx.currentPage.content || ''));
  const katexAssets = shouldLoadKatex
    ? `  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" crossorigin="anonymous" onload="if(typeof renderMathInElement==='function'){renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});}"></script>`
    : '';

  const alternateLinks = ctx.translations && ctx.translations.length > 0
    ? ctx.translations.map((t) => {
        const fullUrl = t.url.startsWith('http://') || t.url.startsWith('https://') || t.url.startsWith('/')
          ? t.url
          : `${cleanBase}/${t.url.replace(/^\/+/, '')}`;
        return `  <link rel="alternate" hreflang="${escapeHtml(t.locale.code)}" href="${escapeHtml(fullUrl)}" />`;
      }).join('\n')
    : '';

  const defaultHomeTarget = ctx.cleanUrls
    ? (cleanBase ? `${cleanBase}/` : '/')
    : (cleanBase ? `${cleanBase}/index.html` : 'index.html');
  const defaultAlternateLink = ctx.translations && ctx.translations.length > 0
    ? `  <link rel="alternate" hreflang="x-default" href="${escapeHtml(defaultHomeTarget)}" />\n`
    : '';

  const canonicalLink = ctx.canonicalUrl
    ? `  <link rel="canonical" href="${escapeHtml(ctx.canonicalUrl)}" />`
    : '';

  const ogUrlMeta = ctx.canonicalUrl
    ? `\n  <meta property="og:url" content="${escapeHtml(ctx.canonicalUrl)}" />`
    : '';

  // Resolve social share image (page frontmatter overrides site-wide ogImage)
  const fm = ctx.currentPage.frontmatter || {};
  const rawOgImage = [
    fm.ogImage,
    fm.image,
    fm.cover,
    ctx.manifest.siteConfig?.ogImage,
    ctx.manifest.siteConfig?.image,
  ].find((v): v is string => typeof v === 'string' && v.trim().length > 0)?.trim();

  let resolvedOgImage = '';
  if (rawOgImage) {
    if (rawOgImage.startsWith('http://') || rawOgImage.startsWith('https://') || rawOgImage.startsWith('data:')) {
      resolvedOgImage = rawOgImage;
    } else {
      const relImg = rawOgImage.replace(/^\/+/, '');
      const cleanOrigin = (ctx.siteUrl || '').replace(/\/+$/, '');
      const basePart = cleanBase && !cleanBase.startsWith('http://') && !cleanBase.startsWith('https://')
        ? cleanBase.replace(/^\/+/, '')
        : '';
      const pathStr = [basePart, relImg].filter(Boolean).join('/');
      resolvedOgImage = cleanOrigin ? `${cleanOrigin}/${pathStr}` : `/${pathStr}`;
    }
  }

  const ogImageMeta = resolvedOgImage
    ? `\n  <meta property="og:image" content="${escapeHtml(resolvedOgImage)}" />`
    : '';
  const twitterCardType = resolvedOgImage ? 'summary_large_image' : 'summary';
  const twitterImageMeta = resolvedOgImage
    ? `\n  <meta name="twitter:image" content="${escapeHtml(resolvedOgImage)}" />`
    : '';
  const cleanUrlsMeta = ctx.cleanUrls
    ? `\n  <meta name="voludoc-clean-urls" content="true" />`
    : '';

  // Resolve configured or auto-detected favicon
  const configuredFavicon =
    typeof ctx.manifest.siteConfig?.favicon === 'string' && ctx.manifest.siteConfig.favicon.trim()
      ? ctx.manifest.siteConfig.favicon.trim()
      : undefined;
  const detectedFavicon = !configuredFavicon && ctx.assets
    ? ctx.assets.find((a) => {
        const norm = a.relativePath.replace(/\\/g, '/').toLowerCase();
        return (
          norm === 'favicon.svg' ||
          norm === 'favicon.ico' ||
          norm === 'favicon.png' ||
          norm === 'assets/favicon.svg' ||
          norm === 'assets/favicon.ico' ||
          norm === 'assets/favicon.png'
        );
      })?.relativePath
    : undefined;
  const faviconPath = configuredFavicon || detectedFavicon;
  let faviconLink = '';
  if (faviconPath) {
    const faviconHref =
      faviconPath.startsWith('http://') || faviconPath.startsWith('https://') || faviconPath.startsWith('/') || faviconPath.startsWith('data:')
        ? faviconPath
        : cleanBase
          ? `${cleanBase}/${faviconPath.replace(/^\/+/, '')}`
          : `/${faviconPath.replace(/^\/+/, '')}`;
    const lowerFav = faviconPath.toLowerCase();
    const favType = lowerFav.endsWith('.svg')
      ? 'image/svg+xml'
      : lowerFav.endsWith('.png')
        ? 'image/png'
        : 'image/x-icon';
    faviconLink = `  <link rel="icon" type="${favType}" href="${escapeHtml(faviconHref)}" />`;
  }

  const hasPosts = ctx.manifest.content.some((p) => p.kind === 'post' && !p.hidden);
  const rssHref = cleanBase ? `${cleanBase}/rss.xml` : '/rss.xml';
  const rssLink = hasPosts
    ? `  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(ctx.siteTitle)} RSS Feed" href="${escapeHtml(rssHref)}" />`
    : '';

  return `
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${fullTitle}</title>
  <meta name="description" content="${escapeHtml(description)}" />${cleanUrlsMeta}
${canonicalLink}
${faviconLink}
${rssLink}
  
  <!-- OpenGraph / Social -->
  <meta property="og:site_name" content="${escapeHtml(ctx.siteTitle)}" />
  <meta property="og:title" content="${fullTitle}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="${ctx.currentPage.kind === 'post' ? 'article' : 'website'}" />${ogUrlMeta}${ogImageMeta}
  <meta name="twitter:card" content="${twitterCardType}" />
  <meta name="twitter:title" content="${fullTitle}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />${twitterImageMeta}

  <script>
    (function() {
      try {
        var s = localStorage.getItem('voludoc_theme');
        if (!s) s = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', s);
      } catch (e) {}
    })();
  </script>

  ${defaultFonts}
${mermaidScript}
${katexAssets}
${customCssLinks}${inlinedCustomStyles}
${customJsLinks}${inlinedCustomScripts}
${defaultAlternateLink}${alternateLinks}
${options.extraMeta ? options.extraMeta.join('\n') : ''}
${options.extraLinks ? options.extraLinks.join('\n') : ''}
`;
}

/**
 * Builds Search Modal dialog HTML DOM.
 */
export function renderSearchModal(dict?: Record<string, string>): string {
  const placeholder = dict?.searchPlaceholder || 'Search documentation, articles, tags (Ctrl+K)...';
  const noQueryText = dict?.noResults || 'Type to search documentation...';
  const selectKey = '↵';
  const closeKey = 'Esc';

  return `
<!-- Search Modal Dialog -->
<div class="voludoc-search-overlay" role="dialog" aria-modal="true" aria-label="Documentation Search">
  <div class="voludoc-search-box">
    <div class="voludoc-search-header">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted, #94a3b8); flex-shrink: 0;">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      <input type="search" class="voludoc-search-input" placeholder="${escapeHtml(placeholder)}" autocomplete="off" spellcheck="false" />
    </div>
    <div class="voludoc-search-results">
      <div style="padding: 1.5rem; text-align: center; color: var(--text-muted, #94a3b8); font-size: 0.9rem;">${escapeHtml(noQueryText)}</div>
    </div>
    <div class="voludoc-search-footer">
      <div>${escapeHtml(dict?.navigateWith || 'Navigate with')} <span class="voludoc-search-key">↑</span> <span class="voludoc-search-key">↓</span></div>
      <div>${escapeHtml(dict?.select || 'Select')} <span class="voludoc-search-key">${selectKey}</span> &bull; ${escapeHtml(dict?.close || 'Close')} <span class="voludoc-search-key">${closeKey}</span></div>
    </div>
  </div>
</div>
`;
}

/**
 * Builds backdrop overlay element for mobile drawer navigation.
 */
export function renderNavBackdrop(): string {
  return '<div class="voludoc-nav-backdrop" aria-hidden="true"></div>';
}

/**
 * Builds hamburger / collapse toggle button.
 */
export function renderSidebarToggleBtn(label = 'Toggle Navigation Sidebar'): string {
  return `
<button type="button" class="voludoc-nav-toggle-btn" data-nav-toggle aria-label="${escapeHtml(label)}">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="3" y1="12" x2="21" y2="12"></line>
    <line x1="3" y1="6" x2="21" y2="6"></line>
    <line x1="3" y1="18" x2="21" y2="18"></line>
  </svg>
</button>
`;
}

/**
 * Builds Language Switcher dropdown HTML.
 * Only rendered when 2+ locales exist in the site context.
 */
export function renderLanguagePicker(ctx: ThemeRenderContext): string {
  if (!ctx.locales || ctx.locales.length <= 1) return '';
  const currentLocale = ctx.currentLocale || ctx.locales[0];
  const translations = ctx.translations || [];
  const switchLabel = ctx.dict?.switchLanguage || 'Switch language';

  return `
<!-- VoluDoc Language Picker -->
<div class="voludoc-lang-picker" data-lang-picker>
  <button type="button" class="voludoc-lang-btn" aria-haspopup="true" aria-expanded="false" aria-label="${escapeHtml(switchLabel)}" title="${escapeHtml(switchLabel)}">
    <span class="voludoc-lang-icon" aria-hidden="true" style="display:inline-flex;align-items:center;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path><path d="M2 12h20"></path></svg></span>
    <span class="voludoc-lang-current">${escapeHtml(currentLocale.label)}</span>
    <span class="voludoc-lang-chevron" aria-hidden="true" style="display:inline-flex;align-items:center;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"></path></svg></span>
  </button>
  <div class="voludoc-lang-menu" role="menu">
    ${translations
      .map((t) => {
        let href = t.url;
        if (!href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('#') && !href.startsWith('/')) {
          const cleanBase = ctx.baseUrl ? ctx.baseUrl.replace(/\/+$/, '') : '';
          href = cleanBase ? `${cleanBase}/${href}` : `/${href}`;
        }
        return `
      <a href="${escapeHtml(href)}" role="menuitem" class="voludoc-lang-item${t.isCurrent ? ' active' : ''}">
        <span>${escapeHtml(t.locale.label)}</span>
        ${t.isCurrent ? '<span class="voludoc-lang-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span>' : ''}
      </a>`;
      })
      .join('\n')}
  </div>
</div>
`;
}

/**
 * Builds floating sidebar expand button when collapsed on desktop (deprecated, now omitted to avoid duplicate Menu buttons).
 */
export function renderFloatingExpandButton(): string {
  return '';
}

/**
 * Resolves the homepage URL for the active locale.
 */
export function getLocalizedHomeHref(ctx: ThemeRenderContext): string {
  const cleanBase = ctx.baseUrl.replace(/\/+$/, '');
  const defaultLoc = (ctx.manifest.defaultLocale || (ctx.manifest.siteConfig?.defaultLocale as string) || 'en').toLowerCase();
  const currentCode = (ctx.currentLocale?.code || defaultLoc).toLowerCase();
  const isDefaultLocale = currentCode === defaultLoc;
  if (ctx.cleanUrls) {
    if (isDefaultLocale) {
      return cleanBase ? `${cleanBase}/` : '/';
    }
    return cleanBase ? `${cleanBase}/${currentCode}/` : `/${currentCode}/`;
  }
  const homePath = isDefaultLocale ? 'index.html' : `${currentCode}/index.html`;
  return cleanBase ? `${cleanBase}/${homePath}` : `/${homePath}`;
}

/**
 * Builds standard full-width topbar header (Developer Hub layout standard)
 * with mobile nav toggle, site brand/badge, Cmd+K search button, language switcher, and theme switcher.
 */
export function renderStandardTopBar(
  ctx: ThemeRenderContext,
  options: {
    badgeText?: string;
    searchPlaceholder?: string;
  } = {}
): string {
  const homeHref = getLocalizedHomeHref(ctx);
  const searchPlaceholder = options.searchPlaceholder || ctx.dict?.searchPlaceholder || 'Search documentation...';
  const searchShortcut = ctx.dict?.searchShortcut || '⌘K';
  const langPickerHtml = renderLanguagePicker(ctx);
  const toggleThemeLabel = ctx.dict?.toggleTheme || 'Toggle dark/light mode';

  return `
<!-- Standard Topbar -->
<header class="voludoc-topbar">
  <div style="display: flex; align-items: center; gap: 0.75rem;">
    <button type="button" class="voludoc-nav-toggle-btn" data-nav-toggle aria-label="${escapeHtml(ctx.dict?.toggleNav || 'Toggle navigation menu')}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
      </svg>
    </button>
    <a href="${escapeHtml(homeHref)}" class="voludoc-topbar-brand">
      <span>${escapeHtml(ctx.siteTitle)}</span>
    </a>
  </div>

  <div class="voludoc-topbar-actions">
    <button type="button" class="voludoc-topbar-search" data-search-trigger>
      <span style="display:inline-flex;align-items:center;gap:0.45rem;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
        <span>${escapeHtml(searchPlaceholder)}</span>
      </span>
      <span class="voludoc-kbd">${escapeHtml(searchShortcut)}</span>
    </button>

    ${langPickerHtml}

    <button type="button" class="voludoc-theme-toggle-btn" data-theme-toggle aria-label="${escapeHtml(toggleThemeLabel)}" title="${escapeHtml(toggleThemeLabel)}">
      <span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
      </span>
    </button>
  </div>
</header>
`;
}

/**
 * Builds responsive mobile topbar header with menu trigger, brand, search, language switcher, and theme toggle.
 */
export function renderMobileHeader(ctx: ThemeRenderContext): string {
  const homeHref = getLocalizedHomeHref(ctx);
  const langPickerHtml = renderLanguagePicker(ctx);
  const openMenuLabel = ctx.dict?.openMenu || 'Open navigation menu';
  const toggleThemeLabel = ctx.dict?.toggleTheme || 'Switch theme';

  return `
<!-- Mobile Top Navigation Header -->
<header class="voludoc-mobile-header">
  <div style="display: flex; align-items: center; gap: 0.75rem;">
    ${renderSidebarToggleBtn(openMenuLabel)}
    <a href="${escapeHtml(homeHref)}" class="voludoc-mobile-brand">${escapeHtml(ctx.siteTitle)}</a>
  </div>
  <div class="voludoc-mobile-actions">
    ${langPickerHtml}
    <button type="button" class="voludoc-sidebar-collapse-btn" data-search-trigger aria-label="${escapeHtml(ctx.dict?.searchPlaceholder || 'Open search')}">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
    </button>
    <button type="button" class="voludoc-sidebar-collapse-btn" data-theme-toggle aria-label="${escapeHtml(toggleThemeLabel)}">
      <span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
      </span>
    </button>
  </div>
</header>
`;
}

/**
 * Builds Table of Contents HTML list.
 */
export function renderTableOfContents(toc: HeadingNode[] | undefined, maxDepth = 3): string {
  if (!toc || toc.length === 0) return '';
  const filtered = toc.filter((item) => item.level >= 2 && item.level <= maxDepth);
  if (filtered.length === 0) return '';

  let html = '<ul class="toc-list">\n';
  for (const item of filtered) {
    const indentClass = item.level === 3 ? ' toc-h3' : '';
    const anchor = item.id;
    html += `  <li class="toc-item${indentClass}"><a href="#${escapeHtml(anchor)}" class="toc-link">${escapeHtml(item.title)}</a></li>\n`;
  }
  html += '</ul>';
  return html;
}

/**
 * Builds breadcrumbs navigation HTML.
 */
export function renderBreadcrumbs(ctx: ThemeRenderContext): string {
  const page = ctx.currentPage;
  const homeHref = getLocalizedHomeHref(ctx);

  const unloc = (page.unlocalizedSlug ?? page.slug ?? '').replace(/^\/+|\/+$/g, '');
  if (!unloc || unloc === 'index' || page.relativePath === 'index.md') {
    return '';
  }

  let parts = (page.relativePath || unloc).replace(/\\/g, '/').split('/').filter(Boolean);
  const locCode = ctx.currentLocale?.code?.toLowerCase();
  if (locCode && parts.length > 1 && parts[0].toLowerCase() === locCode) {
    parts = parts.slice(1);
  }
  if (parts.length === 1 && parts[0].toLowerCase() === 'index.md') {
    return '';
  }

  const homeText = ctx.dict?.home || 'Home';
  const crumbs: { title: string; href?: string }[] = [{ title: homeText, href: homeHref }];

  if (parts.length > 1) {
    const sectionName = parts[0].replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    crumbs.push({ title: sectionName });
  }

  crumbs.push({ title: page.title || 'Page' });

  const chevronSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>';
  let html = '<nav class="breadcrumbs" aria-label="Breadcrumb">\n<ol>\n';
  for (let i = 0; i < crumbs.length; i++) {
    const isLast = i === crumbs.length - 1;
    const crumb = crumbs[i];
    if (isLast || !crumb.href) {
      html += `  <li aria-current="${isLast ? 'page' : 'false'}">${escapeHtml(crumb.title)}</li>\n`;
    } else {
      html += `  <li><a href="${escapeHtml(crumb.href)}">${escapeHtml(crumb.title)}</a></li>\n`;
    }
    if (!isLast) {
      html += `  <li class="crumb-separator" aria-hidden="true">${chevronSvg}</li>\n`;
    }
  }
  html += '</ol>\n</nav>';
  return html;
}

function normalizeSlugKey(raw: string | undefined, baseUrl = '', localeCode = ''): string {
  if (!raw) return '';
  let val = raw.trim();
  const cleanBase = baseUrl.replace(/\/+$/, '');
  if (cleanBase && val.startsWith(cleanBase + '/')) {
    val = val.slice(cleanBase.length);
  }
  val = val.replace(/^\/+/, '').replace(/\/+$/, '');
  val = val.replace(/\.(html|md|markdown)$/i, '');
  if (val === 'index' || val === '') return 'index';
  if (val.endsWith('/index')) {
    val = val.slice(0, -'/index'.length) || 'index';
  }
  if (localeCode && val.toLowerCase().startsWith(`${localeCode.toLowerCase()}/`)) {
    val = val.slice(localeCode.length + 1) || 'index';
  } else if (localeCode && val.toLowerCase() === localeCode.toLowerCase()) {
    return 'index';
  }
  return val.toLowerCase();
}

function normalizePathKey(raw: string | undefined): string {
  if (!raw) return '';
  return raw.replace(/\\/g, '/').replace(/^\/+/, '').trim().toLowerCase();
}

interface PaginationEntry {
  page: ResolvedContent;
  title: string;
}

/**
 * Resolves the sequential reading order of visible pages:
 * 1. Follows the sidebar `navigation` tree depth-first (matching how readers browse docs).
 * 2. Falls back to `allPages` when `navigation` is empty or the current page isn't in the sidebar.
 */
function getOrderedPaginationEntries(ctx: ThemeRenderContext): PaginationEntry[] {
  const visiblePages = ctx.allPages.filter(
    (p) =>
      !p.hidden &&
      p.slug !== '404' &&
      p.unlocalizedSlug !== '404' &&
      p.frontmatter?.pagination !== false
  );
  if (visiblePages.length === 0) return [];

  const defaultLoc = (
    ctx.manifest.defaultLocale ||
    (ctx.manifest.siteConfig?.defaultLocale as string) ||
    'en'
  ).toLowerCase();
  const currentCode = (ctx.currentLocale?.code || defaultLoc).toLowerCase();

  const byId = new Map<string, ResolvedContent>();
  const byRelPath = new Map<string, ResolvedContent>();
  const bySlug = new Map<string, ResolvedContent>();

  for (const p of visiblePages) {
    byId.set(p.id, p);
    const relKey = normalizePathKey(p.relativePath);
    if (relKey) byRelPath.set(relKey, p);

    const slugKey = normalizeSlugKey(p.slug, ctx.baseUrl, currentCode);
    if (slugKey && !bySlug.has(slugKey)) bySlug.set(slugKey, p);

    if (p.unlocalizedSlug !== undefined) {
      const unlocKey = normalizeSlugKey(p.unlocalizedSlug, ctx.baseUrl, currentCode);
      if (unlocKey && !bySlug.has(unlocKey)) bySlug.set(unlocKey, p);
    }
  }

  const navEntries: PaginationEntry[] = [];
  const seenIds = new Set<string>();

  const matchNavItem = (item: NavigationItem): ResolvedContent | undefined => {
    if (item.sourceId && byId.has(item.sourceId)) {
      return byId.get(item.sourceId);
    }
    if (item.relativePath) {
      const relMatch = byRelPath.get(normalizePathKey(item.relativePath));
      if (relMatch) return relMatch;
    }
    if (item.href) {
      if (
        item.href.startsWith('http://') ||
        item.href.startsWith('https://') ||
        item.href.startsWith('mailto:') ||
        item.href.startsWith('#')
      ) {
        return undefined;
      }
      const hrefKey = normalizeSlugKey(item.href, ctx.baseUrl, currentCode);
      if (hrefKey && bySlug.has(hrefKey)) return bySlug.get(hrefKey);
    }
    const derivedKey = normalizeSlugKey(item.sourceId || item.relativePath, ctx.baseUrl, currentCode);
    if (derivedKey && bySlug.has(derivedKey)) return bySlug.get(derivedKey);
    return undefined;
  };

  const walk = (items: NavigationItem[]) => {
    for (const item of items) {
      if (item.hidden) continue;
      const matched = matchNavItem(item);
      if (matched && !seenIds.has(matched.id)) {
        seenIds.add(matched.id);
        navEntries.push({
          page: matched,
          title: item.title?.trim() || matched.title,
        });
      }
      if (item.children && item.children.length > 0) {
        walk(item.children);
      }
    }
  };

  if (ctx.navigation && ctx.navigation.length > 0) {
    walk(ctx.navigation);
  }

  const matchesCurrent = (entry: PaginationEntry) =>
    entry.page.id === ctx.currentPage.id ||
    (entry.page.slug === ctx.currentPage.slug &&
      (entry.page.unlocalizedSlug ?? '') === (ctx.currentPage.unlocalizedSlug ?? ''));

  if (navEntries.length > 0 && navEntries.some(matchesCurrent)) {
    return navEntries;
  }

  return visiblePages.map((page) => ({ page, title: page.title }));
}

function stripDirectionArrows(label: string): string {
  return label.replace(/^[←→‹›«»\s]+|[←→‹›«»\s]+$/g, '').trim() || label;
}

/**
 * Builds Previous / Next pagination navigation cards following the sidebar reading order.
 */
export function renderPagination(ctx: ThemeRenderContext): string {
  if (
    ctx.currentPage.hidden ||
    ctx.currentPage.slug === '404' ||
    ctx.currentPage.unlocalizedSlug === '404' ||
    ctx.currentPage.frontmatter?.pagination === false
  ) {
    return '';
  }

  const ordered = getOrderedPaginationEntries(ctx);
  const currentIndex = ordered.findIndex(
    (entry) =>
      entry.page.id === ctx.currentPage.id ||
      (entry.page.slug === ctx.currentPage.slug &&
        (entry.page.unlocalizedSlug ?? '') === (ctx.currentPage.unlocalizedSlug ?? ''))
  );
  if (currentIndex === -1) return '';

  const prev = currentIndex > 0 ? ordered[currentIndex - 1] : null;
  const next = currentIndex < ordered.length - 1 ? ordered[currentIndex + 1] : null;

  if (!prev && !next) return '';

  const cleanBase = ctx.baseUrl.replace(/\/+$/, '');
  const defaultLoc = (ctx.manifest.defaultLocale || (ctx.manifest.siteConfig?.defaultLocale as string) || 'en').toLowerCase();
  const currentCode = (ctx.currentLocale?.code || defaultLoc).toLowerCase();
  const isDefault = currentCode === defaultLoc;

  const getHref = (p: ResolvedContent) => {
    const unloc = (p.unlocalizedSlug ?? (p.slug === 'index' ? '' : p.slug)).replace(/^\/+/, '');
    if (ctx.cleanUrls) {
      const cleanPath = isDefault
        ? (unloc === '' || unloc === 'index' ? '' : `${unloc}/`)
        : (unloc === '' || unloc === 'index' ? `${currentCode}/` : `${currentCode}/${unloc}/`);
      return cleanBase ? `${cleanBase}/${cleanPath}` : `/${cleanPath}`;
    }
    const filename = isDefault
      ? (unloc === '' || unloc === 'index' ? 'index.html' : `${unloc}.html`)
      : (unloc === '' || unloc === 'index' ? `${currentCode}/index.html` : `${currentCode}/${unloc}.html`);
    return cleanBase ? `${cleanBase}/${filename}` : `/${filename}`;
  };

  const prevLabel = stripDirectionArrows(ctx.dict?.previous || 'Previous');
  const nextLabel = stripDirectionArrows(ctx.dict?.next || 'Next');

  const prevArrowSvg = `<svg class="pagination-arrow pagination-arrow-prev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"></path><path d="m12 19-7-7 7-7"></path></svg>`;
  const nextArrowSvg = `<svg class="pagination-arrow pagination-arrow-next" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>`;

  let html = '<nav class="page-pagination" aria-label="Document pagination">\n';

  if (prev) {
    html += `  <a href="${escapeHtml(getHref(prev.page))}" class="pagination-link pagination-prev" rel="prev">\n`;
    html += `    <span class="pagination-sub">${prevArrowSvg}<span>${escapeHtml(prevLabel)}</span></span>\n`;
    html += `    <span class="pagination-title">${escapeHtml(prev.title)}</span>\n`;
    html += `  </a>\n`;
  } else {
    html += '  <div class="pagination-spacer" aria-hidden="true"></div>\n';
  }

  if (next) {
    html += `  <a href="${escapeHtml(getHref(next.page))}" class="pagination-link pagination-next" rel="next">\n`;
    html += `    <span class="pagination-sub"><span>${escapeHtml(nextLabel)}</span>${nextArrowSvg}</span>\n`;
    html += `    <span class="pagination-title">${escapeHtml(next.title)}</span>\n`;
    html += `  </a>\n`;
  } else {
    html += '  <div class="pagination-spacer" aria-hidden="true"></div>\n';
  }

  html += '</nav>';
  return html;
}

/**
 * Builds a recursive collapsible navigation sidebar tree.
 */
export function renderNavTree(
  items: NavigationItem[],
  activeSlug: string,
  baseUrl: string,
  options: { collapsibleDetails?: boolean; level?: number; cleanUrls?: boolean } = {}
): string {
  if (!items || items.length === 0) return '';
  const level = options.level || 0;
  const cleanBase = baseUrl.replace(/\/+$/, '');

  let html = `<ul class="nav-tree-level nav-tree-level-${level}">\n`;

  for (const item of items) {
    const hasChildren = item.children && item.children.length > 0;
    const itemSlug = (item.sourceId || item.relativePath || '').replace(/\.(md|markdown)$/i, '').replace(/\/index$/i, '') || 'index';
    const isCurrent = item.href ? item.href === activeSlug : itemSlug === activeSlug || (itemSlug === 'index' && activeSlug === '');
    const activeClass = isCurrent ? ' active' : '';

    const iconHtml = item.icon ? `<span class="nav-icon">${escapeHtml(item.icon)}</span>` : '';
    const badgeHtml = item.badge ? `<span class="nav-badge">${escapeHtml(item.badge)}</span>` : '';

    if (hasChildren) {
      if (options.collapsibleDetails) {
        html += `  <li class="nav-tree-item has-children">\n`;
        html += `    <details open class="nav-details">\n`;
        html += `      <summary class="nav-summary">${iconHtml}<span class="nav-title">${escapeHtml(item.title)}</span>${badgeHtml}<span class="nav-chevron">▾</span></summary>\n`;
        html += `      ${renderNavTree(item.children!, activeSlug, baseUrl, { ...options, level: level + 1 })}\n`;
        html += `    </details>\n`;
        html += `  </li>\n`;
      } else {
        html += `  <li class="nav-tree-item has-children">\n`;
        html += `    <div class="nav-group-header">${iconHtml}<span class="nav-title">${escapeHtml(item.title)}</span>${badgeHtml}</div>\n`;
        html += `    ${renderNavTree(item.children!, activeSlug, baseUrl, { ...options, level: level + 1 })}\n`;
        html += `  </li>\n`;
      }
    } else {
      let href = item.href;
      if (!href) {
        if (options.cleanUrls) {
          href = itemSlug === 'index' || itemSlug === ''
            ? (cleanBase ? `${cleanBase}/` : '/')
            : (cleanBase ? `${cleanBase}/${itemSlug}/` : `/${itemSlug}/`);
        } else {
          href = itemSlug === 'index' || itemSlug === ''
            ? (cleanBase ? `${cleanBase}/index.html` : '/index.html')
            : (cleanBase ? `${cleanBase}/${itemSlug}.html` : `/${itemSlug}.html`);
        }
      } else if (!href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('#') && !href.startsWith('/')) {
        href = cleanBase ? `${cleanBase}/${href.replace(/^\/+/, '')}` : `/${href.replace(/^\/+/, '')}`;
      } else if (href.startsWith('/') && cleanBase && !href.startsWith(cleanBase + '/')) {
        href = `${cleanBase}${href}`;
      }

      html += `  <li class="nav-tree-item">\n`;
      html += `    <a href="${escapeHtml(href)}" class="nav-tree-link${activeClass}"${isCurrent ? ' aria-current="page"' : ''}>${iconHtml}<span class="nav-title">${escapeHtml(item.title)}</span>${badgeHtml}</a>\n`;
      html += `  </li>\n`;
    }
  }

  html += '</ul>';
  return html;
}

/**
 * Injects an optional site-wide announcement banner uniformly across any theme
 * (built-in, external package, or custom folder theme).
 */
export function injectAnnouncementBanner(
  html: string,
  announcement: AnnouncementConfig | undefined,
  baseUrl = ''
): string {
  if (!announcement || !announcement.text || !announcement.text.trim()) {
    return html;
  }

  const dismissible = announcement.dismissible !== false;
  const tone = announcement.tone || 'accent';
  const rawId = (announcement.id || announcement.text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'default';
  const storageKey = `voludoc_announcement_${rawId}`;

  const cleanBase = baseUrl.replace(/\/+$/, '');
  let linkHtml = '';
  if (announcement.linkText && announcement.linkHref) {
    const rawHref = announcement.linkHref.trim();
    const isExternal = /^https?:\/\//i.test(rawHref) || rawHref.startsWith('mailto:') || rawHref.startsWith('#');
    const resolvedHref = isExternal
      ? rawHref
      : rawHref.startsWith('/')
      ? (cleanBase && !rawHref.startsWith(`${cleanBase}/`) ? `${cleanBase}${rawHref}` : rawHref)
      : (cleanBase ? `${cleanBase}/${rawHref}` : `/${rawHref}`);
    const extAttrs = /^https?:\/\//i.test(rawHref) ? ' target="_blank" rel="noopener noreferrer"' : '';
    linkHtml = ` <a class="voludoc-announcement-link" href="${escapeHtml(resolvedHref)}"${extAttrs}>${escapeHtml(announcement.linkText)} &rarr;</a>`;
  }

  const closeButtonHtml = dismissible
    ? `<button type="button" class="voludoc-announcement-close" aria-label="Dismiss announcement" data-voludoc-banner-close><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>`
    : '';

  const bannerStyles = `  <style id="voludoc-announcement-styles">
    .voludoc-announcement {
      position: relative;
      z-index: 90;
      width: 100%;
      padding: 0.55rem 2.75rem 0.55rem 1rem;
      font-family: var(--volu-font-sans, var(--font-sans, system-ui, -apple-system, sans-serif));
      font-size: 0.84rem;
      line-height: 1.45;
      text-align: center;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    }
    .voludoc-announcement[data-tone="accent"] {
      background: var(--volu-accent, var(--accent, var(--primary, #2563eb)));
      color: #ffffff;
    }
    .voludoc-announcement[data-tone="subtle"] {
      background: var(--volu-surface-subtle, var(--bg-subtle, #f1f5f9));
      color: var(--volu-text, var(--text-primary, #0f172a));
      border-bottom-color: var(--volu-border, var(--border-color, #e2e8f0));
    }
    .voludoc-announcement[data-tone="warning"] {
      background: #fef3c7;
      color: #78350f;
      border-bottom-color: #fde68a;
    }
    [data-theme="dark"] .voludoc-announcement[data-tone="warning"] {
      background: #451a03;
      color: #fde68a;
      border-bottom-color: #78350f;
    }
    .voludoc-announcement-inner {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
    }
    .voludoc-announcement-link {
      color: inherit !important;
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 2px;
      white-space: nowrap;
    }
    .voludoc-announcement-close {
      position: absolute;
      right: 0.75rem;
      top: 50%;
      transform: translateY(-50%);
      width: 26px;
      height: 26px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: inherit;
      opacity: 0.78;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: opacity 0.15s, background-color 0.15s;
    }
    .voludoc-announcement-close:hover {
      opacity: 1;
      background: rgba(127, 127, 127, 0.18);
    }
    .voludoc-announcement[hidden] { display: none !important; }
    @media print { .voludoc-announcement { display: none !important; } }
  </style>`;

  const bannerMarkup = `<div class="voludoc-announcement" role="region" aria-label="Announcement" data-tone="${escapeHtml(tone)}" data-voludoc-banner-id="${escapeHtml(storageKey)}"><div class="voludoc-announcement-inner"><span>${escapeHtml(announcement.text)}</span>${linkHtml}</div>${closeButtonHtml}</div><script>(function(){try{var k=${JSON.stringify(storageKey)};var el=document.querySelector('[data-voludoc-banner-id="'+k+'"]');if(!el)return;if(localStorage.getItem(k)==='1'){el.setAttribute('hidden','');return;}var btn=el.querySelector('[data-voludoc-banner-close]');if(btn){btn.addEventListener('click',function(){el.setAttribute('hidden','');try{localStorage.setItem(k,'1');}catch(e){}});}}catch(e){}})();</script>`;

  let out = html;
  if (/<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `${bannerStyles}\n</head>`);
  }
  if (/<body[^>]*>/i.test(out)) {
    out = out.replace(/<body[^>]*>/i, (match) => `${match}\n${bannerMarkup}`);
  }
  return out;
}

/**
 * Generates a lightweight SEO-friendly static HTML redirect page.
 */
export function renderRedirectPageHtml(targetUrl: string, siteTitle = 'Documentation'): string {
  const safeUrl = escapeHtml(targetUrl);
  const safeTitle = escapeHtml(siteTitle);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Redirecting... | ${safeTitle}</title>
  <meta name="robots" content="noindex" />
  <link rel="canonical" href="${safeUrl}" />
  <meta http-equiv="refresh" content="0; url=${safeUrl}" />
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; color: #334155; background: #f8fafc; }
    a { color: #2563eb; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <p>Redirecting to <a href="${safeUrl}">${safeUrl}</a>&hellip;</p>
</body>
</html>`;
}

