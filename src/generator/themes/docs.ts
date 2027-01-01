import type { SiteTheme, ThemeRenderContext } from '../types.js';
import { renderPageBody } from '../markdown-to-html.js';
import type { NavigationItem, HeadingNode, SearchRecord } from '../../core/types.js';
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
} from './base/styles.js';
import { getBaseClientBundle } from './base/scripts.js';
import { renderHead, renderSearchModal, renderStandardTopBar, renderNavBackdrop, renderBreadcrumbs, renderPagination, escapeHtml } from './base/html.js';

export const docsTheme: SiteTheme = {
  meta: {
    id: 'docs',
    name: 'Documentation & Knowledge Base',
    description: 'Technical documentation theme with left sidebar navigation, on-page table of contents, and search.',
    category: 'docs',
    version: '1.0.0',
    author: 'VoluDoc Team',
  },

  renderStyles(): string {
    return `
:root, [data-theme="light"] {
  --bg-primary: #ffffff;
  --bg-sidebar: #f8fafc;
  --text-primary: #0f172a;
  --text-secondary: #334155;
  --text-muted: #64748b;
  --border-color: #e2e8f0;
  --accent: #0284c7;
  --accent-hover: #0369a1;
  --accent-light: #e0f2fe;
  --code-bg: #f1f5f9;
  --font-sans: system-ui, -apple-system, sans-serif;
  --font-mono: ui-monospace, Menlo, Monaco, monospace;
}

[data-theme="dark"] {
  --bg-primary: #0f172a;
  --bg-sidebar: #090d16;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #1e293b;
  --accent: #38bdf8;
  --accent-hover: #7dd3fc;
  --accent-light: #0c4a6e;
  --code-bg: #1e293b;
}

${getBaseResetStyles()}

body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  transition: background-color 0.2s ease, color 0.2s ease;
}

${getMarkdownProseStyles({
  accentVar: 'var(--accent)',
  bgSubtleVar: 'var(--bg-sidebar)',
  borderColorVar: 'var(--border-color)',
  textSecondaryVar: 'var(--text-secondary)',
  codeBgVar: 'var(--code-bg)',
})}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getMermaidStyles()}
${getResponsiveNavigationStyles()}
${getPaginationStyles()}
${getBreadcrumbsStyles()}
${getReadingEnhancementsStyles()}

.docs-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Left Sidebar */
.docs-sidebar {
  width: 280px;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  padding: 1.5rem 1rem;
  overflow-y: auto;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  flex-shrink: 0;
}
.sidebar-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}
.sidebar-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  display: block;
}
details.nav-section {
  margin-bottom: 0.75rem;
}
details.nav-section summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.nav-section summary::-webkit-details-marker {
  display: none;
}
.nav-section-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.4rem 0.5rem;
  text-align: left;
  border-radius: 6px;
  transition: all 0.15s;
  font-family: inherit;
}
.nav-section-header:hover {
  background: var(--accent-light);
}
.nav-section-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.nav-section-header:hover .nav-section-title {
  color: var(--accent);
}
.section-toggle {
  font-size: 0.7rem;
  color: var(--text-muted);
  transition: transform 0.2s ease;
}
details.nav-section[open] > summary .section-toggle {
  transform: rotate(0deg);
}
details.nav-section:not([open]) > summary .section-toggle {
  transform: rotate(-90deg);
}
.nav-section-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.nav-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.6rem;
  font-size: 0.875rem;
  color: var(--text-secondary);
  border-radius: 6px;
  text-decoration: none;
  margin-bottom: 2px;
  transition: all 0.12s;
}
.nav-link:hover {
  background: var(--accent-light);
  color: var(--accent);
  text-decoration: none;
}
.nav-link.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
}
.nav-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95em;
  margin-right: 0.35rem;
}
.nav-badge {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: var(--accent-light);
  color: var(--accent);
}

/* Main Content */
.docs-main {
  flex: 1;
  max-width: 820px;
  padding: 3rem 3.5rem;
}

/* Right Table of Contents */
.docs-toc {
  width: 240px;
  padding: 2.5rem 1.5rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
  font-size: 0.85rem;
}
.toc-title { font-weight: 700; color: var(--text-muted); margin-bottom: 0.75rem; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.05em; }
.toc-list { list-style: none; }
.toc-item { margin-bottom: 0.4rem; }
.toc-link { color: var(--text-muted); text-decoration: none; display: block; }
.toc-link:hover, .toc-link.active { color: var(--accent); }
.toc-level-3 { padding-left: 1rem; }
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
    const { currentPage, siteTitle, baseUrl, navigation } = context;
    const { bodyHtml, headingHtml, headingId } = renderPageBody(currentPage.content, currentPage.title);

    const resolveHref = (item: NavigationItem): string => {
      if (item.href) {
        if (item.href.startsWith('http://') || item.href.startsWith('https://') || item.href.startsWith('mailto:') || item.href.startsWith('#')) {
          return item.href;
        }
        if (item.href.startsWith('/')) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, '')}${item.href}` : item.href;
        }
        const clean = item.href.replace(/^\/+/, '').replace(/\.html$/, '');
        const filename = clean === '' || clean === 'index' ? 'index.html' : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, '')}/${filename}` : `/${filename}`;
      }
      if (item.sourceId || item.relativePath) {
        const src = (item.sourceId || item.relativePath || '').replace(/^\/+/, '').replace(/\.html$/, '').replace(/\.(md|markdown)$/i, '');
        const filename = src === '' || src === 'index' ? 'index.html' : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, '')}/${filename}` : `/${filename}`;
      }
      return '#';
    };

    const isMatchActive = (item: NavigationItem): boolean => {
      if (item.sourceId === currentPage.id) return true;
      if (item.relativePath && item.relativePath === currentPage.relativePath) return true;
      if (item.href) {
        const cleanHref = item.href.replace(/^\/+/, '').replace(/\.html$/, '');
        const cleanCurrent = (currentPage.slug || '').replace(/^\/+/, '').replace(/\.html$/, '');
        if (cleanHref === cleanCurrent || (cleanHref === 'index' && (cleanCurrent === '' || cleanCurrent === 'index'))) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, '') === cleanCurrent.replace(/\/index$/, '')) {
          return true;
        }
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(isMatchActive);
      }
      return false;
    };

    const renderNavTree = (items: NavigationItem[], depth = 0): string => {
      return items
        .filter((i) => !i.hidden)
        .map((item) => {
          const iconSpan = item.icon ? `<span class="nav-icon">${item.icon}</span>` : '';
          const badgeSpan = item.badge ? `<span class="nav-badge">${item.badge}</span>` : '';

          if (item.children && item.children.length > 0) {
            const hasActiveChild = isMatchActive(item);
            return `
              <details class="nav-section ${hasActiveChild ? 'section-active' : ''}" open>
                <summary class="nav-section-header">
                  <span class="nav-section-title">
                    ${iconSpan}
                    <span>${escapeHtml(item.title)}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="section-toggle">▾</span>
                  </span>
                </summary>
                <div class="nav-section-children" style="padding-left: ${depth > 0 ? '0.75rem' : '0.25rem'}">
                  ${renderNavTree(item.children, depth + 1)}
                </div>
              </details>
            `;
          }
          const href = resolveHref(item);
          const isActive = isMatchActive(item);
          return `
            <a href="${href}" class="nav-link ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
              <span style="display:inline-flex;align-items:center;">
                ${iconSpan}
                <span>${escapeHtml(item.title)}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
        })
        .join('');
    };

    const renderToc = (nodes?: HeadingNode[]): string => {
      if (!nodes || nodes.length === 0) return `<p style="color:var(--text-muted)">${escapeHtml(context.dict?.tocNoOutline || 'No outline')}</p>`;
      return `
        <ul class="toc-list">
          ${nodes
            .map(
              (h) => `
            <li class="toc-item toc-level-${h.level}">
              <a href="#${h.id}" class="toc-link">${escapeHtml(h.title)}</a>
            </li>
          `
            )
            .join('')}
        </ul>
      `;
    };

    const docTitle = context.dict?.documentation || context.dict?.navigation || 'Documentation';
    const tocTitle = context.dict?.onThisPage || 'On This Page';
    const lang = context.currentLocale?.lang || context.currentLocale?.code || 'en';
    const dir = context.currentLocale?.dir || 'ltr';

    return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}" dir="${escapeHtml(dir)}">
<head>
${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}
  <div class="docs-layout">
    <aside class="docs-sidebar voludoc-sidebar">
      <div class="sidebar-header-row">
        <span class="sidebar-title">${escapeHtml(docTitle)}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>
      ${renderNavTree(navigation)}
    </aside>

    <main class="docs-main">
      ${renderBreadcrumbs(context)}
      <article class="prose">
        <h1${headingId ? ` id="${escapeHtml(headingId)}"` : ''}>${headingHtml}</h1>
        ${bodyHtml}
      </article>
      ${renderPagination(context)}
    </main>

    <aside class="docs-toc">
      <div class="toc-title">${escapeHtml(tocTitle)}</div>
      ${renderToc(currentPage.toc)}
    </aside>
  </div>
  ${renderSearchModal(context.dict)}
  <script>${this.renderScripts(baseUrl, context.manifest.searchIndex, context.dict, context.currentLocale)}</script>
</body>
</html>`;
  },
};

