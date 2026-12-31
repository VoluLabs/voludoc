/**
 * AUTO-GENERATED from packages/voludoc-themes/themes/changelog/
 * Edit the modular .html, .css, .js, and theme.yaml files in that folder,
 * then run `npm run build:themes` (also run automatically by `npm run build:packages`).
 */

export const changelogTheme = {
  "id": "changelog",
  "name": "Product Changelog",
  "description": "Clean chronological release timeline theme for product changelogs and engineering updates.",
  "author": "VoluLabs",
  "version": "1.0.0",
  "category": "minimal" as 'portfolio' | 'docs' | 'blog' | 'minimal' | 'landing',
  "tokens": {
    "bg": "#ffffff",
    "surface": "#f8fafc",
    "text": "#0f172a",
    "textSecondary": "#334155",
    "textMuted": "#64748b",
    "border": "#e2e8f0",
    "accent": "#0f766e",
    "accentSoft": "#ccfbf1",
    "radius": "12px",
    "contentWidth": "860px",
    "dark": {
      "bg": "#0b0f17",
      "surface": "#111827",
      "text": "#f1f5f9",
      "textSecondary": "#cbd5e1",
      "textMuted": "#94a3b8",
      "border": "#1e293b",
      "accent": "#2dd4bf",
      "accentSoft": "#134e4a"
    }
  },
  "styles": "body.cl-body {\n  margin: 0;\n  background: var(--volu-bg);\n  color: var(--volu-text);\n  font-family: var(--volu-font-sans);\n  line-height: 1.65;\n}\n.cl-header {\n  border-bottom: 1px solid var(--volu-border);\n  padding: 1.1rem 1.5rem;\n}\n.cl-header-inner {\n  max-width: var(--volu-content-width);\n  margin: 0 auto;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1rem;\n}\n.cl-brand {\n  font-size: 1.1rem;\n  font-weight: 700;\n  color: var(--volu-text);\n  text-decoration: none;\n}\n.cl-actions {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n}\n.cl-btn {\n  border: 1px solid var(--volu-border);\n  background: var(--volu-surface);\n  color: var(--volu-text);\n  border-radius: calc(var(--volu-radius) * 0.5);\n  padding: 0.35rem 0.65rem;\n  cursor: pointer;\n  font-size: 0.85rem;\n}\n.cl-main {\n  max-width: var(--volu-content-width);\n  margin: 0 auto;\n  padding: 3rem 1.5rem 4rem;\n}\n.cl-hero {\n  margin-bottom: 3rem;\n}\n.cl-hero h1 {\n  font-size: clamp(1.85rem, 3.6vw, 2.6rem);\n  letter-spacing: -0.03em;\n  margin: 0 0 0.65rem;\n}\n.cl-hero p {\n  margin: 0;\n  color: var(--volu-text-muted);\n  font-size: 1.05rem;\n}\n.cl-timeline {\n  position: relative;\n  border-left: 2px solid var(--volu-border);\n  margin-left: 0.5rem;\n  padding-left: 2rem;\n  display: flex;\n  flex-direction: column;\n  gap: 2.25rem;\n}\n.cl-entry {\n  position: relative;\n  padding: 1.5rem;\n  background: var(--volu-surface);\n  border: 1px solid var(--volu-border);\n  border-radius: var(--volu-radius);\n}\n.cl-entry::before {\n  content: '';\n  position: absolute;\n  left: -2.45rem;\n  top: 1.75rem;\n  width: 12px;\n  height: 12px;\n  border-radius: 50%;\n  background: var(--volu-accent);\n  border: 3px solid var(--volu-bg);\n}\n.cl-entry-top {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  margin-bottom: 0.65rem;\n  flex-wrap: wrap;\n}\n.cl-version {\n  font-family: var(--volu-font-mono);\n  font-size: 0.8rem;\n  font-weight: 700;\n  color: var(--volu-accent);\n  border: 1px solid color-mix(in srgb, var(--volu-accent) 45%, transparent);\n  padding: 0.15rem 0.5rem;\n  border-radius: calc(var(--volu-radius) * 0.5);\n}\n.cl-date {\n  font-size: 0.84rem;\n  color: var(--volu-text-muted);\n}\n.cl-entry h2 {\n  margin: 0 0 0.5rem;\n  font-size: 1.25rem;\n}\n.cl-entry h2 a {\n  color: inherit;\n  text-decoration: none;\n}\n.cl-entry h2 a:hover { color: var(--volu-accent); }\n.cl-entry p {\n  margin: 0;\n  color: var(--volu-text-muted);\n  font-size: 0.95rem;\n}\n.cl-footer {\n  border-top: 1px solid var(--volu-border);\n  padding: 1.75rem 1.5rem;\n  text-align: center;\n  color: var(--volu-text-muted);\n  font-size: 0.85rem;\n}",
  "components": {
    "Footer": "<footer class=\"cl-footer\">\n  <slot>&copy; {{year}} {{siteTitle}} &middot; Powered by VoluDoc</slot>\n</footer>",
    "ReleaseEntry": "<article class=\"cl-entry\">\n  <div class=\"cl-entry-top\">\n    {{#if version}}<span class=\"cl-version\">{{version}}</span>{{/if}}\n    {{#if date}}<time class=\"cl-date\">{{date}}</time>{{/if}}\n  </div>\n  <h2><a href=\"{{href}}\">{{title}}</a></h2>\n  {{#if description}}<p>{{description}}</p>{{/if}}\n  <slot />\n</article>",
    "ReleaseHeader": "<header class=\"cl-header\">\n  <div class=\"cl-header-inner\">\n    <a class=\"cl-brand\" href=\"{{homeHref}}\">{{siteTitle}}</a>\n    <div class=\"cl-actions\">\n      <button type=\"button\" class=\"cl-btn\" data-search-trigger aria-label=\"Search\">🔍</button>\n      {{{languagePicker}}}\n      <button type=\"button\" class=\"cl-btn\" data-theme-toggle aria-label=\"Toggle theme\">🌓</button>\n    </div>\n  </div>\n</header>"
  },
  "layouts": {
    "default": "<!DOCTYPE html>\n<html lang=\"{{lang}}\" dir=\"{{dir}}\">\n<head>\n  {{{head}}}\n  <style>{{{styles}}}</style>\n</head>\n<body class=\"cl-body\">\n  <ReleaseHeader />\n  <main class=\"cl-main\">\n    <article>\n      <div class=\"cl-entry-top\">\n        {{#if frontmatter.version}}<span class=\"cl-version\">{{frontmatter.version}}</span>{{/if}}\n        {{#if date}}<time class=\"cl-date\">{{date}}</time>{{/if}}\n      </div>\n      <h1 style=\"margin: 0 0 1rem;\">{{title}}</h1>\n      <div class=\"prose\">{{{content}}}</div>\n      {{{pagination}}}\n    </article>\n  </main>\n  <Footer />\n  {{{searchModal}}}\n  <script>{{{scripts}}}</script>\n</body>\n</html>",
    "home": "<!DOCTYPE html>\n<html lang=\"{{lang}}\" dir=\"{{dir}}\">\n<head>\n  {{{head}}}\n  <style>{{{styles}}}</style>\n</head>\n<body class=\"cl-body\">\n  <ReleaseHeader />\n  <main class=\"cl-main\">\n    <section class=\"cl-hero\">\n      <h1>{{title}}</h1>\n      {{#if description}}<p>{{description}}</p>{{/if}}\n    </section>\n    {{#if content}}\n    <div class=\"prose\" style=\"margin-bottom: 2.5rem;\">{{{content}}}</div>\n    {{/if}}\n    {{#if posts}}\n    <section class=\"cl-timeline\" aria-label=\"Release Timeline\">\n      {{#each posts}}\n      <ReleaseEntry version=\"{{badge}}\" date=\"{{date}}\" title=\"{{title}}\" description=\"{{description}}\" href=\"{{href}}\" />\n      {{/each}}\n    </section>\n    {{/if}}\n  </main>\n  <Footer />\n  {{{searchModal}}}\n  <script>{{{scripts}}}</script>\n</body>\n</html>"
  }
};

export default changelogTheme;
