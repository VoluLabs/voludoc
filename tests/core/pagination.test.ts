import { describe, expect, it } from 'vitest';
import { buildCollectionPagination } from '../../src/core/collection-resolver.js';
import { compileContent } from '../../src/core/compiler.js';
import type { ResolvedCollection } from '../../src/core/types.js';

describe('Collection Pagination Helpers', () => {
  it('chunks item IDs into deterministic pagination structure', () => {
    const itemIds = ['post-1', 'post-2', 'post-3', 'post-4', 'post-5', 'post-6', 'post-7'];
    const pagination = buildCollectionPagination(itemIds, 3);

    expect(pagination.pageSize).toBe(3);
    expect(pagination.totalItems).toBe(7);
    expect(pagination.totalPages).toBe(3);
    expect(pagination.pages.length).toBe(3);

    expect(pagination.pages[0]).toEqual({
      pageNumber: 1,
      itemIds: ['post-1', 'post-2', 'post-3'],
      hasNextPage: true,
      hasPrevPage: false,
    });

    expect(pagination.pages[1]).toEqual({
      pageNumber: 2,
      itemIds: ['post-4', 'post-5', 'post-6'],
      hasNextPage: true,
      hasPrevPage: true,
    });

    expect(pagination.pages[2]).toEqual({
      pageNumber: 3,
      itemIds: ['post-7'],
      hasNextPage: false,
      hasPrevPage: true,
    });
  });

  it('calculates pagination in compiler for collections with pageSize in frontmatter', async () => {
    const virtualFiles: Record<string, string> = {
      'content/posts/p1.md': `---
kind: post
title: Post 1
publishedAt: 2026-01-01
tags: ['tech']
---
P1`,
      'content/posts/p2.md': `---
kind: post
title: Post 2
publishedAt: 2026-01-02
tags: ['tech']
---
P2`,
      'content/posts/p3.md': `---
kind: post
title: Post 3
publishedAt: 2026-01-03
tags: ['tech']
---
P3`,
      'content/posts/p4.md': `---
kind: post
title: Post 4
publishedAt: 2026-01-04
tags: ['tech']
---
P4`,
      'content/tech-feed.md': `---
kind: collection
title: Tech Feed
filter:
  tags: ['tech']
pageSize: 2
---
# Tech Feed
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    const feed = result.manifest.content.find((c) => c.slug === 'tech-feed') as ResolvedCollection;
    expect(feed).toBeDefined();
    expect(feed.kind).toBe('collection');
    expect(feed.items.length).toBe(4);
    expect(feed.pagination).toBeDefined();
    expect(feed.pagination?.pageSize).toBe(2);
    expect(feed.pagination?.totalPages).toBe(2);
    expect(feed.pagination?.pages.length).toBe(2);
    expect(feed.pagination?.pages[0].itemIds.length).toBe(2);
    expect(feed.pagination?.pages[1].itemIds.length).toBe(2);
  });
});
