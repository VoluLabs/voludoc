import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Copy,
  FileCode,
  FileText,
  Filter,
  Terminal,
} from 'lucide-react';
import {
  formatDiagnosticsGitHub,
  formatDiagnosticsJson,
  formatDiagnosticsTerminal,
  summarizeDiagnostics,
} from '../../core/diagnostics-reporter.js';
import type { Diagnostic } from '../../core/types.js';

interface DiagnosticsViewerProps {
  diagnostics?: Diagnostic[];
  onSelectFile?: (sourcePath: string, line?: number) => void;
}

export const DiagnosticsViewer: React.FC<DiagnosticsViewerProps> = ({
  diagnostics = [],
  onSelectFile,
}) => {
  const [filterLevel, setFilterLevel] = useState<'all' | 'error' | 'warning'>('all');
  const [selectedRule, setSelectedRule] = useState<string>('all');
  const [formatView, setFormatView] = useState<'cards' | 'terminal' | 'github' | 'json'>('cards');
  const [copied, setCopied] = useState(false);

  const summary = summarizeDiagnostics(diagnostics);

  const filteredDiagnostics = diagnostics.filter((diag) => {
    if (filterLevel !== 'all' && diag.level !== filterLevel) return false;
    if (selectedRule !== 'all' && diag.rule !== selectedRule) return false;
    return true;
  });

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getExportText = () => {
    switch (formatView) {
      case 'terminal':
        return formatDiagnosticsTerminal(diagnostics, { colors: false });
      case 'github':
        return formatDiagnosticsGitHub(diagnostics);
      case 'json':
        return formatDiagnosticsJson(diagnostics);
      default:
        return '';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans text-xs">
      {/* Top Header & Summary Stats */}
      <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <span>Quality Diagnostics & Link Audit</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {diagnostics.length} total
              </span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Continuous validation for link integrity, media assets, slug uniqueness, and markdown structure
            </p>
          </div>

          {/* View Format Selector */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setFormatView('cards')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                formatView === 'cards'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Audits
            </button>
            <button
              type="button"
              onClick={() => setFormatView('terminal')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                formatView === 'terminal'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Terminal
            </button>
            <button
              type="button"
              onClick={() => setFormatView('github')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                formatView === 'github'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              GitHub CI
            </button>
            <button
              type="button"
              onClick={() => setFormatView('json')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                formatView === 'json'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              JSON
            </button>
          </div>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-4 gap-3 mt-3">
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Errors</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${summary.errors > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
              {summary.errors}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Warnings</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${summary.warnings > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-700 dark:text-slate-300'}`}>
              {summary.warnings}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Affected Files</div>
            <div className="text-lg font-bold font-mono text-slate-700 dark:text-slate-300 mt-0.5">
              {Object.keys(summary.byFile).length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Build Status</div>
            <div className="flex items-center gap-1 mt-0.5">
              {summary.errors === 0 ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> Passing
                </span>
              ) : (
                <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Failing (Strict)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Filters (When Cards View is selected) */}
        {formatView === 'cards' && (
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                <Filter className="w-3 h-3" /> Severity:
              </span>
              {(['all', 'error', 'warning'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setFilterLevel(lvl)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                    filterLevel === lvl
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {lvl.toUpperCase()}
                </button>
              ))}
            </div>

            {Object.keys(summary.rules).length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500 font-medium">Rule:</span>
                <select
                  value={selectedRule}
                  onChange={(e) => setSelectedRule(e.target.value)}
                  className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded text-[11px] font-mono border-none"
                >
                  <option value="all">All Rules ({diagnostics.length})</option>
                  {Object.entries(summary.rules).map(([rule, count]) => (
                    <option key={rule} value={rule}>
                      {rule} ({count})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4">
        {formatView === 'cards' && (
          <div className="space-y-3">
            {filteredDiagnostics.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No issues found
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  All internal links, asset references, permalinks, and metadata schemas passed validation.
                </p>
              </div>
            ) : (
              filteredDiagnostics.map((diag, idx) => {
                const isError = diag.level === 'error';
                return (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-lg border bg-white dark:bg-slate-900 transition-shadow ${
                      isError
                        ? 'border-rose-200 dark:border-rose-900/60'
                        : 'border-amber-200 dark:border-amber-900/60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-1.5 rounded-md shrink-0 mt-0.5 ${
                          isError
                            ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400'
                            : 'bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {isError ? (
                          <AlertCircle className="w-4 h-4" />
                        ) : (
                          <AlertTriangle className="w-4 h-4" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              isError
                                ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {diag.level}
                          </span>

                          {diag.rule && (
                            <span className="font-mono text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                              {diag.rule}
                            </span>
                          )}
                        </div>

                        <div className="font-semibold text-slate-900 dark:text-slate-100 mt-1 leading-snug">
                          {diag.message}
                        </div>

                        {diag.sourcePath && (
                          <div className="flex items-center gap-2 mt-1.5 text-[11px] font-mono">
                            {onSelectFile ? (
                              <button
                                type="button"
                                onClick={() => onSelectFile(diag.sourcePath!, diag.line)}
                                className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                                title="Open file in editor"
                              >
                                <FileCode className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {diag.sourcePath}
                                  {diag.line ? `:${diag.line}` : ''}
                                </span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-slate-500">
                                <FileCode className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>
                                  {diag.sourcePath}
                                  {diag.line ? `:${diag.line}` : ''}
                                </span>
                              </span>
                            )}
                          </div>
                        )}

                        {diag.suggestion && (
                          <div className="mt-2 p-2 rounded bg-blue-50/80 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
                            <span className="font-semibold">Suggestion: </span>
                            {diag.suggestion}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {(formatView === 'terminal' || formatView === 'github' || formatView === 'json') && (
          <div className="relative h-full">
            <button
              type="button"
              onClick={() => handleCopy(getExportText())}
              className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono z-10 border border-slate-700 shadow-xs"
            >
              <Copy className="w-3 h-3" />
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>

            <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs overflow-auto h-full border border-slate-800 leading-relaxed whitespace-pre-wrap">
              {getExportText()}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
