import { describe, expect, it } from 'vitest';
import { isBinaryAsset, normalizeFolderPath } from '../../src/studio/utils/folderLoader.js';

describe('Folder Loader Utilities', () => {
  it('normalizes nested relative paths without root folder prefix', () => {
    expect(normalizeFolderPath('my-docs/posts/first.md', 'my-docs')).toBe('content/posts/first.md');
    expect(normalizeFolderPath('content/guide/setup.md', 'my-docs')).toBe('content/guide/setup.md');
    expect(normalizeFolderPath('about.md', 'portfolio')).toBe('content/about.md');
  });

  it('handles Windows style backslashes', () => {
    expect(normalizeFolderPath('docs\\guides\\getting-started.md', 'docs')).toBe('content/guides/getting-started.md');
  });

  it('identifies binary and image assets correctly', () => {
    expect(isBinaryAsset('hero.png')).toBe(true);
    expect(isBinaryAsset('avatar.JPG')).toBe(true);
    expect(isBinaryAsset('diagram.svg')).toBe(true);
    expect(isBinaryAsset('index.md')).toBe(false);
    expect(isBinaryAsset('config.yaml')).toBe(false);
    expect(isBinaryAsset('style.css')).toBe(false);
  });
});
