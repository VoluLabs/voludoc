import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';

describe('Internal Link Integrity & Link Dependency Graph', () => {
  it('should resolve internal relative links and populate bidirectional links and backlinks', async () => {
    const virtualFiles = {
      'content/guides/setup.md': `---
title: Setup Guide
---
# Setup Guide

Refer to the [Installation](./installation.md) and [About Page](/about.md) for more details.
Also see [Deep Customization](deep/customization.md).
`,
      'content/guides/installation.md': `---
title: Installation
---
# Installation

Return to [Setup Guide](setup.md).
`,
      'content/guides/deep/customization.md': `---
title: Deep Customization
---
# Customization

Go back to [Setup Guide](../setup.md).
`,
      'content/about.md': `---
title: About Us
---
# About Us

See [Setup Guide](guides/setup.md).
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    const setupItem = result.manifest.content.find((c) => c.id === 'guides/setup')!;
    const installItem = result.manifest.content.find((c) => c.id === 'guides/installation')!;
    const customItem = result.manifest.content.find((c) => c.id === 'guides/deep/customization')!;
    const aboutItem = result.manifest.content.find((c) => c.id === 'about')!;

    expect(setupItem).toBeDefined();
    expect(installItem).toBeDefined();
    expect(customItem).toBeDefined();
    expect(aboutItem).toBeDefined();

    // 1. Check outbound links from guides/setup
    expect(setupItem.links).toContain('guides/installation');
    expect(setupItem.links).toContain('guides/deep/customization');
    expect(setupItem.links).toContain('about');

    // 2. Check backlinks to guides/setup
    expect(setupItem.backlinks).toContain('guides/installation');
    expect(setupItem.backlinks).toContain('guides/deep/customization');
    expect(setupItem.backlinks).toContain('about');

    // 3. No broken link diagnostics should be emitted
    expect(result.diagnostics.length).toBe(0);
    expect(result.manifest.diagnostics).toBeUndefined();
  });

  it('should detect broken internal links and emit diagnostics in warn mode by default', async () => {
    const virtualFiles = {
      'content/index.md': `---
title: Home
---
# Welcome

Visit [Existing Guide](guide.md) or [Missing Page](non-existent-page.md).
Also check external [Google](https://google.com) link.
`,
      'content/guide.md': `---
title: Guide
---
# Guide

All good here.
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    expect(result.diagnostics.length).toBe(1);
    expect(result.manifest.diagnostics?.length).toBe(1);
    expect(result.diagnostics[0].rule).toBe('broken-link');
    expect(result.diagnostics[0].level).toBe('warning');
    expect(result.diagnostics[0].message).toContain('non-existent-page.md');
    expect(result.manifest.stats.brokenLinks).toBe(1);
  });

  it('should throw an error during compilation when onBrokenLink is set to error in config', async () => {
    const virtualFiles = {
      'content/config.yaml': `
title: Strict Docs
links:
  onBrokenLink: error
`,
      'content/index.md': `---
title: Home
---
# Welcome

Broken reference: [Broken Page](does-not-exist.md)
`,
    };

    await expect(
      compileContent({
        contentDir: 'content',
        virtualFiles,
      })
    ).rejects.toThrow(/Compilation failed due to broken internal links/);
  });

  it('should validate anchor links (#anchor) against heading TOC', async () => {
    const virtualFiles = {
      'content/guide.md': `---
title: Guide
---
# Guide Title

## Quick Start

See [Valid Anchor](#quick-start) and [Invalid Anchor](#missing-section).
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    expect(result.diagnostics.length).toBe(1);
    expect(result.diagnostics[0].rule).toBe('broken-anchor');
    expect(result.diagnostics[0].message).toContain('#missing-section');
  });
});
