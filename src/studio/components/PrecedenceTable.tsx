import React, { useState } from 'react';
import {
  Calendar,
  Check,
  EyeOff,
  FileCode,
  Filter,
  Layers,
  Search,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import type { ContentManifest, ResolvedCollection, ResolvedContent, ResolvedPost } from '../../core/types.js';

interface PrecedenceTableProps {
  resolvedContent?: ResolvedContent[];
  manifest?: ContentManifest | null;
}

export const PrecedenceTable: React.FC<PrecedenceTableProps> = ({
  resolvedContent,
  manifest,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKind, setFilterKind] = useState<string>('all');

  const contentItems: ResolvedContent[] = resolvedContent || manifest?.content || [];

  const filtered = contentItems.filter((item) => {
    const title = item.title || '';
    const relativePath = item.relativePath || '';
    const id = item.id || '';
    const slug = item.slug || '';
    const term = searchTerm.toLowerCase();

    const matchesSearch =
      title.toLowerCase().includes(term) ||
      relativePath.toLowerCase().includes(term) ||
      id.toLowerCase().includes(term) ||
      slug.toLowerCase().includes(term);

    if (!matchesSearch) return false;

    if (filterKind === 'all') return true;
    if (filterKind === 'page') return item.kind === 'page';
    if (filterKind === 'post') return item.kind === 'post';
    if (filterKind === 'collection') return item.kind === 'collection';
    if (filterKind === 'hidden') return item.hidden;

    return true;
  });

  const renderKindBadge = (kind: string) => {
    if (kind === 'post') {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300">
          Post
        </span>
      );
    }
    if (kind === 'collection') {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300">
          Collection
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300">
        Page
      </span>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-950 overflow-hidden">
      {/* Explanation Banner */}
      <div className="p-3 bg-gradient-to-r from-blue-50/60 to-purple-50/60 dark:from-slate-900 dark:to-slate-850 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div className="text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold">Architectural Policy:</span>{' '}
            <span className="font-mono text-blue-700 dark:text-blue-300 font-medium">Markdown Frontmatter</span>{' '}
            defines content semantics (kind, taxonomies, queries) &gt;{' '}
            <span className="font-mono text-slate-600 dark:text-slate-400 font-medium">Filesystem defaults</span>.
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 text-[10px]">
          <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-medium">Page</span>
          <span className="px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-medium">Post</span>
          <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium">Collection</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search canonical content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={filterKind}
            onChange={(e) => setFilterKind(e.target.value)}
            className="px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <option value="all">All Content ({contentItems.length})</option>
            <option value="page">Pages Only</option>
            <option value="post">Posts Only</option>
            <option value="collection">Collections Only</option>
            <option value="hidden">Hidden Content</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-850 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <th className="py-2.5 px-3">Canonical ID</th>
              <th className="py-2.5 px-3">Kind</th>
              <th className="py-2.5 px-3">Title</th>
              <th className="py-2.5 px-3">Semantics & Taxonomies</th>
              <th className="py-2.5 px-3">Resolved Slug</th>
              <th className="py-2.5 px-3">Order</th>
              <th className="py-2.5 px-3 text-center">Hidden</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-400">
                  No matching resolved content items found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const isPost = item.kind === 'post';
                const isCollection = item.kind === 'collection';
                const post = isPost ? (item as ResolvedPost) : null;
                const collection = isCollection ? (item as ResolvedCollection) : null;

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
                      {item.id}
                    </td>
                    <td className="py-2.5 px-3">
                      {renderKindBadge(item.kind)}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-100">
                      <div>{item.title}</div>
                      {item.description && (
                        <div className="text-[10px] text-slate-400 truncate max-w-xs">{item.description}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[11px]">
                      {isPost && post && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {post.publishedAt && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                              <Calendar className="w-2.5 h-2.5" />
                              {post.publishedAt}
                            </span>
                          )}
                          {post.categories?.map((cat) => (
                            <span key={cat} className="text-[10px] px-1 py-0.2 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                              {cat}
                            </span>
                          ))}
                          {post.tags?.map((t) => (
                            <span key={t} className="text-[10px] px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}

                      {isCollection && collection && (
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400">
                            {collection.items.length} matching items ({collection.items.join(', ') || 'none'})
                          </span>
                          {collection.query?.filter && (
                            <span className="text-[9px] text-slate-400">
                              filter: {JSON.stringify(collection.query.filter)}
                            </span>
                          )}
                        </div>
                      )}

                      {!isPost && !isCollection && (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                      {item.slug ? `/${item.slug}` : '/'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {item.order !== undefined ? (
                        <span>{item.order}</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {item.hidden ? (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-semibold">
                          <EyeOff className="w-3 h-3" /> Yes
                        </span>
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600 font-mono text-[10px]">No</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
