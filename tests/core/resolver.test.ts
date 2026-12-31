import { describe, expect, it } from 'vitest';
import { resolveContentItems } from '../../src/core/resolver.js';
import { scanVirtualFiles } from '../../src/core/scanner.js';
import type { ResolvedPage, ResolvedPost } from '../../src/core/types.js';

describe('Canonical Content Semantics Resolver', () => {
  it('should resolve frontmatter metadata over filesystem defaults', () => {
    const virtualFiles = {
      'content/tutorials/basic.md': `---
kind: page
title: Fundamentals of Types
description: Frontmatter description
order: 10
slug: fundamentals-custom-slug
---
# Content`,
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    expect(items.length).toBe(1);

    const item = items[0] as ResolvedPage;
    expect(item.id).toBe('tutorials/basic');
    expect(item.kind).toBe('page');
    expect(item.title).toBe('Fundamentals of Types');
    expect(item.description).toBe('Frontmatter description');
    expect(item.order).toBe(10);
    expect(item.slug).toBe('fundamentals-custom-slug');
  });

  it('should fall back to humanized filesystem name when frontmatter title is omitted', () => {
    const virtualFiles = {
      'content/introduction/01-getting-started.md': '# Getting Started',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const item = items[0];

    expect(item.title).toBe('Getting Started');
    expect(item.order).toBe(1); // Inferred from "01-" prefix
    expect(item.slug).toBe('introduction/getting-started');
  });

  it('should correctly resolve post-specific fields (publishedAt, categories, tags)', () => {
    const virtualFiles = {
      'content/posts/my-post.md': `---
kind: post
title: My First Post
publishedAt: 2026-08-24
categories: [engineering, news]
tags: [typescript, release]
---
# Post body`,
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const post = items[0] as ResolvedPost;

    expect(post.kind).toBe('post');
    expect(post.title).toBe('My First Post');
    expect(post.publishedAt).toBe('2026-08-24');
    expect(post.categories).toEqual(['engineering', 'news']);
    expect(post.tags).toEqual(['typescript', 'release']);
  });
});
