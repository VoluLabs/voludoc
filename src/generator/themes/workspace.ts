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

export const workspaceTheme: SiteTheme = {
  meta: {
    id: 'workspace',
    name: 'Workspace Canvas',
    description: 'Minimalist glassmorphic workspace layout with translucent sidebar, cover headers, dynamic property chips, and subtle border accents.',
    category: 'minimal',
    version: '1.0.0',
    author: 'Markdown Content Engine',
  },

  renderStyles(): string {
    return `
:root, [data-theme="light"] {
  --canvas-bg: #fbfbfa;
  --sidebar-bg: #f7f6f3;
  --surface: #ffffff;
  --text-main: #37352f;
  --text-muted: #787774;
  --line-dim: #e9e9e7;
  --tint: #2383e2;
  --tint-light: #edf5fc;
  --font-doc: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif;
  --font-mono: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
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
  --canvas-bg: #191919;
  --sidebar-bg: #202020;
  --surface: #252525;
  --text-main: #e6e6e5;
  --text-muted: #9b9a97;
  --line-dim: #2f2f2f;
  --tint: #529cca;
  --tint-light: #1b2f3d;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--canvas-bg);
  color: var(--text-main);
  font-family: var(--font-doc);
  line-height: 1.65;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.ws-container {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Translucent Workspace Sidebar */
.ws-sidebar {
  width: 270px;
  background: var(--sidebar-bg);
  border-right: 1px solid var(--line-dim);
  padding: 1.25rem 0.85rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.ws-team-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.35rem 0.5rem;
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--text-main);
  margin-bottom: 1.25rem;
  text-decoration: none;
}
.ws-avatar {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: var(--tint);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: bold;
}

details.ws-nav-group {
  margin-top: 0.75rem;
  margin-bottom: 0.5rem;
}
details.ws-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.ws-nav-group summary::-webkit-details-marker {
  display: none;
}
.ws-nav-section-title {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.35rem 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 4px;
  transition: background 0.15s;
}
.ws-nav-section-title:hover {
  background: rgba(0, 0, 0, 0.04);
  color: var(--text-main);
}
.ws-toggle-arrow {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  color: var(--text-muted);
}
details.ws-nav-group[open] > summary .ws-toggle-arrow {
  transform: rotate(0deg);
}
details.ws-nav-group:not([open]) > summary .ws-toggle-arrow {
  transform: rotate(-90deg);
}
.ws-nav-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.ws-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.35rem 0.6rem;
  font-size: 0.84rem;
  color: var(--text-muted);
  text-decoration: none;
  border-radius: 4px;
  transition: all 0.1s;
}
.ws-item:hover {
  background: rgba(0, 0, 0, 0.04);
  color: var(--text-main);
}
.ws-item.active {
  background: rgba(0, 0, 0, 0.07);
  color: var(--text-main);
  font-weight: 600;
}
.ws-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9em;
  margin-right: 0.35rem;
}
.ws-badge {
  font-size: 0.65rem;
  font-weight: 600;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.06);
  color: var(--text-muted);
}

/* Workspace Canvas Viewport */
.ws-canvas {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.ws-top-banner {
  height: 48px;
  padding: 0 2.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--line-dim);
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.ws-sheet {
  max-width: 780px;
  width: 100%;
  margin: 0 auto;
  padding: 3rem 2rem;
}

.ws-page-icon {
  font-size: 3.25rem;
  margin-bottom: 1rem;
  line-height: 1;
}
.ws-title {
  font-size: 2.35rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-main);
  margin-bottom: 0.75rem;
}

/* Notion-style Properties Table */
.ws-properties-grid {
  display: grid;
  grid-template-columns: 140px 1fr;
  row-gap: 0.6rem;
  padding: 1rem 0;
  margin-bottom: 2rem;
  border-top: 1px solid var(--line-dim);
  border-bottom: 1px solid var(--line-dim);
  font-size: 0.8125rem;
}
.ws-prop-label {
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
.ws-prop-val {
  color: var(--text-main);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.ws-prop-chip {
  background: var(--tint-light);
  color: var(--tint);
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
  font-weight: 500;
}

.ws-prose {
  color: var(--text-main);
  font-size: 0.975rem;
  line-height: 1.75;
}
.ws-prose h2 {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 2.25rem 0 0.85rem 0;
}
.ws-prose h3 {
  font-size: 1.2rem;
  font-weight: 600;
  margin: 1.5rem 0 0.6rem 0;
}
.ws-prose p { margin-bottom: 1.25rem; }
.ws-prose ul, .ws-prose ol { margin: 0 0 1.25rem 1.5rem; }
.ws-prose li { margin-bottom: 0.35rem; }
.ws-prose blockquote {
  border-left: 3px solid var(--text-main);
  padding-left: 1rem;
  margin-bottom: 1.25rem;
  color: var(--text-muted);
}
.ws-prose pre {
  background: var(--sidebar-bg);
  border: 1px solid var(--line-dim);
  border-radius: 6px;
  padding: 1rem;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  margin-bottom: 1.4rem;
  overflow-x: auto;
}
.ws-prose code {
  font-family: var(--font-mono);
  font-size: 0.85em;
  background: var(--sidebar-bg);
  padding: 0.15em 0.35em;
  border-radius: 4px;
}
.ws-prose pre code {
  padding: 0;
  background: transparent;
}
.ws-prose del { text-decoration: line-through; opacity: 0.7; }
.ws-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.ws-prose kbd { font-family: var(--font-mono); font-size: 0.8em; background: var(--sidebar-bg); border: 1px solid var(--line-dim); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--line-dim);
  border-radius: 6px;
}
.table-container table, .ws-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
  font-size: 0.9rem;
}
.table-container th, .table-container td, .ws-prose th, .ws-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--line-dim);
  text-align: left;
}
.table-container th, .ws-prose th {
  background: var(--sidebar-bg);
  font-weight: 600;
  color: var(--text-main);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--tint); }

/* Callouts / Admonitions */
.callout { border-radius: 6px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--line-dim); background: var(--sidebar-bg); }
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
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--line-dim); font-size: 0.85rem; color: var(--text-muted); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }
`;
  },

  renderScripts(): string {
    return ``;
  },

  renderPage(context: ThemeRenderContext): string {
    const { currentPage, siteTitle, baseUrl, navigation, manifest } = context;
    const { bodyHtml, headingHtml, headingId } = renderPageBody(currentPage.content, currentPage.title);
    const fm = (currentPage.frontmatter || {}) as Record<string, unknown>;
    const docIcon = (fm.icon as string) || '';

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
          const iconSpan = item.icon ? `<span class="ws-icon">${item.icon}</span>` : '';
          const badgeSpan = item.badge ? `<span class="ws-badge">${item.badge}</span>` : '';

          if (item.children && item.children.length > 0) {
            const hasActiveChild = isMatchActive(item);
            return `
              <details class="ws-nav-group" ${hasActiveChild ? 'open' : 'open'}>
                <summary class="ws-nav-section-title">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="ws-toggle-arrow">▾</span>
                  </span>
                </summary>
                <div class="ws-nav-children">
                  ${item.children
                    .filter((c) => !c.hidden)
                    .map((c) => {
                      const href = resolveHref(c);
                      const isActive = isMatchActive(c);
                      const childIcon = c.icon ? `<span class="ws-icon">${c.icon}</span>` : '';
                      const childBadge = c.badge ? `<span class="ws-badge">${c.badge}</span>` : '';
                      return `
                        <a href="${href}" class="ws-item ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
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
            <a href="${href}" class="ws-item ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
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
  <div class="ws-container">
    <!-- Left Notion-Style Workspace Tree -->
    <aside class="ws-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted);">${escapeHtml(context.dict?.pages || context.dict?.documentation || 'Pages')}</span>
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

    <!-- Canvas -->
    <div class="ws-canvas">
      <main class="ws-sheet">
        ${renderBreadcrumbs(context)}
        <div class="ws-page-icon">${docIcon}</div>
        <h1 class="ws-title"${headingId ? ` id="${escapeHtml(headingId)}"` : ''}>${headingHtml}</h1>

        <div class="ws-properties-grid">
          <div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>${escapeHtml(context.dict?.type || 'Type')}</div>
          <div class="ws-prop-val"><span class="ws-prop-chip">${escapeHtml(context.dict?.[`kind_${currentPage.kind}`] || context.dict?.[currentPage.kind] || currentPage.kind)}</span></div>

          <div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>${escapeHtml(context.dict?.readingTimeLabel || 'Reading Time')}</div>
          <div class="ws-prop-val">${currentPage.readingTime?.minutes || Math.max(1, Math.ceil(((currentPage.readingTime?.words || (currentPage.content ? currentPage.content.split(/\s+/).length : 0))) / 200))} ${escapeHtml(context.dict?.minuteShort || 'mins')}</div>

          ${
            (fm.author as string)
              ? `<div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>${escapeHtml(context.dict?.author || 'Author')}</div><div class="ws-prop-val">${escapeHtml(fm.author as string)}</div>`
              : ''
          }
          ${
            (fm.category as string)
              ? `<div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"></path><path d="M7 7h.01"></path></svg>${escapeHtml(context.dict?.category || 'Category')}</div><div class="ws-prop-val"><span class="ws-prop-chip">${escapeHtml(fm.category as string)}</span></div>`
              : ''
          }
          ${
            (fm.date as string) || (fm.publishedAt as string)
              ? `<div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>${escapeHtml(context.dict?.date || 'Date')}</div><div class="ws-prop-val">${escapeHtml((fm.date || fm.publishedAt) as string)}</div>`
              : ''
          }
        </div>

        <article class="ws-prose">
          ${bodyHtml}
        </article>
        ${renderPagination(context)}
      </main>
    </div>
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
