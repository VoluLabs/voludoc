---
title: "Folder Structure & Architecture"
description: "How VoluDoc maps folder hierarchies, subdirectories, and index files directly into website navigation."
layout: doc
order: 3
tags: [architecture, folders, navigation, config]
---

# Folder Structure & Architecture

VoluDoc follows a **content-first file system convention**. The way you organize files and folders on your computer is how your website's navigation tree is automatically generated.

---

## Standard Project Layout

Here is what a typical VoluDoc repository looks like:

```text
my-website/
├── config.yaml          # Optional: Site title, theme, and navigation settings
├── index.md             # The homepage (rendered at / or index.html)
├── getting-started/     # Subfolder creating a navigation section
│   ├── index.md         # Section landing page
│   ├── install.md       # Page at /getting-started/install.html
│   └── config.md        # Page at /getting-started/config.html
├── guides/
│   ├── deployment.md
│   └── plugins.md
├── assets/              # Images, diagrams, and static media
│   ├── logo.svg
│   └── architecture.png
├── layouts/             # Optional custom page layouts (e.g. landing.html, post.html)
│   └── landing.html
├── components/          # Optional reusable HTML partials/shortcodes
│   └── callout-card.html
├── theme/               # Optional in-repo custom theme (or .voludoc/theme/)
│   ├── theme.yaml
│   └── layout.html
├── style.css            # Optional custom CSS styling overrides
└── script.js            # Optional custom client JavaScript widgets
```

---

## How URLs and Slugs Are Generated

VoluDoc maps file paths to clean web URLs predictably:

| Markdown File Path | Generated HTML Output | Web URL Path |
| :--- | :--- | :--- |
| `index.md` | `index.html` | `/` |
| `about.md` | `about.html` | `/about` |
| `guides/intro.md` | `guides/intro.html` | `/guides/intro` |
| `guides/index.md` | `guides/index.html` | `/guides/` |
| `api/v1/auth.md` | `api/v1/auth.html` | `/api/v1/auth` |

---

## Ordering Your Navigation Menu

VoluDoc gives you 3 flexible ways to order pages in the sidebar navigation:

### 1. Numeric Filename Prefixes (Automatic)
Name your files with numbers like `01-getting-started.md`, `02-architecture.md`, `03-deployment.md`. VoluDoc strips the numeric prefixes from the title and URL while using them to order your sidebar naturally.

### 2. Frontmatter `order` Attribute
Add an `order: 1` or `order: 10` field inside the YAML header of each file:
```yaml
---
title: Quickstart Guide
order: 1
---
```

### 3. Explicit `config.yaml` Navigation (Total Control)
Define the exact hierarchy and nesting in `config.yaml`:

```yaml
title: "Developer Platform"
theme: "developer"

navigation:
  - source: index.md
    title: "Overview"
  - title: "Getting Started"
    items:
      - source: getting-started/install.md
        title: "Installation"
      - source: getting-started/config.md
        title: "Configuration"
  - title: "API Reference"
    items:
      - source: api/authentication.md
      - source: api/endpoints.md
```

---

## Multilingual Content Organization (i18n)

When publishing in multiple languages, VoluDoc supports a **directory-based localization strategy**:

### 1. Root as Default Locale (Recommended)
Place your default language at the root, and additional languages in dedicated subdirectories:

```text
my-website/
├── config.yaml
├── index.md             # Default language (English) -> /index.html
├── guides/
│   └── install.md       # Default language -> /guides/install.html
├── vi/                  # Dedicated Vietnamese folder
│   ├── index.md         # -> /vi/index.html
│   └── guides/
│       └── install.md   # -> /vi/guides/install.html
├── fr/                  # Dedicated French folder
│   └── index.md         # -> /fr/index.html
└── es/                  # Dedicated Spanish folder
    └── index.md         # -> /es/index.html
```

### 2. Symmetric Language Folders
You can also organize all content into language-named folders (`en/`, `vi/`, `fr/`, `es/`). The configured `defaultLocale` (e.g. `en`) is automatically compiled to the root (`/index.html`).

:::tip CONFIG FILE IS OPTIONAL
If you do not create a `config.yaml`, VoluDoc automatically scans your folder, uses the directory name as the site title, and auto-discovers all Markdown files alphabetically or by numeric prefix!
:::

Next, learn how to enrich your Markdown documents with frontmatter in **[Step 4: Writing Markdown & Frontmatter](03-markdown-and-frontmatter.md)**.
