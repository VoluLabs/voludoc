import { describe, expect, it } from 'vitest';
import { compileContent } from '../../src/core/compiler.js';
import { tokenizeText } from '../../src/core/search-index.js';
import {
  BUILTIN_I18N_DICTIONARIES,
  detectLocales,
  getI18nDictionary,
  resolvePageLocale,
  resolveTargetLocaleUrl,
} from '../../src/generator/i18n.js';
import { generateStaticSite } from '../../src/generator/site-generator.js';

describe('Multilingual & Multi-locale Engine (i18n)', () => {
  describe('I18n Dictionaries & Locale Detection', () => {
    it('provides complete built-in dictionaries for en, vi, fr, es', () => {
      const en = getI18nDictionary('en');
      const vi = getI18nDictionary('vi');
      const fr = getI18nDictionary('fr');
      const es = getI18nDictionary('es');

      expect(en.searchPlaceholder).toBe('Search documentation...');
      expect(en.onThisPage).toBe('On this page');
      expect(en.copy).toBe('Copy');

      // Vietnamese
      expect(vi.searchPlaceholder).toBe('Tìm kiếm tài liệu...');
      expect(vi.onThisPage).toBe('Mục lục');
      expect(vi.previous).toBe('Trang trước');
      expect(vi.next).toBe('Trang sau');
      expect(vi.copy).toBe('Sao chép');

      // French
      expect(fr.searchPlaceholder).toBe('Rechercher dans la documentation...');
      expect(fr.onThisPage).toBe('Sur cette page');
      expect(fr.previous).toBe('Précédent');
      expect(fr.next).toBe('Suivant');

      // Spanish
      expect(es.searchPlaceholder).toBe('Buscar documentación...');
      expect(es.onThisPage).toBe('En esta página');
      expect(es.previous).toBe('Anterior');
      expect(es.next).toBe('Siguiente');
    });

    it('merges user-defined dictionary overrides on top of built-in dictionary', () => {
      const customVi = getI18nDictionary('vi', {
        searchPlaceholder: 'Tìm nhanh tài liệu kỹ thuật...',
        customTag: 'Phiên bản mới',
      });

      expect(customVi.searchPlaceholder).toBe('Tìm nhanh tài liệu kỹ thuật...');
      expect(customVi.onThisPage).toBe('Mục lục'); // Preserves base translation
      expect(customVi.customTag).toBe('Phiên bản mới');
    });

    it('detects monolingual sites correctly when no locale folders or configs exist', () => {
      const manifest: any = {
        title: 'Mono Site',
        content: [
          { relativePath: 'index.md', slug: '' },
          { relativePath: 'guides/install.md', slug: 'guides/install' },
        ],
      };

      const result = detectLocales(manifest);
      expect(result.isMultilingual).toBe(false);
      expect(result.defaultLocale).toBe('en');
      expect(result.locales.length).toBe(1);
    });

    it('detects multilingual sites from config.yaml locales configuration', () => {
      const manifest: any = {
        title: 'Multi Site',
        siteConfig: {
          defaultLocale: 'en',
          locales: {
            en: { label: 'English', lang: 'en-US' },
            vi: { label: 'Tiếng Việt', lang: 'vi-VN' },
            fr: { label: 'Français', lang: 'fr-FR' },
          },
        },
        content: [
          { relativePath: 'index.md', slug: '' },
          { relativePath: 'vi/index.md', slug: 'vi' },
        ],
      };

      const result = detectLocales(manifest);
      expect(result.isMultilingual).toBe(true);
      expect(result.defaultLocale).toBe('en');
      expect(result.locales.map((l) => l.code)).toEqual(['en', 'vi', 'fr']);
    });

    it('auto-detects multilingual folders (e.g. vi/, fr/) even without config.yaml', () => {
      const manifest: any = {
        title: 'Auto Detected Multi Site',
        content: [
          { relativePath: 'index.md', slug: '' },
          { relativePath: 'vi/index.md', slug: 'vi' },
          { relativePath: 'vi/cai-dat.md', slug: 'vi/cai-dat' },
        ],
      };

      const result = detectLocales(manifest);
      expect(result.isMultilingual).toBe(true);
      expect(result.locales.map((l) => l.code)).toContain('vi');
      expect(result.locales.map((l) => l.code)).toContain('en');
    });
  });

  describe('Page Locale Categorization & Cross-Locale URL Resolution', () => {
    const locales = [
      { code: 'en', label: 'English', lang: 'en-US' },
      { code: 'vi', label: 'Tiếng Việt', lang: 'vi-VN' },
      { code: 'fr', label: 'Français', lang: 'fr-FR' },
      { code: 'es', label: 'Español', lang: 'es-ES' },
    ];

    it('correctly maps pages to their locale and unlocalizedSlug', () => {
      const defaultPage: any = { relativePath: 'guides/install.md', slug: 'guides/install' };
      const viPage: any = { relativePath: 'vi/guides/install.md', slug: 'vi/guides/install' };
      const viIndex: any = { relativePath: 'vi/index.md', slug: 'vi' };
      const rootIndex: any = { relativePath: 'index.md', slug: '' };

      const resDefault = resolvePageLocale(defaultPage, locales, 'en');
      expect(resDefault.locale).toBe('en');
      expect(resDefault.unlocalizedSlug).toBe('guides/install');

      const resVi = resolvePageLocale(viPage, locales, 'en');
      expect(resVi.locale).toBe('vi');
      expect(resVi.unlocalizedSlug).toBe('guides/install');

      const resViIndex = resolvePageLocale(viIndex, locales, 'en');
      expect(resViIndex.locale).toBe('vi');
      expect(resViIndex.unlocalizedSlug).toBe('');

      const resRootIndex = resolvePageLocale(rootIndex, locales, 'en');
      expect(resRootIndex.locale).toBe('en');
      expect(resRootIndex.unlocalizedSlug).toBe('');
    });

    it('keeps identical page path when target exists, and falls back to index when missing', () => {
      const viPages = [
        { unlocalizedSlug: '', slug: 'vi', relativePath: 'vi/index.md' },
        { unlocalizedSlug: 'guides/install', slug: 'vi/guides/install', relativePath: 'vi/guides/install.md' },
      ];

      const esPages = [
        { unlocalizedSlug: '', slug: 'es', relativePath: 'es/index.md' },
        // Notice: es does NOT have guides/install!
      ];

      const enPages = [
        { unlocalizedSlug: '', slug: '', relativePath: 'index.md' },
        { unlocalizedSlug: 'guides/install', slug: 'guides/install', relativePath: 'guides/install.md' },
      ];

      // 1. From vi/guides/install to English: guides/install exists in English!
      const targetEn = resolveTargetLocaleUrl(locales[0], 'guides/install', enPages, 'en');
      expect(targetEn).toBe('guides/install.html');

      // 2. From vi/guides/install to Spanish: guides/install does NOT exist in Spanish!
      // Must gracefully redirect to Spanish index /es/index.html
      const targetEs = resolveTargetLocaleUrl(locales[3], 'guides/install', esPages, 'en');
      expect(targetEs).toBe('es/index.html');

      // 3. From home page to Vietnamese
      const targetViFromHome = resolveTargetLocaleUrl(locales[1], '', viPages, 'en');
      expect(targetViFromHome).toBe('vi/index.html');
    });
  });

  describe('Unicode Tokenizer Support for Non-English Languages', () => {
    it('tokenizes Vietnamese, French, and Spanish words with diacritics and accents', () => {
      const vnTokens = tokenizeText('Hướng dẫn cài đặt hệ thống tĩnh');
      expect(vnTokens).toContain('hướng');
      expect(vnTokens).toContain('dẫn');
      expect(vnTokens).toContain('cài');
      expect(vnTokens).toContain('đặt');
      expect(vnTokens).toContain('thống');
      expect(vnTokens).toContain('tĩnh');

      const frTokens = tokenizeText('Recherche avancée et développement de modèle');
      expect(frTokens).toContain('recherche');
      expect(frTokens).toContain('avancée');
      expect(frTokens).toContain('développement');
      expect(frTokens).toContain('modèle');

      const esTokens = tokenizeText('Configuración rápida y diseño de páginas');
      expect(esTokens).toContain('configuración');
      expect(esTokens).toContain('rápida');
      expect(esTokens).toContain('diseño');
      expect(esTokens).toContain('páginas');
    });
  });

  describe('End-to-End Multilingual Static Site Compilation', () => {
    it('compiles a multilingual site with root-as-default and dedicated language folders', async () => {
      const virtualFiles: Record<string, string> = {
        'content/config.yaml': `
title: "TechDocs Multilingual"
theme: "docs"
defaultLocale: "en"
locales:
  en:
    label: "English"
    lang: "en-US"
  vi:
    label: "Tiếng Việt"
    lang: "vi-VN"
    title: "Tài Liệu Kỹ Thuật"
  fr:
    label: "Français"
    lang: "fr-FR"
`,
        'content/index.md': `---
title: Welcome to TechDocs
---
# Welcome to TechDocs
English documentation homepage.
`,
        'content/guides/install.md': `---
title: Installation Guide
---
# Installation
How to install our tool in English.
`,
        'content/vi/index.md': `---
title: Chào mừng tới TechDocs
---
# Chào mừng tới TechDocs
Trang chủ tài liệu tiếng Việt.
`,
        'content/vi/guides/install.md': `---
title: Hướng Dẫn Cài Đặt
---
# Hướng Dẫn Cài Đặt
Cách cài đặt bằng tiếng Việt.
`,
        'content/fr/index.md': `---
title: Bienvenue sur TechDocs
---
# Bienvenue
Documentation en français.
`,
      };

      const result = await compileContent({
        contentDir: 'content',
        virtualFiles,
      });

      expect(result.manifest.content.length).toBe(5);

      const site = generateStaticSite(result.manifest, {
        theme: 'docs',
        includeSearchIndex: true,
      });

      // 1. Output files verification:
      // English at root
      expect(site.files.some((f) => f.path === 'index.html')).toBe(true);
      expect(site.files.some((f) => f.path === 'guides/install.html')).toBe(true);

      // Vietnamese in vi/ folder
      expect(site.files.some((f) => f.path === 'vi/index.html')).toBe(true);
      expect(site.files.some((f) => f.path === 'vi/guides/install.html')).toBe(true);

      // French in fr/ folder
      expect(site.files.some((f) => f.path === 'fr/index.html')).toBe(true);

      // 2. Language Switcher & HTML attributes in Vietnamese output
      const viInstallFile = site.files.find((f) => f.path === 'vi/guides/install.html')!;
      const viHtml = viInstallFile.content as string;

      expect(viHtml).toContain('lang="vi-VN"');
      expect(viHtml).toContain('dir="ltr"');
      expect(viHtml).toContain('class="voludoc-lang-picker"');
      expect(viHtml).toContain('Tiếng Việt');
      expect(viHtml).toContain('English');
      expect(viHtml).toContain('Français');

      // Check cross-locale link target:
      // From vi/guides/install, English should point to /guides/install.html
      expect(viHtml).toMatch(/href="(\/)?guides\/install\.html"/);

      // From vi/guides/install, French (which does NOT have guides/install) should redirect to /fr/index.html
      expect(viHtml).toMatch(/href="(\/)?fr\/index\.html"/);

      // 3. SEO Alternate Hreflang links
      expect(viHtml).toContain('<link rel="alternate" hreflang="en"');
      expect(viHtml).toContain('<link rel="alternate" hreflang="vi"');
      expect(viHtml).toContain('<link rel="alternate" hreflang="fr"');
      expect(viHtml).toContain('<link rel="alternate" hreflang="x-default"');

      // 4. Localized UI text in Vietnamese page
      expect(viHtml).toContain('Mục lục'); // TOC header translated
      expect(viHtml).toContain('Tìm kiếm tài liệu...'); // Search input placeholder translated

      // 5. Per-locale Search Index generation
      expect(site.files.some((f) => f.path === 'search-index.json')).toBe(true);
      expect(site.files.some((f) => f.path === 'search-index-vi.json')).toBe(true);
      expect(site.files.some((f) => f.path === 'search-index-en.json')).toBe(true);
      expect(site.files.some((f) => f.path === 'search-index-fr.json')).toBe(true);
    });
  });

  describe('Theme Left Sidebar & Navigation in Multi-Locale Mode', () => {
    const multiLocaleVirtualFiles: Record<string, string> = {
      'content/config.yaml': `
title: "Multi-Theme Platform"
defaultLocale: "en"
locales:
  en:
    label: "English"
    lang: "en-US"
  vi:
    label: "Tiếng Việt"
    lang: "vi-VN"
navigation:
  - source: index.md
    title: "Home Overview"
  - source: guides/install.md
    title: "Installation"
  - source: guides/advanced.md
    title: "Advanced Topics"
`,
      'content/index.md': `---
title: "Home Overview"
---
# Home Overview
`,
      'content/guides/install.md': `---
title: "Installation Guide"
---
# Installation Guide
`,
      'content/guides/advanced.md': `---
title: "Advanced Topics"
---
# Advanced Topics (English Only)
`,
      'content/vi/index.md': `---
title: "Tổng quan trang chủ"
---
# Tổng quan trang chủ
`,
      'content/vi/guides/install.md': `---
title: "Hướng dẫn cài đặt"
---
# Hướng dẫn cài đặt
`,
    };

    const builtInThemes = [
      { id: 'docs', sidebarSelector: 'docs-sidebar', titleEn: 'Documentation', titleVi: 'Tài liệu' },
      { id: 'developer', sidebarSelector: 'dev-sidebar', titleEn: 'Documentation', titleVi: 'Tài liệu' },
      { id: 'hyperbook', sidebarSelector: 'hb-sidebar', titleEn: 'Chapters', titleVi: 'Chương mục' },
      { id: 'workspace', sidebarSelector: 'ws-sidebar', titleEn: 'Pages', titleVi: 'Trang' },
      { id: 'minimal-stream', sidebarSelector: 'stream-sidebar', titleEn: 'Navigation', titleVi: 'Điều hướng' },
      { id: 'api-console', sidebarSelector: 'api-sidebar', titleEn: 'API Reference', titleVi: 'Tham chiếu API' },
      { id: 'portfolio', sidebarSelector: 'portfolio-sidebar', titleEn: 'Navigation', titleVi: 'Điều hướng' },
    ];

    for (const theme of builtInThemes) {
      it(`renders left sidebar navigation in theme "${theme.id}" with localized header and links for English and Vietnamese`, async () => {
        const result = await compileContent({
          contentDir: 'content',
          virtualFiles: multiLocaleVirtualFiles,
        });

        const site = generateStaticSite(result.manifest, {
          theme: theme.id as any,
          includeSearchIndex: false,
        });

        // 1. Check English Homepage Left Sidebar
        const enHome = site.files.find((f) => f.path === 'index.html')!;
        const enHtml = enHome.content as string;
        expect(enHtml).toContain(theme.sidebarSelector);
        expect(enHtml).toContain(theme.titleEn);
        expect(enHtml).toContain('Installation');
        expect(enHtml).toContain('Advanced Topics');

        // 2. Check Vietnamese Homepage Left Sidebar
        const viHome = site.files.find((f) => f.path === 'vi/index.html')!;
        const viHtml = viHome.content as string;
        expect(viHtml).toContain(theme.sidebarSelector);
        expect(viHtml).toContain(theme.titleVi);

        // Sub-locale links should exist and point to Vietnamese paths (root-relative or base-relative)
        expect(viHtml).toMatch(/href="(\/)?vi(\/index)?(\.html)?"/);
        expect(viHtml).toMatch(/href="(\/)?vi\/guides\/install(\.html)?"/);

        // Missing Page Strategy check: Advanced Topics does NOT exist in Vietnamese, so it must not be in Vietnamese nav
        expect(viHtml).not.toContain('Advanced Topics');
        expect(viHtml).not.toContain('vi/guides/advanced.html');

        // Active state check on Vietnamese index page
        expect(viHtml).toContain('aria-current="page"');
      });
    }

    it('correctly sets active state in sidebar navigation for sub-locale nested page', async () => {
      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: multiLocaleVirtualFiles,
      });

      const site = generateStaticSite(result.manifest, {
        theme: 'docs',
        includeSearchIndex: false,
      });

      const viInstallFile = site.files.find((f) => f.path === 'vi/guides/install.html')!;
      const viInstallHtml = viInstallFile.content as string;

      // The install link should be marked active
      expect(viInstallHtml).toMatch(/aria-current="page"[^>]*href="(\/)?vi\/guides\/install(\.html)?"|href="(\/)?vi\/guides\/install(\.html)?"[^>]*aria-current="page"/);
    });

    it('supports explicit per-locale navigation override via locales.<locale>.navigation', async () => {
      const customNavFiles: Record<string, string> = {
        'content/config.yaml': `
title: "Custom Nav Site"
defaultLocale: "en"
locales:
  en:
    label: "English"
  vi:
    label: "Tiếng Việt"
    navigation:
      - source: vi/guides/install.md
        title: "Bắt đầu nhanh (Ưu tiên)"
      - source: vi/index.md
        title: "Trang chủ"
`,
        'content/index.md': '# EN Home',
        'content/vi/index.md': '# VI Home',
        'content/vi/guides/install.md': '# VI Install',
      };

      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: customNavFiles,
      });

      const site = generateStaticSite(result.manifest, {
        theme: 'docs',
        includeSearchIndex: false,
      });

      const viHome = site.files.find((f) => f.path === 'vi/index.html')!;
      const viHtml = viHome.content as string;

      expect(viHtml).toContain('Bắt đầu nhanh (Ưu tiên)');
      expect(viHtml).toContain('Trang chủ');
    });

    it('renders functional language switcher in theme personal / portfolio with responsive navigation styles and dropdown script', async () => {
      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: multiLocaleVirtualFiles,
      });

      // Test with alias 'personal'
      const site = generateStaticSite(result.manifest, {
        theme: 'personal' as any,
        includeSearchIndex: false,
      });

      const viIndex = site.files.find((f) => f.path === 'vi/index.html')!;
      const viHtml = viIndex.content as string;

      // 1. Language switcher markup
      expect(viHtml).toContain('class="voludoc-lang-picker"');
      expect(viHtml).toContain('data-lang-picker');
      expect(viHtml).toContain('class="voludoc-lang-menu"');
      expect(viHtml).toContain('Tiếng Việt');
      expect(viHtml).toContain('English');

      // 2. Root-relative link targets in switcher dropdown (no relative 404s)
      expect(viHtml).toMatch(/href="(\/)?index\.html"/);
      expect(viHtml).toMatch(/href="(\/)?vi\/index\.html"/);

      // 3. Responsive navigation styles (.voludoc-lang-picker CSS) are included
      expect(viHtml).toContain('.voludoc-lang-picker');
      expect(viHtml).toContain('.voludoc-lang-menu');

      // 4. Client JS script for interactive toggling is included
      expect(viHtml).toContain('[data-lang-picker]');
      expect(viHtml).toContain('.voludoc-lang-btn');
    });

    it('does NOT load unconfigured markdown files into sidebar navigation when navigation is defined in config.yaml', async () => {
      const filesWithUnconfigured: Record<string, string> = {
        'content/config.yaml': `
title: "Strict Navigation Site"
defaultLocale: "en"
locales:
  en: { label: "English" }
  vi: { label: "Tiếng Việt" }
navigation:
  - source: index.md
    title: "Configured Home"
  - source: guides/allowed.md
    title: "Configured Guide"
`,
        'content/index.md': '# Home',
        'content/guides/allowed.md': '# Allowed Guide',
        'content/secret-draft.md': '# Secret Draft (Never in config)',
        'content/extra-post.md': '# Extra Post (Never in config)',
        'content/vi/index.md': '# Trang chủ VI',
        'content/vi/guides/allowed.md': '# Hướng dẫn được cấu hình',
        'content/vi/secret-draft.md': '# Bản nháp bí mật (Chưa cấu hình)',
        'content/vi/extra-post.md': '# Bài viết ngoài (Chưa cấu hình)',
      };

      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: filesWithUnconfigured,
      });

      const site = generateStaticSite(result.manifest, {
        theme: 'docs',
        includeSearchIndex: false,
      });

      // 1. English sidebar
      const enHtml = (site.files.find((f) => f.path === 'index.html')!).content as string;
      expect(enHtml).toContain('Configured Home');
      expect(enHtml).toContain('Configured Guide');
      expect(enHtml).not.toContain('Secret Draft');
      expect(enHtml).not.toContain('Extra Post');

      // 2. Vietnamese sidebar
      const viHtml = (site.files.find((f) => f.path === 'vi/index.html')!).content as string;
      expect(viHtml).toContain('Trang chủ VI');
      expect(viHtml).toContain('Hướng dẫn được cấu hình');
      expect(viHtml).not.toContain('Bản nháp bí mật');
      expect(viHtml).not.toContain('Bài viết ngoài');
    });

    it('renders localized metadata and property labels in theme workspace with built-in dictionary and user overrides', async () => {
      const workspaceFiles = {
        'content/config.yaml': `
locales:
  en:
    label: "English"
  vi:
    label: "Tiếng Việt"
    dict:
      author: "Người sáng tác"
`,
        'content/index.md': `---
author: "Alice"
category: "Engineering"
---
# Workspace Home
This is English content with about 250 words to demonstrate reading time calculation properly.
`,
        'content/vi/index.md': `---
author: "Trần Văn A"
category: "Kỹ thuật"
---
# Trang làm việc
Nội dung tiếng Việt để kiểm tra hiển thị thuộc tính trang, loại tài liệu, thời gian đọc và tác giả.
`,
      };

      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: workspaceFiles,
      });

      const site = generateStaticSite(result.manifest, {
        theme: 'workspace',
        includeSearchIndex: false,
      });

      // 1. English workspace page
      const enHtml = (site.files.find((f) => f.path === 'index.html')!).content as string;
      expect(enHtml).toContain('Type');
      expect(enHtml).toContain('Reading Time');
      expect(enHtml).toContain('mins');
      expect(enHtml).toContain('Author');
      expect(enHtml).toContain('Category');

      // 2. Vietnamese workspace page (built-in dictionary + user override for author)
      const viHtml = (site.files.find((f) => f.path === 'vi/index.html')!).content as string;
      expect(viHtml).toContain('Loại');
      expect(viHtml).toContain('Thời gian đọc');
      expect(viHtml).toContain('phút');
      expect(viHtml).toContain('Người sáng tác'); // Custom override from locales.vi.dict
      expect(viHtml).toContain('Danh mục');
      expect(viHtml).toContain('Trang'); // Localized kind 'page'
    });

    it('supports global dict and themeConfig.labels overrides across themes', async () => {
      const themeFiles = {
        'content/config.yaml': `
locales:
  en: { label: "English" }
  vi: { label: "Tiếng Việt" }
dict:
  readingTimeLabel: "Ước tính thời gian"
themeConfig:
  labels:
    featuredProjects: "Các sản phẩm tiêu biểu"
`,
        'content/index.md': `---
projects:
  - title: "Alpha"
    description: "First project"
---
# Home
`,
        'content/vi/index.md': `---
projects:
  - title: "Dự án Alpha"
    description: "Dự án đầu tiên"
---
# Trang chủ
`,
      };

      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: themeFiles,
      });

      // Test Portfolio theme with themeConfig.labels override
      const portfolioSite = generateStaticSite(result.manifest, {
        theme: 'portfolio',
        includeSearchIndex: false,
      });
      const viPortfolio = (portfolioSite.files.find((f) => f.path === 'vi/index.html')!).content as string;
      expect(viPortfolio).toContain('Các sản phẩm tiêu biểu');

      // Test Workspace theme with global dict override
      const workspaceSite = generateStaticSite(result.manifest, {
        theme: 'workspace',
        includeSearchIndex: false,
      });
      const viWorkspace = (workspaceSite.files.find((f) => f.path === 'vi/index.html')!).content as string;
      expect(viWorkspace).toContain('Ước tính thời gian');
    });

    it('renders localized UI strings in hyperbook, minimal-stream, and api-console themes', async () => {
      const allThemeFiles = {
        'content/config.yaml': `
locales:
  en: { label: "English" }
  vi: { label: "Tiếng Việt" }
`,
        'content/index.md': '# Home',
        'content/vi/index.md': '# Trang chủ VI',
      };

      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: allThemeFiles,
      });

      // Hyperbook theme in Vietnamese
      const hbSite = generateStaticSite(result.manifest, { theme: 'hyperbook', includeSearchIndex: false });
      const viHb = (hbSite.files.find((f) => f.path === 'vi/index.html')!).content as string;
      expect(viHb).toContain('phút đọc');
      expect(viHb).toContain('từ');

      // Minimal-Stream theme in Vietnamese
      const msSite = generateStaticSite(result.manifest, { theme: 'minimal-stream', includeSearchIndex: false });
      const viMs = (msSite.files.find((f) => f.path === 'vi/index.html')!).content as string;
      expect(viMs).toContain('Trang chủ'); // Localized breadcrumb Home -> Trang chủ

      // API-Console theme in Vietnamese
      const apiSite = generateStaticSite(result.manifest, { theme: 'api-console', includeSearchIndex: false });
      const viApi = (apiSite.files.find((f) => f.path === 'vi/index.html')!).content as string;
      expect(viApi).toContain('YÊU CẦU');
      expect(viApi).toContain('PHẢN HỒI');
    });
  });
});



