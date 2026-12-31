import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';

describe('Architecture: Decoupled Semantics and Presentation', () => {
  it('should never mutate canonical content metadata when presentation labels are customized in config', async () => {
    const virtualFiles = {
      'content/config.yaml': `title: Test Site
navigation:
  - title: Navigation Group
    children:
      - source: articles/deep-dive.md
        title: Presentation Title (Nav Override)
        description: Presentation Description
        order: 99
`,
      'content/articles/deep-dive.md': `---
kind: post
title: Canonical Markdown Title
description: Canonical Markdown Description
publishedAt: 2026-08-24
categories: [engineering]
tags: [compiler]
order: 1
---
# Content`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    // 1. Check Canonical Content Model (manifest.content & contentIndex)
    const contentItem = result.manifest.content.find((c) => c.id === 'articles/deep-dive');
    expect(contentItem).toBeDefined();
    expect(contentItem?.title).toBe('Canonical Markdown Title'); // MUST NOT BE OVERRIDDEN BY CONFIG
    expect(contentItem?.description).toBe('Canonical Markdown Description');
    expect(contentItem?.order).toBe(1);
    expect(contentItem?.kind).toBe('post');

    const indexItem = result.contentIndex.getById('articles/deep-dive');
    expect(indexItem?.title).toBe('Canonical Markdown Title');

    // 2. Check Presentation Navigation Model (manifest.navigation)
    expect(result.manifest.navigation.length).toBe(1);
    const navGroup = result.manifest.navigation[0];
    expect(navGroup.type).toBe('group');
    expect(navGroup.title).toBe('Navigation Group');

    const navItem = navGroup.children?.[0];
    expect(navItem).toBeDefined();
    expect(navItem?.type).toBe('page');
    expect(navItem?.sourceId).toBe('articles/deep-dive');
    expect(navItem?.title).toBe('Presentation Title (Nav Override)'); // Config presentation title applied here!
    expect(navItem?.description).toBe('Presentation Description');
    expect(navItem?.order).toBe(99);
  });

  it('should accurately calculate ManifestStats across different content kinds', async () => {
    const virtualFiles = {
      'content/page-1.md': `---
kind: page
title: Page 1
---
# Page 1`,
      'content/page-2.md': `---
kind: page
title: Page 2
hidden: true
---
# Page 2`,
      'content/posts/post-1.md': `---
kind: post
title: Post 1
publishedAt: 2026-08-20
---
# Post 1`,
      'content/posts/post-2.md': `---
kind: post
title: Post 2
publishedAt: 2026-08-21
---
# Post 2`,
      'content/collections/feed.md': `---
kind: collection
title: Feed
filter:
  kind: post
---
# Feed`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    expect(result.manifest.stats.totalPages).toBe(2);
    expect(result.manifest.stats.totalPosts).toBe(2);
    expect(result.manifest.stats.totalCollections).toBe(1);
    expect(result.manifest.stats.totalSections).toBe(2); // 'posts', 'collections'
    expect(result.manifest.stats.hiddenPages).toBe(1);
  });
});
