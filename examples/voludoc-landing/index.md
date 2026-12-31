---
title: VoluDoc — Just write
description: Turn any folder of plain Markdown into a fast, searchable, multilingual static website with zero framework boilerplate.
hero:
  eyebrow: Content-first static publishing
  headline: Just write. VoluDoc handles the rest.
  highlight: Turn any folder of plain Markdown into a fast, searchable, multilingual website.
  lead: No React build pipelines, no brittle plugin trees, and no vendor lock-in. Write in Markdown, pick a plug-and-play theme, and ship pure static HTML anywhere.
  card:
    title: Start publishing in 60 seconds
    text: Initialize a site with npx voludoc init, preview locally with live reload, and export clean HTML for GitHub Pages, Cloudflare, or Netlify.
    primaryLabel: Read release articles
    primaryHref: blog.html
    secondaryLabel: Join the newsletter
    secondaryHref: newsletter.html
    note: Open source (MIT) · 3 tiny dependencies · Pure static HTML
features:
  title: Why writers and teams choose VoluDoc
  subtitle: Built around plain Markdown files so your content stays portable for decades.
  items:
    - label: "01"
      title: Folder-first authoring
      text: Drop Markdown files into folders and VoluDoc infers routes, navigation trees, breadcrumbs, table of contents, and reading times automatically.
    - label: "02"
      title: Plug-and-play themes & design tokens
      text: Switch freely between Docs, Portfolio, Developer Hub, Magazine, Changelog, and Landing themes while keeping your brand colors via --volu-* tokens.
    - label: "03"
      title: Production SEO & zero-JS speed
      text: Ships clean semantic HTML, instant offline Cmd+K search, Mermaid diagrams, syntax highlighting, sitemap.xml, rss.xml, and hreflang i18n out of the box.
steps:
  title: How VoluDoc works
  subtitle: Three straightforward commands from plain Markdown folder to live website.
  items:
    - step: "1"
      title: Create or point to a Markdown folder
      text: Run npx voludoc init my-site or aim VoluDoc directly at an existing folder of docs, notes, or articles—even without a config file.
    - step: "2"
      title: Preview and audit locally
      text: Run npx voludoc serve . for instant live reload, then npx voludoc check . --strict to catch broken links or missing assets before publishing.
    - step: "3"
      title: Export and deploy anywhere
      text: Run npx voludoc export . to generate a self-contained static folder ready for GitHub Pages, Cloudflare Pages, Netlify, or any static host.
  callout:
    title: Open source, modular, and free to self-host.
    text: Install @volulabs/voludoc for the CLI and compiler, add @volulabs/voludoc-themes for extra themes, or launch @volulabs/voludoc-studio for visual editing.
    linkLabel: Questions or custom theme ideas? Reach out
    linkHref: contact.html
ctaBand:
  title: Follow VoluDoc releases and theme drops
  text: One short product update when a new VoluDoc version or community theme ships—no noise, no tracking pixels.
  form:
    provider: mailto
    email: hello@volulabs.dev
    emailPlaceholder: you@domain.com
    buttonLabel: Subscribe
    subject: VoluDoc release updates subscription
    successMessage: Thanks! Your subscription request is ready—configure an action URL (Buttondown, Kit, or Formspree) to collect directly.
  note: Static-ready form · Works with Buttondown, Kit, Beehiiv, Formspree & Netlify Forms
about:
  role: Created by VoluLabs · Open Source (MIT)
  title: Why we built VoluDoc
  initials: VL
  paragraphs:
    - Publishing documentation, a personal blog, or a small product site should not require maintaining a sprawling JavaScript framework just to render Markdown files.
    - VoluDoc keeps content semantics strictly inside your Markdown and treats themes as optional, plug-and-play layers built on one clean --volu-* design-token contract—so you can focus on writing and swap looks anytime.
  signature: VoluLabs Team
showLatestPosts: true
latestPostsTitle: Latest from the VoluDoc blog
latestPostsSubtitle: Architecture notes, theme guides, and updates on content-first publishing.
---
