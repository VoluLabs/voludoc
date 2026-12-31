import { describe, expect, it } from 'vitest';
import { renderMarkdownToHtml } from '../../src/generator/markdown-to-html.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import { compileContent } from '../../src/core/compiler.js';

describe('Mermaid Diagram Native Support', () => {
  it('should render ```mermaid fenced code blocks into <div class="mermaid"> container', () => {
    const markdown = `
# Architecture Overview

Here is the system pipeline:

\`\`\`mermaid
graph TD
  A[Client] --> B[Load Balancer]
  B --> C[API Server]
  C --> D[(Database)]
\`\`\`

End of diagram.
`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<div class="mermaid">');
    expect(html).toContain('graph TD');
    expect(html).toContain('A[Client] --&gt; B[Load Balancer]');
    expect(html).not.toContain('<pre><code class="language-mermaid">');
  });

  it('should preserve standard code blocks for other languages', () => {
    const markdown = `
\`\`\`typescript
const greeting: string = "Hello World";
console.log(greeting);
\`\`\`
`;

    const html = renderMarkdownToHtml(markdown);
    expect(html).toContain('<pre><code class="language-typescript">');
    expect(html).toContain('<span class="hl-kw">const</span>');
    expect(html.replace(/<[^>]+>/g, '')).toContain('const greeting: string = &quot;Hello World&quot;;');
    expect(html).not.toContain('<div class="mermaid">');
  });

  it('should inject Mermaid scripts and CSS in static site generation for all themes', async () => {
    const virtualFiles = {
      'content/index.md': `---
title: System Design
---
# System Design

\`\`\`mermaid
sequenceDiagram
  Alice->>Bob: Hello Bob, how are you?
  Bob-->>Alice: I am good thanks!
\`\`\`
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    // Test across documentation and portfolio themes
    const themesToTest = ['docs', 'portfolio', 'hyperbook', 'developer', 'minimal-stream', 'api-console', 'workspace'];

    for (const themeId of themesToTest) {
      const site = generateStaticSite(result.manifest, { theme: themeId });
      const indexHtml = site.files.find((f) => f.path === 'index.html')?.content as string;

      expect(indexHtml).toBeDefined();
      expect(indexHtml).toContain('<div class="mermaid">');
      expect(indexHtml).toContain('mermaid.initialize');
      expect(indexHtml).toContain('.mermaid {');
    }
  });
});
