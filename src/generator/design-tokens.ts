/**
 * VoluDoc Design Token Contract (`--volu-*`).
 *
 * Themes in VoluDoc are plug-and-play convenience layers so writers can focus on writing.
 * This module defines the small, standardized `--volu-*` CSS custom property vocabulary
 * shared across built-in themes, `@volulabs/voludoc-themes`, and community themes—so users
 * can customize brand color, typography, surfaces, and radius in `config.yaml` once and
 * switch themes freely without rewriting CSS.
 */

/**
 * Canonical VoluDoc design token names (without the `--volu-` prefix).
 */
export type VoluTokenKey =
  | 'bg'
  | 'surface'
  | 'surface-subtle'
  | 'sidebar-bg'
  | 'text'
  | 'text-secondary'
  | 'text-muted'
  | 'border'
  | 'accent'
  | 'accent-hover'
  | 'accent-soft'
  | 'code-bg'
  | 'code-text'
  | 'font-sans'
  | 'font-mono'
  | 'font-size'
  | 'radius'
  | 'content-width';

/**
 * User/theme-author friendly token map. Accepts canonical kebab-case keys (`text-muted`),
 * camelCase aliases (`textMuted`, `fontSans`), or full CSS variable names (`--volu-accent`).
 * Supports an optional nested `dark` map for dark-mode overrides.
 */
export interface VoluTokenSet {
  bg?: string;
  surface?: string;
  surfaceSubtle?: string;
  'surface-subtle'?: string;
  sidebarBg?: string;
  'sidebar-bg'?: string;
  text?: string;
  textSecondary?: string;
  'text-secondary'?: string;
  textMuted?: string;
  'text-muted'?: string;
  border?: string;
  accent?: string;
  accentHover?: string;
  'accent-hover'?: string;
  accentSoft?: string;
  'accent-soft'?: string;
  codeBg?: string;
  'code-bg'?: string;
  codeText?: string;
  'code-text'?: string;
  fontSans?: string;
  'font-sans'?: string;
  fontMono?: string;
  'font-mono'?: string;
  fontSize?: string;
  'font-size'?: string;
  radius?: string;
  contentWidth?: string;
  'content-width'?: string;
  dark?: Omit<VoluTokenSet, 'dark'>;
  [key: string]: string | Omit<VoluTokenSet, 'dark'> | undefined;
}

/**
 * Default light & dark `--volu-*` token values used as the universal fallback foundation.
 */
export const DEFAULT_VOLU_TOKENS: Record<VoluTokenKey, string> = {
  bg: '#ffffff',
  surface: '#ffffff',
  'surface-subtle': '#f8fafc',
  'sidebar-bg': '#f8fafc',
  text: '#0f172a',
  'text-secondary': '#334155',
  'text-muted': '#64748b',
  border: '#e2e8f0',
  accent: '#2563eb',
  'accent-hover': '#1d4ed8',
  'accent-soft': '#eff6ff',
  'code-bg': '#f1f5f9',
  'code-text': '#0f172a',
  'font-sans': "'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  'font-mono': "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  'font-size': '16px',
  radius: '8px',
  'content-width': '760px',
};

export const DEFAULT_VOLU_DARK_TOKENS: Partial<Record<VoluTokenKey, string>> = {
  bg: '#0b0f17',
  surface: '#111827',
  'surface-subtle': '#161f30',
  'sidebar-bg': '#090d16',
  text: '#f8fafc',
  'text-secondary': '#cbd5e1',
  'text-muted': '#94a3b8',
  border: '#1e293b',
  accent: '#3b82f6',
  'accent-hover': '#60a5fa',
  'accent-soft': '#1e293b',
  'code-bg': '#1e293b',
  'code-text': '#f8fafc',
};

const KEY_ALIASES: Record<string, VoluTokenKey> = {
  bg: 'bg',
  background: 'bg',
  bgpage: 'bg',
  bgprimary: 'bg',
  surface: 'surface',
  bgsurface: 'surface',
  card: 'surface',
  surfacesubtle: 'surface-subtle',
  bgsubtle: 'surface-subtle',
  sidebarbg: 'sidebar-bg',
  bgsidebar: 'sidebar-bg',
  text: 'text',
  ink: 'text',
  textprimary: 'text',
  textmain: 'text',
  textsecondary: 'text-secondary',
  textmuted: 'text-muted',
  muted: 'text-muted',
  border: 'border',
  bordercolor: 'border',
  accent: 'accent',
  primary: 'accent',
  brand: 'accent',
  accenthover: 'accent-hover',
  accentsoft: 'accent-soft',
  accentlight: 'accent-soft',
  codebg: 'code-bg',
  codetext: 'code-text',
  fontsans: 'font-sans',
  font: 'font-sans',
  fontmono: 'font-mono',
  fontcode: 'font-mono',
  fontsize: 'font-size',
  radius: 'radius',
  contentwidth: 'content-width',
  maxwidth: 'content-width',
};

/**
 * Legacy variable aliases used by existing built-in themes so user `config.yaml`
 * `--volu-*` token overrides apply seamlessly across every built-in theme as well.
 */
const LEGACY_TOKEN_BRIDGES: Partial<Record<VoluTokenKey, string[]>> = {
  bg: ['--bg', '--bg-primary', '--bg-page', '--canvas-bg', '--bg-body', '--bg-main'],
  surface: ['--bg-surface', '--bg-card', '--bg-content', '--surface', '--bg-alt'],
  'surface-subtle': ['--bg-subtle', '--bg-aside'],
  'sidebar-bg': ['--bg-sidebar', '--sidebar-bg', '--bg-aside'],
  text: ['--text', '--text-primary', '--text-main'],
  'text-secondary': ['--text-secondary'],
  'text-muted': ['--text-muted', '--text-dim'],
  border: ['--border', '--border-color', '--border-line', '--border-subtle', '--line-dim', '--line-color'],
  accent: ['--accent', '--primary', '--brand', '--tint'],
  'accent-hover': ['--accent-hover', '--primary-hover', '--brand-hover'],
  'accent-soft': ['--accent-light', '--primary-light', '--brand-light', '--tint-light'],
  'code-bg': ['--code-bg'],
  'code-text': ['--code-text'],
  'font-sans': ['--font-sans', '--font-base', '--font-doc', '--font', '--font-heading', '--font-display'],
  'font-mono': ['--font-mono', '--font-code'],
  'font-size': ['--font-size'],
  radius: ['--radius'],
  'content-width': ['--content-width', '--max-width'],
};

/**
 * Normalizes a user- or theme-supplied token key to a canonical `--volu-*` CSS custom property name.
 * Returns null if the key is invalid or empty.
 */
export function normalizeVoluTokenName(rawKey: string): string | null {
  const trimmed = rawKey.trim();
  if (!trimmed) return null;

  // Preserve explicit CSS custom properties (including --volu-* and legacy --accent/--docs-* vars)
  if (trimmed.startsWith('--')) {
    return /^--[a-z0-9-]+$/i.test(trimmed) ? trimmed.toLowerCase() : null;
  }

  // Match camelCase / kebab-case shorthand keys against canonical --volu-* tokens
  const compact = trimmed.replace(/[-_\s]/g, '').toLowerCase();
  const canonical = KEY_ALIASES[compact];
  if (canonical) {
    return `--volu-${canonical}`;
  }

  return null;
}

/**
 * Sanitizes a CSS token value to prevent style-tag breakout or CSS rule injection.
 */
export function sanitizeCssTokenValue(rawValue: unknown): string | null {
  if (typeof rawValue !== 'string' && typeof rawValue !== 'number') return null;
  const val = String(rawValue).trim();
  if (!val || val.length > 300) return null;
  // Disallow style-breaking tokens, braces, semicolons, @-rules, and unsafe URLs
  if (/[{};<>]/.test(val)) return null;
  if (/javascript:|expression\s*\(|@import|behavior\s*:/i.test(val)) return null;
  return val;
}

function collectNormalizedEntries(
  input: Record<string, unknown>,
  includeLegacyBridges: boolean
): Array<[string, string]> {
  const entries = new Map<string, string>();

  for (const [rawKey, rawValue] of Object.entries(input)) {
    if (rawKey === 'dark' || rawKey === 'light' || rawValue === undefined || rawValue === null) {
      continue;
    }
    if (typeof rawValue === 'object') continue;

    const cssVar = normalizeVoluTokenName(rawKey);
    const cssVal = sanitizeCssTokenValue(rawValue);
    if (!cssVar || !cssVal) continue;

    entries.set(cssVar, cssVal);

    if (includeLegacyBridges && cssVar.startsWith('--volu-')) {
      const tokenKey = cssVar.slice('--volu-'.length) as VoluTokenKey;
      const legacyNames = LEGACY_TOKEN_BRIDGES[tokenKey];
      if (legacyNames) {
        for (const legacy of legacyNames) {
          if (!entries.has(legacy)) {
            entries.set(legacy, cssVal);
          }
        }
      }
    }
  }

  return Array.from(entries.entries());
}

/**
 * Generates the universal default `--volu-*` token foundation CSS.
 */
export function getDefaultVoluTokensStyles(): string {
  const lightDecls = Object.entries(DEFAULT_VOLU_TOKENS)
    .map(([k, v]) => `  --volu-${k}: ${v};`)
    .join('\n');
  const darkDecls = Object.entries(DEFAULT_VOLU_DARK_TOKENS)
    .map(([k, v]) => `  --volu-${k}: ${v};`)
    .join('\n');

  return `/* === VoluDoc Design Token Contract (--volu-*) === */
:root, [data-theme="light"] {
${lightDecls}
}

[data-theme="dark"] {
${darkDecls}
}
`;
}

/**
 * Compiles a theme's `tokens` (and optional `variables`) definition into `:root` and `[data-theme="dark"]` CSS.
 */
export function compileThemeTokensCss(
  tokens?: VoluTokenSet,
  extraVariables?: Record<string, string>
): string {
  const lightSource: Record<string, unknown> = {};
  const darkSource: Record<string, unknown> = {};

  if (extraVariables) {
    Object.assign(lightSource, extraVariables);
  }
  if (tokens) {
    if (tokens.light && typeof tokens.light === 'object') {
      Object.assign(lightSource, tokens.light as Record<string, unknown>);
    }
    for (const [k, v] of Object.entries(tokens)) {
      if (k !== 'dark' && k !== 'light') {
        lightSource[k] = v;
      }
    }
    if (tokens.dark && typeof tokens.dark === 'object') {
      Object.assign(darkSource, tokens.dark as Record<string, unknown>);
    }
  }

  const lightDecls = collectNormalizedEntries(lightSource, false);
  const darkDecls = collectNormalizedEntries(darkSource, false);

  const blocks: string[] = [];
  if (lightDecls.length > 0) {
    blocks.push(
      `:root, [data-theme="light"] {\n${lightDecls.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`
    );
  }
  if (darkDecls.length > 0) {
    blocks.push(
      `[data-theme="dark"] {\n${darkDecls.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`
    );
  }

  return blocks.join('\n\n');
}

/**
 * Builds user-configured `--volu-*` token override CSS from `config.yaml` (`themeConfig`).
 *
 * Accepts either:
 *   themeConfig:
 *     tokens:
 *       accent: "#e11d48"
 *       fontSans: "'Inter', sans-serif"
 *       radius: "12px"
 *       dark:
 *         accent: "#fb7185"
 *
 * Or convenient top-level shorthands directly on `themeConfig`:
 *   themeConfig:
 *     accent: "#e11d48"
 *     fontSans: "'Inter', sans-serif"
 *
 * Automatically bridges legacy theme variable aliases so overrides work across
 * all built-in themes, `@volulabs/voludoc-themes`, and custom themes.
 */
export function buildUserTokenOverridesCss(themeConfig?: Record<string, unknown>): string {
  if (!themeConfig || typeof themeConfig !== 'object') return '';

  const lightSource: Record<string, unknown> = {};
  const darkSource: Record<string, unknown> = {};

  // 1. Top-level shorthand keys on themeConfig (e.g. accent, primary, fontSans, radius)
  for (const [k, v] of Object.entries(themeConfig)) {
    if (k === 'tokens' || k === 'dark' || k === 'light' || k === 'labels') continue;
    if (typeof v === 'string' || typeof v === 'number') {
      const normalized = normalizeVoluTokenName(k);
      if (normalized && normalized.startsWith('--volu-')) {
        lightSource[k] = v;
      }
    }
  }

  // 2. Explicit themeConfig.tokens object (wins over shorthands)
  const tokensObj =
    themeConfig.tokens && typeof themeConfig.tokens === 'object' && !Array.isArray(themeConfig.tokens)
      ? (themeConfig.tokens as Record<string, unknown>)
      : undefined;

  if (tokensObj) {
    if (tokensObj.light && typeof tokensObj.light === 'object' && !Array.isArray(tokensObj.light)) {
      Object.assign(lightSource, tokensObj.light as Record<string, unknown>);
    }
    for (const [k, v] of Object.entries(tokensObj)) {
      if (k !== 'dark' && k !== 'light') {
        lightSource[k] = v;
      }
    }
    if (tokensObj.dark && typeof tokensObj.dark === 'object' && !Array.isArray(tokensObj.dark)) {
      Object.assign(darkSource, tokensObj.dark as Record<string, unknown>);
    }
  }

  // 3. Optional top-level themeConfig.dark token overrides
  if (themeConfig.dark && typeof themeConfig.dark === 'object' && !Array.isArray(themeConfig.dark)) {
    Object.assign(darkSource, themeConfig.dark as Record<string, unknown>);
  }

  const lightDecls = collectNormalizedEntries(lightSource, true);
  const darkDecls = collectNormalizedEntries(darkSource, true);

  if (lightDecls.length === 0 && darkDecls.length === 0) return '';

  const lightMap = new Map(lightDecls);
  const darkMap = new Map(darkDecls);

  // Auto-derive hover, soft tint, and glow accents when accent is customized so active navs,
  // badges, blockquotes, and focus rings match the chosen accent across all themes.
  const applyDerivedAccent = (map: Map<string, string>, isDark: boolean) => {
    const accent = map.get('--volu-accent');
    if (!accent) return;
    if (!map.has('--volu-accent-hover')) {
      const hoverVal = isDark
        ? `color-mix(in srgb, ${accent} 80%, #ffffff)`
        : `color-mix(in srgb, ${accent} 82%, #000000)`;
      map.set('--volu-accent-hover', hoverVal);
      map.set('--accent-hover', hoverVal);
      map.set('--primary-hover', hoverVal);
      map.set('--brand-hover', hoverVal);
    }
    if (!map.has('--volu-accent-soft')) {
      const softVal = isDark
        ? `color-mix(in srgb, ${accent} 22%, transparent)`
        : `color-mix(in srgb, ${accent} 12%, transparent)`;
      map.set('--volu-accent-soft', softVal);
      map.set('--accent-light', softVal);
      map.set('--primary-light', softVal);
      map.set('--brand-light', softVal);
      map.set('--tint-light', softVal);
    }
    if (!map.has('--accent-glow')) {
      map.set('--accent-glow', `color-mix(in srgb, ${accent} 22%, transparent)`);
    }
  };

  applyDerivedAccent(lightMap, false);
  applyDerivedAccent(darkMap, true);

  // Mode-agnostic layout/typography overrides from lightSource also carry over to dark mode
  // unless explicitly overridden in darkSource.
  const sharedModeVars = [
    '--volu-font-sans',
    '--font-sans',
    '--font-base',
    '--font-doc',
    '--font',
    '--font-heading',
    '--font-display',
    '--volu-font-mono',
    '--font-mono',
    '--font-code',
    '--volu-font-size',
    '--font-size',
    '--volu-radius',
    '--radius',
    '--volu-content-width',
    '--content-width',
    '--max-width',
  ];
  for (const key of sharedModeVars) {
    if (lightMap.has(key) && !darkMap.has(key)) {
      darkMap.set(key, lightMap.get(key)!);
    }
  }

  const finalLightDecls = Array.from(lightMap.entries());
  const finalDarkDecls = Array.from(darkMap.entries());

  // Use html:root / html[data-theme=...] so user config overrides cleanly beat theme defaults
  const blocks: string[] = ['/* VoluDoc User Design Token Overrides (--volu-*) */'];
  if (finalLightDecls.length > 0) {
    blocks.push(
      `html:root, html[data-theme="light"] {\n${finalLightDecls.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`
    );
  }
  if (finalDarkDecls.length > 0) {
    blocks.push(
      `html[data-theme="dark"] {\n${finalDarkDecls.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`
    );
  }

  // Direct structural rules so typography, corner radius, surface tone, and reading width
  // visibly take effect even on built-in themes with fixed pixel radii or font stacks.
  const structuralRules: string[] = [];

  if (lightMap.has('--volu-bg')) {
    structuralRules.push(`html:root body, html[data-theme="light"] body { background-color: var(--volu-bg); }`);
  }
  if (darkMap.has('--volu-bg')) {
    structuralRules.push(`html[data-theme="dark"] body { background-color: var(--volu-bg); }`);
  }

  if (lightMap.has('--volu-font-sans') || darkMap.has('--volu-font-sans')) {
    structuralRules.push(
      `body, .prose, .kb-prose, .dev-prose, .ws-prose, .api-prose, .ms-prose, h1, h2, h3, h4, .hero-title, .ld-hero-title { font-family: var(--volu-font-sans) !important; }`,
      `code, pre, kbd, .code-block, .voludoc-code-tab { font-family: var(--volu-font-mono, var(--font-mono, var(--font-code, ui-monospace, SFMono-Regular, Menlo, monospace))) !important; }`
    );
  }

  if (lightMap.has('--volu-font-size') || darkMap.has('--volu-font-size')) {
    structuralRules.push(
      `.prose, .kb-prose, .dev-prose, .ws-prose, .api-prose, .ms-prose { font-size: var(--volu-font-size) !important; }`
    );
  }

  if (lightMap.has('--volu-radius') || darkMap.has('--volu-radius')) {
    structuralRules.push(
      `.callout, .prose pre, .kb-prose pre, .dev-prose pre, .ws-prose pre, .api-prose pre, .ms-prose pre, .pagination-link, .voludoc-code-tabs, .voludoc-search-box, .project-card, .post-card, .card, .ld-card, .ld-hero-card, .ld-btn, .btn, .voludoc-search-trigger, .search-trigger, .docs-search-btn, .kb-search-trigger, .kb-nav-link, .dev-nav-link, .ws-nav-link, .api-nav-link, .ms-nav-link, .nav-link, .sidebar-link, .voludoc-theme-toggle-btn, .voludoc-lang-btn { border-radius: var(--volu-radius) !important; }`
    );
  }

  if (lightMap.has('--volu-content-width') || darkMap.has('--volu-content-width')) {
    structuralRules.push(
      `.prose, .kb-article, .kb-content, .dev-content, .ws-page, .api-content, .ms-article, .docs-content, .docs-article, .content-container, .ld-prose-container { max-width: var(--volu-content-width) !important; }`
    );
  }

  if (structuralRules.length > 0) {
    blocks.push(structuralRules.join('\n'));
  }

  return blocks.join('\n\n');
}

/**
 * Injects the user design-token `<style>` block right before `</head>` so it always
 * participates cleanly after the theme's stylesheet.
 */
export function injectUserTokenOverrides(html: string, tokenOverridesCss: string): string {
  if (!tokenOverridesCss) return html;
  const styleTag = `  <style id="voludoc-design-tokens">\n${tokenOverridesCss}\n  </style>\n`;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${styleTag}</head>`);
  }
  return `${styleTag}${html}`;
}
