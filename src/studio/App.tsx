import React, { useEffect, useRef, useState } from 'react';
import YAML from 'yaml';
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Columns2,
  Cpu,
  Eye,
  FileJson,
  FolderOpen,
  FolderPlus,
  FolderTree,
  Globe,
  Layers,
  LayoutTemplate,
  PenLine,
  Play,
  Search,
  Settings2,
  Terminal,
  UploadCloud,
} from 'lucide-react';
import { CliSimulator } from './components/CliSimulator.js';
import { DiagnosticsViewer } from './components/DiagnosticsViewer.js';
import { FileEditor } from './components/FileEditor.js';
import { FileTree } from './components/FileTree.js';
import { LiveDocPreview } from './components/LiveDocPreview.js';
import { ManifestViewer } from './components/ManifestViewer.js';
import { NavigationTreeViewer } from './components/NavigationTreeViewer.js';
import { PrecedenceTable } from './components/PrecedenceTable.js';
import { QuickOpenModal } from './components/QuickOpenModal.js';
import { SearchIndexViewer } from './components/SearchIndexViewer.js';
import { SiteExporterModal } from './components/SiteExporterModal.js';
import { SiteSettingsModal, type SiteSettingsUpdate } from './components/SiteSettingsModal.js';
import { compileContent } from '../core/compiler.js';
import type { CompilationResult } from '../core/types.js';
import { PRESET_PROJECTS, loadPresetFiles } from './data/presets.js';
import {
  loadFolderFromDragEvent,
  loadFolderFromFileList,
  openNativeDirectoryPicker,
} from './utils/folderLoader.js';

const STUDIO_DRAFT_STORAGE_KEY = 'voludoc_studio_draft_v1';
const MAX_DRAFT_BYTES = 3_800_000;

interface SavedStudioDraft {
  presetId: string;
  folderName: string;
  files: Record<string, string>;
  activeFile: string;
  savedAt: number;
}

function pickPreferredActiveFile(fileMap: Record<string, string>): string {
  const keys = Object.keys(fileMap);
  return (
    keys.find((k) => k === 'content/index.md') ||
    keys.find((k) => k.endsWith('/index.md')) ||
    keys.find((k) => k.endsWith('config.yaml') || k.endsWith('config.yml')) ||
    keys[0] ||
    ''
  );
}

function findConfigFilePath(fileMap: Record<string, string>): string {
  const keys = Object.keys(fileMap);
  return (
    keys.find((k) => k === 'content/config.yaml' || k === 'content/config.yml') ||
    keys.find((k) => k.endsWith('/config.yaml') || k.endsWith('/config.yml')) ||
    'content/config.yaml'
  );
}

export default function App() {
  const defaultPreset = PRESET_PROJECTS[0];
  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [folderName, setFolderName] = useState<string>(defaultPreset.name);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [activeFile, setActiveFile] = useState<string>('');
  const [activeTab, setActiveTab] = useState<
    'preview' | 'manifest' | 'navigation' | 'precedence' | 'search' | 'diagnostics' | 'cli'
  >('preview');
  const [workspaceLayout, setWorkspaceLayout] = useState<'split' | 'editor' | 'preview'>('split');
  const [editorMode, setEditorMode] = useState<'markdown' | 'builder'>('markdown');
  const [editorFocusLine, setEditorFocusLine] = useState<{ line: number; token: number } | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isQuickOpenVisible, setIsQuickOpenVisible] = useState<boolean>(false);
  const [hasSavedDraft, setHasSavedDraft] = useState<boolean>(false);
  const [isDraggingOverApp, setIsDraggingOverApp] = useState<boolean>(false);

  const [compilationResult, setCompilationResult] = useState<CompilationResult | null>(null);
  const [compilationError, setCompilationError] = useState<string | null>(null);
  const [compilationTimeMs, setCompilationTimeMs] = useState<number>(0);
  const [loadedBanner, setLoadedBanner] = useState<{ message: string; timestamp: number } | null>(null);

  const globalFileInputRef = useRef<HTMLInputElement>(null);
  const loadRequestIdRef = useRef<number>(0);
  const compileDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftSaveDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistDraftToStorage = (
    nextFiles: Record<string, string>,
    nextPresetId: string,
    nextFolderName: string,
    nextActiveFile: string
  ) => {
    if (draftSaveDebounceRef.current) clearTimeout(draftSaveDebounceRef.current);
    draftSaveDebounceRef.current = setTimeout(() => {
      try {
        const payload: SavedStudioDraft = {
          presetId: nextPresetId,
          folderName: nextFolderName,
          files: nextFiles,
          activeFile: nextActiveFile,
          savedAt: Date.now(),
        };
        const serialized = JSON.stringify(payload);
        if (serialized.length <= MAX_DRAFT_BYTES) {
          localStorage.setItem(STUDIO_DRAFT_STORAGE_KEY, serialized);
          setHasSavedDraft(true);
        }
      } catch {
        // Ignore storage quota errors silently
      }
    }, 350);
  };

  const clearSavedDraft = () => {
    try {
      localStorage.removeItem(STUDIO_DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setHasSavedDraft(false);
  };

  // Execute compilation on virtual file system
  const runCompilation = async (currentFiles: Record<string, string>) => {
    try {
      const t0 = performance.now();
      const result = await compileContent({
        contentDir: 'content',
        virtualFiles: currentFiles,
      });
      const elapsed = performance.now() - t0;
      setCompilationResult(result);
      setCompilationTimeMs(elapsed);
      setCompilationError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setCompilationError(msg);
    }
  };

  const loadAndCompilePreset = async (presetId: string) => {
    const preset = PRESET_PROJECTS.find((p) => p.id === presetId);
    if (!preset) return;
    const reqId = ++loadRequestIdRef.current;
    setSelectedPresetId(presetId);
    setFolderName(preset.name);
    try {
      const loadedFiles = await loadPresetFiles(presetId);
      if (reqId !== loadRequestIdRef.current) return;
      setFiles(loadedFiles);
      setActiveFile(pickPreferredActiveFile(loadedFiles));
      await runCompilation(loadedFiles);
    } catch (err: unknown) {
      if (reqId !== loadRequestIdRef.current) return;
      const msg = err instanceof Error ? err.message : String(err);
      setCompilationError(msg);
    }
  };

  // Restore saved local draft on startup if present, otherwise load default preset
  useEffect(() => {
    let restored = false;
    try {
      const raw = localStorage.getItem(STUDIO_DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedStudioDraft;
        if (parsed && parsed.files && Object.keys(parsed.files).length > 0) {
          setSelectedPresetId(parsed.presetId || defaultPreset.id);
          setFolderName(parsed.folderName || defaultPreset.name);
          setFiles(parsed.files);
          const restoredActive =
            parsed.activeFile && parsed.files[parsed.activeFile] !== undefined
              ? parsed.activeFile
              : pickPreferredActiveFile(parsed.files);
          setActiveFile(restoredActive);
          setHasSavedDraft(true);
          void runCompilation(parsed.files);
          restored = true;
        }
      }
    } catch {
      // Fall back to default preset if stored draft is corrupted
    }
    if (!restored) {
      void loadAndCompilePreset(defaultPreset.id);
    }
    return () => {
      if (compileDebounceRef.current) clearTimeout(compileDebounceRef.current);
      if (draftSaveDebounceRef.current) clearTimeout(draftSaveDebounceRef.current);
    };
  }, []);

  // Global Quick-Open keyboard shortcut (Cmd/Ctrl+K or Cmd/Ctrl+P)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'k' || e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        setIsQuickOpenVisible((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleOpenPageBuilder = () => {
    const indexPath =
      Object.keys(files).find((k) => k === 'content/index.md' || k === 'content/index.markdown') ||
      'content/index.md';
    if (files[indexPath] === undefined) {
      const starter = '---\ntitle: Home\ndescription: Welcome to our website.\n---\n';
      const updated = { ...files, [indexPath]: starter };
      setFiles(updated);
      persistDraftToStorage(updated, selectedPresetId, folderName, indexPath);
      void runCompilation(updated);
    }
    setActiveFile(indexPath);
    setEditorMode('builder');
    if (workspaceLayout === 'preview') {
      setWorkspaceLayout('split');
    }
    setActiveTab('preview');
  };

  const handleSelectPreset = (presetId: string) => {
    clearSavedDraft();
    if (presetId === 'blank') {
      loadRequestIdRef.current++;
      const blankFiles: Record<string, string> = {
        'content/config.yaml': `title: My Website\ndescription: Zero-code static website\nbaseUrl: /\n`,
        'content/index.md': `# Welcome to My Website\n\nStart writing your Markdown content here!\n`,
      };
      setSelectedPresetId('blank');
      setFolderName('Blank Workspace');
      setFiles(blankFiles);
      setActiveFile('content/index.md');
      void runCompilation(blankFiles);
      setLoadedBanner({ message: 'Created new blank workspace', timestamp: Date.now() });
      return;
    }

    void loadAndCompilePreset(presetId);
  };

  const handleResetPreset = () => {
    clearSavedDraft();
    const targetPreset =
      selectedPresetId === 'custom' || selectedPresetId === 'blank'
        ? defaultPreset.id
        : selectedPresetId;
    void loadAndCompilePreset(targetPreset);
    setLoadedBanner({ message: 'Draft cleared — restored clean template', timestamp: Date.now() });
  };

  const handleFolderLoaded = (newFiles: Record<string, string>, newFolderName: string) => {
    setFiles(newFiles);
    setFolderName(newFolderName);
    setSelectedPresetId('custom');

    const fileKeys = Object.keys(newFiles);
    const preferredActive =
      fileKeys.find((k) => k.endsWith('index.md')) ||
      fileKeys.find((k) => k.endsWith('config.yaml') || k.endsWith('config.yml')) ||
      fileKeys[0] ||
      '';

    setActiveFile(preferredActive);
    void runCompilation(newFiles);

    setLoadedBanner({
      message: `Loaded ${fileKeys.length} files from "${newFolderName}"`,
      timestamp: Date.now(),
    });
  };

  const handleOpenLocalFolder = async () => {
    try {
      const nativeResult = await openNativeDirectoryPicker();
      if (nativeResult && nativeResult.fileCount > 0) {
        handleFolderLoaded(nativeResult.files, nativeResult.folderName);
        return;
      }
      if (globalFileInputRef.current) {
        globalFileInputRef.current.click();
      }
    } catch (err) {
      console.warn('Directory picker fallback:', err);
      if (globalFileInputRef.current) {
        globalFileInputRef.current.click();
      }
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    try {
      const outcome = await loadFolderFromFileList(fileList);
      if (outcome.fileCount > 0) {
        handleFolderLoaded(outcome.files, outcome.folderName);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setCompilationError(`Error loading folder: ${msg}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleAppDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOverApp(true);
  };

  const handleAppDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.currentTarget === e.target) {
      setIsDraggingOverApp(false);
    }
  };

  const handleAppDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOverApp(false);
    try {
      const outcome = await loadFolderFromDragEvent(e);
      if (outcome && outcome.fileCount > 0) {
        handleFolderLoaded(outcome.files, outcome.folderName);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setCompilationError(`Error loading dropped folder: ${msg}`);
    }
  };

  // Debounced auto-compile + local draft auto-save while typing
  const handleFileChange = (newContent: string) => {
    const updated = { ...files, [activeFile]: newContent };
    setFiles(updated);
    persistDraftToStorage(updated, selectedPresetId, folderName, activeFile);
    if (compileDebounceRef.current) {
      clearTimeout(compileDebounceRef.current);
    }
    compileDebounceRef.current = setTimeout(() => {
      void runCompilation(updated);
    }, 150);
  };

  const handleAddFile = (newPath: string) => {
    const initialContent =
      newPath.endsWith('.yaml') || newPath.endsWith('.yml')
        ? 'title: New Site\nnavigation: []\n'
        : newPath.endsWith('.css')
        ? '/* Custom CSS */\n:root {\n  --accent: #3b82f6;\n}\n'
        : `# ${newPath.split('/').pop()?.replace('.md', '') || 'New Page'}\n\nAdd your content here.`;
    const updated = { ...files, [newPath]: initialContent };
    setFiles(updated);
    setActiveFile(newPath);
    persistDraftToStorage(updated, selectedPresetId, folderName, newPath);
    void runCompilation(updated);
  };

  const handleDeleteFile = (pathToDelete: string) => {
    const updated = { ...files };
    delete updated[pathToDelete];
    const remaining = Object.keys(updated);
    const nextActive = activeFile === pathToDelete ? remaining[0] || '' : activeFile;
    setFiles(updated);
    setActiveFile(nextActive);
    persistDraftToStorage(updated, selectedPresetId, folderName, nextActive);
    void runCompilation(updated);
  };

  const handleRenameFile = (oldPath: string, newPath: string) => {
    if (!newPath || oldPath === newPath || files[oldPath] === undefined) return;
    if (files[newPath] !== undefined) {
      setCompilationError(`Cannot rename: "${newPath}" already exists.`);
      return;
    }
    const updated: Record<string, string> = {};
    for (const [k, v] of Object.entries(files)) {
      updated[k === oldPath ? newPath : k] = String(v);
    }
    const nextActive = activeFile === oldPath ? newPath : activeFile;
    setFiles(updated);
    setActiveFile(nextActive);
    persistDraftToStorage(updated, selectedPresetId, folderName, nextActive);
    void runCompilation(updated);
  };

  const handleDuplicateFile = (sourcePath: string) => {
    if (files[sourcePath] === undefined) return;
    const dotIdx = sourcePath.lastIndexOf('.');
    const base = dotIdx > 0 ? sourcePath.slice(0, dotIdx) : sourcePath;
    const ext = dotIdx > 0 ? sourcePath.slice(dotIdx) : '';
    let candidate = `${base}-copy${ext}`;
    let counter = 2;
    while (files[candidate] !== undefined) {
      candidate = `${base}-copy-${counter}${ext}`;
      counter++;
    }
    const updated = { ...files, [candidate]: files[sourcePath] };
    setFiles(updated);
    setActiveFile(candidate);
    persistDraftToStorage(updated, selectedPresetId, folderName, candidate);
    void runCompilation(updated);
  };

  const handleUploadAsset = (assetPath: string, assetContent: string) => {
    const updated = { ...files, [assetPath]: assetContent };
    setFiles(updated);
    persistDraftToStorage(updated, selectedPresetId, folderName, activeFile);
    void runCompilation(updated);
    setLoadedBanner({
      message: `Saved image to ${assetPath.replace(/^content\//, '')}`,
      timestamp: Date.now(),
    });
  };

  // Apply chosen theme directly into config.yaml
  const handleApplyTheme = (themeId: string) => {
    const configPath = findConfigFilePath(files);
    const existingRaw = files[configPath] || 'title: My Website\n';
    try {
      const doc = YAML.parseDocument(existingRaw);
      doc.set('theme', themeId);

      const nextYaml = doc.toString();
      const updated = { ...files, [configPath]: nextYaml };
      setFiles(updated);
      persistDraftToStorage(updated, selectedPresetId, folderName, activeFile);
      void runCompilation(updated);
      setLoadedBanner({
        message: `Updated ${configPath} with theme "${themeId}"`,
        timestamp: Date.now(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setCompilationError(`Could not update ${configPath}: ${msg}`);
    }
  };

  // Save visual Site Settings form directly into config.yaml preserving user comments
  const handleSaveSiteSettings = (settings: SiteSettingsUpdate) => {
    const configPath = findConfigFilePath(files);
    const existingRaw = files[configPath] || 'title: My Website\n';
    try {
      const doc = YAML.parseDocument(existingRaw);
      doc.set('title', settings.title);
      if (settings.description) {
        doc.set('description', settings.description);
      } else {
        doc.delete('description');
      }
      doc.set('baseUrl', settings.baseUrl || '/');
      if (settings.siteUrl) {
        doc.set('siteUrl', settings.siteUrl);
      } else {
        doc.delete('siteUrl');
      }
      doc.set('cleanUrls', settings.cleanUrls);
      doc.set('generateTagPages', settings.generateTagPages);
      doc.set('generateLlmsTxt', settings.generateLlmsTxt);

      if (settings.announcement) {
        doc.set('announcement', settings.announcement);
      } else {
        doc.delete('announcement');
      }

      if (Object.keys(settings.redirects).length > 0) {
        doc.set('redirects', settings.redirects);
      } else {
        doc.delete('redirects');
      }

      const nextYaml = doc.toString();
      const updated = { ...files, [configPath]: nextYaml };
      setFiles(updated);
      persistDraftToStorage(updated, selectedPresetId, folderName, activeFile);
      void runCompilation(updated);
      setLoadedBanner({
        message: `Saved site settings to ${configPath.replace(/^content\//, '')}`,
        timestamp: Date.now(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setCompilationError(`Could not update ${configPath}: ${msg}`);
    }
  };

  // Jump from a clickable diagnostic item or Quick-Open result directly to file and line in FileEditor
  const handleSelectDiagnosticFile = (sourcePath: string, line?: number) => {
    const normalized = sourcePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const matchKey =
      files[normalized] !== undefined
        ? normalized
        : files[`content/${normalized}`] !== undefined
        ? `content/${normalized}`
        : Object.keys(files).find((k) => k === normalized || k.endsWith(`/${normalized}`));

    if (!matchKey) return;
    setActiveFile(matchKey);
    if (workspaceLayout === 'preview') {
      setWorkspaceLayout('split');
    }
    if (line && line > 0) {
      setEditorFocusLine({ line, token: Date.now() });
    }
  };

  const showEditorPane = workspaceLayout !== 'preview';
  const showOutputPane = workspaceLayout !== 'editor';

  return (
    <div
      onDragOver={handleAppDragOver}
      onDragLeave={handleAppDragLeave}
      onDrop={handleAppDrop}
      className="relative flex flex-col h-screen w-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-hidden"
    >
      {/* Hidden File Input for Folder Selection */}
      <input
        ref={(el) => {
          globalFileInputRef.current = el;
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

      {/* Global Drag and Drop Dropzone Highlight */}
      {isDraggingOverApp && (
        <div className="absolute inset-0 bg-blue-600/20 backdrop-blur-xs flex flex-col items-center justify-center p-8 z-50 pointer-events-none text-center">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border-2 border-blue-500 border-dashed flex flex-col items-center gap-3">
            <UploadCloud className="w-12 h-12 text-blue-600 dark:text-blue-400 animate-bounce" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Drop your folder to load into workspace
            </h2>
            <p className="text-xs text-slate-500">
              Recursively imports Markdown documents, stylesheets, configs, and assets
            </p>
          </div>
        </div>
      )}

      {/* Top Application Header */}
      <header className="h-14 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-sm text-slate-900 dark:text-white leading-none">
                VoluDoc Studio
              </h1>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                · {folderName}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-none mt-1 truncate">
              Write Markdown, preview themes live, and export static sites
            </p>
          </div>
        </div>

        {/* Workspace Layout Switcher (Split / Write / Preview) */}
        <div className="hidden lg:flex items-center bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-0.5 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setWorkspaceLayout('editor')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              workspaceLayout === 'editor'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <PenLine className="w-3 h-3" />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceLayout('split')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              workspaceLayout === 'split'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Columns2 className="w-3 h-3" />
            <span>Split</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setWorkspaceLayout('preview');
              setActiveTab('preview');
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              workspaceLayout === 'preview'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Eye className="w-3 h-3" />
            <span>Preview</span>
          </button>
        </div>

        {/* Folder Loader & Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsQuickOpenVisible(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            title="Quick open file or heading (Ctrl/Cmd+K)"
          >
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden xl:inline text-slate-500">Jump</span>
            <kbd className="hidden sm:inline text-[10px] font-mono text-slate-400">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={handleOpenPageBuilder}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              editorMode === 'builder'
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
            }`}
            title="Visually build and reorder homepage sections"
          >
            <LayoutTemplate className={`w-3.5 h-3.5 ${editorMode === 'builder' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
            <span className="hidden md:inline">Page Builder</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            title="Visual site settings (config.yaml)"
          >
            <Settings2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden md:inline">Settings</span>
          </button>

          <button
            type="button"
            onClick={handleOpenLocalFolder}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            title="Select a folder from your local disk or repo"
          >
            <FolderPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="hidden xl:inline">Open Folder</span>
          </button>

          {/* Template Preset Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <select
              value={selectedPresetId}
              onChange={(e) => handleSelectPreset(e.target.value)}
              aria-label="Select template preset"
              className="text-xs font-semibold bg-transparent text-slate-800 dark:text-slate-200 border-none focus:outline-none cursor-pointer max-w-[130px] truncate"
            >
              {selectedPresetId === 'custom' && (
                <option value="custom" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {folderName} (Local)
                </option>
              )}
              {PRESET_PROJECTS.map((preset) => (
                <option key={preset.id} value={preset.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {preset.name}
                </option>
              ))}
              <option value="blank" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                + New Blank Project
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => void runCompilation(files)}
            title="Recompile workspace"
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3 fill-current" />
            {compilationTimeMs > 0 && (
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                {compilationTimeMs.toFixed(0)}ms
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Export & Publish</span>
          </button>
        </div>
      </header>

      {/* Success Banner */}
      {loadedBanner && (
        <div className="bg-emerald-50 dark:bg-emerald-950/80 border-b border-emerald-200 dark:border-emerald-900 px-4 py-1.5 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-200 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium">{loadedBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setLoadedBanner(null)}
            className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Error Alert Bar if Compilation Fails */}
      {compilationError && (
        <div className="bg-rose-50 dark:bg-rose-950/80 border-b border-rose-200 dark:border-rose-900 px-4 py-2 flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200 shrink-0">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1 font-mono whitespace-pre-wrap">{compilationError}</div>
        </div>
      )}

      {/* Main Workspace Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Section: Source Explorer & Editor */}
        {showEditorPane && (
          <div
            className={`${
              workspaceLayout === 'editor' ? 'w-full' : 'w-[44%]'
            } flex border-r border-slate-200 dark:border-slate-800 shrink-0`}
          >
            <div className="w-52 shrink-0">
              <FileTree
                files={files}
                activeFile={activeFile}
                folderName={folderName}
                hasSavedDraft={hasSavedDraft}
                onSelectFile={(path) => setActiveFile(path)}
                onAddFile={handleAddFile}
                onDeleteFile={handleDeleteFile}
                onRenameFile={handleRenameFile}
                onDuplicateFile={handleDuplicateFile}
                onFolderLoaded={handleFolderLoaded}
                onResetPreset={handleResetPreset}
              />
            </div>

            <div className="flex-1 min-w-0">
              {files[activeFile] !== undefined ? (
                <FileEditor
                  filePath={activeFile}
                  content={files[activeFile]}
                  onChange={handleFileChange}
                  onUploadAsset={handleUploadAsset}
                  focusLine={editorFocusLine}
                  editorMode={editorMode}
                  onEditorModeChange={setEditorMode}
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs p-6 text-center">
                  <FolderOpen className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
                  <p>Select a file from the explorer or create a new one.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right Section: Preview-First Output & Inspector */}
        {showOutputPane && (
          <div
            className={`${
              workspaceLayout === 'preview' ? 'w-full' : 'w-[56%]'
            } flex flex-col bg-white dark:bg-slate-950 overflow-hidden`}
          >
            {/* Right Header Navigation Tabs (Live Preview First) */}
            <div className="flex items-center justify-between px-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shrink-0 overflow-x-auto">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'preview'
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Live Preview</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('diagnostics')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'diagnostics'
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Diagnostics</span>
                  {compilationResult && compilationResult.diagnostics.length > 0 && (
                    <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                      ({compilationResult.diagnostics.length})
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('navigation')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'navigation'
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <FolderTree className="w-3.5 h-3.5" />
                  <span>Navigation</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('search')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'search'
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Search</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('precedence')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'precedence'
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Precedence</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('manifest')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'manifest'
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <FileJson className="w-3.5 h-3.5" />
                  <span>Manifest</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('cli')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'cli'
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>CLI</span>
                </button>
              </div>

              {compilationResult && (
                <div className="hidden xl:flex items-center gap-1.5 text-[11px] text-slate-500 shrink-0 pl-2">
                  <span>{compilationResult.manifest.stats.totalPages} pages</span>
                  <span aria-hidden="true">·</span>
                  <span>{compilationResult.manifest.stats.totalPosts} posts</span>
                </div>
              )}
            </div>

            {/* Active Tab View Body */}
            <div className="flex-1 overflow-hidden">
              {activeTab === 'preview' && compilationResult && (
                <LiveDocPreview
                  manifest={compilationResult.manifest}
                  activeFile={activeFile}
                  onNavigate={(path) => setActiveFile(path)}
                  onApplyTheme={handleApplyTheme}
                />
              )}

              {activeTab === 'diagnostics' && compilationResult && (
                <DiagnosticsViewer
                  diagnostics={compilationResult.diagnostics}
                  onSelectFile={handleSelectDiagnosticFile}
                />
              )}

              {activeTab === 'navigation' && compilationResult && (
                <NavigationTreeViewer
                  items={compilationResult.manifest.navigation}
                  navigationTree={compilationResult.manifest.navigation}
                  activePath={activeFile}
                  onSelectDocument={(path) => setActiveFile(path)}
                />
              )}

              {activeTab === 'precedence' && compilationResult && (
                <PrecedenceTable
                  manifest={compilationResult.manifest}
                  resolvedContent={compilationResult.manifest.content}
                />
              )}

              {activeTab === 'search' && compilationResult && (
                <SearchIndexViewer searchIndex={compilationResult.searchIndex} />
              )}

              {activeTab === 'manifest' && compilationResult && (
                <ManifestViewer manifest={compilationResult.manifest} />
              )}

              {activeTab === 'cli' && <CliSimulator virtualFiles={files} />}
            </div>
          </div>
        )}
      </div>

      {/* Site Exporter & Multi-Host Publishing Modal */}
      {isExportModalOpen && compilationResult && (
        <SiteExporterModal
          compilationResult={compilationResult}
          sourceFiles={files}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}

      {/* Visual Site Settings (config.yaml) Modal */}
      {isSettingsModalOpen && (
        <SiteSettingsModal
          siteConfig={compilationResult?.manifest.siteConfig}
          onSave={handleSaveSiteSettings}
          onClose={() => setIsSettingsModalOpen(false)}
        />
      )}

      {/* Quick-Open Command Palette (Cmd/Ctrl+K) */}
      {isQuickOpenVisible && (
        <QuickOpenModal
          files={files}
          onSelect={handleSelectDiagnosticFile}
          onClose={() => setIsQuickOpenVisible(false)}
        />
      )}
    </div>
  );
}
