---
title: "Production SEO, Clean URLs & GitHub Pages"
description: "Automatic sitemap.xml, robots.txt, rss.xml, llms.txt, tag archive pages, clean URLs, og:image share cards, 404.html, and automated GitHub Pages deployment."
layout: doc
order: 9
tags: [seo, sitemap, rss, llms-txt, clean-urls, tags, deployment, github-pages, github-actions]
---

# Production SEO, Clean URLs & GitHub Pages

When you run `voludoc export`, VoluDoc produces a complete, self-contained static site ready for production hosting—with technical SEO files, social share cards, tag archive pages, and an AI-friendly `llms.txt` index generated automatically out of the box.

---

## 1. Automatic Production SEO & Hosting Outputs

Configure your public origin URL and optional defaults in `config.yaml` (or via CLI flags):

```yaml
# config.yaml
title: "Acme Docs"
siteUrl: "https://docs.acme.com"
ogImage: "assets/social-card.png"   # Default og:image / twitter:image (overridable per page)
cleanUrls: true                     # Emit /guides/install/ instead of /guides/install.html
```

Running `npx voludoc export ./content --output ./public` automatically generates:

| Output File / Tag | What It Does |
| :--- | :--- |
| **`sitemap.xml`** | XML sitemap of all public pages and tag archives with `lastmod` dates—and automatic `xhtml:link` `hreflang` alternates for multilingual sites |
| **`robots.txt`** | Standard crawler policy pointing directly to your `sitemap.xml` |
| **`rss.xml`** | Standards-compliant RSS 2.0 feed auto-generated whenever blog posts (`kind: post`) exist, plus `<link rel="alternate" type="application/rss+xml">` in `<head>` |
| **`llms.txt`** | Concise Markdown site index (`# Title`, `> Description`, and links to all pages, posts, and tags) built for AI agents and LLM crawlers (skipped if you provide your own `llms.txt` or set `generateLlmsTxt: false`) |
| **Auto Tag Archive Pages** | Automatically builds `/tags.html` + `/tags/<tag>.html` (or `/tags/` + `/tags/<tag>/` with `cleanUrls: true`) whenever pages or posts declare `tags` (never overwrites a custom `tags.md`; disable with `generateTagPages: false`) |
| **`404.html`** | Clean, theme-matched fallback error page respecting your `--volu-*` design tokens (automatically skipped if you author your own `404.md`) |
| **`.nojekyll`** | Prevents GitHub Pages from ignoring `_`-prefixed folders or running Jekyll over your site |
| **`search-index.json`** | Lightweight full-text search index (plus per-locale `search-index-<lang>.json` files for multilingual sites) |
| **Social Cards, Canonical & Favicon** | `<link rel="canonical">`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image`, `twitter:card` (`summary_large_image` when an image is set, `summary` otherwise), `twitter:image`, and `<link rel="icon">` |

### Clean URLs (`cleanUrls: true`)

By default, VoluDoc emits `about.html` for maximum compatibility across local file viewers and static hosts. Enable `cleanUrls: true` in `config.yaml` (or pass `--clean-urls` to `voludoc export`) to emit folder-style index files (`about/index.html`) and clean trailing-slash URLs (`/about/`) across navigation, pagination, search results, language switchers, canonical tags, `sitemap.xml`, `rss.xml`, and `llms.txt`:

```bash
npx voludoc export ./content --output ./public --clean-urls
```

---

## 2. One-Command GitHub Pages Deployment

```mermaid
sequenceDiagram
  autonumber
  actor Author as ✍️ You (Writer)
  participant Git as 📦 GitHub Repo
  participant Action as ⚡ GitHub Actions
  participant Pages as 🌐 GitHub Pages

  Author->>Git: git push origin main
  Git->>Action: Trigger Deploy Workflow
  Action->>Action: npx voludoc export ./content --output ./public
  Action->>Pages: Upload Static Artifact
  Pages-->>Author: https://username.github.io/repo/
```

### Step 1: Generate `.github/workflows/deploy.yml`

Run `init-gh-pages` inside your repository (or pass `--github-workflow` to `voludoc export`):

```bash
npx voludoc init-gh-pages
# Optional: specify branch or custom domain
npx voludoc init-gh-pages --branch main --cname docs.mycompany.com
```

### Step 2: Enable GitHub Actions in Repository Settings

1. Open your repository on GitHub.
2. Navigate to **Settings** &rarr; **Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.

### Step 3: Push Your Markdown

```bash
git add .
git commit -m "docs: publish with VoluDoc"
git push origin main
```

:::tip PROJECT SUBPATH (`baseUrl` vs `siteUrl`)
If hosting on a project subpath like `https://username.github.io/my-repo/`, set:
- `siteUrl: "https://username.github.io"` (your public origin for canonical links, `sitemap.xml`, and `rss.xml`)
- `baseUrl: "/my-repo"` (your path prefix for internal links and assets)
:::

Next, learn how to attach custom domains and deploy to Vercel, Netlify, or Cloudflare Pages in **[Step 10: Custom Domains & Hosting](09-custom-domains-and-cicd.md)**.
