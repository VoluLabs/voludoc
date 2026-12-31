---
title: "Live Preview & Link Auditing"
description: "Develop locally with SSE browser auto-reload and run automated link, anchor, and asset diagnostics in CI/CD."
layout: doc
order: 8
tags: [dev-server, live-preview, sse, auditing, diagnostics, ci-cd]
---

# Live Preview & Link Auditing

Before publishing to production, VoluDoc gives you two fast developer tools: a **live-reloading local dev server** for writing, and an **automated static auditor** for catching broken links and missing assets before merge.

---

## 1. Local Live-Reloading Preview Server (`voludoc serve`)

Start the development server on any Markdown folder:

```bash
npx voludoc serve ./content
```

VoluDoc will:
1. Read `config.yaml` (including your configured `theme:`, `--volu-*` design tokens, locales, `cleanUrls`, and custom CSS/JS).
2. Boot a lightweight HTTP server on `http://localhost:3000`.
3. Watch Markdown files, images, layouts, components, `config.yaml`, **and any external local theme folder** referenced via `--theme ./my-theme` or `config.yaml` (`theme.yaml`, `layouts/`, `components/`, `styles/`, `scripts/`).
4. Recompile in milliseconds and push an instant **Server-Sent Events (SSE)** reload signal via `/__voludoc_reload` so open browser tabs refresh automatically—with no WebSocket bundler required.

```text
⚡ VoluDoc Dev Server running at: http://localhost:3000/
📁 Serving content from: /my-repo/content
🎨 Watching theme folder: /my-repo/my-theme
👀 Live watching for edits (browser auto-reload enabled)...
```

### Useful Dev Server Flags

```bash
# Custom port and host
npx voludoc serve ./content --port 8080 --host 127.0.0.1

# Preview with a built-in, npm, or local Astro-style folder theme (with live reload!)
npx voludoc serve ./content --theme developer
npx voludoc serve ./content --theme @volulabs/voludoc-themes/landing
npx voludoc serve ./content --theme ./my-theme

# Simulate a subpath deployment (e.g. GitHub Pages project site)
npx voludoc serve ./content --base-url /my-repo/
```

---

## 2. Link, Include & Asset Integrity Auditing (`voludoc check`)

Broken links, missing images, and unresolved includes erode reader trust. Run `voludoc check` to audit your entire content repository statically (defaults to `.` when no path is provided):

```bash
npx voludoc check ./content
```

The diagnostic engine verifies:
- **Internal Link Integrity**: Every `[label](path.md)` resolves to an existing document.
- **Heading Anchor Existence**: Every `#section-name` hash matches an actual heading ID in the target page.
- **Image & Asset References**: Every relative image or media path exists on disk.
- **Reusable Includes**: Every `<!-- @include: ... -->` target exists and has no circular loops.
- **Frontmatter & Config Validation**: Flags malformed YAML or invalid `config.yaml` navigation entries.

---

## 3. CI/CD Integration (`--strict`, `--fail-on-broken-links` & `--format github`)

By default, `voludoc check` exits with status code `1` whenever broken links, missing assets, or broken includes are found. Add it to pull request workflows so broken links never reach production:

```bash
# Default: fails on errors, broken links, missing assets, or broken includes
npx voludoc check ./content

# Warn on broken links without failing exit code
npx voludoc check ./content --no-fail-on-broken-links

# Exit with status code 1 on ANY warning or error
npx voludoc check ./content --strict

# Output native GitHub Actions annotations
npx voludoc check ./content --format github --strict

# Output machine-readable JSON for custom tooling
npx voludoc check ./content --format json
```

With `--format github`, VoluDoc emits native `::error file=...,line=...::...` workflow annotations directly inside GitHub Pull Request diffs.

---

## 4. Visual Authoring in VoluDoc Studio

Prefer editing in the browser with live preview? **VoluDoc Studio** runs 100% client-side on any local folder or starter project and includes:
- **Page Builder**: Switch any homepage (`index.md`) between **Markdown** and **Visual Builder** to add, reorder, and edit all 14 homepage section blocks with starter blueprints.
- **Quick-Open (`Cmd/Ctrl+K`)**: Jump straight to any Markdown file or config instantly.
- **Visual Site Settings**: Configure title, description, theme, `baseUrl`, `siteUrl`, `cleanUrls`, and announcement banner without hand-editing YAML.
- **Drag-and-Drop / Paste Images**: Drop or paste screenshots right into the editor to save them to `assets/` and insert Markdown image syntax automatically.
- **File Management & Auto-Saved Drafts**: Rename or duplicate files from the sidebar, with edits persisted locally in your browser until you export or save back to disk.

Next, learn about automatic production SEO outputs and one-command GitHub Pages publishing in **[Step 9: Production SEO & GitHub Pages](08-github-pages-deployment.md)**.
