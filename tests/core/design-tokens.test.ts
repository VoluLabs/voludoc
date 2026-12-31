import { describe, it, expect } from 'vitest';
import {
  normalizeVoluTokenName,
  sanitizeCssTokenValue,
  compileThemeTokensCss,
  buildUserTokenOverridesCss,
  compileContent,
  generateStaticSite,
  defineTheme,
} from '../../src/index.js';
import { magazineTheme, changelogTheme } from '../../packages/voludoc-themes/src/index.js';

describe('VoluDoc --volu-* Design Token Contract', () => {
  it('normalizes canonical, camelCase, and kebab-case token names and sanitizes unsafe CSS values', () => {
    expect(normalizeVoluTokenName('accent')).toBe('--volu-accent');
    expect(normalizeVoluTokenName('fontSans')).toBe('--volu-font-sans');
    expect(normalizeVoluTokenName('text-muted')).toBe('--volu-text-muted');
    expect(normalizeVoluTokenName('--volu-radius')).toBe('--volu-radius');
    expect(normalizeVoluTokenName('bad token!')).toBeNull();

    expect(sanitizeCssTokenValue('#e11d48')).toBe('#e11d48');
    expect(sanitizeCssTokenValue("'Inter', sans-serif")).toBe("'Inter', sans-serif");
    expect(sanitizeCssTokenValue('red; } body { display:none')).toBeNull();
    expect(sanitizeCssTokenValue('</style><script>alert(1)</script>')).toBeNull();
    expect(sanitizeCssTokenValue('url(javascript:alert(1))')).toBeNull();
  });

  it('compiles theme tokens (light + dark) in defineTheme() and @volulabs/voludoc-themes', () => {
    const css = compileThemeTokensCss({
      bg: '#faf9f6',
      accent: '#b45309',
      dark: {
        bg: '#111111',
        accent: '#f59e0b',
      },
    });
    expect(css).toContain(':root, [data-theme="light"]');
    expect(css).toContain('--volu-bg: #faf9f6;');
    expect(css).toContain('--volu-accent: #b45309;');
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('--volu-bg: #111111;');
    expect(css).toContain('--volu-accent: #f59e0b;');

    const mag = defineTheme(magazineTheme);
    const magCss = mag.renderStyles();
    expect(magCss).toContain('--volu-bg: #faf9f6;');
    expect(magCss).toContain('background: var(--volu-bg);');
    expect(magCss).not.toContain('--mag-bg');

    const cl = defineTheme(changelogTheme);
    const clCss = cl.renderStyles();
    expect(clCss).toContain('--volu-accent: #0f766e;');
    expect(clCss).toContain('background: var(--volu-accent);');
    expect(clCss).not.toContain('--cl-accent');
  });

  it('applies config.yaml themeConfig.tokens across built-in themes and external themes seamlessly', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': [
          'title: Writer First Site',
          'theme: docs',
          'themeConfig:',
          '  tokens:',
          '    accent: "#e11d48"',
          '    fontSans: "\'Inter\', sans-serif"',
          '    radius: "12px"',
          '    dark:',
          '      accent: "#fb7185"',
        ].join('\n'),
        'content/index.md': '---\ntitle: Hello\n---\nJust writing Markdown.',
      },
    });

    // 1. Built-in docs theme receives --volu-* AND bridged --accent/--font-sans overrides
    const docsSite = generateStaticSite(compiled.manifest, { theme: 'docs' });
    const docsIndex = String(docsSite.files.find((f) => f.path === 'index.html')?.content || '');
    const docs404 = String(docsSite.files.find((f) => f.path === '404.html')?.content || '');

    expect(docsIndex).toContain('<style id="voludoc-design-tokens">');
    expect(docsIndex).toContain('--volu-accent: #e11d48;');
    expect(docsIndex).toContain('--accent: #e11d48;');
    expect(docsIndex).toContain('--volu-font-sans: \'Inter\', sans-serif;');
    expect(docsIndex).toContain('html[data-theme="dark"]');
    expect(docsIndex).toContain('--volu-accent: #fb7185;');
    // Token override style must appear right before </head> (after theme's own <style>)
    expect(docsIndex.indexOf('id="voludoc-design-tokens"')).toBeGreaterThan(docsIndex.indexOf('<style>'));
    expect(docsIndex).toContain('color: var(--code-text, var(--volu-code-text, #0f172a));');
    expect(docsIndex).toContain('--volu-code-text: #0f172a;');
    expect(docsIndex).toContain('--volu-code-text: #f8fafc;');
    expect(docs404).toContain('<style id="voludoc-design-tokens">');

    // 2. Switching to @volulabs/voludoc-themes magazine keeps the exact same brand tokens
    const magSite = generateStaticSite(compiled.manifest, { customTheme: defineTheme(magazineTheme) });
    const magIndex = String(magSite.files.find((f) => f.path === 'index.html')?.content || '');
    expect(magIndex).toContain('<style id="voludoc-design-tokens">');
    expect(magIndex).toContain('--volu-accent: #e11d48;');
    expect(magIndex).toContain('--volu-radius: 12px;');
  });

  it('supports shorthand top-level token keys on themeConfig and ignores non-token settings', () => {
    const css = buildUserTokenOverridesCss({
      accent: '#7c3aed',
      radius: '6px',
      kicker: 'Engineering Journal',
      labels: { home: 'Home' },
    });

    expect(css).toContain('--volu-accent: #7c3aed;');
    expect(css).toContain('--volu-radius: 6px;');
    expect(css).not.toContain('kicker');
    expect(css).not.toContain('Engineering Journal');
  });
});
