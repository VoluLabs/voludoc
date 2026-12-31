import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { initProject, initThemeFolder } from '../../src/cli/init.js';
import { startDevServer } from '../../src/cli/serve.js';
import { compileContent } from '../../src/core/compiler.js';
import { loadThemeFromFolder } from '../../src/generator/themes/folder-loader.js';
import { hasMathSyntax, renderMarkdownToHtml } from '../../src/generator/markdown-to-html.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import { getBaseClientBundle } from '../../src/generator/themes/base/scripts.js';

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // ignore cleanup race on temp dirs
    }
  }
});

describe('VoluDoc Platform Upgrades', () => {
  describe('1. CLI Project Templates & Astro-Style Theme Folder Scaffolding', () => {
    it.each(['landing', 'magazine', 'changelog'] as const)(
      'scaffolds a valid "%s" starter project that compiles without errors',
      async (template) => {
        const dir = createTempDir(`voludoc-init-${template}-`);
        initProject(dir, { template, title: `Test ${template} Site` });

        expect(fs.existsSync(path.join(dir, 'config.yaml'))).toBe(true);
        expect(fs.existsSync(path.join(dir, 'index.md'))).toBe(true);

        const compiled = await compileContent({ contentDir: dir });
        const errors = compiled.diagnostics.filter((d) => d.level === 'error');
        expect(errors).toEqual([]);
        expect(compiled.manifest.content.length).toBeGreaterThanOrEqual(2);
      }
    );

    it('scaffolds an Astro-style multi-file theme folder that loads and renders cleanly', async () => {
      const themeDir = createTempDir('voludoc-theme-scaffold-');
      initThemeFolder(themeDir, {
        id: 'acme-custom',
        name: 'Acme Custom Theme',
        category: 'docs',
        author: 'Acme Studio',
      });

      expect(fs.existsSync(path.join(themeDir, 'theme.yaml'))).toBe(true);
      expect(fs.existsSync(path.join(themeDir, 'layouts', 'default.html'))).toBe(true);
      expect(fs.existsSync(path.join(themeDir, 'layouts', 'home.html'))).toBe(true);
      expect(fs.existsSync(path.join(themeDir, 'components', 'Header.html'))).toBe(true);
      expect(fs.existsSync(path.join(themeDir, 'components', 'Footer.html'))).toBe(true);
      expect(fs.existsSync(path.join(themeDir, 'styles', '01-base.css'))).toBe(true);
      expect(fs.existsSync(path.join(themeDir, 'scripts', 'main.js'))).toBe(true);

      const loadedTheme = loadThemeFromFolder(themeDir);
      expect(loadedTheme).not.toBeNull();
      expect(loadedTheme!.meta.id).toBe('acme-custom');
      expect(loadedTheme!.meta.name).toBe('Acme Custom Theme');

      const compiled = await compileContent({
        contentDir: '/virtual',
        virtualFiles: {
          'config.yaml': 'title: Acme Docs\ndescription: Custom theme test\n',
          'index.md': '# Hello Acme\n\nWelcome to our scaffolded theme.\n',
        },
      });
      const site = generateStaticSite(compiled.manifest, { customTheme: loadedTheme! });
      const indexHtml = String(site.files.find((f) => f.path === 'index.html')?.content || '');
      expect(indexHtml).toContain('Hello Acme');
      expect(indexHtml).toContain('vt-header');
      expect(indexHtml).toContain('vt-footer');
    });
  });

  describe('2. Live Theme-Folder Reload in voludoc serve', () => {
    it('watches an external local theme folder and reloads changes without restarting', async () => {
      const contentDir = createTempDir('voludoc-serve-content-');
      const themeDir = createTempDir('voludoc-serve-theme-');

      fs.writeFileSync(path.join(contentDir, 'config.yaml'), 'title: Live Theme Test\n', 'utf-8');
      fs.writeFileSync(path.join(contentDir, 'index.md'), '# Home\n\nLive reload body.\n', 'utf-8');
      initThemeFolder(themeDir, { id: 'live-theme', name: 'Live Theme' });

      const server = await startDevServer(contentDir, {
        port: 0,
        host: '127.0.0.1',
        theme: themeDir,
      });

      try {
        const addr = server.address() as AddressInfo;
        const baseUrl = `http://127.0.0.1:${addr.port}`;

        const initialRes = await fetch(`${baseUrl}/`);
        expect(initialRes.status).toBe(200);
        const initialHtml = await initialRes.text();
        expect(initialHtml).toContain('Live Theme Test');
        expect(initialHtml).not.toContain('LIVE_THEME_RELOAD_MARKER');

        // Edit external theme component on disk
        const headerPath = path.join(themeDir, 'components', 'Header.html');
        const originalHeader = fs.readFileSync(headerPath, 'utf-8');
        fs.writeFileSync(
          headerPath,
          originalHeader.replace('</header>', '<span data-marker="LIVE_THEME_RELOAD_MARKER">Updated</span></header>'),
          'utf-8'
        );

        // Poll until debounced watcher rebuilds in-memory site
        let updatedHtml = '';
        const deadline = Date.now() + 3000;
        while (Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 120));
          const res = await fetch(`${baseUrl}/`);
          updatedHtml = await res.text();
          if (updatedHtml.includes('LIVE_THEME_RELOAD_MARKER')) break;
        }

        expect(updatedHtml).toContain('LIVE_THEME_RELOAD_MARKER');
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    });
  });

  describe('3. Markdown Code Block Tabs & Lazy KaTeX Math', () => {
    it('renders :::tabs and :::code-group blocks with accessible tabs and client script support', () => {
      const md = [
        ':::tabs',
        '```bash [npm]',
        'npm install voludoc',
        '```',
        '```bash [pnpm]',
        'pnpm add voludoc',
        '```',
        '```bash title="yarn"',
        'yarn add voludoc',
        '```',
        ':::',
      ].join('\n');

      const html = renderMarkdownToHtml(md);
      expect(html).toContain('class="voludoc-code-tabs"');
      expect(html).toContain('role="tablist"');
      expect(html).toContain('role="tab"');
      expect(html).toContain('role="tabpanel"');
      expect(html).toContain('data-tab-label="npm"');
      expect(html).toContain('data-tab-label="pnpm"');
      expect(html).toContain('data-tab-label="yarn"');
      const plainText = html.replace(/<[^>]+>/g, '');
      expect(plainText).toContain('npm install voludoc');
      expect(plainText).toContain('pnpm add voludoc');
      expect(plainText).toContain('yarn add voludoc');

      const bundle = getBaseClientBundle();
      expect(bundle).toContain('initCodeTabs');
    });

    it('renders inline and display math safely while ignoring currency values and lazy-loading KaTeX', async () => {
      const mathMd = [
        '# Equations',
        '',
        'Inline formula: $a_i + b^2 = c_n$.',
        '',
        '$$',
        '\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}',
        '$$',
      ].join('\n');

      const plainMd = '# Pricing\n\nPlans start at $5 per month and scale to $10 per seat.\n';

      expect(hasMathSyntax(mathMd)).toBe(true);
      expect(hasMathSyntax(plainMd)).toBe(false);

      const mathHtml = renderMarkdownToHtml(mathMd);
      expect(mathHtml).toContain('class="voludoc-math-inline"');
      expect(mathHtml).toContain('class="voludoc-math-block"');
      // Underscores and carets inside math must NOT become <em> or <sup>
      expect(mathHtml).not.toContain('<em>');
      expect(mathHtml).not.toContain('<sup>');

      const plainHtml = renderMarkdownToHtml(plainMd);
      expect(plainHtml).not.toContain('voludoc-math-inline');
      expect(plainHtml).toContain('$5 per month and scale to $10');

      const compiled = await compileContent({
        contentDir: '/virtual',
        virtualFiles: {
          'config.yaml': 'title: Math Docs\n',
          'index.md': plainMd,
          'math.md': mathMd,
        },
      });
      const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
      const indexHtml = String(site.files.find((f) => f.path === 'index.html')?.content || '');
      const mathPageHtml = String(site.files.find((f) => f.path === 'math.html')?.content || '');

      expect(mathPageHtml).toContain('katex.min.css');
      expect(mathPageHtml).toContain('auto-render.min.js');
      expect(indexHtml).not.toContain('katex.min.css');
    });
  });

  describe('4. Clean URLs & Auto Tag Archive Pages', () => {
    it('emits folder-style clean URLs across HTML paths, links, canonical tags, and sitemap', async () => {
      const compiled = await compileContent({
        contentDir: '/virtual',
        virtualFiles: {
          'config.yaml': [
            'title: Clean Docs',
            'siteUrl: https://clean.voludoc.dev',
            'cleanUrls: true',
          ].join('\n'),
          'index.md': '# Home\n\nWelcome.\n',
          'guides/install.md': '---\ntitle: Install\ntags: [getting-started, cli]\n---\n\n# Install\n\nRun install.\n',
        },
      });

      const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
      const byPath = new Map(site.files.map((f) => [f.path, String(f.content)]));

      expect(byPath.has('index.html')).toBe(true);
      expect(byPath.has('guides/install/index.html')).toBe(true);
      expect(byPath.has('guides/install.html')).toBe(false);

      const installHtml = byPath.get('guides/install/index.html')!;
      expect(installHtml).toContain('<meta name="voludoc-clean-urls" content="true" />');
      expect(installHtml).toContain('<link rel="canonical" href="https://clean.voludoc.dev/guides/install/" />');
      expect(installHtml).toContain('href="/guides/install/"');

      // Auto tag archive pages in cleanUrls mode
      expect(byPath.has('tags/index.html')).toBe(true);
      expect(byPath.has('tags/getting-started/index.html')).toBe(true);
      expect(byPath.has('tags/cli/index.html')).toBe(true);

      const tagsIndexHtml = byPath.get('tags/index.html')!;
      expect(tagsIndexHtml).toContain('#getting-started');
      expect(tagsIndexHtml).toContain('href="/tags/getting-started/"');

      const cliTagHtml = byPath.get('tags/cli/index.html')!;
      expect(cliTagHtml).toContain('Install');
      expect(cliTagHtml).toContain('href="/guides/install/"');

      const sitemap = byPath.get('sitemap.xml')!;
      expect(sitemap).toContain('<loc>https://clean.voludoc.dev/guides/install/</loc>');
      expect(sitemap).toContain('<loc>https://clean.voludoc.dev/tags/</loc>');
      expect(sitemap).toContain('<loc>https://clean.voludoc.dev/tags/cli/</loc>');
    });

    it('generates standard .html tag pages by default and never overwrites user-authored tags.md', async () => {
      const compiled = await compileContent({
        contentDir: '/virtual',
        virtualFiles: {
          'config.yaml': 'title: Tagged Site\n',
          'index.md': '# Home\n',
          'tags.md': '# Custom Tags Directory\n\nHandcrafted page.\n',
          'posts/launch.md': '---\nkind: post\ntitle: Launch Day\npublishedAt: 2026-04-01\ntags: [Release Notes]\n---\n\nWe launched.\n',
        },
      });

      const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
      const byPath = new Map(site.files.map((f) => [f.path, String(f.content)]));

      // User's tags.md is preserved
      expect(byPath.get('tags.html')).toContain('Custom Tags Directory');
      // Per-tag archive page is still generated
      expect(byPath.has('tags/release-notes.html')).toBe(true);
      expect(byPath.get('tags/release-notes.html')).toContain('Launch Day');
    });
  });

  describe('5. Social Share Cards (og:image / Twitter) & llms.txt', () => {
    it('emits og:image, twitter:card meta tags with frontmatter override and auto-generates llms.txt', async () => {
      const compiled = await compileContent({
        contentDir: '/virtual',
        virtualFiles: {
          'config.yaml': [
            'title: VoluDoc Hub',
            'description: Markdown publishing engine.',
            'siteUrl: https://voludoc.dev',
            'ogImage: assets/social-default.png',
          ].join('\n'),
          'index.md': '---\ntitle: Home\ndescription: Start publishing fast.\n---\n\n# Home\n',
          'posts/release.md': [
            '---',
            'kind: post',
            'title: Release 2.0',
            'description: Major theme upgrade.',
            'publishedAt: 2026-04-05',
            'ogImage: https://cdn.voludoc.dev/release-2.png',
            'tags: [releases]',
            '---',
            '',
            '# Release 2.0',
          ].join('\n'),
        },
      });

      const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
      const byPath = new Map(site.files.map((f) => [f.path, String(f.content)]));

      const indexHtml = byPath.get('index.html')!;
      expect(indexHtml).toContain('<meta property="og:site_name" content="VoluDoc Hub" />');
      expect(indexHtml).toContain('<meta property="og:image" content="https://voludoc.dev/assets/social-default.png" />');
      expect(indexHtml).toContain('<meta name="twitter:card" content="summary_large_image" />');
      expect(indexHtml).toContain('<meta name="twitter:image" content="https://voludoc.dev/assets/social-default.png" />');

      const postHtml = byPath.get('posts/release.html')!;
      expect(postHtml).toContain('<meta property="og:type" content="article" />');
      expect(postHtml).toContain('<meta property="og:image" content="https://cdn.voludoc.dev/release-2.png" />');
      expect(postHtml).toContain('<meta name="twitter:image" content="https://cdn.voludoc.dev/release-2.png" />');

      // Auto-generated llms.txt
      const llmsTxt = byPath.get('llms.txt');
      expect(llmsTxt).toBeDefined();
      expect(llmsTxt).toContain('# VoluDoc Hub');
      expect(llmsTxt).toContain('> Markdown publishing engine.');
      expect(llmsTxt).toContain('## Pages');
      expect(llmsTxt).toContain('- [Home](https://voludoc.dev/): Start publishing fast.');
      expect(llmsTxt).toContain('## Posts');
      expect(llmsTxt).toContain('- [Release 2.0](https://voludoc.dev/posts/release.html): Major theme upgrade.');
      expect(llmsTxt).toContain('## Tags');
    });

    it('falls back to twitter:card="summary" when no ogImage is configured and respects generateLlmsTxt: false', async () => {
      const compiled = await compileContent({
        contentDir: '/virtual',
        virtualFiles: {
          'config.yaml': 'title: Plain Site\ngenerateLlmsTxt: false\n',
          'index.md': '# Plain\n',
        },
      });

      const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
      const byPath = new Map(site.files.map((f) => [f.path, String(f.content)]));
      const indexHtml = byPath.get('index.html')!;

      expect(indexHtml).toContain('<meta name="twitter:card" content="summary" />');
      expect(indexHtml).not.toContain('property="og:image"');
      expect(byPath.has('llms.txt')).toBe(false);
    });
  });
});
