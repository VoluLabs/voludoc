import { describe, expect, it } from 'vitest';
import { PRESET_PROJECTS, loadPresetFiles } from '../../src/studio/data/presets.js';
import { compileContent } from '../../src/core/compiler.js';

describe('Studio Presets (Lazy Glob Loader from /tutorial & /examples)', () => {
  it('lazily loads every preset from real on-disk folders and compiles with zero errors', async () => {
    expect(PRESET_PROJECTS.length).toBeGreaterThanOrEqual(6);

    for (const preset of PRESET_PROJECTS) {
      const files = await loadPresetFiles(preset.id);
      const keys = Object.keys(files);

      expect(keys.length).toBeGreaterThan(0);
      expect(keys.every((k) => k.startsWith('content/'))).toBe(true);

      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: files,
      });

      const errors = result.diagnostics.filter((d) => d.level === 'error');
      expect(errors).toEqual([]);
      expect(result.manifest.content.length).toBeGreaterThan(0);
    }
  });

  it('loads the Official Tutorial preset directly from /tutorial/ with zero duplication', async () => {
    const tutorialFiles = await loadPresetFiles('voludoc-official-tutorial');
    expect(tutorialFiles['content/config.yaml']).toContain('VoluDoc Documentation & Tutorial');
    expect(tutorialFiles['content/11-ecosystem-and-api.md']).toContain('@volulabs/voludoc-studio');
    expect(tutorialFiles['content/vi/index.md']).toContain('Chào mừng tới VoluDoc');
    expect(tutorialFiles['content/components/callout-card.html']).toContain('--volu-');
  });

  it('throws cleanly on unknown preset IDs', async () => {
    await expect(loadPresetFiles('does-not-exist')).rejects.toThrow(/Unknown Studio preset/);
  });
});
