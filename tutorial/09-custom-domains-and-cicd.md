---
title: "Custom Domains & Hosting"
description: "Configure custom domain names (CNAME), HTTPS, and deploy VoluDoc sites to GitHub Pages, Vercel, Netlify, or Cloudflare Pages."
layout: doc
order: 10
tags: [custom-domain, cname, ssl, dns, hosting, vercel, netlify, cloudflare]
---

# Custom Domains & Hosting

Because `voludoc export` outputs pure static HTML, CSS, JavaScript, and assets, you can connect a custom domain and host your site anywhere—with zero server runtime required.

---

## 1. Custom Domains on GitHub Pages (`CNAME`)

Pass `--cname` when exporting or generating your workflow:

```bash
npx voludoc export ./content --output ./public --cname docs.mycompany.com --site-url https://docs.mycompany.com
```

VoluDoc automatically writes the `CNAME` file into your output directory and uses `https://docs.mycompany.com` for canonical URLs, `sitemap.xml`, and `rss.xml`.

### Configure DNS Records

- **Subdomain (e.g. `docs.mycompany.com`)**:
  - Type: `CNAME` &bull; Host: `docs` &bull; Value: `<your-username>.github.io.`
- **Apex Domain (e.g. `myname.dev`)**:
  - Type: `A` &bull; Host: `@` &bull; Values: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`

Then open GitHub **Settings** &rarr; **Pages**, enter your domain, and check **Enforce HTTPS**.

---

## 2. One-Command Multi-Host Deploy Presets (`voludoc deploy-init`)

Instead of writing hosting configs by hand, scaffold ready-to-deploy configuration files for your preferred static host with one command (or generate them right inside VoluDoc Studio's **Export** dialog):

```bash
# GitHub Pages (.github/workflows/deploy.yml)
npx voludoc deploy-init github-pages --content-dir ./content --output ./public --branch main

# Cloudflare Pages
npx voludoc deploy-init cloudflare --content-dir ./content --output ./dist

# Netlify (netlify.toml)
npx voludoc deploy-init netlify --content-dir ./content --output ./public --clean-urls

# Vercel (vercel.json)
npx voludoc deploy-init vercel --content-dir ./content --output ./public --clean-urls
```

### Manual Host Settings Reference

- **Vercel**: Build command `npx voludoc export ./content --output ./public`, Output directory `public`
- **Netlify**: Build command `npx voludoc export ./content --output ./public`, Publish directory `public`
- **Cloudflare Pages**: Build command `npx voludoc export ./content --output ./dist`, Build output directory `dist`

---

## 3. Global Static Redirects (`redirects:` in `config.yaml`)

Preserve old URLs across any static host (even hosts without server-side rewrite rules) by declaring a `redirects:` map in `config.yaml`:

```yaml
redirects:
  /old-docs: /guides/installation
  /legacy/pricing.html: /pricing/
```

VoluDoc generates clean static HTML redirect pages (with `<meta http-equiv="refresh">`, canonical link, and JS fallback) for every entry alongside page-level `redirect_from` lists.

---

## 4. Recommended Pre-Deploy CI Gate

Combine `voludoc check` and `voludoc export` so broken links fail the build before anything goes live:

```bash
npx voludoc check ./content --strict --format github && npx voludoc export ./content --output ./public
```

Next, learn how to publish documentation in multiple languages in **[Step 11: Multilingual & i18n](10-multilingual-and-i18n.md)**.
