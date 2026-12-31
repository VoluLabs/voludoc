---
title: "Multilingual & Multi-Locale Websites"
description: "Author documentation in multiple languages with language dedicated subfolders, auto-mapped sidebars, language pickers, and localized search."
layout: doc
order: 11
tags: [i18n, multilingual, localization, locales, sidebar, navigation]
---

# Multilingual & Multi-Locale Websites

VoluDoc makes it easy to author, organize, and publish technical documentation and websites in multiple languages without duplicating site configurations or writing complex routing logic.

---

## 1. Directory Structure

### Monolingual vs. Multilingual
- **Monolingual (Default)**: Keep all your `.md` files directly in your `content/` folder as usual. Zero configuration required.
- **Multilingual**: Keep your default language files in `content/` (root as default) and place each additional language in a dedicated subfolder matching its locale code (e.g., `content/vi/`, `content/fr/`, `content/es/`):

```text
content/
├── config.yaml
├── index.md                   <-- English (Default locale: /index.html)
├── guides/
│   ├── getting-started.md     <-- English: /guides/getting-started.html
│   └── advanced.md            <-- English: /guides/advanced.html
└── vi/
    ├── index.md               <-- Vietnamese (/vi/index.html)
    └── guides/
        └── getting-started.md <-- Vietnamese (/vi/guides/getting-started.html)
```

---

## 2. Configuring Locales in `config.yaml`

Enable multi-locale support by declaring your locales in `config.yaml`:

```yaml
title: "Acme Docs"

locales:
  en:
    label: "English"
    lang: "en-US"
  vi:
    label: "Tiếng Việt"
    lang: "vi-VN"
```

VoluDoc automatically:
- Renders the interactive language picker in navigation bars across themes (`personal`, `docs`, `developer`, `hyperbook`, `workspace`, etc.).
- Adds `<html lang="..." dir="...">` attributes.
- Injects `<link rel="alternate" hreflang="..." />` SEO tags.
- Provides built-in UI dictionaries (English, Vietnamese, French, Spanish) for sidebar headers, search placeholders, copy buttons, and next/prev controls.

---

## 3. Left Sidebar Navigation in Multi-Locale Mode

When users switch languages, the left sidebar navigation seamlessly updates to reflect the active language. VoluDoc supports two navigation patterns:

### Pattern A: Shared Global Navigation (Automatic Cross-Locale Mapping)
Define a single shared `navigation:` block. VoluDoc automatically maps each entry to its translated document in the target language and excludes any documents that have not yet been translated (**Missing Page Strategy**):

```yaml
navigation:
  - source: index.md
    title: "Home"
  - source: guides/getting-started.md
    title: "Getting Started"
  - source: guides/advanced.md
    title: "Advanced Topics"
```

**Result**:
- In English: Displays all three pages with English titles.
- In Vietnamese: Automatically links to `vi/index.md` and `vi/guides/getting-started.md` with their translated titles. If `guides/advanced.md` has no Vietnamese translation yet, it is cleanly omitted so users never encounter 404 links.

### Pattern B: Per-Locale Custom Navigation
If you want completely different sections, ordering, or custom titles per language, specify `navigation:` directly under each locale:

```yaml
locales:
  en:
    label: "English"
    navigation:
      - source: index.md
        title: "Home"
      - source: guides/getting-started.md
        title: "Getting Started"
  vi:
    label: "Tiếng Việt"
    navigation:
      - source: vi/index.md
        title: "Trang chủ"
      - source: vi/huong-dan/bat-dau.md
        title: "Bắt đầu nhanh"
```

### Strict Configuration Guarantee
When `navigation:` is configured, unconfigured files (such as secret drafts, work-in-progress notes, or files in other language folders) are **never** appended to the left sidebar navigation.

---

## 4. Interactive Language Switcher

In all themes (including `personal` / `portfolio`), the language switcher dropdown:
- Opens and closes smoothly on click.
- Closes when clicking outside or pressing <kbd>Escape</kbd>.
- Generates root-relative URLs so you can switch languages reliably from any nested page.
- Retains your active document in the target language if a translation exists; otherwise, redirects safely to the target language homepage.

---

## 5. Localized UI Text & Custom Dictionary Overrides

VoluDoc includes out-of-the-box dictionary translations for English, Vietnamese, French, and Spanish across all themes. No UI elements (such as properties grids, table of contents headers, pagination buttons, or search footers) have hardcoded text.

### Theme-Specific Localized Elements
- **Workspace theme**:
  - `📄 Type` &rarr; English: `Type`, Vietnamese: `Loại`, French: `Type`, Spanish: `Tipo`
  - `⏱️ Reading Time` &rarr; English: `Reading Time` (`mins`), Vietnamese: `Thời gian đọc` (`phút`), French: `Temps de lecture` (`min`)
  - `👤 Author` &rarr; English: `Author`, Vietnamese: `Tác giả`, French: `Auteur`
  - `🏷️ Category` &rarr; English: `Category`, Vietnamese: `Danh mục`, French: `Catégorie`
  - Content kinds &rarr; English: `Page` / `Post`, Vietnamese: `Trang` / `Bài viết`
- **Hyperbook theme**:
  - Meta pills &rarr; `{min} min read` (`{min} phút đọc`), `{count} words` (`{count} từ`)
  - Table of Contents &rarr; `On this page` (`Mục lục`)
- **Portfolio theme**:
  - Showcase headings &rarr; `Featured Projects` (`Dự án nổi bật`), `Recent Notes & Articles` (`Bài viết & Ghi chú gần đây`)
  - Backlinks header &rarr; `Referenced in:` (`Được liên kết tại:`)
- **Minimal-Stream theme**:
  - Breadcrumb root &rarr; `Home` (`Trang chủ`)
  - Footer cards &rarr; `← Previous` (`← Trang trước`), `Next →` (`Trang sau →`)
- **API-Console theme**:
  - Code panel headers &rarr; `REQUEST` (`YÊU CẦU`), `RESPONSE` (`PHẢN HỒI`)

### Customizing UI Text in `config.yaml`

You can customize any label in 3 convenient ways:

1. **Per-Locale Customization** (`locales.<lang>.dict`):
   ```yaml
   locales:
     vi:
       label: "Tiếng Việt"
       dict:
         type: "Phân loại"
         readingTimeLabel: "Ước lượng thời gian"
         author: "Chủ bút"
         featuredProjects: "Dự án tiêu biểu"
   ```

2. **Global Customization** (`dict`):
   ```yaml
   dict:
     readingTimeLabel: "Reading Estimate"
     minuteShort: "min"
     author: "Written by"
   ```

3. **Theme Label Overrides** (`themeConfig.labels`):
   ```yaml
   themeConfig:
     labels:
       type: "Document Format"
       recentNotes: "Latest Updates"
   ```

---

## 6. Multilingual SEO (`hreflang` & Per-Locale Search)

When you export a multilingual site, VoluDoc automatically generates:
- `<link rel="alternate" hreflang="..." />` tags in every HTML `<head>`
- `<xhtml:link rel="alternate" hreflang="..." />` entries inside `sitemap.xml`
- Separate per-locale search index bundles (`search-index-<lang>.json`) so search results stay scoped to the reader's active language

Next, explore the VoluLabs package family, optional visual Studio, and TypeScript API in **[Step 12: Packages, Studio & API](11-ecosystem-and-api.md)**.


