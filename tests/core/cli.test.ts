import { describe, expect, it } from 'vitest';
import path from 'node:path';
import fs from 'node:fs';
import { initProject } from '../../src/cli/init.js';
import { compileContent } from '../../src/core/compiler.js';
import { exportStaticSiteCli } from '../../src/generator/export-cli.js';

describe('VoluDoc CLI & Package Distribution', () => {
  it('should initialize a valid documentation scaffolding with initProject', () => {
    const testDir = path.resolve('/tmp/voludoc-cli-init-test');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }

    initProject(testDir, {
      template: 'docs',
      title: 'Scaffolded Docs',
    });

    expect(fs.existsSync(path.join(testDir, 'config.yaml'))).toBe(true);
    expect(fs.existsSync(path.join(testDir, 'index.md'))).toBe(true);
    expect(fs.existsSync(path.join(testDir, 'guides/getting-started.md'))).toBe(true);
    expect(fs.existsSync(path.join(testDir, 'guides/configuration.md'))).toBe(true);

    const configContent = fs.readFileSync(path.join(testDir, 'config.yaml'), 'utf-8');
    expect(configContent).toContain('title: "Scaffolded Docs"');
    expect(configContent).toContain('theme: "docs"');

    // Clean up
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should compile on-disk initialized project with compileContent and export to static HTML', async () => {
    const testDir = path.resolve('/tmp/hypermd-cli-e2e-test');
    const outDir = path.resolve('/tmp/hypermd-cli-e2e-out');

    if (fs.existsSync(testDir)) fs.rmSync(testDir, { recursive: true, force: true });
    if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });

    initProject(testDir, {
      template: 'developer',
      title: 'E2E Developer Site',
    });

    const result = await compileContent({
      contentDir: testDir,
    });

    expect(result.manifest.title).toBe('E2E Developer Site');
    expect(result.manifest.stats.totalPages).toBeGreaterThanOrEqual(3);
    expect(result.diagnostics.length).toBe(0);

    await exportStaticSiteCli(testDir, {
      outputDir: outDir,
      theme: 'developer',
    });

    expect(fs.existsSync(path.join(outDir, 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'guides/getting-started.html'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'search-index.json'))).toBe(true);

    const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf-8');
    expect(html).toContain('E2E Developer Site');
    expect(html).toContain('mermaid');

    // Clean up
    fs.rmSync(testDir, { recursive: true, force: true });
    fs.rmSync(outDir, { recursive: true, force: true });
  });
});
