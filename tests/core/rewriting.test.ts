import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';
import { rewriteMarkdownLinks } from '../../src/core/link-resolver.js';
import { InMemoryContentIndex } from '../../src/core/content-index.js';
import type { ResolvedPage } from '../../src/core/types.js';

describe('Relative Link Rewriting', () => {
  it('rewrites relative markdown file links to canonical permalinks', () => {
    const pageA: ResolvedPage = {
      id: 'guides/intro',
      kind: 'page',
      sourcePath: 'content/guides/intro.md',
      relativePath: 'guides/intro.md',
      slug: 'guides/intro',
      title: 'Introduction',
      content: '',
      frontmatter: {},
      hidden: false,
    };

    const pageB: ResolvedPage = {
      id: 'guides/setup',
      kind: 'page',
      sourcePath: 'content/guides/setup.md',
      relativePath: 'guides/setup.md',
      slug: 'guides/setup',
      title: 'Setup Guide',
      content: '',
      frontmatter: {},
      hidden: false,
    };

    const index = new InMemoryContentIndex([pageA, pageB]);

    const markdown = `
Check out our [Setup Guide](./setup.md) or the [Installation Section](./setup.md#prerequisites).
Here is an external link: [Google](https://google.com).
Here is an image: ![Diagram](./images/arch.png).

\`\`\`bash
# Inside code block [Not A Link](./setup.md)
\`\`\`
`;

    const rewritten = rewriteMarkdownLinks(markdown, 'guides/intro.md', index);

    expect(rewritten).toContain('[Setup Guide](/guides/setup)');
    expect(rewritten).toContain('[Installation Section](/guides/setup#prerequisites)');
    expect(rewritten).toContain('[Google](https://google.com)');
    expect(rewritten).toContain('![Diagram](./images/arch.png)');
    expect(rewritten).toContain('# Inside code block [Not A Link](./setup.md)');
  });

  it('rewrites links with custom baseUrl in compilation pipeline when enabled', async () => {
    const virtualFiles: Record<string, string> = {
      'content/config.json': JSON.stringify({
        title: 'Docs',
        baseUrl: 'https://example.com/docs',
        links: {
          rewriteRelativeLinks: true,
        },
      }),
      'content/a.md': `---
kind: page
title: Page A
---
Link to [Page B](b.md)
`,
      'content/b.md': `---
kind: page
title: Page B
---
Link back to [Page A](a.md)
`,
    };

    const result = await compileContent({
      contentDir: 'content',
      virtualFiles,
    });

    const pageA = result.manifest.content.find((c) => c.slug === 'a');
    expect(pageA).toBeDefined();
    expect(pageA?.content).toContain('[Page B](https://example.com/docs/b)');

    const pageB = result.manifest.content.find((c) => c.slug === 'b');
    expect(pageB).toBeDefined();
    expect(pageB?.content).toContain('[Page A](https://example.com/docs/a)');
  });
});
