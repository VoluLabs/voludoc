import { describe, expect, it } from 'vitest';
import { IncrementalCompilerCache } from '../../src/core/incremental-cache.js';

describe('Incremental Compiler Cache & Change Tracking', () => {
  it('detects added, modified, deleted, and unchanged files', () => {
    const cache = new IncrementalCompilerCache();

    const initialFiles = {
      'content/index.md': '# Index',
      'content/about.md': '# About',
    };

    // First run (empty cache)
    const initialChanges = cache.detectChanges(initialFiles);
    expect(initialChanges.added).toEqual(['content/index.md', 'content/about.md']);
    expect(initialChanges.hasChanges).toBe(true);

    // Mock updating state
    cache.updateState(initialFiles, {} as any);

    // Second run with same files
    const noChanges = cache.detectChanges(initialFiles);
    expect(noChanges.hasChanges).toBe(false);
    expect(noChanges.unchanged.length).toBe(2);

    // Third run with modification and deletion
    const modifiedFiles = {
      'content/index.md': '# Index Updated',
      'content/contact.md': '# Contact New',
    };
    const nextChanges = cache.detectChanges(modifiedFiles);
    expect(nextChanges.modified).toContain('content/index.md');
    expect(nextChanges.added).toContain('content/contact.md');
    expect(nextChanges.deleted).toContain('content/about.md');
    expect(nextChanges.hasChanges).toBe(true);
  });

  it('serves results from cache on unchanged compilations', async () => {
    const cache = new IncrementalCompilerCache();

    const virtualFiles = {
      'content/index.md': `---
title: Home
---
# Welcome
`,
    };

    const firstRun = await cache.compileIncremental({
      contentDir: 'content',
      virtualFiles,
    });
    expect(firstRun.fromCache).toBe(false);

    const secondRun = await cache.compileIncremental({
      contentDir: 'content',
      virtualFiles,
    });
    expect(secondRun.fromCache).toBe(true);
    expect(cache.getStats().cacheHits).toBe(1);

    // Mutate file
    const mutatedFiles = {
      'content/index.md': `---
title: Home Updated
---
# Welcome to Updated Home
`,
    };

    const thirdRun = await cache.compileIncremental({
      contentDir: 'content',
      virtualFiles: mutatedFiles,
    });
    expect(thirdRun.fromCache).toBe(false);
    expect(thirdRun.changes.modified).toContain('content/index.md');
    expect(thirdRun.result.manifest.content[0].title).toBe('Home Updated');
  });
});
