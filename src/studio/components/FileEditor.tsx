import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Code,
  Copy,
  FileCode2,
  FileInput,
  FileText,
  GitBranch,
  ImagePlus,
  Info,
  Layers,
  LayoutTemplate,
  Sigma,
  Table,
  UploadCloud,
} from 'lucide-react';
import { isMarkdownFile } from '../../utils/paths.js';
import { isBinaryAsset, readFileContent } from '../utils/folderLoader.js';
import { HomepageBuilder } from './HomepageBuilder.js';

interface FileEditorProps {
  filePath: string;
  content: string;
  onChange: (newContent: string) => void;
  onUploadAsset?: (assetPath: string, assetContent: string) => void;
  focusLine?: { line: number; token: number } | null;
  editorMode?: 'markdown' | 'builder';
  onEditorModeChange?: (mode: 'markdown' | 'builder') => void;
}

interface MarkdownSnippet {
  id: string;
  label: string;
  title: string;
  icon: React.FC<{ className?: string }>;
  content: string;
  prependToTop?: boolean;
}

const MARKDOWN_SNIPPETS: MarkdownSnippet[] = [
  {
    id: 'callout',
    label: 'Callout',
    title: 'Insert tip callout block',
    icon: Info,
    content: '\n> [!TIP]\n> Add a helpful note or best practice here.\n',
  },
  {
    id: 'tabs',
    label: 'Code Tabs',
    title: 'Insert tabbed multi-language code block',
    icon: Layers,
    content:
      '\n:::tabs\n```bash [npm]\nnpm install @volulabs/voludoc\n```\n```bash [pnpm]\npnpm add @volulabs/voludoc\n```\n:::\n',
  },
  {
    id: 'mermaid',
    label: 'Mermaid',
    title: 'Insert Mermaid flowchart diagram',
    icon: GitBranch,
    content:
      '\n```mermaid\ngraph LR\n  A[Markdown] --> B[VoluDoc]\n  B --> C[Static Site]\n```\n',
  },
  {
    id: 'math',
    label: 'Math',
    title: 'Insert KaTeX math block',
    icon: Sigma,
    content: '\n$$\nE = mc^2\n$$\n',
  },
  {
    id: 'table',
    label: 'Table',
    title: 'Insert Markdown table',
    icon: Table,
    content:
      '\n| Feature | Status | Notes |\n| :--- | :---: | :--- |\n| Fast builds | Ready | Zero runtime JS |\n',
  },
  {
    id: 'include',
    label: 'Include',
    title: 'Insert reusable Markdown partial include',
    icon: FileInput,
    content: '\n<!-- @include: ./_partials/note.md -->\n',
  },
  {
    id: 'frontmatter',
    label: 'Frontmatter',
    title: 'Insert YAML frontmatter header at top of document',
    icon: FileCode2,
    prependToTop: true,
    content:
      '---\ntitle: Page Title\ndescription: Short page summary for SEO and cards\ntags:\n  - guide\n---\n\n',
  },
];

function sanitizeImageFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `image-${Date.now()}.png`;
}

function computeRelativeAssetMarkdownPath(currentFilePath: string, assetPath: string): string {
  const currClean = currentFilePath.replace(/^content\//, '');
  const assetClean = assetPath.replace(/^content\//, '');
  const depth = currClean.split('/').length - 1;
  const prefix = depth > 0 ? '../'.repeat(depth) : './';
  return `${prefix}${assetClean}`;
}

export const FileEditor: React.FC<FileEditorProps> = ({
  filePath,
  content,
  onChange,
  onUploadAsset,
  focusLine,
  editorMode,
  onEditorModeChange,
}) => {
  const isYaml = filePath.endsWith('.yaml') || filePath.endsWith('.yml');
  const isMd = isMarkdownFile(filePath);
  const isImageFile =
    isBinaryAsset(filePath) &&
    (content.startsWith('data:image/') || filePath.toLowerCase().endsWith('.svg'));

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [copiedImgMd, setCopiedImgMd] = useState(false);
  const [internalMode, setInternalMode] = useState<'markdown' | 'builder'>('markdown');

  const activeMode: 'markdown' | 'builder' = isMd ? (editorMode ?? internalMode) : 'markdown';
  const setActiveMode = (next: 'markdown' | 'builder') => {
    setInternalMode(next);
    onEditorModeChange?.(next);
  };

  const lineCount = content.split('\n').length;
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  // Jump cursor and scroll to target line when requested (e.g., clicking a diagnostic or Quick Open heading)
  useEffect(() => {
    if (!focusLine || !textareaRef.current) return;
    const targetLine = Math.max(1, Math.min(focusLine.line, lineCount));
    const lines = content.split('\n');
    let offset = 0;
    for (let i = 0; i < targetLine - 1; i++) {
      offset += lines[i].length + 1;
    }
    const lineLen = lines[targetLine - 1]?.length || 0;
    const textarea = textareaRef.current;
    textarea.focus();
    textarea.setSelectionRange(offset, offset + lineLen);
    const lineHeightPx = 24;
    const scrollTop = Math.max(0, (targetLine - 4) * lineHeightPx);
    textarea.scrollTop = scrollTop;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  }, [focusLine, filePath]);

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const insertTextAtCursor = (text: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      onChange(content + text);
      return;
    }
    const start = textarea.selectionStart ?? content.length;
    const end = textarea.selectionEnd ?? content.length;
    const nextContent = content.slice(0, start) + text + content.slice(end);
    onChange(nextContent);
    const nextCursor = start + text.length;
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleInsertSnippet = (snippet: MarkdownSnippet) => {
    if (snippet.prependToTop) {
      if (content.trimStart().startsWith('---')) {
        textareaRef.current?.focus();
        return;
      }
      onChange(snippet.content + content);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(0, 0);
          textareaRef.current.scrollTop = 0;
        }
      });
      return;
    }
    insertTextAtCursor(snippet.content);
  };

  const handleImageFiles = async (imageFiles: File[]) => {
    if (!onUploadAsset || imageFiles.length === 0) return;
    const insertedLines: string[] = [];

    for (const file of imageFiles) {
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|gif|webp|svg)$/i.test(file.name)) {
        continue;
      }
      try {
        const assetData = await readFileContent(file);
        const safeName = sanitizeImageFilename(file.name || `pasted-${Date.now()}.png`);
        const assetPath = `content/assets/${safeName}`;
        onUploadAsset(assetPath, assetData);
        const relMdPath = computeRelativeAssetMarkdownPath(filePath, assetPath);
        const alt = safeName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        insertedLines.push(`![${alt}](${relMdPath})`);
      } catch (err) {
        console.warn('Failed to import image:', err);
      }
    }

    if (insertedLines.length > 0 && isMd) {
      insertTextAtCursor(`\n${insertedLines.join('\n')}\n`);
    }
  };

  const handleEditorDragOver = (e: React.DragEvent) => {
    if (!onUploadAsset || !isMd) return;
    const items = Array.from(e.dataTransfer.items || []) as DataTransferItem[];
    const hasImage = items.some((item) => item.kind === 'file' && item.type.startsWith('image/'));
    if (hasImage) {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingImage(true);
    }
  };

  const handleEditorDragLeave = (e: React.DragEvent) => {
    if (isDraggingImage) {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingImage(false);
    }
  };

  const handleEditorDrop = async (e: React.DragEvent) => {
    if (!onUploadAsset || !isMd) return;
    const droppedAll = Array.from(e.dataTransfer.files || []) as File[];
    const droppedImages = droppedAll.filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(f.name)
    );
    if (droppedImages.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingImage(false);
      await handleImageFiles(droppedImages);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onUploadAsset || !isMd) return;
    const items = Array.from(e.clipboardData?.items || []) as DataTransferItem[];
    const pastedImages: File[] = [];
    for (const item of items) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          const ext = file.type.split('/')[1]?.replace('svg+xml', 'svg') || 'png';
          const named = new File([file], file.name || `screenshot-${Date.now()}.${ext}`, {
            type: file.type,
          });
          pastedImages.push(named);
        }
      }
    }
    if (pastedImages.length > 0) {
      e.preventDefault();
      await handleImageFiles(pastedImages);
    }
  };

  if (isImageFile) {
    const cleanRel = filePath.replace(/^content\//, '');
    const srcUrl = content.startsWith('data:image/')
      ? content
      : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(content)}`;
    const mdRef = `![${cleanRel.split('/').pop()?.replace(/\.[^.]+$/, '') || 'image'}](./${cleanRel})`;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 shrink-0">
          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
            {filePath}
          </span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(mdRef);
              setCopiedImgMd(true);
              setTimeout(() => setCopiedImgMd(false), 1800);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300/80 dark:hover:bg-slate-700 cursor-pointer"
          >
            {copiedImgMd ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            <span>{copiedImgMd ? 'Copied Markdown' : 'Copy Markdown Link'}</span>
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50/50 dark:bg-slate-900/30 overflow-auto">
          <img
            src={srcUrl}
            alt={cleanRel}
            className="max-w-full max-h-[65vh] rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm object-contain bg-white"
          />
          <p className="mt-3 text-xs font-mono text-slate-500">{mdRef}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleEditorDragOver}
      onDragLeave={handleEditorDragLeave}
      onDrop={handleEditorDrop}
      className="relative flex flex-col h-full bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800"
    >
      {/* Hidden image upload picker */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          const picked = Array.from(e.target.files || []) as File[];
          void handleImageFiles(picked);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Image Drop Overlay */}
      {isDraggingImage && (
        <div className="absolute inset-0 z-20 bg-blue-600/15 backdrop-blur-xs border-2 border-dashed border-blue-500 flex flex-col items-center justify-center pointer-events-none">
          <UploadCloud className="w-9 h-9 text-blue-600 dark:text-blue-400 mb-1.5" />
          <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
            Drop image to save in assets/ & insert link
          </p>
        </div>
      )}

      {/* Editor Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {isYaml ? (
            <Code className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : isMd ? (
            <FileText className="w-4 h-4 text-blue-500 shrink-0" />
          ) : (
            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
            {filePath}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isMd && (
            <div className="flex items-center bg-slate-200/80 dark:bg-slate-800 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveMode('markdown')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeMode === 'markdown'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Markdown
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('builder')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeMode === 'builder'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <LayoutTemplate className="w-3 h-3" />
                <span>Visual Builder</span>
              </button>
            </div>
          )}
          {activeMode !== 'builder' && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span>{isYaml ? 'YAML' : isMd ? 'Markdown' : 'Text'}</span>
              <span aria-hidden="true">·</span>
              <span>{lineCount} lines</span>
            </div>
          )}
        </div>
      </div>

      {activeMode === 'builder' ? (
        <div className="flex-1 overflow-hidden">
          <HomepageBuilder markdownContent={content} onChangeMarkdown={onChange} />
        </div>
      ) : (
        <>
          {/* Markdown Quick-Insert Snippet Toolbar */}
          {isMd && (
            <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 overflow-x-auto shrink-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                Insert
              </span>
              {MARKDOWN_SNIPPETS.map((snippet) => {
                const Icon = snippet.icon;
                return (
                  <button
                    key={snippet.id}
                    type="button"
                    title={snippet.title}
                    onClick={() => handleInsertSnippet(snippet)}
                    className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Icon className="w-3 h-3 text-slate-400" />
                    <span>{snippet.label}</span>
                  </button>
                );
              })}
              {onUploadAsset && (
                <button
                  type="button"
                  title="Upload or drag/paste an image into assets/"
                  onClick={() => imageInputRef.current?.click()}
                  className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <ImagePlus className="w-3 h-3 text-slate-400" />
                  <span>Image</span>
                </button>
              )}
            </div>
          )}

          {/* Editor Body */}
          <div className="flex-1 flex overflow-hidden font-mono text-xs leading-relaxed">
            {/* Line Numbers */}
            <div
              ref={gutterRef}
              className="w-10 select-none py-3 px-1.5 text-right text-slate-400 dark:text-slate-600 bg-slate-50/50 dark:bg-slate-900/30 border-r border-slate-100 dark:border-slate-900 overflow-hidden font-mono shrink-0"
            >
              {lineNumbers.map((num) => {
                const isHighlighted = focusLine?.line === num;
                return (
                  <div
                    key={num}
                    className={`leading-6 ${
                      isHighlighted ? 'text-blue-600 dark:text-blue-400 font-bold' : ''
                    }`}
                  >
                    {num}
                  </div>
                );
              })}
            </div>

            {/* Text Area */}
            <div className="flex-1 relative h-full">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => onChange(e.target.value)}
                onScroll={handleScroll}
                onPaste={handlePaste}
                spellCheck={false}
                className="w-full h-full p-3 font-mono text-xs leading-6 resize-none bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-0 selection:bg-blue-100 dark:selection:bg-blue-900"
                placeholder="Type Markdown or drop/paste an image directly..."
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
