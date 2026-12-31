import { describe, expect, it } from 'vitest';
import { InMemoryContentIndex } from '../../src/core/content-index.js';
import { generateNavigationTree } from '../../src/core/navigation.js';
import { resolveContentItems } from '../../src/core/resolver.js';
import { scanVirtualFiles } from '../../src/core/scanner.js';

describe('Deterministic Ordering Policy', () => {
  it('should order items with explicit order first, ascending', () => {
    const virtualFiles = {
      'content/zebra.md': `---
title: Zebra
order: 1
---
# Zebra`,
      'content/apple.md': `---
title: Apple
order: 2
---
# Apple`,
      'content/banana.md': `---
title: Banana
---
# Banana`,
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);
    const nav = generateNavigationTree(tree, index, {});

    // Zebra (order: 1) -> Apple (order: 2) -> Banana (no order, alphabetical)
    expect(nav.map((n) => n.title)).toEqual(['Zebra', 'Apple', 'Banana']);
  });

  it('should fall back to alphabetical ordering for items without explicit order', () => {
    const virtualFiles = {
      'content/zebra.md': '# Zebra',
      'content/apple.md': '# Apple',
      'content/mango.md': '# Mango',
      'content/banana.md': '# Banana',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);
    const nav = generateNavigationTree(tree, index, {});

    expect(nav.map((n) => n.title)).toEqual(['Apple', 'Banana', 'Mango', 'Zebra']);
  });

  it('should place folders before files when neither has explicit order', () => {
    const virtualFiles = {
      'content/alpha-page.md': '# Alpha Page',
      'content/beta-section/sub.md': '# Sub',
      'content/charlie-page.md': '# Charlie Page',
      'content/delta-section/sub.md': '# Sub',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const items = resolveContentItems(tree);
    const index = new InMemoryContentIndex(items);
    const nav = generateNavigationTree(tree, index, {});

    // Folders (Beta Section, Delta Section) then Files (Alpha Page, Charlie Page)
    expect(nav.map((n) => n.title)).toEqual([
      'Beta Section',
      'Delta Section',
      'Alpha Page',
      'Charlie Page',
    ]);
  });
});
