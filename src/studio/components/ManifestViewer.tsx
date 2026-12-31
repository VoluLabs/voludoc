import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, Download, FileJson } from 'lucide-react';
import type { ContentManifest } from '../../core/types.js';

interface ManifestViewerProps {
  manifest: ContentManifest | null;
  compilationTimeMs?: number;
}

export const ManifestViewer: React.FC<ManifestViewerProps> = ({
  manifest,
  compilationTimeMs,
}) => {
  const [copied, setCopied] = useState(false);

  if (!manifest) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
        <FileJson className="w-12 h-12 stroke-[1.5] mb-2 opacity-50" />
        <p className="text-sm">Click Compile to generate JSON manifest</p>
      </div>
    );
  }

  const jsonString = JSON.stringify(manifest, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'content-manifest.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-950">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-800 dark:text-slate-200">
            <FileJson className="w-4 h-4 text-amber-500" />
            <span>content-manifest.json</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium">
              {manifest.stats.totalPages} Pages
            </span>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-medium">
              {manifest.stats.totalPosts} Posts
            </span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium">
              {manifest.stats.totalCollections} Collections
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium">
              {manifest.stats.totalSections} Sections
            </span>
            {manifest.stats.totalAssets !== undefined && manifest.stats.totalAssets > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-medium">
                {manifest.stats.totalAssets} Assets
              </span>
            )}
            {manifest.stats.brokenLinks !== undefined && manifest.stats.brokenLinks > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-medium flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-red-500" />
                {manifest.stats.brokenLinks} Broken Link{manifest.stats.brokenLinks > 1 ? 's' : ''}
              </span>
            )}
            {manifest.stats.hiddenPages > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-medium">
                {manifest.stats.hiddenPages} Hidden
              </span>
            )}
            {compilationTimeMs !== undefined && (
              <span className="text-[10px] text-slate-400 font-mono">
                {compilationTimeMs.toFixed(1)}ms
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy JSON'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* Diagnostics Alert Box */}
      {manifest.diagnostics && manifest.diagnostics.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 p-3 px-4 flex flex-col gap-1 text-xs text-amber-800 dark:text-amber-200">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Compiler Diagnostics ({manifest.diagnostics.length})</span>
          </div>
          <div className="space-y-1 mt-1 font-mono text-[11px]">
            {manifest.diagnostics.map((d, i) => (
              <div key={i} className="flex items-start gap-2 bg-amber-100/60 dark:bg-amber-900/30 p-1.5 rounded">
                <span className="uppercase text-[9px] font-bold px-1 py-0.5 rounded bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200">
                  {d.level}
                </span>
                <span>{d.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* JSON Viewer */}
      <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed bg-slate-900 text-slate-200 select-text">
        <pre className="whitespace-pre">{jsonString}</pre>
      </div>
    </div>
  );
};
