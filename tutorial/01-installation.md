---
title: "Installation & CLI Reference"
description: "Install VoluDoc via npm or npx, pick a starter template, and master all CLI commands and flags."
layout: doc
order: 2
tags: [getting-started, cli, install, npx, packages]
---

# Installation & CLI Reference

Getting started with **VoluDoc** requires only [Node.js](https://nodejs.org) (version 18 or higher). The core engine has just 3 lightweight runtime dependencies, installs in seconds, and works cleanly with `npx`, `npm`, `pnpm`, or `bun`.

---

## 1. Run Instantly with `npx` (No Install Needed)

Create and preview your first website in under 60 seconds:

```bash
# Scaffold a new site in 'my-site'
npx voludoc init my-site

# Enter the directory
cd my-site

# Start the live-reloading preview server
npx voludoc serve .
```

VoluDoc boots a local server at `http://localhost:3000` with automatic browser reloading whenever you save a Markdown file, asset, or `config.yaml`.

---

## 2. Installing `voludoc` or `@volulabs/voludoc`

VoluLabs publishes the exact same core engine under two synced package names—choose whichever style you prefer:

```bash
# Short package name (convenience wrapper)
npm install -g voludoc

# Scoped organization package (core engine)
npm install -g @volulabs/voludoc
```

Both packages expose the exact same CLI binaries: **`voludoc`** and the short alias **`volu`**.

```bash
voludoc --version
volu --help
```

### Add to an Existing Repository (Recommended for Teams)

```bash
npm install --save-dev @volulabs/voludoc
```

Add scripts to your `package.json`:

```json
{
  "scripts": {
    "docs:dev": "voludoc serve ./docs",
    "docs:build": "voludoc export ./docs --output ./public",
    "docs:check": "voludoc check ./docs --strict"
  }
}
```

### Optional Companion Packages

Themes and the visual Studio UI are kept cleanly separate so the core engine stays ultra-light:

```bash
# Optional: extra plug-and-play themes (Landing Page, Editorial Magazine, Product Changelog)
npm install --save-dev @volulabs/voludoc-themes

# Optional: local browser-based visual editor & live preview Studio
npx @volulabs/voludoc-studio
```

Learn more about the package architecture in **[Step 12: Packages, Studio & API](11-ecosystem-and-api.md)**.

---

## 3. Scaffolding Starter Projects & Folder Themes

Use `voludoc init --template` to initialize with a ready-made starter structure:

```bash
# Technical documentation portal (default)
npx voludoc init my-docs --template docs --title "Acme Docs"

# Product or small business landing page (hero, features, steps, newsletter & contact forms)
npx voludoc init my-landing --template landing --title "Acme Studio"

# Editorial magazine & blog publication
npx voludoc init my-journal --template magazine --title "Acme Journal"

# Product changelog & release timeline
npx voludoc init my-releases --template changelog --title "Acme Releases"

# Developer hub, personal portfolio, minimal notebook, or API reference
npx voludoc init my-dev-hub --template developer
npx voludoc init my-portfolio --template portfolio
npx voludoc init my-notes --template minimal
npx voludoc init my-api --template api
```

Want to build your own Astro-style multi-file theme? Scaffold a starter theme folder in one command:

```bash
npx voludoc theme init ./my-theme --name "My Custom Theme" --category docs
```

This generates `theme.yaml`, `layouts/`, `components/`, `styles/`, and `scripts/` wired to `--volu-*` design tokens, ready for instant live preview with `npx voludoc serve ./content --theme ./my-theme`.

---

## 4. Complete CLI Command Reference

| Command | Aliases | Purpose |
| :--- | :--- | :--- |
| `voludoc init [dir]` | — | Scaffold a starter project (`--template docs\|landing\|magazine\|changelog\|portfolio\|developer\|minimal\|api`, `--title`) |
| `voludoc theme init <dir>` | — | Scaffold an Astro-style multi-file theme folder (`--id`, `--name`, `-c/--category`, `--author`) |
| `voludoc serve [dir]` | `dev` | Start local preview server with live SSE auto-reload for content and external theme folders (`-p/--port`, `-h/--host`, `-t/--theme`, `-c/--config`, `--css`, `--base-url`) |
| `voludoc export <dir>` | `generate`, `site` | Build a complete static HTML website with SEO files, tag archives, and `llms.txt` (`-o/--output`, `-t/--theme`, `-c/--config`, `--css`, `--cname`, `--base-url`, `--site-url`, `--clean-urls`, `--github-workflow`) |
| `voludoc check <dir>` | — | Audit internal links, `#anchors`, and missing images (`-c/--config`, `--format terminal\|json\|github`, `--strict`) |
| `voludoc build <dir>` | — | Compile content into a normalized JSON manifest and search index (`-o/--output`, `--search-index`, `--no-search-index`, `--stdout`, `--strict`, `-s/--silent`) |
| `voludoc watch <dir>` | — | Incrementally rebuild the JSON manifest whenever content files change (`-c/--config`, `-o/--output`) |
| `voludoc init-gh-pages` | — | Generate `.github/workflows/deploy.yml` for automated GitHub Pages deployment (`-b/--branch`, `--cname`) |

:::tip THEME RESOLUTION ORDER
If you omit `--theme`, `voludoc serve` and `voludoc export` automatically read `theme:` from your `config.yaml` (supporting built-in IDs, local theme folders, and installed npm theme packages). Passing `--theme` on the CLI overrides `config.yaml` for that run.
:::

Next, see how your folder layout becomes your website navigation in **[Step 3: Folder Structure & Navigation](02-folder-structure.md)**.
