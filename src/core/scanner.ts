import {
  getBaseName,
  getFileExtension,
  getMimeType,
  isConfigFile,
  isMarkdownFile,
  joinPaths,
  normalizePath,
} from '../utils/paths.js';
import { generateSlug } from '../utils/strings.js';
import { parseMarkdown } from './markdown.js';
import type { AssetNode, ContentNode, FileNode, FolderNode } from './types.js';

const IGNORED_NAMES = new Set(['.git', 'node_modules', '.DS_Store', 'Thumbs.db']);
const TEXT_ASSET_EXTENSIONS = new Set(['.css', '.js', '.mjs', '.html', '.htm', '.svg', '.json', '.txt']);
const MAX_INLINE_TEXT_ASSET_BYTES = 2 * 1024 * 1024; // 2 MB cap for reading text assets into memory

/**
 * Checks whether a file or directory name should be ignored.
 */
export function shouldIgnore(name: string): boolean {
  if (!name) return true;
  if (IGNORED_NAMES.has(name)) return true;
  // Allow .voludoc folder for in-repo custom themes, layouts, and components
  if (name === '.voludoc') return false;
  // Ignore hidden files and directories
  if (name.startsWith('.') && name !== '.' && name !== '..') return true;
  return false;
}

/**
 * Scans a physical filesystem directory and builds a normalized ContentNode tree.
 * Available in Node.js runtime.
 */
export async function scanDirectory(contentDir: string): Promise<FolderNode> {
  if (typeof process === 'undefined' || !process.versions?.node) {
    throw new Error('Physical filesystem scanning is only supported in Node.js runtime.');
  }

  const fs = await import('node:fs');
  const path = await import('node:path');

  const resolvedRoot = path.resolve(contentDir);
  if (!fs.existsSync(resolvedRoot)) {
    throw new Error(`Input directory not found: ${contentDir} (resolved to ${resolvedRoot})`);
  }

  const stat = fs.statSync(resolvedRoot);
  if (!stat.isDirectory()) {
    throw new Error(`Input path is not a directory: ${contentDir}`);
  }

  return scanDirRecursiveNode(resolvedRoot, resolvedRoot, '', fs, path);
}

function scanDirRecursiveNode(
  currentAbsPath: string,
  rootAbsPath: string,
  currentRelPath: string,
  fs: typeof import('node:fs'),
  path: typeof import('node:path')
): FolderNode {
  const folderName = path.basename(currentAbsPath);
  const normalizedRel = normalizePath(currentRelPath);
  const folderId = normalizedRel || 'root';

  const folderNode: FolderNode = {
    id: folderId,
    type: 'folder',
    name: folderName,
    sourcePath: currentAbsPath,
    relativePath: normalizedRel,
    children: [],
  };

  let entries: import('node:fs').Dirent[] = [];
  try {
    entries = fs.readdirSync(currentAbsPath, { withFileTypes: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read directory at ${currentAbsPath}: ${msg}`);
  }

  for (const entry of entries) {
    if (shouldIgnore(entry.name)) {
      continue;
    }

    const entryAbsPath = path.join(currentAbsPath, entry.name);
    const entryRelPath = normalizePath(path.join(normalizedRel, entry.name));

    if (entry.isDirectory()) {
      const subFolder = scanDirRecursiveNode(entryAbsPath, rootAbsPath, entryRelPath, fs, path);
      folderNode.children.push(subFolder);
    } else if (entry.isFile()) {
      if (isMarkdownFile(entry.name)) {
        try {
          const rawContent = fs.readFileSync(entryAbsPath, 'utf-8');
          const { frontmatter, content } = parseMarkdown(rawContent, entryRelPath);
          const slug = generateSlug(entryRelPath);

          const fileNode: FileNode = {
            id: entryRelPath,
            type: 'file',
            name: entry.name,
            sourcePath: entryAbsPath,
            relativePath: entryRelPath,
            slug,
            content,
            rawContent,
            frontmatter,
          };

          folderNode.children.push(fileNode);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          throw new Error(`Failed to process markdown file ${entryRelPath}: ${msg}`);
        }
      } else if (!isConfigFile(entry.name)) {
        // Collect non-markdown media and static assets
        const ext = getFileExtension(entry.name).toLowerCase();
        const mimeType = getMimeType(entry.name);
        let size = 0;
        try {
          const stats = fs.statSync(entryAbsPath);
          size = stats.size;
        } catch {
          // Ignore size read error
        }

        // Load UTF-8 content for text/template customization files (custom CSS/JS, HTML layouts/components, SVGs, theme.json)
        let rawContent: string | undefined;
        if (TEXT_ASSET_EXTENSIONS.has(ext) && size <= MAX_INLINE_TEXT_ASSET_BYTES) {
          try {
            rawContent = fs.readFileSync(entryAbsPath, 'utf-8');
          } catch {
            // Keep rawContent undefined if unreadable
          }
        }

        const assetNode: AssetNode = {
          id: entryRelPath,
          type: 'asset',
          name: entry.name,
          sourcePath: entryAbsPath,
          relativePath: entryRelPath,
          extension: ext,
          mimeType,
          size,
          ...(rawContent !== undefined ? { rawContent } : {}),
        };

        folderNode.children.push(assetNode);
      }
    }
  }

  return folderNode;
}

/**
 * Scans an in-memory virtual filesystem map and builds a normalized ContentNode tree.
 * Useful for browser playground, unit testing, and isolated environments.
 */
export function scanVirtualFiles(virtualFiles: Record<string, string>, rootDir = 'content'): FolderNode {
  const normalizedRoot = normalizePath(rootDir);
  const rootNode: FolderNode = {
    id: 'root',
    type: 'folder',
    name: normalizedRoot || 'content',
    sourcePath: normalizedRoot,
    relativePath: '',
    children: [],
  };

  // Collect all files (markdown and assets)
  const fileEntries: Array<{ relPath: string; content: string; isMarkdown: boolean }> = [];

  for (const [rawPath, content] of Object.entries(virtualFiles)) {
    const norm = normalizePath(rawPath);
    let rel = norm;

    if (normalizedRoot && (norm === normalizedRoot || norm.startsWith(`${normalizedRoot}/`))) {
      rel = norm === normalizedRoot ? '' : norm.slice(normalizedRoot.length + 1);
    }

    if (!rel) continue;

    // Check if ignored
    const parts = rel.split('/');
    if (parts.some((p) => shouldIgnore(p))) continue;

    const fileName = parts[parts.length - 1];
    if (isConfigFile(fileName)) continue;

    const isMarkdown = isMarkdownFile(fileName);
    fileEntries.push({ relPath: rel, content, isMarkdown });
  }

  // Build tree from relative paths
  for (const { relPath, content, isMarkdown } of fileEntries) {
    const segments = relPath.split('/');
    let currentFolder = rootNode;
    let currentPathAcc = '';

    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i];
      currentPathAcc = currentPathAcc ? `${currentPathAcc}/${seg}` : seg;

      let childFolder = currentFolder.children.find(
        (c): c is FolderNode => c.type === 'folder' && c.name === seg
      );

      if (!childFolder) {
        childFolder = {
          id: currentPathAcc,
          type: 'folder',
          name: seg,
          sourcePath: currentPathAcc,
          relativePath: currentPathAcc,
          children: [],
        };
        currentFolder.children.push(childFolder);
      }
      currentFolder = childFolder;
    }

    const fileName = segments[segments.length - 1];

    if (isMarkdown) {
      const { frontmatter, content: bodyContent } = parseMarkdown(content, relPath);
      const slug = generateSlug(relPath);

      const fileNode: FileNode = {
        id: relPath,
        type: 'file',
        name: fileName,
        sourcePath: relPath,
        relativePath: relPath,
        slug,
        content: bodyContent,
        rawContent: content,
        frontmatter,
      };

      currentFolder.children.push(fileNode);
    } else {
      const ext = getFileExtension(fileName);
      const mimeType = getMimeType(fileName);
      const size = content ? (typeof content === 'string' ? new TextEncoder().encode(content).length : 0) : 0;

      const assetNode: AssetNode = {
        id: relPath,
        type: 'asset',
        name: fileName,
        sourcePath: relPath,
        relativePath: relPath,
        extension: ext,
        mimeType,
        size,
        rawContent: content,
      };

      currentFolder.children.push(assetNode);
    }
  }

  return rootNode;
}
