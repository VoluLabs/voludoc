/**
 * AUTO-GENERATED from packages/voludoc-themes/themes/magazine/
 * Edit the modular .html, .css, .js, and theme.yaml files in that folder,
 * then run `npm run build:themes` (also run automatically by `npm run build:packages`).
 */

export const magazineTheme = {
  "id": "magazine",
  "name": "Editorial Magazine",
  "description": "Multi-component editorial publication theme with featured hero, article grid, and swizzlable components.",
  "author": "VoluLabs",
  "version": "1.0.0",
  "category": "blog" as 'portfolio' | 'docs' | 'blog' | 'minimal' | 'landing',
  "tokens": {
    "bg": "#faf9f6",
    "surface": "#ffffff",
    "text": "#171717",
    "textSecondary": "#44403c",
    "textMuted": "#57534e",
    "border": "#e7e5e4",
    "accent": "#b45309",
    "accentSoft": "#fef3c7",
    "radius": "10px",
    "dark": {
      "bg": "#111111",
      "surface": "#1a1a1a",
      "text": "#f5f5f4",
      "textSecondary": "#d6d3d1",
      "textMuted": "#a8a29e",
      "border": "#292524",
      "accent": "#f59e0b",
      "accentSoft": "#451a03"
    }
  },
  "styles": "body.mag-body {\n  margin: 0;\n  background: var(--volu-bg);\n  color: var(--volu-text);\n  font-family: var(--volu-font-sans);\n  line-height: 1.65;\n}\n.mag-header {\n  position: sticky;\n  top: 0;\n  z-index: 40;\n  background: color-mix(in srgb, var(--volu-bg) 90%, transparent);\n  backdrop-filter: blur(12px);\n  border-bottom: 1px solid var(--volu-border);\n}\n.mag-header-inner {\n  max-width: 1120px;\n  margin: 0 auto;\n  padding: 1rem 1.5rem;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1.5rem;\n}\n.mag-brand {\n  font-size: 1.25rem;\n  font-weight: 800;\n  letter-spacing: -0.03em;\n  color: var(--volu-text);\n  text-decoration: none;\n}\n.mag-nav {\n  display: flex;\n  align-items: center;\n  gap: 1.25rem;\n  flex-wrap: wrap;\n}\n.mag-nav a {\n  color: var(--volu-text-muted);\n  text-decoration: none;\n  font-size: 0.92rem;\n  font-weight: 500;\n}\n.mag-nav a:hover { color: var(--volu-text); }\n.mag-actions {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n}\n.mag-btn {\n  border: 1px solid var(--volu-border);\n  background: var(--volu-surface);\n  color: var(--volu-text);\n  border-radius: calc(var(--volu-radius) * 0.6);\n  padding: 0.4rem 0.65rem;\n  font-size: 0.85rem;\n  cursor: pointer;\n}\n.mag-container {\n  max-width: 1120px;\n  margin: 0 auto;\n  padding: 2.5rem 1.5rem 4rem;\n}\n.mag-hero {\n  border-bottom: 2px solid var(--volu-text);\n  padding-bottom: 2.5rem;\n  margin-bottom: 2.75rem;\n}\n.mag-kicker {\n  text-transform: uppercase;\n  letter-spacing: 0.12em;\n  font-size: 0.75rem;\n  font-weight: 700;\n  color: var(--volu-accent);\n  margin-bottom: 0.75rem;\n}\n.mag-hero h1 {\n  font-size: clamp(2rem, 4.5vw, 3.35rem);\n  line-height: 1.1;\n  letter-spacing: -0.03em;\n  margin: 0 0 1rem;\n}\n.mag-hero p {\n  font-size: 1.15rem;\n  color: var(--volu-text-muted);\n  max-width: 68ch;\n  margin: 0 0 1.25rem;\n}\n.mag-hero-link {\n  display: inline-block;\n  font-weight: 700;\n  color: var(--volu-text);\n  text-decoration: none;\n  border-bottom: 2px solid var(--volu-accent);\n  padding-bottom: 2px;\n}\n.mag-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));\n  gap: 2rem;\n  margin-top: 2rem;\n}\n.mag-card {\n  display: flex;\n  flex-direction: column;\n  padding: 1.5rem;\n  background: var(--volu-surface);\n  border: 1px solid var(--volu-border);\n  border-radius: var(--volu-radius);\n  text-decoration: none;\n  color: inherit;\n  transition: transform 0.15s ease, border-color 0.15s ease;\n}\n.mag-card:hover {\n  transform: translateY(-2px);\n  border-color: var(--volu-accent);\n}\n.mag-card-meta {\n  font-size: 0.8rem;\n  color: var(--volu-text-muted);\n  margin-bottom: 0.6rem;\n}\n.mag-card h3 {\n  margin: 0 0 0.65rem;\n  font-size: 1.2rem;\n  line-height: 1.3;\n}\n.mag-card p {\n  margin: 0;\n  color: var(--volu-text-muted);\n  font-size: 0.94rem;\n}\n.mag-article {\n  max-width: var(--volu-content-width);\n  margin: 0 auto;\n}\n.mag-article-header {\n  border-bottom: 1px solid var(--volu-border);\n  padding-bottom: 1.75rem;\n  margin-bottom: 2rem;\n}\n.mag-article-header h1 {\n  font-size: clamp(1.9rem, 3.8vw, 2.8rem);\n  line-height: 1.15;\n  letter-spacing: -0.025em;\n  margin: 0 0 0.75rem;\n}\n.mag-meta-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 1rem;\n  font-size: 0.88rem;\n  color: var(--volu-text-muted);\n}\n.mag-tags {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.5rem;\n  margin-top: 1rem;\n}\n.mag-tag {\n  font-size: 0.78rem;\n  font-weight: 600;\n  color: var(--volu-accent);\n  border-bottom: 1px solid color-mix(in srgb, var(--volu-accent) 40%, transparent);\n}\n.mag-footer {\n  border-top: 1px solid var(--volu-border);\n  padding: 2rem 1.5rem;\n  color: var(--volu-text-muted);\n  font-size: 0.88rem;\n}\n.mag-footer-inner {\n  max-width: 1120px;\n  margin: 0 auto;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 1rem;\n}",
  "components": {
    "ArticleCard": "<a class=\"mag-card\" href=\"{{href}}\">\n  <div class=\"mag-card-meta\">\n    {{#if date}}<span>{{date}}</span>{{/if}}\n    {{#if author}}<span> &middot; {{author}}</span>{{/if}}\n    {{#if readingTime}}<span> &middot; {{readingTime}}</span>{{/if}}\n  </div>\n  <h3>{{title}}</h3>\n  {{#if description}}<p>{{description}}</p>{{/if}}\n  <slot />\n</a>",
    "Footer": "<footer class=\"mag-footer\">\n  <div class=\"mag-footer-inner\">\n    <div>&copy; {{year}} {{siteTitle}}</div>\n    <div><slot>Published with VoluDoc</slot></div>\n  </div>\n</footer>",
    "Header": "<header class=\"mag-header\">\n  <div class=\"mag-header-inner\">\n    <a class=\"mag-brand\" href=\"{{homeHref}}\">{{siteTitle}}</a>\n    <nav class=\"mag-nav\" aria-label=\"Primary Navigation\">\n      {{#each navItems}}\n      <a href=\"{{href}}\">{{title}}</a>\n      {{/each}}\n    </nav>\n    <div class=\"mag-actions\">\n      <button type=\"button\" class=\"mag-btn\" data-search-trigger aria-label=\"Search\">🔍</button>\n      {{{languagePicker}}}\n      <button type=\"button\" class=\"mag-btn\" data-theme-toggle aria-label=\"Toggle theme\">🌓</button>\n    </div>\n  </div>\n</header>",
    "Hero": "<section class=\"mag-hero\">\n  {{#if kicker}}<div class=\"mag-kicker\">{{kicker}}</div>{{/if}}\n  <h1>{{title}}</h1>\n  {{#if subtitle}}<p>{{subtitle}}</p>{{/if}}\n  <slot />\n</section>",
    "TagList": "{{#if tags}}\n<div class=\"mag-tags\">\n  {{#each tags}}<span class=\"mag-tag\">#{{this}}</span>{{/each}}\n</div>\n{{/if}}"
  },
  "layouts": {
    "default": "<!DOCTYPE html>\n<html lang=\"{{lang}}\" dir=\"{{dir}}\">\n<head>\n  {{{head}}}\n  <style>{{{styles}}}</style>\n</head>\n<body class=\"mag-body\">\n  <Header />\n  <main class=\"mag-container\">\n    <article class=\"mag-article\">\n      <header class=\"mag-article-header\">\n        <h1>{{title}}</h1>\n        {{#if description}}<p style=\"color: var(--volu-text-muted); margin: 0;\">{{description}}</p>{{/if}}\n      </header>\n      <div class=\"prose\">{{{content}}}</div>\n      {{{pagination}}}\n    </article>\n  </main>\n  <Footer />\n  {{{searchModal}}}\n  <script>{{{scripts}}}</script>\n</body>\n</html>",
    "home": "<!DOCTYPE html>\n<html lang=\"{{lang}}\" dir=\"{{dir}}\">\n<head>\n  {{{head}}}\n  <style>{{{styles}}}</style>\n</head>\n<body class=\"mag-body\">\n  <Header />\n  <main class=\"mag-container\">\n    {{#if featuredPost}}\n    <Hero kicker=\"Featured Story\" title=\"{{featuredPost.title}}\" subtitle=\"{{featuredPost.description}}\">\n      <a class=\"mag-hero-link\" href=\"{{featuredPost.href}}\">Read story &rarr;</a>\n    </Hero>\n    {{else}}\n    <Hero kicker=\"{{themeConfig.kicker}}\" title=\"{{title}}\" subtitle=\"{{description}}\" />\n    {{/if}}\n\n    {{#if content}}\n    <section class=\"mag-intro prose\">{{{content}}}</section>\n    {{/if}}\n\n    {{#if posts}}\n    <section class=\"mag-grid\" aria-label=\"Latest Stories\">\n      {{#each posts}}\n      <ArticleCard title=\"{{title}}\" description=\"{{description}}\" href=\"{{href}}\" date=\"{{date}}\" author=\"{{author}}\" readingTime=\"{{readingTime}}\" />\n      {{/each}}\n    </section>\n    {{/if}}\n  </main>\n  <Footer />\n  {{{searchModal}}}\n  <script>{{{scripts}}}</script>\n</body>\n</html>",
    "post": "<!DOCTYPE html>\n<html lang=\"{{lang}}\" dir=\"{{dir}}\">\n<head>\n  {{{head}}}\n  <style>{{{styles}}}</style>\n</head>\n<body class=\"mag-body\">\n  <Header />\n  <main class=\"mag-container\">\n    <article class=\"mag-article\">\n      <header class=\"mag-article-header\">\n        {{#if categories}}<div class=\"mag-kicker\">{{categories}}</div>{{/if}}\n        <h1>{{title}}</h1>\n        {{#if description}}<p style=\"color: var(--volu-text-muted); font-size: 1.1rem; margin: 0 0 1rem;\">{{description}}</p>{{/if}}\n        <div class=\"mag-meta-row\">\n          {{#if date}}<span>{{date}}</span>{{/if}}\n          {{#if author}}<span>By {{author}}</span>{{/if}}\n          {{#if readingTime}}<span>{{readingTime}}</span>{{/if}}\n        </div>\n        <TagList />\n      </header>\n      <div class=\"prose\">{{{content}}}</div>\n      {{{pagination}}}\n    </article>\n  </main>\n  <Footer />\n  {{{searchModal}}}\n  <script>{{{scripts}}}</script>\n</body>\n</html>"
  }
};

export default magazineTheme;
