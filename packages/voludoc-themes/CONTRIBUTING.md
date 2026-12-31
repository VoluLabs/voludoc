# Contributing a Theme to `@volulabs/voludoc-themes`

We welcome community themes! VoluDoc themes are plug-and-play convenience templates authored as **Astro-style multi-file folders** using standard HTML, CSS, JavaScript, `theme.yaml`, reusable components (`<Header />`, `<Hero />`, `<Footer />`), `<slot />`, `{{...}}` bindings, and the standardized `--volu-*` design-token contract.

## Standardized `--volu-*` Design Tokens

Use these CSS variables in your theme styles so users can customize colors, typography, and spacing in `config.yaml` and switch themes effortlessly:

| Token | Purpose |
| --- | --- |
| `--volu-bg` | Page background |
| `--volu-surface` | Card / elevated surface background |
| `--volu-surface-subtle` | Subtle panel, table header, or callout background |
| `--volu-sidebar-bg` | Navigation sidebar background |
| `--volu-text` | Primary heading / ink color |
| `--volu-text-secondary` | Body prose text color |
| `--volu-text-muted` | Captions, dates, muted labels |
| `--volu-border` | Hairline borders and dividers |
| `--volu-accent` | Primary brand accent color |
| `--volu-accent-hover` | Hover state for accent |
| `--volu-accent-soft` | Tinted accent background |
| `--volu-code-bg` / `--volu-code-text` | Code block surface & ink |
| `--volu-font-sans` / `--volu-font-mono` | Primary & monospace font stacks |
| `--volu-radius` | Default corner radius |
| `--volu-content-width` | Max reading column width |

## Option A: Submit a PR to `@volulabs/voludoc-themes`

1. Scaffold a folder at `packages/voludoc-themes/themes/<your-theme>/` using `npx voludoc theme init packages/voludoc-themes/themes/<your-theme>` (or create the Astro-style folder structure manually):
   ```text
   packages/voludoc-themes/themes/<your-theme>/
   ├── theme.yaml               # metadata, --volu-* tokens (light & dark), options
   ├── layouts/                 # default.html, home.html, post.html, contact.html, ...
   ├── components/              # Header.html, Hero.html, Footer.html, forms/ContactForm.html
   ├── styles/                  # 01-base.css, 02-layout.css, ... (auto-merged alphabetically)
   └── scripts/                 # optional client-side JS files (auto-merged alphabetically)
   ```
   Subfolders inside `components/` (such as `components/forms/NewsletterForm.html`) are discovered recursively and registered by filename (`<NewsletterForm />`).

   Preview changes live while iterating:
   ```bash
   npx voludoc serve ./examples/voludoc-landing --theme ./packages/voludoc-themes/themes/<your-theme>
   ```
   `voludoc serve` automatically watches your theme folder and refreshes the browser whenever you edit `theme.yaml`, layouts, components, styles, or scripts.

2. Define your `theme.yaml`:
   ```yaml
   id: my-theme
   name: My Theme
   description: Short description of your theme.
   author: Your Name
   version: 1.0.0
   category: docs # docs | blog | portfolio | minimal | landing

   tokens:
     bg: "#ffffff"
     surface: "#f8fafc"
     text: "#0f172a"
     textMuted: "#64748b"
     border: "#e2e8f0"
     accent: "#0f766e"
     dark:
       bg: "#0b0f17"
       surface: "#111827"
       text: "#f8fafc"
       border: "#1e293b"
       accent: "#2dd4bf"
   ```

3. Add your subpath entry (`"./<your-theme>"`) in `packages/voludoc-themes/package.json`.
4. Run `npm run build:packages && npm test`. The build script automatically compiles every folder in `packages/voludoc-themes/themes/` into browser-and-Node-safe ESM modules in `dist/`.

## Option B: Local Folder Theme or Standalone npm Package

- **Local folder theme**: Run `npx voludoc theme init ./my-theme`, point `theme: ./my-theme` in `config.yaml`, and preview with `npx voludoc serve ./content --theme ./my-theme`—no build step needed.
- **Standalone npm package**: Publish an npm package named `voludoc-theme-<name>` whose default export is a theme definition (or `defineTheme(...)` from `@volulabs/voludoc`). Users can install it and set `theme: "voludoc-theme-<name>"` in `config.yaml`.

## VoluDoc Template Syntax

- **Conditionals**: `{{#if posts}}...{{else}}...{{/if}}`, `{{#if page.kind == "post"}}...{{/if}}`
- **Loops**: `{{#each posts}}<ArticleCard title="{{title}}" href="{{href}}" />{{/each}}`
- **Components & Slots**: `<Card title="Hi"><slot /></Card>`, named slots `<div slot="actions">...</div>` -> `<slot name="actions" />`
- **Built-in Scope**: `siteTitle`, `title`, `description`, `homeHref`, `posts`, `featuredPost`, `pages`, `navItems`, `translations`, `frontmatter`, `themeConfig`, `dict`, `{{{head}}}`, `{{{styles}}}`, `{{{scripts}}}`, `{{{content}}}`, `{{{sidebar}}}`, `{{{toc}}}`, `{{{breadcrumbs}}}`, `{{{pagination}}}`, `{{{searchModal}}}`, `{{{languagePicker}}}`
