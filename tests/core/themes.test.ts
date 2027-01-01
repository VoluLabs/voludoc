import { describe, it, expect } from 'vitest';
import path from 'node:path';
import fs from 'node:fs';
import { themeRegistry } from '../../src/generator/theme-registry.js';
import { defineTheme } from '../../src/generator/theme-sdk.js';
import { loadThemeFromFolder } from '../../src/generator/themes/folder-loader.js';
import { resolveThemeAsync } from '../../src/generator/theme-loader.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import { renderPageBody } from '../../src/generator/markdown-to-html.js';
import { compileContent } from '../../src/core/compiler.js';
import {
  getBaseResetStyles,
  getMarkdownProseStyles,
  getSearchModalStyles,
  getCopyButtonStyles,
  getMermaidStyles,
  getPaginationStyles,
} from '../../src/generator/themes/base/styles.js';
import { themes as externalThemes } from '../../packages/voludoc-themes/src/index.js';
import { getBaseClientBundle } from '../../src/generator/themes/base/scripts.js';
import {
  renderHead,
  renderSearchModal,
  renderBreadcrumbs,
  renderPagination,
  escapeHtml,
} from '../../src/generator/themes/base/html.js';

describe('Shared Common Theme Core & Base Features', () => {
  it('provides modular base CSS utility functions', () => {
    const reset = getBaseResetStyles();
    expect(reset).toContain('*, *::before, *::after');
    expect(reset).toContain('box-sizing: border-box');

    const prose = getMarkdownProseStyles({
      accentVar: 'var(--accent)',
      bgSubtleVar: 'var(--bg-subtle)',
      borderColorVar: 'var(--border)',
    });
    expect(prose).toContain('.prose');
    expect(prose).toContain('.table-container');
    expect(prose).toContain('.callout');

    const searchStyles = getSearchModalStyles();
    expect(searchStyles).toContain('.voludoc-search-box');
    expect(searchStyles).toContain('.voludoc-search-overlay');

    const copyStyles = getCopyButtonStyles();
    expect(copyStyles).toContain('.code-copy-btn');

    const mermaidStyles = getMermaidStyles();
    expect(mermaidStyles).toContain('.mermaid');
  });

  it('provides modular base client JS bundle with search, dark mode, copy, and scrollspy', () => {
    const scripts = getBaseClientBundle();
    expect(scripts).toContain('initThemeToggle');
    expect(scripts).toContain('initCodeCopyButtons');
    expect(scripts).toContain('initSearch');
    expect(scripts).toContain('initMermaid');
    expect(scripts).toContain('initTocScrollSpy');
  });

  it('provides shared HTML rendering helpers', () => {
    const escaped = escapeHtml('<script>alert("xss")</script>');
    expect(escaped).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

    const modalHtml = renderSearchModal();
    expect(modalHtml).toContain('voludoc-search-overlay');
    expect(modalHtml).toContain('voludoc-search-input');
    expect(modalHtml).toContain('voludoc-search-results');
  });

  it('renders breadcrumbs and pagination correctly', () => {
    const dummyContext: any = {
      manifest: { title: 'Test Site' },
      baseUrl: '/',
      currentPage: {
        id: 'guides/advanced/deep-guide',
        slug: 'guides/advanced/deep-guide',
        relativePath: 'guides/advanced/deep-guide.md',
        title: 'Deep Guide',
      },
      allPages: [
        { slug: 'index', title: 'Home' },
        { slug: 'guides/advanced/deep-guide', title: 'Deep Guide' },
        { slug: 'deployment', title: 'Deployment' },
      ],
    };

    const breadcrumbs = renderBreadcrumbs(dummyContext);
    expect(breadcrumbs).toContain('class="breadcrumbs"');
    expect(breadcrumbs).toContain('Guides');
    expect(breadcrumbs).toContain('Deep Guide');

    const prevNext = renderPagination(dummyContext);
    expect(prevNext).toContain('class="page-pagination"');
    expect(prevNext).toContain('Home');
    expect(prevNext).toContain('Deployment');
  });
});

describe('Folder-Based Theme Loading & Customization', () => {
  const sampleSiteFiles = {
    'content/config.yaml': `title: Company Handbook
baseUrl: https://handbook.example.com
`,
    'content/index.md': `---
title: Welcome to Handbook
---
# Welcome

This is our custom team handbook.

| Feature | Status | Notes |
| :--- | :---: | ---: |
| Full Markdown | ✅ | Supported |
| Tables | ✅ | GFM syntax |
| Custom Themes | ✅ | Folder based |
`,
    'content/guidelines.md': `---
title: Team Guidelines
---
# Guidelines

Follow these principles for clean work.
`,
  };

  it('loads and renders a custom theme defined as a folder with theme.json, style.css, and template.html', async () => {
    const customThemeDir = path.resolve('/tmp/voludoc-theme-custom-folder');
    if (fs.existsSync(customThemeDir)) {
      fs.rmSync(customThemeDir, { recursive: true, force: true });
    }
    fs.mkdirSync(customThemeDir, { recursive: true });

    // 1. theme.json
    fs.writeFileSync(
      path.join(customThemeDir, 'theme.json'),
      JSON.stringify(
        {
          id: 'company-brand',
          name: 'Company Brand Theme',
          description: 'Custom corporate theme loaded from folder',
          version: '1.0.0',
          variables: {
            '--brand-primary': '#6366f1',
            '--brand-bg': '#faf5ff',
          },
        },
        null,
        2
      )
    );

    // 2. style.css
    fs.writeFileSync(
      path.join(customThemeDir, 'style.css'),
      `
:root {
  --accent: #6366f1;
}
body {
  background: var(--brand-bg, #faf5ff);
  font-family: Georgia, serif;
}
.custom-header {
  border-bottom: 2px solid #6366f1;
  padding: 1.5rem;
  background: #ffffff;
}
.custom-footer {
  margin-top: 3rem;
  padding: 1.5rem;
  text-align: center;
  font-size: 0.85rem;
  color: #64748b;
}
`
    );

    // 3. template.html
    fs.writeFileSync(
      path.join(customThemeDir, 'template.html'),
      `<!DOCTYPE html>
<html lang="en">
<head>
  {{head}}
  <style>{{styles}}</style>
</head>
<body>
  <header class="custom-header">
    <div style="font-weight:bold;font-size:1.25rem;">{{siteTitle}}</div>
    <nav>{{nav}}</nav>
    <button type="button" data-voludoc-search-trigger>Search</button>
  </header>

  <main style="max-width:800px;margin:2rem auto;padding:0 1.5rem;">
    {{breadcrumbs}}
    <article class="prose">
      {{content}}
    </article>
    {{pagination}}
  </main>

  <footer class="custom-footer">
    Custom Company Theme • {{year}}
  </footer>

  {{searchModal}}
  <script>{{scripts}}</script>
</body>
</html>`
    );

    // 4. script.js
    fs.writeFileSync(
      path.join(customThemeDir, 'script.js'),
      `
console.log("Loaded custom company theme script");
`
    );

    // Compile sample content
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: sampleSiteFiles,
    });

    // Load folder theme
    const theme = loadThemeFromFolder(customThemeDir);
    expect(theme.meta.id).toBe('company-brand');
    expect(theme.meta.name).toBe('Company Brand Theme');

    // Register theme
    themeRegistry.register(theme);

    // Generate static site with custom theme
    const site = generateStaticSite(compiled.manifest, { theme: 'company-brand' });
    expect(site.files.length).toBeGreaterThanOrEqual(2);

    const indexHtml = site.files.find((f) => f.path === 'index.html')?.content as string;
    expect(indexHtml).toContain('Company Handbook');
    expect(indexHtml).toContain('Custom Company Theme');
    expect(indexHtml).toContain('font-family: Georgia, serif');
    expect(indexHtml).toContain('table');
    expect(indexHtml).toContain('Custom Themes');
    expect(indexHtml).toContain('Loaded custom company theme script');

    // Clean up
    fs.rmSync(customThemeDir, { recursive: true, force: true });
  });

  it('supports folder theme extending an existing theme with custom CSS overrides', async () => {
    const derivedThemeDir = path.resolve('/tmp/voludoc-theme-extended-folder');
    if (fs.existsSync(derivedThemeDir)) {
      fs.rmSync(derivedThemeDir, { recursive: true, force: true });
    }
    fs.mkdirSync(derivedThemeDir, { recursive: true });

    // theme.json extending 'docs'
    fs.writeFileSync(
      path.join(derivedThemeDir, 'theme.json'),
      JSON.stringify(
        {
          id: 'docs-dark-emerald',
          name: 'Docs Dark Emerald',
          extends: 'docs',
          variables: {
            '--accent': '#10b981',
            '--accent-hover': '#059669',
          },
        },
        null,
        2
      )
    );

    // style.css
    fs.writeFileSync(
      path.join(derivedThemeDir, 'style.css'),
      `
:root {
  --docs-custom-border: #10b981;
}
.sidebar {
  border-right: 2px solid var(--docs-custom-border);
}
`
    );

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: sampleSiteFiles,
    });

    const theme = loadThemeFromFolder(derivedThemeDir);
    expect(theme.meta.id).toBe('docs-dark-emerald');
    expect(theme.meta.extends).toBe('docs');

    // Register and generate
    themeRegistry.register(theme);
    const site = generateStaticSite(compiled.manifest, { theme: 'docs-dark-emerald' });

    const indexHtml = site.files.find((f) => f.path === 'index.html')?.content as string;
    expect(indexHtml).toContain('docs-layout');
    expect(indexHtml).toContain('--docs-custom-border: #10b981');
    expect(indexHtml).toContain('--accent: #10b981');

    // Clean up
    fs.rmSync(derivedThemeDir, { recursive: true, force: true });
  });

  it('resolves theme from folder path directly via themeRegistry.get()', async () => {
    const tempDir = path.resolve('/tmp/voludoc-theme-direct-path');
    if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
    fs.mkdirSync(tempDir, { recursive: true });

    fs.writeFileSync(
      path.join(tempDir, 'theme.json'),
      JSON.stringify({
        id: 'direct-theme',
        name: 'Direct Path Theme',
        extends: 'portfolio',
      })
    );

    const resolved = themeRegistry.get(tempDir);
    expect(resolved.meta.id).toBe('direct-theme');
    expect(resolved.meta.name).toBe('Direct Path Theme');

    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('resolves built-in theme ID "docs" even when a local ./docs content folder exists', async () => {
    const tempContentRoot = path.resolve('/tmp/voludoc-theme-collision-test');
    const nestedDocsDir = path.join(tempContentRoot, 'docs');
    fs.rmSync(tempContentRoot, { recursive: true, force: true });
    fs.mkdirSync(nestedDocsDir, { recursive: true });
    fs.writeFileSync(path.join(nestedDocsDir, 'index.md'), '# Regular Docs Folder\n');

    const resolved = await resolveThemeAsync('docs', tempContentRoot);
    expect(resolved).toBeDefined();
    expect(resolved?.meta.id).toBe('docs');
    expect(resolved?.meta.name).toBe('Documentation & Knowledge Base');

    fs.rmSync(tempContentRoot, { recursive: true, force: true });
  });
});

describe('Document Footer Pagination Across All Themes', () => {
  it('provides polished pagination CSS with responsive 2-column grid and arrow hover styles', () => {
    const css = getPaginationStyles();
    expect(css).toContain('.page-pagination');
    expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(css).toContain('.pagination-link');
    expect(css).toContain('.pagination-arrow-prev');
    expect(css).toContain('.pagination-arrow-next');
    expect(css).toContain('@media (max-width: 640px)');
  });

  it('follows sidebar navigation reading order, handles cleanUrls/baseUrl/locales, and respects pagination: false', () => {
    const allPages: any[] = [
      { id: 'c', slug: 'guides/deploy', unlocalizedSlug: 'guides/deploy', relativePath: 'guides/deploy.md', title: 'Deploy', hidden: false, frontmatter: {} },
      { id: 'a', slug: 'index', unlocalizedSlug: '', relativePath: 'index.md', title: 'Overview', hidden: false, frontmatter: {} },
      { id: 'b', slug: 'guides/install', unlocalizedSlug: 'guides/install', relativePath: 'guides/install.md', title: 'Install', hidden: false, frontmatter: {} },
      { id: 'optout', slug: 'legal', unlocalizedSlug: 'legal', relativePath: 'legal.md', title: 'Legal', hidden: false, frontmatter: { pagination: false } },
    ];
    const navigation: any[] = [
      { id: 'nav-1', type: 'page', title: 'Start Here', sourceId: 'a', relativePath: 'index.md' },
      {
        id: 'nav-group',
        type: 'group',
        title: 'Guides',
        children: [
          { id: 'nav-2', type: 'page', title: 'Installation', sourceId: 'b', relativePath: 'guides/install.md' },
          { id: 'nav-3', type: 'page', title: 'Deployment', sourceId: 'c', relativePath: 'guides/deploy.md' },
        ],
      },
    ];

    // Middle page in navigation order -> prev is Start Here (a), next is Deployment (c)
    const middleHtml = renderPagination({
      manifest: { title: 'Docs', defaultLocale: 'en' },
      baseUrl: '/docs/',
      cleanUrls: true,
      currentPage: allPages[2],
      allPages,
      navigation,
      dict: { previous: '← Previous', next: 'Next →' },
    } as any);

    expect(middleHtml).toContain('<nav class="page-pagination"');
    expect(middleHtml).toContain('href="/docs/"');
    expect(middleHtml).toContain('rel="prev"');
    expect(middleHtml).toContain('Start Here');
    expect(middleHtml).toContain('href="/docs/guides/deploy/"');
    expect(middleHtml).toContain('rel="next"');
    expect(middleHtml).toContain('Deployment');
    // Strips duplicate arrow glyphs because inline SVG arrows are rendered
    expect(middleHtml).not.toContain('← Previous');
    expect(middleHtml).not.toContain('Next →');

    // Non-default locale URLs
    const viHtml = renderPagination({
      manifest: { title: 'Docs', defaultLocale: 'en' },
      baseUrl: '/',
      cleanUrls: false,
      currentLocale: { code: 'vi', label: 'Tiếng Việt' },
      currentPage: allPages[2],
      allPages,
      navigation,
      dict: { previous: 'Trang trước', next: 'Trang sau' },
    } as any);
    expect(viHtml).toContain('href="/vi/index.html"');
    expect(viHtml).toContain('href="/vi/guides/deploy.html"');
    expect(viHtml).toContain('Trang trước');
    expect(viHtml).toContain('Trang sau');

    // First page has spacer + next only
    const firstHtml = renderPagination({
      manifest: { title: 'Docs' },
      baseUrl: '/',
      currentPage: allPages[1],
      allPages,
      navigation,
    } as any);
    expect(firstHtml).toContain('class="pagination-spacer"');
    expect(firstHtml).not.toContain('rel="prev"');
    expect(firstHtml).toContain('rel="next"');

    // Frontmatter opt-out returns empty string
    const optOutHtml = renderPagination({
      manifest: { title: 'Docs' },
      baseUrl: '/',
      currentPage: allPages[3],
      allPages,
      navigation,
    } as any);
    expect(optOutHtml).toBe('');
  });

  it('renders styled Next/Previous footer links across all built-in and external themes', async () => {
    const virtualFiles = {
      'content/config.yaml': `title: Multi-Theme Pagination Test
navigation:
  - source: index.md
    title: Introduction
  - title: Guides
    children:
      - source: guides/setup.md
        title: Setup Guide
      - source: guides/deploy.md
        title: Deploy Guide
`,
      'content/index.md': `---
title: Introduction
---
# Welcome

Intro page content.
`,
      'content/guides/setup.md': `---
title: Setup Guide
---
# Setup Guide

Middle page content.
`,
      'content/guides/deploy.md': `---
title: Deploy Guide
---
# Deploy Guide

Final page content.
`,
    };

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    // Register external @volulabs/voludoc-themes if not already registered
    for (const externalTheme of Object.values(externalThemes)) {
      themeRegistry.register(defineTheme(externalTheme));
    }

    const themeIds = [
      'docs',
      'hyperbook',
      'developer',
      'workspace',
      'api-console',
      'minimal-stream',
      'portfolio',
      'landing',
      'magazine',
      'changelog',
    ];

    for (const themeId of themeIds) {
      const site = generateStaticSite(compiled.manifest, { theme: themeId });
      const middlePage = site.files.find((f) => f.path === 'guides/setup.html')?.content as string;
      expect(middlePage, `theme ${themeId} should generate guides/setup.html`).toBeTruthy();

      // Both HTML markup and CSS styles must be present
      expect(middlePage, `theme ${themeId} should include .page-pagination CSS`).toContain('.page-pagination .pagination-link');
      expect(middlePage, `theme ${themeId} should render <nav class="page-pagination">`).toContain('<nav class="page-pagination"');
      expect(middlePage, `theme ${themeId} should link previous page to /index.html`).toContain('href="/index.html"');
      expect(middlePage, `theme ${themeId} should link next page to /guides/deploy.html`).toContain('href="/guides/deploy.html"');
      expect(middlePage, `theme ${themeId} should show Introduction prev title`).toContain('Introduction');
      expect(middlePage, `theme ${themeId} should show Deploy Guide next title`).toContain('Deploy Guide');
    }
  });
});

describe('Unified Theme Features & Reading Enhancements', () => {
  it('renders unified code copy, tabs, math, heading anchors, lightbox, print styles, and SVG icons across all themes', async () => {
    const virtualFiles = {
      'content/config.yaml': `title: Feature Parity Site
navigation:
  - source: index.md
    title: Home
  - title: Guides
    children:
      - source: guides/getting-started.md
        title: Getting Started
`,
      'content/index.md': `---
title: Home
---
# Home

Welcome.
`,
      'content/guides/getting-started.md': `---
title: Getting Started
---
# Getting Started

## Installation

\`\`\`bash
npm install voludoc
\`\`\`
`,
    };

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    for (const externalTheme of Object.values(externalThemes)) {
      themeRegistry.register(defineTheme(externalTheme));
    }

    const allThemeIds = [
      'docs',
      'hyperbook',
      'developer',
      'workspace',
      'api-console',
      'minimal-stream',
      'portfolio',
      'landing',
      'magazine',
      'changelog',
    ];
    const docThemeIds = ['docs', 'hyperbook', 'developer', 'workspace', 'api-console', 'minimal-stream'];

    for (const themeId of allThemeIds) {
      const site = generateStaticSite(compiled.manifest, { theme: themeId });
      const guideHtml = site.files.find((f) => f.path === 'guides/getting-started.html')?.content as string;
      expect(guideHtml, `theme ${themeId} should generate guide page`).toBeTruthy();

      expect(guideHtml, `theme ${themeId} should include copy button styles`).toContain('.code-copy-btn');
      expect(guideHtml, `theme ${themeId} should include code tabs styles`).toContain('.voludoc-code-tabs');
      expect(guideHtml, `theme ${themeId} should include heading anchor styles`).toContain('.voludoc-heading-anchor');
      expect(guideHtml, `theme ${themeId} should include image lightbox styles`).toContain('.voludoc-lightbox-overlay');
      expect(guideHtml, `theme ${themeId} should include print styles`).toContain('@media print');
      expect(guideHtml, `theme ${themeId} should include heading anchor script`).toContain('initHeadingAnchors');
      expect(guideHtml, `theme ${themeId} should include image lightbox script`).toContain('initImageLightbox');
      expect(guideHtml, `theme ${themeId} should use inline SVG icons`).toContain('<svg');

      if (docThemeIds.includes(themeId)) {
        expect(guideHtml, `doc theme ${themeId} should render breadcrumbs`).toContain('class="breadcrumbs"');
      }
    }
  });

  it('strips leading locale prefix when rendering multilingual breadcrumbs', () => {
    const html = renderBreadcrumbs({
      manifest: { title: 'Docs', defaultLocale: 'en' },
      baseUrl: '/',
      currentLocale: { code: 'vi', label: 'Tiếng Việt' },
      currentPage: {
        id: 'vi/guides/setup',
        slug: 'vi/guides/setup',
        relativePath: 'vi/guides/setup.md',
        title: 'Cài đặt',
      },
      allPages: [],
    } as any);

    expect(html).toContain('class="breadcrumbs"');
    expect(html).toContain('Guides');
    expect(html).toContain('Cài đặt');
    expect(html).not.toContain('>Vi<');
  });
});

describe('Leading H1 Promotion & Metadata Title Separation', () => {
  it('promotes leading ATX, Setext, and inline-formatted H1s while falling back to frontmatter title when absent', () => {
    const atx = renderPageBody('# Welcome to **VoluDoc** — Just Write\n\nBody paragraph.', 'SEO Meta Title');
    expect(atx.hadLeadingH1).toBe(true);
    expect(atx.headingText).toBe('Welcome to VoluDoc — Just Write');
    expect(atx.headingHtml).toBe('Welcome to <strong>VoluDoc</strong> — Just Write');
    expect(atx.headingId).toBeTruthy();
    expect(atx.bodyHtml).not.toContain('<h1');
    expect(atx.bodyHtml).toContain('<p>Body paragraph.</p>');

    const setext = renderPageBody('Setext Heading\n==============\n\nNext paragraph.', 'Meta Title');
    expect(setext.hadLeadingH1).toBe(true);
    expect(setext.headingText).toBe('Setext Heading');
    expect(setext.bodyHtml).not.toContain('<h1');
    expect(setext.bodyHtml).toContain('<p>Next paragraph.</p>');

    const fallback = renderPageBody('## Section Only\n\nNo leading H1 here.', 'Frontmatter <Fallback>');
    expect(fallback.hadLeadingH1).toBe(false);
    expect(fallback.headingText).toBe('Frontmatter <Fallback>');
    expect(fallback.headingHtml).toBe('Frontmatter &lt;Fallback&gt;');
    expect(fallback.bodyHtml).toContain('<h2');
  });

  it('renders exactly one H1 using Markdown heading while keeping frontmatter title for metadata across all 10 themes', async () => {
    const virtualFiles = {
      'content/config.yaml': `title: Title Deduplication Test
navigation:
  - source: index.md
    title: Home
  - source: guide.md
    title: Guide Nav Label
  - source: no-h1.md
    title: Fallback Page
`,
      'content/index.md': `---
title: Home SEO Title
---
# Welcome Home

Intro paragraph.
`,
      'content/guide.md': `---
title: SEO Guide Metadata Title
---
# Writer Visible Heading — Exact Text

Guide body content starts right here.
`,
      'content/no-h1.md': `---
title: Frontmatter Only Heading
---
## Subheading First

This page intentionally omits a leading H1.
`,
    };

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    for (const externalTheme of Object.values(externalThemes)) {
      themeRegistry.register(defineTheme(externalTheme));
    }

    const allThemeIds = [
      'docs',
      'hyperbook',
      'developer',
      'workspace',
      'api-console',
      'minimal-stream',
      'portfolio',
      'landing',
      'magazine',
      'changelog',
    ];

    for (const themeId of allThemeIds) {
      const site = generateStaticSite(compiled.manifest, { theme: themeId });

      // 1. Page with both frontmatter title and leading Markdown H1
      const guideHtml = site.files.find((f) => f.path === 'guide.html')?.content as string;
      expect(guideHtml, `theme ${themeId} should generate guide.html`).toBeTruthy();
      expect(guideHtml, `theme ${themeId} should keep frontmatter title in <title>`).toContain(
        '<title>SEO Guide Metadata Title'
      );
      expect(guideHtml, `theme ${themeId} should keep frontmatter title in og:title`).toContain(
        'content="SEO Guide Metadata Title'
      );

      const guideH1s = guideHtml.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
      expect(guideH1s.length, `theme ${themeId} guide.html should have exactly one <h1>`).toBe(1);
      expect(guideH1s[0], `theme ${themeId} guide.html <h1> should use the Markdown H1 text`).toContain(
        'Writer Visible Heading — Exact Text'
      );

      // 2. Page without leading Markdown H1 falls back to frontmatter title
      const fallbackHtml = site.files.find((f) => f.path === 'no-h1.html')?.content as string;
      expect(fallbackHtml, `theme ${themeId} should generate no-h1.html`).toBeTruthy();
      const fallbackH1s = fallbackHtml.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
      expect(fallbackH1s.length, `theme ${themeId} no-h1.html should have exactly one <h1>`).toBe(1);
      expect(fallbackH1s[0], `theme ${themeId} no-h1.html <h1> should fall back to frontmatter title`).toContain(
        'Frontmatter Only Heading'
      );
    }
  });
});

