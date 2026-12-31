---
title: "Packages, Studio & Programmatic API"
description: "Explore the VoluLabs npm package family, launch the optional visual VoluDoc Studio, author custom themes, and use the TypeScript compiler API."
layout: doc
order: 12
tags: [packages, studio, api, typescript, themes-sdk, ecosystem]
---

# Packages, Studio & Programmatic API

VoluDoc is organized as a focused, modular suite of packages published under the **VoluLabs** npm organization. The core engine stays tiny (only 3 runtime dependencies), while extra themes and the visual editor are completely optional.

---

## 1. The VoluLabs Package Family

| Package | Role | Install / Run |
| :--- | :--- | :--- |
| **`@volulabs/voludoc`** | Core compiler, static site generator, link auditor, live dev server, and CLI (`voludoc` / `volu`) | `npm i -D @volulabs/voludoc` |
| **`voludoc`** | Auto-synced shorthand wrapper around `@volulabs/voludoc` exposing the same `voludoc` / `volu` CLI | `npx voludoc init my-site` |
| **`@volulabs/voludoc-themes`** | Optional plug-and-play theme collection (`landing`, `magazine`, `changelog`, and community themes) built on `--volu-*` tokens | `npm i -D @volulabs/voludoc-themes` |
| **`@volulabs/voludoc-studio`** | Optional zero-dependency visual Studio web app for browsing, editing, and previewing Markdown folders locally | `npx @volulabs/voludoc-studio` |

---

## 2. Optional Visual Editor: VoluDoc Studio

Prefer a browser-based workspace to preview themes side by side, inspect your generated navigation tree, test search queries, or export a site with one click? Launch **VoluDoc Studio**:

```bash
npx @volulabs/voludoc-studio
```

VoluDoc Studio runs completely locally in your browser:
- Open any local Markdown folder or explore starter presets
- Live-preview your pages across themes and dark/light modes
- Inspect the compiled JSON manifest, search index, and link diagnostics
- Export your static HTML bundle or generate a GitHub Pages workflow

*(You never need VoluDoc Studio to build or deploy—it is purely an optional visual companion.)*

---

## 3. Authoring & Contributing Themes

You can build themes in two ways—both use the standardized `--volu-*` design-token contract and support component swizzling:

### Option A: Astro-Style Multi-File Folder Theme (Recommended)

Scaffold a starter folder theme with `voludoc theme init` and preview edits live with `voludoc serve`:

```bash
npx voludoc theme init ./my-theme --name "Clean Notebook" --category minimal
npx voludoc serve ./content --theme ./my-theme
```

Every official theme in `@volulabs/voludoc-themes` (`landing`, `magazine`, `changelog`) is authored this way inside `packages/voludoc-themes/themes/<name>/` (`theme.yaml`, `layouts/`, `components/`, `styles/`, `scripts/`) and compiled into browser-and-Node-safe ESM bundles by `npm run build:packages`.

### Option B: TypeScript SDK (`defineTheme`)

For standalone npm packages (`voludoc-theme-<name>`) or programmatic themes, use `defineTheme`:

```typescript
import { defineTheme } from '@volulabs/voludoc';

export const notebookTheme = defineTheme({
  id: 'notebook',
  name: 'Clean Notebook',
  description: 'Minimal multi-component notebook theme.',
  category: 'minimal',
  tokens: {
    bg: '#fafaf9',
    surface: '#ffffff',
    text: '#1c1917',
    textMuted: '#78716c',
    border: '#e7e5e4',
    accent: '#0d9488',
    dark: {
      bg: '#141210',
      surface: '#1c1917',
      text: '#f5f5f4',
      border: '#292524',
      accent: '#2dd4bf',
    },
  },
  styles: `
    body { background: var(--volu-bg); color: var(--volu-text); font-family: var(--volu-font-sans); }
    .nb-wrap { max-width: var(--volu-content-width); margin: 0 auto; padding: 3rem 1.5rem; }
  `,
  components: {
    Header: `<header class="nb-wrap"><a href="{{homeHref}}">{{siteTitle}}</a></header>`,
    Footer: `<footer class="nb-wrap"><slot>&copy; {{year}} {{siteTitle}}</slot></footer>`,
  },
  layouts: {
    default: `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>{{{head}}}<style>{{{styles}}}</style></head>
<body>
  <Header />
  <main class="nb-wrap prose">{{{content}}}</main>
  <Footer />
  {{{searchModal}}}
  <script>{{{scripts}}}</script>
</body>
</html>`,
  },
});

export default notebookTheme;
```

Every component you define inside `components:` is automatically swizzlable by site owners via `components/<Name>.html` or `.voludoc/overrides/<Name>.html`.

---

## 4. Programmatic TypeScript & Node.js API

Embed VoluDoc directly inside custom build scripts, CMS pipelines, or Node.js tooling:

```typescript
import {
  compileContent,
  generateStaticSite,
  resolveThemeAsync,
  exportStaticSiteCli,
} from '@volulabs/voludoc';

// Option A: High-level static export (reads disk, resolves npm/local themes, writes output)
await exportStaticSiteCli('./content', {
  outputDir: './public',
  siteUrl: 'https://docs.example.com',
  cleanUrls: true,
});

// Option B: Low-level in-memory compile + site generation (works with virtual files too)
const { manifest, diagnostics } = await compileContent({
  contentDir: './content',
});

const customTheme = await resolveThemeAsync('@volulabs/voludoc-themes/magazine', './content');
const site = generateStaticSite(manifest, {
  customTheme,
  siteUrl: 'https://journal.example.com',
  cleanUrls: true,
});

console.log(`Built ${site.files.length} files with ${diagnostics.length} diagnostics.`);
```

---

## Quick Navigation Index

- [1. Introduction](index.md)
- [2. Installation & CLI](01-installation.md)
- [3. Folder Structure & Navigation](02-folder-structure.md)
- [4. Markdown & Frontmatter](03-markdown-and-frontmatter.md)
- [5. Diagrams, Code Tabs & Math](04-diagrams-and-callouts.md)
- [6. Links, Assets & Media](05-linking-and-assets.md)
- [7. Themes, Tokens & Components](06-themes-and-styling.md)
- [8. Live Preview & Link Auditing](07-live-preview-and-audit.md)
- [9. Production SEO, Clean URLs & GitHub Pages](08-github-pages-deployment.md)
- [10. Custom Domains & Hosting](09-custom-domains-and-cicd.md)
- [11. Multilingual & i18n](10-multilingual-and-i18n.md)
- [12. Packages, Studio & API](11-ecosystem-and-api.md)

**Just write—and let VoluDoc handle the rest.**
