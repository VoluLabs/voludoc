import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  Hash,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { NavigationItem } from '../../core/types.js';

interface NavigationTreeViewerProps {
  items?: NavigationItem[];
  navigationTree?: NavigationItem[];
  siteTitle?: string;
  activePath?: string;
  onSelectPage?: (item: NavigationItem) => void;
  onSelectDocument?: (path: string) => void;
}

export const NavigationTreeViewer: React.FC<NavigationTreeViewerProps> = ({
  items,
  navigationTree,
  siteTitle,
  activePath,
  onSelectPage,
  onSelectDocument,
}) => {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const navItems: NavigationItem[] = items || navigationTree || [];

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleItemClick = (item: NavigationItem) => {
    if (onSelectPage) {
      onSelectPage(item);
    }
    if (onSelectDocument && item.relativePath) {
      const formattedPath = item.relativePath.startsWith('content/')
        ? item.relativePath
        : `content/${item.relativePath}`;
      onSelectDocument(formattedPath);
    }
  };

  const renderNavList = (list: NavigationItem[], depth = 0) => {
    if (!Array.isArray(list)) return null;

    return (
      <div className="flex flex-col space-y-1.5">
        {list.map((item) => {
          const isSection = item.type === 'section';
          const isGroup = item.type === 'group';
          const isContainer = isSection || isGroup;
          const isItemCollapsed = collapsed[item.id];

          if (isContainer) {
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden shadow-xs"
              >
                <div
                  onClick={() => toggleCollapse(item.id)}
                  className="flex items-center justify-between p-2.5 bg-slate-50/80 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      className="p-0.5 text-slate-400 hover:text-slate-600"
                    >
                      {isItemCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    {isGroup ? (
                      <Layers className="w-4 h-4 text-purple-500 shrink-0" />
                    ) : isItemCollapsed ? (
                      <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                    ) : (
                      <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">
                      {item.title}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                        isGroup
                          ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {isGroup ? 'Virtual Group' : 'Section'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    {item.order !== undefined && (
                      <span className="flex items-center gap-0.5 font-mono text-[10px] bg-slate-200 dark:bg-slate-800 px-1 rounded">
                        <Hash className="w-2.5 h-2.5" />
                        {item.order}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-slate-500">
                      {item.children?.length || 0} items
                    </span>
                  </div>
                </div>

                {item.description && (
                  <div className="px-3 py-1 text-[11px] text-slate-500 border-b border-slate-100 dark:border-slate-800/60 italic">
                    {item.description}
                  </div>
                )}

                {!isItemCollapsed && item.children && item.children.length > 0 && (
                  <div className="p-2 pl-4 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/30 dark:bg-slate-900/30">
                    {renderNavList(item.children, depth + 1)}
                  </div>
                )}
              </div>
            );
          }

          const isSelected =
            activePath &&
            item.relativePath &&
            (activePath.endsWith(item.relativePath) || activePath === item.relativePath);

          return (
            <div
              key={item.id}
              onClick={() => handleItemClick(item)}
              className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition-colors shadow-xs group border ${
                isSelected
                  ? 'bg-blue-50/90 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700'
                  : 'bg-white dark:bg-slate-900 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-blue-500'}`} />
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-xs text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                      {item.title}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      Page
                    </span>
                    {item.sourceId && (
                      <span className="text-[9px] font-mono text-slate-400">
                        ({item.sourceId})
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <span className="text-[10px] text-slate-400 truncate max-w-sm">
                      {item.description}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                {item.order !== undefined && (
                  <span className="flex items-center gap-0.5 font-mono text-[10px] bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-500">
                    <Hash className="w-2.5 h-2.5" />
                    {item.order}
                  </span>
                )}
                {item.href && (
                  <span className="flex items-center gap-1 text-[11px] font-mono text-slate-400 bg-slate-50 dark:bg-slate-800/80 px-2 py-0.5 rounded border border-slate-200/60 dark:border-slate-700/60">
                    {item.href}
                    <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50 dark:bg-slate-950 p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Generated Presentation Tree {siteTitle ? `• ${siteTitle}` : ''}
          </h3>
          <p className="text-[11px] text-slate-500">
            Normalized navigation hierarchy for static site renderers & documentation frontends.
          </p>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold">
          Deterministic
        </span>
      </div>

      {navItems.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          No visible navigation items generated (or all items hidden).
        </div>
      ) : (
        renderNavList(navItems)
      )}
    </div>
  );
};
