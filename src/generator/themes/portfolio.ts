import type { SiteTheme, ThemeRenderContext } from '../types.js';
import { renderMarkdownToHtml, renderPageBody } from '../markdown-to-html.js';
import type { NavigationItem, ResolvedPost, ResolvedCollection, SearchRecord } from '../../core/types.js';
import {
  getBaseResetStyles,
  getMarkdownProseStyles,
  getSearchModalStyles,
  getCopyButtonStyles,
  getMermaidStyles,
  getResponsiveNavigationStyles,
  getPaginationStyles,
  getCodeTabsAndMathStyles,
  getReadingEnhancementsStyles,
} from './base/styles.js';
import { getBaseClientBundle } from './base/scripts.js';
import { renderHead, renderSearchModal, renderNavBackdrop, renderLanguagePicker, renderPagination, getLocalizedHomeHref, escapeHtml } from './base/html.js';

export const portfolioTheme: SiteTheme = {
  meta: {
    id: 'portfolio',
    name: 'Personal & Portfolio',
    description: 'Clean personal website with profile hero, showcase cards, blog feed, and social links.',
    category: 'portfolio',
    version: '1.0.0',
    author: 'VoluDoc Team',
  },

  renderStyles(): string {
    return `
:root {
  --bg-primary: #f8fafc;
  --bg-surface: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --border-color: #e2e8f0;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-light: #eff6ff;
  --code-bg: #f1f5f9;
  --radius: 12px;
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

${getBaseResetStyles()}
${getResponsiveNavigationStyles()}
${getMermaidStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-primary: #090d16;
    --bg-surface: #111827;
    --text-primary: #f8fafc;
    --text-secondary: #94a3b8;
    --text-muted: #64748b;
    --border-color: #1f2937;
    --accent: #3b82f6;
    --accent-hover: #60a5fa;
    --accent-light: #1e293b;
    --code-bg: #1e293b;
  }
}

[data-theme="dark"] {
  --bg-primary: #090d16;
  --bg-surface: #111827;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #1f2937;
  --accent: #3b82f6;
  --accent-hover: #60a5fa;
  --accent-light: #1e293b;
  --code-bg: #1e293b;
}

[data-theme="light"] {
  --bg-primary: #f8fafc;
  --bg-surface: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --border-color: #e2e8f0;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-light: #eff6ff;
  --code-bg: #f1f5f9;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

${getMarkdownProseStyles({
  accentVar: 'var(--accent)',
  bgSubtleVar: 'var(--bg-surface)',
  borderColorVar: 'var(--border-color)',
  textSecondaryVar: 'var(--text-secondary)',
  codeBgVar: 'var(--code-bg)',
})}

a { color: var(--accent); text-decoration: none; transition: color 0.15s; }
a:hover { color: var(--accent-hover); text-decoration: underline; }

.site-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 1.5rem;
  width: 100%;
  flex: 1;
}

/* Header & Nav */
.site-header {
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-surface);
  position: sticky;
  top: 0;
  z-index: 40;
  backdrop-filter: blur(8px);
}
.header-inner {
  max-width: 900px;
  margin: 0 auto;
  padding: 1rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.site-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.site-nav {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.nav-item {
  position: relative;
  list-style: none;
}
.nav-link, .nav-dropdown-toggle {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.65rem;
  border-radius: 6px;
  transition: all 0.15s;
  text-decoration: none;
  font-family: inherit;
}
.nav-link:hover, .nav-link.active, .nav-dropdown-toggle:hover, .nav-dropdown-toggle.active, .nav-item:hover .nav-dropdown-toggle {
  color: var(--accent);
  background: var(--accent-light);
  text-decoration: none;
}
.dropdown-chevron {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  display: inline-block;
  line-height: 1;
}
.nav-item:hover .dropdown-chevron, .nav-item.open .dropdown-chevron {
  transform: rotate(180deg);
}
.nav-dropdown-menu {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 180px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  padding: 0.35rem;
  z-index: 50;
  list-style: none;
  margin-top: 0.25rem;
}
.nav-item:hover > .nav-dropdown-menu,
.nav-item:focus-within > .nav-dropdown-menu,
.nav-item.open > .nav-dropdown-menu {
  display: block;
  animation: fadeIn 0.15s ease-out;
}
.dropdown-item {
  list-style: none;
}
.dropdown-link {
  display: block;
  padding: 0.45rem 0.75rem;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  border-radius: 6px;
  text-decoration: none;
  transition: all 0.12s;
  white-space: nowrap;
}
.dropdown-link:hover, .dropdown-link.active {
  background: var(--accent-light);
  color: var(--accent);
  text-decoration: none;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.theme-btn, .search-btn, .portfolio-nav-toggle {
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 0.4rem 0.6rem;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  transition: all 0.15s;
}
.theme-btn:hover, .search-btn:hover, .portfolio-nav-toggle:hover {
  background: var(--accent-light);
  color: var(--accent);
  border-color: var(--accent);
}
.portfolio-layout {
  display: flex;
  max-width: 1240px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
  width: 100%;
}
.portfolio-sidebar {
  width: 270px;
  background: var(--bg-surface);
  border-right: 1px solid var(--border-color);
  padding: 1.5rem 1rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.portfolio-sidebar-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin-bottom: 1rem;
  display: block;
}
.portfolio-sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.portfolio-sidebar-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.65rem;
  border-radius: 6px;
  font-size: 0.85rem;
  color: var(--text-secondary);
  text-decoration: none;
  transition: all 0.12s;
  font-weight: 500;
}
.portfolio-sidebar-link:hover {
  background: var(--accent-light);
  color: var(--accent);
  text-decoration: none;
}
.portfolio-sidebar-link.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
  text-decoration: none;
}
.portfolio-nav-toggle {
  display: none;
}

@media (max-width: 768px) {
  .portfolio-nav-toggle {
    display: inline-flex;
  }
  .site-nav {
    display: none;
    position: fixed;
    top: 57px;
    left: 0;
    right: 0;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-color);
    flex-direction: column;
    padding: 1rem 1.5rem;
    gap: 0.5rem;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.15);
    z-index: 100;
  }
  body.nav-open .site-nav {
    display: flex;
  }
  body.nav-open {
    overflow: hidden;
  }
}

/* Hero Section */
.profile-hero {
  padding: 3rem 0 2rem;
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.hero-header {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}
.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--border-color);
}
.avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--accent-light);
  color: var(--accent);
  font-size: 2rem;
  font-weight: 700;
}
.hero-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.hero-name {
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--text-primary);
  margin: 0;
}
.hero-role {
  font-size: 1.1rem;
  color: var(--text-secondary);
  font-weight: 500;
}
.hero-bio {
  font-size: 1.05rem;
  color: var(--text-secondary);
  line-height: 1.6;
  max-width: 650px;
}
.social-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.social-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.75rem;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 9999px;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  text-decoration: none;
  transition: all 0.15s;
}
.social-badge:hover {
  background: var(--accent-light);
  color: var(--accent);
  border-color: var(--accent);
  text-decoration: none;
}

/* Content Area */
.content-wrapper {
  padding: 2rem 0 4rem;
}

/* Portfolio Section */
.portfolio-section {
  margin: 3rem 0;
}
.section-heading {
  font-size: 1.35rem;
  font-weight: 700;
  margin-bottom: 1.25rem;
  color: var(--text-primary);
}

/* Grid / Cards (Collections & Posts) */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.25rem;
  margin: 1.5rem 0;
}
.item-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 0.15s, border-color 0.15s;
  text-decoration: none;
}
.item-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  text-decoration: none;
}
.card-meta {
  font-size: 0.75rem;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.card-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}
.card-excerpt {
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin-bottom: 1rem;
}
.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: auto;
}
.card-tag {
  font-size: 0.7rem;
  padding: 0.15rem 0.5rem;
  background: var(--bg-primary);
  border-radius: 4px;
  color: var(--text-muted);
}

/* Posts Feed */
.posts-feed {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.post-item {
  display: block;
  padding: 1rem 1.25rem;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  text-decoration: none;
  transition: all 0.15s;
}
.post-item:hover {
  border-color: var(--accent);
  text-decoration: none;
}
.post-item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.25rem;
}
.post-item-title {
  font-weight: 600;
  color: var(--text-primary);
  font-size: 1rem;
}
.post-item-date {
  font-size: 0.8rem;
  color: var(--text-muted);
}
.post-item-desc {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

/* Post Metadata Row */
.post-meta-row {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-bottom: 1.5rem;
}

/* Backlinks Section */
.backlinks-section {
  margin-top: 3.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border-color);
}
.backlinks-title {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.75rem;
}
.backlinks-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
}

/* Footer */
.site-footer {
  border-top: 1px solid var(--border-color);
  background: var(--bg-surface);
  padding: 2rem 0;
  margin-top: auto;
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-muted);
}
    `;
  },

  renderScripts(
    baseUrl = '',
    searchIndex?: SearchRecord[],
    dict?: Record<string, string>,
    currentLocale?: import('../../core/types.js').LocaleConfig
  ): string {
    const searchIndexUrl = currentLocale
      ? `${baseUrl ? baseUrl.replace(/\/+$/, '') : ''}/search-index-${currentLocale.code}.json`
      : undefined;
    return getBaseClientBundle({ baseUrl, searchIndex, searchIndexUrl, dict });
  },

  renderPage(context: ThemeRenderContext): string {
    const { currentPage, siteTitle, baseUrl, navigation, manifest, allPages } = context;
    const isHome = currentPage.slug === '' || currentPage.slug === 'index' || currentPage.relativePath === 'index.md' || (currentPage.unlocalizedSlug === '' && (!currentPage.frontmatter || !(currentPage.frontmatter as Record<string, unknown>).layout));

    // Frontmatter profile values if layout === 'profile' or on home page
    const fm = (currentPage.frontmatter || {}) as Record<string, unknown>;
    const isProfile = isHome || fm.layout === 'profile' || !!fm.avatar || !!fm.bio;

    const renderedBody = !isProfile
      ? renderPageBody(currentPage.content, currentPage.title)
      : { headingHtml: escapeHtml(currentPage.title), headingId: undefined, bodyHtml: renderMarkdownToHtml(currentPage.content) };
    const bodyHtml = renderedBody.bodyHtml;
    const pageHeadingTag = renderedBody.headingHtml
      ? `<h1${renderedBody.headingId ? ` id="${escapeHtml(renderedBody.headingId)}"` : ''}>${renderedBody.headingHtml}</h1>`
      : '';

    const resolveHref = (navItem: NavigationItem): string => {
      if (navItem.href) {
        if (navItem.href.startsWith('http://') || navItem.href.startsWith('https://') || navItem.href.startsWith('mailto:') || navItem.href.startsWith('#')) {
          return navItem.href;
        }
        if (navItem.href.startsWith('/')) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, '')}${navItem.href}` : navItem.href;
        }
        const clean = navItem.href.replace(/^\/+/, '').replace(/\.html$/, '');
        const filename = clean === '' || clean === 'index' ? 'index.html' : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, '')}/${filename}` : `/${filename}`;
      }
      if (navItem.sourceId || navItem.relativePath) {
        const src = (navItem.sourceId || navItem.relativePath || '').replace(/^\/+/, '').replace(/\.html$/, '').replace(/\.(md|markdown)$/i, '');
        const filename = src === '' || src === 'index' ? 'index.html' : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, '')}/${filename}` : `/${filename}`;
      }
      return '#';
    };

    const isMatchActive = (navItem: NavigationItem): boolean => {
      if (navItem.sourceId === currentPage.id) return true;
      if (navItem.relativePath && navItem.relativePath === currentPage.relativePath) return true;
      if (navItem.href) {
        const cleanHref = navItem.href.replace(/^\/+/, '').replace(/\.html$/, '');
        const cleanCurrent = (currentPage.slug || '').replace(/^\/+/, '').replace(/\.html$/, '');
        if (cleanHref === cleanCurrent || (cleanHref === 'index' && (cleanCurrent === '' || cleanCurrent === 'index'))) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, '') === cleanCurrent.replace(/\/index$/, '')) {
          return true;
        }
      }
      if (navItem.children && navItem.children.length > 0) {
        return navItem.children.some(isMatchActive);
      }
      return false;
    };

    // Header nav links (top level + sub items as dropdown)
    const navHtml = (navigation || [])
      .filter((item) => !item.hidden)
      .map((item) => {
        const iconSpan = item.icon ? `<span class="nav-icon">${item.icon}</span>` : '';
        const badgeSpan = item.badge ? `<span class="nav-badge">${item.badge}</span>` : '';
        const hasChildren = item.children && item.children.length > 0;
        const isActive = isMatchActive(item);

        if (hasChildren) {
          const subLinks = (item.children || [])
            .filter((c) => !c.hidden)
            .map((c) => {
              const cActive = isMatchActive(c);
              const cHref = resolveHref(c);
              const cIcon = c.icon ? `<span class="nav-icon">${c.icon}</span>` : '';
              const cBadge = c.badge ? `<span class="nav-badge">${c.badge}</span>` : '';
              return `
                <li class="dropdown-item">
                  <a href="${cHref}" class="dropdown-link ${cActive ? 'active' : ''}">
                    ${cIcon}
                    <span>${escapeHtml(c.title)}</span>
                    ${cBadge}
                  </a>
                </li>
              `;
            })
            .join('');

          return `
            <li class="nav-item has-dropdown">
              <button type="button" class="nav-dropdown-toggle ${isActive ? 'active' : ''}">
                ${iconSpan}
                <span>${escapeHtml(item.title)}</span>
                ${badgeSpan}
                <span class="dropdown-chevron">▾</span>
              </button>
              <ul class="nav-dropdown-menu">
                ${subLinks}
              </ul>
            </li>
          `;
        }

        const href = resolveHref(item);
        return `
          <li class="nav-item">
            <a href="${href}" class="nav-link ${isActive ? 'active' : ''}">
              ${iconSpan}
              <span>${escapeHtml(item.title)}</span>
              ${badgeSpan}
            </a>
          </li>
        `;
      })
      .join('');

    // Left Sidebar nav items for docs/pages and mobile off-canvas drawer
    const sidebarNavHtml = (navigation || [])
      .filter((item) => !item.hidden)
      .map((item) => {
        const iconSpan = item.icon ? `<span style="margin-right:0.4rem;">${item.icon}</span>` : '';
        const badgeSpan = item.badge ? `<span class="card-tag" style="margin-left:auto;font-size:0.65rem;">${item.badge}</span>` : '';
        const isActive = isMatchActive(item);
        const href = resolveHref(item);

        if (item.children && item.children.length > 0) {
          return `
            <details class="nav-details" open style="margin-bottom: 0.5rem;">
              <summary class="portfolio-sidebar-link ${isActive ? 'active' : ''}" style="cursor:pointer;list-style:none;">
                <span style="display:inline-flex;align-items:center;">
                  ${iconSpan}
                  <span>${escapeHtml(item.title)}</span>
                </span>
                <span style="font-size:0.7rem;color:var(--text-muted);margin-left:auto;">▾</span>
              </summary>
              <div style="padding-left: 0.75rem; display: flex; flex-direction: column; gap: 2px; margin-top: 2px;">
                ${item.children
                  .filter((c) => !c.hidden)
                  .map((c) => {
                    const cActive = isMatchActive(c);
                    const cHref = resolveHref(c);
                    const cIcon = c.icon ? `<span style="margin-right:0.4rem;">${c.icon}</span>` : '';
                    return `
                      <a href="${cHref}" class="portfolio-sidebar-link ${cActive ? 'active' : ''}"${cActive ? ' aria-current="page"' : ''}>
                        <span style="display:inline-flex;align-items:center;">
                          ${cIcon}
                          <span>${escapeHtml(c.title)}</span>
                        </span>
                      </a>
                    `;
                  })
                  .join('')}
              </div>
            </details>
          `;
        }

        return `
          <a href="${href}" class="portfolio-sidebar-link ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
            <span style="display:inline-flex;align-items:center;">
              ${iconSpan}
              <span>${escapeHtml(item.title)}</span>
            </span>
            ${badgeSpan}
          </a>
        `;
      })
      .join('');

    // Hero Header for Profile / Home
    let heroHtml = '';
    if (isProfile) {
      const siteAuthor = ((manifest.siteConfig as Record<string, unknown> | undefined)?.author as string) || '';
      const avatarUrl = (fm.avatar as string) || (siteAuthor ? `https://unavatar.io/${encodeURIComponent(siteAuthor)}` : '');
      const name = (fm.name as string) || (fm.author as string) || siteAuthor || siteTitle;
      const role = (fm.role as string) || (fm.title as string && fm.title !== siteTitle ? (fm.title as string) : '') || '';
      const bio = (fm.bio as string) || (fm.description as string) || manifest.description || '';
      const socials = (fm.socials as Record<string, string>) || {};

      const socialsList = Object.entries(socials)
        .map(([platform, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="social-badge">${escapeHtml(platform)} ↗</a>`)
        .join('');

      heroHtml = `
        <div class="profile-hero">
          <div class="hero-header">
            ${
              avatarUrl
                ? `<img src="${avatarUrl}" alt="${escapeHtml(name)}" class="avatar" />`
                : `<div class="avatar avatar-placeholder">${escapeHtml(name.charAt(0).toUpperCase())}</div>`
            }
            <div class="hero-info">
              <h1 class="hero-name">${escapeHtml(name)}</h1>
              ${role ? `<div class="hero-role">${escapeHtml(role)}</div>` : ''}
            </div>
          </div>
          ${bio ? `<div class="hero-bio">${escapeHtml(bio)}</div>` : ''}
          ${socialsList ? `<div class="social-links">${socialsList}</div>` : ''}
        </div>
      `;
    }

    // Projects / Featured showcase items
    let showcaseHtml = '';
    const projects = (fm.projects || fm.showcase) as Array<Record<string, unknown>> | undefined;
    if (projects && Array.isArray(projects) && projects.length > 0) {
      showcaseHtml = `
        <section class="portfolio-section">
          <h2 class="section-heading">${escapeHtml(context.dict?.featuredProjects || 'Featured Projects')}</h2>
          <div class="card-grid">
            ${projects
              .map((p) => {
                const title = (p.title as string) || 'Project';
                const desc = (p.description as string) || '';
                const link = (p.link as string) || (p.url as string) || '#';
                const tags = ((p.tags as string[]) || []).map((t) => `<span class="card-tag">${escapeHtml(t)}</span>`).join('');
                return `
                  <a href="${link}" class="item-card" ${link.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                    <div>
                      <h3 class="card-title">${escapeHtml(title)}</h3>
                      ${desc ? `<p class="card-excerpt">${escapeHtml(desc)}</p>` : ''}
                    </div>
                    ${tags ? `<div class="card-tags">${tags}</div>` : ''}
                  </a>
                `;
              })
              .join('')}
          </div>
        </section>
      `;
    }

    // Recent Posts / Collection Feed if on Home/Profile
    let feedHtml = '';
    if (isProfile) {
      const posts = allPages
        .filter((p) => p.slug !== 'index' && p.slug !== '' && p.relativePath !== 'index.md')
        .slice(0, 6);

      if (posts.length > 0) {
        feedHtml = `
          <section class="portfolio-section">
            <h2 class="section-heading">${escapeHtml(context.dict?.recentNotes || context.dict?.recentPosts || 'Recent Notes & Articles')}</h2>
            <div class="posts-feed">
              ${posts
                .map((post) => {
                  const postHref = baseUrl ? `${baseUrl.replace(/\/+$/, '')}/${post.slug === 'index' ? 'index.html' : `${post.slug.replace(/^\/+/, '').replace(/\.html$/, '')}.html`}` : `${post.slug}.html`;
                  const pFm = (post.frontmatter || {}) as Record<string, unknown>;
                  const date = (pFm.date as string) || (pFm.publishedAt as string) || '';
                  return `
                    <a href="${postHref}" class="post-item">
                      <div class="post-item-header">
                        <span class="post-item-title">${escapeHtml(post.title)}</span>
                        ${date ? `<span class="post-item-date">${escapeHtml(date)}</span>` : ''}
                      </div>
                      ${post.description ? `<div class="post-item-desc">${escapeHtml(post.description)}</div>` : ''}
                    </a>
                  `;
                })
                .join('')}
            </div>
          </section>
        `;
      }
    }

    // Backlinks list
    const backlinksHtml =
      currentPage.backlinks && currentPage.backlinks.length > 0
        ? `
      <div class="backlinks-section">
        <div class="backlinks-title">${escapeHtml(context.dict?.referencedIn || 'Referenced in:')}</div>
        <ul class="backlinks-list">
          ${currentPage.backlinks
            .map((backlinkId) => {
              const backlinkDoc = allPages.find((p) => p.id === backlinkId);
              return backlinkDoc
                ? `<li><a href="${baseUrl}${backlinkDoc.slug}" class="social-badge">📄 ${escapeHtml(backlinkDoc.title)}</a></li>`
                : '';
            })
            .join('')}
        </ul>
      </div>
    `
        : '';

    const lang = context.currentLocale?.lang || context.currentLocale?.code || 'en';
    const dir = context.currentLocale?.dir || 'ltr';

    const homeHref = getLocalizedHomeHref(context);
    const hasSidebar = !isProfile && (navigation || []).length > 0;
    const sidebarTitle = context.dict?.navigation || context.dict?.documentation || 'Navigation';

    return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}" dir="${escapeHtml(dir)}">
<head>
${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  <header class="site-header">
    <div class="header-inner">
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <button type="button" class="portfolio-nav-toggle" data-mobile-menu-toggle aria-label="${escapeHtml(context.dict?.toggleNav || 'Toggle navigation menu')}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
        <a href="${escapeHtml(homeHref)}" class="site-title">${escapeHtml(siteTitle)}</a>
      </div>
      <nav>
        <ul class="site-nav">
          ${navHtml}
        </ul>
      </nav>
      <div class="header-actions">
        <button type="button" id="search-open-btn" class="search-btn" data-search-trigger title="${escapeHtml(context.dict?.searchPlaceholder || 'Search')}" aria-label="${escapeHtml(context.dict?.searchPlaceholder || 'Open search')}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
          <span style="font-size:0.75rem;opacity:0.8">${escapeHtml(context.dict?.searchShortcut || '⌘K')}</span>
        </button>
        ${renderLanguagePicker(context)}
        <button type="button" id="theme-toggle-btn" class="theme-btn" data-theme-toggle title="${escapeHtml(context.dict?.toggleTheme || 'Toggle dark/light mode')}" aria-label="${escapeHtml(context.dict?.toggleTheme || 'Toggle dark/light mode')}">
          <span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
          </span>
        </button>
      </div>
    </div>
  </header>

  ${
    hasSidebar
      ? `
  <div class="portfolio-layout">
    <aside class="portfolio-sidebar voludoc-sidebar">
      <span class="portfolio-sidebar-title">${escapeHtml(sidebarTitle)}</span>
      <nav class="portfolio-sidebar-nav">
        ${sidebarNavHtml}
      </nav>
    </aside>

    <main class="site-container content-wrapper">
      <article class="prose">
        ${pageHeadingTag}
        ${
          currentPage.kind === 'post' && (currentPage as ResolvedPost).publishedAt
            ? `
          <div class="post-meta-row">
            <span>📅 ${(currentPage as ResolvedPost).publishedAt}</span>
            ${currentPage.readingTime ? `<span>⏱️ ${(context.dict?.readingTime || '{min} min read').replace('{min}', String(currentPage.readingTime.minutes))}</span>` : ''}
          </div>
        `
            : ''
        }
        ${bodyHtml}
      </article>
      ${backlinksHtml}
      ${renderPagination(context)}
    </main>
  </div>
  `
      : `
  <!-- Off-canvas Mobile Sidebar for Profile / Home -->
  <aside class="portfolio-sidebar voludoc-sidebar" style="display:none;">
    <span class="portfolio-sidebar-title">${escapeHtml(sidebarTitle)}</span>
    <nav class="portfolio-sidebar-nav">
      ${sidebarNavHtml}
    </nav>
  </aside>

  <main class="site-container content-wrapper">
    ${heroHtml}
    <article class="prose">
      ${!isProfile ? pageHeadingTag : ''}
      ${
        currentPage.kind === 'post' && (currentPage as ResolvedPost).publishedAt
          ? `
        <div class="post-meta-row">
          <span>📅 ${(currentPage as ResolvedPost).publishedAt}</span>
          ${currentPage.readingTime ? `<span>⏱️ ${(context.dict?.readingTime || '{min} min read').replace('{min}', String(currentPage.readingTime.minutes))}</span>` : ''}
        </div>
      `
          : ''
      }
      ${bodyHtml}
    </article>
    ${showcaseHtml}
    ${feedHtml}
    ${backlinksHtml}
    ${!isProfile ? renderPagination(context) : ''}
  </main>
  `
  }

  <footer class="site-footer">
    <div class="site-container">
      <p>${(context.dict?.publishedWith || 'Published with {brand} • {year}').replace('{brand}', '<strong>VoluDoc</strong>').replace('{year}', String(new Date().getFullYear()))}</p>
    </div>
  </footer>

  ${renderSearchModal(context.dict)}
  <script>${this.renderScripts(baseUrl, manifest.searchIndex, context.dict, context.currentLocale)}</script>
</body>
</html>`;
  },
};
