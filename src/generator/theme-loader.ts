/**
 * Dynamic External & Local Folder Theme Resolver (Node.js runtime).
 *
 * Allows users to configure in config.yaml or CLI --theme:
 *   - Built-in theme ID:          theme: docs
 *   - Local theme folder path:    theme: ./my-custom-theme
 *   - External npm theme package: theme: voludoc-theme-magazine
 *   - Scoped org theme pack:      theme: "@volulabs/voludoc-themes/magazine"
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import type { SiteTheme } from './types.js';
import { themeRegistry } from './theme-registry.js';
import { loadThemeFromFolder } from './themes/folder-loader.js';
import { defineTheme, isComposableThemeDefinition, isSiteTheme } from './theme-sdk.js';

function normalizeLoadedTheme(mod: unknown, preferredName?: string): SiteTheme | null {
  if (!mod) return null;
  if (isSiteTheme(mod)) return mod;
  if (isComposableThemeDefinition(mod)) return defineTheme(mod);

  if (typeof mod === 'object') {
    const record = mod as Record<string, unknown>;
    if (isSiteTheme(record.default)) return record.default;
    if (isComposableThemeDefinition(record.default)) return defineTheme(record.default);
    if (isSiteTheme(record.theme)) return record.theme;
    if (isComposableThemeDefinition(record.theme)) return defineTheme(record.theme);

    // Support theme packs exporting { themes: { magazine, changelog } }
    if (preferredName && record.themes && typeof record.themes === 'object') {
      const candidate = (record.themes as Record<string, unknown>)[preferredName];
      if (isSiteTheme(candidate)) return candidate;
      if (isComposableThemeDefinition(candidate)) return defineTheme(candidate);
    }

    // Named export matching preferredName
    if (preferredName && preferredName in record) {
      const candidate = record[preferredName];
      if (isSiteTheme(candidate)) return candidate;
      if (isComposableThemeDefinition(candidate)) return defineTheme(candidate);
    }
  }

  return null;
}

function isExplicitLocalPath(spec: string): boolean {
  return (
    spec.startsWith('./') ||
    spec.startsWith('../') ||
    spec.startsWith('.\\') ||
    spec.startsWith('..\\') ||
    spec === '.' ||
    spec === '..' ||
    path.isAbsolute(spec) ||
    spec.includes('/') ||
    spec.includes('\\')
  );
}

function isThemeFolder(dir: string): boolean {
  return (
    fs.existsSync(path.join(dir, 'theme.yaml')) ||
    fs.existsSync(path.join(dir, 'theme.yml')) ||
    fs.existsSync(path.join(dir, 'theme.json')) ||
    fs.existsSync(path.join(dir, 'layout.html')) ||
    fs.existsSync(path.join(dir, 'template.html')) ||
    fs.existsSync(path.join(dir, 'layouts'))
  );
}

/**
 * Resolves a theme specifier to an on-disk theme directory path if it points to a local folder.
 */
export function resolveLocalThemeDir(themeSpec?: string, contentDir?: string): string | undefined {
  if (!themeSpec || !themeSpec.trim()) return undefined;
  const spec = themeSpec.trim();
  if (spec.startsWith('@')) return undefined;

  const explicitPath = isExplicitLocalPath(spec);

  const candidateDirs = [
    ...(contentDir ? [path.resolve(contentDir, spec)] : []),
    path.resolve(process.cwd(), spec),
  ];

  for (const dir of candidateDirs) {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      // Bare theme IDs (e.g. "docs") must not match an ordinary content folder like ./docs/
      if (explicitPath || isThemeFolder(dir)) {
        return dir;
      }
    }
  }

  return undefined;
}

/**
 * Resolves a theme specifier from:
 * 1. Explicit local directory path (e.g. `./my-theme`) — reloaded fresh when `options.reload` is true
 * 2. Built-in theme registry (e.g. `docs`, `developer`, `portfolio`)
 * 3. Local theme folder matching bare name (only if it contains `theme.yaml` / `layouts/`)
 * 4. Installed npm package (e.g. `voludoc-theme-foo` or `@volulabs/voludoc-themes/magazine`)
 */
export async function resolveThemeAsync(
  themeSpec?: string,
  contentDir?: string,
  options: { reload?: boolean } = {}
): Promise<SiteTheme | undefined> {
  if (!themeSpec || !themeSpec.trim()) return undefined;
  const spec = themeSpec.trim();

  const explicitPath = isExplicitLocalPath(spec);

  // 1. Explicit local filesystem theme folder (checked before registry cache so `voludoc serve` live-reloads it)
  if (explicitPath) {
    const localDir = resolveLocalThemeDir(spec, contentDir);
    if (localDir) {
      const loaded = loadThemeFromFolder(localDir);
      themeRegistry.register(loaded);
      return loaded;
    }
  }

  // 2. Built-in registry match (always wins for bare IDs like "docs", even if a ./docs folder exists!)
  if (!options.reload || !explicitPath) {
    const builtIn = themeRegistry.get(spec);
    if (builtIn) return builtIn;
  }

  // 3. Bare folder name fallback (only when it actually contains theme files)
  const localDir = resolveLocalThemeDir(spec, contentDir);
  if (localDir) {
    const loaded = loadThemeFromFolder(localDir);
    themeRegistry.register(loaded);
    return loaded;
  }

  // 3. External npm package or file module import
  // Supports both `voludoc-theme-foo` and `@volulabs/voludoc-themes:magazine` / `@volulabs/voludoc-themes/magazine`
  const colonSplit = spec.includes(':') && !path.isAbsolute(spec) ? spec.split(':') : null;
  const moduleId = colonSplit ? colonSplit[0] : spec;
  const subThemeName = colonSplit ? colonSplit[1] : undefined;

  const tryImport = async (target: string): Promise<SiteTheme | null> => {
    try {
      const mod = await import(target);
      return normalizeLoadedTheme(mod, subThemeName);
    } catch {
      return null;
    }
  };

  // Try direct ESM import
  let resolved = await tryImport(moduleId);

  // Try resolving from contentDir's node_modules (important when voludoc is installed globally)
  if (!resolved && contentDir) {
    try {
      const req = createRequire(path.join(path.resolve(contentDir), 'package.json'));
      const entryPath = req.resolve(moduleId);
      resolved = await tryImport(pathToFileURL(entryPath).href);
    } catch {
      // Not installed in contentDir
    }
  }

  // Try resolving from cwd's node_modules
  if (!resolved) {
    try {
      const req = createRequire(path.join(process.cwd(), 'package.json'));
      const entryPath = req.resolve(moduleId);
      resolved = await tryImport(pathToFileURL(entryPath).href);
    } catch {
      // Not installed in cwd
    }
  }

  if (resolved) {
    themeRegistry.register(resolved);
    return resolved;
  }

  return undefined;
}
