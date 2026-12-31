import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ExternalLink,
  Globe,
  Laptop,
  Maximize2,
  Minimize2,
  Moon,
  Palette,
  RefreshCw,
  Smartphone,
  Sun,
  Tablet,
} from 'lucide-react';
import type { ContentManifest } from '../../core/types.js';
import { generateStaticSite } from '../../generator/site-generator.js';
import { themeRegistry } from '../../generator/theme-registry.js';
import type { GeneratedSiteFile } from '../../generator/types.js';

interface LiveDocPreviewProps {
  manifest: ContentManifest;
  activeFile?: string;
  onNavigate?: (path: string) => void;
  onApplyTheme?: (themeId: string) => void;
}

type DeviceMode = 'desktop' | 'tablet' | 'mobile';

const THEME_SWATCHES: Record<string, { bg: string; accent: string; group: string }> = {
  docs: { bg: '#f8fafc', accent: '#0284c7', group: 'Documentation' },
  hyperbook: { bg: '#f8fafc', accent: '#6366f1', group: 'Documentation' },
  developer: { bg: '#fafafa', accent: '#2563eb', group: 'Documentation' },
  'api-console': { bg: '#0f172a', accent: '#38bdf8', group: 'Documentation' },
  workspace: { bg: '#f7f6f3', accent: '#2383e2', group: 'Knowledge & Minimal' },
  'minimal-stream': { bg: '#ffffff', accent: '#10b981', group: 'Knowledge & Minimal' },
  portfolio: { bg: '#f8fafc', accent: '#2563eb', group: 'Portfolio & Publishing' },
  landing: { bg: '#ffffff', accent: '#0f766e', group: 'Portfolio & Publishing' },
  magazine: { bg: '#fafaf9', accent: '#b45309', group: 'Portfolio & Publishing' },
  changelog: { bg: '#ffffff', accent: '#4f46e5', group: 'Portfolio & Publishing' },
};

function resolveStudioThemeId(rawTheme?: string): string {
  if (!rawTheme) return 'portfolio';
  const trimmed = rawTheme.trim();
  const resolved = themeRegistry.get(trimmed);
  if (resolved) return resolved.meta.id;
  return trimmed;
}

function normalizeRouteSlug(rawPath: string): string {
  let clean = (rawPath || '').trim().replace(/^\/+|\/+$/g, '');
  clean = clean.replace(/\/index\.html$/i, '').replace(/\.html$/i, '');
  if (clean === 'index') return '';
  return clean;
}

function findMatchingHtmlFile(files: GeneratedSiteFile[], routeSlug: string): GeneratedSiteFile | undefined {
  const clean = normalizeRouteSlug(routeSlug);
  const htmlFiles = files.filter((f) => f.path.endsWith('.html'));
  if (!clean) {
    return htmlFiles.find((f) => f.path === 'index.html') || htmlFiles[0];
  }
  return (
    htmlFiles.find((f) => f.path === `${clean}.html`) ||
    htmlFiles.find((f) => f.path === `${clean}/index.html`) ||
    htmlFiles.find((f) => normalizeRouteSlug(f.path) === clean) ||
    htmlFiles.find((f) => f.path === 'index.html') ||
    htmlFiles[0]
  );
}

export const LiveDocPreview: React.FC<LiveDocPreviewProps> = ({
  manifest,
  activeFile,
  onNavigate,
  onApplyTheme,
}) => {
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('desktop');
  const configThemeId = resolveStudioThemeId(manifest.siteConfig?.theme as string | undefined);
  const [selectedThemeId, setSelectedThemeId] = useState<string>(() => configThemeId);
  const [selectedPageSlug, setSelectedPageSlug] = useState<string>('');
  const [previewMode, setPreviewMode] = useState<'iframe' | 'source'>('iframe');
  const [keyCounter, setKeyCounter] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isThemePickerOpen, setIsThemePickerOpen] = useState<boolean>(false);
  const [appliedFlash, setAppliedFlash] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('voludoc_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const themePickerRef = useRef<HTMLDivElement>(null);

  // Close theme picker popover on outside click or Escape
  useEffect(() => {
    if (!isThemePickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (themePickerRef.current && !themePickerRef.current.contains(e.target as Node)) {
        setIsThemePickerOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsThemePickerOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isThemePickerOpen]);

  const toggleIframeTheme = () => {
    const nextDark = !isDarkMode;
    setIsDarkMode(nextDark);
    const themeStr = nextDark ? 'dark' : 'light';
    try {
      localStorage.setItem('voludoc_theme', themeStr);
    } catch {}

    const iframe = iframeRef.current;
    if (!iframe) return;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) return;
    iframeDoc.documentElement.setAttribute('data-theme', themeStr);
    if (iframeDoc.body) iframeDoc.body.setAttribute('data-theme', themeStr);

    const sunSvg =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
    const moonSvg =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>';

    iframeDoc.querySelectorAll('[data-theme-toggle], #theme-toggle-btn, .voludoc-theme-toggle-btn, .theme-btn').forEach((btn) => {
      btn.setAttribute('title', nextDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('aria-label', nextDark ? 'Switch to light mode' : 'Switch to dark mode');
      const icon = btn.querySelector('.theme-toggle-icon');
      if (icon) {
        icon.innerHTML = nextDark ? sunSvg : moonSvg;
      } else {
        btn.innerHTML = `<span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">${nextDark ? sunSvg : moonSvg}</span>`;
      }
    });

    try {
      iframe.contentWindow?.dispatchEvent(new CustomEvent('themechange', { detail: { theme: themeStr } }));
    } catch {}
  };

  // Sync selected page with activeFile if it changes in editor
  useEffect(() => {
    if (activeFile) {
      const match = manifest.content.find(
        (c) => c.relativePath === activeFile || `content/${c.relativePath}` === activeFile
      );
      if (match) {
        setSelectedPageSlug(match.slug === 'index' ? '' : match.slug);
      }
    }
  }, [activeFile, manifest.content]);

  // Keep theme in sync if manifest siteConfig changes
  useEffect(() => {
    if (manifest.siteConfig?.theme) {
      setSelectedThemeId(resolveStudioThemeId(manifest.siteConfig.theme as string));
    }
  }, [manifest.siteConfig?.theme]);

  const isCleanUrls = Boolean(manifest.siteConfig?.cleanUrls);

  // Generate real static website files in-memory from compiled manifest
  const siteResult = useMemo(() => {
    return generateStaticSite(manifest, {
      theme: selectedThemeId,
      baseUrl: '',
      cleanUrls: isCleanUrls,
    });
  }, [manifest, selectedThemeId, isCleanUrls]);

  // All browsable HTML routes (content pages + auto-generated /tags/ archives)
  const routeOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: { slug: string; label: string; displayPath: string }[] = [];

    for (const page of manifest.content) {
      if (page.hidden || page.slug === '404') continue;
      const slugValue = page.slug === 'index' ? '' : page.slug;
      if (seen.has(slugValue)) continue;
      seen.add(slugValue);
      const displayPath = isCleanUrls
        ? (slugValue ? `${slugValue}/` : '')
        : (slugValue ? `${slugValue}.html` : 'index.html');
      options.push({
        slug: slugValue,
        label: page.title || page.id,
        displayPath,
      });
    }

    // Also include auto-generated /tags/ archive HTML pages
    for (const file of siteResult.files) {
      if (!file.path.endsWith('.html')) continue;
      if (file.path === '404.html') continue;
      const slugValue = normalizeRouteSlug(file.path);
      if (seen.has(slugValue)) continue;
      seen.add(slugValue);
      const displayPath = isCleanUrls ? `${slugValue}/` : file.path;
      const niceLabel = slugValue === 'tags'
        ? 'Tags Index'
        : slugValue.startsWith('tags/')
        ? `Tag: #${slugValue.slice(5)}`
        : slugValue;
      options.push({
        slug: slugValue,
        label: niceLabel,
        displayPath,
      });
    }

    return options;
  }, [manifest.content, siteResult.files, isCleanUrls]);

  // Find the active HTML file to display based on selected page slug (supports both cleanUrls & .html)
  const activeHtmlFile = useMemo(() => {
    return findMatchingHtmlFile(siteResult.files, selectedPageSlug);
  }, [siteResult.files, selectedPageSlug]);

  const rawActiveHtml = typeof activeHtmlFile?.content === 'string' ? activeHtmlFile.content : '';

  // Inline in-memory image assets (dragged/pasted/local folder data URLs & SVGs) so srcDoc iframe renders them immediately
  const activeHtmlString = useMemo(() => {
    if (!rawActiveHtml || !manifest.assets || manifest.assets.length === 0) return rawActiveHtml;
    const assetDataMap = new Map<string, string>();
    for (const asset of manifest.assets) {
      if (typeof asset.rawContent !== 'string') continue;
      const key = asset.relativePath.replace(/^\/+/, '');
      if (asset.rawContent.startsWith('data:image/')) {
        assetDataMap.set(key, asset.rawContent);
      } else if (asset.extension === '.svg') {
        assetDataMap.set(key, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(asset.rawContent)}`);
      }
    }
    if (assetDataMap.size === 0) return rawActiveHtml;
    return rawActiveHtml.replace(/(<img\b[^>]*?\bsrc=["'])([^"']+)(["'])/gi, (full, prefix, srcVal, suffix) => {
      if (/^(https?:|data:|blob:)/i.test(srcVal)) return full;
      const cleaned = srcVal.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
      const matched = assetDataMap.get(cleaned);
      return matched ? `${prefix}${matched}${suffix}` : full;
    });
  }, [rawActiveHtml, manifest.assets]);

  // Intercept in-iframe link clicks to simulate true multi-page SPA navigation (supports cleanUrls & /tags/)
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!iframeDoc) return;

        // Keep dark/light mode synced across token & page re-renders
        iframeDoc.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');

        const anchors = iframeDoc.querySelectorAll('a');
        anchors.forEach((a) => {
          a.addEventListener('click', (e) => {
            const href = a.getAttribute('href');
            if (!href) return;

            if (href.startsWith('#')) {
              const elId = href.slice(1);
              const targetEl = iframeDoc.getElementById(elId);
              if (targetEl) {
                targetEl.scrollIntoView({ behavior: 'smooth' });
              }
              return;
            }

            if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) {
              return;
            }

            e.preventDefault();
            const [pathPart, hashPart] = href.split('#');
            const cleanSlug = normalizeRouteSlug(pathPart || '');
            setSelectedPageSlug(cleanSlug);

            const matchDoc = manifest.content.find(
              (c) => normalizeRouteSlug(c.slug) === cleanSlug || (cleanSlug === '' && c.slug === 'index')
            );
            if (matchDoc && onNavigate) {
              onNavigate(`content/${matchDoc.relativePath}`);
            }

            if (hashPart) {
              setTimeout(() => {
                const targetDoc = iframe.contentDocument || iframe.contentWindow?.document;
                const targetEl = targetDoc?.getElementById(hashPart);
                if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
              }, 120);
            }
          });
        });
      } catch (err) {
        console.warn('Iframe load listener attached with limited cross-origin access', err);
      }
    };

    iframe.addEventListener('load', handleLoad);
    return () => {
      iframe.removeEventListener('load', handleLoad);
    };
  }, [activeHtmlString, manifest.content, onNavigate]);

  const handleRefresh = () => {
    setKeyCounter((prev) => prev + 1);
  };

  const handleOpenInNewTab = () => {
    if (!activeHtmlString) return;
    const blob = new Blob([activeHtmlString], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const handleApplyThemeToConfig = () => {
    if (!onApplyTheme) return;
    onApplyTheme(selectedThemeId);
    setAppliedFlash(true);
    setTimeout(() => setAppliedFlash(false), 2000);
  };

  const availableThemes = themeRegistry.getAll();
  const activeThemeMeta = availableThemes.find((t) => t.meta.id === selectedThemeId)?.meta;
  const activeSwatch = THEME_SWATCHES[selectedThemeId] || { bg: '#f8fafc', accent: '#3b82f6', group: 'Custom' };

  const groupedThemes = useMemo(() => {
    const groups: Record<string, typeof availableThemes> = {};
    for (const th of availableThemes) {
      const groupName = THEME_SWATCHES[th.meta.id]?.group || 'Other Themes';
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(th);
    }
    return Object.entries(groups);
  }, [availableThemes]);

  return (
    <div
      ref={containerRef}
      className={`flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden ${
        isFullscreen ? 'fixed inset-0 z-50' : 'relative'
      }`}
    >
      {/* Top Interactive Browser Toolbar */}
      <div className="h-11 shrink-0 bg-slate-950 border-b border-slate-800 px-3 flex items-center justify-between gap-2">
        {/* Left: Refresh + URL Bar */}
        <div className="flex items-center gap-2 flex-1 max-w-md min-w-0">
          <button
            type="button"
            onClick={handleRefresh}
            title="Reload live page"
            className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <div className="flex-1 flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-300 font-mono min-w-0 shadow-inner">
            <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-slate-500 select-none shrink-0">/</span>
            <select
              value={selectedPageSlug}
              onChange={(e) => {
                setSelectedPageSlug(e.target.value);
                const matchDoc = manifest.content.find(
                  (c) => normalizeRouteSlug(c.slug) === e.target.value
                );
                if (matchDoc && onNavigate) {
                  onNavigate(`content/${matchDoc.relativePath}`);
                }
              }}
              aria-label="Preview route"
              className="bg-transparent text-emerald-400 font-semibold focus:outline-none cursor-pointer truncate w-full"
            >
              {routeOptions.map((opt) => (
                <option key={opt.slug || '__root__'} value={opt.slug} className="bg-slate-900 text-slate-200">
                  {opt.displayPath || 'index.html'} — {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center: Device Screen Switcher */}
        <div className="flex items-center gap-0.5 bg-slate-900 border border-slate-800 p-0.5 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setDeviceMode('desktop')}
            title="Desktop view"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              deviceMode === 'desktop' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeviceMode('tablet')}
            title="Tablet view (768px)"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              deviceMode === 'tablet' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeviceMode('mobile')}
            title="Mobile view (375px)"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              deviceMode === 'mobile' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Visual Theme Picker, HTML Toggle, Dark Mode, New Tab, Fullscreen */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Visual Theme Picker Popover */}
          <div ref={themePickerRef} className="relative">
            <button
              type="button"
              onClick={() => setIsThemePickerOpen((v) => !v)}
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
              aria-expanded={isThemePickerOpen}
              aria-haspopup="listbox"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/25"
                style={{ backgroundColor: activeSwatch.accent }}
              />
              <span className="max-w-[130px] truncate">{activeThemeMeta?.name || selectedThemeId}</span>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            {isThemePickerOpen && (
              <div
                role="listbox"
                className="absolute right-0 mt-1.5 w-80 max-h-[70vh] overflow-y-auto rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-2 z-50"
              >
                <div className="px-2 py-1.5 flex items-center justify-between border-b border-slate-800 mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-blue-400" />
                    Choose Theme
                  </span>
                  <span className="text-[10px] text-slate-500">{availableThemes.length} themes</span>
                </div>

                <div className="space-y-3">
                  {groupedThemes.map(([groupName, groupItems]) => (
                    <div key={groupName}>
                      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {groupName}
                      </div>
                      <div className="space-y-1">
                        {groupItems.map((th) => {
                          const isSelected = th.meta.id === selectedThemeId;
                          const sw = THEME_SWATCHES[th.meta.id] || { bg: '#ffffff', accent: '#3b82f6' };
                          return (
                            <button
                              key={th.meta.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedThemeId(th.meta.id);
                                setIsThemePickerOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded-lg flex items-start gap-2.5 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-blue-600/20 border border-blue-500/50 text-white'
                                  : 'hover:bg-slate-800/80 border border-transparent text-slate-200'
                              }`}
                            >
                              <span
                                className="mt-0.5 w-5 h-5 rounded-md border border-slate-600 shrink-0 flex items-center justify-center overflow-hidden"
                                style={{ backgroundColor: sw.bg }}
                              >
                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sw.accent }} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold truncate">{th.meta.name}</span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                                </div>
                                <p className="text-[11px] text-slate-400 line-clamp-2 leading-snug mt-0.5">
                                  {th.meta.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {onApplyTheme && selectedThemeId !== configThemeId && (
                  <div className="mt-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        handleApplyThemeToConfig();
                        setIsThemePickerOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {appliedFlash ? <Check className="w-3.5 h-3.5" /> : null}
                      <span>{appliedFlash ? 'Saved to config.yaml' : `Use "${activeThemeMeta?.name || selectedThemeId}" in config.yaml`}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mode Switch: Iframe vs Raw HTML */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setPreviewMode('iframe')}
              title="Live Rendered Preview"
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                previewMode === 'iframe' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('source')}
              title="View Generated HTML source"
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                previewMode === 'source' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              HTML
            </button>
          </div>

          {/* Dark / Light Mode Toggle Button */}
          <button
            type="button"
            onClick={toggleIframeTheme}
            title={isDarkMode ? 'Switch preview to Light mode' : 'Switch preview to Dark mode'}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-slate-300" />}
          </button>

          {/* Pop out into new tab */}
          <button
            type="button"
            onClick={handleOpenInNewTab}
            title="Open generated HTML page in new tab"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Preview Stage */}
      <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center p-3 relative">
        {previewMode === 'iframe' ? (
          <div
            className={`h-full transition-all duration-200 shadow-2xl rounded-xl overflow-hidden border border-slate-800 flex flex-col bg-white ${
              deviceMode === 'desktop'
                ? 'w-full'
                : deviceMode === 'tablet'
                ? 'w-[768px]'
                : 'w-[375px]'
            }`}
          >
            {activeHtmlString ? (
              <iframe
                key={`${keyCounter}-${selectedThemeId}-${selectedPageSlug}`}
                ref={iframeRef}
                title="Generated Static HTML Website"
                srcDoc={activeHtmlString}
                className="w-full h-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8 text-center bg-slate-900">
                <AlertCircle className="w-8 h-8 text-amber-400 mb-2" />
                <p className="text-sm font-semibold">No HTML generated for this route.</p>
                <p className="text-xs text-slate-500 mt-1">Make sure you have Markdown content or index.md.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full bg-slate-950 rounded-xl border border-slate-800 flex flex-col overflow-hidden">
            <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono">{activeHtmlFile?.path || 'index.html'}</span>
              <span className="text-[11px] text-emerald-400 font-mono">
                {activeHtmlString.length.toLocaleString()} characters
              </span>
            </div>
            <pre className="flex-1 p-4 overflow-auto font-mono text-xs text-slate-300 leading-relaxed whitespace-pre-wrap select-all">
              {activeHtmlString}
            </pre>
          </div>
        )}
      </div>

      {/* Bottom Status Bar */}
      <div className="h-7 shrink-0 bg-slate-950 border-t border-slate-800 px-3 flex items-center justify-between text-[11px] text-slate-500">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">
            {siteResult.files.length} generated files
          </span>
          <span aria-hidden="true">·</span>
          <span>{routeOptions.length} routes</span>
          {isCleanUrls && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400">cleanUrls</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono">
          <span>{selectedThemeId}</span>
          <span aria-hidden="true">·</span>
          <span>{deviceMode}</span>
        </div>
      </div>
    </div>
  );
};
