import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';
import { findAssetByPath, resolveAssets } from '../../src/core/asset-resolver.js';
import { scanVirtualFiles } from '../../src/core/scanner.js';

describe('Asset Discovery & Registry', () => {
  it('scans and registers media and static assets into content tree and manifest', async () => {
    const virtualFiles: Record<string, string> = {
      'content/index.md': `---
kind: page
title: Home
---
# Welcome

![Logo](./images/logo.png)
![Architecture](/assets/diagrams/arch.svg)
`,
      'content/images/logo.png': 'fake-png-binary-content',
      'content/assets/diagrams/arch.svg': '<svg><rect width="100" height="100"/></svg>',
      'content/downloads/whitepaper.pdf': 'fake-pdf-content',
      'content/config.json': '{"title": "Custom Doc"}',
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    expect(result.assets).toBeDefined();
    expect(result.assets.length).toBe(3); // logo.png, arch.svg, whitepaper.pdf (config.json excluded)

    const logoAsset = result.assets.find((a) => a.name === 'logo.png');
    expect(logoAsset).toBeDefined();
    expect(logoAsset?.mimeType).toBe('image/png');
    expect(logoAsset?.extension).toBe('.png');
    expect(logoAsset?.referencedBy).toContain(result.manifest.content[0].id);

    const svgAsset = result.assets.find((a) => a.name === 'arch.svg');
    expect(svgAsset).toBeDefined();
    expect(svgAsset?.mimeType).toBe('image/svg+xml');
    expect(svgAsset?.extension).toBe('.svg');
    expect(svgAsset?.referencedBy).toContain(result.manifest.content[0].id);

    expect(result.manifest.stats.totalAssets).toBe(3);
  });

  it('detects broken image references and emits diagnostics', async () => {
    const virtualFiles: Record<string, string> = {
      'content/page.md': `---
kind: page
title: Page With Missing Asset
---
![Missing Diagram](./images/non-existent.png)
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    expect(result.diagnostics.length).toBeGreaterThan(0);
    const brokenAssetDiag = result.diagnostics.find((d) => d.rule === 'broken-asset');
    expect(brokenAssetDiag).toBeDefined();
    expect(brokenAssetDiag?.targetPath).toBe('./images/non-existent.png');
  });

  it('resolves assets relative to documents correctly', () => {
    const tree = scanVirtualFiles(
      {
        'content/guides/intro.md': '# Intro',
        'content/guides/images/screenshot.png': 'png',
        'content/assets/banner.webp': 'webp',
      },
      'content'
    );

    const assets = resolveAssets(tree);
    expect(assets.length).toBe(2);

    const relativeMatch = findAssetByPath(assets, './images/screenshot.png', 'guides/intro.md');
    expect(relativeMatch).toBeDefined();
    expect(relativeMatch?.name).toBe('screenshot.png');

    const rootMatch = findAssetByPath(assets, '/assets/banner.webp', 'guides/intro.md');
    expect(rootMatch).toBeDefined();
    expect(rootMatch?.name).toBe('banner.webp');
  });
});
