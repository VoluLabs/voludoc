/**
 * VoluDoc Theme SDK — Astro-style composable theme authoring API.
 *
 * Allows official and community themes (like @volulabs/voludoc-themes or voludoc-theme-*)
 * to define multi-layout, multi-component themes with:
 * - Named page layouts (default, home, post, docs, landing, ...)
 * - Composable components (<Header />, <Hero />, <ArticleCard />, <Footer />) with <slot />
 * - Automatic user component swizzling/overrides from content repo components/*.html
 * - Theme inheritance (`extends: 'docs'`) and CSS design token variables
 */

import type { ResolvedContent } from '../core/types.js';
import type { SiteTheme, ThemeMeta, ThemeRenderContext } from './types.js';
import { themeRegistry } from './theme-registry.js';
import { docsTheme } from './themes/docs.js';
import { renderMarkdownToHtml, renderPageBody } from './markdown-to-html.js';
import { renderTemplate, type TemplateScope } from './template-engine.js';
import { compileThemeTokensCss, type VoluTokenSet } from './design-tokens.js';
import {
  renderHomepageSectionsHtml,
  type HomepageSection,
} from './homepage-sections.js';
import {
  getBaseResetStyles,
  getMarkdownProseStyles,
  getSearchModalStyles,
  getCopyButtonStyles,
  getMermaidStyles,
  getResponsiveNavigationStyles,
  getPaginationStyles,
  getBreadcrumbsStyles,
  getReadingEnhancementsStyles,
} from './themes/base/styles.js';
import { getBaseClientBundle } from './themes/base/scripts.js';
import {
  renderHead,
  renderSearchModal,
  renderMobileHeader,
  renderStandardTopBar,
  renderNavBackdrop,
  renderFloatingExpandButton,
  renderBreadcrumbs,
  renderTableOfContents,
  renderPagination,
  renderNavTree,
  renderLanguagePicker,
  getLocalizedHomeHref,
} from './themes/base/html.js';

export interface ComposableThemeDefinition {
  id: string;
  name: string;
  description: string;
  author?: string;
  version?: string;
  category: 'portfolio' | 'docs' | 'blog' | 'minimal' | 'landing';
  /** Optional base theme ID to inherit styles/scripts/fallback layout from */
  extends?: string;
  /** Standardized `--volu-*` design tokens (light defaults + optional `dark` overrides) */
  tokens?: VoluTokenSet;
  /** Additional CSS custom property variables injected into :root */
  variables?: Record<string, string>;
  /** Theme CSS rules */
  styles?: string;
  /** Optional theme-specific client-side JS */
  scripts?: string;
  /** Named HTML page layouts (e.g. default, home, post, docs, landing) */
  layouts?: Record<string, string>;
  /** Modular HTML components (e.g. Header, Sidebar, Hero, Footer, ArticleCard) */
  components?: Record<string, string>;
  /** Optional rendering defaults */
  options?: {
    collapsibleNav?: boolean;
    includeBaseStyles?: boolean;
  };
}

function getPageHref(page: ResolvedContent, context: ThemeRenderContext): string {
  const cleanBase = context.baseUrl.replace(/\/+$/, '');
  const defaultLoc = (
    context.manifest.defaultLocale ||
    (context.manifest.siteConfig?.defaultLocale as string) ||
    'en'
  ).toLowerCase();
  const currentCode = (page.locale || context.currentLocale?.code || defaultLoc).toLowerCase();
  const isDefault = currentCode === defaultLoc;
  const unloc = (page.unlocalizedSlug ?? (page.slug === 'index' ? '' : page.slug)).replace(/^\/+/, '');
  if (context.cleanUrls) {
    const cleanPath = isDefault
      ? unloc === '' || unloc === 'index'
        ? ''
        : `${unloc}/`
      : unloc === '' || unloc === 'index'
        ? `${currentCode}/`
        : `${currentCode}/${unloc}/`;
    return cleanBase ? `${cleanBase}/${cleanPath}` : `/${cleanPath}`;
  }
  const filename = isDefault
    ? unloc === '' || unloc === 'index'
      ? 'index.html'
      : `${unloc}.html`
    : unloc === '' || unloc === 'index'
      ? `${currentCode}/index.html`
      : `${currentCode}/${unloc}.html`;
  return cleanBase ? `${cleanBase}/${filename}` : `/${filename}`;
}

export function layoutPromotesLeadingH1(
  templateHtml: string,
  context: ThemeRenderContext,
  hasPosts = false
): boolean {
  const fm = (context.currentPage.frontmatter || {}) as Record<string, unknown>;
  const hasSections = Array.isArray(fm.sections) && fm.sections.length > 0;
  const isHome =
    context.currentPage.unlocalizedSlug === '' ||
    context.currentPage.slug === '' ||
    context.currentPage.slug === 'index' ||
    context.currentPage.relativePath === 'index.md';

  if (isHome && hasSections && /\{\{\{?\s*homepageSections\s*\}?\}\}/.test(templateHtml)) {
    return false;
  }

  const withoutLoops = templateHtml.replace(/\{\{#each\b[\s\S]*?\{\{\/each\}\}/g, '');
  if (/\{\{#if\s+featuredPost\}\}/.test(withoutLoops) && hasPosts) {
    return false;
  }
  if (/\{\{\{?\s*(?:title|page\.title)\s*\}?\}\}/.test(withoutLoops)) {
    return true;
  }

  const heroFm = fm.hero as Record<string, unknown> | undefined;
  if (/<Hero\b/.test(withoutLoops) && !heroFm?.headline) {
    return true;
  }
  return false;
}

/**
 * Builds the complete template variable scope exposed to layouts and Astro-style components.
 */
export function buildTemplateScope(
  context: ThemeRenderContext,
  theme: SiteTheme,
  compiledCss: string,
  compiledJs: string,
  options: { collapsibleNav?: boolean; promoteLeadingH1?: boolean } = {}
): TemplateScope {
  const head = renderHead(context);
  const searchModal = renderSearchModal(context.dict);
  const mobileHeader = renderMobileHeader(context);
  const topbar = renderStandardTopBar(context);
  const navBackdrop = renderNavBackdrop();
  const floatingExpandButton = renderFloatingExpandButton();
  const breadcrumbs = renderBreadcrumbs(context);
  const toc = renderTableOfContents(context.currentPage.toc);
  const pagination = renderPagination(context);
  const sidebar = renderNavTree(context.navigation, context.currentPage.slug, context.baseUrl, {
    collapsibleDetails: options.collapsibleNav !== false,
    cleanUrls: context.cleanUrls,
  });
  const languagePicker = renderLanguagePicker(context);
  const homeHref = getLocalizedHomeHref(context);

  const page = context.currentPage;
  const frontmatter = page.frontmatter || {};
  const layoutName = String(frontmatter.layout || (page as { layout?: string }).layout || 'default');
  const renderedPage = options.promoteLeadingH1
    ? renderPageBody(page.content, page.title || context.siteTitle)
    : null;
  const bodyHtml = renderedPage ? renderedPage.bodyHtml : renderMarkdownToHtml(page.content);
  const displayTitle = renderedPage ? renderedPage.headingText : (page.title || context.siteTitle);
  const isHome =
    page.unlocalizedSlug === '' ||
    page.slug === '' ||
    page.slug === 'index' ||
    page.relativePath === 'index.md';

  const publishedAt =
    page.kind === 'post' && page.publishedAt
      ? String(page.publishedAt)
      : frontmatter.publishedAt
        ? String(frontmatter.publishedAt)
        : frontmatter.date
          ? String(frontmatter.date)
          : '';
  const author = frontmatter.author ? String(frontmatter.author) : '';
  const tags = page.kind === 'post' && Array.isArray(page.tags)
    ? page.tags
    : Array.isArray(frontmatter.tags)
      ? (frontmatter.tags as string[])
      : [];
  const categories = page.kind === 'post' && Array.isArray(page.categories)
    ? page.categories
    : Array.isArray(frontmatter.categories)
      ? (frontmatter.categories as string[])
      : [];

  const visiblePages = context.allPages
    .filter((p) => !p.hidden && p.slug !== '404')
    .map((p) => {
      const pFm = p.frontmatter || {};
      const pDate =
        p.kind === 'post' && p.publishedAt
          ? String(p.publishedAt)
          : pFm.publishedAt
            ? String(pFm.publishedAt)
            : pFm.date
              ? String(pFm.date)
              : '';
      const pTags = p.kind === 'post' && Array.isArray(p.tags)
        ? p.tags
        : Array.isArray(pFm.tags)
          ? (pFm.tags as string[])
          : [];
      const pCats = p.kind === 'post' && Array.isArray(p.categories)
        ? p.categories
        : Array.isArray(pFm.categories)
          ? (pFm.categories as string[])
          : [];
      return {
        id: p.id,
        kind: p.kind,
        title: p.title,
        description: p.description || '',
        slug: p.slug,
        unlocalizedSlug: p.unlocalizedSlug ?? p.slug,
        href: getPageHref(p, context),
        publishedAt: pDate,
        date: pDate,
        author: (pFm.author as string) || '',
        tags: pTags,
        categories: pCats,
        badge: (pFm.badge as string) || (pFm.version as string) || '',
        version: (pFm.version as string) || '',
        cover: (pFm.cover as string) || (pFm.image as string) || '',
        readingTime: p.readingTime?.text || '',
        frontmatter: pFm,
        isCurrent: p.id === page.id,
      };
    });

  const posts = visiblePages
    .filter((p) => p.kind === 'post')
    .sort((a, b) => {
      const da = a.publishedAt ? Date.parse(a.publishedAt) : 0;
      const db = b.publishedAt ? Date.parse(b.publishedAt) : 0;
      return db - da;
    });

  const navItems = context.navigation.map((item) => {
    const cleanBase = context.baseUrl.replace(/\/+$/, '');
    let href = item.href;
    if (!href) {
      const slug = (item.sourceId || item.relativePath || '').replace(/\.(md|markdown)$/i, '').replace(/\/index$/i, '') || 'index';
      if (context.cleanUrls) {
        href = slug === 'index'
          ? (cleanBase ? `${cleanBase}/` : '/')
          : (cleanBase ? `${cleanBase}/${slug}/` : `/${slug}/`);
      } else {
        href = slug === 'index'
          ? (cleanBase ? `${cleanBase}/index.html` : '/index.html')
          : (cleanBase ? `${cleanBase}/${slug}.html` : `/${slug}.html`);
      }
    } else if (!href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('/') && !href.startsWith('#')) {
      href = cleanBase ? `${cleanBase}/${href}` : `/${href}`;
    } else if (href.startsWith('/') && cleanBase && !href.startsWith(cleanBase + '/')) {
      href = `${cleanBase}${href}`;
    }
    return {
      title: item.title,
      href,
      icon: item.icon || '',
      badge: item.badge || '',
    };
  });

  const cleanBase = context.baseUrl.replace(/\/+$/, '');
  const translations = (context.translations || []).map((t) => {
    let href = t.url;
    if (
      href &&
      !href.startsWith('http://') &&
      !href.startsWith('https://') &&
      !href.startsWith('#') &&
      !href.startsWith('/')
    ) {
      href = cleanBase ? `${cleanBase}/${href}` : `/${href}`;
    }
    return {
      code: t.locale.code,
      upperCode: t.locale.code.toUpperCase(),
      label: t.locale.label,
      href,
      isCurrent: t.isCurrent,
    };
  });

  const rawSections = Array.isArray(frontmatter.sections)
    ? (frontmatter.sections as HomepageSection[])
    : [];
  const homepageSections =
    rawSections.length > 0
      ? renderHomepageSectionsHtml(rawSections, {
          baseUrl: context.baseUrl,
          siteTitle: context.siteTitle,
          posts: posts.map((p) => ({
            title: p.title,
            href: p.href,
            description: p.description,
            date: p.date,
            author: p.author,
            readingTime: p.readingTime,
          })),
        })
      : '';

  return {
    // Trusted pre-rendered HTML tokens (also accessible via {{{ ... }}})
    head,
    styles: compiledCss,
    css: compiledCss,
    scripts: compiledJs,
    js: compiledJs,
    content: bodyHtml,
    body: bodyHtml,
    homepageSections,
    hasSections: rawSections.length > 0,
    sidebar,
    nav: sidebar,
    navigation: sidebar,
    toc,
    breadcrumbs,
    pagination,
    searchModal,
    search_modal: searchModal,
    mobileHeader,
    mobile_header: mobileHeader,
    topbar,
    standardTopBar: topbar,
    navBackdrop,
    nav_backdrop: navBackdrop,
    floatingExpandButton,
    floating_expand_button: floatingExpandButton,
    languagePicker,
    langPicker: languagePicker,

    // Flat page/site metadata (backwards compatible with existing layouts)
    title: displayTitle,
    metaTitle: page.title || context.siteTitle,
    description: page.description || context.manifest.description || '',
    siteTitle: context.siteTitle,
    site_title: context.siteTitle,
    siteDescription: context.manifest.description || '',
    homeHref,
    baseUrl: context.baseUrl,
    siteUrl: context.siteUrl || '',
    locale: context.currentLocale?.code || 'en',
    lang: context.currentLocale?.lang || context.currentLocale?.code || 'en',
    dir: context.currentLocale?.dir || 'ltr',
    themeName: theme.meta.name,
    layout: layoutName,
    year: new Date().getFullYear(),
    publishedAt,
    date: publishedAt,
    author,
    tags,
    categories,
    readingTime: page.readingTime?.text || '',
    isHome,
    hasToc: toc.length > 0,
    hasPosts: posts.length > 0,
    isMultilingual: Boolean(context.locales && context.locales.length > 1),

    // Rich structured objects for Astro-style templates
    site: {
      title: context.siteTitle,
      description: context.manifest.description || '',
      baseUrl: context.baseUrl,
      siteUrl: context.siteUrl || '',
      homeHref,
    },
    page: {
      id: page.id,
      kind: page.kind,
      title: displayTitle,
      metaTitle: page.title || context.siteTitle,
      description: page.description || '',
      slug: page.slug,
      unlocalizedSlug: page.unlocalizedSlug ?? page.slug,
      href: getPageHref(page, context),
      publishedAt,
      date: publishedAt,
      author,
      tags,
      categories,
      readingTime: page.readingTime?.text || '',
      frontmatter,
      isHome,
    },
    posts,
    featuredPost: posts[0] || null,
    otherPosts: posts.slice(1),
    pages: visiblePages,
    navItems,
    translations,
    frontmatter,
    themeConfig: context.themeConfig || {},
    dict: context.dict || {},
  };
}

/**
 * Defines a rich, multi-component, slot-overridable VoluDoc theme.
 *
 * Users consuming this theme can swizzle (override) any individual component
 * simply by creating `components/<ComponentName>.html` or `.voludoc/overrides/<ComponentName>.html`
 * in their content folder.
 */
export function defineTheme(def: ComposableThemeDefinition): SiteTheme {
  const meta: ThemeMeta = {
    id: def.id,
    name: def.name,
    description: def.description,
    author: def.author,
    version: def.version,
    category: def.category,
    extends: def.extends,
  };

  const baseTheme = def.extends ? themeRegistry.get(def.extends) : undefined;

  // Normalize layouts & components maps to lowercase keys
  const normalizedLayouts: Record<string, string> = {};
  if (def.layouts) {
    for (const [k, v] of Object.entries(def.layouts)) {
      normalizedLayouts[k.toLowerCase()] = v;
    }
  }

  const normalizedComponents: Record<string, string> = {};
  if (def.components) {
    for (const [k, v] of Object.entries(def.components)) {
      normalizedComponents[k.toLowerCase()] = v;
    }
  }

  const variablesCss = compileThemeTokensCss(def.tokens, def.variables);

  const theme: SiteTheme = {
    meta,

    renderStyles(): string {
      const parts: string[] = [];
      if (baseTheme?.renderStyles) {
        parts.push(baseTheme.renderStyles());
      } else if (def.options?.includeBaseStyles !== false) {
        parts.push(
          getBaseResetStyles(),
          getMarkdownProseStyles(),
          getSearchModalStyles(),
          getCopyButtonStyles(),
          getMermaidStyles(),
          getResponsiveNavigationStyles(),
          getPaginationStyles(),
          getBreadcrumbsStyles(),
          getReadingEnhancementsStyles()
        );
      }
      if (variablesCss) parts.push(variablesCss);
      if (def.styles) parts.push(def.styles);
      return parts.filter(Boolean).join('\n\n');
    },

    renderScripts(): string {
      const parts: string[] = [];
      if (baseTheme?.renderScripts) {
        parts.push(baseTheme.renderScripts());
      } else {
        parts.push(getBaseClientBundle());
      }
      if (def.scripts) parts.push(def.scripts);
      return parts.filter(Boolean).join('\n\n');
    },

    renderPage(context: ThemeRenderContext): string {
      // Merge theme components with user repo overrides (user overrides win — Starlight-style swizzling!)
      const mergedComponents: Record<string, string> = { ...normalizedComponents };
      if (context.components) {
        for (const [k, v] of Object.entries(context.components)) {
          mergedComponents[k.toLowerCase()] = v;
        }
      }

      // Resolve layout: frontmatter.layout -> auto home/post layout -> default layout
      const fmLayout = String(context.currentPage.frontmatter?.layout || '').toLowerCase();
      const isHome =
        context.currentPage.unlocalizedSlug === '' ||
        context.currentPage.slug === '' ||
        context.currentPage.slug === 'index';

      let chosenLayout: string | undefined;
      if (fmLayout && normalizedLayouts[fmLayout]) {
        chosenLayout = normalizedLayouts[fmLayout];
      } else if (isHome && normalizedLayouts.home) {
        chosenLayout = normalizedLayouts.home;
      } else if (context.currentPage.kind === 'post' && normalizedLayouts.post) {
        chosenLayout = normalizedLayouts.post;
      } else {
        chosenLayout = normalizedLayouts.default || normalizedLayouts.layout || normalizedLayouts.base;
      }

      if (chosenLayout) {
        const compiledCss = this.renderStyles();
        const compiledJs = this.renderScripts();
        const hasPosts = context.allPages.some((p) => !p.hidden && p.slug !== '404' && p.kind === 'post');
        const scope = buildTemplateScope(context, this, compiledCss, compiledJs, {
          collapsibleNav: def.options?.collapsibleNav,
          promoteLeadingH1: layoutPromotesLeadingH1(chosenLayout, context, hasPosts),
        });
        return renderTemplate(chosenLayout, scope, { components: mergedComponents });
      }

      // Fallback to parent theme if this theme only overrides styles/scripts/variables
      const candidateFallback = baseTheme || themeRegistry.get('docs');
      const fallback = candidateFallback && candidateFallback !== theme ? candidateFallback : docsTheme;
      return fallback.renderPage({
        ...context,
        customStyles: [context.customStyles, variablesCss, def.styles].filter(Boolean).join('\n\n'),
        customScripts: [context.customScripts, def.scripts].filter(Boolean).join('\n\n'),
      });
    },
  };

  return theme;
}

/**
 * Type guard checking if an imported value is a SiteTheme or a ComposableThemeDefinition.
 */
export function isSiteTheme(value: unknown): value is SiteTheme {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    typeof (value as SiteTheme).renderPage === 'function' &&
    typeof (value as SiteTheme).renderStyles === 'function' &&
    typeof (value as SiteTheme).renderScripts === 'function' &&
    Boolean((value as SiteTheme).meta?.id)
  );
}

export function isComposableThemeDefinition(value: unknown): value is ComposableThemeDefinition {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    typeof (value as ComposableThemeDefinition).id === 'string' &&
    typeof (value as ComposableThemeDefinition).name === 'string' &&
    !isSiteTheme(value)
  );
}
