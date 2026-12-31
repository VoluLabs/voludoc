import { describe, it, expect } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import { buildUserTokenOverridesCss } from '../../src/generator/design-tokens.js';
import { generateDeployPreset } from '../../src/generator/deploy-presets.js';

describe('Authoring, Publishing & Style Override Upgrades', () => {
  it('auto-derives accent hover/soft/glow and emits structural rules for font, radius, width, size, and bg', () => {
    const css = buildUserTokenOverridesCss({
      tokens: {
        accent: '#e11d48',
        bg: '#faf8f4',
        fontSans: "'Lora', Georgia, serif",
        radius: '16px',
        contentWidth: '920px',
        fontSize: '18px',
      },
    });

    expect(css).toContain('--volu-accent: #e11d48;');
    expect(css).toContain('--accent: #e11d48;');
    expect(css).toContain('--accent-hover: color-mix(in srgb, #e11d48');
    expect(css).toContain('--accent-light: color-mix(in srgb, #e11d48');
    expect(css).toContain('--accent-glow: color-mix(in srgb, #e11d48');
    expect(css).toContain('font-family: var(--volu-font-sans) !important;');
    expect(css).toContain('border-radius: var(--volu-radius) !important;');
    expect(css).toContain('max-width: var(--volu-content-width) !important;');
    expect(css).toContain('font-size: var(--volu-font-size) !important;');
    expect(css).toContain('background-color: var(--volu-bg);');
  });

  it('loads custom Google Fonts automatically when specified in themeConfig.tokens.fontSans', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': `title: Typography Test
theme: docs
themeConfig:
  tokens:
    accent: "#059669"
    fontSans: "'Lora', Georgia, serif"
`,
        'content/index.md': `# Hello\n\nBody text.`,
      },
    });

    const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
    const html = site.files.find((f) => f.path === 'index.html')?.content as string;
    expect(html).toContain('family=Lora:');
    expect(html).toContain('--accent-light: color-mix(in srgb, #059669');
  });

  it('expands reusable Markdown includes, skips fenced code blocks, excludes partials, and guards cycles', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': `title: Includes Test\n`,
        'content/_partials/install.md': `## Shared Install\n\nRun \`npm install voludoc\`.`,
        'content/_partials/loop-a.md': `<!-- @include: ./loop-b.md -->`,
        'content/_partials/loop-b.md': `<!-- @include: ./loop-a.md -->`,
        'content/index.md': `# Welcome

<!-- @include: ./_partials/install.md -->

\`\`\`markdown
<!-- @include: ./_partials/not-expanded.md -->
\`\`\`

<!-- @include: ./_partials/missing.md -->
`,
        'content/cyclic.md': `# Cyclic\n\n<!-- @include: ./_partials/loop-a.md -->`,
      },
    });

    // Partials must NOT be emitted as standalone pages
    expect(compiled.manifest.content.some((c) => c.relativePath.includes('_partials'))).toBe(false);

    const indexDoc = compiled.manifest.content.find((c) => c.relativePath === 'index.md')!;
    expect(indexDoc.content).toContain('## Shared Install');
    expect(indexDoc.content).toContain('npm install voludoc');
    // Code-fenced include example stays literal
    expect(indexDoc.content).toContain('<!-- @include: ./_partials/not-expanded.md -->');
    // TOC picks up heading from included partial (nested under H1 Welcome)!
    expect(JSON.stringify(indexDoc.toc)).toContain('Shared Install');

    // Diagnostics capture missing include & circular include
    expect(compiled.diagnostics.some((d) => d.rule === 'include-not-found')).toBe(true);
    expect(compiled.diagnostics.some((d) => d.rule === 'include-cycle')).toBe(true);
  });

  it('generates static redirect pages from frontmatter redirect_from and config.yaml redirects', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': `title: Redirects Test
baseUrl: /docs/
cleanUrls: true
redirects:
  /legacy-home: /
  /v1/old.html: /guides/new
`,
        'content/index.md': `# Home\n\nWelcome.`,
        'content/guides/new.md': `---
title: New Guide
redirect_from:
  - /old-guide
  - /guides/deprecated
---
# New Guide
`,
      },
    });

    const site = generateStaticSite(compiled.manifest, {
      theme: 'docs',
      baseUrl: '/docs/',
      cleanUrls: true,
    });

    const oldGuide = site.files.find((f) => f.path === 'old-guide/index.html')?.content as string;
    expect(oldGuide).toBeTruthy();
    expect(oldGuide).toContain('http-equiv="refresh" content="0; url=/docs/guides/new/"');
    expect(oldGuide).toContain('window.location.replace("/docs/guides/new/")');

    const legacyHome = site.files.find((f) => f.path === 'legacy-home/index.html')?.content as string;
    expect(legacyHome).toContain('url=/docs/');

    const v1Old = site.files.find((f) => f.path === 'v1/old.html')?.content as string;
    expect(v1Old).toContain('url=/docs/guides/new/');
  });

  it('injects a dismissible site-wide announcement banner across themes', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': `title: Banner Test
announcement:
  id: v2-launch
  text: "VoluDoc 2.0 is out!"
  linkText: "Read notes"
  linkHref: "/changelog.html"
  tone: accent
  dismissible: true
`,
        'content/index.md': `# Home\n\nContent.`,
      },
    });

    const site = generateStaticSite(compiled.manifest, { theme: 'hyperbook' });
    const html = site.files.find((f) => f.path === 'index.html')?.content as string;
    expect(html).toContain('class="voludoc-announcement"');
    expect(html).toContain('VoluDoc 2.0 is out!');
    expect(html).toContain('Read notes');
    expect(html).toContain('data-voludoc-banner-close');
    expect(html).toContain('voludoc_announcement_v2-launch');
  });

  it('generates multi-host deploy presets for GitHub Pages, Cloudflare Pages, Netlify, and Vercel', () => {
    const gh = generateDeployPreset('github-pages', { cleanUrls: true });
    expect(gh.files[0].path).toBe('.github/workflows/deploy.yml');
    expect(gh.files[0].content).toContain('npx voludoc check');
    expect(gh.files[0].content).toContain('--clean-urls');

    const cf = generateDeployPreset('cloudflare', { redirects: { '/old': '/new' } });
    expect(cf.files.some((f) => f.path === 'wrangler.jsonc')).toBe(true);
    expect(cf.files.some((f) => f.path.endsWith('_redirects'))).toBe(true);

    const netlify = generateDeployPreset('netlify', { redirects: { '/old': '/new' } });
    expect(netlify.files[0].path).toBe('netlify.toml');
    expect(netlify.files[0].content).toContain('[[redirects]]');

    const vercel = generateDeployPreset('vercel', { cleanUrls: true, redirects: { '/old': '/new' } });
    expect(vercel.files[0].path).toBe('vercel.json');
    expect(vercel.files[0].content).toContain('"cleanUrls": true');
    expect(vercel.files[0].content).toContain('"destination": "/new"');
  });
});
