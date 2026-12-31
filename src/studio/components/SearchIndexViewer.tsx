import React, { useState } from 'react';
import {
  BookOpen,
  Copy,
  Hash,
  Layers,
  Search,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';
import { searchContent } from '../../core/search-index.js';
import type { SearchRecord } from '../../core/types.js';

interface SearchIndexViewerProps {
  searchIndex?: SearchRecord[];
}

export const SearchIndexViewer: React.FC<SearchIndexViewerProps> = ({ searchIndex = [] }) => {
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'tester' | 'records' | 'json'>('tester');
  const [copied, setCopied] = useState(false);

  const searchResults = query.trim() ? searchContent(searchIndex, query) : [];

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(searchIndex, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Collect statistics
  const totalRecords = searchIndex.length;
  const headingRecords = searchIndex.filter((r) => r.heading).length;
  const baseDocRecords = totalRecords - headingRecords;
  const totalTokens = new Set(searchIndex.flatMap((r) => r.tokens || [])).size;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans text-xs">
      {/* Top Header */}
      <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Search Index Explorer & Query Engine</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Tokenized full-text and heading-level search records optimized for Pagefind, FlexSearch, or Lunr
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('tester')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                viewMode === 'tester'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Interactive Query
            </button>
            <button
              type="button"
              onClick={() => setViewMode('records')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                viewMode === 'records'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Record Table ({totalRecords})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('json')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                viewMode === 'json'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              JSON Export
            </button>
          </div>
        </div>

        {/* Index Metrics */}
        <div className="grid grid-cols-4 gap-3 mt-3">
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Total Index Records</div>
            <div className="text-lg font-bold font-mono text-blue-600 dark:text-blue-400 mt-0.5">
              {totalRecords}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Document Roots</div>
            <div className="text-lg font-bold font-mono text-slate-700 dark:text-slate-300 mt-0.5">
              {baseDocRecords}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Heading Anchors (H2-H4)</div>
            <div className="text-lg font-bold font-mono text-slate-700 dark:text-slate-300 mt-0.5">
              {headingRecords}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Distinct Token Lexicon</div>
            <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
              {totalTokens}
            </div>
          </div>
        </div>
      </div>

      {/* View Modes */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* INTERACTIVE TESTER */}
        {viewMode === 'tester' && (
          <div className="space-y-4 max-w-4xl mx-auto">
            {/* Search Input Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type query to test ranking (e.g. 'pipeline', 'cli', 'installation', 'architecture')..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-2.5 text-[11px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Search Suggestions Chips */}
            <div className="flex items-center gap-2 flex-wrap text-[11px]">
              <span className="text-slate-500 font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" /> Try queries:
              </span>
              {['pipeline', 'installation', 'architecture', 'cli', 'tutorial', 'engineering'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuery(q)}
                  className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-900/40 dark:hover:text-blue-300 transition-colors font-mono"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Search Results List */}
            {query.trim() !== '' ? (
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Found {searchResults.length} ranked matches
                </div>

                {searchResults.length === 0 ? (
                  <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500">
                    No matching records found for "{query}".
                  </div>
                ) : (
                  searchResults.map((res, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 transition-colors shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          {/* Breadcrumb Hierarchy */}
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                            {res.record.hierarchy.map((seg, i) => (
                              <React.Fragment key={i}>
                                {i > 0 && <span>/</span>}
                                <span>{seg}</span>
                              </React.Fragment>
                            ))}
                          </div>

                          {/* Record Title & Anchor */}
                          <div className="font-bold text-sm text-slate-900 dark:text-white mt-0.5 flex items-center gap-2">
                            {res.record.heading ? (
                              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                <Hash className="w-3.5 h-3.5" />
                                {res.record.heading}
                              </span>
                            ) : (
                              <span>{res.record.title}</span>
                            )}

                            {res.record.heading && (
                              <span className="text-xs font-normal text-slate-400">
                                in {res.record.title}
                              </span>
                            )}
                          </div>

                          {/* Highlighted Snippet */}
                          {res.snippetHtml && (
                            <div
                              className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed"
                              dangerouslySetInnerHTML={{ __html: res.snippetHtml }}
                            />
                          )}

                          {/* URL & Tags */}
                          <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 font-mono">
                            <span className="text-blue-500 dark:text-blue-400 underline">
                              {res.record.url}
                            </span>
                            {res.record.tags && res.record.tags.length > 0 && (
                              <div className="flex items-center gap-1">
                                <Tag className="w-3 h-3" />
                                {res.record.tags.join(', ')}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Relevance Score Badge */}
                        <div className="text-right shrink-0">
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono text-[10px] font-bold">
                            <Zap className="w-3 h-3 text-amber-500" />
                            Score: {res.score}
                          </div>
                          <div className="text-[9px] text-slate-400 mt-0.5">
                            via {res.matchField}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 space-y-2">
                <Search className="w-8 h-8 text-slate-400 mx-auto" />
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  Ready to test client search ranking
                </div>
                <p className="text-xs max-w-md mx-auto">
                  Type any keyword into the search bar above to preview real-time scoring, prefix matching, and token overlap.
                </p>
              </div>
            )}
          </div>
        )}

        {/* RECORD TABLE */}
        {viewMode === 'records' && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-800/40 text-[10px] uppercase font-bold text-slate-500">
                    <th className="p-3">ID / Anchor</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Title / Heading</th>
                    <th className="p-3">URL</th>
                    <th className="p-3">Tokens</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px]">
                  {searchIndex.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 text-slate-600 dark:text-slate-300 font-semibold truncate max-w-[180px]">
                        {record.id}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            record.heading
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                              : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {record.heading ? 'Heading' : 'Document'}
                        </span>
                      </td>
                      <td className="p-3 font-sans font-medium text-slate-800 dark:text-slate-200">
                        {record.heading ? `${record.title} › ${record.heading}` : record.title}
                      </td>
                      <td className="p-3 text-blue-600 dark:text-blue-400">
                        {record.url}
                      </td>
                      <td className="p-3 text-slate-500 truncate max-w-[200px]">
                        {record.tokens?.slice(0, 6).join(', ')}
                        {record.tokens && record.tokens.length > 6 ? ` (+${record.tokens.length - 6})` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* JSON EXPORT */}
        {viewMode === 'json' && (
          <div className="relative h-full">
            <button
              type="button"
              onClick={handleCopyJson}
              className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono z-10 border border-slate-700 shadow-xs"
            >
              <Copy className="w-3 h-3" />
              <span>{copied ? 'Copied!' : 'Copy JSON'}</span>
            </button>

            <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs overflow-auto h-full border border-slate-800 leading-relaxed whitespace-pre-wrap">
              {JSON.stringify(searchIndex, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
