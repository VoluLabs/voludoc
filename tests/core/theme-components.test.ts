import { describe, expect, it, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compileContent } from '../../src/core/compiler.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';
import { renderTemplate } from '../../src/generator/template-engine.js';
import { defineTheme } from '../../src/generator/theme-sdk.js';
import { resolveThemeAsync } from '../../src/generator/theme-loader.js';
import {
  loadThemeFromFolder,
  readThemeDefinitionFromFolder,
} from '../../src/generator/themes/folder-loader.js';
import { expandCustomComponents } from '../../src/generator/custom-engine.js';
import { magazineTheme } from '../../packages/voludoc-themes/src/themes/magazine.js';
import { changelogTheme } from '../../packages/voludoc-themes/src/themes/changelog.js';
import { landingTheme } from '../../packages/voludoc-themes/src/themes/landing.js';

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
});

describe('Astro-Style Template Engine, Component Swizzling & @volulabs/voludoc-themes', () => {
  it('supports {{#if}} / {{else}}, {{#each}}, PascalCase components, and default + named <slot />', () => {
    const components = {
      Card: `<section class="card">
        <header class="card-head"><h3>{{title}}</h3><slot name="actions"><span class="default-act">View</span></slot></header>
        <div class="card-body"><slot>Empty card</slot></div>
      </section>`,
      Badge: `<span class="badge">{{label}}</span>`,
    };

    const template = `
      {{#if showTitle}}<h1>{{siteTitle}}</h1>{{else}}<h1>Fallback</h1>{{/if}}
      {{#each items}}
      <Card title="{{name}}">
        {{#if isNew}}<div slot="actions"><Badge label="NEW" /></div>{{/if}}
        <p>{{desc}} (#{{@index}})</p>
      </Card>
      {{/each}}
    `;

    const html = renderTemplate(
      template,
      {
        showTitle: true,
        siteTitle: 'VoluLabs Showcase',
        items: [
          { name: 'Engine', desc: 'Fast compiler', isNew: true },
          { name: 'Studio', desc: 'Visual editor', isNew: false },
        ],
      },
      { components }
    );

    expect(html).toContain('<h1>VoluLabs Showcase</h1>');
    expect(html).toContain('<h3>Engine</h3>');
    expect(html).toContain('<span class="badge">NEW</span>');
    expect(html).toContain('<p>Fast compiler (#0)</p>');
    expect(html).toContain('<h3>Studio</h3>');
    expect(html).toContain('<span class="default-act">View</span>');
    expect(html).toContain('<p>Visual editor (#1)</p>');
  });

  it('expands Astro-style PascalCase tags in Markdown while protecting fenced code blocks', () => {
    const components = new Map<string, string>([
      ['callout', '<div class="c-box c-{{type}}"><strong>{{title}}</strong><div class="c-body"><slot /></div></div>'],
    ]);

    const md = [
      '<Callout type="tip" title="Pro Tip">Use modular components!</Callout>',
      '',
      '```html',
      '<Callout type="info" title="Literal Example">Do not expand inside code fence</Callout>',
      '```',
    ].join('\n');

    const expanded = expandCustomComponents(md, components);
    expect(expanded).toContain('<div class="c-box c-tip"><strong>Pro Tip</strong><div class="c-body">Use modular components!</div></div>');
    expect(expanded).toContain('<Callout type="info" title="Literal Example">Do not expand inside code fence</Callout>');
  });

  it('renders @volulabs/voludoc-themes magazine & changelog themes and supports user component swizzling', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': 'title: VoluLabs Journal\ndescription: Engineering notes & releases\n',
        'content/index.md': '---\ntitle: Latest Stories\n---\nWelcome to our engineering publication.',
        'content/posts/v2-launch.md': [
          '---',
          'kind: post',
          'title: Introducing VoluDoc v2',
          'description: Multi-component Astro-style themes arrive.',
          'publishedAt: 2026-10-01',
          'author: Khieu',
          'version: v2.0.0',
          'badge: v2.0.0',
          'tags: [themes, release]',
          '---',
          '# Introducing VoluDoc v2',
          '',
          'Full release details.',
        ].join('\n'),
        // User overrides ONLY the Footer component — rest of the magazine theme stays untouched!
        'content/.voludoc/overrides/Footer.html': '<footer class="custom-swizzled-footer">Custom Brand Footer {{year}}</footer>',
      },
    });

    // 1. Editorial Magazine theme with swizzled Footer
    const magSite = generateStaticSite(compiled.manifest, {
      customTheme: defineTheme(magazineTheme),
    });
    const magHome = magSite.files.find((f) => f.path === 'index.html')?.content as string;
    const magPost = magSite.files.find((f) => f.path === 'posts/v2-launch.html')?.content as string;

    expect(magHome).toContain('mag-hero');
    expect(magHome).toContain('Introducing VoluDoc v2');
    expect(magHome).toContain('mag-grid');
    expect(magHome).toContain('custom-swizzled-footer');
    expect(magHome).not.toContain('Published with VoluDoc');
    expect(magPost).toContain('By Khieu');
    expect(magPost).toContain('#themes');

    // 2. Product Changelog theme
    const clSite = generateStaticSite(compiled.manifest, {
      customTheme: defineTheme(changelogTheme),
    });
    const clHome = clSite.files.find((f) => f.path === 'index.html')?.content as string;
    expect(clHome).toContain('cl-timeline');
    expect(clHome).toContain('cl-version');
    expect(clHome).toContain('v2.0.0');
    expect(clHome).toContain('custom-swizzled-footer');
  });

  it('injects built-in theme slot overrides (Banner, BeforeContent, AfterContent, Footer)', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': 'title: Slot Injection Docs\n',
        'content/index.md': '---\ntitle: Home\n---\n# Hello Docs',
        'content/components/Banner.html': '<div class="announcement">v2.0 is out now!</div>',
        'content/components/AfterContent.html': '<div class="feedback-widget">Was {{title}} helpful?</div>',
      },
    });

    const site = generateStaticSite(compiled.manifest, { theme: 'docs' });
    const indexHtml = site.files.find((f) => f.path === 'index.html')?.content as string;

    expect(indexHtml).toContain('voludoc-slot-banner');
    expect(indexHtml).toContain('v2.0 is out now!');
    expect(indexHtml).toContain('voludoc-slot-after-content');
    expect(indexHtml).toContain('Was Home helpful?');
  });

  it('loads multi-component local folder themes via resolveThemeAsync', async () => {
    const themeDir = makeTempDir('voludoc-folder-theme-');
    fs.writeFileSync(
      path.join(themeDir, 'theme.yaml'),
      'id: studio-editorial\nname: Studio Editorial\ncategory: blog\n',
      'utf-8'
    );
    fs.mkdirSync(path.join(themeDir, 'components'), { recursive: true });
    fs.mkdirSync(path.join(themeDir, 'layouts'), { recursive: true });

    fs.writeFileSync(
      path.join(themeDir, 'components', 'SiteHeader.html'),
      '<header class="folder-theme-header">{{siteTitle}}</header>',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(themeDir, 'layouts', 'default.html'),
      '<!DOCTYPE html><html><head>{{{head}}}</head><body><SiteHeader /><main>{{{content}}}</main></body></html>',
      'utf-8'
    );

    const loaded = await resolveThemeAsync(themeDir);
    expect(loaded).toBeDefined();
    expect(loaded!.meta.id).toBe('studio-editorial');

    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': 'title: Folder Theme Site\n',
        'content/index.md': '---\ntitle: Home\n---\n# Works Great',
      },
    });
    const site = generateStaticSite(compiled.manifest, { customTheme: loaded });
    const html = site.files.find((f) => f.path === 'index.html')?.content as string;
    expect(html).toContain('<header class="folder-theme-header">Folder Theme Site</header>');
    expect(html).toContain('Works Great');
  });

  it('renders @volulabs/voludoc-themes landing theme with split hero, CTA card, features, numbered steps, multilingual switcher, blog, and founder section', async () => {
    const compiled = await compileContent({
      contentDir: 'content',
      virtualFiles: {
        'content/config.yaml': [
          'title: Brightpath Studio',
          'description: Small business landing page',
          'defaultLocale: en',
          'locales:',
          '  - code: en',
          '    label: English',
          '  - code: fr',
          '    label: Français',
          '    path: fr',
          'navigation:',
          '  - source: blog.md',
          '    title: Blog',
          '  - source: contact.md',
          '    title: Contact',
          'themeConfig:',
          '  cta:',
          '    label: Book a call',
          '    href: contact.html',
          '  footerNote: Independent studio',
          '  footerLinks:',
          '    - label: Contact',
          '      href: contact.html',
        ].join('\n'),
        'content/index.md': [
          '---',
          'title: Brightpath Studio',
          'hero:',
          '  eyebrow: Structured coaching',
          '  headline: No fluff. Just clear results.',
          '  highlight: Twenty minutes a day builds mastery.',
          '  lead: Calm weekly coaching and structured guides.',
          '  card:',
          '    title: Start free',
          '    text: Try our diagnostic before committing.',
          '    primaryLabel: Book free check',
          '    primaryHref: contact.html',
          '    secondaryLabel: Read blog',
          '    secondaryHref: blog.html',
          '    note: Free diagnostic',
          'features:',
          '  title: Why clients choose us',
          '  items:',
          '    - title: Clear diagnosis',
          '      text: Find missing foundations fast.',
          '    - title: Printed workbooks',
          '      text: Focused offline practice.',
          'steps:',
          '  title: How it works',
          '  items:',
          '    - title: Take the level check',
          '      text: Complete a short assessment.',
          '    - title: Follow your plan',
          '      text: Practice daily.',
          '  callout:',
          '    title: The starter kit is free.',
          '    text: Download two weeks of materials at no cost.',
          '    linkLabel: Get started',
          '    linkHref: contact.html',
          'ctaBand:',
          '  title: Follow VoluDoc releases',
          '  text: One short update when a new release ships.',
          '  form:',
          '    provider: formspree',
          '    action: https://formspree.io/f/demo123',
          '    emailPlaceholder: you@volulabs.dev',
          '    buttonLabel: Subscribe',
          '    successMessage: Subscribed!',
          '  note: Unsubscribe anytime',
          'about:',
          '  role: VoluLabs',
          '  title: Why we built VoluDoc',
          '  photo: ./assets/founder.jpg',
          '  initials: VL',
          '  paragraphs:',
          '    - Content-first Markdown publishing.',
          '    - Plug-and-play themes built on --volu-* tokens.',
          'showLatestPosts: true',
          '---',
        ].join('\n'),
        'content/fr/index.md': [
          '---',
          'title: VoluDoc FR',
          'hero:',
          '  headline: Sans superflu.',
          '---',
        ].join('\n'),
        'content/blog.md': '---\nlayout: blog\ntitle: Blog\ndescription: Practical articles\n---\n',
        'content/newsletter.md': [
          '---',
          'layout: newsletter',
          'title: Release Newsletter',
          'description: Updates from VoluLabs',
          'newsletterForm:',
          '  provider: netlify',
          '  formName: voludoc-newsletter',
          '  buttonLabel: Join list',
          '---',
        ].join('\n'),
        'content/contact.md': [
          '---',
          'layout: contact',
          'title: Contact VoluLabs',
          'description: Send us a message',
          'form:',
          '  title: Get in touch',
          '  provider: web3forms',
          '  action: https://api.web3forms.com/submit',
          '  accessKey: demo-key-123',
          '  showSubject: true',
          '  buttonLabel: Send message',
          '---',
          'We reply within one business day.',
        ].join('\n'),
        'content/posts/first-note.md': [
          '---',
          'kind: post',
          'title: Daily Practice Works',
          'description: Why short sessions beat cramming.',
          'publishedAt: 2026-09-10',
          'author: VoluLabs',
          'tags: [habits, themes]',
          '---',
          'Consistency wins over intensity.',
        ].join('\n'),
      },
    });

    const site = generateStaticSite(compiled.manifest, {
      customTheme: defineTheme(landingTheme),
    });

    const homeHtml = site.files.find((f) => f.path === 'index.html')?.content as string;
    const frHomeHtml = site.files.find((f) => f.path === 'fr/index.html')?.content as string;
    const blogHtml = site.files.find((f) => f.path === 'blog.html')?.content as string;
    const newsletterHtml = site.files.find((f) => f.path === 'newsletter.html')?.content as string;
    const contactHtml = site.files.find((f) => f.path === 'contact.html')?.content as string;
    const postHtml = site.files.find((f) => f.path === 'posts/first-note.html')?.content as string;

    // Landing home sections & refined palette
    expect(homeHtml).toContain('ld-hero-grid');
    expect(homeHtml).toContain('--volu-accent: #0f766e');
    expect(homeHtml).toContain('--volu-accent: #2dd4bf');
    expect(homeHtml).toContain('No fluff. Just clear results.');
    expect(homeHtml).toContain('ld-cta-card');
    expect(homeHtml).toContain('Book free check');
    expect(homeHtml).toContain('Why clients choose us');
    expect(homeHtml).toContain('01');
    expect(homeHtml).toContain('02');
    expect(homeHtml).toContain('ld-step-num');
    expect(homeHtml).toContain('>1<');
    expect(homeHtml).toContain('>2<');
    expect(homeHtml).toContain('The starter kit is free.');
    expect(homeHtml).toContain('Follow VoluDoc releases');
    expect(homeHtml).toContain('https://formspree.io/f/demo123');
    expect(homeHtml).toContain('data-volu-form="ajax"');
    expect(homeHtml).toContain('initLandingForms');
    expect(homeHtml).toContain('Why we built VoluDoc');
    expect(homeHtml).toContain('referrerpolicy="no-referrer"');
    expect(homeHtml).toContain('Daily Practice Works');
    expect(homeHtml).toContain('Book a call');
    expect(homeHtml).toContain('Independent studio');

    // Multilingual inline switcher (EN | FR)
    expect(homeHtml).toContain('ld-lang-inline');
    expect(homeHtml).toContain('>EN<');
    expect(homeHtml).toContain('>FR<');
    expect(frHomeHtml).toContain('Sans superflu.');

    // Static Newsletter & Contact form layouts
    expect(newsletterHtml).toContain('data-netlify="true"');
    expect(newsletterHtml).toContain('name="voludoc-newsletter"');
    expect(newsletterHtml).toContain('name="bot-field"');
    expect(contactHtml).toContain('ld-contact-card');
    expect(contactHtml).toContain('data-provider="web3forms"');
    expect(contactHtml).toContain('value="demo-key-123"');
    expect(contactHtml).toContain('id="ld-contact-subject"');

    // Blog index & Post layouts
    expect(blogHtml).toContain('ld-post-grid');
    expect(blogHtml).toContain('Daily Practice Works');
    expect(postHtml).toContain('Consistency wins over intensity.');
    expect(postHtml).toContain('#themes');
  });

  it('loads Astro-style multi-file theme folders (nested components, modular styles/scripts, tokens) in exact sync with compiled @volulabs/voludoc-themes', () => {
    const packRoot = path.resolve(process.cwd(), 'packages', 'voludoc-themes', 'themes');

    const pairs = [
      { dir: path.join(packRoot, 'landing'), compiled: landingTheme },
      { dir: path.join(packRoot, 'magazine'), compiled: magazineTheme },
      { dir: path.join(packRoot, 'changelog'), compiled: changelogTheme },
    ];

    for (const { dir, compiled } of pairs) {
      const fromFolder = readThemeDefinitionFromFolder(dir);
      expect(fromFolder).toEqual(compiled);

      const loadedSiteTheme = loadThemeFromFolder(dir);
      expect(loadedSiteTheme.meta.id).toBe(compiled.id);
      expect(loadedSiteTheme.meta.category).toBe(compiled.category);
    }

    // Verify nested components/forms/* and multi-file styles/scripts in landing folder
    const landingDef = readThemeDefinitionFromFolder(path.join(packRoot, 'landing'));
    expect(landingDef.components).toHaveProperty('NewsletterForm');
    expect(landingDef.components).toHaveProperty('ContactForm');
    expect(landingDef.styles).toContain('.ld-hero-grid');
    expect(landingDef.styles).toContain('.ld-contact-card');
    expect(landingDef.scripts).toContain('initLandingForms');
    expect(landingDef.tokens?.accent).toBe('#0f766e');
    expect(landingDef.tokens?.dark?.accent).toBe('#2dd4bf');
  });
});
