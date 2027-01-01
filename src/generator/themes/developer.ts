import type { SiteTheme, ThemeRenderContext } from '../types.js';
import { renderPageBody } from '../markdown-to-html.js';
import type { NavigationItem, HeadingNode } from '../../core/types.js';
import { getMermaidScriptTag, getMermaidStyles } from '../mermaid-helper.js';
import {
  getResponsiveNavigationStyles,
  getSearchModalStyles,
  getCopyButtonStyles,
  getPaginationStyles,
  getCodeTabsAndMathStyles,
  getBreadcrumbsStyles,
  getReadingEnhancementsStyles,
} from './base/styles.js';
import { getBaseClientBundle } from './base/scripts.js';
import { renderNavBackdrop, renderStandardTopBar, renderSearchModal, renderHead, renderBreadcrumbs, renderPagination, escapeHtml } from './base/html.js';

export const developerTheme: SiteTheme = {
  meta: {
    id: 'developer',
    name: 'Developer Hub',
    description: 'Clean developer-first technical documentation layout with top search header, grouped category sidebars, and code syntax cards.',
    category: 'docs',
    version: '1.0.0',
    author: 'Markdown Content Engine',
  },

  renderStyles(): string {
    return `
:root, [data-theme="light"] {
  --bg-primary: #ffffff;
  --bg-subtle: #fafafa;
  --bg-sidebar: #ffffff;
  --text-primary: #171717;
  --text-secondary: #404040;
  --text-muted: #737373;
  --border-color: #e5e5e5;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-light: #eff6ff;
  --code-bg: #f5f5f5;
  --badge-bg: #f3f4f6;
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, Menlo, Monaco, Consolas, monospace;
}

${getMermaidStyles()}
${getResponsiveNavigationStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getBreadcrumbsStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

[data-theme="dark"] {
  --bg-primary: #0a0a0a;
  --bg-subtle: #121212;
  --bg-sidebar: #0a0a0a;
  --text-primary: #ededed;
  --text-secondary: #a1a1aa;
  --text-muted: #71717a;
  --border-color: #262626;
  --accent: #3b82f6;
  --accent-hover: #60a5fa;
  --accent-light: #172554;
  --code-bg: #171717;
  --badge-bg: #27272a;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  transition: background-color 0.2s ease, color 0.2s ease;
}

/* Top Navigation Bar */
.dev-topbar {
  height: 60px;
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-primary);
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
}

.dev-brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  font-size: 1.05rem;
  color: var(--text-primary);
  text-decoration: none;
}
.dev-logo-badge {
  background: var(--accent);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.2rem 0.45rem;
  border-radius: 6px;
  letter-spacing: 0.05em;
}

.dev-top-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.dev-search-btn {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: var(--bg-subtle);
  border: 1px solid var(--border-color);
  padding: 0.4rem 0.8rem;
  border-radius: 8px;
  font-size: 0.8125rem;
  color: var(--text-muted);
  cursor: pointer;
  min-width: 220px;
  justify-content: space-between;
  font-family: inherit;
}
.dev-search-btn:hover {
  border-color: var(--text-muted);
}
.dev-kbd {
  font-size: 0.7rem;
  background: var(--code-bg);
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  font-family: var(--font-mono);
}

/* App Container */
.dev-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 60px);
}

/* Left Sidebar */
.dev-sidebar {
  width: 270px;
  border-right: 1px solid var(--border-color);
  padding: 1.5rem 1rem;
  position: sticky;
  top: 60px;
  height: calc(100vh - 60px);
  overflow-y: auto;
  flex-shrink: 0;
}

details.dev-nav-group {
  margin-bottom: 1.25rem;
}
details.dev-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.dev-nav-group summary::-webkit-details-marker {
  display: none;
}
.dev-group-label {
  font-size: 0.725rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  padding: 0.35rem 0.6rem;
  margin-bottom: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 6px;
  transition: background 0.15s;
}
.dev-group-label:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}
.dev-toggle-icon {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  color: var(--text-muted);
}
details.dev-nav-group[open] > summary .dev-toggle-icon {
  transform: rotate(0deg);
}
details.dev-nav-group:not([open]) > summary .dev-toggle-icon {
  transform: rotate(-90deg);
}
.dev-group-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.dev-nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.65rem;
  font-size: 0.84rem;
  color: var(--text-secondary);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
  font-weight: 500;
}
.dev-nav-item:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}
.dev-nav-item.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
}
.dev-badge {
  font-size: 0.65rem;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: var(--badge-bg);
  color: var(--text-muted);
  font-weight: 600;
}

/* Main Doc Center */
.dev-content {
  flex: 1;
  min-width: 0;
  padding: 2.5rem 3rem;
  max-width: 820px;
}

.dev-page-title {
  font-size: 2.25rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  margin-bottom: 0.75rem;
  color: var(--text-primary);
}
.dev-page-lead {
  font-size: 1.1rem;
  color: var(--text-muted);
  line-height: 1.6;
  margin-bottom: 2rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--border-color);
}

/* Prose Typography */
.dev-prose {
  color: var(--text-secondary);
  font-size: 0.96rem;
  line-height: 1.7;
}
.dev-prose h2 {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  margin: 2.25rem 0 1rem 0;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--border-color);
}
.dev-prose h3 {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 1.5rem 0 0.75rem 0;
}
.dev-prose p { margin-bottom: 1.2rem; }
.dev-prose ul, .dev-prose ol { margin: 0 0 1.2rem 1.4rem; }
.dev-prose li { margin-bottom: 0.35rem; }
.dev-prose pre {
  background: var(--code-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 1.1rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  margin-bottom: 1.4rem;
}
.dev-prose code {
  font-family: var(--font-mono);
  font-size: 0.85em;
  background: var(--code-bg);
  padding: 0.15em 0.35em;
  border-radius: 4px;
  color: var(--accent);
}
.dev-prose pre code {
  padding: 0;
  background: transparent;
  color: inherit;
}
.dev-prose blockquote {
  border-left: 3px solid var(--accent);
  padding: 0.75rem 1rem;
  background: var(--bg-subtle);
  border-radius: 0 8px 8px 0;
  margin-bottom: 1.25rem;
}
.dev-prose del { text-decoration: line-through; opacity: 0.7; }
.dev-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.dev-prose kbd { font-family: var(--font-mono); font-size: 0.8em; background: var(--code-bg); border: 1px solid var(--border-color); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
}
.table-container table, .dev-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
}
.table-container th, .table-container td, .dev-prose th, .dev-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--border-color);
  text-align: left;
}
.table-container th, .dev-prose th {
  background: var(--bg-subtle);
  font-weight: 600;
  color: var(--text-primary);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--accent); }

/* Callouts / Admonitions */
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-color); background: var(--bg-subtle); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #3b82f6; }
.callout-info .callout-title { color: #3b82f6; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); font-size: 0.85rem; color: var(--text-muted); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }

/* Right TOC */
.dev-toc {
  width: 220px;
  position: sticky;
  top: 80px;
  height: fit-content;
  max-height: calc(100vh - 100px);
  overflow-y: auto;
  padding-left: 1.5rem;
  margin-top: 2.5rem;
  flex-shrink: 0;
}
.dev-toc-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 0.75rem;
  letter-spacing: 0.05em;
}
.dev-toc a {
  display: block;
  font-size: 0.8125rem;
  color: var(--text-muted);
  text-decoration: none;
  margin-bottom: 0.4rem;
  transition: color 0.12s;
}
.dev-toc a:hover { color: var(--accent); }

/* Search Modal */
.dev-search-modal {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  z-index: 100;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;
}
.dev-search-modal.active { display: flex; }
.dev-search-box {
  width: 100%;
  max-width: 560px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  overflow: hidden;
}
.dev-search-input {
  width: 100%;
  padding: 1rem 1.25rem;
  font-size: 0.95rem;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  outline: none;
}
.dev-search-results {
  max-height: 350px;
  overflow-y: auto;
  padding: 0.5rem;
}
.dev-search-result {
  padding: 0.75rem 1rem;
  border-radius: 6px;
  display: block;
  text-decoration: none;
  color: var(--text-primary);
}
.dev-search-result:hover {
  background: var(--accent-light);
  color: var(--accent);
}
.dev-search-title { font-weight: 600; font-size: 0.875rem; }
.dev-search-snippet { font-size: 0.75rem; color: var(--text-muted); margin-top: 2px; }

@media (max-width: 1024px) {
  .dev-toc { display: none; }
}
`;
  },

  renderScripts(): string {
    return ``;
  },

  renderPage(context: ThemeRenderContext): string {
    const { currentPage, siteTitle, baseUrl, navigation, manifest } = context;
    const { bodyHtml, headingHtml, headingId } = renderPageBody(currentPage.content, currentPage.title);
    const fm = (currentPage.frontmatter || {}) as Record<string, unknown>;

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

    const renderNav = (items: NavigationItem[]): string => {
      return items
        .filter((i) => !i.hidden)
        .map((item) => {
          const iconSpan = item.icon ? `<span class="dev-icon" style="margin-right:0.35rem;">${item.icon}</span>` : '';
          const badgeSpan = item.badge ? `<span class="dev-badge">${item.badge}</span>` : '';

          if (item.children && item.children.length > 0) {
            const hasActiveChild = isMatchActive(item);
            return `
              <details class="dev-nav-group" ${hasActiveChild ? 'open' : 'open'}>
                <summary class="dev-group-label">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="dev-toggle-icon">▾</span>
                  </span>
                </summary>
                <div class="dev-group-children">
                  ${item.children
                    .filter((child) => !child.hidden)
                    .map((child) => {
                      const href = resolveHref(child);
                      const isActive = isMatchActive(child);
                      const childIcon = child.icon ? `<span class="dev-icon" style="margin-right:0.35rem;">${child.icon}</span>` : '';
                      const childBadge = child.badge ? `<span class="dev-badge">${child.badge}</span>` : '';
                      return `
                        <a href="${href}" class="dev-nav-item ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
                          <span style="display:inline-flex;align-items:center;">
                            ${childIcon}
                            <span>${child.title}</span>
                          </span>
                          ${childBadge}
                        </a>
                      `;
                    })
                    .join('')}
                </div>
              </details>
            `;
          }

          const href = resolveHref(item);
          const isActive = isMatchActive(item);
          return `
            <a href="${href}" class="dev-nav-item ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
              <span style="display:inline-flex;align-items:center;">
                ${iconSpan}
                <span>${item.title}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
        })
        .join('');
    };

    const tocTitle = context.dict?.onThisPage || 'On this page';
    const renderToc = (headings?: HeadingNode[]): string => {
      if (!headings || headings.length === 0) return '';
      const items = headings.filter((h) => h.level === 2);
      if (items.length === 0) return '';

      return `
        <div class="dev-toc">
          <div class="dev-toc-title">${escapeHtml(tocTitle)}</div>
          ${items.map((h) => `<a href="#${h.id}">${h.title}</a>`).join('')}
        </div>
      `;
    };

    const lang = context.currentLocale?.lang || context.currentLocale?.code || 'en';
    const dir = context.currentLocale?.dir || 'ltr';
    const searchIndexUrl = context.currentLocale
      ? `${baseUrl ? baseUrl.replace(/\/+$/, '') : ''}/search-index-${context.currentLocale.code}.json`
      : undefined;

    return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}" dir="${escapeHtml(dir)}">
<head>
  ${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}

  <div class="dev-layout">
    <!-- Left Sidebar -->
    <aside class="dev-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted);">${escapeHtml(context.dict?.documentation || 'Navigation')}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>
      ${renderNav(navigation)}
    </aside>

    <!-- Center Content -->
    <main class="dev-content">
      ${renderBreadcrumbs(context)}
      <h1 class="dev-page-title"${headingId ? ` id="${escapeHtml(headingId)}"` : ''}>${headingHtml}</h1>
      ${currentPage.description ? `<p class="dev-page-lead">${currentPage.description}</p>` : ''}

      <article class="dev-prose">
        ${bodyHtml}
      </article>
      ${renderPagination(context)}
    </main>

    <!-- Right TOC -->
    ${renderToc(currentPage.toc)}
  </div>

  ${renderSearchModal(context.dict)}
  <script>
    ${getBaseClientBundle({ baseUrl, searchIndex: manifest.searchIndex, searchIndexUrl, dict: context.dict })}
  </script>
</body>
</html>`;
  },
};
