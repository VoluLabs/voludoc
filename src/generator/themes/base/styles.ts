/**
 * Base CSS styles shared across all VoluDoc themes.
 * Provides reset, typography, GFM Markdown prose (tables, task-lists, callouts, footnotes),
 * code copy buttons, search modal, and Mermaid diagram containers.
 */

import { getDefaultVoluTokensStyles } from '../../design-tokens.js';

export interface ThemeColorPalette {
  primary?: string;
  primaryLight?: string;
  bgPage?: string;
  bgSurface?: string;
  bgSidebar?: string;
  textPrimary?: string;
  textSecondary?: string;
  textMuted?: string;
  borderColor?: string;
  codeBg?: string;
  fontSans?: string;
  fontMono?: string;
  radius?: string;
}

/**
 * Returns standard CSS normalize, --volu-* design token defaults, box-sizing, and body layout defaults.
 */
export function getBaseResetStyles(): string {
  return `
${getDefaultVoluTokensStyles()}
/* === VoluDoc Base Reset === */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
html {
  font-size: 16px;
  -webkit-text-size-adjust: 100%;
  scroll-behavior: smooth;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
body {
  min-height: 100vh;
  line-height: 1.6;
}
a {
  color: inherit;
  text-decoration: none;
}
button, input, select, textarea {
  font: inherit;
}
img, svg, video, canvas {
  display: block;
  max-width: 100%;
}
`;
}

/**
 * Generates comprehensive GFM Markdown prose styling:
 * - Tables with alignments, borders, and responsive overflow wrappers
 * - Task lists with checkboxes
 * - Callouts / Admonitions (tip, warning, danger, note, info)
 * - Footnotes and back-references
 * - Code blocks with copy buttons
 * - Blockquotes, headings, images, badges, kbd, marks, del
 */
export function getMarkdownProseStyles(options: {
  selectorPrefix?: string;
  accentVar?: string;
  bgSubtleVar?: string;
  borderColorVar?: string;
  textSecondaryVar?: string;
  codeBgVar?: string;
} = {}): string {
  const p = options.selectorPrefix ? `${options.selectorPrefix} ` : '.prose ';
  const accent = options.accentVar || 'var(--accent, var(--volu-accent, #3b82f6))';
  const bgSubtle = options.bgSubtleVar || 'var(--bg-subtle, var(--volu-surface-subtle, rgba(0, 0, 0, 0.03)))';
  const border = options.borderColorVar || 'var(--border-color, var(--volu-border, rgba(0, 0, 0, 0.1)))';
  const textSec = options.textSecondaryVar || 'var(--text-secondary, var(--volu-text-secondary, #475569))';
  const codeBg = options.codeBgVar || 'var(--code-bg, var(--volu-code-bg, rgba(0, 0, 0, 0.05)))';

  return `
/* === Markdown Prose Styles === */
${p} {
  max-width: 100%;
  word-wrap: break-word;
}
${p}h1, ${p}h2, ${p}h3, ${p}h4, ${p}h5, ${p}h6 {
  color: var(--text-primary, inherit);
  font-weight: 700;
  line-height: 1.3;
  margin-top: 1.75em;
  margin-bottom: 0.6em;
  scroll-margin-top: 5rem;
  position: relative;
}
${p}h1:first-child { margin-top: 0; }
${p}h1 { font-size: 2.25rem; }
${p}h2 { font-size: 1.6rem; border-bottom: 1px solid ${border}; padding-bottom: 0.35rem; }
${p}h3 { font-size: 1.25rem; }
${p}h4 { font-size: 1.1rem; }
${p}p { margin-bottom: 1.25rem; color: ${textSec}; }
${p}ul, ${p}ol { margin: 0 0 1.25rem 1.6rem; color: ${textSec}; }
${p}li { margin-bottom: 0.35rem; }
${p}li > ul, ${p}li > ol { margin-top: 0.35rem; margin-bottom: 0.35rem; }
${p}blockquote {
  border-left: 4px solid ${accent};
  padding: 0.65rem 1.2rem;
  margin-bottom: 1.35rem;
  background: ${bgSubtle};
  border-radius: 0 8px 8px 0;
  font-style: italic;
  color: ${textSec};
}
${p}blockquote > p:last-child { margin-bottom: 0; }
${p}hr { border: 0; border-top: 1px solid ${border}; margin: 2.5rem 0; }
${p}del { text-decoration: line-through; opacity: 0.7; }
${p}mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
${p}kbd {
  font-family: var(--font-mono, monospace);
  font-size: 0.8em;
  background: ${codeBg};
  border: 1px solid ${border};
  border-bottom-width: 2px;
  padding: 0.15em 0.45em;
  border-radius: 4px;
}
${p}sup, ${p}sub { font-size: 0.75em; line-height: 0; position: relative; vertical-align: baseline; }
${p}sup { top: -0.5em; }
${p}sub { bottom: -0.25em; }
${p}u, ${p}ins { text-decoration: underline; text-underline-offset: 3px; }
${p}abbr { text-decoration: underline dotted; cursor: help; }
${p}img.content-image, ${p}figure img {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  border: 1px solid ${border};
  margin: 1.5rem 0;
}
${p}figure { margin: 1.5rem 0; text-align: center; }
${p}figcaption { font-size: 0.85rem; color: ${textSec}; opacity: 0.85; margin-top: 0.5rem; }
${p}iframe, ${p}video, ${p}audio {
  max-width: 100%;
  border-radius: 8px;
  border: 1px solid ${border};
  margin: 1.25rem 0;
}

/* Collapsible Details & Summary */
${p}details {
  border: 1px solid ${border};
  border-radius: 8px;
  padding: 0.75rem 1rem;
  margin-bottom: 1.25rem;
  background: ${bgSubtle};
  transition: all 0.2s ease;
}
${p}details[open] {
  padding-bottom: 1rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}
${p}summary {
  font-weight: 600;
  cursor: pointer;
  outline: none;
  user-select: none;
  color: var(--text-primary, inherit);
  display: list-item;
}
${p}details[open] > summary {
  margin-bottom: 0.75rem;
  border-bottom: 1px solid ${border};
  padding-bottom: 0.5rem;
}

/* Definition Lists */
${p}dl {
  margin: 0 0 1.5rem 0;
}
${p}dt {
  font-weight: 700;
  color: var(--text-primary, inherit);
  margin-top: 0.75rem;
}
${p}dd {
  margin-left: 1.25rem;
  margin-bottom: 0.5rem;
  color: ${textSec};
}

/* Inline Code & Code Blocks */
${p}code {
  font-family: var(--font-mono, monospace);
  font-size: 0.88em;
  background: ${codeBg};
  padding: 0.15em 0.35em;
  border-radius: 4px;
  border: 1px solid ${border};
}
${p}pre {
  position: relative;
  background: var(--code-bg, var(--volu-code-bg, #f1f5f9));
  color: var(--code-text, var(--volu-code-text, #0f172a));
  padding: 1rem 1.25rem;
  border-radius: var(--volu-radius, 8px);
  border: 1px solid ${border};
  overflow-x: auto;
  margin-bottom: 1.5rem;
  line-height: 1.5;
}
${p}pre code {
  background: transparent;
  padding: 0;
  border: none;
  font-size: 0.9em;
  color: inherit;
}

/* GFM Markdown Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border-radius: 8px;
  border: 1px solid ${border};
}
.table-container table, ${p}table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
  margin-bottom: 0;
}
.table-container th, ${p}th {
  background: ${bgSubtle};
  padding: 0.75rem 1rem;
  font-weight: 700;
  border-bottom: 1px solid ${border};
  color: var(--text-primary, inherit);
}
.table-container td, ${p}td {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid ${border};
  color: ${textSec};
}
.table-container tr:last-child td, ${p}tr:last-child td {
  border-bottom: none;
}
.table-container tr:nth-child(even) td {
  background: rgba(0, 0, 0, 0.015);
}

/* Task Lists */
.task-list { list-style: none !important; padding-left: 0 !important; margin-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.55rem; margin-bottom: 0.45rem; list-style: none !important; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: ${accent}; width: 1rem; height: 1rem; }

/* Callouts / Admonitions */
.callout {
  border-radius: 8px;
  padding: 1rem 1.25rem;
  margin-bottom: 1.5rem;
  border: 1px solid ${border};
  background: ${bgSubtle};
}
.callout-title {
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.05em;
  margin-bottom: 0.4rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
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
.footnotes {
  margin-top: 3.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid ${border};
  font-size: 0.85rem;
  color: var(--text-muted, #94a3b8);
}
.footnote-ref {
  font-size: 0.75em;
  vertical-align: super;
  line-height: 0;
  padding-left: 0.15em;
}
.footnote-ref a {
  color: ${accent};
  font-weight: 600;
}
.footnote-back {
  text-decoration: none;
  margin-left: 0.35rem;
  color: ${accent};
}

/* Code Block Tabs (:::tabs / :::code-group) */
.voludoc-code-tabs {
  margin: 1.5rem 0;
  border: 1px solid ${border};
  border-radius: var(--volu-radius, 10px);
  overflow: hidden;
  background: var(--code-bg, var(--volu-code-bg, #f1f5f9));
}
.voludoc-code-tabs-bar {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.35rem 0.65rem 0;
  background: ${bgSubtle};
  border-bottom: 1px solid ${border};
  overflow-x: auto;
}
.voludoc-code-tab {
  appearance: none;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  font-family: var(--font-mono, var(--volu-font-mono, monospace));
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.45rem 0.8rem;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.voludoc-code-tab:hover {
  color: var(--text-primary, var(--volu-text, inherit));
}
.voludoc-code-tab.active {
  color: ${accent};
  border-bottom-color: ${accent};
}
.voludoc-code-tab-panel[hidden] {
  display: none;
}
.voludoc-code-tab-panel pre {
  margin: 0 !important;
  border: none !important;
  border-radius: 0 !important;
}

/* KaTeX Math Blocks */
.voludoc-math-block {
  margin: 1.5rem 0;
  padding: 0.75rem 1rem;
  overflow-x: auto;
  text-align: center;
}
.voludoc-math-inline {
  white-space: nowrap;
}
`;
}

/**
 * Returns styles for code block copy buttons.
 */
export function getCopyButtonStyles(): string {
  return `
/* === Code Block Copy Button === */
.code-copy-btn {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.3rem 0.6rem;
  font-size: 0.75rem;
  font-family: inherit;
  color: var(--text-secondary, var(--volu-text-secondary, #475569));
  background: var(--bg-surface, var(--volu-surface, rgba(255, 255, 255, 0.85)));
  border: 1px solid var(--border-color, var(--volu-border, #cbd5e1));
  border-radius: 4px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s ease, background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
  z-index: 10;
}
pre:hover .code-copy-btn {
  opacity: 1;
}
.code-copy-btn:hover {
  background: var(--bg-surface, var(--volu-surface, #ffffff));
  color: var(--text-primary, var(--volu-text, #0f172a));
  border-color: var(--accent, var(--volu-accent, #2563eb));
}
[data-theme="dark"] .code-copy-btn,
.api-code-col .code-copy-btn,
.api-code-panel .code-copy-btn {
  color: #cbd5e1;
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.16);
}
[data-theme="dark"] .code-copy-btn:hover,
.api-code-col .code-copy-btn:hover,
.api-code-panel .code-copy-btn:hover {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.3);
}
.code-copy-btn.copied {
  background: #10b981;
  color: #ffffff;
  border-color: #10b981;
  opacity: 1;
}
`;
}

/**
 * Returns styles for the Ctrl/Cmd+K Search Modal dialog.
 */
export function getSearchModalStyles(): string {
  return `
/* === VoluDoc Search Modal === */
.voludoc-search-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
  display: none;
  align-items: flex-start;
  justify-content: center;
  padding-top: 10vh;
  z-index: 1000;
  animation: vdFadeIn 0.15s ease-out;
}
.voludoc-search-overlay.active {
  display: flex;
}
.voludoc-search-box {
  width: 100%;
  max-width: 600px;
  background: var(--bg-surface, var(--bg-primary, var(--bg-content, var(--bg-card, var(--volu-surface, #ffffff)))));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25), 0 10px 10px -5px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  max-height: 80vh;
}
.voludoc-search-header {
  display: flex;
  align-items: center;
  padding: 0.85rem 1.25rem;
  border-bottom: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  gap: 0.75rem;
}
.voludoc-search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 1.05rem;
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  outline: none;
}
.voludoc-search-results {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
  max-height: 50vh;
}
.voludoc-search-item {
  display: block;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  margin-bottom: 0.25rem;
  transition: background 0.15s ease;
  text-decoration: none;
}
.voludoc-search-item:hover, .voludoc-search-item.selected {
  background: var(--bg-subtle, var(--accent-light, var(--volu-accent-soft, rgba(125, 125, 125, 0.1))));
}
.voludoc-search-title {
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  margin-bottom: 0.15rem;
}
.voludoc-search-snippet {
  font-size: 0.825rem;
  color: var(--text-secondary, var(--text-dim, var(--volu-text-muted, #64748b)));
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.voludoc-search-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 1.25rem;
  border-top: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  background: var(--bg-subtle, var(--bg-sidebar, var(--volu-surface-subtle, rgba(125, 125, 125, 0.05))));
  font-size: 0.75rem;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #94a3b8)));
}
.voludoc-search-key {
  display: inline-block;
  padding: 0.1rem 0.35rem;
  background: var(--bg-surface, var(--bg-primary, var(--volu-surface, rgba(125, 125, 125, 0.15))));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--volu-border, #cbd5e1))));
  border-radius: 3px;
  font-weight: 600;
}
@keyframes vdFadeIn {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}
`;
}

/**
 * Returns styles for Mermaid diagram containers.
 */
export function getMermaidStyles(): string {
  return `
/* === Mermaid Diagram Container === */
.mermaid {
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--bg-subtle, var(--volu-surface-subtle, rgba(0, 0, 0, 0.02)));
  border: 1px solid var(--border-color, var(--volu-border, rgba(0, 0, 0, 0.1)));
  border-radius: var(--volu-radius, 8px);
  padding: 1.5rem;
  margin: 1.75rem 0;
  overflow-x: auto;
}
.mermaid svg {
  max-width: 100% !important;
  height: auto !important;
}
`;
}

/**
 * Generates universal responsive collapsible & extendable navigation styles:
 * - Off-canvas mobile slide-over drawer with backdrop blur and smooth transitions
 * - Desktop collapsible sidebar with auto-expansion of reading canvas
 * - Responsive tablet TOC auto-folding
 * - Reusable mobile top navigation bar
 */
export function getResponsiveNavigationStyles(): string {
  return `
/* === Universal Responsive Navigation & Collapsible Sidebar === */

/* Backdrop overlay for mobile drawer */
.voludoc-nav-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  z-index: 90;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

body.nav-open .voludoc-nav-backdrop {
  opacity: 1;
  pointer-events: auto;
}

/* Nav toggle & collapse button styles */
.voludoc-nav-toggle-btn,
.voludoc-sidebar-collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 6px;
  border: 1px solid var(--border-color, var(--border-line, rgba(0, 0, 0, 0.1)));
  background: var(--bg-surface, var(--bg-primary, #ffffff));
  color: var(--text-primary, var(--text-main, #0f172a));
  cursor: pointer;
  padding: 0;
  transition: all 0.15s ease;
  flex-shrink: 0;
}

.voludoc-nav-toggle-btn:hover,
.voludoc-sidebar-collapse-btn:hover {
  background: var(--bg-subtle, var(--accent-light, rgba(0, 0, 0, 0.05)));
  border-color: var(--accent, var(--primary, #3b82f6));
  color: var(--accent, var(--primary, #3b82f6));
}

/* Universal Standard Topbar (Developer Hub Style) */
.voludoc-topbar {
  height: 56px;
  border-bottom: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, #e2e8f0))));
  background: var(--bg-surface, var(--bg-primary, var(--bg-page, #ffffff)));
  padding: 0 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 50;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.voludoc-topbar-brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  font-size: 1.05rem;
  color: var(--text-primary, var(--text-main, #0f172a));
  text-decoration: none;
}

.voludoc-brand-badge {
  background: var(--accent, var(--primary, var(--brand, #3b82f6)));
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.2rem 0.45rem;
  border-radius: 6px;
  letter-spacing: 0.05em;
}

.voludoc-topbar-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.voludoc-topbar-search {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: var(--bg-subtle, var(--bg-sidebar, rgba(125, 125, 125, 0.06)));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, #e2e8f0))));
  padding: 0.4rem 0.8rem;
  border-radius: 8px;
  font-size: 0.8125rem;
  color: var(--text-muted, var(--text-dim, #64748b));
  cursor: pointer;
  min-width: 200px;
  justify-content: space-between;
  font-family: inherit;
  transition: all 0.15s ease;
}

.voludoc-topbar-search:hover {
  border-color: var(--accent, var(--primary, var(--brand, #3b82f6)));
  color: var(--text-primary, var(--text-main, #0f172a));
}

.voludoc-kbd {
  font-size: 0.7rem;
  background: var(--code-bg, var(--bg-surface, rgba(125, 125, 125, 0.1)));
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, #e2e8f0)));
  font-family: var(--font-mono, monospace);
  color: var(--text-muted, var(--text-dim, #64748b));
}

.voludoc-theme-toggle-btn {
  background: transparent;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, transparent)));
  cursor: pointer;
  font-size: 1rem;
  width: 36px;
  height: 36px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: var(--text-primary, var(--text-main, #0f172a));
  transition: all 0.15s ease;
}

.voludoc-theme-toggle-btn:hover {
  background: var(--bg-subtle, var(--accent-light, rgba(125, 125, 125, 0.1)));
  border-color: var(--accent, var(--primary, #3b82f6));
}

/* Language Picker Dropdown */
.voludoc-lang-picker {
  position: relative;
  display: inline-block;
}

.voludoc-lang-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  background: var(--bg-subtle, var(--bg-sidebar, rgba(125, 125, 125, 0.06)));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, #e2e8f0)));
  padding: 0.35rem 0.65rem;
  border-radius: 8px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-primary, #0f172a);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.voludoc-lang-btn:hover {
  border-color: var(--accent, #3b82f6);
  background: var(--bg-subtle, rgba(125, 125, 125, 0.12));
}

.voludoc-lang-icon {
  font-size: 0.95rem;
  line-height: 1;
}

.voludoc-lang-chevron {
  font-size: 0.7rem;
  color: var(--text-muted, #64748b);
  transition: transform 0.2s ease;
}

.voludoc-lang-picker:hover .voludoc-lang-chevron,
.voludoc-lang-picker.open .voludoc-lang-chevron {
  transform: rotate(180deg);
}

.voludoc-lang-menu {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  min-width: 140px;
  background: var(--bg-primary, var(--bg-surface, #ffffff));
  border: 1px solid var(--border-color, var(--border-line, #e2e8f0));
  border-radius: 8px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  padding: 0.35rem;
  z-index: 100;
  flex-direction: column;
  gap: 2px;
}

.voludoc-lang-picker:hover .voludoc-lang-menu,
.voludoc-lang-picker:focus-within .voludoc-lang-menu,
.voludoc-lang-picker.open .voludoc-lang-menu {
  display: flex;
}

.voludoc-lang-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.65rem;
  border-radius: 6px;
  font-size: 0.8125rem;
  color: var(--text-secondary, #334155);
  text-decoration: none;
  transition: all 0.12s ease;
}

.voludoc-lang-item:hover {
  background: var(--accent-light, rgba(59, 130, 246, 0.1));
  color: var(--accent, #3b82f6);
}

.voludoc-lang-item.active {
  font-weight: 600;
  color: var(--accent, #3b82f6);
  background: var(--accent-light, rgba(59, 130, 246, 0.08));
}

.voludoc-lang-check {
  font-size: 0.85rem;
  color: var(--accent, #3b82f6);
}

@media (max-width: 768px) {
  .voludoc-topbar {
    padding: 0 1rem;
  }
  .voludoc-topbar-search {
    min-width: auto;
  }
  .voludoc-topbar-search span:first-child {
    display: none;
  }
}

/* Mobile Top Navigation Header */
.voludoc-mobile-header {
  display: none;
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  height: 56px;
  background: var(--bg-primary, var(--bg-surface, #ffffff));
  border-bottom: 1px solid var(--border-color, var(--border-line, rgba(0, 0, 0, 0.1)));
  padding: 0 1rem;
  align-items: center;
  justify-content: space-between;
  z-index: 80;
}

.voludoc-mobile-brand {
  font-weight: 700;
  font-size: 1rem;
  color: var(--text-primary, var(--text-main, #0f172a));
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 55vw;
}

.voludoc-mobile-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* Desktop Collapsible Sidebar transitions */
@media (min-width: 769px) {
  .docs-sidebar,
  .dev-sidebar,
  .kb-sidebar,
  .ws-sidebar,
  .ms-aside,
  .api-sidebar,
  .voludoc-sidebar {
    transition: margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
  }

  body.sidebar-collapsed .docs-sidebar,
  body.sidebar-collapsed .dev-sidebar,
  body.sidebar-collapsed .kb-sidebar,
  body.sidebar-collapsed .ws-sidebar,
  body.sidebar-collapsed .ms-aside,
  body.sidebar-collapsed .api-sidebar,
  body.sidebar-collapsed .voludoc-sidebar {
    margin-left: -300px !important;
  }

  body.sidebar-collapsed .docs-main,
  body.sidebar-collapsed .dev-content,
  body.sidebar-collapsed .dev-content-area,
  body.sidebar-collapsed .kb-main,
  body.sidebar-collapsed .ws-main,
  body.sidebar-collapsed .ws-canvas,
  body.sidebar-collapsed .ms-main,
  body.sidebar-collapsed .ms-content,
  body.sidebar-collapsed .api-split,
  body.sidebar-collapsed .api-prose-col {
    max-width: 100% !important;
    width: 100% !important;
  }
}

/* Tablet & Mobile Breakpoints */
@media (max-width: 1100px) {
  .docs-toc,
  .dev-toc,
  .kb-toc,
  .api-code-col {
    display: none !important;
  }
}

@media (max-width: 768px) {
  .voludoc-mobile-header {
    display: flex !important;
  }

  body.nav-open {
    overflow: hidden !important;
  }

  /* Universal Off-Canvas Sidebar on Mobile */
  .docs-sidebar,
  .dev-sidebar,
  .kb-sidebar,
  .ws-sidebar,
  .ms-aside,
  .api-sidebar,
  .voludoc-sidebar {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    bottom: 0 !important;
    height: 100vh !important;
    width: 290px !important;
    max-width: 85vw !important;
    z-index: 100 !important;
    transform: translateX(-100%) !important;
    transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.28s ease !important;
    box-shadow: none !important;
    overflow-y: auto !important;
    background: var(--bg-sidebar, var(--bg-primary, #ffffff)) !important;
  }

  body.nav-open .docs-sidebar,
  body.nav-open .dev-sidebar,
  body.nav-open .kb-sidebar,
  body.nav-open .ws-sidebar,
  body.nav-open .ms-aside,
  body.nav-open .api-sidebar,
  body.nav-open .voludoc-sidebar {
    transform: translateX(0) !important;
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.35) !important;
  }

  /* Layout container adjusts to full width on mobile */
  .docs-layout,
  .dev-layout,
  .kb-layout,
  .ws-container,
  .ms-wrap,
  .api-layout {
    flex-direction: column !important;
    display: block !important;
  }

  .docs-main,
  .dev-content,
  .dev-content-area,
  .kb-main,
  .ws-main,
  .ws-canvas,
  .ms-main,
  .ms-content,
  .api-split,
  .api-prose-col {
    max-width: 100% !important;
    width: 100% !important;
    padding: 1.5rem 1.25rem !important;
  }
}

${getSyntaxHighlightStyles()}
`;
}

/**
 * Light and dark syntax highlighting token palette shared across all VoluDoc themes.
 */
export function getSyntaxHighlightStyles(): string {
  return `
/* Built-in Zero-Dependency Syntax Highlighting */
.hl-com  { color: #57606a; font-style: italic; }
.hl-kw   { color: #cf222e; font-weight: 500; }
.hl-str  { color: #0a3069; }
.hl-num  { color: #0550ae; }
.hl-fn   { color: #6639ba; }
.hl-type { color: #953800; }
.hl-prop { color: #0550ae; }
.hl-tag  { color: #116329; }
.hl-attr { color: #0550ae; }

[data-theme="dark"] .hl-com,
.api-code-col .hl-com,
.api-code-panel .hl-com  { color: #8b949e; }
[data-theme="dark"] .hl-kw,
.api-code-col .hl-kw,
.api-code-panel .hl-kw   { color: #ff7b72; }
[data-theme="dark"] .hl-str,
.api-code-col .hl-str,
.api-code-panel .hl-str  { color: #a5d6ff; }
[data-theme="dark"] .hl-num,
.api-code-col .hl-num,
.api-code-panel .hl-num  { color: #79c0ff; }
[data-theme="dark"] .hl-fn,
.api-code-col .hl-fn,
.api-code-panel .hl-fn   { color: #d2a8ff; }
[data-theme="dark"] .hl-type,
.api-code-col .hl-type,
.api-code-panel .hl-type { color: #ffa657; }
[data-theme="dark"] .hl-prop,
.api-code-col .hl-prop,
.api-code-panel .hl-prop { color: #79c0ff; }
[data-theme="dark"] .hl-tag,
.api-code-col .hl-tag,
.api-code-panel .hl-tag  { color: #7ee787; }
[data-theme="dark"] .hl-attr,
.api-code-col .hl-attr,
.api-code-panel .hl-attr { color: #79c0ff; }
`;
}

/**
 * Returns polished, responsive Previous / Next document footer navigation card styles.
 * Harmonizes automatically with every built-in and composable VoluDoc theme in light & dark modes.
 */
export function getPaginationStyles(): string {
  return `
/* === Document Footer Pagination (Previous / Next Cards) === */
.page-pagination {
  margin-top: 3.5rem;
  padding-top: 1.75rem;
  border-top: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, rgba(148, 163, 184, 0.28))))));
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  align-items: stretch;
}

.pagination-spacer {
  display: block;
}

.page-pagination .pagination-link {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.35rem;
  min-height: 4.5rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  border-radius: var(--radius, var(--volu-radius, 10px));
  background: var(--bg-surface, var(--bg-card, var(--bg-content, var(--bg-subtle, var(--surface, var(--bg-aside, var(--bg-sidebar, var(--volu-surface, #ffffff))))))));
  text-decoration: none !important;
  color: inherit;
  transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
}

.page-pagination .pagination-link:hover {
  border-color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
  background: color-mix(
    in srgb,
    var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb))))) 4%,
    var(--bg-surface, var(--bg-card, var(--bg-content, var(--bg-subtle, var(--surface, var(--bg-aside, var(--bg-sidebar, var(--volu-surface, #ffffff))))))))
  );
  box-shadow: 0 6px 18px -6px rgba(15, 23, 42, 0.1);
  transform: translateY(-1px);
}

[data-theme="dark"] .page-pagination .pagination-link:hover {
  background: color-mix(
    in srgb,
    var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #60a5fa))))) 8%,
    var(--bg-surface, var(--bg-card, var(--bg-content, var(--bg-subtle, var(--surface, var(--bg-aside, var(--bg-sidebar, var(--volu-surface, #161b22))))))))
  );
  box-shadow: 0 8px 24px -6px rgba(0, 0, 0, 0.45);
}

.page-pagination .pagination-link:focus-visible {
  outline: 2px solid var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
  outline-offset: 2px;
}

.page-pagination .pagination-prev {
  align-items: flex-start;
  text-align: left;
}

.page-pagination .pagination-next {
  align-items: flex-end;
  text-align: right;
}

.page-pagination .pagination-sub {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  line-height: 1.2;
  color: var(--text-muted, var(--text-dim, var(--text-secondary, var(--volu-text-muted, #64748b))));
  transition: color 0.18s ease;
}

.page-pagination .pagination-link:hover .pagination-sub {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}

.page-pagination .pagination-arrow {
  flex-shrink: 0;
  transition: transform 0.18s ease;
}

.page-pagination .pagination-prev:hover .pagination-arrow-prev {
  transform: translateX(-3px);
}

.page-pagination .pagination-next:hover .pagination-arrow-next {
  transform: translateX(3px);
}

.page-pagination .pagination-title {
  font-size: 0.96rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  word-break: break-word;
  transition: color 0.18s ease;
}

.page-pagination .pagination-link:hover .pagination-title {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}

[dir="rtl"] .page-pagination .pagination-arrow {
  transform: scaleX(-1);
}

[dir="rtl"] .page-pagination .pagination-prev:hover .pagination-arrow-prev {
  transform: scaleX(-1) translateX(-3px);
}

[dir="rtl"] .page-pagination .pagination-next:hover .pagination-arrow-next {
  transform: scaleX(-1) translateX(3px);
}

@media (max-width: 640px) {
  .page-pagination {
    grid-template-columns: 1fr;
    gap: 0.75rem;
    margin-top: 2.5rem;
    padding-top: 1.25rem;
  }

  .pagination-spacer {
    display: none;
  }

  .page-pagination .pagination-link {
    padding: 0.875rem 1rem;
    min-height: 4rem;
  }
}
`;
}

/**
 * Shared styles for :::tabs code groups and KaTeX math blocks so themes that don't use
 * getMarkdownProseStyles() still render interactive code tabs and math equations cleanly.
 */
export function getCodeTabsAndMathStyles(): string {
  return `
/* === Code Block Tabs (:::tabs) & KaTeX Math === */
.voludoc-code-tabs {
  margin: 1.5rem 0;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  border-radius: var(--radius, var(--volu-radius, 10px));
  overflow: hidden;
  background: var(--code-bg, var(--volu-code-bg, #f1f5f9));
}
.voludoc-code-tabs-bar {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.35rem 0.65rem 0;
  background: var(--bg-subtle, var(--bg-sidebar, var(--bg-aside, var(--sidebar-bg, var(--volu-surface-subtle, rgba(0, 0, 0, 0.03))))));
  border-bottom: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  overflow-x: auto;
}
.voludoc-code-tab {
  appearance: none;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #64748b)));
  font-family: var(--font-mono, var(--font-code, var(--volu-font-mono, monospace)));
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.45rem 0.8rem;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.voludoc-code-tab:hover {
  color: var(--text-primary, var(--text-main, var(--volu-text, inherit)));
}
.voludoc-code-tab.active {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
  border-bottom-color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}
.voludoc-code-tab-panel[hidden] {
  display: none;
}
.voludoc-code-tab-panel pre {
  margin: 0 !important;
  border: none !important;
  border-radius: 0 !important;
}
.voludoc-math-block {
  margin: 1.5rem 0;
  padding: 0.75rem 1rem;
  overflow-x: auto;
  text-align: center;
}
.voludoc-math-inline {
  white-space: nowrap;
}
`;
}

/**
 * Clean inline breadcrumb styles shared across documentation themes.
 */
export function getBreadcrumbsStyles(): string {
  return `
/* === Breadcrumbs Navigation === */
.breadcrumbs {
  margin-bottom: 1.25rem;
}
.breadcrumbs ol {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #64748b)));
}
.breadcrumbs li {
  display: inline-flex;
  align-items: center;
  margin: 0;
}
.breadcrumbs a {
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #64748b)));
  text-decoration: none;
  transition: color 0.15s ease;
}
.breadcrumbs a:hover {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}
.breadcrumbs li[aria-current="page"] {
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  font-weight: 500;
}
.crumb-separator {
  display: inline-flex;
  align-items: center;
  opacity: 0.5;
}
`;
}

/**
 * Shared reading enhancements:
 * - Hover '#' copy-link heading anchors on h2/h3/h4
 * - Click-to-zoom image lightbox modal
 * - Clean @media print stylesheet for PDF export
 */
export function getReadingEnhancementsStyles(): string {
  return `
/* === Heading Copy-Link Anchors === */
.voludoc-heading-anchor {
  display: inline-flex;
  align-items: center;
  margin-left: 0.45rem;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #94a3b8)));
  text-decoration: none !important;
  font-weight: 500;
  opacity: 0;
  transition: opacity 0.15s ease, color 0.15s ease;
  vertical-align: middle;
  position: relative;
}
h2:hover .voludoc-heading-anchor,
h3:hover .voludoc-heading-anchor,
h4:hover .voludoc-heading-anchor,
.voludoc-heading-anchor:focus-visible,
.voludoc-heading-anchor[data-copied="true"] {
  opacity: 1;
}
.voludoc-heading-anchor:hover {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}
.voludoc-heading-anchor[data-copied="true"]::after {
  content: "Copied";
  position: absolute;
  left: calc(100% + 0.35rem);
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.68rem;
  font-weight: 600;
  font-family: var(--font-sans, var(--volu-font-sans, system-ui, sans-serif));
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  background: var(--text-primary, var(--text-main, #0f172a));
  color: var(--bg-primary, var(--bg-page, #ffffff));
  white-space: nowrap;
  pointer-events: none;
}

/* === Click-to-Zoom Image Lightbox === */
article img:not([data-no-zoom]),
.prose img:not([data-no-zoom]) {
  cursor: zoom-in;
}
.voludoc-lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.88);
  backdrop-filter: blur(6px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  cursor: zoom-out;
  animation: vdFadeIn 0.16s ease-out;
}
.voludoc-lightbox-overlay[hidden] {
  display: none;
}
.voludoc-lightbox-img {
  max-width: min(92vw, 1280px);
  max-height: 84vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  cursor: default;
}
.voludoc-lightbox-caption {
  margin-top: 0.75rem;
  color: #e2e8f0;
  font-size: 0.875rem;
  text-align: center;
  max-width: 70ch;
}
.voludoc-lightbox-close {
  position: fixed;
  top: 1.25rem;
  right: 1.25rem;
  width: 40px;
  height: 40px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(15, 23, 42, 0.7);
  color: #f8fafc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease;
}
.voludoc-lightbox-close:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* === Clean Print / Save-as-PDF Stylesheet === */
@media print {
  .voludoc-topbar,
  .voludoc-mobile-header,
  .voludoc-nav-backdrop,
  .voludoc-search-overlay,
  .voludoc-lightbox-overlay,
  .docs-sidebar,
  .kb-sidebar,
  .dev-sidebar,
  .ws-sidebar,
  .ms-aside,
  .api-sidebar,
  .portfolio-sidebar,
  .voludoc-sidebar,
  .docs-toc,
  .kb-toc,
  .dev-toc,
  .page-pagination,
  .code-copy-btn,
  .voludoc-heading-anchor,
  .site-header,
  .site-footer {
    display: none !important;
  }
  body {
    background: #ffffff !important;
    color: #0f172a !important;
    font-size: 11pt;
  }
  .docs-layout,
  .kb-layout,
  .dev-layout,
  .ws-container,
  .ms-wrap,
  .api-layout,
  .portfolio-layout {
    display: block !important;
    max-width: 100% !important;
  }
  .docs-main,
  .kb-main,
  .kb-content-wrapper,
  .dev-content,
  .ws-canvas,
  .ws-sheet,
  .ms-main,
  .api-prose-col,
  .site-container {
    max-width: 100% !important;
    width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
    box-shadow: none !important;
    border: none !important;
  }
  pre, blockquote, table, figure, .callout {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  a[href^="http"]::after {
    content: " (" attr(href) ")";
    font-size: 0.8em;
    color: #475569;
  }
}
`;
}



