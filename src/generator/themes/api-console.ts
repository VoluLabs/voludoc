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
import { renderStandardTopBar, renderNavBackdrop, renderSearchModal, renderHead, renderBreadcrumbs, renderPagination, escapeHtml } from './base/html.js';

export const apiConsoleTheme: SiteTheme = {
  meta: {
    id: 'api-console',
    name: 'API Reference Console',
    description: 'Interactive multi-column documentation for APIs, SDKs, and platform specifications with code panels and parameter tables.',
    category: 'docs',
    version: '1.0.0',
    author: 'Markdown Content Engine',
  },

  renderStyles(): string {
    return `
:root, [data-theme="light"] {
  --bg-page: #f8fafc;
  --bg-sidebar: #0f172a;
  --bg-content: #ffffff;
  --bg-panel: #0b0f19;
  --text-main: #0f172a;
  --text-dim: #64748b;
  --text-sidebar: #cbd5e1;
  --border-line: #e2e8f0;
  --primary: #0284c7;
  --primary-light: #e0f2fe;
  --font-base: system-ui, -apple-system, sans-serif;
  --font-code: ui-monospace, Menlo, Monaco, monospace;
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
  --bg-page: #020617;
  --bg-sidebar: #020617;
  --bg-content: #0f172a;
  --bg-panel: #020617;
  --text-main: #f8fafc;
  --text-dim: #94a3b8;
  --text-sidebar: #94a3b8;
  --border-line: #1e293b;
  --primary: #38bdf8;
  --primary-light: #075985;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-page);
  color: var(--text-main);
  font-family: var(--font-base);
  line-height: 1.6;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.api-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Left Sidebar (Dark Console Theme) */
.api-sidebar {
  width: 280px;
  background: var(--bg-sidebar);
  color: var(--text-sidebar);
  border-right: 1px solid var(--border-line);
  padding: 1.5rem 1rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.api-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.1rem;
  font-weight: 700;
  color: #ffffff;
  text-decoration: none;
  margin-bottom: 1.5rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
.api-badge {
  font-size: 0.65rem;
  background: #38bdf8;
  color: #000;
  padding: 0.15rem 0.4rem;
  border-radius: 4px;
  font-weight: 800;
}

details.api-nav-group {
  margin-bottom: 1.25rem;
}
details.api-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.api-nav-group summary::-webkit-details-marker {
  display: none;
}
.api-group-title {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  margin-bottom: 0.25rem;
  padding: 0.35rem 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 6px;
  transition: background 0.15s;
}
.api-group-title:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #94a3b8;
}
.api-toggle-icon {
  font-size: 0.65rem;
  color: #64748b;
  transition: transform 0.2s ease;
}
details.api-nav-group[open] > summary .api-toggle-icon {
  transform: rotate(0deg);
}
details.api-nav-group:not([open]) > summary .api-toggle-icon {
  transform: rotate(-90deg);
}
.api-group-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.api-nav-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  color: var(--text-sidebar);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
}
.api-nav-link:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}
.api-nav-link.active {
  background: rgba(56, 189, 248, 0.15);
  color: #38bdf8;
  font-weight: 600;
}

.api-method {
  font-family: var(--font-code);
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
}
.api-method.get { background: #065f46; color: #34d399; }
.api-method.post { background: #1e40af; color: #93c5fd; }
.api-method.put { background: #854d0e; color: #fde047; }
.api-method.patch { background: #6b21a8; color: #d8b4fe; }
.api-method.delete { background: #991b1b; color: #fca5a5; }

/* Main Split View */
.api-split {
  flex: 1;
  display: flex;
  min-width: 0;
}

/* Middle Column: Prose & Specs */
.api-prose-col {
  flex: 1;
  min-width: 0;
  max-width: 680px;
  padding: 2.5rem 3rem;
  background: var(--bg-content);
}
.api-title {
  font-size: 2.2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}
.api-desc {
  font-size: 1.05rem;
  color: var(--text-dim);
  margin-bottom: 2rem;
  line-height: 1.5;
}

.api-prose {
  color: var(--text-main);
  font-size: 0.95rem;
  line-height: 1.7;
}
.api-prose h2 {
  font-size: 1.35rem;
  font-weight: 700;
  margin: 2rem 0 0.75rem 0;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--border-line);
}
.api-prose p { margin-bottom: 1.1rem; }
.api-prose del { text-decoration: line-through; opacity: 0.7; }
.api-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.api-prose kbd { font-family: var(--font-code); font-size: 0.8em; background: var(--bg-page); border: 1px solid var(--border-line); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-line);
  border-radius: 8px;
}
.table-container table, .api-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
  font-size: 0.875rem;
}
.table-container th, .table-container td, .api-prose th, .api-prose td {
  padding: 0.6rem 0.8rem;
  border-bottom: 1px solid var(--border-line);
  text-align: left;
}
.table-container th, .api-prose th {
  background: var(--bg-page);
  font-weight: 600;
  color: var(--text-main);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--primary); }

/* Callouts / Admonitions */
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-line); background: var(--bg-page); }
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
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-line); font-size: 0.85rem; color: var(--text-dim); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }

/* Right Column: Code & Response Sandbox */
.api-code-col {
  width: 440px;
  background: var(--bg-panel);
  color: #f8fafc;
  padding: 2.5rem 1.5rem;
  overflow-y: auto;
  position: sticky;
  top: 0;
  height: 100vh;
  flex-shrink: 0;
}
.api-panel-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  margin-bottom: 1.5rem;
  overflow: hidden;
}
.api-panel-header {
  padding: 0.5rem 0.75rem;
  background: rgba(255, 255, 255, 0.06);
  font-size: 0.75rem;
  font-weight: 600;
  font-family: var(--font-code);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #cbd5e1;
}
.api-panel-body {
  padding: 0.85rem;
  font-family: var(--font-code);
  font-size: 0.8rem;
  overflow-x: auto;
  color: #93c5fd;
}

@media (max-width: 1200px) {
  .api-code-col { display: none; }
}
`;
  },

  renderScripts(baseUrl = ''): string {
    return getBaseClientBundle({ baseUrl });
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
          const iconSpan = item.icon ? `<span class="api-icon" style="margin-right:0.35rem;">${item.icon}</span>` : '';
          const badgeSpan = item.badge ? `<span class="api-method ${(item.badge || '').toLowerCase()}">${item.badge}</span>` : '';

          if (item.children && item.children.length > 0) {
            const hasActiveChild = isMatchActive(item);
            return `
              <details class="api-nav-group" ${hasActiveChild ? 'open' : 'open'}>
                <summary class="api-group-title">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="api-toggle-icon">▾</span>
                  </span>
                </summary>
                <div class="api-group-children">
                  ${item.children
                    .filter((c) => !c.hidden)
                    .map((c) => {
                      const href = resolveHref(c);
                      const isActive = isMatchActive(c);
                      const childIcon = c.icon ? `<span class="api-icon" style="margin-right:0.35rem;">${c.icon}</span>` : '';
                      const childBadge = c.badge ? `<span class="api-method ${c.badge.toLowerCase()}">${c.badge}</span>` : '';
                      return `
                        <a href="${href}" class="api-nav-link ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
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
            <a href="${href}" class="api-nav-link ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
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

    const endpointPath = (fm.endpoint as string) || `/${currentPage.slug || 'api/v1'}`;
    const wordCount = currentPage.readingTime?.words || (currentPage.content ? currentPage.content.split(/\s+/).length : 0);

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
  <div class="api-layout">
    <!-- Left Dark Navigation Sidebar -->
    <aside class="api-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-sidebar);">${escapeHtml(context.dict?.apiReference || context.dict?.documentation || 'Endpoints')}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <nav>
        ${renderNav(navigation)}
      </nav>
    </aside>

    <!-- Split Screen Core Area -->
    <div class="api-split">
      <!-- Middle Prose Specification -->
      <main class="api-prose-col">
        ${renderBreadcrumbs(context)}
        <h1 class="api-title"${headingId ? ` id="${escapeHtml(headingId)}"` : ''}>${headingHtml}</h1>
        ${currentPage.description ? `<p class="api-desc">${currentPage.description}</p>` : ''}

        <article class="api-prose">
          ${bodyHtml}
        </article>
        ${renderPagination(context)}
      </main>

      <!-- Right Interactive Code Rail -->
      <aside class="api-code-col">
        <div class="api-panel-card">
          <div class="api-panel-header">
            <span>${escapeHtml(context.dict?.request || 'REQUEST')}</span>
            <span>HTTP 1.1</span>
          </div>
          <pre class="api-panel-body"><code>GET ${endpointPath} HTTP/1.1
Host: api.example.com
Authorization: Bearer &lt;token&gt;
Accept: application/json</code></pre>
        </div>

        <div class="api-panel-card">
          <div class="api-panel-header">
            <span>${escapeHtml(context.dict?.response || 'RESPONSE')}</span>
            <span style="color:#34d399;">200 OK</span>
          </div>
          <pre class="api-panel-body" style="color:#a7f3d0;"><code>{
  "status": "success",
  "document": "${currentPage.id}",
  "title": "${currentPage.title.replace(/"/g, '\\"')}",
  "slug": "${currentPage.slug}",
  "words": ${wordCount}
}</code></pre>
        </div>
      </aside>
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
