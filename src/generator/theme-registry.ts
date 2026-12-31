import type { SiteTheme } from './types.js';
import { portfolioTheme } from './themes/portfolio.js';
import { docsTheme } from './themes/docs.js';
import { hyperbookTheme } from './themes/hyperbook.js';
import { developerTheme } from './themes/developer.js';
import { minimalStreamTheme } from './themes/minimal-stream.js';
import { apiConsoleTheme } from './themes/api-console.js';
import { workspaceTheme } from './themes/workspace.js';
import { loadThemeFromFolder } from './themes/folder-loader.js';
import fs from 'node:fs';

class ThemeRegistry {
  private themes: Map<string, SiteTheme> = new Map();

  constructor() {
    this.register(portfolioTheme);
    this.register(docsTheme);
    this.register(hyperbookTheme);
    this.register(developerTheme);
    this.register(minimalStreamTheme);
    this.register(apiConsoleTheme);
    this.register(workspaceTheme);
  }

  register(theme: SiteTheme): void {
    this.themes.set(theme.meta.id, theme);
  }

  registerFromFolder(folderPath: string): SiteTheme {
    const theme = loadThemeFromFolder(folderPath);
    this.register(theme);
    return theme;
  }

  get(themeIdOrPath: string): SiteTheme | undefined {
    if (!themeIdOrPath) return undefined;

    // Check direct registration first
    const direct = this.themes.get(themeIdOrPath);
    if (direct) return direct;

    // Check alias 'personal' -> 'portfolio'
    if (themeIdOrPath.toLowerCase() === 'personal') {
      return this.themes.get('portfolio');
    }

    // Check registered theme-pack shorthand (e.g. "@volulabs/voludoc-themes/landing" -> "landing")
    const packMatch = themeIdOrPath.trim().match(/^@volulabs\/voludoc-themes[/:]([a-z0-9-]+)$/i);
    if (packMatch) {
      const registeredPackTheme = this.themes.get(packMatch[1].toLowerCase());
      if (registeredPackTheme) return registeredPackTheme;
    }

    // Check if themeIdOrPath is a local filesystem directory (Node.js runtime only — never touch node:fs in browser)
    const isNodeRuntime =
      typeof process !== 'undefined' && Boolean(process.versions && process.versions.node);
    if (
      isNodeRuntime &&
      !themeIdOrPath.startsWith('@') &&
      (themeIdOrPath.startsWith('.') ||
        themeIdOrPath.startsWith('/') ||
        themeIdOrPath.includes('/') ||
        themeIdOrPath.includes('\\')) &&
      fs.existsSync(themeIdOrPath) &&
      fs.statSync(themeIdOrPath).isDirectory()
    ) {
      try {
        return this.registerFromFolder(themeIdOrPath);
      } catch (err) {
        console.warn(`Could not load theme from folder ${themeIdOrPath}:`, err);
      }
    }

    return undefined;
  }

  getAll(): SiteTheme[] {
    return Array.from(this.themes.values());
  }
}

export const themeRegistry = new ThemeRegistry();


