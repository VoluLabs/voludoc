import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileCode, FileText, Hash, Search, X } from 'lucide-react';
import { isMarkdownFile } from '../../utils/paths.js';

export interface QuickOpenItem {
  id: string;
  kind: 'file' | 'heading';
  filePath: string;
  label: string;
  subtitle: string;
  line?: number;
}

interface QuickOpenModalProps {
  files: Record<string, string>;
  onSelect: (filePath: string, line?: number) => void;
  onClose: () => void;
}

export const QuickOpenModal: React.FC<QuickOpenModalProps> = ({
  files,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const allItems = useMemo<QuickOpenItem[]>(() => {
    const items: QuickOpenItem[] = [];
    const sortedPaths = Object.keys(files).sort((a, b) => a.localeCompare(b));

    for (const filePath of sortedPaths) {
      const shortPath = filePath.replace(/^content\//, '');
      const fileName = shortPath.split('/').pop() || shortPath;
      items.push({
        id: `file:${filePath}`,
        kind: 'file',
        filePath,
        label: fileName,
        subtitle: shortPath,
      });

      if (isMarkdownFile(filePath)) {
        const content = files[filePath] || '';
        const lines = content.split('\n');
        let inFence = false;
        lines.forEach((lineText, idx) => {
          const trimmed = lineText.trim();
          if (/^(`{3,}|~{3,})/.test(trimmed)) {
            inFence = !inFence;
            return;
          }
          if (inFence) return;
          const match = trimmed.match(/^(#{1,4})\s+(.+)$/);
          if (match) {
            const headingText = match[2].replace(/\s+#+$/, '').trim();
            if (headingText) {
              items.push({
                id: `heading:${filePath}:${idx + 1}`,
                kind: 'heading',
                filePath,
                label: headingText,
                subtitle: `${shortPath}:${idx + 1}`,
                line: idx + 1,
              });
            }
          }
        });
      }
    }

    return items;
  }, [files]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show files first when query is empty
      return allItems.filter((item) => item.kind === 'file').slice(0, 30);
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => {
        const haystack = `${item.label} ${item.subtitle}`.toLowerCase();
        return tokens.every((t) => haystack.includes(t));
      })
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'file' ? -1 : 1;
        return a.label.localeCompare(b.label);
      })
      .slice(0, 40);
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, Math.max(0, filtered.length - 1)));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
      return;
    }
    if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      const chosen = filtered[selectedIndex];
      onSelect(chosen.filePath, chosen.line);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-slate-900/50 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick open file or heading"
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[68vh]"
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to file or heading..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick open"
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500">
              No matching files or headings for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const isYaml = item.filePath.endsWith('.yaml') || item.filePath.endsWith('.yml');
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onSelect(item.filePath, item.line);
                    onClose();
                  }}
                  className={`w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-100'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.kind === 'heading' ? (
                      <Hash className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : isYaml ? (
                      <FileCode className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    )}
                    <span className="text-xs font-medium truncate">{item.label}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 truncate shrink-0 max-w-[45%]">
                    {item.subtitle}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-3.5 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-500">
          <span>Use Up/Down arrows and Enter to jump</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
