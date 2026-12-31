# VoluDoc — Just write.

> **A content-first publishing tool that turns Markdown into beautiful websites.**

A production-grade TypeScript CLI tool and modular compiler library that transforms folder-based Markdown repositories into normalized content manifests, structured navigation hierarchies, tokenized search indices, and validated link dependency graphs.

---

## Key Highlights & Core Capabilities

- **Strict Precedence Hierarchy**: `Site Configuration (config.yaml) > Frontmatter (---) > Filesystem Defaults`.
- **10 Production Themes + Composable Theme SDK**: 7 built-in themes (`docs`, `developer`, `hyperbook`, `workspace`, `minimal-stream`, `api-console`, `portfolio`) plus 3 official pack themes in `@volulabs/voludoc-themes` (`landing`, `magazine`, `changelog`), standardized `--volu-*` design tokens, and Astro-style multi-file folder themes.
- **Visual Homepage Section Builder**: Compose responsive landing pages and site homepages in YAML (`sections:`) or visually in VoluDoc Studio's **Page Builder** using 14 structured blocks (Hero, Logos, Stats, Features, Split Spotlight, Steps, Testimonials, Pricing, FAQ, Gallery, About, Latest Posts, CTA/Newsletter, and Contact Form).
- **Dynamic Collections & Opt-In Interactive Filtering**: Automatically assemble feeds using `kind: collection` queries (`filter`, `sort`, `limit`, `pageSize`). Curated collections render clean static cards by default; opt into instant client-side search, tag/category pills, and sorting with `showFilters: true`.
- **Reusable Markdown Includes**: Embed shared Markdown snippets via `<!-- @include: ./_partials/note.md -->` with cycle detection and automatic exclusion of `_`-prefixed partial files/folders from published routes.
- **Static Redirects & Announcement Banner**: Preserve old URLs with frontmatter `redirect_from` or a global `redirects:` map in `config.yaml`, and display a dismissible site-wide `announcement:` bar across every page.
- **Structural Markdown Enrichment & Media Discovery**: Automatically extracts Table of Contents (`toc: HeadingNode[]`), excerpts, reading time estimates, internal bidirectional link graphs (`links`, `backlinks`), and validates relative links, heading anchors, includes, and media assets.
- **Production SEO & AI-Ready Outputs**: Generates `sitemap.xml` (with multilingual `hreflang`), `robots.txt`, `rss.xml`, `llms.txt`, automatic `/tags/` archive pages, `404.html`, OpenGraph/Twitter social cards, and optional `cleanUrls: true`.
- **Tokenized Search Index & Native Mermaid Diagrams**: Heading-chunked (H2–H4) client-side search (`Cmd/Ctrl+K`) and built-in dark/light-aware ` ```mermaid ` diagrams.
- **Multi-Host Deploy Presets & Strict CI Audits**: Scaffold ready-to-use deployment configs via `npx voludoc deploy-init <github-pages|cloudflare|netlify|vercel>` and enforce link/asset integrity in CI with `voludoc check` (`terminal`, `github`, or `json`).
- **VoluDoc Studio & Isomorphic Architecture**: Runs in Node.js pipelines or 100% in-browser with local folder loading, Visual Page Builder, visual Site Settings, Quick-Open (`Cmd/Ctrl+K`), drag-and-drop/paste images, and auto-saved drafts.

---

## Pipeline Architecture

```text
       Input Content Directory (or Virtual In-Memory Files)
                               ↓
       Filesystem Scanner (scanner.ts) + Asset Discovery
                               ↓
       Markdown Frontmatter Parser (markdown.ts)
                               ↓
       Structural AST Extractor (markdown-structure.ts)
         ├── Headings & Table of Contents (TOC)
         ├── Plain-Text Excerpt Generator
         ├── Outbound Link & Media Extractor
         └── Reading Time Calculator
                               ↓
       Normalized Source Content Tree (content-tree.ts)
                               ↓
       Configuration Loader & Zod Validator (loader.ts, schema.ts)
                               ↓
       Canonical Metadata & Semantic Resolver (resolver.ts)
         ├── Kinds: Page, Post, Collection
         └── Clean Slug & Prefix Inferred Ordering
                               ↓
       In-Memory Content Index (content-index.ts)
                               ↓
       Link & Asset Integrity Engine (link-resolver.ts)
         ├── Relative Link Resolution & Anchor Check
         ├── Asset Existence Validation
         ├── Bidirectional Link Graph (links, backlinks)
         └── Optional Canonical Link Rewriting
                               ↓
       Collection Query Engine (collection-resolver.ts)
         ├── Filtering (kind, categories, tags, dates)
         ├── Sorting (publishedAt, title, order)
         └── Pagination Slicing (pageSize, pageChunks)
                               ↓
       Presentation Navigation Generator (navigation.ts)
         ├── Zero-Config Folder Mirroring
         └── Custom Virtual Groups, Overrides & Curation
                               ↓
       Search Index Engine (search-index.ts)
         └── Heading-Level Tokenized Records & Ranking
                               ↓
       Diagnostics & Quality Auditor (diagnostics-reporter.ts)
                               ↓
       Final Compiled Manifest (compiler.ts)
         └── content-manifest.json
```

---

## Installation & CLI Usage

### Install globally or run on-demand with `npx`:

```bash
# Run on-demand (no install required)
npx voludoc <command> [options]

# Or install globally
npm install -g voludoc

# Or add to your existing project
npm install -D voludoc
```

### 1. `init` — Scaffold a New Project

Scaffold a complete documentation, landing page, magazine, or changelog site with `config.yaml`, starter Markdown files, and Mermaid diagram examples:

```bash
# Scaffold in a new folder
npx voludoc init my-docs --template docs

# Available templates: docs, landing, magazine, changelog, portfolio, developer, minimal, api
npx voludoc init my-product --template landing --title "Acme Cloud"
```

### 2. `serve` (`dev`) — Live Development Preview Server

Launch a fast, local HTTP preview server with live watching (SSE browser auto-reload) on file and local theme changes:

```bash
# Start server on http://localhost:3000
npx voludoc serve ./content

# With specific built-in, npm, or local folder theme and port
npx voludoc serve ./content --theme developer --port 8080
npx voludoc serve ./content --theme ./my-theme
```

### 3. `export` (`generate`, `site`) — Build Static HTML Site

Compile Markdown content into a standalone, production-ready static HTML website with `sitemap.xml`, `robots.txt`, `rss.xml`, `llms.txt`, tag archives, and `404.html`:

```bash
# Generate static site in ./public using config.yaml theme (or docs default)
npx voludoc export ./content -o ./public

# Choose from 7 built-in themes, @volulabs/voludoc-themes, or a local theme folder
npx voludoc export ./content -o ./dist --theme hyperbook --clean-urls --site-url https://docs.example.com

# Include custom CSS and generate automated GitHub Pages deploy workflow
npx voludoc export ./content -o ./public --css ./custom.css --github-workflow
```

### 4. `check` — CI/CD Content, Link & Include Audit

Scan and verify Markdown content for broken relative links, missing anchor headings, missing asset references, and broken `<!-- @include -->` partials (defaults to `.` when no directory is passed):

```bash
# Run audit in terminal (exits non-zero on broken links, missing assets, or broken includes)
npx voludoc check ./content

# Report broken links as warnings without failing the exit code
npx voludoc check ./content --no-fail-on-broken-links

# Strict mode for CI (fails with non-zero exit code on any warning or error)
npx voludoc check ./content --strict

# Output native GitHub Actions workflow annotations (::error, ::warning) or JSON
npx voludoc check ./content --format github --strict
npx voludoc check ./content --format json
```

### 5. `deploy-init` — Multi-Host Deployment Presets

Generate ready-to-deploy configuration files for GitHub Pages, Cloudflare Pages, Netlify, or Vercel:

```bash
# GitHub Pages (.github/workflows/deploy.yml)
npx voludoc deploy-init github-pages --content-dir ./content --output ./public --branch main

# Cloudflare Pages (wrangler.toml / Pages config)
npx voludoc deploy-init cloudflare --content-dir ./content --output ./dist

# Netlify (netlify.toml)
npx voludoc deploy-init netlify --content-dir ./content --output ./public --clean-urls

# Vercel (vercel.json)
npx voludoc deploy-init vercel --content-dir ./content --output ./public --clean-urls
```

### 6. `theme init` — Scaffold an Astro-Style Folder Theme

Create a clean multi-file theme (`theme.yaml`, `layouts/`, `components/`, `styles/`, `scripts/`) ready for live-reload development:

```bash
npx voludoc theme init ./my-theme --name "My Custom Theme" --category docs
```

### 7. `build` — Compile JSON Manifest & Search Index

Compile a Markdown content folder into a structured JSON manifest and tokenized search index:

```bash
# Compile content directory to default output (dist/content-manifest.json)
npx voludoc build ./content

# With custom configuration file and output path
npx voludoc build ./content --config ./content/config.yaml --output ./dist/manifest.json

# Stream JSON manifest directly to standard output
npx voludoc build ./content --stdout
```

### 8. `watch` — Continuous Manifest Watcher

Watch Markdown content files and recompile incrementally in sub-milliseconds:

```bash
npx voludoc watch ./content
```

### 9. `init-gh-pages` — Quick GitHub Actions Workflow

Shortcut to generate `.github/workflows/deploy.yml` for GitHub Pages:

```bash
npx voludoc init-gh-pages --branch main --cname docs.example.com
```

### CLI Command Options Summary

| Command | Option / Flag | Description | Default |
|---|---|---|---|
| `init` | `[targetDir]` | Directory path to scaffold project into | `.` |
| `init` | `-t, --template <name>` | Starter template (`docs`, `landing`, `magazine`, `changelog`, `portfolio`, `developer`, `minimal`, `api`) | `docs` |
| `init` | `--title <title>` | Site title for scaffolded config | `My Documentation Site` |
| `serve` | `[contentDir]` | Directory path containing Markdown content files | `.` |
| `serve` | `-p, --port <number>` | Port to bind local preview server to | `3000` |
| `serve` | `-h, --host <host>` | Host address to listen on | `0.0.0.0` |
| `serve` | `-t, --theme <name>` | Built-in theme ID, npm theme, or local theme folder | `config.yaml` / `docs` |
| `serve` | `--base-url <url>` | Simulate subpath hosting (e.g. `/my-repo/`) | `/` |
| `build` | `<contentDir>` | Path to content directory | Required |
| `build` | `-c, --config <path>` | Path to explicit YAML config file | Auto-discovered |
| `build` | `-o, --output <path>` | Output destination for JSON manifest | `./dist/content-manifest.json` |
| `build` | `--stdout` | Print JSON manifest directly to stdout | `false` |
| `build` | `--format <type>` | Output format (`terminal`, `github`, `json`) | `terminal` |
| `build` | `--strict` | Fail build on warnings or errors | `false` |
| `build` | `-s, --silent` | Suppress standard informational logs | `false` |
| `export` | `<contentDir>` | Directory path containing Markdown content files | Required |
| `export` | `-o, --output <path>` | Destination folder for generated static site HTML | `./public` |
| `export` | `-t, --theme <name>` | Theme ID, npm theme (`@volulabs/voludoc-themes/*`), or local folder | `config.yaml` / `docs` |
| `export` | `--css <path>` | Path to custom CSS file to include & inject | Auto-discovered |
| `export` | `--cname <domain>` | Custom domain to write to `CNAME` | None |
| `export` | `--base-url <url>` | Base URL path (e.g. `/my-repo/`) | `/` |
| `export` | `--site-url <url>` | Public origin for `sitemap.xml`, `rss.xml`, and canonical URLs | None |
| `export` | `--clean-urls` | Emit folder-style URLs (`about/index.html` → `/about/`) | `false` |
| `export` | `--github-workflow` | Also create `.github/workflows/deploy.yml` | `false` |
| `check` | `[contentDir]` | Directory to audit for broken links, assets, and includes | `.` |
| `check` | `--format <type>` | Diagnostics format (`terminal`, `json`, `github`) | `terminal` |
| `check` | `--strict` | Treat all warnings as build-failing errors (exit code 1) | `false` |
| `check` | `--fail-on-broken-links` / `--no-fail-on-broken-links` | Exit non-zero on broken links, assets, or includes | `true` |
| `deploy-init` | `<provider>` | Generate config for `github-pages`, `cloudflare`, `netlify`, or `vercel` | Required |
| `deploy-init` | `--content-dir`, `-o`, `-b`, `--clean-urls`, `--base-url` | Customize content dir, output dir, branch, clean URLs, and base URL | `./content`, `./public`, `main` |
| `theme init` | `<targetDir>` | Scaffold a new Astro-style folder theme (`--id`, `--name`, `--category`, `--author`) | Required |
| `watch` | `<contentDir>` | Watch directory for changes with incremental cache | Required |
| `init-gh-pages` | `-b, --branch`, `--cname` | Generate GitHub Pages workflow for a branch and optional domain | `main` |

---

## Programmatic Library API

VoluDoc can also be imported directly in Node.js and browser environments:

```typescript
import { compileContent, generateStaticSite } from 'voludoc';

// 1. Compile Markdown directory to normalized ContentManifest
const result = await compileContent({
  contentDir: './docs',
});

console.log(`Compiled ${result.manifest.stats.totalPages} pages in ${result.manifest.title}`);

// 2. Generate Static Website with chosen theme
const site = generateStaticSite(result.manifest, {
  theme: 'docs', // 'docs' | 'portfolio' | 'developer' | 'hyperbook' | 'minimal-stream' | 'api-console' | 'workspace'
});

// Output static HTML files
for (const file of site.files) {
  console.log(`Generated: ${file.path}`);
}
```

---

## Custom CSS, Design Tokens & Styling

VoluDoc lets you customize themes effortlessly without touching JavaScript or forking templates:

### 1. Standardized `--volu-*` Design Tokens (`config.yaml`)
Define colors, fonts, or corner radius once under `themeConfig.tokens` and switch themes freely:

```yaml
theme: docs
themeConfig:
  tokens:
    accent: "#8b5cf6"
    fontSans: "'Inter', system-ui, sans-serif"
    radius: "12px"
    dark:
      accent: "#a78bfa"
```

### 2. Zero-Config Auto-Discovery (`custom.css` / `style.css`)
Simply drop `custom.css` or `style.css` in your content directory (or declare `customCss:` in `config.yaml`). VoluDoc automatically injects it into every generated page `<head>`, bundles it in static exports/ZIPs, and previews it live in VoluDoc Studio.

```css
/* content/custom.css */
:root {
  --volu-accent: #8b5cf6;
  --volu-radius: 16px;
}

.prose h1 {
  letter-spacing: -0.03em;
}
```

---

## Native Mermaid Diagram Support

The compiler includes built-in, zero-configuration support for **[Mermaid.js](https://mermaid.js.org/)** diagrams. Simply write standard fenced markdown code blocks with the `mermaid` language identifier:

### Example: Architecture Flowchart
````markdown
```mermaid
graph TD
  Client[Browser / CLI] --> Gateway[API Gateway]
  Gateway --> Auth[Auth Service]
  Gateway --> Engine[Compiler Engine]
  Engine --> S3[(Static Storage)]
```
````

### Example: Sequence Diagram
````markdown
```mermaid
sequenceDiagram
  autonumber
  User->>Compiler: Ingest Markdown Folder
  Compiler->>Scanner: Scan Files & Extract Frontmatter
  Compiler->>LinkEngine: Validate Links & Anchors
  Compiler->>Theme: Render HTML Pages & Inject Mermaid
  Theme-->>User: Ready-to-Deploy Static Site
```
````

All 10 themes (7 built-in plus `@volulabs/voludoc-themes`) automatically style Mermaid diagrams, ensure responsive overflow scrolling, and support dark/light theme switching out of the box.

---

## Configuration Specification (`config.yaml`)

A YAML configuration file (`config.yaml`, `config.yml`, `site.yaml`, or `site.yml`) provides global presentation settings, dynamic collection queries, link integrity rules, search index parameters, and navigation structures.

### Comprehensive `config.yaml` Reference

```yaml
# ==========================================================
# 1. General Site Metadata & Production Hosting
# ==========================================================
title: Developer Documentation
description: Official guides, API references, and tutorials
theme: docs                        # Built-in ID, @volulabs/voludoc-themes/*, or local theme folder
siteUrl: https://docs.mybrand.com  # Public origin for sitemap.xml, rss.xml, and canonical URLs
baseUrl: /docs                     # Subpath prefix (e.g. /my-repo on GitHub Pages; omit for root)
cleanUrls: true                    # Emit /guides/setup/ instead of /guides/setup.html
ogImage: assets/social-card.png    # Default OpenGraph / Twitter card image
generateTagPages: true             # Auto-generate /tags/ archive pages (default: true)
generateLlmsTxt: true              # Auto-generate llms.txt site index for AI crawlers (default: true)
customCss: custom.css              # Custom stylesheet path or array of paths (e.g. [custom.css, brand.css])

# Optional dismissible site-wide announcement banner
announcement:
  id: v0-1-launch
  text: "VoluDoc v0.1 is out with the Visual Homepage Builder and 10 themes."
  linkText: "Read the release notes"
  linkHref: /changelog/
  dismissible: true
  variant: info                    # 'info' | 'accent' | 'warning'

# Optional static HTML redirect pages (old path -> destination URL)
redirects:
  /old-guide: /guides/setup
  /legacy/api.html: /api/reference

# ==========================================================
# 2. Ordering & Automatic Discovery Controls
# ==========================================================
ordering:
  foldersFirst: true               # Place folders/sections before standalone pages (default: true)

# Control automatic fallback discovery for files not explicitly listed in navigation:
autoDiscovery:
  enabled: true                    # Set to false to ONLY show items declared in navigation
  exclude:                         # Folders or path prefixes to exclude from automatic sidebar discovery
    - posts                        # Exclude posts folder from auto discovery
    - drafts/*                     # Exclude drafts
    - internal/**                  # Exclude internal documents

# ==========================================================
# 3. Link & Anchor Integrity Engine
# ==========================================================
links:
  validate: true                   # Enable internal link and anchor (#section) validation (default: true)
  onBrokenLink: warn               # Action on broken internal link: 'warn' | 'error' | 'ignore' (default: 'warn')
  rewriteRelativeLinks: true       # Rewrite relative .md file paths to canonical clean slugs in compiled output

# ==========================================================
# 4. Media Asset Verification
# ==========================================================
assets:
  validate: true                   # Verify existence of referenced local images/media (default: true)

# ==========================================================
# 5. Heading-Level Search Index Generator
# ==========================================================
search:
  enabled: true                    # Generate tokenized search index (default: true)
  indexHeadings: true              # Create granular search records for H2-H4 subheadings (default: true)
  minHeadingDepth: 2               # Minimum heading level to index (default: 2 / H2)
  maxHeadingDepth: 4               # Maximum heading level to index (default: 4 / H4)
  maxSnippetLength: 240            # Max characters per searchable excerpt snippet (default: 240)

# ==========================================================
# 6. Navigation Hierarchy & Dynamic Collection Queries
# ==========================================================
navigation:
  # Pattern A: Virtual Navigation Group (organizational container)
  - title: Getting Started
    icon: 📖
    description: Core installation and quickstart guides
    children:
      - source: guides/01-installation.md
        title: Quick Setup
        badge: START
      - source: guides/02-architecture.md
        title: System Overview

  # Pattern B: Dynamic Collection Query (auto-populates from metadata)
  - title: Latest Engineering Posts
    icon: ⚡
    badge: NEW
    query:
      filter:
        kind: post                 # Filter by kind: 'page' | 'post' | 'collection'
        categories: [engineering]  # Match any specified category (case-insensitive)
        tags: [typescript, rust]   # Match any specified tag
        publishedAfter: 2026-01-01 # ISO 8601 date filtering (inclusive)
      sort:
        field: publishedAt         # Sort field: 'publishedAt' | 'title' | 'order'
        direction: desc            # Sort direction: 'desc' | 'asc'
      limit: 5                     # Maximum items to include in this group

  # Pattern C: Folder Source with Curated Explicit Children
  - source: tutorials
    title: Interactive Tutorials
    icon: 🎓
    children:
      - source: tutorials/beginner.md
      - source: tutorials/advanced.md

  # Pattern D: Source-backed Page with Custom Badge & Icon
  - source: about.md
    title: About Us
    icon: 👤
    badge: TEAM

  # Pattern E: External Navigation Link Override
  - title: GitHub Repository
    icon: 🐙
    href: https://github.com/example/repo
```

---

### Navigation Configuration Options Table

| Property | Type | Description |
|---|---|---|
| `source` | `string` | Relative path to a Markdown file or folder in your content directory. |
| `title` | `string` | Display title for the navigation item, group, or section. |
| `description` | `string` | Optional subtitle or description tooltip. |
| `icon` | `string` | Emoji or icon identifier displayed next to the title (e.g. `⚡`, `🚀`, `book`). |
| `badge` | `string` | Highlight badge text displayed beside the item (e.g. `NEW`, `BETA`, `START`). |
| `hidden` | `boolean` | Hide this item or group from the sidebar (`true` or `false`). |
| `order` | `number` | Explicit sorting weight (lower numbers appear first). |
| `href` | `string` | Custom link URL (for external links or custom routes). |
| `query` / `collection` | `CollectionQuery` | Dynamic query to populate child items automatically based on frontmatter. |
| `children` | `NavigationConfigItem[]` | Explicit nested child navigation items. |

---

### Dynamic Collection Query Syntax

Dynamic collection queries allow you to automatically assemble navigation groups and collection pages without maintaining manual links:

```yaml
query:
  filter:
    kind: post                     # 'page' | 'post' | 'collection'
    categories: ['Engineering']   # Array of category names to match
    tags: ['compiler', 'release']  # Array of tags to match
    publishedAfter: '2026-01-01'   # Only items published on or after this date
    publishedBefore: '2026-12-31'  # Only items published on or before this date
  sort:
    field: publishedAt             # 'publishedAt' | 'title' | 'order'
    direction: desc                # 'desc' (newest / Z-A) or 'asc' (oldest / A-Z)
  limit: 10                        # Limit total matching items
  pageSize: 5                      # Chunk size for pagination
```

---

## Frontmatter Metadata Specification

The compiler parses YAML frontmatter and validates it according to the content `kind`:

### 1. `kind: page` (Standard Document)

```md
---
title: Installation Guide
description: How to install and configure the CLI tool
order: 1
hidden: false
slug: setup
layout: doc
redirect_from:
  - /install
  - /getting-started/install
---

# Installation Guide
Welcome to the documentation...
```

### 2. `kind: post` (Blog / Article)

```md
---
kind: post
title: Introducing Version 0.1
publishedAt: 2026-08-24
categories:
  - Releases
  - Engineering
tags:
  - compiler
  - typescript
---

# Introducing Version 0.1
Today we are excited to release...
```

### 3. `kind: collection` (Dynamic Content Query)

Curated collections render clean static cards by default with zero extra client JS. Add `showFilters: true` (or granular `{ search, categories, tags, sort }`) to opt into an interactive client-side filter bar, and `showQuerySummary: true` to display the active query caption:

```md
---
kind: collection
title: Engineering Articles
filter:
  kind: post
  categories:
    - Engineering
  tags:
    - typescript
  publishedAfter: 2026-01-01
sort:
  field: publishedAt
  direction: desc
limit: 10
pageSize: 5
showFilters: true          # Optional: true, or { search: true, categories: true, tags: true, sort: true }
showQuerySummary: false    # Optional: show "Kind: post · Category: Engineering..." line
---

# Engineering Articles
Browse the latest engineering articles below:
```

### 4. Visual Homepage Sections (`sections:`)

Build structured marketing, product, portfolio, or studio homepages directly in `index.md` frontmatter—or edit them visually using the **Page Builder** in VoluDoc Studio. Supports 14 responsive section types: `hero`, `logos`, `stats`, `features`, `split`, `steps`, `testimonials`, `pricing`, `faq`, `gallery`, `about`, `latest-posts`, `cta`, and `contact`.

```yaml
---
title: Acme Cloud
sections:
  - type: hero
    eyebrow: "Built for speed"
    title: "Write Markdown. Ship websites."
    subtitle: "Docs, blogs, and landing pages from one folder."
    primaryCta: { label: "Get Started", href: "./getting-started.md" }
  - type: features
    title: "Everything you need"
    columns: 3
    items:
      - icon: "⚡"
        title: "Zero-config builds"
        description: "Fast static HTML with search, RSS, and sitemap."
  - type: latest-posts
    title: "From the blog"
    limit: 3
  - type: cta
    title: "Ready to launch?"
    buttonLabel: "Start Free"
    buttonHref: "./pricing.md"
---
```

### 5. Reusable Markdown Includes (`<!-- @include -->`)

Reuse shared disclaimers, install snippets, or callouts across multiple pages with HTML comment includes. Any file or folder prefixed with `_` (such as `_partials/`) is automatically excluded from published routes and sidebars:

```markdown
<!-- @include: ./_partials/install-note.md -->
```

---

## Output Manifest Schema (`content-manifest.json`)

The output manifest is fully structured, self-contained, and ready for static site generators or web applications:

```json
{
  "title": "Developer Documentation",
  "description": "Official guides, API references, and tutorials",
  "baseUrl": "/docs",
  "generatedAt": "2026-08-25T02:00:00.000Z",
  "stats": {
    "totalPages": 8,
    "totalPosts": 4,
    "totalCollections": 2,
    "totalSections": 3,
    "hiddenPages": 1
  },
  "content": [
    {
      "id": "guides/installation",
      "kind": "page",
      "sourcePath": "content/guides/01-installation.md",
      "relativePath": "guides/01-installation.md",
      "slug": "guides/installation",
      "title": "Installation Guide",
      "description": "How to install and configure the CLI tool",
      "excerpt": "Install the CLI via npm and configure your first content folder.",
      "readingTime": { "minutes": 2, "words": 340 },
      "toc": [
        { "id": "prerequisites", "title": "Prerequisites", "level": 2, "slug": "prerequisites" },
        { "id": "npm-install", "title": "NPM Install", "level": 2, "slug": "npm-install" }
      ],
      "links": ["guides/architecture"],
      "backlinks": ["index"],
      "content": "# Installation Guide\n..."
    }
  ],
  "navigation": [ ... ],
  "assets": [
    {
      "id": "assets/diagram.png",
      "sourcePath": "content/assets/diagram.png",
      "relativePath": "assets/diagram.png",
      "mimeType": "image/png",
      "size": 14280
    }
  ],
  "searchIndex": [
    {
      "id": "guides/installation#npm-install",
      "documentId": "guides/installation",
      "title": "Installation Guide",
      "heading": "NPM Install",
      "url": "/docs/guides/installation#npm-install",
      "content": "Run npm install -g voludoc to get started.",
      "tokens": ["run", "npm", "install", "voludoc", "started"]
    }
  ],
  "diagnostics": [ ... ]
}
```

---

## Programmatic TypeScript API

### Node.js Filesystem Compilation

```typescript
import { compileContent } from './src/core/compiler.js';

const result = await compileContent({
  contentDir: './content',
  configPath: './content/config.yaml',
  outputPath: './dist/content-manifest.json',
  onDiagnostic: (diag) => console.warn(`[${diag.level}] ${diag.message}`),
});

console.log(`Successfully compiled ${result.manifest.stats.totalPages} pages.`);
```

### In-Memory Virtual Compilation (Browser / Testing)

```typescript
import { compileContent } from './src/core/compiler.js';

const result = await compileContent({
  contentDir: 'content',
  virtualFiles: {
    'content/config.yaml': 'title: In-Memory Docs\n',
    'content/index.md': '# Welcome\nWelcome to the virtual documentation.',
    'content/guides/setup.md': '# Setup\nCheck [Home](../index.md).',
  },
});
```

### Client-Side Search Querying

```typescript
import { searchContent } from './src/core/search-index.js';

const results = searchContent(manifest.searchIndex, 'installation setup', { limit: 5 });
results.forEach(({ record, score, snippetHtml }) => {
  console.log(`${record.title} (${score}): ${record.url}`);
});
```

---

## Testing & Quality Assurance

The codebase maintains a 100% pass rate across **31 Vitest suites (176 tests)** covering the core compiler, static site generator, themes, homepage sections, collections, includes, redirects, deploy presets, and Studio presets:

```bash
# Run all unit and integration tests
npm test
# or
npx vitest run
```

### Test Suite Coverage

- **Core Compiler, Themes, SEO & CLI**: `tests/core/` (scanner, Markdown/frontmatter, TOC, link & anchor integrity, relative link rewriting, assets, resolver, collections & pagination, ordering, navigation, search index, incremental caching, diagnostics, includes, redirects, announcement banner, homepage sections & opt-in collection filters, composable template engine, `--volu-*` design tokens, folder themes, `@volulabs/voludoc-themes`, clean URLs, `sitemap.xml`, `rss.xml`, `llms.txt`, tag archives, deploy presets, and CLI scaffolding)
- **Studio**: `tests/studio/` (local folder loader and interactive tutorial & starter preset compilation with zero errors)

