import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';
import { generateSearchIndex, searchContent, cleanMarkdownText } from '../../src/core/search-index.js';
import type { ResolvedPage } from '../../src/core/types.js';

describe('Search Index Generation & Search Engine', () => {
  it('cleans markdown formatting properly', () => {
    const raw = `
# Main Title
Welcome to **bold** and *italic* and [link text](https://google.com).
![Image Alt](./img.png)
\`inline code\`
\`\`\`ts
const x = 1;
\`\`\`
> A blockquote
`;
    const cleaned = cleanMarkdownText(raw);
    expect(cleaned).not.toContain('#');
    expect(cleaned).not.toContain('**');
    expect(cleaned).not.toContain('https://google.com');
    expect(cleaned).toContain('Welcome to bold and italic and link text');
    expect(cleaned).toContain('inline code');
    expect(cleaned).not.toContain('const x = 1;');
  });

  it('generates search index records chunked by headings', () => {
    const page: ResolvedPage = {
      id: 'guides/authentication',
      kind: 'page',
      sourcePath: 'content/guides/auth.md',
      relativePath: 'guides/auth.md',
      slug: 'guides/authentication',
      title: 'Authentication Guide',
      content: `
Overview of security and API keys.

## API Key Setup

Generate your key in the dashboard settings.

### OAuth Flow

Users can authorize third-party integrations with OAuth2.

## Session Management

JWT tokens expire after 24 hours.
`,
      frontmatter: {
        tags: ['security', 'auth'],
      },
      tags: ['security', 'auth'],
      hidden: false,
    };

    const records = generateSearchIndex([page]);

    // Expect 1 base record + 3 heading records (API Key Setup, OAuth Flow, Session Management)
    expect(records.length).toBe(4);

    const baseRecord = records.find((r) => r.id === 'guides/authentication');
    expect(baseRecord).toBeDefined();
    expect(baseRecord?.url).toBe('/guides/authentication');
    expect(baseRecord?.tags).toContain('security');

    const headingRecord = records.find((r) => r.id === 'guides/authentication#api-key-setup');
    expect(headingRecord).toBeDefined();
    expect(headingRecord?.heading).toBe('API Key Setup');
    expect(headingRecord?.anchor).toBe('api-key-setup');
    expect(headingRecord?.url).toBe('/guides/authentication#api-key-setup');
    expect(headingRecord?.content).toContain('Generate your key');
  });

  it('performs scored client-side search with highlights', () => {
    const records = [
      {
        id: '1',
        documentId: '1',
        slug: 'quickstart',
        url: '/quickstart',
        title: 'Quickstart Guide',
        content: 'Learn how to install and configure the CLI tool in under 5 minutes.',
        kind: 'page' as const,
        tags: ['beginner', 'setup'],
        hierarchy: ['Docs', 'Quickstart Guide'],
        tokens: ['quickstart', 'guide', 'install', 'configure', 'cli', 'beginner', 'setup'],
      },
      {
        id: '2',
        documentId: '2',
        slug: 'api-reference',
        url: '/api-reference',
        title: 'REST API Reference',
        heading: 'Endpoints & Authentication',
        anchor: 'endpoints',
        content: 'Comprehensive reference of all available HTTP endpoints.',
        kind: 'page' as const,
        tags: ['api', 'reference'],
        hierarchy: ['Docs', 'REST API Reference', 'Endpoints & Authentication'],
        tokens: ['rest', 'api', 'reference', 'endpoints', 'authentication', 'http'],
      },
    ];

    const results = searchContent(records, 'quickstart');
    expect(results.length).toBe(1);
    expect(results[0].record.title).toBe('Quickstart Guide');
    expect(results[0].score).toBeGreaterThan(50);
    expect(results[0].matchField).toBe('title');

    const apiResults = searchContent(records, 'endpoints');
    expect(apiResults.length).toBe(1);
    expect(apiResults[0].record.heading).toBe('Endpoints & Authentication');
  });

  it('compiles search index automatically during compileContent pipeline', async () => {
    const virtualFiles: Record<string, string> = {
      'content/index.md': `---
kind: page
title: Home Page
---
# Welcome
Everything about documentation.
`,
      'content/guides/intro.md': `---
kind: page
title: Getting Started
tags: ['guides']
---
# Getting Started
Here is the guide.

## Installation
Run npm install.
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    expect(result.searchIndex).toBeDefined();
    expect(result.searchIndex!.length).toBeGreaterThanOrEqual(3);
    expect(result.manifest.stats.searchRecords).toBe(result.searchIndex!.length);
  });
});
