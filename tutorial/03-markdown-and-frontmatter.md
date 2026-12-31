---
title: "Writing Markdown & Frontmatter"
description: "Master YAML frontmatter metadata, page layouts, author details, dates, tags, and rich formatting."
layout: doc
order: 4
tags: [markdown, frontmatter, yaml, metadata]
---

# Writing Markdown & Frontmatter

VoluDoc takes standard [CommonMark](https://commonmark.org) and GitHub Flavored Markdown (GFM) and enhances it with **YAML Frontmatter** metadata.

---

## What is Frontmatter?

Frontmatter is a block of YAML enclosed by triple dashes (`---`) at the very top of your Markdown file. It allows you to specify page metadata, SEO titles, descriptions, custom layouts, author credits, and publish dates.

Here is an example:

```markdown
---
title: "Getting Started with Distributed Cache"
description: "A comprehensive guide to configuring Redis clusters and replication."
layout: doc
order: 2
author: "Alex Morgan"
publishedAt: 2026-08-29
categories: [architecture, backend]
tags: [redis, caching, scalability]
draft: false
---

# Getting Started with Distributed Cache

Content begins right here...
```

---

## Supported Frontmatter Fields

| Field | Type | Description |
| :--- | :--- | :--- |
| `title` | `string` | The page title (displayed in `<title>`, OpenGraph cards, and the page header). |
| `description` | `string` | Short description used for SEO and summary cards. |
| `layout` | `string` | Page layout style: `doc`, `post`, `profile`, `landing`, or `minimal`. |
| `order` | `number` | Position in navigation lists and sidebar trees. |
| `publishedAt` | `date` | Publication date (formatted automatically on blog and article layouts). |
| `author` | `string` | Name or handle of the author. |
| `ogImage` / `cover` | `string` | Social share card image (`og:image` and `twitter:image`), overriding the site-wide `ogImage` in `config.yaml`. |
| `tags` | `string[]` | Array of keywords for search indexing and automatically generated `/tags/` archive pages. |
| `categories` | `string[]`| Topic grouping for collection pages. |
| `redirect_from` | `string[]` | Legacy paths that generate static HTML redirect pages pointing to this document. |
| `showFilters` | `boolean \| object` | On `kind: collection` pages, opts into the interactive client-side filter bar (`true` or `{ search, categories, tags, sort }`). |
| `sections` | `Section[]` | Structured homepage/landing sections editable in YAML or visually in Studio's Page Builder. |
| `draft` | `boolean` | When set to `true`, excludes the page from production builds. |

---

## Frontmatter Inheritance & Defaults

If you don't provide a `title` in your frontmatter, VoluDoc will intelligently extract the first `# Top Level Heading` in your document.

If no heading exists, VoluDoc formats the file name (e.g. `user-guides.md` &rarr; *"User Guides"*).

---

## Special Page Layouts

VoluDoc supports specialized layouts tailored for different content archetypes:

### 1. `layout: doc` (Default)
Standard documentation layout with a collapsible sidebar, table of contents on the right, and previous/next page footer buttons.

### 2. `layout: post`
Article or blog post layout displaying author avatars, estimated reading time, publication dates, and tag badges.

### 3. `layout: profile`
Hero portfolio layout featuring a circular avatar, bio summary, social links (GitHub, LinkedIn, X/Twitter, email), and featured project highlights.

```yaml
---
layout: profile
name: Alex Morgan
bio: Software Engineer & Open Source Contributor
avatar: https://example.com/avatar.jpg
socials:
  github: https://github.com/username
  linkedin: https://linkedin.com/in/username
  email: alex@example.com
---
```

---

## Rich Markdown & Raw HTML Support

VoluDoc provides comprehensive support for standard Markdown, GitHub Flavored Markdown (GFM), and raw inline or block HTML:

### 1. Raw Inline HTML Elements
You can freely use semantic HTML tags inline without escaping:
- Badges and colored spans: `<span style="background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-weight: 600;">v2.4 LTS</span>`
- Keyboard shortcuts: `<kbd>Cmd</kbd> + <kbd>K</kbd>` or `<kbd>Ctrl</kbd> + <kbd>P</kbd>`
- Text annotations: `<mark>highlighted term</mark>` and `<abbr title="Static Site Generator">SSG</abbr>`

### 2. Collapsible Details & Summary Blocks
Native interactive collapsible disclosure widgets render seamlessly:

```html
<details>
  <summary>Click to expand advanced developer options</summary>
  <p>Inside this native HTML <code>&lt;details&gt;</code> container, you can include any markdown content, code snippets, or inline elements!</p>
  <ul>
    <li>Option A: Incremental static re-compilation</li>
    <li>Option B: Direct memory hot-reloading</li>
  </ul>
</details>
```

### 3. Task Lists & GFM Tables

- [x] Full CommonMark specification compliance
- [x] Raw HTML inline tags and attributes (<kbd>&lt;span&gt;</kbd>, <kbd>&lt;kbd&gt;</kbd>, <kbd>&lt;mark&gt;</kbd>)
- [x] Collapsible <kbd>&lt;details&gt;</kbd> and <kbd>&lt;summary&gt;</kbd> blocks
- [x] Reference-style links & images
- [ ] Experimental WebAssembly plugins

---

## Dynamic Collections & Opt-In Filters (`kind: collection`)

Create automatically curated feeds of posts or pages using `kind: collection` with `filter`, `sort`, and `limit`. By default, VoluDoc renders clean static cards with zero extra UI; add `showFilters: true` (or granular `{ search, categories, tags, sort }`) whenever you want readers to filter the list interactively:

```yaml
---
kind: collection
title: Engineering Posts
filter:
  kind: post
  categories: [engineering]
sort:
  field: publishedAt
  direction: desc
limit: 10
showFilters: true        # Optional: opt into interactive search, tag pills & sorting
showQuerySummary: false  # Optional: display the active filter summary line
---

Curated feed of recent engineering articles.
```

---

## Reusable Markdown Includes (`<!-- @include -->`)

Share disclaimers, installation commands, or notices across multiple documents without copy-pasting. Prefix partial files or folders with `_` (for example `_partials/install-note.md`) so VoluDoc automatically keeps them out of published routes and navigation trees:

```markdown
<!-- @include: ./_partials/install-note.md -->
```

VoluDoc resolves nested includes at compile time, detects circular includes automatically, and flags missing partial files during `voludoc check`.

---

## Static Page Redirects (`redirect_from`)

Moving or renaming a page? Add `redirect_from` in frontmatter so old bookmarks and search results keep working via clean static HTML redirect pages:

```yaml
---
title: Quickstart Guide
redirect_from:
  - /old-setup
  - /guides/getting-started
---
```

For site-wide or external redirects, you can also add a `redirects:` map in `config.yaml`.

Next, let's explore diagrams and callouts in **[Step 5: Mermaid Diagrams & Callouts](04-diagrams-and-callouts.md)**.
