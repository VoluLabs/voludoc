import { describe, expect, it } from 'vitest';
import { queryCollectionItems, resolveCollections } from '../../src/core/collection-resolver.js';
import { InMemoryContentIndex } from '../../src/core/content-index.js';
import { resolveContentItems } from '../../src/core/resolver.js';
import { scanVirtualFiles } from '../../src/core/scanner.js';
import type { ResolvedCollection } from '../../src/core/types.js';

describe('ContentIndex & Collection Query Resolver', () => {
  const virtualFiles = {
    'content/posts/post-1.md': `---
kind: post
title: Compiler Architecture
publishedAt: 2026-08-01
categories: [engineering]
tags: [compiler, typescript]
---
# Content`,
    'content/posts/post-2.md': `---
kind: post
title: Type Checking
publishedAt: 2026-08-15
categories: [engineering]
tags: [typescript]
---
# Content`,
    'content/posts/post-3.md': `---
kind: post
title: Product Roadmap
publishedAt: 2026-08-20
categories: [product]
tags: [roadmap]
---
# Content`,
    'content/pages/about.md': `---
kind: page
title: About Us
---
# About`,
    'content/collections/engineering.md': `---
kind: collection
title: Engineering Posts
filter:
  kind: post
  categories: [engineering]
sort:
  field: publishedAt
  direction: desc
---
# Engineering`,
  };

  it('should index content items by canonical ID, path, and kind', () => {
    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    expect(index.all().length).toBe(5);

    const post1 = index.getById('posts/post-1');
    expect(post1).toBeDefined();
    expect(post1?.title).toBe('Compiler Architecture');

    const byPath = index.getByPath('posts/post-1.md');
    expect(byPath?.id).toBe('posts/post-1');

    const posts = index.findByKind('post');
    expect(posts.length).toBe(3);

    const pages = index.findByKind('page');
    expect(pages.length).toBe(1);

    const collections = index.findByKind('collection');
    expect(collections.length).toBe(1);
  });

  it('should query and resolve collection items with filtering and sorting', () => {
    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const resolved = resolveCollections(items, index);
    const collection = resolved.find((i) => i.id === 'collections/engineering') as ResolvedCollection;

    expect(collection).toBeDefined();
    expect(collection.items.length).toBe(2);
    // Sorted by publishedAt desc: post-2 (2026-08-15) before post-1 (2026-08-01)
    expect(collection.items).toEqual(['posts/post-2', 'posts/post-1']);
  });

  it('should filter by tags, date range, and apply limits', () => {
    const extraFiles = {
      ...virtualFiles,
      'content/collections/ts-limited.md': `---
kind: collection
title: TS Guides
filter:
  kind: post
  tags: [typescript]
  publishedAfter: 2026-08-05
limit: 1
---
# TS`,
    };

    const tree = scanVirtualFiles(extraFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const resolved = resolveCollections(items, index);
    const collection = resolved.find((i) => i.id === 'collections/ts-limited') as ResolvedCollection;

    expect(collection.items).toEqual(['posts/post-2']);
  });

  it('should prevent self-reference in collection queries', () => {
    const recursiveFiles = {
      'content/collections/all-collections.md': `---
kind: collection
title: Meta Collection
filter:
  kind: collection
---
# Meta`,
    };

    const tree = scanVirtualFiles(recursiveFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const resolved = resolveCollections(items, index);
    const collection = resolved.find((i) => i.id === 'collections/all-collections') as ResolvedCollection;

    // Self-reference excluded
    expect(collection.items).not.toContain('collections/all-collections');
    expect(collection.items.length).toBe(0);
  });
});
