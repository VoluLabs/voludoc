import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';

describe('End-to-End Compiler Pipeline', () => {
  it('should compile the standard documentation folder structure accurately', async () => {
    const virtualFiles = {
      'content/config.yaml': `
title: Documentation Hub
description: Official developer guides and tutorials
baseUrl: https://example.com/docs
navigation:
  - source: introduction
    title: Getting Started
    description: Core setup and installation
  - source: tutorials
    title: Interactive Tutorials
  - source: about.md
    title: About This Project
`,
      'content/introduction/getting-started.md': `---
title: Introduction & Quickstart
order: 1
---
# Getting Started with the Project

Welcome to the project.`,
      'content/introduction/installation.md': `---
title: Installation Guide
order: 2
---
# Installation

Run \`npm install\` to get started.`,
      'content/tutorials/basic.md': `---
title: Basic Tutorial
order: 1
---
# Basic Tutorial

Learn the fundamentals.`,
      'content/tutorials/advanced.md': `---
title: Advanced Guide
order: 2
---
# Advanced Techniques

For power users.`,
      'content/about.md': `---
description: Learn about the team behind this project
---
# About Us

Built with clean architecture.`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    // 1. Check Site Metadata
    expect(result.manifest.title).toBe('Documentation Hub');
    expect(result.manifest.description).toBe('Official developer guides and tutorials');
    expect(result.manifest.baseUrl).toBe('https://example.com/docs');
    expect(result.manifest.generatedAt).toBeDefined();

    // 2. Check Stats
    expect(result.manifest.stats.totalPages).toBe(5);
    expect(result.manifest.stats.totalSections).toBe(2);
    expect(result.manifest.stats.hiddenPages).toBe(0);

    // 3. Check Resolved Content List
    expect(result.manifest.content.length).toBe(5); // 5 resolved content items

    // 4. Check Navigation Tree
    expect(result.manifest.navigation.length).toBe(3);

    // Section 1: Getting Started (introduction folder)
    const introNav = result.manifest.navigation[0];
    expect(introNav.title).toBe('Getting Started');
    expect(introNav.type).toBe('section');
    expect(introNav.children?.length).toBe(2);
    expect(introNav.children?.[0].title).toBe('Introduction & Quickstart');
    expect(introNav.children?.[1].title).toBe('Installation Guide');

    // Section 2: Interactive Tutorials (tutorials folder)
    const tutNav = result.manifest.navigation[1];
    expect(tutNav.title).toBe('Interactive Tutorials');
    expect(tutNav.type).toBe('section');
    expect(tutNav.children?.length).toBe(2);
    expect(tutNav.children?.[0].title).toBe('Basic Tutorial');
    expect(tutNav.children?.[1].title).toBe('Advanced Guide');

    // Page 3: About (about.md)
    const aboutNav = result.manifest.navigation[2];
    expect(aboutNav.title).toBe('About This Project');
    expect(aboutNav.type).toBe('page');
    expect(aboutNav.href).toBe('/about');
  });

  it('should compile correctly with zero configuration (filesystem defaults)', async () => {
    const virtualFiles = {
      'my-docs/01-guides/01-setup.md': '# Setup Guide',
      'my-docs/01-guides/02-deploy.md': '# Deployment Guide',
      'my-docs/faq.md': '# Frequently Asked Questions',
    };

    const result = await compileContent({
      contentDir: 'my-docs',
      virtualFiles,
    });

    expect(result.manifest.title).toBe('My Docs');
    expect(result.manifest.navigation.length).toBe(2);

    const guides = result.manifest.navigation.find((n) => n.title === 'Guides');
    expect(guides).toBeDefined();
    expect(guides?.type).toBe('section');
    expect(guides?.children?.length).toBe(2);

    const faq = result.manifest.navigation.find((n) => n.title === 'FAQ');
    expect(faq).toBeDefined();
    expect(faq?.type).toBe('page');
  });
});
