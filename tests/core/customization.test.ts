import { describe, it, expect } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import {
  discoverCustomComponents,
  discoverCustomLayouts,
  expandCustomComponents,
} from '../../src/generator/custom-engine.js';

describe('Advanced In-Repo Customization Engine', () => {
  it('expands custom component shortcodes and block syntax', () => {
    const components = new Map<string, string>();
    components.set(
      'hero',
      `<div class="hero-block"><h1>{{title}}</h1><p>{{subtitle}}</p><div class="hero-body">{{content}}</div></div>`
    );
    components.set(
      'card',
      `<div class="feature-card"><span class="badge">{{badge}}</span><h3>{{title}}</h3></div>`
    );

    // 1. Partial syntax {{> hero ...}}
    const md1 = `{{> hero title="Fast Site" subtitle="Zero config" }}`;
    const expanded1 = expandCustomComponents(md1, components);
    expect(expanded1).toContain('class="hero-block"');
    expect(expanded1).toContain('<h1>Fast Site</h1>');
    expect(expanded1).toContain('<p>Zero config</p>');

    // 2. Block syntax {{#component ...}}...{{/component}}
    const md2 = `{{#component name="hero" title="Super App" subtitle="Great features"}}Inner documentation text here{{/component}}`;
    const expanded2 = expandCustomComponents(md2, components);
    expect(expanded2).toContain('<h1>Super App</h1>');
    expect(expanded2).toContain('<div class="hero-body">Inner documentation text here</div>');

    // 3. Tag syntax <component name="card" ... />
    const md3 = `<component name="card" badge="NEW" title="Dynamic Custom Layouts" />`;
    const expanded3 = expandCustomComponents(md3, components);
    expect(expanded3).toContain('class="feature-card"');
    expect(expanded3).toContain('<span class="badge">NEW</span>');
    expect(expanded3).toContain('<h3>Dynamic Custom Layouts</h3>');
  });

  it('renders custom in-repo layouts based on frontmatter layout field', async () => {
    const virtualFiles = {
      'content/config.yaml': `title: Custom Layouts Portal
theme: docs
`,
      'content/layouts/landing.html': `<!DOCTYPE html>
<html>
<head>{{head}}<style>{{styles}}</style></head>
<body class="custom-landing-page">
  <div class="landing-header">{{siteTitle}}</div>
  <div class="landing-content">{{content}}</div>
  <div class="badge-indicator">{{frontmatter.badge}}</div>
  {{searchModal}}
</body>
</html>`,
      'content/index.md': `---
title: Welcome Home
layout: landing
badge: PRO-EDITION
---

# Groundbreaking Release

Welcome to our revolutionary documentation site with custom landing layout!
`,
      'content/guide.md': `---
title: Standard Guide
layout: doc
---

# Regular Guide

This page uses the default docs theme layout.
`,
    };

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    const site = generateStaticSite(compiled.manifest);
    expect(site.files.length).toBeGreaterThanOrEqual(2);

    // 1. Check index.html (uses custom landing layout)
    const indexHtml = site.files.find((f) => f.path === 'index.html')?.content as string;
    expect(indexHtml).toContain('class="custom-landing-page"');
    expect(indexHtml).toContain('class="landing-header"');
    expect(indexHtml).toContain('Custom Layouts Portal');
    expect(indexHtml).toContain('Groundbreaking Release');
    expect(indexHtml).toContain('PRO-EDITION');

    // 2. Check guide.html (uses default docs theme layout)
    const guideHtml = site.files.find((f) => f.path === 'guide.html')?.content as string;
    expect(guideHtml).not.toContain('class="custom-landing-page"');
    expect(guideHtml).toContain('Regular Guide');
    expect(guideHtml).toContain('docs-layout');
  });

  it('renders custom in-repo components inside markdown content', async () => {
    const virtualFiles = {
      'content/config.yaml': `title: Components Demo
`,
      'content/components/callout.html': `<aside class="custom-callout callout-{{type}}"><strong>{{title}}</strong><div>{{content}}</div></aside>`,
      'content/index.md': `---
title: Component Testing
---

# Testing Custom Components

{{#component name="callout" type="success" title="Mission Accomplished"}}
Your custom components are rendered directly inside Markdown content!
{{/component}}

{{> callout type="info" title="Quick Notice" content="Partial syntax works identically." }}
`,
    };

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    const site = generateStaticSite(compiled.manifest);
    const indexHtml = site.files.find((f) => f.path === 'index.html')?.content as string;

    expect(indexHtml).toContain('class="custom-callout callout-success"');
    expect(indexHtml).toContain('<strong>Mission Accomplished</strong>');
    expect(indexHtml).toContain('Your custom components are rendered directly inside Markdown content!');
    expect(indexHtml).toContain('class="custom-callout callout-info"');
    expect(indexHtml).toContain('<strong>Quick Notice</strong>');
    expect(indexHtml).toContain('Partial syntax works identically.');
  });

  it('auto-discovers and injects custom style.css and script.js from the repository', async () => {
    const virtualFiles = {
      'content/config.yaml': `title: Branded Site
`,
      'content/style.css': `
:root {
  --corporate-brand-primary: #ec4899;
}
.brand-accent {
  color: var(--corporate-brand-primary);
}
`,
      'content/script.js': `
console.log("Auto-discovered custom repository script injected!");
`,
      'content/index.md': `---
title: Branded Homepage
---

# Hello <span class="brand-accent">World</span>
`,
    };

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    const site = generateStaticSite(compiled.manifest);
    const indexHtml = site.files.find((f) => f.path === 'index.html')?.content as string;

    // Both custom CSS and custom JS should be included
    expect(indexHtml).toContain('--corporate-brand-primary: #ec4899');
    expect(indexHtml).toContain('Auto-discovered custom repository script injected!');
    expect(indexHtml).toContain('class="brand-accent"');
  });
});
