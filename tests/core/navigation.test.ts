import { describe, expect, it } from 'vitest';
import { InMemoryContentIndex } from '../../src/core/content-index.js';
import { generateNavigationTree } from '../../src/core/navigation.js';
import { resolveContentItems } from '../../src/core/resolver.js';
import { scanVirtualFiles } from '../../src/core/scanner.js';
import type { SiteConfig } from '../../src/core/types.js';

describe('Navigation Generator & Presentation Customization', () => {
  it('should automatically generate navigation from filesystem structure', () => {
    const virtualFiles = {
      'content/about.md': '# About',
      'content/introduction/getting-started.md': '# Getting Started',
      'content/introduction/installation.md': '# Installation',
      'content/tutorials/basic.md': '# Basic',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);
    const nav = generateNavigationTree(tree, index, {});

    expect(nav.length).toBe(3); // introduction (section), tutorials (section), about (page)
    const introSection = nav.find((n) => n.title === 'Introduction');
    expect(introSection?.type).toBe('section');
    expect(introSection?.children?.length).toBe(2);

    const childTitles = introSection?.children?.map((c) => c.title);
    expect(childTitles).toContain('Getting Started');
    expect(childTitles).toContain('Installation');
  });

  it('should support virtual navigation groups', () => {
    const virtualFiles = {
      'content/guides/intro.md': '# Intro',
      'content/guides/setup.md': '# Setup',
      'content/about.md': '# About',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const config: SiteConfig = {
      navigation: [
        {
          title: 'Learning Hub',
          children: [
            { source: 'guides/intro.md' },
            { source: 'guides/setup.md' },
          ],
        },
        {
          source: 'about.md',
        },
      ],
    };

    const nav = generateNavigationTree(tree, index, config);
    expect(nav.length).toBe(2);

    const group = nav[0];
    expect(group.type).toBe('group');
    expect(group.title).toBe('Learning Hub');
    expect(group.children?.length).toBe(2);
    expect(group.children?.[0].sourceId).toBe('guides/intro');
    expect(group.children?.[1].sourceId).toBe('guides/setup');
  });

  it('should allow source reuse with unique navigation IDs', () => {
    const virtualFiles = {
      'content/posts/release.md': '# Release Notes',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const config: SiteConfig = {
      navigation: [
        {
          title: 'Featured',
          children: [
            { source: 'posts/release.md', title: 'Latest 1.0 Release' },
          ],
        },
        {
          title: 'Archive',
          children: [
            { source: 'posts/release.md', title: 'Version 1.0.0' },
          ],
        },
      ],
    };

    const nav = generateNavigationTree(tree, index, config);
    const featuredRelease = nav[0].children?.[0];
    const archiveRelease = nav[1].children?.[0];

    expect(featuredRelease).toBeDefined();
    expect(archiveRelease).toBeDefined();
    expect(featuredRelease?.sourceId).toBe('posts/release');
    expect(archiveRelease?.sourceId).toBe('posts/release');
    expect(featuredRelease?.id).not.toBe(archiveRelease?.id); // Distinct nav IDs
    expect(featuredRelease?.title).toBe('Latest 1.0 Release');
    expect(archiveRelease?.title).toBe('Version 1.0.0');
  });

  it('should support explicit children on folder sources, omitting other folder contents', () => {
    const virtualFiles = {
      'content/guides/01-one.md': '# One',
      'content/guides/02-two.md': '# Two',
      'content/guides/03-three.md': '# Three',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const config: SiteConfig = {
      navigation: [
        {
          source: 'guides',
          title: 'Curated Guides',
          children: [
            { source: 'guides/01-one.md' },
            { source: 'guides/03-three.md' },
          ],
        },
      ],
    };

    const nav = generateNavigationTree(tree, index, config);
    expect(nav.length).toBe(1);
    const section = nav[0];
    expect(section.title).toBe('Curated Guides');
    expect(section.children?.length).toBe(2);
    expect(section.children?.map((c) => c.sourceId)).toEqual(['guides/01-one', 'guides/03-three']);
  });

  it('should throw an informative error when config navigation source does not exist', () => {
    const virtualFiles = {
      'content/about.md': '# About',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const brokenConfig: SiteConfig = {
      navigation: [
        {
          source: 'tutorials/non-existent.md',
          title: 'Ghost File',
        },
      ],
    };

    expect(() => generateNavigationTree(tree, index, brokenConfig)).toThrow(
      /Configuration source not found: "tutorials\/non-existent\.md"/
    );
  });

  it('should dynamically populate navigation group from collection query', () => {
    const virtualFiles = {
      'content/posts/post-1.md': '---\nkind: post\ntitle: TypeScript Tips\npublishedAt: 2026-03-01\ncategories: [engineering]\n---\n# TS',
      'content/posts/post-2.md': '---\nkind: post\ntitle: Rust Guide\npublishedAt: 2026-04-01\ncategories: [engineering]\n---\n# Rust',
      'content/posts/post-3.md': '---\nkind: post\ntitle: Design Systems\npublishedAt: 2026-01-01\ncategories: [design]\n---\n# Design',
      'content/index.md': '# Home',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const config: SiteConfig = {
      navigation: [
        {
          source: 'index.md',
          title: 'Home',
        },
        {
          title: 'Engineering Posts',
          icon: '⚡',
          query: {
            filter: {
              kind: 'post',
              categories: ['engineering'],
            },
            sort: {
              field: 'publishedAt',
              direction: 'desc',
            },
          },
        },
      ],
    };

    const nav = generateNavigationTree(tree, index, config);
    expect(nav.length).toBe(3); // Home (page), Engineering Posts (group with 2 posts), posts (remaining unplaced post-3)

    const engGroup = nav.find((n) => n.title === 'Engineering Posts');
    expect(engGroup).toBeDefined();
    expect(engGroup?.type).toBe('group');
    expect(engGroup?.icon).toBe('⚡');
    expect(engGroup?.children?.length).toBe(2);
    expect(engGroup?.children?.[0].title).toBe('Rust Guide'); // newer date first
    expect(engGroup?.children?.[1].title).toBe('TypeScript Tips');

    // post-1 and post-2 are marked placed, so the remaining 'posts' folder only has post-3
    const postsSection = nav.find((n) => n.title === 'Posts');
    expect(postsSection).toBeDefined();
    expect(postsSection?.children?.length).toBe(1);
    expect(postsSection?.children?.[0].title).toBe('Design Systems');
  });

  it('should support autoDiscovery exclusion in site config', () => {
    const virtualFiles = {
      'content/index.md': '---\ntitle: Home\n---\n# Home',
      'content/posts/a.md': '---\nkind: post\ntitle: A\n---\n# A',
      'content/drafts/b.md': '# Draft B',
      'content/guides/c.md': '# Guide C',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const config: SiteConfig = {
      navigation: [
        {
          source: 'index.md',
        },
      ],
      autoDiscovery: {
        exclude: ['posts', 'drafts/*'],
      },
    };

    const nav = generateNavigationTree(tree, index, config);
    const titles = nav.map((n) => n.title);
    expect(titles).toContain('Home');
    expect(titles).toContain('Guides');
    expect(titles).not.toContain('Posts');
    expect(titles).not.toContain('Drafts');
  });

  it('should support disabling autoDiscovery entirely', () => {
    const virtualFiles = {
      'content/index.md': '# Home',
      'content/posts/a.md': '# A',
      'content/guides/c.md': '# Guide C',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);

    const config: SiteConfig = {
      navigation: [
        {
          source: 'index.md',
          title: 'Manual Only Home',
        },
      ],
      autoDiscovery: {
        enabled: false,
      },
    };

    const nav = generateNavigationTree(tree, index, config);
    expect(nav.length).toBe(1);
    expect(nav[0].title).toBe('Manual Only Home');
  });
});
