import { normalizePath } from '../utils/paths.js';
import type { ContentNode, Diagnostic, FileNode, FolderNode } from './types.js';

const INCLUDE_DIRECTIVE_RE = /^([ \t]*)<!--\s*@include:\s*([^\s>][^>]*?)\s*-->[ \t]*$/;
const MAX_INCLUDE_DEPTH = 10;

export interface IncludeExpansionResult {
  contentTree: FolderNode;
  diagnostics: Diagnostic[];
}

/**
 * Checks whether a relative path belongs to a partial file or folder (segment starting with `_`),
 * such as `_partials/install.md` or `guides/_note.md`.
 * Partials can be included into pages via `<!-- @include: ... -->` without becoming standalone pages.
 */
export function isPartialPath(relativePath: string): boolean {
  const norm = normalizePath(relativePath);
  if (!norm) return false;
  return norm.split('/').some((seg) => seg.startsWith('_'));
}

function collectAllFiles(folder: FolderNode, map: Map<string, FileNode>): void {
  for (const child of folder.children) {
    if (child.type === 'folder') {
      collectAllFiles(child, map);
    } else if (child.type === 'file') {
      map.set(normalizePath(child.relativePath), child);
    }
  }
}

/**
 * Resolves an include target path relative to the current markdown file or content root.
 * Returns null if the target attempts to traverse above the content root.
 */
function resolveIncludePath(currentRelPath: string, rawTarget: string): string | null {
  const trimmed = rawTarget.trim().replace(/^['"]|['"]$/g, '');
  if (!trimmed) return null;

  let segments: string[];
  if (trimmed.startsWith('/')) {
    segments = trimmed.slice(1).split('/');
  } else {
    const currentParts = normalizePath(currentRelPath).split('/');
    currentParts.pop(); // remove filename
    segments = [...currentParts, ...trimmed.split('/')];
  }

  const resolved: string[] = [];
  for (const seg of segments) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (resolved.length === 0) {
        return null; // Attempted traversal outside content root
      }
      resolved.pop();
    } else {
      resolved.push(seg);
    }
  }

  return resolved.join('/');
}

function expandContentRecursive(
  file: FileNode,
  fileMap: Map<string, FileNode>,
  stack: string[],
  diagnostics: Diagnostic[],
  depth: number
): string {
  const lines = file.content.split(/\r?\n/);
  const output: string[] = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Track fenced code blocks so tutorial examples of <!-- @include: ... --> are preserved literally
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && trimmed.slice(marker.length).trim() === '') {
        inFence = false;
      }
      output.push(line);
      continue;
    }

    if (inFence) {
      output.push(line);
      continue;
    }

    const match = line.match(INCLUDE_DIRECTIVE_RE);
    if (!match) {
      output.push(line);
      continue;
    }

    const indent = match[1] || '';
    const rawTarget = match[2].trim();
    const resolvedPath = resolveIncludePath(file.relativePath, rawTarget);

    if (!resolvedPath) {
      diagnostics.push({
        level: 'warning',
        rule: 'include-invalid-path',
        sourcePath: file.relativePath,
        targetPath: rawTarget,
        line: i + 1,
        message: `Invalid include path "${rawTarget}" (cannot traverse outside content root).`,
        suggestion: 'Use a relative path inside your content directory, e.g. ./_partials/snippet.md.',
      });
      output.push(line);
      continue;
    }

    const targetFile =
      fileMap.get(resolvedPath) ||
      (!resolvedPath.endsWith('.md') ? fileMap.get(`${resolvedPath}.md`) : undefined);

    if (!targetFile) {
      diagnostics.push({
        level: 'warning',
        rule: 'include-not-found',
        sourcePath: file.relativePath,
        targetPath: resolvedPath,
        line: i + 1,
        message: `Included file "${rawTarget}" was not found (resolved to "${resolvedPath}").`,
        suggestion: `Create "${resolvedPath}" or update the @include directive path.`,
      });
      output.push(line);
      continue;
    }

    const targetKey = normalizePath(targetFile.relativePath);
    if (stack.includes(targetKey) || depth >= MAX_INCLUDE_DEPTH) {
      diagnostics.push({
        level: 'error',
        rule: 'include-cycle',
        sourcePath: file.relativePath,
        targetPath: targetKey,
        line: i + 1,
        message: `Circular @include detected involving "${targetKey}".`,
        suggestion: 'Remove the recursive @include cycle between partial files.',
      });
      output.push(line);
      continue;
    }

    const expanded = expandContentRecursive(
      targetFile,
      fileMap,
      [...stack, targetKey],
      diagnostics,
      depth + 1
    );

    if (indent) {
      output.push(
        expanded
          .split(/\r?\n/)
          .map((l) => (l ? `${indent}${l}` : l))
          .join('\n')
      );
    } else {
      output.push(expanded);
    }
  }

  return output.join('\n');
}

function transformFolder(
  folder: FolderNode,
  fileMap: Map<string, FileNode>,
  diagnostics: Diagnostic[]
): FolderNode {
  const newChildren: ContentNode[] = [];

  for (const child of folder.children) {
    if (child.type === 'folder') {
      // Skip `_partials` / `_snippets` folders from final published page tree
      if (child.name.startsWith('_')) {
        continue;
      }
      newChildren.push(transformFolder(child, fileMap, diagnostics));
    } else if (child.type === 'file') {
      // Skip partial markdown files (leading underscore) from standalone output
      if (isPartialPath(child.relativePath)) {
        continue;
      }
      const expandedContent = expandContentRecursive(
        child,
        fileMap,
        [normalizePath(child.relativePath)],
        diagnostics,
        0
      );
      newChildren.push({
        ...child,
        content: expandedContent,
      });
    } else {
      newChildren.push(child);
    }
  }

  return {
    ...folder,
    children: newChildren,
  };
}

/**
 * Expands `<!-- @include: path/to/_partial.md -->` directives across all Markdown files
 * and excludes `_`-prefixed partial files/folders from standalone page generation.
 */
export function expandMarkdownIncludes(root: FolderNode): IncludeExpansionResult {
  const fileMap = new Map<string, FileNode>();
  collectAllFiles(root, fileMap);

  const diagnostics: Diagnostic[] = [];
  const contentTree = transformFolder(root, fileMap, diagnostics);

  return { contentTree, diagnostics };
}
