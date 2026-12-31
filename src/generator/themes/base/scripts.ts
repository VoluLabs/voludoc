import type { SearchRecord } from '../../../core/types.js';

/**
 * Base Client-Side JavaScript scripts shared across all VoluDoc themes.
 * Provides interactive search, theme switcher, code copy buttons, Mermaid diagram rendering,
 * and Table of Contents scrollspy.
 */

export interface ClientScriptOptions {
  enableSearch?: boolean;
  enableThemeToggle?: boolean;
  enableCodeCopy?: boolean;
  enableMermaid?: boolean;
  enableTocScrollSpy?: boolean;
  enableResponsiveNav?: boolean;
  enableHeadingAnchors?: boolean;
  enableImageLightbox?: boolean;
  baseUrl?: string;
  themeStorageKey?: string;
  searchIndex?: SearchRecord[];
  searchIndexUrl?: string;
  dict?: Record<string, string>;
}

/**
 * Generates the unified client script bundle for themes.
 */
export function getBaseClientBundle(options: ClientScriptOptions = {}): string {
  const scripts: string[] = [];

  if (options.enableThemeToggle !== false) {
    scripts.push(getThemeToggleScript(options.themeStorageKey));
  }

  if (options.enableResponsiveNav !== false) {
    scripts.push(getResponsiveNavigationScript());
  }

  if (options.enableCodeCopy !== false) {
    scripts.push(getCodeCopyScript(options.dict));
    scripts.push(getCodeTabsScript());
  }

  if (options.enableSearch !== false) {
    scripts.push(getSearchScript(options.baseUrl || '', options.searchIndex, options.searchIndexUrl, options.dict));
  }

  if (options.enableMermaid !== false) {
    scripts.push(getMermaidScript());
  }

  if (options.enableTocScrollSpy !== false) {
    scripts.push(getTocScrollSpyScript());
  }

  if (options.enableHeadingAnchors !== false) {
    scripts.push(getHeadingAnchorsScript());
  }

  if (options.enableImageLightbox !== false) {
    scripts.push(getImageLightboxScript());
  }

  return `
(function() {
  'use strict';
${scripts.join('\n\n')}
})();
`;
}

/**
 * Returns code copy button initialization script.
 */
export function getCodeCopyScript(dict?: Record<string, string>): string {
  const copyLabel = dict?.copy || 'Copy';
  const copiedLabel = dict?.copied || 'Copied!';
  return `
  // --- Code Copy Buttons ---
  function initCodeCopyButtons() {
    document.querySelectorAll('pre').forEach(function(pre) {
      if (pre.querySelector('.code-copy-btn')) return;
      var btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.setAttribute('aria-label', '${copyLabel}');
      btn.innerHTML = '<span>${copyLabel}</span>';
      
      btn.addEventListener('click', function() {
        var code = pre.querySelector('code');
        var text = code ? code.innerText : pre.innerText;
        navigator.clipboard.writeText(text).then(function() {
          btn.classList.add('copied');
          btn.innerHTML = '<span>${copiedLabel}</span>';
          setTimeout(function() {
            btn.classList.remove('copied');
            btn.innerHTML = '<span>${copyLabel}</span>';
          }, 2000);
        }).catch(function(err) {
          console.error('Failed to copy code: ', err);
        });
      });
      
      pre.style.position = 'relative';
      pre.appendChild(btn);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCodeCopyButtons);
  } else {
    initCodeCopyButtons();
  }
`;
}

/**
 * Returns interactive Code Block Tabs switching script with synchronized tab preferences across the page.
 */
export function getCodeTabsScript(): string {
  return `
  // --- Code Block Tabs ---
  function initCodeTabs() {
    var groups = document.querySelectorAll('[data-code-tabs]');
    if (!groups.length) return;

    function activateTab(group, index) {
      var tabs = group.querySelectorAll('[role="tab"]');
      var panels = group.querySelectorAll('[role="tabpanel"]');
      tabs.forEach(function(tab, i) {
        var active = i === index;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panels.forEach(function(panel, i) {
        var active = i === index;
        panel.classList.toggle('active', active);
        if (active) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', '');
        }
      });
    }

    groups.forEach(function(group) {
      var tabs = group.querySelectorAll('[role="tab"]');
      tabs.forEach(function(tab, idx) {
        tab.addEventListener('click', function() {
          activateTab(group, idx);
          var label = tab.getAttribute('data-tab-label');
          if (label) {
            groups.forEach(function(otherGroup) {
              if (otherGroup === group) return;
              var otherTabs = otherGroup.querySelectorAll('[role="tab"]');
              otherTabs.forEach(function(ot, oIdx) {
                if (ot.getAttribute('data-tab-label') === label) {
                  activateTab(otherGroup, oIdx);
                }
              });
            });
          }
        });
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCodeTabs);
  } else {
    initCodeTabs();
  }
`;
}

/**
 * Returns Dark/Light Mode toggle script.
 */
export function getThemeToggleScript(storageKey = 'voludoc_theme'): string {
  return `
  // --- Theme Toggle ---
  function initThemeToggle() {
    var STORAGE_KEY = '${storageKey}';
    var toggleButtons = document.querySelectorAll('[data-theme-toggle], #theme-toggle-btn, .voludoc-theme-toggle-btn, .theme-btn, [data-toggle-theme]');
    
    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      if (document.body) document.body.setAttribute('data-theme', theme);
      try { localStorage.setItem(STORAGE_KEY, theme); } catch(e) {}
      
      var sunSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
      var moonSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>';

      toggleButtons.forEach(function(btn) {
        var isDark = theme === 'dark';
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        var icon = btn.querySelector('.theme-toggle-icon');
        if (icon) {
          icon.innerHTML = isDark ? sunSvg : moonSvg;
        } else {
          btn.innerHTML = '<span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">' + (isDark ? sunSvg : moonSvg) + '</span>';
        }
      });

      // Dispatch custom event for embeddable elements (e.g. mermaid, charts)
      try {
        window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: theme } }));
      } catch(e) {}
    }

    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch(e) {}
    if (!saved) {
      saved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    applyTheme(saved);

    toggleButtons.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        var current = document.documentElement.getAttribute('data-theme') || 'light';
        var next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      });
    });

    // System theme change listener
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
        var userSet = null;
        try { userSet = localStorage.getItem(STORAGE_KEY); } catch(err) {}
        if (!userSet) {
          applyTheme(e.matches ? 'dark' : 'light');
        }
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThemeToggle);
  } else {
    initThemeToggle();
  }
`;
}

/**
 * Returns interactive Search Modal client script.
 */
export function getSearchScript(
  baseUrl = '',
  searchIndexData?: SearchRecord[],
  searchIndexUrl?: string,
  dict?: Record<string, string>
): string {
  const serializedIndex = searchIndexData && searchIndexData.length > 0
    ? JSON.stringify(
        searchIndexData.map((r) => ({
          id: r.id,
          slug: r.slug,
          title: r.title,
          heading: r.heading,
          anchor: r.anchor,
          content: r.content,
          category: r.category,
          section: r.section,
          tags: r.tags,
          tokens: r.tokens,
          kind: r.kind,
        }))
      )
    : 'null';

  return `
  // --- Interactive Full-Text Search Engine ---
  function initSearch() {
    var searchOverlay = document.querySelector('.voludoc-search-overlay');
    var searchInput = document.querySelector('.voludoc-search-input');
    var searchResults = document.querySelector('.voludoc-search-results');
    var searchTriggers = document.querySelectorAll('[data-search-trigger], #search-open-btn, .search-btn, .voludoc-topbar-search, .voludoc-search-btn, [data-open-search]');
    var embeddedIndex = ${serializedIndex};
    var searchIndex = (embeddedIndex && embeddedIndex.length > 0)
      ? embeddedIndex
      : (typeof window !== 'undefined' && (window.__VOLUDOC_SEARCH_INDEX__ || window.__SEARCH_INDEX__)) || null;
    var selectedIndex = -1;
    var isFetchingIndex = false;

    function openSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.add('active');
      document.body.classList.add('search-modal-open');
      loadIndex();
      if (searchInput) {
        searchInput.value = '';
        setTimeout(function() { searchInput.focus(); }, 50);
      }
      renderResults([], '');
    }

    function closeSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.remove('active');
      document.body.classList.remove('search-modal-open');
      selectedIndex = -1;
    }

    function loadIndex() {
      if (searchIndex && searchIndex.length > 0) return;
      if (typeof window !== 'undefined' && window.__VOLUDOC_SEARCH_INDEX__ && window.__VOLUDOC_SEARCH_INDEX__.length > 0) {
        searchIndex = window.__VOLUDOC_SEARCH_INDEX__;
        return;
      }
      if (isFetchingIndex) return;
      isFetchingIndex = true;
      var cleanBase = '${baseUrl}'.replace(/\\/+$/, '');
      var defaultUrl = (cleanBase ? cleanBase : '') + '/search-index.json';
      var searchUrl = '${searchIndexUrl || ''}' || defaultUrl;
      fetch(searchUrl)
        .then(function(res) {
          if (!res.ok) throw new Error('Status ' + res.status);
          return res.json();
        })
        .then(function(data) {
          searchIndex = data;
          isFetchingIndex = false;
          if (searchInput && searchInput.value.trim()) {
            performSearch(searchInput.value);
          }
        })
        .catch(function(err) {
          // If custom locale search-index fails, fallback to root search-index.json
          if (searchUrl !== defaultUrl) {
            fetch(defaultUrl)
              .then(function(r) { return r.json(); })
              .then(function(d) {
                searchIndex = d;
                isFetchingIndex = false;
                if (searchInput && searchInput.value.trim()) {
                  performSearch(searchInput.value);
                }
              })
              .catch(function() { isFetchingIndex = false; });
          } else {
            isFetchingIndex = false;
            console.warn('Could not load search index asynchronously', err);
          }
        });
    }

    function escapeHtml(str) {
      return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function escapeRegExp(str) {
      return (str || '')
        .split('')
        .map(function(c) {
          return '.*+?^$|()[]{}'.indexOf(c) !== -1 ? '\\\\' + c : c;
        })
        .join('');
    }

    function highlight(text, words) {
      if (!text) return '';
      var escaped = escapeHtml(text);
      if (!words || words.length === 0) return escaped;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (!w || w.length < 2) continue;
        var reg = new RegExp('(' + escapeRegExp(escapeHtml(w)) + ')', 'gi');
        escaped = escaped.replace(reg, '<mark style="background: rgba(234, 179, 8, 0.35); color: inherit; border-radius: 2px; padding: 0 2px;">$1</mark>');
      }
      return escaped;
    }

    function renderResults(items, query, words) {
      if (!searchResults) return;
      var cleanQuery = (query || '').trim();
      var emptyPlaceholder = '${dict?.searchPlaceholder ? dict.searchPlaceholder.replace(/'/g, "\\'") : 'Type a keyword to search documentation, guides, and API endpoints...'}';
      var noResultsLabel = '${dict?.noResults ? dict.noResults.replace(/'/g, "\\'") : 'No results found'}';
      if (!cleanQuery) {
        searchResults.innerHTML = '<div style="padding: 2.25rem 1rem; text-align: center; color: var(--text-muted, #94a3b8); font-size: 0.875rem;">' + escapeHtml(emptyPlaceholder) + '</div>';
        return;
      }

      if (items.length === 0) {
        searchResults.innerHTML = '<div style="padding: 2.25rem 1rem; text-align: center; color: var(--text-muted, #94a3b8); font-size: 0.875rem;">' + escapeHtml(noResultsLabel) + ' for "<strong>' + escapeHtml(cleanQuery) + '</strong>"</div>';
        return;
      }

      var html = '';
      var cleanBase = '${baseUrl}'.replace(/\\/+$/, '');
      var isCleanUrls = typeof document !== 'undefined' && Boolean(document.querySelector('meta[name="voludoc-clean-urls"]'));
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var isSel = i === selectedIndex ? ' selected' : '';
        var slug = (item.slug || '').replace(/^\\/+|\\/+$/g, '');
        var baseFile;
        if (isCleanUrls) {
          var stripped = slug.replace(/\\.html$/, '');
          baseFile = stripped === 'index' || stripped === '' ? '' : stripped + '/';
        } else {
          baseFile = slug === 'index' || slug === '' ? 'index.html' : slug + (slug.endsWith('.html') ? '' : '.html');
        }
        var anchor = item.anchor ? '#' + item.anchor : (item.id && item.id.indexOf('#') !== -1 ? '#' + item.id.split('#')[1] : '');
        var href = (cleanBase ? cleanBase : '') + '/' + baseFile + anchor;

        var titleHtml = highlight(item.title || 'Untitled', words);
        var headingHtml = item.heading
          ? ' <span style="color: var(--text-muted, #94a3b8); font-weight: normal; margin: 0 0.35rem;">›</span> <span style="color: var(--accent, #3b82f6); font-weight: 600;">' + highlight(item.heading, words) + '</span>'
          : '';

        var badgeText = item.section || item.category || (item.kind === 'post' ? 'Post' : '');
        var badgeHtml = badgeText
          ? '<span style="font-size: 0.65rem; text-transform: uppercase; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: var(--bg-subtle, rgba(148, 163, 184, 0.15)); color: var(--text-muted, #64748b); margin-left: auto; border: 1px solid var(--border-color, rgba(148, 163, 184, 0.2)); flex-shrink: 0;">' + escapeHtml(badgeText) + '</span>'
          : '';

        var rawSnippet = item.content || item.description || '';
        if (rawSnippet.length > 180) {
          rawSnippet = rawSnippet.substring(0, 180) + '...';
        }
        var snippetHtml = rawSnippet ? highlight(rawSnippet, words) : '';

        html += '<a href="' + href + '" class="voludoc-search-item' + isSel + '" data-index="' + i + '" style="cursor: pointer;">'
          + '<div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">'
          + '<div class="voludoc-search-title" style="margin-bottom: 0; font-size: 0.925rem;">' + titleHtml + headingHtml + '</div>'
          + badgeHtml
          + '</div>'
          + (snippetHtml ? '<div class="voludoc-search-snippet" style="margin-top: 0.3rem; font-size: 0.8125rem; line-height: 1.45;">' + snippetHtml + '</div>' : '')
          + '</a>';
      }
      searchResults.innerHTML = html;
    }

    function performSearch(query) {
      if (!query || !query.trim()) {
        renderResults([], '', []);
        return;
      }

      var q = query.toLowerCase().trim();
      var words = q.split(/\\s+/).filter(function(w) { return w.length > 0; });
      if (words.length === 0) {
        renderResults([], '', []);
        return;
      }

      var pool = searchIndex || (typeof window !== 'undefined' && (window.__VOLUDOC_SEARCH_INDEX__ || window.__SEARCH_INDEX__)) || [];
      if (!pool || pool.length === 0) {
        loadIndex();
        renderResults([], query, words);
        return;
      }

      var scored = [];

      for (var i = 0; i < pool.length; i++) {
        var doc = pool[i];
        var title = (doc.title || '').toLowerCase();
        var heading = (doc.heading || '').toLowerCase();
        var content = (doc.content || '').toLowerCase();
        var category = (doc.category || '').toLowerCase();
        var section = (doc.section || '').toLowerCase();
        var slug = (doc.slug || '').toLowerCase();
        var tags = Array.isArray(doc.tags) ? doc.tags.map(function(t) { return t.toLowerCase(); }) : [];
        var tokens = Array.isArray(doc.tokens) ? doc.tokens.map(function(tk) { return String(tk).toLowerCase(); }) : [];

        var score = 0;

        // Exact match boosts
        if (title === q) {
          score += 200;
        } else if (title.indexOf(q) === 0) {
          score += 120;
        } else if (title.indexOf(q) !== -1) {
          score += 80;
        }

        if (heading) {
          if (heading === q) {
            score += 150;
          } else if (heading.indexOf(q) === 0) {
            score += 90;
          } else if (heading.indexOf(q) !== -1) {
            score += 60;
          }
        }

        for (var t = 0; t < tags.length; t++) {
          if (tags[t] === q) {
            score += 90;
          } else if (tags[t].indexOf(q) !== -1) {
            score += 40;
          }
        }

        if (section && section.indexOf(q) !== -1) score += 30;
        if (category && category.indexOf(q) !== -1) score += 30;
        if (slug && slug.indexOf(q) !== -1) score += 25;
        if (content && content.indexOf(q) !== -1) score += 20;

        // Multi-word scoring
        var matchedWords = 0;
        for (var w = 0; w < words.length; w++) {
          var word = words[w];
          var inTitle = title.indexOf(word) !== -1;
          var inHeading = heading.indexOf(word) !== -1;
          var inTags = tags.some(function(tg) { return tg.indexOf(word) !== -1; });
          var inTokens = tokens.some(function(tk) { return tk.indexOf(word) !== -1; });
          var inContent = content.indexOf(word) !== -1;

          if (inTitle) { score += 30; matchedWords++; }
          else if (inHeading) { score += 25; matchedWords++; }
          else if (inTags) { score += 20; matchedWords++; }
          else if (inTokens) { score += 15; matchedWords++; }
          else if (inContent) { score += 8; matchedWords++; }
        }

        if (score > 0 && (matchedWords === words.length || score >= 20 || words.length === 1)) {
          scored.push({
            doc: doc,
            score: score
          });
        }
      }

      scored.sort(function(a, b) { return b.score - a.score; });
      var matches = scored.slice(0, 15).map(function(s) { return s.doc; });
      selectedIndex = matches.length > 0 ? 0 : -1;
      renderResults(matches, query, words);
    }

    // Keyboard Shortcuts (Cmd+K / Ctrl+K and '/' key when not in inputs)
    document.addEventListener('keydown', function(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (searchOverlay && searchOverlay.classList.contains('active')) {
          closeSearch();
        } else {
          openSearch();
        }
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) {
        if (!searchOverlay || !searchOverlay.classList.contains('active')) {
          e.preventDefault();
          openSearch();
        }
      }
      if (e.key === 'Escape' && searchOverlay && searchOverlay.classList.contains('active')) {
        closeSearch();
      }
    });

    if (searchInput) {
      searchInput.addEventListener('input', function() {
        performSearch(searchInput.value);
      });
      searchInput.addEventListener('keydown', function(e) {
        var items = searchResults ? searchResults.querySelectorAll('.voludoc-search-item') : [];
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (items.length > 0) {
            selectedIndex = (selectedIndex + 1) % items.length;
            updateSelection(items);
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (items.length > 0) {
            selectedIndex = (selectedIndex - 1 + items.length) % items.length;
            updateSelection(items);
          }
        } else if (e.key === 'Enter') {
          if (selectedIndex >= 0 && items[selectedIndex]) {
            e.preventDefault();
            items[selectedIndex].click();
          }
        }
      });
    }

    function updateSelection(items) {
      items.forEach(function(el, idx) {
        if (idx === selectedIndex) {
          el.classList.add('selected');
          el.scrollIntoView({ block: 'nearest' });
        } else {
          el.classList.remove('selected');
        }
      });
    }

    if (searchOverlay) {
      searchOverlay.addEventListener('click', function(e) {
        if (e.target === searchOverlay) closeSearch();
      });
    }

    searchTriggers.forEach(function(trigger) {
      trigger.addEventListener('click', function(e) {
        e.preventDefault();
        openSearch();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSearch);
  } else {
    initSearch();
  }
`;
}

/**
 * Returns Mermaid diagram client script.
 */
export function getMermaidScript(): string {
  return `
  // --- Mermaid Diagrams ---
  function initMermaid() {
    var mermaidElements = document.querySelectorAll('.mermaid');
    if (mermaidElements.length === 0) return;
    
    if (typeof window.mermaid !== 'undefined') {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      window.mermaid.initialize({
        startOnLoad: true,
        theme: isDark ? 'dark' : 'default',
        securityLevel: 'loose'
      });
      window.mermaid.run();
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMermaid);
  } else {
    initMermaid();
  }
`;
}

/**
 * Returns Table of Contents ScrollSpy script.
 */
export function getTocScrollSpyScript(): string {
  return `
  // --- TOC ScrollSpy ---
  function initTocScrollSpy() {
    var tocLinks = document.querySelectorAll('.toc-link, [data-toc-link]');
    if (tocLinks.length === 0) return;
    
    var headings = [];
    tocLinks.forEach(function(link) {
      var href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        var el = document.getElementById(href.slice(1));
        if (el) headings.push({ link: link, heading: el });
      }
    });

    if (headings.length === 0) return;

    function onScroll() {
      var top = window.scrollY + 100;
      var current = headings[0];
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].heading.offsetTop <= top) {
          current = headings[i];
        }
      }
      tocLinks.forEach(function(l) { l.classList.remove('active'); });
      if (current) current.link.classList.add('active');
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTocScrollSpy);
  } else {
    initTocScrollSpy();
  }
`;
}

/**
 * Returns Responsive Navigation & Collapsible Sidebar controller script.
 * Handles:
 * - Mobile hamburger drawer toggling (with backdrop overlay and body scroll lock)
 * - Desktop sidebar collapse/expand toggle (with localStorage persistence)
 * - Escape key to close mobile drawer
 * - Tap on internal links to close mobile drawer
 * - Auto-expansion of parent folders for the active page
 * - Smooth auto-scrolling to the active sidebar item
 */
export function getResponsiveNavigationScript(storageKey = 'voludoc_sidebar_collapsed'): string {
  return `
  // --- Responsive Navigation & Collapsible Sidebar ---
  function initResponsiveNav() {
    var STORAGE_KEY = '${storageKey}';
    var backdrop = document.querySelector('.voludoc-nav-backdrop');
    var navToggles = document.querySelectorAll('[data-nav-toggle], [data-mobile-menu-toggle], .voludoc-nav-toggle-btn');
    var collapseToggles = document.querySelectorAll('[data-sidebar-collapse], [data-sidebar-toggle], .voludoc-sidebar-collapse-btn');

    // Restore desktop collapsed state
    try {
      if (window.innerWidth > 768 && localStorage.getItem(STORAGE_KEY) === 'true') {
        document.body.classList.add('sidebar-collapsed');
      }
    } catch(e) {}

    function closeMobileNav() {
      document.body.classList.remove('nav-open');
    }

    function toggleMobileNav() {
      document.body.classList.toggle('nav-open');
    }

    function toggleDesktopCollapse() {
      var isCollapsed = document.body.classList.toggle('sidebar-collapsed');
      try {
        localStorage.setItem(STORAGE_KEY, isCollapsed ? 'true' : 'false');
      } catch(e) {}
    }

    // Toggle button listeners
    navToggles.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (window.innerWidth <= 768) {
          toggleMobileNav();
        } else {
          toggleDesktopCollapse();
        }
      });
    });

    collapseToggles.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (window.innerWidth <= 768) {
          toggleMobileNav();
        } else {
          toggleDesktopCollapse();
        }
      });
    });

    // Backdrop click to close drawer
    if (backdrop) {
      backdrop.addEventListener('click', closeMobileNav);
    }

    // Escape key closes mobile nav, Ctrl+B / Cmd+B toggles sidebar
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        closeMobileNav();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        if (window.innerWidth <= 768) {
          toggleMobileNav();
        } else {
          toggleDesktopCollapse();
        }
      }
    });

    // Search and Theme Toggle triggers delegation
    document.querySelectorAll('[data-search-trigger]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (typeof window.openSearchModal === 'function') {
          window.openSearchModal();
        }
      });
    });

    document.querySelectorAll('[data-theme-toggle]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        var current = document.documentElement.getAttribute('data-theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        var next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try {
          localStorage.setItem('voludoc_theme', next);
        } catch(err) {}
      });
    });

    // Language Picker Dropdown Toggle
    document.querySelectorAll('[data-lang-picker]').forEach(function(picker) {
      var btn = picker.querySelector('.voludoc-lang-btn');
      if (!btn) return;
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        var isOpen = picker.classList.contains('open');
        document.querySelectorAll('[data-lang-picker].open').forEach(function(p) {
          if (p !== picker) {
            p.classList.remove('open');
            var b = p.querySelector('.voludoc-lang-btn');
            if (b) b.setAttribute('aria-expanded', 'false');
          }
        });
        picker.classList.toggle('open');
        btn.setAttribute('aria-expanded', (!isOpen).toString());
      });
    });

    document.addEventListener('click', function(e) {
      if (!e.target.closest('[data-lang-picker]')) {
        document.querySelectorAll('[data-lang-picker].open').forEach(function(p) {
          p.classList.remove('open');
          var b = p.querySelector('.voludoc-lang-btn');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
      }
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('[data-lang-picker].open').forEach(function(p) {
          p.classList.remove('open');
          var b = p.querySelector('.voludoc-lang-btn');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
      }
    });

    // Auto-close mobile drawer when an internal navigation link is tapped
    var sidebars = document.querySelectorAll('.docs-sidebar, .dev-sidebar, .kb-sidebar, .ws-sidebar, .ms-aside, .api-sidebar, .voludoc-sidebar, .sidebar, aside');
    sidebars.forEach(function(sb) {
      sb.addEventListener('click', function(e) {
        var link = e.target.closest('a');
        if (link && window.innerWidth <= 768) {
          closeMobileNav();
        }
      });
    });

    // Auto-expand parent folders for active navigation item
    var activeLink = document.querySelector('.nav-link.active, .nav-tree-link.active, .kb-nav-item.active, .dev-sidebar-item.active, .dev-nav-item.active, .ws-item.active, .ms-link.active, .api-nav-link.active');
    if (activeLink) {
      var parent = activeLink.parentElement;
      while (parent && parent !== document.body) {
        if (parent.tagName === 'DETAILS') {
          parent.open = true;
        }
        parent = parent.parentElement;
      }
      // Auto-scroll active item into view inside sidebar
      try {
        activeLink.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch(e) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResponsiveNav);
  } else {
    initResponsiveNav();
  }
`;
}

/**
 * Adds hover '#' copy-link anchor buttons to h2, h3, and h4 headings with IDs.
 */
export function getHeadingAnchorsScript(): string {
  return `
  // --- Heading Copy-Link Anchors ---
  function initHeadingAnchors() {
    var headings = document.querySelectorAll('article h2[id], article h3[id], article h4[id], .prose h2[id], .prose h3[id], .prose h4[id]');
    headings.forEach(function(h) {
      if (h.querySelector('.voludoc-heading-anchor')) return;
      var id = h.getAttribute('id');
      if (!id) return;
      var link = document.createElement('a');
      link.className = 'voludoc-heading-anchor';
      link.href = '#' + id;
      link.setAttribute('aria-label', 'Copy link to section: ' + (h.textContent || id).trim());
      link.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
      link.addEventListener('click', function(e) {
        e.preventDefault();
        try {
          history.replaceState(null, '', '#' + id);
        } catch(err) {}
        var fullUrl = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(fullUrl).then(function() {
            link.setAttribute('data-copied', 'true');
            setTimeout(function() { link.removeAttribute('data-copied'); }, 1600);
          }).catch(function() {});
        }
      });
      h.appendChild(link);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeadingAnchors);
  } else {
    initHeadingAnchors();
  }
`;
}

/**
 * Adds click-to-zoom lightbox viewing for standalone content images.
 */
export function getImageLightboxScript(): string {
  return `
  // --- Image Lightbox ---
  function initImageLightbox() {
    var images = document.querySelectorAll('article img:not([data-no-zoom]), .prose img:not([data-no-zoom])');
    if (!images.length) return;

    var overlay = null;
    var overlayImg = null;
    var overlayCap = null;

    function ensureOverlay() {
      if (overlay) return;
      overlay = document.createElement('div');
      overlay.className = 'voludoc-lightbox-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('hidden', '');

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'voludoc-lightbox-close';
      closeBtn.setAttribute('aria-label', 'Close image preview');
      closeBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

      overlayImg = document.createElement('img');
      overlayImg.className = 'voludoc-lightbox-img';
      overlayImg.setAttribute('data-no-zoom', 'true');

      overlayCap = document.createElement('div');
      overlayCap.className = 'voludoc-lightbox-caption';

      overlay.appendChild(closeBtn);
      overlay.appendChild(overlayImg);
      overlay.appendChild(overlayCap);
      document.body.appendChild(overlay);

      function close() {
        if (!overlay) return;
        overlay.setAttribute('hidden', '');
      }

      closeBtn.addEventListener('click', function(e) { e.stopPropagation(); close(); });
      overlay.addEventListener('click', function(e) {
        if (e.target === overlay) close();
      });
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && overlay && !overlay.hasAttribute('hidden')) close();
      });
    }

    images.forEach(function(img) {
      if (img.closest('a')) return;
      img.addEventListener('click', function() {
        ensureOverlay();
        if (!overlay || !overlayImg || !overlayCap) return;
        overlayImg.src = img.currentSrc || img.src;
        overlayImg.alt = img.alt || '';
        overlayCap.textContent = img.alt || '';
        overlayCap.style.display = img.alt ? 'block' : 'none';
        overlay.removeAttribute('hidden');
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImageLightbox);
  } else {
    initImageLightbox();
  }
`;
}


