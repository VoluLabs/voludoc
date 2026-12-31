import { describe, expect, it, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { compileContent } from '../../src/core/compiler.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import { exportStaticSiteCli } from '../../src/generator/export-cli.js';
import { highlightCode } from '../../src/generator/syntax-highlight.js';
import { renderMarkdownToHtml } from '../../src/generator/markdown-to-html.js';
import { startDevServer } from '../../src/cli/serve.js';

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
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
      // Ignore cleanup errors
    }
  }
});

describe('Core Engine Production Readiness', () => {
  describe('1. On-Disk Assets, Custom Layouts/CSS, and Config-Driven Theme', () => {
    it('loads on-disk custom CSS, layouts, .voludoc components, copies binary assets, and honors config.yaml theme', async () => {
      const srcDir = makeTempDir('voludoc-src-');
      const outDir = makeTempDir('voludoc-out-');

      // config.yaml specifies theme: workspace and siteUrl
      fs.writeFileSync(
        path.join(srcDir, 'config.yaml'),
        [
          'title: On-Disk Engine Test',
          'description: Verifying physical disk export',
          'theme: workspace',
          'siteUrl: https://docs.voludoc.test',
        ].join('\n'),
        'utf-8'
      );

      // Home page referencing custom component + binary image
      fs.writeFileSync(
        path.join(srcDir, 'index.md'),
        [
          '---',
          'title: Welcome Home',
          '---',
          '# Welcome Home',
          '',
          '{{> badge text="Production" }}',
          '',
          '![Hero Diagram](assets/diagram.png)',
        ].join('\n'),
        'utf-8'
      );

      // Custom CSS file on disk
      fs.writeFileSync(
        path.join(srcDir, 'custom.css'),
        '.custom-disk-marker { color: #ff00aa; }\n',
        'utf-8'
      );

      // Custom component inside .voludoc/components/
      fs.mkdirSync(path.join(srcDir, '.voludoc', 'components'), { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, '.voludoc', 'components', 'badge.html'),
        '<span class="disk-badge">{{text}}</span>',
        'utf-8'
      );

      // Binary PNG asset + favicon.svg
      fs.mkdirSync(path.join(srcDir, 'assets'), { recursive: true });
      const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      fs.writeFileSync(path.join(srcDir, 'assets', 'diagram.png'), pngBytes);
      fs.writeFileSync(
        path.join(srcDir, 'favicon.svg'),
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8"/></svg>',
        'utf-8'
      );

      // Export WITHOUT passing options.theme -> must pick up `workspace` from config.yaml
      const result = await exportStaticSiteCli(srcDir, { outputDir: outDir });
      expect(result.stats.themeUsed.toLowerCase()).toContain('workspace');

      // Check HTML output
      const indexHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf-8');
      expect(indexHtml).toContain('.custom-disk-marker { color: #ff00aa; }');
      expect(indexHtml).toContain('<span class="disk-badge">Production</span>');
      expect(indexHtml).toContain('<link rel="canonical" href="https://docs.voludoc.test/" />');
      expect(indexHtml).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');

      // Check binary asset copied verbatim
      const copiedPngPath = path.join(outDir, 'assets', 'diagram.png');
      expect(fs.existsSync(copiedPngPath)).toBe(true);
      expect(fs.readFileSync(copiedPngPath).equals(pngBytes)).toBe(true);

      // Check static hosting & SEO artifacts written to disk
      expect(fs.existsSync(path.join(outDir, '.nojekyll'))).toBe(true);
      expect(fs.existsSync(path.join(outDir, 'sitemap.xml'))).toBe(true);
      expect(fs.existsSync(path.join(outDir, 'robots.txt'))).toBe(true);
      expect(fs.existsSync(path.join(outDir, '404.html'))).toBe(true);

      // CLI theme override still wins over config.yaml
      const outDir2 = makeTempDir('voludoc-out-override-');
      const overrideResult = await exportStaticSiteCli(srcDir, {
        outputDir: outDir2,
        theme: 'developer',
      });
      expect(overrideResult.stats.themeUsed.toLowerCase()).toContain('developer');
    });
  });

  describe('2. Production SEO & Static Hosting Outputs', () => {
    it('emits sitemap.xml (with hreflang), robots.txt, .nojekyll, 404.html, and rss.xml for posts', async () => {
      const compiled = await compileContent({
        contentDir: 'content',
        virtualFiles: {
          'content/config.yaml': [
            'title: Global Engineering Blog',
            'description: Deep dives and multilingual guides',
            'siteUrl: https://blog.voludoc.io',
            'defaultLocale: en',
            'locales:',
            '  en:',
            '    label: English',
            '  vi:',
            '    label: Tiếng Việt',
          ].join('\n'),
          'content/index.md': '---\ntitle: Home\n---\n# Home',
          'content/vi/index.md': '---\ntitle: Trang chủ\n---\n# Trang chủ',
          'content/posts/release-v2.md': [
            '---',
            'kind: post',
            'title: Launching VoluDoc v2',
            'description: Fast zero-config static publishing.',
            'publishedAt: 2026-09-15',
            'tags: [release, engine]',
            '---',
            '# Launching VoluDoc v2',
          ].join('\n'),
          'content/draft.md': '---\ntitle: Hidden Draft\nhidden: true\n---\n# Secret',
        },
      });

      const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
      const byPath = new Map(site.files.map((f) => [f.path, String(f.content)]));

      // .nojekyll
      expect(byPath.has('.nojekyll')).toBe(true);

      // sitemap.xml with multilingual hreflang & excluding hidden pages
      const sitemap = byPath.get('sitemap.xml')!;
      expect(sitemap).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
      expect(sitemap).toContain('<loc>https://blog.voludoc.io/</loc>');
      expect(sitemap).toContain('<loc>https://blog.voludoc.io/vi/index.html</loc>');
      expect(sitemap).toContain('<xhtml:link rel="alternate" hreflang="vi" href="https://blog.voludoc.io/vi/index.html" />');
      expect(sitemap).not.toContain('draft.html');

      // robots.txt
      const robots = byPath.get('robots.txt')!;
      expect(robots).toContain('User-agent: *');
      expect(robots).toContain('Sitemap: https://blog.voludoc.io/sitemap.xml');

      // rss.xml
      const rss = byPath.get('rss.xml')!;
      expect(rss).toContain('<rss version="2.0"');
      expect(rss).toContain('<title>Launching VoluDoc v2</title>');
      expect(rss).toContain('<category>release</category>');

      // RSS discovery link in HTML head
      const indexHtml = byPath.get('index.html')!;
      expect(indexHtml).toContain('type="application/rss+xml"');

      // 404.html fallback
      const notFoundHtml = byPath.get('404.html')!;
      expect(notFoundHtml).toContain('404');
      expect(notFoundHtml).toContain('voludoc-404-card');
    });

    it('respects user-authored 404.md and omits rss.xml when no posts exist', async () => {
      const compiled = await compileContent({
        contentDir: 'content',
        virtualFiles: {
          'content/index.md': '---\ntitle: Docs Home\n---\n# Docs',
          'content/404.md': '---\ntitle: Custom Lost Page\n---\n# Custom 404 Message',
        },
      });

      const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
      const byPath = new Map(site.files.map((f) => [f.path, String(f.content)]));

      expect(byPath.has('rss.xml')).toBe(false);
      expect(byPath.get('404.html')).toContain('Custom 404 Message');
      expect(byPath.get('404.html')).not.toContain('voludoc-404-card');
    });
  });

  describe('3. Built-in Zero-Dependency Syntax Highlighting', () => {
    it('highlights TypeScript, JSON, YAML, Bash, and HTML safely while escaping raw HTML', () => {
      const tsHtml = highlightCode('const x: number = 42; // answer\nconsole.log("hi");', 'ts');
      expect(tsHtml).toContain('<span class="hl-kw">const</span>');
      expect(tsHtml).toContain('<span class="hl-num">42</span>');
      expect(tsHtml).toContain('<span class="hl-com">// answer</span>');
      expect(tsHtml).toContain('<span class="hl-fn">log</span>');
      expect(tsHtml).toContain('<span class="hl-str">&quot;hi&quot;</span>');

      const jsonHtml = highlightCode('{ "theme": "docs", "enabled": true }', 'json');
      expect(jsonHtml).toContain('<span class="hl-prop">&quot;theme&quot;</span>');
      expect(jsonHtml).toContain('<span class="hl-str">&quot;docs&quot;</span>');
      expect(jsonHtml).toContain('<span class="hl-kw">true</span>');

      const yamlHtml = highlightCode('theme: workspace\n# comment\nport: 3000', 'yaml');
      expect(yamlHtml).toContain('<span class="hl-prop">theme</span>');
      expect(yamlHtml).toContain('<span class="hl-com"># comment</span>');
      expect(yamlHtml).toContain('<span class="hl-num">3000</span>');

      // XSS safety check inside HTML & JS code blocks
      const xssHtml = highlightCode('<script>alert("xss")</script>', 'html');
      expect(xssHtml).not.toContain('<script>');
      expect(xssHtml).toContain('&lt;script');

      // Markdown fenced code block integration
      const mdHtml = renderMarkdownToHtml('```bash\nnpx voludoc export ./docs --theme docs\n```');
      expect(mdHtml).toContain('<pre><code class="language-bash">');
      expect(mdHtml).toContain('<span class="hl-kw">npx</span>');
      expect(mdHtml).toContain('<span class="hl-kw">voludoc</span>');
    });
  });

  describe('4. Dev Server Live Auto-Reload & Security', () => {
    it('injects EventSource live-reload script, exposes /__voludoc_reload SSE stream, and honors config theme', async () => {
      const srcDir = makeTempDir('voludoc-serve-');
      fs.writeFileSync(
        path.join(srcDir, 'config.yaml'),
        'title: Live Dev Test\ntheme: developer\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(srcDir, 'index.md'),
        '---\ntitle: Dev Home\n---\n# Live Dev Server Works',
        'utf-8'
      );

      const server = await startDevServer(srcDir, {
        port: 0,
        host: '127.0.0.1',
      });

      try {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        expect(port).toBeGreaterThan(0);

        // 1. HTML page has live reload script injected & uses Developer theme from config.yaml
        const homeRes = await fetch(`http://127.0.0.1:${port}/`);
        expect(homeRes.status).toBe(200);
        const homeHtml = await homeRes.text();
        expect(homeHtml).toContain('Live Dev Server Works');
        expect(homeHtml).toContain("new EventSource('/__voludoc_reload')");
        expect(homeHtml).toContain('dev-layout');

        // 2. SSE endpoint responds with text/event-stream and initial comment
        const sseResult = await new Promise<{ status: number; contentType: string; chunk: string }>((resolve, reject) => {
          const req = http.get(`http://127.0.0.1:${port}/__voludoc_reload`, (res) => {
            res.once('data', (chunk: Buffer) => {
              const out = {
                status: res.statusCode || 0,
                contentType: String(res.headers['content-type'] || ''),
                chunk: chunk.toString('utf-8'),
              };
              req.destroy();
              resolve(out);
            });
          });
          req.on('error', reject);
        });
        expect(sseResult.status).toBe(200);
        expect(sseResult.contentType).toContain('text/event-stream');
        expect(sseResult.chunk).toContain(': connected');

        // 3. Missing route serves themed 404.html with 404 status
        const missingRes = await fetch(`http://127.0.0.1:${port}/does-not-exist`);
        expect(missingRes.status).toBe(404);
        const missingHtml = await missingRes.text();
        expect(missingHtml).toContain('404');
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    });
  });
});
