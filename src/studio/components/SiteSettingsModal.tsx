import React, { useState } from 'react';
import { Megaphone, Plus, Repeat2, Settings2, Trash2, X } from 'lucide-react';
import type { AnnouncementConfig, SiteConfig } from '../../core/types.js';

export interface SiteSettingsUpdate {
  title: string;
  description: string;
  baseUrl: string;
  siteUrl: string;
  cleanUrls: boolean;
  generateTagPages: boolean;
  generateLlmsTxt: boolean;
  announcement: AnnouncementConfig | null;
  redirects: Record<string, string>;
}

interface SiteSettingsModalProps {
  siteConfig?: SiteConfig;
  onSave: (settings: SiteSettingsUpdate) => void;
  onClose: () => void;
}

export const SiteSettingsModal: React.FC<SiteSettingsModalProps> = ({
  siteConfig,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(siteConfig?.title || '');
  const [description, setDescription] = useState(siteConfig?.description || '');
  const [baseUrl, setBaseUrl] = useState(siteConfig?.baseUrl || '/');
  const [siteUrl, setSiteUrl] = useState(siteConfig?.siteUrl || '');
  const [cleanUrls, setCleanUrls] = useState(Boolean(siteConfig?.cleanUrls));
  const [generateTagPages, setGenerateTagPages] = useState(siteConfig?.generateTagPages !== false);
  const [generateLlmsTxt, setGenerateLlmsTxt] = useState(siteConfig?.generateLlmsTxt !== false);

  const [announcementEnabled, setAnnouncementEnabled] = useState(Boolean(siteConfig?.announcement?.text));
  const [bannerText, setBannerText] = useState(siteConfig?.announcement?.text || '');
  const [bannerLinkText, setBannerLinkText] = useState(siteConfig?.announcement?.linkText || '');
  const [bannerLinkHref, setBannerLinkHref] = useState(siteConfig?.announcement?.linkHref || '');
  const [bannerTone, setBannerTone] = useState<'accent' | 'subtle' | 'warning'>(
    siteConfig?.announcement?.tone || 'accent'
  );
  const [bannerDismissible, setBannerDismissible] = useState(
    siteConfig?.announcement?.dismissible !== false
  );

  const [redirectRows, setRedirectRows] = useState<Array<{ from: string; to: string }>>(() => {
    const entries = siteConfig?.redirects ? Object.entries(siteConfig.redirects) : [];
    return entries.map(([from, to]) => ({ from, to: String(to) }));
  });

  const handleAddRedirect = () => {
    setRedirectRows((prev) => [...prev, { from: '/old-page', to: '/new-page' }]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const redirects: Record<string, string> = {};
    for (const row of redirectRows) {
      const f = row.from.trim();
      const t = row.to.trim();
      if (f && t) redirects[f] = t;
    }

    const announcement: AnnouncementConfig | null =
      announcementEnabled && bannerText.trim()
        ? {
            text: bannerText.trim(),
            ...(bannerLinkText.trim() ? { linkText: bannerLinkText.trim() } : {}),
            ...(bannerLinkHref.trim() ? { linkHref: bannerLinkHref.trim() } : {}),
            tone: bannerTone,
            dismissible: bannerDismissible,
          }
        : null;

    onSave({
      title: title.trim() || 'My Website',
      description: description.trim(),
      baseUrl: baseUrl.trim() || '/',
      siteUrl: siteUrl.trim(),
      cleanUrls,
      generateTagPages,
      generateLlmsTxt,
      announcement,
      redirects,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label="Site settings"
        className="w-full max-w-2xl max-h-[88vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Settings2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Site Settings</h2>
              <p className="text-[11px] text-slate-500">
                Updates config.yaml cleanly while preserving your comments and navigation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close site settings"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* General Identity */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">General</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Site Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="My Documentation"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Public Origin URL (SEO / Sitemap)
                </label>
                <input
                  type="text"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                  placeholder="https://docs.example.com"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Site Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary for search engines and social previews"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Base URL (Subfolder Path)
              </label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="/ or /my-repo/"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Use &ldquo;/&rdquo; for root domains, or &ldquo;/repo-name/&rdquo; when hosting under a GitHub Pages subfolder.
              </p>
            </div>
          </section>

          {/* Publishing Features */}
          <section className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Publishing Output</h3>
            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cleanUrls}
                onChange={(e) => setCleanUrls(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Clean URLs (emit /guide/index.html instead of /guide.html)</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={generateTagPages}
                onChange={(e) => setGenerateTagPages(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Auto-generate /tags/ archive pages</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={generateLlmsTxt}
                onChange={(e) => setGenerateLlmsTxt(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Generate /llms.txt index for AI agents</span>
            </label>
          </section>

          {/* Announcement Banner */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Megaphone className="w-3.5 h-3.5 text-slate-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Announcement Banner
                </h3>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={announcementEnabled}
                  onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Show banner</span>
              </label>
            </div>

            {announcementEnabled && (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Banner Message
                  </label>
                  <input
                    type="text"
                    value={bannerText}
                    onChange={(e) => setBannerText(e.target.value)}
                    placeholder="v2.0 is now live with faster builds and new themes."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Link Label (Optional)
                    </label>
                    <input
                      type="text"
                      value={bannerLinkText}
                      onChange={(e) => setBannerLinkText(e.target.value)}
                      placeholder="Read release notes"
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Link URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={bannerLinkHref}
                      onChange={(e) => setBannerLinkHref(e.target.value)}
                      placeholder="/changelog.html or https://..."
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500">Tone:</span>
                    {(['accent', 'subtle', 'warning'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setBannerTone(t)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer ${
                          bannerTone === t
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bannerDismissible}
                      onChange={(e) => setBannerDismissible(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Dismissible</span>
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Static Redirects */}
          <section className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Repeat2 className="w-3.5 h-3.5 text-slate-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Page Redirects
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddRedirect}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Redirect</span>
              </button>
            </div>

            {redirectRows.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                No redirects configured. Add old paths here (or use <span className="font-mono">redirect_from</span> in page frontmatter) so renamed links never break.
              </p>
            ) : (
              <div className="space-y-2">
                {redirectRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.from}
                      onChange={(e) =>
                        setRedirectRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, from: e.target.value } : r))
                        )
                      }
                      placeholder="/old-path"
                      className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                    <span className="text-xs text-slate-400">&rarr;</span>
                    <input
                      type="text"
                      value={row.to}
                      onChange={(e) =>
                        setRedirectRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, to: e.target.value } : r))
                        )
                      }
                      placeholder="/new-path"
                      className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setRedirectRows((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove redirect"
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/50 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
          >
            Save to config.yaml
          </button>
        </div>
      </form>
    </div>
  );
};
