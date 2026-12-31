import { describe, it, expect } from 'vitest';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import { generateGitHubPagesWorkflow } from '../../src/generator/github-workflow.js';
import { compileContent } from '../../src/core/compiler.js';

describe('Static Site Generator & Themes', () => {
  const sampleFiles = {
    'content/config.yaml': `title: Alex Morgan
baseUrl: https://alexmorgan.dev
`,
    'content/index.md': `---
layout: profile
name: Alex Morgan
bio: Software Engineer & Technical Writer
avatar: ./avatar.png
socials:
  github: alexmorgan
  email: alex@example.com
---

# Welcome to my site

Here are some articles I wrote:
- [My First Article](posts/first-post.md)
`,
    'content/posts/first-post.md': `---
kind: post
title: First Engineering Post
publishedAt: 2026-08-20
tags: [typescript, architecture]
---

# First Engineering Post

Writing markdown without code.
`,
  };

  it('generates index.html and posts/first-post.html with the portfolio theme', async () => {
    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: sampleFiles,
    });

    const site = generateStaticSite(result.manifest, { theme: 'portfolio' });
    expect(site.files.length).toBeGreaterThanOrEqual(2);

    const indexHtml = site.files.find((f) => f.path === 'index.html');
    expect(indexHtml).toBeDefined();
    expect(indexHtml?.content).toContain('Alex Morgan');
    expect(indexHtml?.content).toContain('Software Engineer');
    expect(indexHtml?.content).toContain('alexmorgan');

    const postHtml = site.files.find((f) => f.path === 'posts/first-post.html');
    expect(postHtml).toBeDefined();
    expect(postHtml?.content).toContain('First Engineering Post');
    expect(postHtml?.content).toContain('2026-08-20');
  });

  it('generates docs theme layout with sidebar and table of contents', async () => {
    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: sampleFiles,
    });

    const site = generateStaticSite(result.manifest, { theme: 'docs' });
    const indexHtml = site.files.find((f) => f.path === 'index.html');
    expect(indexHtml?.content).toContain('docs-layout');
    expect(indexHtml?.content).toContain('docs-sidebar');
  });

  it('generates search-index.json when search is present', async () => {
    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: sampleFiles,
    });

    const site = generateStaticSite(result.manifest, { theme: 'portfolio' });
    const searchFile = site.files.find((f) => f.path === 'search-index.json');
    expect(searchFile).toBeDefined();
    expect(searchFile?.mimeType).toBe('application/json');
  });

  it('generates CNAME file when custom domain provided', async () => {
    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: sampleFiles,
    });

    const site = generateStaticSite(result.manifest, {
      theme: 'portfolio',
      cname: 'blog.mybrand.com',
    });

    const cnameFile = site.files.find((f) => f.path === 'CNAME');
    expect(cnameFile).toBeDefined();
    expect(cnameFile?.content).toBe('blog.mybrand.com');
  });

  it('auto-discovers and injects custom CSS files into generated HTML', async () => {
    const filesWithCss = {
      ...sampleFiles,
      'content/custom.css': `:root { --accent: #8b5cf6; } .custom-box { padding: 20px; }`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: filesWithCss,
    });

    const site = generateStaticSite(result.manifest, { theme: 'portfolio' });
    const indexHtml = site.files.find((f) => f.path === 'index.html');
    expect(indexHtml?.content).toContain('--accent: #8b5cf6');
    expect(indexHtml?.content).toContain('custom.css');

    const cssAsset = site.files.find((f) => f.path === 'custom.css');
    expect(cssAsset).toBeDefined();
    expect(cssAsset?.content).toContain('--accent: #8b5cf6');
  });

  it('supports customCss defined in config.yaml', async () => {
    const filesWithConfigCss = {
      'content/config.yaml': `title: Brand Site
customCss:
  - styles/brand.css
`,
      'content/index.md': `# Home Page`,
      'content/styles/brand.css': `body { font-family: 'Inter', sans-serif; }`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: filesWithConfigCss,
    });

    const site = generateStaticSite(result.manifest, { theme: 'docs' });
    const indexHtml = site.files.find((f) => f.path === 'index.html');
    expect(indexHtml?.content).toContain("styles/brand.css");
    expect(indexHtml?.content).toContain("font-family: 'Inter', sans-serif;");
  });

  it('generates valid GitHub Actions deploy workflow', () => {
    const yaml = generateGitHubPagesWorkflow({
      branch: 'main',
      customDomain: 'alexmorgan.dev',
    });

    expect(yaml).toContain('name: Deploy Content to GitHub Pages');
    expect(yaml).toContain('actions/deploy-pages@v4');
    expect(yaml).toContain('npx tsx src/cli/index.ts export ./content --output ./public');
  });

  it('renders pages across all modern sidebar and icon themes', async () => {
    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: sampleFiles,
    });

    const themesToTest = ['hyperbook', 'developer', 'minimal-stream', 'api-console', 'workspace'];
    for (const th of themesToTest) {
      const site = generateStaticSite(result.manifest, { theme: th });
      expect(site.files.length).toBeGreaterThanOrEqual(2);
      const index = site.files.find((f) => f.path === 'index.html');
      expect(index).toBeDefined();
      expect(typeof index?.content).toBe('string');
      expect((index?.content as string).length).toBeGreaterThan(100);
      // Ensure details/summary collapsible elements are used
      expect(index?.content).toMatch(/<details\b/);
      expect(index?.content).toMatch(/<summary\b/);
    }
  });

  it('renders user-configured icons and avoids hardcoded default icons when not configured', async () => {
    const filesWithIcons = {
      'content/config.yaml': `title: Knowledge Base
navigation:
  - title: Custom Section
    icon: ⚡
    badge: NEW
    children:
      - title: Sub Page With Icon
        source: page-a.md
        icon: 🚀
      - title: Plain Sub Page
        source: page-b.md
`,
      'content/index.md': `# Home`,
      'content/page-a.md': `---
title: Sub Page With Icon
---
# Page A`,
      'content/page-b.md': `---
title: Plain Sub Page
---
# Page B`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles: filesWithIcons,
    });

    const docsSite = generateStaticSite(result.manifest, { theme: 'docs' });
    const docsIndex = docsSite.files.find((f) => f.path === 'index.html')?.content as string;
    expect(docsIndex).toContain('⚡');
    expect(docsIndex).toContain('NEW');
    expect(docsIndex).toContain('🚀');
    expect(docsIndex).toContain('Plain Sub Page');
    // Ensure no fallback folder or file emojis are injected
    expect(docsIndex).not.toContain('📁');
    expect(docsIndex).not.toContain('📄');

    const hyperbookSite = generateStaticSite(result.manifest, { theme: 'hyperbook' });
    const hyperIndex = hyperbookSite.files.find((f) => f.path === 'index.html')?.content as string;
    expect(hyperIndex).toContain('⚡');
    expect(hyperIndex).toContain('🚀');
    expect(hyperIndex).not.toContain('📁');
    expect(hyperIndex).not.toContain('📄');
  });
});
