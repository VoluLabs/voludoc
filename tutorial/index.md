---
title: "Welcome to VoluDoc: Just Write"
description: "Official documentation and step-by-step tutorial for turning a folder of Markdown files into a fast, production-ready static website with VoluDoc."
layout: doc
order: 1
tags: [tutorial, documentation, introduction, markdown, publishing]
---

# Welcome to VoluDoc — Just Write

Welcome to the official **VoluDoc** documentation and tutorial! This site itself is built with VoluDoc from plain Markdown files.

**VoluDoc** is a content-first static site compiler and publishing engine by **VoluLabs**. It is built around one simple philosophy: **writers should focus on writing Markdown, not maintaining build pipelines, bundlers, or frontend frameworks.**

```mermaid
graph LR
  A[📝 Markdown Folder] --> B(⚡ VoluDoc Compiler)
  B --> C[🌐 Static HTML + SEO + RSS]
  B --> D[🔍 Full-Text Search Index]
  B --> E[🔗 Link & Asset Audit]
  C --> F[🚀 GitHub Pages / Any Static Host]
```

:::tip PHILOSOPHY: JUST WRITE
Your content folder is the source of truth. Themes, design tokens, and the visual Studio are optional plug-and-play layers—so you can start writing immediately and change your site's look anytime without touching your Markdown.
:::

---

## Complete Guide Roadmap

Follow these 12 chapters in order, or jump straight to the feature you need:

1. **[Installation & CLI](01-installation.md)** — Install `voludoc` or `@volulabs/voludoc`, scaffold starter projects or theme folders with `npx`, and master every CLI command.
2. **[Folder Structure & Navigation](02-folder-structure.md)** — How folders map to clean URLs, numeric prefixes, frontmatter `order`, and explicit navigation.
3. **[Markdown & Frontmatter](03-markdown-and-frontmatter.md)** — YAML metadata, posts vs. pages, social share images (`ogImage`), tags, drafts, raw HTML, and `<details>` blocks.
4. **[Diagrams, Code Tabs & Math](04-diagrams-and-callouts.md)** — GFM tables, Mermaid SVG diagrams, synchronized code tabs (`:::tabs`), lazy KaTeX math, callouts (`:::tip`), and zero-dependency syntax highlighting.
5. **[Links, Assets & Media](05-linking-and-assets.md)** — Relative Markdown link rewriting, heading anchor checks, static asset bundling, favicons, and custom CSS/JS.
6. **[Themes, Tokens & Components](06-themes-and-styling.md)** — 7 built-in themes, `@volulabs/voludoc-themes` (`landing`, `magazine`, `changelog`), standardized `--volu-*` design tokens, Astro-style folder themes, and component overrides ("swizzling").
7. **[Live Preview & Link Auditing](07-live-preview-and-audit.md)** — Local dev server with SSE auto-reload (including external theme folders) and strict CI/CD diagnostics (`--format github`).
8. **[Production SEO & GitHub Pages](08-github-pages-deployment.md)** — Automatic `sitemap.xml` (with `hreflang`), `robots.txt`, `rss.xml`, `llms.txt`, tag archives, clean URLs (`cleanUrls: true`), `og:image` / Twitter cards, `404.html`, and GitHub Actions workflows.
9. **[Custom Domains & Hosting](09-custom-domains-and-cicd.md)** — `CNAME` setup, HTTPS, and deploying to GitHub Pages, Vercel, Netlify, or Cloudflare Pages.
10. **[Multilingual & i18n](10-multilingual-and-i18n.md)** — Multi-locale folders (`vi/`, `fr/`, `es/`), auto-mapped sidebars, per-locale search indexes, and custom dictionaries.
11. **[Packages, Studio & API](11-ecosystem-and-api.md)** — The VoluLabs package family (`@volulabs/voludoc`, `voludoc`, `@volulabs/voludoc-themes`, `@volulabs/voludoc-studio`), authoring Astro-style folder themes, and the programmatic TypeScript API.

---

## Key Highlights

| Feature | What You Get Out of the Box |
| :--- | :--- |
| **Zero-Config Core Engine** | Only 3 lightweight runtime dependencies (`commander`, `yaml`, `zod`). Point VoluDoc at any Markdown folder and export a full site in milliseconds. |
| **Plug-and-Play Themes** | 7 built-in themes (`docs`, `developer`, `hyperbook`, `workspace`, `minimal-stream`, `api-console`, `portfolio`) plus optional `@volulabs/voludoc-themes` (`landing`, `magazine`, `changelog`), Astro-style folder themes (`voludoc theme init`), and community `voludoc-theme-*` packages. |
| **Standard `--volu-*` Design Tokens** | Set your brand accent, typography, surfaces, and dark-mode colors once in `config.yaml` (`themeConfig.tokens`) and switch themes freely. |
| **Composable Templates & Overrides** | Build reusable components (`<Component />` + `<slot />`, `{{#if}}`, `{{#each}}`) or override any theme component by dropping a single `.html` file in `components/` or `.voludoc/overrides/`. |
| **Code Tabs, Math & Mermaid** | Zero-dependency syntax highlighting with copy buttons, synchronized `:::tabs` code switchers, lazy-loaded KaTeX math (`$...$` / `$$...$$`), footnotes, and native Mermaid diagrams. |
| **Production SEO, Tags & `llms.txt`** | Automatically generates `.nojekyll`, `sitemap.xml` (with `hreflang`), `robots.txt`, `rss.xml`, `llms.txt`, `/tags/` archive pages, `404.html`, optional clean URLs (`cleanUrls: true`), canonical links, OpenGraph/Twitter share cards, and favicon links. |
| **Instant Search & Live Theme Reload** | Heading-level JSON search index (`Cmd/Ctrl+K`) and instant SSE browser auto-reload for both content and external theme folders during `voludoc serve`. |
| **Link & Asset Integrity Auditor** | Catches broken internal links, missing `#anchors`, and missing images locally or directly in GitHub Pull Request diffs. |

Ready to build your first site? Head to **[Step 2: Installation & CLI](01-installation.md)**.
