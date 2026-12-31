---
title: "Themes, Design Tokens & Components"
description: "Pick plug-and-play built-in or npm themes, customize colors & fonts with --volu-* design tokens, compose HTML components with slots, and swizzle individual theme parts."
layout: doc
order: 7
tags: [themes, design-tokens, volu-tokens, layouts, components, swizzling]
---

# Themes, Design Tokens & Components

In VoluDoc, **writing Markdown is the core**—themes are an optional, plug-and-play convenience layer. You can switch looks with a single line in `config.yaml`, re-skin any theme using standardized `--volu-*` design tokens, or override individual components without ever forking a theme.

---

## 1. 7 Built-In Production Themes

Set `theme:` in `config.yaml` (or pass `--theme` to `voludoc serve` / `voludoc export`):

| Theme ID | Best For |
| :--- | :--- |
| `docs` | Technical documentation with collapsible sidebar, on-page TOC, and instant search |
| `developer` | Developer portals and SDK guides with clean topbar and code-first styling |
| `hyperbook` | Handbooks, courses, and structured multi-chapter guides |
| `workspace` | Calm, document-workspace reading experience with page property cards |
| `minimal-stream` | Distraction-free essays, personal notes, and engineering memos |
| `api-console` | Three-column API reference with request/response panels |
| `portfolio` *(alias: `personal`)* | Personal websites with hero bio, project showcase, blog feed, and backlinks |

```yaml
# config.yaml
theme: developer
```

---

## 2. Official & Community Theme Packages (`@volulabs/voludoc-themes`)

Want additional layouts such as a product landing page, editorial publication, or changelog? Install `@volulabs/voludoc-themes` (or any community `voludoc-theme-*` npm package) and reference it directly in `config.yaml`:

```bash
npm install --save-dev @volulabs/voludoc-themes
```

```yaml
# Product & Small Business Landing Page (hero, features, steps, newsletter & contact forms)
theme: "@volulabs/voludoc-themes/landing"

# Editorial Magazine (featured hero, article grid, tags)
theme: "@volulabs/voludoc-themes/magazine"

# Product Changelog (chronological release timeline)
theme: "@volulabs/voludoc-themes/changelog"
```

### Static Forms in the `landing` Theme
Because VoluDoc produces 100% static sites, the `landing` theme includes progressive-enhancement `<NewsletterForm />` and `<ContactForm />` components that work with zero backend servers—just configure a static form endpoint in `config.yaml` (`themeConfig.forms.newsletter` / `themeConfig.forms.contact`) for **Formspree**, **Web3Forms**, **Netlify Forms**, **Mailchimp**, or any custom webhook (with built-in honeypot spam protection).

### Visual Homepage Sections (`sections:`) & Studio Page Builder
Want to build a custom homepage without writing HTML or CSS? Define a `sections:` list in `index.md` frontmatter—or click **Page Builder** in **VoluDoc Studio** to add, reorder, edit, and preview sections visually. VoluDoc ships **14 responsive section types** that work seamlessly on the `landing` theme and across every built-in theme:

`hero`, `logos`, `stats`, `features`, `split`, `steps`, `testimonials`, `pricing`, `faq`, `gallery`, `about`, `latest-posts`, `cta`, and `contact`.

```yaml
---
title: Acme Studio
sections:
  - type: hero
    eyebrow: "Design & Engineering"
    title: "Craft calm software."
    subtitle: "Independent studio building developer tools and documentation."
    primaryCta: { label: "View Work", href: "#gallery" }
  - type: stats
    items:
      - { value: "40+", label: "Launches" }
      - { value: "99.9%", label: "Uptime" }
  - type: latest-posts
    title: "Recent Writing"
    limit: 3
  - type: contact
    title: "Start a project"
---
```

### Site-Wide Announcement Banner (`announcement:`)
Highlight a release, event, or status update across every page with a built-in dismissible top banner in `config.yaml`:

```yaml
announcement:
  id: v0-1-release
  text: "VoluDoc v0.1 is now available with the Visual Page Builder."
  linkText: "See what's new"
  linkHref: /changelog/
  dismissible: true
  variant: accent   # 'info' | 'accent' | 'warning'
```

VoluDoc automatically resolves built-in IDs, local theme directories (e.g. `./my-theme`), and installed npm theme packages during both `voludoc serve` and `voludoc export`.

---

## 3. Standardized `--volu-*` Design Token Contract

Every VoluDoc theme shares a standardized `--volu-*` CSS custom property contract. Define your brand colors, fonts, or corner radius **once** in `config.yaml` under `themeConfig.tokens`, and switch themes freely without rewriting CSS:

```yaml
theme: docs
themeConfig:
  tokens:
    accent: "#e11d48"
    fontSans: "'Inter', system-ui, sans-serif"
    radius: "12px"
    dark:
      accent: "#fb7185"
      bg: "#090d16"
```

### Canonical `--volu-*` Token Reference

| `config.yaml` Key | CSS Variable | Purpose |
| :--- | :--- | :--- |
| `bg` | `--volu-bg` | Page background |
| `surface` | `--volu-surface` | Cards, modals, elevated containers |
| `surfaceSubtle` | `--volu-surface-subtle` | Callouts, table headers, subtle blocks |
| `sidebarBg` | `--volu-sidebar-bg` | Sidebar navigation background |
| `text` | `--volu-text` | Primary headings & ink |
| `textSecondary` | `--volu-text-secondary` | Body prose text |
| `textMuted` | `--volu-text-muted` | Dates, captions, secondary labels |
| `border` | `--volu-border` | Hairlines, dividers, card borders |
| `accent` | `--volu-accent` | Primary brand color, links, active nav |
| `accentHover` | `--volu-accent-hover` | Hover accent state |
| `accentSoft` | `--volu-accent-soft` | Tinted accent highlight |
| `codeBg` / `codeText` | `--volu-code-bg` / `--volu-code-text` | Code block surface & text |
| `fontSans` / `fontMono` | `--volu-font-sans` / `--volu-font-mono` | Sans-serif & monospace font stacks |
| `radius` | `--volu-radius` | Default corner radius |
| `contentWidth` | `--volu-content-width` | Max prose reading width |

:::tip ZERO LOCK-IN
User token overrides are automatically sanitized and bridged to both `--volu-*` themes (like `@volulabs/voludoc-themes`) and all 7 built-in themes—including the generated `404.html` page.
:::

---

## 4. Composable Components & Component Overrides ("Swizzling")

VoluDoc's lightweight HTML template engine lets you author modular components and layouts using familiar HTML tags, slots, and Mustache-style control flow—with zero JS build step:

- **Conditionals**: `{{#if posts}}...{{else}}...{{/if}}`, `{{#if page.kind == "post"}}...{{/if}}`
- **Loops**: `{{#each posts}}...{{/each}}` (with `this`, `@index`, `@first`, `@last`)
- **Component Tags & Slots**: `<Card title="Hi"><slot /></Card>` and named slots (`<div slot="actions">...</div>` &rarr; `<slot name="actions" />`)
- **Safe Escaping**: `{{ expr }}` is HTML-escaped automatically; use `{{{ html }}}` for trusted pre-rendered HTML such as `{{{content}}}`

### Override Any Theme Component Without Forking

When using a composable theme (such as `@volulabs/voludoc-themes/magazine`), drop a matching `.html` file into `components/` or `.voludoc/overrides/` to replace just that one component:

```html
<!-- .voludoc/overrides/Footer.html -->
<footer class="mag-footer">
  <div class="mag-footer-inner">
    <span>&copy; {{year}} {{siteTitle}} — Built by our team</span>
  </div>
</footer>
```

### Slot Injection for Built-In Themes

Even when using any of the 7 built-in themes, dropping any of these files into `components/` or `.voludoc/overrides/` injects custom HTML cleanly into your pages:
- `Banner.html` — Announcement banner at the top of the page
- `BeforeContent.html` — Content inserted right above the main article
- `AfterContent.html` — Content inserted right below the main article (e.g. newsletter signup or feedback widget)
- `Footer.html` — Custom site footer

---

## 5. Reusable Components Inside Markdown (`components/*.html`)

Drop any reusable HTML partial into `components/` (for example `components/callout-card.html`) and invoke it directly from your Markdown using PascalCase tags, block syntax, or shortcodes:

```html
<!-- PascalCase component syntax -->
<CalloutCard title="Zero Build Step" badge="CLEAN">
  Standard HTML + slots + VoluDoc tokens.
</CalloutCard>
```

```markdown
<!-- Block component syntax -->
{{#component name="callout-card" title="Enterprise Ready" badge="PRO"}}
Includes automated link validation, instant search, and zero-config deployment.
{{/component}}
```

*(Code blocks inside triple backticks are automatically protected, so writing `<CalloutCard>` inside documentation examples stays literal.)*

### Live Interactive Example

Here is a live card rendered from the real `components/callout-card.html` file in this tutorial repository:

{{#component name="callout-card" title="Live Custom Component Demonstration" badge="INTERACTIVE"}}
This card is rendered by `components/callout-card.html` using `--volu-*` tokens. Edit that file and watch it update live during `voludoc serve`!
{{/component}}

---

## 6. Custom Page Layouts (`layouts/*.html`) & Local Themes (`theme/`)

### Custom Page Layouts
Create bespoke page templates in `layouts/` (such as `layouts/landing.html` or `layouts/post.html`) and activate them via frontmatter (`layout: landing`).

Key placeholders available in layouts and components:

| Placeholder | Output / Description |
| :--- | :--- |
| `{{{head}}}` | SEO meta tags, canonical link, OpenGraph, favicon, dark-mode init, and fonts |
| `{{{styles}}}` / `{{{scripts}}}` | Compiled theme CSS and client bundle (search, dark mode, copy, Mermaid) |
| `{{{content}}}` | Rendered Markdown HTML |
| `{{{sidebar}}}` / `{{{toc}}}` | Responsive navigation tree and heading Table of Contents |
| `{{{breadcrumbs}}}` / `{{{pagination}}}` | Breadcrumb trail and Previous/Next navigation |
| `{{{searchModal}}}` / `{{{languagePicker}}}` | `Cmd/Ctrl+K` search dialog and multi-locale switcher |
| `{{title}}`, `{{description}}`, `{{siteTitle}}`, `{{homeHref}}`, `{{year}}` | Page & site metadata |
| `posts`, `featuredPost`, `pages`, `navItems` | Structured arrays for loops (`{{#each posts}}`) |
| `{{frontmatter.<field>}}` / `{{themeConfig.<field>}}` | Custom frontmatter and `config.yaml` fields |

### Astro-Style Multi-File Folder Themes
Scaffold a clean, modular folder theme anywhere on disk with one command:

```bash
npx voludoc theme init ./my-theme --name "My Custom Theme" --category docs
```

Or create a local theme inside `theme/` (or `.voludoc/theme/`):

```text
my-theme/
├── theme.yaml               # id, name, extends, --volu-* light/dark tokens
├── layouts/
│   ├── default.html
│   ├── home.html
│   └── post.html
├── components/              # recursive discovery (subfolders like forms/ supported)
│   ├── Header.html
│   ├── Footer.html
│   └── forms/
│       └── ContactForm.html
├── styles/                  # auto-merged alphabetically (01-base.css, 02-layout.css, ...)
│   └── 01-base.css
└── scripts/                 # optional client-side JS (auto-merged alphabetically)
    └── main.js
```

Preview your folder theme with instant live reload whenever you edit any HTML, CSS, JS, or `theme.yaml` file inside it:

```bash
npx voludoc serve ./content --theme ./my-theme
```

Next, learn how to preview live changes and audit links in **[Step 8: Live Preview & Link Auditing](07-live-preview-and-audit.md)**.
