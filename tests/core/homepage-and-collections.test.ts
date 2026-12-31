import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import {
  createDefaultSection,
  extractSectionsFromFrontmatter,
  HOMEPAGE_SECTION_CATALOG,
  renderHomepageSectionsHtml,
  type HomepageSection,
} from '../../src/generator/homepage-sections.js';

describe('Dynamic Collection Rendering & Interactive Filters', () => {
  it('renders matched collection items and interactive category/tag/search/sort controls', async () => {
    const virtualFiles: Record<string, string> = {
      'content/config.yaml': 'title: Network\ntheme: docs\n',
      'content/index.md': `---
kind: collection
title: All Articles
showFilters: true
filter:
  kind: post
sort:
  field: publishedAt
  direction: desc
---
# All Articles
Explore every article below.
`,
      'content/collections/engineering.md': `---
kind: collection
title: Engineering Feed
filter:
  kind: post
  categories: [engineering]
sort:
  field: publishedAt
  direction: desc
---
# Engineering Feed
`,
      'content/collections/nested-query.md': `---
kind: collection
title: Nested Query Feed
query:
  filter:
    kind: post
    tags: [typescript]
  limit: 1
  sort:
    field: title
    direction: asc
---
# Nested Query Feed
`,
      'content/posts/a.md': `---
kind: post
title: Compiler Basics
description: How parsers work.
publishedAt: 2026-08-01
categories: [engineering]
tags: [compiler, typescript]
---
# Compiler Basics
`,
      'content/posts/b.md': `---
kind: post
title: Type Inference
description: Structural typing deep dive.
publishedAt: 2026-08-10
categories: [engineering]
tags: [typescript]
---
# Type Inference
`,
      'content/posts/c.md': `---
kind: post
title: Clean Architecture
description: Modular design boundaries.
publishedAt: 2026-08-18
categories: [architecture]
tags: [patterns]
---
# Clean Architecture
`,
    };

    const compiled = await compileContent({ contentDir: 'content', virtualFiles });
    const site = generateStaticSite(compiled.manifest, { theme: 'docs' });

    const indexHtml = String(site.files.find((f) => f.path === 'index.html')?.content || '');
    expect(indexHtml).toContain('data-voludoc-collection="true"');
    expect(indexHtml).toContain('data-vc-search-input');
    expect(indexHtml).toContain('data-vc-sort');
    expect(indexHtml).toContain('data-vc-cat="engineering"');
    expect(indexHtml).toContain('data-vc-cat="architecture"');
    expect(indexHtml).toContain('data-vc-tag="typescript"');
    expect(indexHtml).toContain('Compiler Basics');
    expect(indexHtml).toContain('Type Inference');
    expect(indexHtml).toContain('Clean Architecture');
    expect(indexHtml).toContain('id="voludoc-collection-styles"');
    expect(indexHtml).toContain('id="voludoc-collection-script"');

    const extractCollectionSection = (html: string) => {
      const m = html.match(/<section class="voludoc-collection-view"[\s\S]*?<\/section>/);
      return m ? m[0] : '';
    };

    // Category-filtered collection without showFilters renders clean cards only (no filter form)
    const engHtml = String(site.files.find((f) => f.path === 'collections/engineering.html')?.content || '');
    const engFeed = extractCollectionSection(engHtml);
    expect(engFeed).toContain('Compiler Basics');
    expect(engFeed).toContain('Type Inference');
    expect(engFeed).not.toContain('Clean Architecture');
    expect(engFeed).not.toContain('data-vc-search-input');
    expect(engFeed).not.toContain('vc-query-summary');

    // Nested query object with limit: 1 & title asc returns only Compiler Basics
    const nestedHtml = String(site.files.find((f) => f.path === 'collections/nested-query.html')?.content || '');
    const nestedFeed = extractCollectionSection(nestedHtml);
    expect(nestedFeed).toContain('Compiler Basics');
    expect(nestedFeed).not.toContain('Type Inference');
    expect(nestedFeed).not.toContain('Clean Architecture');
    expect(nestedFeed).not.toContain('data-vc-search-input');
  });
});

describe('Homepage Section Builder Engine', () => {
  it('renders all 14 catalog section types in order and skips hidden sections', () => {
    const sections: HomepageSection[] = HOMEPAGE_SECTION_CATALOG.map((item) => createDefaultSection(item.type));
    // Hide FAQ to test hidden flag
    const faqIdx = sections.findIndex((s) => s.type === 'faq');
    sections[faqIdx] = { ...sections[faqIdx], hidden: true };

    const html = renderHomepageSectionsHtml(sections, {
      baseUrl: '',
      siteTitle: 'Acme Studio',
      posts: [
        {
          title: 'Launch Notes',
          href: '/blog/launch.html',
          description: 'Our first release.',
          date: '2026-08-20',
        },
      ],
    });

    expect(html).toContain('class="voludoc-homepage-sections"');
    expect(html).toContain('class="vh-hero"');
    expect(html).toContain('class="vh-logos-row"');
    expect(html).toContain('class="vh-stats-grid');
    expect(html).toContain('class="vh-split-grid');
    expect(html).toContain('class="vh-quote-card"');
    expect(html).toContain('class="vh-price-card');
    expect(html).toContain('class="vh-gallery-frame"');
    expect(html).toContain('class="vh-about-grid"');
    expect(html).toContain('Launch Notes');
    expect(html).toContain('class="vh-cta-band"');
    expect(html).toContain('class="vh-contact-form"');
    // Hidden section is omitted
    expect(html).not.toContain('class="vh-faq-list"');
  });

  it('converts legacy Landing frontmatter into ordered HomepageSection entries', () => {
    const extracted = extractSectionsFromFrontmatter({
      hero: { headline: 'Legacy Hero', lead: 'Hello world' },
      features: { title: 'Why us', items: [{ title: 'Fast', text: 'Zero JS' }] },
      steps: { title: 'How', items: [{ title: 'Step 1', text: 'Write Markdown' }] },
      ctaBand: { title: 'Subscribe', form: { provider: 'mailto', email: 'hi@example.com' } },
      about: { title: 'Our Team', paragraphs: ['Built with care.'] },
      showLatestPosts: true,
      latestPostsTitle: 'News',
    });

    expect(extracted.map((s) => s.type)).toEqual(['hero', 'features', 'steps', 'cta', 'about', 'blog']);
  });

  it('injects homepage sections cleanly when compiling with landing or docs theme', async () => {
    const virtualFiles: Record<string, string> = {
      'content/config.yaml': 'title: Builder Demo\ntheme: landing\n',
      'content/index.md': `---
title: Home
sections:
  - type: hero
    headline: Custom Visual Homepage
    primaryLabel: Start Now
    primaryHref: "#pricing"
  - type: pricing
    id: pricing
    title: Simple Plans
    plans:
      - name: Free
        price: "$0"
        features:
          - Unlimited pages
  - type: faq
    title: Common Questions
    items:
      - question: Is it static?
        answer: Yes, 100% static HTML.
---
`,
    };

    const compiled = await compileContent({ contentDir: 'content', virtualFiles });

    const landingSite = generateStaticSite(compiled.manifest, { theme: 'landing' });
    const landingHtml = String(landingSite.files.find((f) => f.path === 'index.html')?.content || '');
    expect(landingHtml).toContain('Custom Visual Homepage');
    expect(landingHtml).toContain('Simple Plans');
    expect(landingHtml).toContain('Is it static?');
    expect(landingHtml).toContain('id="voludoc-homepage-sections-styles"');

    const docsSite = generateStaticSite(compiled.manifest, { theme: 'docs' });
    const docsHtml = String(docsSite.files.find((f) => f.path === 'index.html')?.content || '');
    expect(docsHtml).toContain('Custom Visual Homepage');
    expect(docsHtml).toContain('Simple Plans');
    expect(docsHtml).toContain('id="voludoc-homepage-sections-styles"');
  });
});
