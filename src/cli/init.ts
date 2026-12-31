import fs from 'node:fs';
import path from 'node:path';

export type StarterTemplate =
  | 'docs'
  | 'portfolio'
  | 'developer'
  | 'minimal'
  | 'api'
  | 'landing'
  | 'magazine'
  | 'changelog';

export interface InitOptions {
  template?: StarterTemplate;
  title?: string;
}

export interface InitThemeOptions {
  id?: string;
  name?: string;
  category?: 'docs' | 'portfolio' | 'blog' | 'minimal' | 'landing';
  author?: string;
}

function writeFileEnsureDir(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf-8');
}

function initLandingTemplate(resolvedDir: string, siteTitle: string): void {
  writeFileEnsureDir(
    path.join(resolvedDir, 'config.yaml'),
    `title: "${siteTitle}"
description: "A fast, static product landing page powered by VoluDoc."
theme: "@volulabs/voludoc-themes/landing"
cleanUrls: false

navigation:
  - source: blog.md
    title: Blog
  - source: newsletter.md
    title: Newsletter
  - source: contact.md
    title: Contact

themeConfig:
  cta:
    label: Get Started
    href: contact.html
  footerNote: Built with VoluDoc
  footerLinks:
    - label: Blog
      href: blog.html
    - label: Newsletter
      href: newsletter.html
    - label: Contact
      href: contact.html
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'index.md'),
    `---
title: ${siteTitle}
description: A content-first landing page built from plain Markdown.
hero:
  eyebrow: Built with VoluDoc
  headline: Focus on your message. Ship a fast static site.
  highlight: Plain Markdown files, plug-and-play themes, zero server maintenance.
  lead: Edit this index.md frontmatter to update your headline, benefits, steps, newsletter form, and founder story.
  card:
    title: Start in minutes
    text: Launch a clean landing page, blog, and contact form with zero framework boilerplate.
    primaryLabel: Contact us
    primaryHref: contact.html
    secondaryLabel: Read the blog
    secondaryHref: blog.html
    note: 100% static HTML · Deploy anywhere
features:
  title: Why teams choose ${siteTitle}
  subtitle: Keep everything simple, fast, and maintainable in version-controlled Markdown.
  items:
    - title: Plain Markdown workflow
      text: Write pages and articles in any editor without fighting build configs.
    - title: Design-token theming
      text: Customize colors, typography, and spacing directly from config.yaml.
    - title: Static forms included
      text: Collect newsletter signups and inquiries via Formspree, Web3Forms, Netlify Forms, or mailto.
steps:
  title: How it works
  items:
    - title: Write your content
      text: Edit index.md, add posts under posts/, and configure navigation in config.yaml.
    - title: Preview locally
      text: Run npx voludoc serve . for instant live reload as you type.
    - title: Deploy anywhere
      text: Run npx voludoc export . and host on GitHub Pages, Cloudflare Pages, Netlify, or Vercel.
ctaBand:
  title: Stay updated
  text: Occasional updates when new releases ship. No spam.
  form:
    provider: mailto
    email: hello@example.com
    emailPlaceholder: you@example.com
    buttonLabel: Subscribe
    successMessage: "Thanks for subscribing! Connect Formspree, Buttondown, or Netlify Forms in index.md for live list delivery."
  note: Zero spam · Unsubscribe anytime
about:
  role: About
  title: Built for clarity and speed
  initials: VD
  paragraphs:
    - "${siteTitle} is powered by VoluDoc so your team spends time writing instead of maintaining frontend glue."
showLatestPosts: true
latestPostsTitle: Latest updates
---
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'blog.md'),
    `---
layout: blog
title: Blog
description: News, tutorials, and product notes from ${siteTitle}.
---
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'newsletter.md'),
    `---
layout: newsletter
title: Newsletter
description: Subscribe for product releases and practical guides.
newsletterForm:
  provider: mailto
  email: hello@example.com
  emailPlaceholder: you@example.com
  buttonLabel: Subscribe
  note: Zero spam · Unsubscribe anytime
---

Point \`newsletterForm.action\` in this file to Buttondown, Kit, Beehiiv, Formspree, or set \`provider: netlify\` for direct form handling.
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'contact.md'),
    `---
layout: contact
title: Contact
description: Have a question or want to work together? Send us a note.
form:
  title: Send a message
  provider: mailto
  email: hello@example.com
  showSubject: true
  buttonLabel: Send message
  note: We usually reply within one business day.
---

Replace \`provider: mailto\` with Formspree, Web3Forms, or Netlify Forms to receive submissions directly without a backend server.
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'posts', 'welcome.md'),
    `---
kind: post
title: Welcome to ${siteTitle}
description: Your new static landing page and blog are ready to edit.
publishedAt: ${new Date().toISOString().slice(0, 10)}
author: ${siteTitle}
tags: [announcement, launch]
---

# Welcome to ${siteTitle}

Your VoluDoc landing page and blog are ready! Add more Markdown posts inside \`posts/\` and VoluDoc will automatically update your blog index, RSS feed, tag pages, and sitemap.
`
  );
}

function initMagazineTemplate(resolvedDir: string, siteTitle: string): void {
  writeFileEnsureDir(
    path.join(resolvedDir, 'config.yaml'),
    `title: "${siteTitle}"
description: "Essays, engineering notes, and long-form stories."
theme: "@volulabs/voludoc-themes/magazine"

navigation:
  - source: index.md
    title: Home
  - source: about.md
    title: About

themeConfig:
  kicker: Editorial
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'index.md'),
    `---
title: ${siteTitle}
description: Independent writing on software, craft, and ideas.
---
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'about.md'),
    `---
title: About ${siteTitle}
description: About this publication.
---

# About ${siteTitle}

This publication is authored in plain Markdown and published with **VoluDoc**.
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'posts', 'first-story.md'),
    `---
kind: post
title: Welcome to ${siteTitle}
description: Introducing our new Markdown-first publication.
publishedAt: ${new Date().toISOString().slice(0, 10)}
author: Editorial Team
categories: [Editorial]
tags: [welcome, publishing]
---

# Welcome to ${siteTitle}

Start writing stories under \`posts/\`. VoluDoc automatically highlights the latest featured article, builds your RSS feed, and generates tag archive pages.
`
  );
}

function initChangelogTemplate(resolvedDir: string, siteTitle: string): void {
  writeFileEnsureDir(
    path.join(resolvedDir, 'config.yaml'),
    `title: "${siteTitle}"
description: "Product updates, improvements, and release notes."
theme: "@volulabs/voludoc-themes/changelog"
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'index.md'),
    `---
title: ${siteTitle}
description: Chronological release notes and product improvements.
---
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'releases', 'v1-0-0.md'),
    `---
kind: post
title: Initial Release
description: Launching ${siteTitle} with core capabilities and documentation.
publishedAt: ${new Date().toISOString().slice(0, 10)}
version: v1.0.0
badge: v1.0.0
tags: [release, launch]
---

# v1.0.0 — Initial Release

## Highlights

- Launched the initial version of **${siteTitle}**.
- Added automated static publishing with VoluDoc.
`
  );
}

export function initProject(targetDir: string, options: InitOptions = {}): void {
  const resolvedDir = path.resolve(targetDir);
  const template = options.template || 'docs';
  const siteTitle = options.title || 'My Documentation Site';

  if (!fs.existsSync(resolvedDir)) {
    fs.mkdirSync(resolvedDir, { recursive: true });
  }

  fs.mkdirSync(path.join(resolvedDir, 'assets'), { recursive: true });

  if (template === 'landing') {
    initLandingTemplate(resolvedDir, siteTitle);
    return;
  }
  if (template === 'magazine') {
    initMagazineTemplate(resolvedDir, siteTitle);
    return;
  }
  if (template === 'changelog') {
    initChangelogTemplate(resolvedDir, siteTitle);
    return;
  }

  const theme =
    template === 'api' ? 'api-console' : template === 'minimal' ? 'minimal-stream' : template;

  // 1. Write config.yaml
  const configContent = `title: "${siteTitle}"
description: "A content-first publishing tool that turns Markdown into beautiful websites."
theme: "${theme}"

# Auto-discovery and ordering
foldersFirst: true
autoDiscovery:
  enabled: true
  exclude:
    - "drafts/**"
    - "private/**"

# Link and asset integrity verification
links:
  validate: true
  onBrokenLink: "warn" # "warn" | "error" | "ignore"
  rewriteRelativeLinks: true

assets:
  validate: true

# Search Index configuration
search:
  enabled: true
  indexHeadings: true
  minHeadingDepth: 2
  maxHeadingDepth: 4

# Custom Navigation Hierarchy
navigation:
  - title: "Home"
    path: "index.md"
  - title: "Guides"
    children:
      - title: "Getting Started"
        path: "guides/getting-started.md"
      - title: "Configuration"
        path: "guides/configuration.md"
  - title: "GitHub Repository"
    href: "https://github.com"
`;

  fs.writeFileSync(path.join(resolvedDir, 'config.yaml'), configContent, 'utf-8');

  // 2. Write index.md
  const indexContent = `---
title: Welcome to ${siteTitle}
description: Get started with your new documentation project.
order: 1
---

# Welcome to ${siteTitle}

This website is compiled with **VoluDoc** — *Just write.* A content-first publishing tool that turns Markdown into beautiful websites with link integrity verification, heading-level search indexing, and native Mermaid diagram support.

## Overview

\`\`\`mermaid
graph LR
  A[Write Markdown] --> B[Run voludoc build]
  B --> C[Instant Static Site]
\`\`\`

## Quick Start

1. Edit any \`.md\` file in this directory.
2. Run \`voludoc serve .\` to launch the live preview server.
3. Run \`voludoc export .\` to produce static HTML files ready for GitHub Pages or Vercel.

## Next Steps

- Check out the [Getting Started Guide](./guides/getting-started.md).
- Learn about [Configuration Options](./guides/configuration.md).
`;

  fs.writeFileSync(path.join(resolvedDir, 'index.md'), indexContent, 'utf-8');

  // 3. Create guides directory and files
  const guidesDir = path.join(resolvedDir, 'guides');
  if (!fs.existsSync(guidesDir)) {
    fs.mkdirSync(guidesDir, { recursive: true });
  }

  const gettingStartedContent = `---
title: Getting Started
description: How to install and work with your content.
order: 1
---

# Getting Started

Follow these simple steps to customize your site.

## Writing Content

Markdown files support standard CommonMark syntax plus extended features:

- **Frontmatter**: YAML frontmatter at the top of files for title, description, order, tags, and custom metadata.
- **Admonitions**: Callout blocks like \`:::tip\`, \`:::warning\`, \`:::note\`.
- **Code Tabs**: Group commands inside \`:::tabs\` blocks.
- **Math & Diagrams**: LaTeX math (\`$E = mc^2$\`) and Mermaid diagrams inside \`\`\`mermaid code fences.
- **Anchor Linking**: Linking to specific headings with real-time broken link diagnostics.

## Code Example

\`\`\`typescript
import { compileContent } from '@volulabs/voludoc';

const result = await compileContent({
  contentDir: './docs',
});

console.log(\`Compiled \${result.manifest.stats.totalPages} pages!\`);
\`\`\`
`;

  fs.writeFileSync(path.join(guidesDir, 'getting-started.md'), gettingStartedContent, 'utf-8');

  const configGuideContent = `---
title: Configuration Guide
description: Understanding the config.yaml options.
order: 2
---

# Configuration Guide

Your \`config.yaml\` file controls global site settings, navigation trees, themes, search indexes, and link validation.

## Available Themes

You can switch themes at any time by updating the \`theme\` field in \`config.yaml\`:

- \`docs\` — Clean, technical documentation theme with multi-level sidebar and Table of Contents.
- \`developer\` — High-contrast developer hub theme with split-pane layout and API callouts.
- \`hyperbook\` — Interactive book-style layout with reading progress and chapter navigation.
- \`api-console\` — Three-column API documentation theme with sticky parameter tables.
- \`workspace\` — Minimalist canvas documentation layout.
- \`minimal-stream\` — Streamlined single-column reading theme.
- \`portfolio\` — Modern project showcase theme with filterable collection cards.
- \`@volulabs/voludoc-themes/landing\` — Product & small-business landing page theme with static forms.
- \`@volulabs/voludoc-themes/magazine\` — Editorial blog & publication theme.
- \`@volulabs/voludoc-themes/changelog\` — Chronological product changelog theme.
`;

  fs.writeFileSync(path.join(guidesDir, 'configuration.md'), configGuideContent, 'utf-8');
}

/**
 * Scaffolds a ready-to-edit Astro-style multi-file VoluDoc theme folder:
 * - theme.yaml          (meta + --volu-* light/dark design tokens)
 * - layouts/home.html & layouts/default.html
 * - components/Header.html & components/Footer.html
 * - styles/01-base.css
 * - scripts/main.js
 */
export function initThemeFolder(targetDir: string, options: InitThemeOptions = {}): string {
  const resolvedDir = path.resolve(targetDir);
  const folderName = path.basename(resolvedDir);
  const themeId =
    options.id ||
    folderName
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    'custom-theme';
  const themeName =
    options.name ||
    themeId
      .split('-')
      .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
      .join(' ');
  const category = options.category || 'docs';
  const author = options.author || 'Your Name';

  writeFileEnsureDir(
    path.join(resolvedDir, 'theme.yaml'),
    `id: ${themeId}
name: ${themeName}
description: Custom Astro-style multi-file VoluDoc theme.
author: ${author}
version: 1.0.0
category: ${category}

tokens:
  bg: "#ffffff"
  surface: "#ffffff"
  surfaceSubtle: "#f6f8f7"
  text: "#0c1917"
  textSecondary: "#3b4a47"
  textMuted: "#63736f"
  border: "#e2e8e6"
  accent: "#0f766e"
  accentHover: "#115e59"
  accentSoft: "#eaf6f4"
  radius: "12px"
  contentWidth: "780px"
  dark:
    bg: "#090e0e"
    surface: "#101818"
    surfaceSubtle: "#131f1e"
    text: "#f2f7f6"
    textSecondary: "#c4d2cf"
    textMuted: "#8ba09c"
    border: "#1f2e2c"
    accent: "#2dd4bf"
    accentHover: "#5eead4"
    accentSoft: "#112e2b"
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'styles', '01-base.css'),
    `/* ${themeName} — Base Styles using standardized --volu-* design tokens */
body.vt-body {
  margin: 0;
  background: var(--volu-bg);
  color: var(--volu-text);
  font-family: var(--volu-font-sans);
  line-height: 1.65;
}
.vt-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: color-mix(in srgb, var(--volu-bg) 90%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--volu-border);
}
.vt-header-inner {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0.95rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
}
.vt-brand {
  font-weight: 800;
  font-size: 1.1rem;
  letter-spacing: -0.025em;
  color: var(--volu-text);
  text-decoration: none;
}
.vt-nav {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}
.vt-nav a {
  color: var(--volu-text-secondary);
  text-decoration: none;
  font-size: 0.92rem;
  font-weight: 500;
}
.vt-nav a:hover {
  color: var(--volu-accent);
}
.vt-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.vt-btn {
  border: 1px solid var(--volu-border);
  background: var(--volu-surface);
  color: var(--volu-text);
  border-radius: 8px;
  padding: 0.38rem 0.65rem;
  cursor: pointer;
  font-size: 0.85rem;
}
.vt-main {
  max-width: var(--volu-content-width, 780px);
  margin: 0 auto;
  padding: 3rem 1.5rem 4.5rem;
}
.vt-page-header {
  border-bottom: 1px solid var(--volu-border);
  padding-bottom: 1.5rem;
  margin-bottom: 2rem;
}
.vt-page-header h1 {
  margin: 0 0 0.6rem;
  font-size: clamp(1.9rem, 3.6vw, 2.7rem);
  letter-spacing: -0.03em;
  line-height: 1.15;
}
.vt-lead {
  margin: 0;
  color: var(--volu-text-secondary);
  font-size: 1.06rem;
}
.vt-footer {
  border-top: 1px solid var(--volu-border);
  padding: 2rem 1.5rem;
  color: var(--volu-text-muted);
  font-size: 0.86rem;
  text-align: center;
}
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'scripts', 'main.js'),
    `/* ${themeName} — Optional theme client-side enhancements */
(function () {
  // Add progressive enhancement hooks here if needed.
})();
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'components', 'Header.html'),
    `<header class="vt-header">
  <div class="vt-header-inner">
    <a class="vt-brand" href="{{homeHref}}">{{siteTitle}}</a>
    <nav class="vt-nav" aria-label="Primary Navigation">
      {{#each navItems}}
      <a href="{{href}}">{{title}}</a>
      {{/each}}
    </nav>
    <div class="vt-actions">
      <button type="button" class="vt-btn" data-search-trigger aria-label="Search">🔍</button>
      {{{languagePicker}}}
      <button type="button" class="vt-btn" data-theme-toggle aria-label="Toggle theme">🌓</button>
    </div>
  </div>
</header>
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'components', 'Footer.html'),
    `<footer class="vt-footer">
  <slot>&copy; {{year}} {{siteTitle}} &middot; Built with VoluDoc</slot>
</footer>
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'layouts', 'default.html'),
    `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
  {{{head}}}
  <style>{{{styles}}}</style>
</head>
<body class="vt-body">
  <Header />
  <main class="vt-main">
    <header class="vt-page-header">
      <h1>{{title}}</h1>
      {{#if description}}<p class="vt-lead">{{description}}</p>{{/if}}
    </header>
    <article class="prose">{{{content}}}</article>
    {{{pagination}}}
  </main>
  <Footer />
  {{{searchModal}}}
  <script>{{{scripts}}}</script>
</body>
</html>
`
  );

  writeFileEnsureDir(
    path.join(resolvedDir, 'layouts', 'home.html'),
    `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
  {{{head}}}
  <style>{{{styles}}}</style>
</head>
<body class="vt-body">
  <Header />
  <main class="vt-main">
    <header class="vt-page-header">
      <h1>{{title}}</h1>
      {{#if description}}<p class="vt-lead">{{description}}</p>{{/if}}
    </header>
    <article class="prose">{{{content}}}</article>
  </main>
  <Footer />
  {{{searchModal}}}
  <script>{{{scripts}}}</script>
</body>
</html>
`
  );

  return resolvedDir;
}
