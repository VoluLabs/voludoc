import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../../src/core/markdown.js';
import { renderMarkdownToHtml } from '../../src/generator/markdown-to-html.js';

describe('Markdown & Frontmatter Parser (Content Semantics)', () => {
  it('should parse page frontmatter correctly', () => {
    const raw = `---
kind: page
title: Installation Guide
description: Step by step installation
order: 2
hidden: false
slug: install-now
---

# Installation

Run npm install.`;

    const result = parseMarkdown(raw, 'installation.md');
    expect(result.data.kind).toBe('page');
    expect(result.data.title).toBe('Installation Guide');
    expect(result.data.description).toBe('Step by step installation');
    expect(result.data.order).toBe(2);
    expect(result.data.hidden).toBe(false);
    expect(result.data.slug).toBe('install-now');
    expect(result.content).toBe('# Installation\n\nRun npm install.');
  });

  it('should default kind to "page" if omitted', () => {
    const raw = `---
title: Standard Page
---
Content here.`;

    const result = parseMarkdown(raw, 'standard.md');
    expect(result.data.kind).toBe('page');
    expect(result.data.title).toBe('Standard Page');
  });

  it('should parse post frontmatter with publishedAt, categories, and tags', () => {
    const raw = `---
kind: post
title: Deep Dive into Compilers
publishedAt: 2026-08-20
categories:
  - engineering
  - architecture
tags:
  - typescript
  - compiler
---
Post body.`;

    const result = parseMarkdown(raw, 'post.md');
    expect(result.data.kind).toBe('post');
    expect(result.data.title).toBe('Deep Dive into Compilers');
    expect(result.data.publishedAt).toBe('2026-08-20');
    expect(result.data.categories).toEqual(['engineering', 'architecture']);
    expect(result.data.tags).toEqual(['typescript', 'compiler']);
  });

  it('should parse collection frontmatter with filter, sort, and limit', () => {
    const raw = `---
kind: collection
title: Engineering Posts
filter:
  kind: post
  categories: [engineering]
sort:
  field: publishedAt
  direction: desc
limit: 5
---
Collection page introduction.`;

    const result = parseMarkdown(raw, 'collection.md');
    const data = result.data as { kind: string; title: string; filter?: { kind?: string; categories?: string[] }; sort?: { field?: string; direction?: string }; limit?: number };
    expect(data.kind).toBe('collection');
    expect(data.title).toBe('Engineering Posts');
    expect(data.filter?.kind).toBe('post');
    expect(data.filter?.categories).toEqual(['engineering']);
    expect(data.sort?.field).toBe('publishedAt');
    expect(data.sort?.direction).toBe('desc');
    expect(data.limit).toBe(5);
  });

  it('should reject invalid kind with clear descriptive error', () => {
    const raw = `---
kind: invalid-kind
title: Bad Kind
---`;

    expect(() => parseMarkdown(raw, 'bad.md')).toThrow(
      /'kind' must be one of 'page', 'post', 'collection'/
    );
  });

  it('should reject invalid publishedAt date string in post', () => {
    const raw = `---
kind: post
title: Bad Date
publishedAt: not-a-real-date-at-all
---`;

    expect(() => parseMarkdown(raw, 'bad-date.md')).toThrow(
      /Field 'publishedAt' must be a valid ISO date string/
    );
  });

  it('should reject non-positive integer limit in collection', () => {
    const raw = `---
kind: collection
title: Bad Limit
limit: -3
---`;

    expect(() => parseMarkdown(raw, 'bad-limit.md')).toThrow(
      /'limit' must be a positive integer/
    );
  });

  it('should handle markdown without any frontmatter', () => {
    const raw = `# Just a Heading\n\nThis is regular markdown content without frontmatter.`;
    const result = parseMarkdown(raw, 'simple.md');
    expect(result.data.kind).toBe('page');
    expect(result.content).toContain('# Just a Heading');
  });

  it('should handle invalid YAML syntax with descriptive error', () => {
    const brokenYaml = `---
title: [unclosed list
invalid: yaml: here:
---
# Heading`;

    expect(() => parseMarkdown(brokenYaml, 'broken.md')).toThrow(/Failed to parse frontmatter/);
  });
});

describe('renderMarkdownToHtml (Tables and Full Markdown Syntax)', () => {
  it('should render standard Markdown tables with alignments', () => {
    const markdown = `
| Command | Purpose | Target |
| :--- | :---: | ---: |
| \`build\` | Compile site | **Production** |
| \`check\` | Audit links | Local dev |
`;
    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<table');
    expect(html).toContain('<thead>');
    expect(html).toContain('<tbody>');
    expect(html).toContain('<th style="text-align: left">Command</th>');
    expect(html).toContain('<th style="text-align: center">Purpose</th>');
    expect(html).toContain('<th style="text-align: right">Target</th>');
    expect(html).toContain('<code>build</code>');
    expect(html).toContain('<strong>Production</strong>');
  });

  it('should support escaped pipes in table cells', () => {
    const markdown = `
| Option | Pattern | Description |
|---|---|---|
| Split | \`a \\| b\` | Either a or b |
`;
    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<table');
    expect(html).toContain('<code>a | b</code>');
    expect(html).toContain('Either a or b');
  });

  it('should render task lists with checkboxes', () => {
    const markdown = `
- [x] Completed task
- [ ] Incomplete task
`;
    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<li class="task-list-item"><input type="checkbox" checked disabled /> Completed task</li>');
    expect(html).toContain('<li class="task-list-item"><input type="checkbox" disabled /> Incomplete task</li>');
  });

  it('should render strikethrough, highlights, and footnotes', () => {
    const markdown = `
This is ~~cancelled~~ and ==important== text with a footnote[^1].

[^1]: Verified reference note.
`;
    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<del>cancelled</del>');
    expect(html).toContain('<mark>important</mark>');
    expect(html).toContain('<sup class="footnote-ref"><a href="#fn-1" id="fnref-1">[1]</a></sup>');
    expect(html).toContain('<section class="footnotes">');
    expect(html).toContain('<li id="fn-1"><p>Verified reference note.');
  });

  it('should render callouts / admonitions with custom titles', () => {
    const markdown = `
:::tip Pro Deployment Tip
Always check internal links before running production deploy.
:::
`;
    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('class="callout callout-tip"');
    expect(html).toContain('class="callout-title"');
    expect(html).toContain('Pro Deployment Tip');
    expect(html).toContain('Always check internal links');
  });

  it('should support raw inline HTML tags with attributes', () => {
    const markdown = `Welcome to <span class="badge badge-success" style="color: green;">v2.0</span> of our app. Press <kbd>Cmd</kbd> + <kbd>K</kbd> to search.

Visit <a href="https://example.com" target="_blank" rel="noopener">Example</a> or check <font color="red">warning notice</font>.`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<span class="badge badge-success" style="color: green;">v2.0</span>');
    expect(html).toContain('<kbd>Cmd</kbd>');
    expect(html).toContain('<kbd>K</kbd>');
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noopener">Example</a>');
    expect(html).toContain('<font color="red">warning notice</font>');
  });

  it('should support raw block-level HTML elements without invalid p wrapping', () => {
    const markdown = `
<details>
  <summary>Click to view secret details</summary>
  <p>Hidden body content with <strong>bold</strong> text</p>
</details>

<div class="custom-card">
  <span>Card Content</span>
</div>

<!-- Author comment: check before publish -->
`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<details>');
    expect(html).toContain('<summary>Click to view secret details</summary>');
    expect(html).toContain('</details>');
    expect(html).toContain('<div class="custom-card">');
    expect(html).toContain('<!-- Author comment: check before publish -->');
    // Ensure block HTML tags are not erroneously wrapped in <p><details></p>
    expect(html).not.toContain('<p><details>');
    expect(html).not.toContain('<p></details></p>');
  });

  it('should preserve standard and numeric HTML entities', () => {
    const markdown = `Copyright &copy; 2026 VoluDoc &mdash; Built with &hearts; and &#9733; stars.`;
    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('&copy;');
    expect(html).toContain('&mdash;');
    expect(html).toContain('&hearts;');
    expect(html).toContain('&#9733;');
    expect(html).not.toContain('&amp;copy;');
  });

  it('should support reference-style links and images', () => {
    const markdown = `Check out [Google][1] or the [Home] documentation. Also see ![Logo][img].

[1]: https://google.com "Google Search"
[Home]: /guides/intro
[img]: /assets/logo.png "VoluDoc Logo"`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<a href="https://google.com" target="_blank" rel="noopener noreferrer" title="Google Search">Google</a>');
    expect(html).toContain('<a href="/guides/intro">Home</a>');
    expect(html).toContain('<img src="/assets/logo.png" alt="Logo" title="VoluDoc Logo" loading="lazy" class="content-image" />');
  });

  it('should support Setext headings and custom heading IDs', () => {
    const markdown = `
Top Level Title
===============

Sub Section
-----------

### Config Options {#custom-config-anchor}
`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<h1 id="top-level-title">Top Level Title</h1>');
    expect(html).toContain('<h2 id="sub-section">Sub Section</h2>');
    expect(html).toContain('<h3 id="custom-config-anchor">Config Options</h3>');
  });

  it('should support definition lists and underline formatting', () => {
    const markdown = `
Markdown
: Lightweight markup language with plain-text formatting syntax.

This is ++underlined text++.
`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<dl>');
    expect(html).toContain('<dt>Markdown</dt>');
    expect(html).toContain('<dd>Lightweight markup language with plain-text formatting syntax.</dd>');
    expect(html).toContain('</dl>');
    expect(html).toContain('<u>underlined text</u>');
  });

  it('should support raw HTML tags inside GFM tables', () => {
    const markdown = `
| Component | Status | Shortcut |
| :--- | :--- | :--- |
| Core Engine | <span style="color: green;">Active</span> | <kbd>Ctrl</kbd>+<kbd>B</kbd> |
`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<span style="color: green;">Active</span>');
    expect(html).toContain('<kbd>Ctrl</kbd>+<kbd>B</kbd>');
  });
});


