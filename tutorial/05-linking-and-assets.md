---
title: "Links, Assets & Media"
description: "Automatic relative Markdown link rewriting, heading anchor verification, binary asset bundling, favicons, and custom CSS/JS loading."
layout: doc
order: 6
tags: [links, images, assets, favicon, anchors, verification]
---

# Links, Assets & Media

One of the biggest pain points when publishing Markdown on the web is maintaining relative file links, heading anchors, images, and static assets. **VoluDoc automates link resolution, asset bundling, and broken-link auditing.**

---

## 1. Automatic Relative Markdown Link Rewriting

Write links using standard relative `.md` paths so they work natively in VS Code, Obsidian, GitHub, and your VoluDoc website:

```markdown
Read the [Installation Guide](01-installation.md).
Learn about [Folder Structure](02-folder-structure.md#standard-project-layout).
```

During compilation, VoluDoc automatically:
1. Validates that the target file exists.
2. Rewrites `.md` targets to final HTML routes (e.g. `01-installation.html`), respecting `baseUrl` and active locale prefixes.
3. Verifies that `#section-name` anchors match real headings in the target document.
4. Builds an internal backlink and dependency graph.

---

## 2. Heading Anchor Resolution

Every heading (`#`, `##`, `###`) automatically receives a deterministic slug ID:

```markdown
## Standard Project Layout
```

Generates `#standard-project-layout`, which you can link to locally or across pages:

```markdown
[Jump to Layout](#standard-project-layout)
[Jump to Remote Section](02-folder-structure.md#standard-project-layout)
```

---

## 3. Binary & Text Static Asset Bundling

Drop images (`.png`, `.jpg`, `.webp`, `.gif`, `.svg`), PDFs, fonts, or downloadable files anywhere inside your content folder (for example under `assets/` or `images/`):

```text
my-docs/
├── index.md
├── favicon.svg
└── assets/
    ├── hero.png
    └── architecture.svg
```

Reference them directly with standard Markdown image syntax:

```markdown
![System Architecture Diagram](assets/architecture.svg)
```

During `voludoc export` and `voludoc serve`, VoluDoc reads both **binary** and **text** assets from disk, copies them intact to your output directory, and serves them with accurate MIME types.

---

## 4. Favicons (`favicon` Config or Auto-Detection)

VoluDoc automatically injects `<link rel="icon" ...>` into every page:
- **Zero-config auto-detection**: Place `favicon.svg`, `favicon.png`, or `favicon.ico` in your content root or `assets/` folder.
- **Explicit configuration**: Set a custom path or URL in `config.yaml`:

```yaml
favicon: "assets/brand-icon.svg"
```

---

## 5. Custom CSS & Client JavaScript (`customCss` / `customJs`)

Need small styling tweaks or a lightweight analytics/widget script without touching themes?

- **Auto-discovery**: Any `.css` file (such as `style.css` or `custom.css`) and `script.js` / `custom.js` in your content folder are automatically discovered and included.
- **Explicit config**: Control the exact files or external URLs in `config.yaml`:

```yaml
customCss:
  - "style.css"
customJs:
  - "custom.js"
```

---

## 6. Link & Asset Audit Diagnostic Tool

Run `voludoc check` before publishing to verify every internal link, `#anchor`, and image reference:

```bash
npx voludoc check ./content --strict
```

If anything is missing, VoluDoc reports the exact file, line number, and target so you can fix it before deploying.

Next, learn how to pick plug-and-play themes, customize `--volu-*` design tokens, and build reusable components in **[Step 7: Themes, Tokens & Components](06-themes-and-styling.md)**.
