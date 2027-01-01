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

export const hyperbookTheme: SiteTheme = {
  meta: {
    id: 'hyperbook',
    name: 'Knowledge Base (Hyperbook)',
    description: 'Modern wiki and knowledge base layout with hierarchical tree, frontmatter icons, floating TOC, and reading metrics.',
    category: 'docs',
    version: '1.0.0',
    author: 'Markdown Content Engine',
  },

  renderStyles(): string {
    return `
:root, [data-theme="light"] {
  --bg-primary: #ffffff;
  --bg-sidebar: #f8fafc;
  --bg-card: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #334155;
  --text-muted: #64748b;
  --border-color: #e2e8f0;
  --accent: #6366f1;
  --accent-hover: #4f46e5;
  --accent-light: #eef2ff;
  --accent-glow: rgba(99, 102, 241, 0.15);
  --code-bg: #f1f5f9;
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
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
  --bg-primary: #0b0f19;
  --bg-sidebar: #070a12;
  --bg-card: #111827;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #1e293b;
  --accent: #818cf8;
  --accent-hover: #a5b4fc;
  --accent-light: #1e1b4b;
  --accent-glow: rgba(129, 140, 248, 0.2);
  --code-bg: #111827;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.kb-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Left Sidebar */
.kb-sidebar {
  width: 290px;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  padding: 1.25rem 1rem;
  overflow-y: auto;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.kb-brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
  text-decoration: none;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-color);
}
.kb-logo-icon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: var(--accent);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  font-weight: bold;
}

.kb-search-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.55rem 0.75rem;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  color: var(--text-muted);
  font-size: 0.8125rem;
  cursor: pointer;
  margin-bottom: 1.25rem;
  transition: all 0.15s ease;
  font-family: inherit;
}
.kb-search-trigger:hover {
  border-color: var(--accent);
  color: var(--text-primary);
  box-shadow: 0 0 0 3px var(--accent-glow);
}
.kb-kbd {
  font-size: 0.7rem;
  font-family: var(--font-mono);
  background: var(--code-bg);
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--border-color);
}

.kb-nav-tree {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

details.kb-section {
  margin-bottom: 0.5rem;
}
details.kb-section summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.kb-section summary::-webkit-details-marker {
  display: none;
}
.kb-section-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.5rem;
  background: transparent;
  border: none;
  cursor: pointer;
  text-align: left;
  border-radius: 6px;
  font-family: inherit;
  transition: background 0.15s;
}
.kb-section-header:hover {
  background: var(--accent-light);
}
.kb-section-title {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}
.kb-section-icon {
  font-size: 0.9rem;
}
.kb-toggle-arrow {
  font-size: 0.65rem;
  color: var(--text-muted);
  transition: transform 0.2s;
}
details.kb-section[open] > summary .kb-toggle-arrow {
  transform: rotate(0deg);
}
details.kb-section:not([open]) > summary .kb-toggle-arrow {
  transform: rotate(-90deg);
}
.kb-section-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}

.kb-nav-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.65rem;
  font-size: 0.84rem;
  color: var(--text-secondary);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
}
.kb-nav-link:hover {
  background: var(--accent-light);
  color: var(--accent);
}
.kb-nav-link.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
}
.kb-item-icon {
  font-size: 0.95rem;
  line-height: 1;
}

/* Main Content Area */
.kb-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.kb-header {
  height: 56px;
  border-bottom: 1px solid var(--border-color);
  padding: 0 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--bg-primary);
  position: sticky;
  top: 0;
  z-index: 10;
}

.kb-breadcrumbs {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8125rem;
  color: var(--text-muted);
}
.kb-breadcrumbs a {
  color: var(--text-secondary);
  text-decoration: none;
}
.kb-breadcrumbs a:hover {
  color: var(--accent);
}

.kb-body-container {
  display: flex;
  flex: 1;
  padding: 2.5rem 2rem;
  max-width: 1380px;
  margin: 0 auto;
  width: 100%;
  gap: 3rem;
}

.kb-content-wrapper {
  flex: 1;
  min-width: 0;
  max-width: 780px;
}

.kb-doc-title {
  font-size: 2.15rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.kb-doc-desc {
  font-size: 1.05rem;
  color: var(--text-muted);
  margin-bottom: 1.5rem;
  line-height: 1.5;
}

.kb-meta-bar {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding-bottom: 1.25rem;
  margin-bottom: 2rem;
  border-bottom: 1px solid var(--border-color);
  font-size: 0.775rem;
  color: var(--text-muted);
}
.kb-meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: var(--code-bg);
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
}

/* Floating Table of Contents */
.kb-toc {
  width: 240px;
  position: sticky;
  top: 80px;
  height: fit-content;
  max-height: calc(100vh - 100px);
  overflow-y: auto;
  font-size: 0.8125rem;
  flex-shrink: 0;
}
.kb-toc-title {
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 0.725rem;
  color: var(--text-muted);
  margin-bottom: 0.75rem;
}
.kb-toc-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  border-left: 2px solid var(--border-color);
}
.kb-toc-item {
  padding-left: 0.75rem;
}
.kb-toc-item a {
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.12s;
  display: block;
}
.kb-toc-item a:hover {
  color: var(--accent);
}
.kb-toc-item.level-3 {
  padding-left: 1.5rem;
  font-size: 0.775rem;
}

/* Markdown Typography */
.kb-prose {
  color: var(--text-secondary);
  font-size: 0.96rem;
  line-height: 1.7;
}
.kb-prose h2 {
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 2rem 0 1rem 0;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--border-color);
}
.kb-prose h3 {
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 1.5rem 0 0.75rem 0;
}
.kb-prose p { margin-bottom: 1.1rem; }
.kb-prose ul, .kb-prose ol { margin: 0 0 1.1rem 1.4rem; }
.kb-prose li { margin-bottom: 0.35rem; }
.kb-prose pre {
  background: var(--code-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 1rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  margin-bottom: 1.25rem;
}
.kb-prose code {
  font-family: var(--font-mono);
  font-size: 0.85em;
  background: var(--code-bg);
  padding: 0.15em 0.35em;
  border-radius: 4px;
  color: var(--accent);
}
.kb-prose pre code {
  padding: 0;
  background: transparent;
  color: inherit;
}
.kb-prose blockquote {
  border-left: 4px solid var(--accent);
  padding: 0.6rem 1rem;
  background: var(--accent-light);
  border-radius: 0 8px 8px 0;
  margin-bottom: 1.25rem;
  color: var(--text-primary);
}
.kb-prose del { text-decoration: line-through; opacity: 0.7; }
.kb-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.kb-prose kbd { font-family: var(--font-mono); font-size: 0.8em; background: var(--code-bg); border: 1px solid var(--border-color); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
}
.table-container table, .kb-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
}
.table-container th, .table-container td, .kb-prose th, .kb-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--border-color);
  text-align: left;
}
.table-container th, .kb-prose th {
  background: var(--bg-sidebar);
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
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-color); background: var(--bg-sidebar); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #6366f1; }
.callout-info .callout-title { color: #6366f1; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); font-size: 0.85rem; color: var(--text-muted); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }

/* Search Modal */
.kb-search-modal {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  z-index: 100;
  align-items: flex-start;
  justify-content: center;
  padding-top: 10vh;
}
.kb-search-modal.active { display: flex; }
.kb-search-dialog {
  width: 100%;
  max-width: 580px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25);
  overflow: hidden;
}
.kb-search-input {
  width: 100%;
  padding: 1rem 1.25rem;
  font-size: 0.95rem;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  outline: none;
}
.kb-search-results {
  max-height: 380px;
  overflow-y: auto;
  padding: 0.5rem;
}
.kb-search-item {
  padding: 0.75rem 1rem;
  border-radius: 8px;
  display: block;
  text-decoration: none;
  color: var(--text-primary);
  transition: background 0.12s;
}
.kb-search-item:hover {
  background: var(--accent-light);
  color: var(--accent);
}
.kb-search-item-title {
  font-weight: 600;
  font-size: 0.875rem;
  margin-bottom: 0.2rem;
}
.kb-search-item-snippet {
  font-size: 0.775rem;
  color: var(--text-muted);
}

@media (max-width: 1024px) {
  .kb-toc { display: none; }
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
    const pageIcon = (fm.icon as string) || '';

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
          const iconSpan = item.icon ? `<span class="kb-item-icon">${item.icon}</span>` : '';
          const badgeSpan = item.badge ? `<span class="nav-badge" style="margin-left:auto;font-size:0.65rem;font-weight:700;padding:0.1rem 0.35rem;border-radius:4px;background:var(--accent-light);color:var(--accent);">${item.badge}</span>` : '';

          if (item.children && item.children.length > 0) {
            const hasActiveChild = isMatchActive(item);
            return `
              <details class="kb-section ${hasActiveChild ? 'section-active' : ''}" open>
                <summary class="kb-section-header">
                  <span class="kb-section-title">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="kb-toggle-arrow">▾</span>
                  </span>
                </summary>
                <div class="kb-section-children" style="padding-left: ${depth > 0 ? '0.75rem' : '0.5rem'}">
                  ${renderNavTree(item.children, depth + 1)}
                </div>
              </details>
            `;
          }

          const href = resolveHref(item);
          const isActive = isMatchActive(item);
          return `
            <a href="${href}" class="kb-nav-link ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>
              <span style="display:inline-flex;align-items:center;gap:0.4rem;">
                ${iconSpan}
                <span>${item.title}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
        })
        .join('');
    };

    const renderToc = (headings?: HeadingNode[]): string => {
      if (!headings || headings.length === 0) return '';
      const items = headings.filter((h) => h.level >= 2 && h.level <= 3);
      if (items.length === 0) return '';

      return `
        <div class="kb-toc">
          <div class="kb-toc-title">${escapeHtml(context.dict?.onThisPage || 'On this page')}</div>
          <ul class="kb-toc-list">
            ${items
              .map(
                (h) =>
                  `<li class="kb-toc-item level-${h.level}">
                    <a href="#${h.id}">${h.title}</a>
                  </li>`
              )
              .join('')}
          </ul>
        </div>
      `;
    };

    const wordCount = currentPage.readingTime?.words || (currentPage.content ? currentPage.content.split(/\s+/).length : 0);
    const readingMinutes = currentPage.readingTime?.minutes || Math.max(1, Math.ceil(wordCount / 200));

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
  <div class="kb-layout">
    <!-- Left Navigation Tree -->
    <aside class="kb-sidebar hb-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted);">${escapeHtml(context.dict?.chapters || context.dict?.documentation || 'Chapters')}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <nav class="kb-nav-tree">
        ${renderNavTree(navigation)}
      </nav>
    </aside>

    <!-- Main Reader Area -->
    <main class="kb-main">
      <div class="kb-body-container">
        <div class="kb-content-wrapper">
          ${renderBreadcrumbs(context)}
          <h1 class="kb-doc-title"${headingId ? ` id="${escapeHtml(headingId)}"` : ''}>
            ${pageIcon ? `<span>${pageIcon}</span>` : ''}
            <span>${headingHtml}</span>
          </h1>

          ${currentPage.description ? `<div class="kb-doc-desc">${currentPage.description}</div>` : ''}

          <div class="kb-meta-bar">
            <span class="kb-meta-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg><span>${(context.dict?.readingTime || '{min} min read').replace('{min}', String(readingMinutes))}</span></span>
            <span class="kb-meta-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg><span>${(context.dict?.words || '{count} words').replace('{count}', String(wordCount))}</span></span>
            ${(fm.category as string) ? `<span class="kb-meta-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"></path><path d="M7 7h.01"></path></svg><span>${escapeHtml(fm.category as string)}</span></span>` : ''}
          </div>

          <article class="kb-prose">
            ${bodyHtml}
          </article>
          ${renderPagination(context)}
        </div>

        <!-- Floating Table of Contents -->
        ${renderToc(currentPage.toc)}
      </div>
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
