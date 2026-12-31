import type { ContentManifest, LocaleConfig, ResolvedContent } from '../core/types.js';

export interface I18nDictionary {
  searchPlaceholder: string;
  searchShortcut: string;
  onThisPage: string;
  previous: string;
  next: string;
  toggleTheme: string;
  toggleNav: string;
  openMenu: string;
  collapseSidebar: string;
  copied: string;
  copy: string;
  home: string;
  readingTime: string; // e.g. "{min} min read"
  tocNoOutline: string;
  language: string;
  switchLanguage: string;
  noResults: string;
  selectLanguage: string;
  documentation: string;
  navigation: string;
  chapters: string;
  pages: string;
  apiReference: string;

  // Metadata & Properties labels (used in Workspace, Hyperbook, Portfolio, etc.)
  type: string;
  readingTimeLabel: string;
  minuteShort: string;
  author: string;
  category: string;
  date: string;
  tags: string;
  words: string;
  wordsLabel: string;

  // Portfolio & Showcase
  featuredProjects: string;
  recentNotes: string;
  referencedIn: string;
  publishedWith: string;

  // API Console
  request: string;
  response: string;

  // Search shortcuts & UI controls
  navigateWith: string;
  select: string;
  close: string;

  // Content Kinds
  kind_page: string;
  kind_post: string;
  kind_collection: string;

  [key: string]: string;
}

export const BUILTIN_I18N_DICTIONARIES: Record<string, I18nDictionary> = {
  en: {
    searchPlaceholder: 'Search documentation...',
    searchShortcut: 'Ctrl+K',
    onThisPage: 'On this page',
    previous: 'Previous',
    next: 'Next',
    toggleTheme: 'Toggle dark/light mode',
    toggleNav: 'Toggle navigation menu',
    openMenu: 'Open navigation menu',
    collapseSidebar: 'Collapse sidebar',
    copied: 'Copied!',
    copy: 'Copy',
    home: 'Home',
    readingTime: '{min} min read',
    tocNoOutline: 'No outline',
    language: 'Language',
    switchLanguage: 'Switch language',
    noResults: 'No results found',
    selectLanguage: 'Select language',
    documentation: 'Documentation',
    navigation: 'Navigation',
    chapters: 'Chapters',
    pages: 'Pages',
    apiReference: 'API Reference',
    type: 'Type',
    readingTimeLabel: 'Reading Time',
    minuteShort: 'mins',
    author: 'Author',
    category: 'Category',
    date: 'Date',
    tags: 'Tags',
    words: '{count} words',
    wordsLabel: 'words',
    featuredProjects: 'Featured Projects',
    recentNotes: 'Recent Notes & Articles',
    referencedIn: 'Referenced in:',
    publishedWith: 'Published with {brand} • {year}',
    request: 'REQUEST',
    response: 'RESPONSE',
    navigateWith: 'Navigate with',
    select: 'Select',
    close: 'Close',
    kind_page: 'Page',
    kind_post: 'Post',
    kind_collection: 'Collection',
  },
  vi: {
    searchPlaceholder: 'Tìm kiếm tài liệu...',
    searchShortcut: 'Ctrl+K',
    onThisPage: 'Mục lục',
    previous: 'Trang trước',
    next: 'Trang sau',
    toggleTheme: 'Đổi giao diện sáng/tối',
    toggleNav: 'Bật/tắt menu điều hướng',
    openMenu: 'Mở menu điều hướng',
    collapseSidebar: 'Thu gọn thanh bên',
    copied: 'Đã sao chép!',
    copy: 'Sao chép',
    home: 'Trang chủ',
    readingTime: '{min} phút đọc',
    tocNoOutline: 'Không có mục lục',
    language: 'Ngôn ngữ',
    switchLanguage: 'Đổi ngôn ngữ',
    noResults: 'Không tìm thấy kết quả',
    selectLanguage: 'Chọn ngôn ngữ',
    documentation: 'Tài liệu',
    navigation: 'Điều hướng',
    chapters: 'Chương mục',
    pages: 'Trang',
    apiReference: 'Tham chiếu API',
    type: 'Loại',
    readingTimeLabel: 'Thời gian đọc',
    minuteShort: 'phút',
    author: 'Tác giả',
    category: 'Danh mục',
    date: 'Ngày',
    tags: 'Thẻ',
    words: '{count} từ',
    wordsLabel: 'từ',
    featuredProjects: 'Dự án nổi bật',
    recentNotes: 'Bài viết & Ghi chú gần đây',
    referencedIn: 'Được liên kết tại:',
    publishedWith: 'Xuất bản với {brand} • {year}',
    request: 'YÊU CẦU',
    response: 'PHẢN HỒI',
    navigateWith: 'Điều hướng bằng',
    select: 'Chọn',
    close: 'Đóng',
    kind_page: 'Trang',
    kind_post: 'Bài viết',
    kind_collection: 'Bộ sưu tập',
  },
  fr: {
    searchPlaceholder: 'Rechercher dans la documentation...',
    searchShortcut: 'Ctrl+K',
    onThisPage: 'Sur cette page',
    previous: 'Précédent',
    next: 'Suivant',
    toggleTheme: 'Changer de thème clair/sombre',
    toggleNav: 'Basculer le menu de navigation',
    openMenu: 'Ouvrir le menu de navigation',
    collapseSidebar: 'Réduire le panneau latéral',
    copied: 'Copié !',
    copy: 'Copier',
    home: 'Accueil',
    readingTime: '{min} min de lecture',
    tocNoOutline: 'Aucun sommaire',
    language: 'Langue',
    switchLanguage: 'Changer de langue',
    noResults: 'Aucun résultat trouvé',
    selectLanguage: 'Choisir la langue',
    documentation: 'Documentation',
    navigation: 'Navigation',
    chapters: 'Chapitres',
    pages: 'Pages',
    apiReference: 'Référence API',
    type: 'Type',
    readingTimeLabel: 'Temps de lecture',
    minuteShort: 'min',
    author: 'Auteur',
    category: 'Catégorie',
    date: 'Date',
    tags: 'Étiquettes',
    words: '{count} mots',
    wordsLabel: 'mots',
    featuredProjects: 'Projets phares',
    recentNotes: 'Notes et articles récents',
    referencedIn: 'Référencé dans :',
    publishedWith: 'Publié avec {brand} • {year}',
    request: 'REQUÊTE',
    response: 'RÉPONSE',
    navigateWith: 'Naviguer avec',
    select: 'Sélectionner',
    close: 'Fermer',
    kind_page: 'Page',
    kind_post: 'Article',
    kind_collection: 'Collection',
  },
  es: {
    searchPlaceholder: 'Buscar documentación...',
    searchShortcut: 'Ctrl+K',
    onThisPage: 'En esta página',
    previous: 'Anterior',
    next: 'Siguiente',
    toggleTheme: 'Alternar modo oscuro/claro',
    toggleNav: 'Alternar menú de navegación',
    openMenu: 'Abrir menú de navegación',
    collapseSidebar: 'Colapsar barra lateral',
    copied: '¡Copiado!',
    copy: 'Copiar',
    home: 'Inicio',
    readingTime: '{min} min de lectura',
    tocNoOutline: 'Sin contenido',
    language: 'Idioma',
    switchLanguage: 'Cambiar idioma',
    noResults: 'No se encontraron resultados',
    selectLanguage: 'Seleccionar idioma',
    documentation: 'Documentación',
    navigation: 'Navegación',
    chapters: 'Capítulos',
    pages: 'Páginas',
    apiReference: 'Referencia API',
    type: 'Tipo',
    readingTimeLabel: 'Tiempo de lectura',
    minuteShort: 'min',
    author: 'Autor',
    category: 'Categoría',
    date: 'Fecha',
    tags: 'Etiquetas',
    words: '{count} palabras',
    wordsLabel: 'palabras',
    featuredProjects: 'Proyectos destacados',
    recentNotes: 'Notas y artículos recientes',
    referencedIn: 'Referenciado en:',
    publishedWith: 'Publicado con {brand} • {year}',
    request: 'PETICIÓN',
    response: 'RESPUESTA',
    navigateWith: 'Navegar con',
    select: 'Seleccionar',
    close: 'Cerrar',
    kind_page: 'Página',
    kind_post: 'Artículo',
    kind_collection: 'Colección',
  },
};

export const WELL_KNOWN_LOCALES: Record<string, Partial<LocaleConfig>> = {
  en: { label: 'English', lang: 'en-US', dir: 'ltr' },
  vi: { label: 'Tiếng Việt', lang: 'vi-VN', dir: 'ltr' },
  fr: { label: 'Français', lang: 'fr-FR', dir: 'ltr' },
  es: { label: 'Español', lang: 'es-ES', dir: 'ltr' },
  de: { label: 'Deutsch', lang: 'de-DE', dir: 'ltr' },
  ja: { label: '日本語', lang: 'ja-JP', dir: 'ltr' },
  zh: { label: '中文', lang: 'zh-CN', dir: 'ltr' },
  ar: { label: 'العربية', lang: 'ar', dir: 'rtl' },
  pt: { label: 'Português', lang: 'pt-BR', dir: 'ltr' },
  it: { label: 'Italiano', lang: 'it-IT', dir: 'ltr' },
  ru: { label: 'Русский', lang: 'ru-RU', dir: 'ltr' },
  ko: { label: '한국어', lang: 'ko-KR', dir: 'ltr' },
};

/**
 * Returns the resolved i18n dictionary for a given locale, merging user overrides and falling back to English.
 */
export function getI18nDictionary(
  localeCode: string,
  customOverrides?: Record<string, string>
): I18nDictionary {
  const baseDict = BUILTIN_I18N_DICTIONARIES[localeCode.toLowerCase()] || BUILTIN_I18N_DICTIONARIES.en;
  const merged: I18nDictionary = {
    ...BUILTIN_I18N_DICTIONARIES.en,
    ...baseDict,
    ...(customOverrides || {}),
  };
  return merged;
}

/**
 * Detects whether the manifest has multilingual setup, either from config.yaml or from directory conventions.
 */
export function detectLocales(manifest: ContentManifest): {
  isMultilingual: boolean;
  defaultLocale: string;
  locales: LocaleConfig[];
} {
  const siteConfig = manifest.siteConfig || {};
  const defaultLocale = (siteConfig.defaultLocale || manifest.defaultLocale || 'en').toLowerCase();

  // 1. Explicitly configured in config.yaml
  if (siteConfig.locales) {
    const rawLocales = siteConfig.locales;
    const localesList: LocaleConfig[] = [];

    if (Array.isArray(rawLocales) && rawLocales.length > 0) {
      for (const item of rawLocales) {
        if (!item || !item.code) continue;
        const code = String(item.code).toLowerCase();
        const known = WELL_KNOWN_LOCALES[code] || {};
        localesList.push({
          code,
          label: item.label || known.label || code.toUpperCase(),
          lang: item.lang || known.lang || code,
          dir: item.dir || known.dir || 'ltr',
          title: item.title || (code === defaultLocale ? siteConfig.title : undefined),
          description: item.description || (code === defaultLocale ? siteConfig.description : undefined),
          path: item.path || code,
          dict: item.dict,
          navigation: item.navigation,
        });
      }
    } else if (typeof rawLocales === 'object' && Object.keys(rawLocales).length > 0) {
      for (const [key, cfgVal] of Object.entries(rawLocales)) {
        const code = key.toLowerCase();
        const cfg = (cfgVal as Record<string, unknown>) || {};
        const known = WELL_KNOWN_LOCALES[code] || {};

        localesList.push({
          code,
          label: (cfg.label as string) || known.label || code.toUpperCase(),
          lang: (cfg.lang as string) || known.lang || code,
          dir: (cfg.dir as 'ltr' | 'rtl') || known.dir || 'ltr',
          title: (cfg.title as string) || (code === defaultLocale ? siteConfig.title : undefined),
          description: (cfg.description as string) || (code === defaultLocale ? siteConfig.description : undefined),
          path: (cfg.path as string) || code,
          dict: cfg.dict as Record<string, string> | undefined,
          navigation: cfg.navigation as any,
        });
      }
    }

    // Ensure defaultLocale is in the list
    if (!localesList.some((l) => l.code === defaultLocale)) {
      const knownDefault = WELL_KNOWN_LOCALES[defaultLocale] || {};
      localesList.unshift({
        code: defaultLocale,
        label: knownDefault.label || defaultLocale.toUpperCase(),
        lang: knownDefault.lang || defaultLocale,
        dir: knownDefault.dir || 'ltr',
        title: siteConfig.title,
        description: siteConfig.description,
        path: defaultLocale,
      });
    }

    return {
      isMultilingual: localesList.length > 1,
      defaultLocale,
      locales: localesList,
    };
  }

  // 2. Auto-discovery from top-level directory names in manifest content
  const detectedCodes = new Set<string>();
  if (manifest.content && manifest.content.length > 0) {
    for (const page of manifest.content) {
      const rel = page.relativePath.replace(/\\/g, '/');
      const firstSegment = rel.split('/')[0]?.toLowerCase();
      if (firstSegment && WELL_KNOWN_LOCALES[firstSegment] && rel.includes('/')) {
        detectedCodes.add(firstSegment);
      }
    }
  }

  if (detectedCodes.size > 0) {
    // Top-level locale directories detected!
    detectedCodes.add(defaultLocale);
    const localesList: LocaleConfig[] = [];

    // Ensure defaultLocale is first
    const sortedCodes = Array.from(detectedCodes).sort((a, b) => {
      if (a === defaultLocale) return -1;
      if (b === defaultLocale) return 1;
      return a.localeCompare(b);
    });

    for (const code of sortedCodes) {
      const known = WELL_KNOWN_LOCALES[code] || {};
      localesList.push({
        code,
        label: known.label || code.toUpperCase(),
        lang: known.lang || code,
        dir: known.dir || 'ltr',
        title: code === defaultLocale ? siteConfig.title : undefined,
        description: code === defaultLocale ? siteConfig.description : undefined,
        path: code,
      });
    }

    return {
      isMultilingual: localesList.length > 1,
      defaultLocale,
      locales: localesList,
    };
  }

  // Monolingual site
  const known = WELL_KNOWN_LOCALES[defaultLocale] || {};
  return {
    isMultilingual: false,
    defaultLocale,
    locales: [
      {
        code: defaultLocale,
        label: known.label || defaultLocale.toUpperCase(),
        lang: known.lang || defaultLocale,
        dir: known.dir || 'ltr',
        title: siteConfig.title,
        description: siteConfig.description,
      },
    ],
  };
}

/**
 * Resolves which locale a page belongs to and extracts its canonical unlocalized slug.
 *
 * Example:
 * - 'vi/guides/install.md' -> locale 'vi', unlocalizedSlug 'guides/install'
 * - 'en/guides/install.md' -> locale 'en', unlocalizedSlug 'guides/install'
 * - 'guides/install.md' (at root) -> locale 'en', unlocalizedSlug 'guides/install'
 * - 'vi/index.md' -> locale 'vi', unlocalizedSlug ''
 * - 'index.md' -> locale 'en', unlocalizedSlug ''
 */
export function resolvePageLocale(
  page: ResolvedContent,
  locales: LocaleConfig[],
  defaultLocale: string
): {
  locale: string;
  unlocalizedSlug: string;
  unlocalizedPath: string;
} {
  const normRel = page.relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const segments = normRel.split('/');
  const firstSeg = segments[0]?.toLowerCase();

  const matchingLocale = locales.find((l) => (l.path || l.code).toLowerCase() === firstSeg);

  if (matchingLocale && segments.length > 1) {
    // Explicit locale folder e.g. "vi/guides/install.md" or "en/index.md"
    const remainingSegments = segments.slice(1);
    const unlocalizedPath = remainingSegments.join('/');
    const lastSeg = remainingSegments[remainingSegments.length - 1].replace(/\.(md|markdown)$/i, '');
    const cleanLastSeg = lastSeg.replace(/^\d+[-_.]\s*/, '').toLowerCase();

    let unlocalizedSlug: string;
    if (remainingSegments.length === 1 && (cleanLastSeg === 'index' || cleanLastSeg === 'readme')) {
      unlocalizedSlug = '';
    } else {
      const middle = remainingSegments.slice(0, -1).map((s) => s.replace(/^\d+[-_.]\s*/, '').toLowerCase());
      if (cleanLastSeg === 'index' || cleanLastSeg === 'readme') {
        unlocalizedSlug = middle.join('/');
      } else {
        unlocalizedSlug = [...middle, cleanLastSeg].join('/');
      }
    }

    return {
      locale: matchingLocale.code,
      unlocalizedSlug,
      unlocalizedPath,
    };
  }

  // File is at root or in a non-locale directory -> belongs to defaultLocale
  const cleanSlug = (page.slug || '').replace(/^\/+|\/+$/g, '');
  const unlocalizedSlug = cleanSlug === 'index' ? '' : cleanSlug;

  return {
    locale: defaultLocale,
    unlocalizedSlug,
    unlocalizedPath: normRel,
  };
}

/**
 * Calculates the destination URL when switching from the current page to a target locale.
 *
 * Missing Page Strategy:
 * - If target locale contains a page with identical unlocalizedSlug -> navigate to that page.
 * - Otherwise -> redirect to the index of target locale.
 */
export function resolveTargetLocaleUrl(
  targetLocale: LocaleConfig,
  currentUnlocalizedSlug: string,
  targetLocalePages: Array<{ unlocalizedSlug: string; slug: string; relativePath: string }>,
  defaultLocale: string,
  baseUrl: string = '',
  cleanUrls: boolean = false
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const isTargetDefault = targetLocale.code.toLowerCase() === defaultLocale.toLowerCase();

  // Search for matching page in target locale
  const matchingPage = targetLocalePages.find((p) => p.unlocalizedSlug === currentUnlocalizedSlug);

  if (cleanUrls) {
    if (matchingPage) {
      if (isTargetDefault) {
        if (matchingPage.unlocalizedSlug === '') {
          return cleanBase ? `${cleanBase}/` : '/';
        }
        return cleanBase ? `${cleanBase}/${matchingPage.unlocalizedSlug}/` : `/${matchingPage.unlocalizedSlug}/`;
      }
      if (matchingPage.unlocalizedSlug === '') {
        return cleanBase ? `${cleanBase}/${targetLocale.code}/` : `/${targetLocale.code}/`;
      }
      return cleanBase
        ? `${cleanBase}/${targetLocale.code}/${matchingPage.unlocalizedSlug}/`
        : `/${targetLocale.code}/${matchingPage.unlocalizedSlug}/`;
    }
    if (isTargetDefault) {
      return cleanBase ? `${cleanBase}/` : '/';
    }
    return cleanBase ? `${cleanBase}/${targetLocale.code}/` : `/${targetLocale.code}/`;
  }

  if (matchingPage) {
    if (isTargetDefault) {
      if (matchingPage.unlocalizedSlug === '') {
        return cleanBase ? `${cleanBase}/index.html` : 'index.html';
      }
      return cleanBase ? `${cleanBase}/${matchingPage.unlocalizedSlug}.html` : `${matchingPage.unlocalizedSlug}.html`;
    }
    // Sub-locale page
    if (matchingPage.unlocalizedSlug === '') {
      return cleanBase ? `${cleanBase}/${targetLocale.code}/index.html` : `${targetLocale.code}/index.html`;
    }
    return cleanBase
      ? `${cleanBase}/${targetLocale.code}/${matchingPage.unlocalizedSlug}.html`
      : `${targetLocale.code}/${matchingPage.unlocalizedSlug}.html`;
  }

  // Fallback to target locale index
  if (isTargetDefault) {
    return cleanBase ? `${cleanBase}/index.html` : 'index.html';
  }
  return cleanBase ? `${cleanBase}/${targetLocale.code}/index.html` : `${targetLocale.code}/index.html`;
}
