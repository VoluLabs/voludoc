import { normalizePath, stripMarkdownExtension } from '../utils/paths.js';
import type { AssetNode, ContentNode, FileNode, FolderNode } from './types.js';

/**
 * Flattens all nodes (both folders and files) in a ContentNode tree.
 */
export function flattenNodes(root: FolderNode): ContentNode[] {
  const result: ContentNode[] = [];

  function traverse(node: ContentNode) {
    result.push(node);
    if (node.type === 'folder') {
      for (const child of node.children) {
        traverse(child);
      }
    }
  }

  traverse(root);
  return result;
}

/**
 * Retrieves all file nodes (markdown documents) from a ContentNode tree.
 */
export function getAllFiles(root: FolderNode): FileNode[] {
  return flattenNodes(root).filter((node): node is FileNode => node.type === 'file');
}

/**
 * Retrieves all media and non-markdown asset nodes from a ContentNode tree.
 */
export function getAllAssets(root: FolderNode): AssetNode[] {
  return flattenNodes(root).filter((node): node is AssetNode => node.type === 'asset');
}

/**
 * Retrieves all folder nodes from a ContentNode tree.
 */
export function getAllFolders(root: FolderNode): FolderNode[] {
  return flattenNodes(root).filter((node): node is FolderNode => node.type === 'folder');
}

/**
 * Finds a node by ID.
 */
export function findNodeById(root: FolderNode, id: string): ContentNode | undefined {
  return flattenNodes(root).find((node) => node.id === id);
}

/**
 * Finds a node matching a given relative source path or slug.
 * Flexible matching supports:
 * - exact relativePath: "tutorials/basic.md"
 * - folder relativePath: "tutorials" or "tutorials/"
 * - extensionless path: "tutorials/basic"
 * - slug: "tutorials/basic"
 */
export function findNodeByPath(root: FolderNode, targetPath: string): ContentNode | undefined {
  const norm = normalizePath(targetPath);
  const normWithoutExt = stripMarkdownExtension(norm);
  const all = flattenNodes(root);

  // 1. Exact match on relativePath
  const exact = all.find((n) => normalizePath(n.relativePath) === norm);
  if (exact) return exact;

  // 2. Extensionless match on relativePath
  const extMatch = all.find((n) => stripMarkdownExtension(normalizePath(n.relativePath)) === normWithoutExt);
  if (extMatch) return extMatch;

  // 3. Match on slug (for FileNode)
  const slugMatch = all.find((n) => n.type === 'file' && (n.slug === norm || n.slug === normWithoutExt));
  if (slugMatch) return slugMatch;

  // 4. Match on node name
  const nameMatch = all.find(
    (n) => n.name === norm || stripMarkdownExtension(n.name) === normWithoutExt
  );
  if (nameMatch) return nameMatch;

  return undefined;
}
