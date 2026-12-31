import path from 'node:path';
import fs from 'node:fs';
import YAML from 'yaml';
import type { SiteTheme } from '../types.js';
import type { VoluTokenSet } from '../design-tokens.js';
import { defineTheme, type ComposableThemeDefinition } from '../theme-sdk.js';

export interface FolderThemeConfig {
  id?: string;
  name?: string;
  description?: string;
  author?: string;
  version?: string;
  extends?: string;
  category?: 'docs' | 'portfolio' | 'blog' | 'minimal' | 'landing';
  tokens?: VoluTokenSet;
  variables?: Record<string, string>;
  options?: {
    showBreadcrumbs?: boolean;
    showToc?: boolean;
    showSearch?: boolean;
    collapsibleNav?: boolean;
    includeBaseStyles?: boolean;
  };
}

/**
 * Recursively collects files matching `extPattern` sorted deterministically by relative path.
 */
function collectFilesRecursive(dirPath: string, extPattern: RegExp, baseDir = dirPath): string[] {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    return [];
  }

  const collected: string[] = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collected.push(...collectFilesRecursive(fullPath, extPattern, baseDir));
    } else if (entry.isFile() && extPattern.test(entry.name)) {
      collected.push(fullPath);
    }
  }

  return collected;
}

/**
 * Reads `.html` files inside a subdirectory (recursively).
 * - For `layouts/`: keyed by lowercase name (e.g. `layouts/home.html` -> `home`)
 * - For `components/`: preserves filename casing by default (e.g. `components/forms/NewsletterForm.html` -> `NewsletterForm`)
 */
function readHtmlFilesInSubdir(
  dirPath: string,
  options: { lowercaseKeys?: boolean } = {}
): Record<string, string> {
  const result: Record<string, string> = {};
  const files = collectFilesRecursive(dirPath, /\.html?$/i);
  for (const filePath of files) {
    const rawName = path.basename(filePath).replace(/\.html?$/i, '');
    const key = options.lowercaseKeys ? rawName.toLowerCase() : rawName;
    result[key] = fs.readFileSync(filePath, 'utf-8').trim();
  }
  return result;
}

/**
 * Reads a root asset file (`style.css` / `styles.css` or `script.js` / `scripts.js`)
 * plus all matching files inside an optional subfolder (`styles/*.css` or `scripts/*.js`)
 * sorted alphabetically for deterministic cascade/execution order.
 */
function readMergedAssets(
  rootDir: string,
  rootFilenames: string[],
  subdirName: string,
  extPattern: RegExp
): string {
  const parts: string[] = [];

  for (const fileName of rootFilenames) {
    const candidate = path.join(rootDir, fileName);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const content = fs.readFileSync(candidate, 'utf-8').trim();
      if (content) parts.push(content);
    }
  }

  const subFiles = collectFilesRecursive(path.join(rootDir, subdirName), extPattern);
  for (const filePath of subFiles) {
    const content = fs.readFileSync(filePath, 'utf-8').trim();
    if (content) parts.push(content);
  }

  return parts.join('\n\n');
}

/**
 * Reads an Astro-style multi-file theme folder into a serializable `ComposableThemeDefinition`.
 *
 * Supported folder layout:
 * - `theme.yaml` / `theme.yml` / `theme.json`  (metadata, `--volu-*` tokens, variables, options)
 * - `layouts/` (HTML page layouts) and/or root `layout.html` / `template.html`
 * - `components/` (flat or nested HTML subfolders like `components/forms/NewsletterForm.html`)
 * - `styles/` (CSS files merged alphabetically) and/or root `style.css` / `styles.css`
 * - `scripts/` (JS files merged alphabetically) and/or root `script.js` / `scripts.js`
 */
export function readThemeDefinitionFromFolder(folderPath: string): ComposableThemeDefinition {
  const resolvedDir = path.resolve(folderPath);
  if (!fs.existsSync(resolvedDir) || !fs.statSync(resolvedDir).isDirectory()) {
    throw new Error(`Theme directory not found: ${resolvedDir}`);
  }

  // 1. Read theme config (theme.json or theme.yaml/yml)
  let config: FolderThemeConfig = {};
  const jsonPath = path.join(resolvedDir, 'theme.json');
  const yamlPath = path.join(resolvedDir, 'theme.yaml');
  const ymlPath = path.join(resolvedDir, 'theme.yml');

  if (fs.existsSync(jsonPath)) {
    try {
      config = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    } catch (e) {
      console.warn(`Failed to parse theme.json in ${resolvedDir}:`, e);
    }
  } else if (fs.existsSync(yamlPath)) {
    try {
      config = (YAML.parse(fs.readFileSync(yamlPath, 'utf-8')) as FolderThemeConfig) || {};
    } catch (e) {
      console.warn(`Failed to parse theme.yaml in ${resolvedDir}:`, e);
    }
  } else if (fs.existsSync(ymlPath)) {
    try {
      config = (YAML.parse(fs.readFileSync(ymlPath, 'utf-8')) as FolderThemeConfig) || {};
    } catch (e) {
      console.warn(`Failed to parse theme.yml in ${resolvedDir}:`, e);
    }
  }

  const folderName = path.basename(resolvedDir);
  const themeId = config.id || folderName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const themeName =
    config.name || folderName.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  // 2. Read modular styles (`style.css` / `styles.css` + `styles/**/*.css`)
  const customCss = readMergedAssets(resolvedDir, ['style.css', 'styles.css'], 'styles', /\.css$/i);

  // 3. Read modular scripts (`script.js` / `scripts.js` + `scripts/**/*.js`)
  const customJs = readMergedAssets(resolvedDir, ['script.js', 'scripts.js'], 'scripts', /\.js$/i);

  // 4. Read multi-page layouts (`layouts/**/*.html`) and/or root `layout.html` / `template.html`
  const layouts = readHtmlFilesInSubdir(path.join(resolvedDir, 'layouts'), {
    lowercaseKeys: true,
  });
  const layoutHtmlPath = path.join(resolvedDir, 'layout.html');
  const templateHtmlPath = path.join(resolvedDir, 'template.html');
  if (!layouts.default) {
    if (fs.existsSync(layoutHtmlPath)) {
      layouts.default = fs.readFileSync(layoutHtmlPath, 'utf-8').trim();
    } else if (fs.existsSync(templateHtmlPath)) {
      layouts.default = fs.readFileSync(templateHtmlPath, 'utf-8').trim();
    }
  }

  // 5. Read modular Astro-style components (`components/**/*.html`)
  const components = readHtmlFilesInSubdir(path.join(resolvedDir, 'components'), {
    lowercaseKeys: false,
  });

  const def: ComposableThemeDefinition = {
    id: themeId,
    name: themeName,
    description: config.description || `Custom theme loaded from ${folderName}`,
    category: config.category || 'docs',
  };

  if (config.author) def.author = config.author;
  if (config.version) def.version = config.version;
  if (config.extends) def.extends = config.extends;
  if (config.tokens) def.tokens = config.tokens;
  if (config.variables) def.variables = config.variables;
  if (customCss) def.styles = customCss;
  if (customJs) def.scripts = customJs;
  if (Object.keys(components).length > 0) def.components = components;
  if (Object.keys(layouts).length > 0) def.layouts = layouts;

  if (
    config.options &&
    (config.options.collapsibleNav !== undefined || config.options.includeBaseStyles !== undefined)
  ) {
    def.options = {};
    if (config.options.collapsibleNav !== undefined) {
      def.options.collapsibleNav = config.options.collapsibleNav;
    }
    if (config.options.includeBaseStyles !== undefined) {
      def.options.includeBaseStyles = config.options.includeBaseStyles;
    }
  }

  return def;
}

/**
 * Loads a custom theme from an Astro-style theme folder and compiles it into a `SiteTheme`.
 */
export function loadThemeFromFolder(folderPath: string): SiteTheme {
  return defineTheme(readThemeDefinitionFromFolder(folderPath));
}
