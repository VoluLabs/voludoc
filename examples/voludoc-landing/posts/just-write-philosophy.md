---
kind: post
title: Why VoluDoc puts Markdown ahead of frameworks
description: How separating content semantics from presentation keeps your documentation and landing sites fast, clean, and future-proof.
publishedAt: 2026-10-12
author: VoluLabs
tags:
  - philosophy
  - architecture
---

Most static site generators start with a JavaScript application framework and treat Markdown as an afterthought. Six months later, updating a paragraph means upgrading forty packages.

## Content first, themes second

VoluDoc flips that dependency around:

1. **Your Markdown folder is the source of truth.** Headings, slugs, links, dates, and collections live directly in plain `.md` files.
2. **Themes are optional presentation layers.** Swap from `docs` to `landing` or `magazine` with one line in `config.yaml`—never rewrite a single article.
3. **Output is pure static HTML.** Fast first paint, offline Cmd+K search, automatic `sitemap.xml` and `rss.xml`, and zero client framework runtime.

When writing stays frictionless, teams actually keep their documentation and product pages up to date.
