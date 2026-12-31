import { describe, expect, it } from 'vitest';
import {
  calculateReadingTime,
  extractExcerpt,
  extractHeadings,
  stripCodeBlocks,
  stripMarkdownFormatting,
} from '../../src/core/markdown-structure.js';

describe('Markdown Structural Analysis (TOC, Excerpts & Reading Time)', () => {
  it('should extract hierarchical table of contents with nested children', () => {
    const markdown = `
# Main Guide

Introduction paragraph.

## Quickstart

Get started here.

### Installation

Install via npm.

### Configuration

Setup config.

## Advanced Usage

For experts.

### Deep Dive

Deep technical concepts.

#### Kernel Details

Low-level info.
`;

    const toc = extractHeadings(markdown);

    expect(toc.length).toBe(1); // One top-level H1
    expect(toc[0].title).toBe('Main Guide');
    expect(toc[0].id).toBe('main-guide');
    expect(toc[0].level).toBe(1);
    expect(toc[0].children?.length).toBe(2); // Quickstart and Advanced Usage

    // H2: Quickstart
    const quickstart = toc[0].children![0];
    expect(quickstart.title).toBe('Quickstart');
    expect(quickstart.id).toBe('quickstart');
    expect(quickstart.level).toBe(2);
    expect(quickstart.children?.length).toBe(2); // Installation and Configuration
    expect(quickstart.children![0].title).toBe('Installation');
    expect(quickstart.children![1].title).toBe('Configuration');

    // H2: Advanced Usage
    const advanced = toc[0].children![1];
    expect(advanced.title).toBe('Advanced Usage');
    expect(advanced.children?.length).toBe(1); // Deep Dive
    expect(advanced.children![0].title).toBe('Deep Dive');
    expect(advanced.children![0].children?.length).toBe(1); // Kernel Details (H4 under H3)
    expect(advanced.children![0].children![0].title).toBe('Kernel Details');
    expect(advanced.children![0].children![0].level).toBe(4);
  });

  it('should ignore headings inside fenced code blocks and handle duplicate titles with unique slug suffixes', () => {
    const markdown = `
# Section Title

Here is some code:

\`\`\`markdown
# Fake Heading in Code Block
## Fake Subheading
\`\`\`

## Section Title

~~~ts
// # Another fake heading in comment
~~~

### Section Title
`;

    const toc = extractHeadings(markdown);

    expect(toc.length).toBe(1);
    expect(toc[0].id).toBe('section-title');
    expect(toc[0].children?.length).toBe(1);

    // Second "Section Title" (H2)
    const h2 = toc[0].children![0];
    expect(h2.id).toBe('section-title-1');
    expect(h2.children?.length).toBe(1);

    // Third "Section Title" (H3)
    const h3 = h2.children![0];
    expect(h3.id).toBe('section-title-2');
  });

  it('should strip markdown formatting from headings', () => {
    const markdown = `
# Welcome to **Awesome** *Project* with \`CLI\`
## Using [Hyperlinks](https://example.com) & ~~Old Info~~
`;

    const toc = extractHeadings(markdown);

    expect(toc[0].title).toBe('Welcome to Awesome Project with CLI');
    expect(toc[0].id).toBe('welcome-to-awesome-project-with-cli');
    expect(toc[0].children![0].title).toBe('Using Hyperlinks & Old Info');
  });

  it('should extract plain text summary excerpts from first paragraph', () => {
    const markdown = `
# Overview

This is the **first paragraph** that explains the core purpose of the project. It includes a [link](https://example.com) and \`code\` snippet.

This is the second paragraph which should be ignored for the summary excerpt.
`;

    const excerpt = extractExcerpt(markdown, 100);
    expect(excerpt).toContain('This is the first paragraph that explains the core purpose of the project.');
    expect(excerpt).not.toContain('**');
    expect(excerpt).not.toContain('`');
    expect(excerpt).not.toContain('second paragraph');
  });

  it('should calculate reading time metrics accurately', () => {
    const shortText = 'Word '.repeat(50);
    const reading1 = calculateReadingTime(shortText);
    expect(reading1.words).toBe(50);
    expect(reading1.minutes).toBe(1);
    expect(reading1.text).toBe('1 min read');

    const longText = 'Word '.repeat(450);
    const reading2 = calculateReadingTime(longText);
    expect(reading2.words).toBe(450);
    expect(reading2.minutes).toBe(3); // 450 / 200 = 2.25 -> 3 mins
    expect(reading2.text).toBe('3 min read');
  });
});
