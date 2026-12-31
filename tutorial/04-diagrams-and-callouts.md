---
title: "Diagrams, Code Tabs & Math"
description: "Render interactive Mermaid diagrams, synchronized code block tabs, lazy-loaded KaTeX math equations, GFM tables, callouts, and zero-dependency syntax highlighting."
layout: doc
order: 5
tags: [mermaid, diagrams, code-tabs, katex, math, tables, callouts, syntax-highlighting, markdown]
---

# Diagrams, Code Tabs & Math

VoluDoc includes built-in support for **GFM Tables**, **Mermaid.js diagrams**, **Synchronized Code Block Tabs**, **Lazy-Loaded KaTeX Math**, **Task Lists**, **Callout Containers**, and **zero-dependency syntax highlighting**—transforming plain Markdown into rich technical documentation with no extra plugins.

---

## 1. Markdown Tables (GFM Compliant)

Standard GitHub Flavored Markdown (GFM) pipe tables support left (`:---`), center (`:---:`), and right (`---:`) alignment inside responsive horizontal-scroll wrappers:

| Feature | Syntax | Support Level | Notes |
| :--- | :---: | ---: | :--- |
| **Tables** | `\| col \| col \|` | Native | Responsive containers with column alignment |
| **Task Lists** | `- [x] Done` | Native | Clean visual checkboxes |
| **Diagrams** | ```` ```mermaid ```` | Native | Vector SVG flowcharts, sequence & class diagrams |
| **Code Block Tabs** | `:::tabs` / `:::code-group` | Native | Accessible tabbed code blocks synced across the page |
| **Math Equations** | `$...$` & `$$...$$` | Native | Lazy-loaded KaTeX—zero overhead on pages without math |
| **Callouts** | `:::tip` | Native | Styled alert boxes with custom titles |
| **Syntax Highlighting** | ```` ```ts ```` | Native | Zero-dependency build-time highlighting + copy button |
| **Footnotes** | `[^1]` | Native | Auto-indexed citations with back-links |
| **Highlight** | `==text==` | Native | Inline semantic `<mark>` highlights |
| **Strikethrough** | `~~text~~` | Native | Semantic `<del>` styling |

---

## 2. Interactive Mermaid Diagrams

Write standard Mermaid syntax inside fenced code blocks marked with `mermaid`. VoluDoc automatically renders them as crisp vector SVG diagrams that match your light/dark theme.

### Flowchart Example

```mermaid
graph TD
  User([User Request]) --> Router{API Router}
  Router -->|GET /posts| Cache[(Redis Cache)]
  Router -->|POST /auth| AuthServer[OAuth Service]
  Cache -->|Hit| User
  Cache -->|Miss| DB[(PostgreSQL)]
```

### Sequence Diagram Example

```mermaid
sequenceDiagram
  autonumber
  actor Client
  participant Gateway as API Gateway
  participant Auth as Auth Server
  participant Backend as Core Service

  Client->>Gateway: POST /login (credentials)
  Gateway->>Auth: Validate Credentials
  Auth-->>Gateway: 200 OK (JWT Token)
  Gateway-->>Client: Return Bearer Token
```

---

## 3. Task Lists & Checkboxes

Organize release checklists and roadmaps with standard GFM task syntax:

- [x] Install VoluDoc CLI (`npm install -D @volulabs/voludoc`)
- [x] Configure `config.yaml` title, `siteUrl`, and theme
- [x] Write Markdown chapters and Mermaid diagrams
- [ ] Run link audit: `voludoc check . --strict`
- [ ] Export production static build: `voludoc export .`

---

## 4. Callout Containers

Highlight tips, warnings, critical security notes, and references using `:::type [TITLE]`:

:::tip BEST PRACTICE
Always run `npx voludoc check . --strict` in CI to catch broken links and missing anchors before deployment.
:::

:::warning BREAKING CHANGE
Renaming Markdown files changes their output URLs unless you update internal links (which `voludoc check` will immediately flag for you).
:::

:::danger SECURITY NOTICE
Never commit private API keys or production secrets into a public Markdown repository.
:::

:::note REFERENCE
Supported callout types are `tip`, `warning`, `danger`, `info`, and `note`.
:::

---

## 5. Built-In Zero-Dependency Syntax Highlighting

VoluDoc highlights fenced code blocks **at build time** with zero external highlighter libraries and zero client-side JavaScript overhead. Every code block automatically includes:
- Light and dark mode syntax palettes
- A hover copy-to-clipboard button with localized confirmation text
- Support for TypeScript, JavaScript, JSON, YAML, HTML/XML, CSS, Bash/Shell, Python, Go, Rust, SQL, and more

```typescript
import { compileContent, generateStaticSite } from '@volulabs/voludoc';

const { manifest } = await compileContent({
  contentDir: './docs',
});

const site = generateStaticSite(manifest, {
  theme: 'docs',
  siteUrl: 'https://docs.example.com',
});

console.log(`Generated ${site.files.length} files (${site.stats.totalPages} pages).`);
```

---

## 6. Synchronized Code Block Tabs (`:::tabs` / `:::code-group`)

Show package manager commands or multi-language SDK snippets side by side using `:::tabs` (or `:::code-group`). Label each fenced code block with `[label]` or `title="label"`:

````markdown
:::tabs
```bash [npm]
npm install -D @volulabs/voludoc
```
```bash [pnpm]
pnpm add -D @volulabs/voludoc
```
```bash title="yarn"
yarn add -D @volulabs/voludoc
```
:::
````

Live rendered example:

:::tabs
```bash [npm]
npm install -D @volulabs/voludoc
```
```bash [pnpm]
pnpm add -D @volulabs/voludoc
```
```bash title="yarn"
yarn add -D @volulabs/voludoc
```
:::

When a reader switches tabs (for example, clicking **pnpm**), every other `:::tabs` group on the page with a matching **pnpm** tab switches automatically.

---

## 7. Math Equations (Lazy-Loaded KaTeX)

Write inline LaTeX math with single dollar signs (`$E = mc^2$`) and display equations with double dollar signs (`$$...$$`):

```markdown
Inline energy equation: $E = mc^2$, with subscript $a_i + b^2 = c_n$.

$$
\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
$$
```

Live rendered example:

Inline energy equation: $E = mc^2$, with subscript $a_i + b^2 = c_n$.

$$
\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
$$

:::tip ZERO OVERHEAD & CURRENCY SAFE
VoluDoc only injects the KaTeX stylesheet and script on pages that actually contain math syntax—ordinary documentation pages stay 100% KaTeX-free. Everyday currency amounts like `$5 per month and $10 per seat` are automatically ignored.
:::

Next, learn how VoluDoc resolves internal links, bundles binary/text assets, and detects favicons in **[Step 6: Links, Assets & Media](05-linking-and-assets.md)**.
