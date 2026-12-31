import { describe, expect, it } from 'vitest';
import { flattenNodes, getAllFiles, getAllFolders } from '../../src/core/content-tree.js';
import { scanVirtualFiles, shouldIgnore } from '../../src/core/scanner.js';

describe('Filesystem Scanner', () => {
  it('should correctly ignore hidden files and standard ignore names', () => {
    expect(shouldIgnore('.git')).toBe(true);
    expect(shouldIgnore('node_modules')).toBe(true);
    expect(shouldIgnore('.DS_Store')).toBe(true);
    expect(shouldIgnore('.secret.md')).toBe(true);
    expect(shouldIgnore('normal.md')).toBe(false);
    expect(shouldIgnore('tutorials')).toBe(false);
  });

  it('should scan nested directories and markdown files', () => {
    const virtualFiles = {
      'content/about.md': '# About',
      'content/introduction/getting-started.md': '# Getting Started',
      'content/introduction/installation.md': '# Installation',
      'content/tutorials/basic.md': '# Basic Tutorial',
      'content/tutorials/advanced.md': '# Advanced Tutorial',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    expect(tree.type).toBe('folder');

    const files = getAllFiles(tree);
    expect(files.length).toBe(5);

    const relativePaths = files.map((f) => f.relativePath).sort();
    expect(relativePaths).toEqual([
      'about.md',
      'introduction/getting-started.md',
      'introduction/installation.md',
      'tutorials/advanced.md',
      'tutorials/basic.md',
    ]);

    const folders = getAllFolders(tree);
    const folderNames = folders.map((f) => f.name);
    expect(folderNames).toContain('introduction');
    expect(folderNames).toContain('tutorials');
  });

  it('should ignore non-markdown files like images, json, yaml', () => {
    const virtualFiles = {
      'content/about.md': '# About',
      'content/hero.png': 'binary-image-data',
      'content/data.json': '{"hello": "world"}',
      'content/config.yaml': 'title: Test',
      'content/notes.txt': 'Plain text note',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const files = getAllFiles(tree);
    expect(files.length).toBe(1);
    expect(files[0].relativePath).toBe('about.md');
  });

  it('should handle empty directories gracefully', () => {
    const virtualFiles = {
      'content/guide/empty-section': '', // virtual representation
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const files = getAllFiles(tree);
    expect(files.length).toBe(0);
  });

  it('should generate accurate slugs for root and nested files', () => {
    const virtualFiles = {
      'content/index.md': '# Home',
      'content/01-introduction/02-getting-started.md': '# Getting Started',
      'content/deep/nested/sub/topic.md': '# Topic',
    };

    const tree = scanVirtualFiles(virtualFiles, 'content');
    const files = getAllFiles(tree);

    const indexFile = files.find((f) => f.relativePath === 'index.md');
    expect(indexFile?.slug).toBe('');

    const introFile = files.find((f) => f.relativePath.includes('getting-started'));
    expect(introFile?.slug).toBe('introduction/getting-started');

    const deepFile = files.find((f) => f.relativePath === 'deep/nested/sub/topic.md');
    expect(deepFile?.slug).toBe('deep/nested/sub/topic');
  });
});
