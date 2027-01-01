import type { SiteTheme, ThemeRenderContext } from '../types.js';
import { renderPageBody } from '../markdown-to-html.js';
import type { NavigationItem } from '../../core/types.js';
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
import { renderStandardTopBar, renderNavBackdrop, renderSearchModal, renderHead, renderBreadcrumbs, renderPagination, escapeHtml } from './base/html.js';

export const minimalStreamTheme: SiteTheme = {
  meta: {
    id: 'minimal-stream',
    name: 'Minimal Stream',
    description: 'Ultra-fast, lightweight reading experience with accordion navigation, breadcrumbs, and sequential next/previous footer cards.',
    category: 'minimal',
    version: '1.0.0',
    author: 'Markdown Content Engine',
  },

  renderStyles(): string {
    return `
:root, [data-theme="light"] {
  --bg-page: #ffffff;
  --bg-aside: #fafafa;
  --text-main: #18181b;
  --text-dim: #71717a;
  --line-color: #f4f4f5;
  --border-subtle: #e4e4e7;
  --brand: #10b981;
  --brand-light: #ecfdf5;
  --font: -apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-code: ui-monospace, SFMono-Regular, monospace;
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
  --bg-page: #09090b;
  --bg-aside: #121215;
  --text-main: #f4f4f5;
  --text-dim: #a1a1aa;
  --line-color: #27272a;
  --border-subtle: #27272a;
  --brand: #34d399;
  --brand-light: #064e3b;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-page);
  color: var(--text-main);
  font-family: var(--font);
  line-height: 1.65;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.ms-wrap {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Sidebar */
.ms-aside {
  width: 270px;
  background: var(--bg-aside);
  border-right: 1px solid var(--border-subtle);
  padding: 1.25rem 1rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.ms-brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-subtle);
}
.ms-brand-link {
  font-weight: 700;
  font-size: 1rem;
  color: var(--text-main);
  text-decoration: none;
}
.ms-search-input {
  width: 100%;
  padding: 0.4rem 0.6rem;
  font-size: 0.8rem;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-page);
  color: var(--text-main);
  margin-bottom: 1rem;
  outline: none;
}

details.ms-nav-group {
  margin-bottom: 1rem;
}
details.ms-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.ms-nav-group summary::-webkit-details-marker {
  display: none;
}
.ms-nav-title {
  font-size: 0.725rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-dim);
  margin-bottom: 0.25rem;
  padding: 0.35rem 0.4rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 4px;
  transition: background 0.15s;
}
.ms-nav-title:hover {
  background: var(--line-color);
  color: var(--text-main);
}
.ms-toggle-arrow {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  color: var(--text-dim);
}
details.ms-nav-group[open] > summary .ms-toggle-arrow {
  transform: rotate(0deg);
}
details.ms-nav-group:not([open]) > summary .ms-toggle-arrow {
  transform: rotate(-90deg);
}
.ms-nav-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.ms-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.6rem;
  font-size: 0.835rem;
  color: var(--text-dim);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
}
.ms-link:hover {
  background: var(--line-color);
  color: var(--text-main);
}
.ms-link.active {
  background: var(--brand-light);
  color: var(--brand);
  font-weight: 600;
}
.ms-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9em;
  margin-right: 0.35rem;
}
.ms-badge {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  background: var(--brand-light);
  color: var(--brand);
}

/* Core Document Area */
.ms-main {
  flex: 1;
  min-width: 0;
  padding: 2.5rem 3rem;
  max-width: 820px;
  margin: 0 auto;
}

.ms-breadcrumb {
  font-size: 0.8rem;
  color: var(--text-dim);
  margin-bottom: 1.5rem;
}
.ms-title {
  font-size: 2.2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}
.ms-desc {
  font-size: 1.1rem;
  color: var(--text-dim);
  margin-bottom: 2rem;
  line-height: 1.5;
}

.ms-prose {
  color: var(--text-main);
  font-size: 0.95rem;
  line-height: 1.75;
}
.ms-prose h2 {
  font-size: 1.45rem;
  font-weight: 700;
  margin: 2rem 0 1rem 0;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--border-subtle);
}
.ms-prose h3 {
  font-size: 1.15rem;
  font-weight: 600;
  margin: 1.5rem 0 0.75rem 0;
}
.ms-prose p { margin-bottom: 1.25rem; }
.ms-prose ul, .ms-prose ol { margin: 0 0 1.25rem 1.5rem; }
.ms-prose li { margin-bottom: 0.35rem; }
.ms-prose pre {
  background: var(--bg-aside);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 1rem;
  overflow-x: auto;
  font-family: var(--font-code);
  font-size: 0.85rem;
  margin-bottom: 1.5rem;
}
.ms-prose code {
  font-family: var(--font-code);
  font-size: 0.85em;
  background: var(--bg-aside);
  padding: 0.15em 0.35em;
  border-radius: 4px;
}
.ms-prose pre code {
  padding: 0;
  background: transparent;
}
.ms-prose blockquote {
  border-left: 3px solid var(--brand);
  padding: 0.6rem 1rem;
  background: var(--brand-light);
  border-radius: 0 8px 8px 0;
  margin-bottom: 1.25rem;
  font-style: italic;
}
.ms-prose del { text-decoration: line-through; opacity: 0.7; }
.ms-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.ms-prose kbd { font-family: var(--font-code); font-size: 0.8em; background: var(--bg-aside); border: 1px solid var(--border-subtle); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
}
.table-container table, .ms-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
  font-size: 0.9rem;
}
.table-container th, .table-container td, .ms-prose th, .ms-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--border-subtle);
  text-align: left;
}
.table-container th, .ms-prose th {
  background: var(--bg-aside);
  font-weight: 600;
  color: var(--text-main);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--brand); }

/* Callouts / Admonitions */
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-subtle); background: var(--bg-aside); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #0284c7; }
.callout-info .callout-title { color: #0284c7; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-subtle); font-size: 0.85rem; color: var(--text-dim); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }
`;
  },

  renderScripts(): string {
    return ``;
  },

  renderPage(context: ThemeRenderContext): string {
    const { currentPage, baseUrl, navigation, manifest } = context;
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

    const renderNav = (items: NavigationItem[]): string => {
      return items
        .filter((i) => !i.hidden)
        .map((item) => {
          const iconSpan = item.icon ? `<span class="ms-icon">${item.icon}</span>` : '';
          const badgeSpan = item.badge ? `<span class="ms-badge">${item.badge}</span>` : '';

          if (item.children && item.children.length > 0) {
            const hasActiveChild = isMatchActive(item);
            return `
              <details class="ms-nav-group" ${hasActiveChild ? 'open' : 'open'}>
                <summary class="ms-nav-title">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="ms-toggle-arrow">▾</span>
                  </span>
                </summary>
                <div class="ms-nav-children">
                  ${item.children
                    .filter((c) => !c.hidden)
                    .map((c) => {
                      const href = resolveHref(c);
                      const isActive = isMatchActive(c);
                      const childIcon = c.icon ? `<span class="ms-icon">${c.icon}</span>` : '';
                      const childBadge = c.badge ? `<span class="ms-badge">${c.badge}</span>` : '';
                      return `
                        <a href="${href}" class="ms-link ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
                          <span style="display:inline-flex;align-items:center;">
                            ${childIcon}
                            <span>${c.title}</span>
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
            <a href="${href}" class="ms-link ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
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
  <div class="ms-wrap">
    <!-- Left Minimal Sidebar -->
    <aside class="ms-aside stream-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-dim);">${escapeHtml(context.dict?.navigation || context.dict?.documentation || 'Index')}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <nav>
        ${renderNav(navigation)}
      </nav>
    </aside>

    <!-- Main Content Reader -->
    <main class="ms-main">
      ${renderBreadcrumbs(context)}
      <h1 class="ms-title"${headingId ? ` id="${escapeHtml(headingId)}"` : ''}>${headingHtml}</h1>
      ${currentPage.description ? `<p class="ms-desc">${currentPage.description}</p>` : ''}

      <article class="ms-prose">
        ${bodyHtml}
      </article>

      ${renderPagination(context)}
    </main>
  </div>
  ${renderSearchModal(context.dict)}
  <script>
    ${getBaseClientBundle({
      baseUrl,
      searchIndex: manifest.searchIndex,
      searchIndexUrl: context.currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, '') : ''}/search-index-${context.currentLocale.code}.json` : undefined,
      dict: context.dict,
    })}
  </script>
</body>
</html>`;
  },
};
