import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode,
  FileImage,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  isBinaryAsset,
  loadFolderFromDragEvent,
  loadFolderFromFileList,
  openNativeDirectoryPicker,
} from '../utils/folderLoader.js';
import { isMarkdownFile } from '../../utils/paths.js';

interface FileTreeProps {
  files: Record<string, string>;
  activeFile: string;
  folderName: string;
  hasSavedDraft?: boolean;
  onSelectFile: (path: string) => void;
  onAddFile: (path: string) => void;
  onDeleteFile: (path: string) => void;
  onRenameFile?: (oldPath: string, newPath: string) => void;
  onDuplicateFile?: (path: string) => void;
  onFolderLoaded: (files: Record<string, string>, folderName: string) => void;
  onResetPreset?: () => void;
}

interface TreeNode {
  name: string;
  fullPath: string;
  isFolder: boolean;
  children: Record<string, TreeNode>;
}

export const FileTree: React.FC<FileTreeProps> = ({
  files,
  activeFile,
  folderName,
  hasSavedDraft,
  onSelectFile,
  onAddFile,
  onDeleteFile,
  onRenameFile,
  onDuplicateFile,
  onFolderLoaded,
  onResetPreset,
}) => {
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [isAdding, setIsAdding] = useState(false);
  const [newFilePath, setNewFilePath] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isLoadingFolder, setIsLoadingFolder] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Build tree structure
  const root: Record<string, TreeNode> = {};
  for (const rawPath of Object.keys(files)) {
    const parts = rawPath.split('/');
    let curr = root;
    let accPath = '';

    parts.forEach((part, index) => {
      accPath = accPath ? `${accPath}/${part}` : part;
      const isLast = index === parts.length - 1;
      const isFolder = !isLast;

      if (!curr[part]) {
        curr[part] = {
          name: part,
          fullPath: accPath,
          isFolder,
          children: {},
        };
      }
      curr = curr[part].children;
    });
  }

  const toggleFolder = (folderPath: string) => {
    setCollapsedFolders((prev) => ({
      ...prev,
      [folderPath]: !prev[folderPath],
    }));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFilePath.trim()) return;
    let pathToAdd = newFilePath.trim();
    if (!pathToAdd.startsWith('content/')) {
      pathToAdd = `content/${pathToAdd}`;
    }
    if (!pathToAdd.includes('.')) {
      pathToAdd += '.md';
    }
    onAddFile(pathToAdd);
    setNewFilePath('');
    setIsAdding(false);
  };

  // Open directory via Native Picker (Chromium) or fallback to input
  const handleOpenLocalFolder = async () => {
    try {
      setIsLoadingFolder(true);
      // Try modern File System Access API
      const nativeResult = await openNativeDirectoryPicker();
      if (nativeResult && nativeResult.fileCount > 0) {
        onFolderLoaded(nativeResult.files, nativeResult.folderName);
        return;
      }

      // If native API is unavailable or user didn't pick via dialog, fallback to file input click
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    } catch (err: unknown) {
      console.warn('Native picker error, falling back to input:', err);
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    } finally {
      setIsLoadingFolder(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    try {
      setIsLoadingFolder(true);
      setLoadError(null);
      const outcome = await loadFolderFromFileList(fileList);
      if (outcome.fileCount > 0) {
        onFolderLoaded(outcome.files, outcome.folderName);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setLoadError(msg);
    } finally {
      setIsLoadingFolder(false);
      // Reset input value so same folder can be reselected if needed
      e.target.value = '';
    }
  };

  // Drag & drop handling
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);

    try {
      setIsLoadingFolder(true);
      setLoadError(null);
      const outcome = await loadFolderFromDragEvent(e);
      if (outcome && outcome.fileCount > 0) {
        onFolderLoaded(outcome.files, outcome.folderName);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setLoadError(msg);
    } finally {
      setIsLoadingFolder(false);
    }
  };

  const startRename = (fullPath: string) => {
    setRenamingPath(fullPath);
    setRenameValue(fullPath.replace(/^content\//, ''));
  };

  const commitRename = (oldPath: string) => {
    const trimmed = renameValue.trim().replace(/^\/+/, '');
    setRenamingPath(null);
    if (!trimmed || !onRenameFile) return;
    const normalizedNew = trimmed.startsWith('content/') ? trimmed : `content/${trimmed}`;
    if (normalizedNew !== oldPath) {
      onRenameFile(oldPath, normalizedNew);
    }
  };

  const renderTree = (nodes: Record<string, TreeNode>, depth = 0) => {
    const sortedKeys = Object.keys(nodes).sort((a, b) => {
      const nodeA = nodes[a];
      const nodeB = nodes[b];
      if (nodeA.isFolder !== nodeB.isFolder) {
        return nodeA.isFolder ? -1 : 1;
      }
      return a.localeCompare(b);
    });

    return (
      <div className="flex flex-col space-y-0.5">
        {sortedKeys.map((key) => {
          const node = nodes[key];
          const isCollapsed = collapsedFolders[node.fullPath];
          const isSelected = activeFile === node.fullPath;

          if (node.isFolder) {
            return (
              <div key={node.fullPath} className="select-none">
                <button
                  type="button"
                  onClick={() => toggleFolder(node.fullPath)}
                  style={{ paddingLeft: `${depth * 14 + 8}px` }}
                  className="w-full flex items-center gap-1.5 py-1.5 px-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors text-left"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  {isCollapsed ? (
                    <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  ) : (
                    <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                  <span className="truncate">{node.name}</span>
                </button>
                {!isCollapsed && renderTree(node.children, depth + 1)}
              </div>
            );
          }

          const isYaml = node.name.endsWith('.yaml') || node.name.endsWith('.yml');
          const isMd = isMarkdownFile(node.name);
          const isCss = node.name.endsWith('.css');
          const isJson = node.name.endsWith('.json');
          const isImage = isBinaryAsset(node.name);

          const isRenaming = renamingPath === node.fullPath;

          return (
            <div
              key={node.fullPath}
              style={{ paddingLeft: `${depth * 14 + 18}px` }}
              className={`group flex items-center justify-between gap-1 py-1 px-2 text-xs rounded transition-colors ${
                isSelected
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              {isRenaming ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitRename(node.fullPath);
                  }}
                  className="flex-1 min-w-0"
                >
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => commitRename(node.fullPath)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setRenamingPath(null);
                      }
                    }}
                    autoFocus
                    className="w-full px-1.5 py-0.5 text-xs font-mono bg-white dark:bg-slate-950 border border-blue-500 rounded text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectFile(node.fullPath)}
                    onDoubleClick={() => onRenameFile && startRename(node.fullPath)}
                    className="flex items-center gap-1.5 truncate text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {isYaml ? (
                      <FileCode className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : isCss ? (
                      <FileCode className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    ) : isJson ? (
                      <FileJson className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : isImage ? (
                      <FileImage className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    ) : isMd ? (
                      <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate">{node.name}</span>
                  </button>

                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 shrink-0 transition-opacity">
                    {onRenameFile && (
                      <button
                        type="button"
                        title="Rename file"
                        onClick={(e) => {
                          e.stopPropagation();
                          startRename(node.fullPath);
                        }}
                        className="p-0.5 text-slate-400 hover:text-blue-500 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                    {onDuplicateFile && (
                      <button
                        type="button"
                        title="Duplicate file"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateFile(node.fullPath);
                        }}
                        className="p-0.5 text-slate-400 hover:text-blue-500 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                    {Object.keys(files).length > 1 && (
                      <button
                        type="button"
                        title="Delete file"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFile(node.fullPath);
                        }}
                        className="p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex flex-col h-full bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 select-none transition-colors ${
        isDraggingOver ? 'bg-blue-50/80 dark:bg-blue-950/40 ring-2 ring-blue-500 ring-inset' : ''
      }`}
    >
      {/* Hidden File Input for Folder Selection */}
      <input
        ref={(el) => {
          fileInputRef.current = el;
          if (el) {
            el.setAttribute('webkitdirectory', '');
            el.setAttribute('directory', '');
          }
        }}
        type="file"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Drag & Drop Visual Overlay */}
      {isDraggingOver && (
        <div className="absolute inset-0 bg-blue-600/10 dark:bg-blue-500/20 backdrop-blur-xs flex flex-col items-center justify-center p-4 z-30 pointer-events-none text-center">
          <UploadCloud className="w-10 h-10 text-blue-600 dark:text-blue-400 animate-bounce mb-2" />
          <p className="text-xs font-bold text-blue-700 dark:text-blue-300">Drop folder here</p>
          <p className="text-[10px] text-blue-600/80 dark:text-blue-400/80 mt-0.5">
            Imports markdown, assets, and config files directly
          </p>
        </div>
      )}

      {/* Sidebar Header with Open Local Folder & Create File */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            <Folder className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 truncate">
              {folderName}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {hasSavedDraft && onResetPreset && (
              <button
                type="button"
                onClick={onResetPreset}
                title="Discard local draft and reset preset"
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAdding(!isAdding)}
              title="New file in content/"
              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {loadError && (
          <div className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-1 rounded">
            {loadError}
          </div>
        )}

        {/* Action button to select user's local folder */}
        <button
          type="button"
          onClick={handleOpenLocalFolder}
          disabled={isLoadingFolder}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-all cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>{isLoadingFolder ? 'Loading Folder...' : 'Open Local Folder'}</span>
        </button>
      </div>

      {/* Add New File Form */}
      {isAdding && (
        <form onSubmit={handleCreateSubmit} className="p-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <input
            type="text"
            placeholder="e.g. guide/setup.md or _partials/note.md"
            value={newFilePath}
            onChange={(e) => setNewFilePath(e.target.value)}
            autoFocus
            className="w-full px-2 py-1 text-xs border border-slate-300 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="flex justify-end gap-1 mt-1.5">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-2 py-0.5 text-[10px] text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-2 py-0.5 text-[10px] bg-blue-600 hover:bg-blue-700 text-white rounded font-medium cursor-pointer"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {/* Directory File Tree */}
      <div className="flex-1 overflow-y-auto p-2">
        {renderTree(root)}
      </div>

      {/* Sidebar Footer */}
      <div className="p-2.5 bg-slate-100/70 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex justify-between items-center">
        <span>{Object.keys(files).length} files</span>
        <span className="text-[10px] font-mono text-slate-500">
          {hasSavedDraft ? 'Draft saved' : 'content/'}
        </span>
      </div>
    </div>
  );
};
