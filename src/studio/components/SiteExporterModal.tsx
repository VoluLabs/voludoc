import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  FolderArchive,
  Github,
  Globe,
  RefreshCw,
  Settings2,
} from 'lucide-react';
import JSZip from 'jszip';
import saveAs from 'file-saver';
import { generateStaticSite } from '../../generator/site-generator.js';
import { themeRegistry } from '../../generator/theme-registry.js';
import { generateDeployPreset, type DeployProvider } from '../../generator/deploy-presets.js';
import type { CompilationResult } from '../../core/types.js';

interface SiteExporterModalProps {
  compilationResult: CompilationResult;
  sourceFiles?: Record<string, string>;
  onClose: () => void;
}

export const SiteExporterModal: React.FC<SiteExporterModalProps> = ({
  compilationResult,
  sourceFiles,
  onClose,
}) => {
  const manifest = compilationResult.manifest;

  const [selectedTheme, setSelectedTheme] = useState<string>(() => {
    const raw = (manifest.siteConfig?.theme as string | undefined)?.trim();
    if (!raw) return 'portfolio';
    return themeRegistry.get(raw)?.meta.id || 'portfolio';
  });
  const [customDomain, setCustomDomain] = useState<string>('');
  const [baseUrl, setBaseUrl] = useState<string>(() => {
    const rawBase = manifest.baseUrl || manifest.siteConfig?.baseUrl || '';
    return rawBase === '/' ? '' : rawBase;
  });
  const [cleanUrls, setCleanUrls] = useState<boolean>(() => Boolean(manifest.siteConfig?.cleanUrls));
  const [generateTagPages, setGenerateTagPages] = useState<boolean>(
    () => manifest.siteConfig?.generateTagPages !== false
  );
  const [generateLlmsTxt, setGenerateLlmsTxt] = useState<boolean>(
    () => manifest.siteConfig?.generateLlmsTxt !== false
  );
  const [includeWorkflow, setIncludeWorkflow] = useState<boolean>(true);
  const [deployProvider, setDeployProvider] = useState<DeployProvider>('github-pages');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isExportingSource, setIsExportingSource] = useState<boolean>(false);
  const [copiedWorkflow, setCopiedWorkflow] = useState<boolean>(false);
  const [previewTab, setPreviewTab] = useState<'preview' | 'files' | 'workflow'>('preview');

  const themes = themeRegistry.getAll();

  const siteResult = useMemo(() => {
    return generateStaticSite(manifest, {
      theme: selectedTheme,
      cname: customDomain.trim() || undefined,
      baseUrl: baseUrl.trim() || undefined,
      cleanUrls,
      generateTagPages,
      generateLlmsTxt,
    });
  }, [manifest, selectedTheme, customDomain, baseUrl, cleanUrls, generateTagPages, generateLlmsTxt]);

  const deployPreset = useMemo(() => {
    return generateDeployPreset(deployProvider, {
      cleanUrls,
      baseUrl: baseUrl.trim() || undefined,
      customDomain: customDomain.trim() || undefined,
      redirects: manifest.siteConfig?.redirects,
    });
  }, [deployProvider, cleanUrls, baseUrl, customDomain, manifest.siteConfig?.redirects]);

  const primaryDeployFile = deployPreset.files[0];

  const safeTitle = (manifest.title || 'static-site')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');

  const handleDownloadZip = async () => {
    try {
      setIsExporting(true);
      const zip = new JSZip();

      for (const file of siteResult.files) {
        zip.file(file.path, file.content);
      }

      if (includeWorkflow) {
        for (const presetFile of deployPreset.files) {
          zip.file(presetFile.path, presetFile.content);
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `${safeTitle}-html-site.zip`);
    } catch (err) {
      console.error('Failed to create ZIP', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadSourceZip = async () => {
    if (!sourceFiles) return;
    try {
      setIsExportingSource(true);
      const zip = new JSZip();
      for (const [filePath, fileContent] of Object.entries(sourceFiles)) {
        const cleanPath = filePath.replace(/^content\//, '');
        zip.file(cleanPath, String(fileContent));
      }
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `${safeTitle}-markdown-source.zip`);
    } catch (err) {
      console.error('Failed to create source ZIP', err);
    } finally {
      setIsExportingSource(false);
    }
  };

  const handleCopyWorkflow = () => {
    if (!primaryDeployFile) return;
    navigator.clipboard.writeText(primaryDeployFile.content);
    setCopiedWorkflow(true);
    setTimeout(() => setCopiedWorkflow(false), 2000);
  };

  const activeIndexHtml =
    (siteResult.files.find((f) => f.path === 'index.html')?.content as string) || '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Export & Publish Static Website
              </h2>
              <p className="text-xs text-slate-500">
                Bundle compiled HTML, CSS, search index, tag archives, and CI/CD workflow into a ready-to-host ZIP.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Modal Body: Split Controls & Live Preview */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Settings Sidebar */}
          <div className="w-80 border-r border-slate-200 dark:border-slate-800 p-5 overflow-y-auto space-y-5 bg-slate-50/30 dark:bg-slate-900/30 shrink-0">
            {/* Theme Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Website Theme
              </label>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {themes.map((theme) => {
                  const isSelected = selectedTheme === theme.meta.id;
                  return (
                    <button
                      key={theme.meta.id}
                      type="button"
                      onClick={() => setSelectedTheme(theme.meta.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-xs mb-0.5">
                        <span>{theme.meta.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                        {theme.meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Deployment & Output Options */}
            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Publishing Settings
              </label>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Custom Domain (Optional CNAME)
                </label>
                <input
                  type="text"
                  placeholder="e.g. docs.mybrand.com"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Base URL (Subfolder path, e.g. /my-repo/)
                </label>
                <input
                  type="text"
                  placeholder="Leave blank for root domain (/)"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={cleanUrls}
                    onChange={(e) => setCleanUrls(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Clean URLs (/guide/ instead of /guide.html)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={generateTagPages}
                    onChange={(e) => setGenerateTagPages(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Auto-generate /tags/ archive pages</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={generateLlmsTxt}
                    onChange={(e) => setGenerateLlmsTxt(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Include llms.txt index for AI agents</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeWorkflow}
                    onChange={(e) => setIncludeWorkflow(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Include {deployPreset.label} deploy config</span>
                </label>
              </div>
            </div>

            {/* Generated Metrics */}
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs space-y-1 text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>HTML Pages:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{siteResult.stats.totalPages}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Output Files:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{siteResult.stats.totalFiles}</span>
              </div>
            </div>
          </div>

          {/* Right Preview Section */}
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950">
            {/* Tab Header */}
            <div className="px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewTab('preview')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    previewTab === 'preview'
                      ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Live HTML Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('files')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    previewTab === 'files'
                      ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Generated Files ({siteResult.files.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('workflow')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    previewTab === 'workflow'
                      ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Deploy Presets
                </button>
              </div>

              <div className="text-[11px] text-slate-500">
                Theme: <span className="font-semibold text-slate-700 dark:text-slate-300">{siteResult.stats.themeUsed}</span>
              </div>
            </div>

            {/* Tab Body */}
            <div className="flex-1 overflow-hidden p-4">
              {previewTab === 'preview' && (
                <div className="w-full h-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-white">
                  <iframe
                    title="Live Static Site Preview"
                    srcDoc={activeIndexHtml}
                    className="w-full h-full border-none"
                    sandbox="allow-scripts allow-same-origin"
                  />
                </div>
              )}

              {previewTab === 'files' && (
                <div className="w-full h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 overflow-y-auto">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Output Files ready for ZIP export
                  </h4>
                  <div className="space-y-1.5">
                    {siteResult.files.map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 font-mono text-xs"
                      >
                        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                          {file.path.endsWith('.html') ? (
                            <FileCode2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span>{file.path}</span>
                        </div>
                        <span className="text-[10px] text-slate-400">{file.mimeType}</span>
                      </div>
                    ))}
                    {includeWorkflow &&
                      deployPreset.files.map((presetFile) => (
                        <div
                          key={presetFile.path}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/60 font-mono text-xs text-blue-700 dark:text-blue-300"
                        >
                          <div className="flex items-center gap-2">
                            <Settings2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{presetFile.path}</span>
                          </div>
                          <span className="text-[10px]">{deployPreset.label}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {previewTab === 'workflow' && (
                <div className="w-full h-full flex flex-col gap-3">
                  {/* Provider Segmented Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      {(
                        [
                          { id: 'github-pages', label: 'GitHub Pages' },
                          { id: 'cloudflare', label: 'Cloudflare Pages' },
                          { id: 'netlify', label: 'Netlify' },
                          { id: 'vercel', label: 'Vercel' },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setDeployProvider(p.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            deployProvider === p.id
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-500">{deployPreset.description}</span>
                  </div>

                  {/* Config Code Block */}
                  <div className="flex-1 min-h-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 p-4 overflow-y-auto flex flex-col">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-400 font-mono">{primaryDeployFile?.path}</span>
                      <button
                        type="button"
                        onClick={handleCopyWorkflow}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                      >
                        {copiedWorkflow ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Config</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="flex-1 font-mono text-xs text-emerald-400 overflow-x-auto whitespace-pre leading-relaxed">
                      {primaryDeployFile?.content}
                    </pre>
                  </div>

                  {/* Quick Steps */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    <div className="font-semibold text-slate-800 dark:text-slate-100 mb-1.5">
                      Quick Setup ({deployPreset.label})
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-[11px]">
                      {deployPreset.quickSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Github className="w-4 h-4" />
            <span>Host the static ZIP anywhere, or download your Markdown source to build via CLI.</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Close
            </button>

            {sourceFiles && (
              <button
                type="button"
                onClick={handleDownloadSourceZip}
                disabled={isExportingSource}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isExportingSource ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FolderArchive className="w-3.5 h-3.5" />
                )}
                <span>Download Source (ZIP)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isExporting}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50"
            >
              {isExporting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download Static Site (ZIP)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
