import { getAllAssets } from './content-tree.js';
import { getDirName, joinPaths, normalizePath } from '../utils/paths.js';
import type { AssetManifestItem, FolderNode } from './types.js';

/**
 * Extracts and canonicalizes all media and static assets from a scanned ContentNode tree.
 */
export function resolveAssets(root: FolderNode): AssetManifestItem[] {
  const assetNodes = getAllAssets(root);

  return assetNodes.map((node) => {
    const item: AssetManifestItem = {
      id: node.relativePath,
      sourcePath: node.sourcePath,
      relativePath: node.relativePath,
      name: node.name,
      extension: node.extension,
      mimeType: node.mimeType,
      size: node.size,
      rawContent: node.rawContent,
      referencedBy: [],
    };
    return item;
  });
}

/**
 * Finds an asset by target path, resolving relative paths from the referencing document.
 */
export function findAssetByPath(
  assets: AssetManifestItem[],
  targetPath: string,
  fromDocumentRelPath?: string
): AssetManifestItem | undefined {
  if (!targetPath) return undefined;

  let cleanTarget = targetPath.trim();

  // Strip query strings or hash anchors if any (e.g. image.png?v=1 or diagram.svg#layer1)
  const queryIndex = cleanTarget.indexOf('?');
  if (queryIndex !== -1) {
    cleanTarget = cleanTarget.slice(0, queryIndex);
  }
  const hashIndex = cleanTarget.indexOf('#');
  if (hashIndex !== -1) {
    cleanTarget = cleanTarget.slice(0, hashIndex);
  }

  const norm = normalizePath(cleanTarget);

  // 1. Direct match on relativePath or id
  const directMatch = assets.find((a) => a.relativePath === norm || a.id === norm);
  if (directMatch) return directMatch;

  // 2. Relative resolution from source document
  if (fromDocumentRelPath && (norm.startsWith('./') || norm.startsWith('../') || !norm.startsWith('/'))) {
    const docDir = getDirName(fromDocumentRelPath);
    const resolvedRel = normalizePath(joinPaths(docDir, norm));
    const relMatch = assets.find((a) => a.relativePath === resolvedRel || a.id === resolvedRel);
    if (relMatch) return relMatch;
  }

  // 3. Fallback matching without leading slashes
  const strippedNorm = norm.replace(/^\/+/, '');
  const strippedMatch = assets.find((a) => a.relativePath === strippedNorm || a.id === strippedNorm);
  if (strippedMatch) return strippedMatch;

  // 4. Match by filename end if unique
  const filename = norm.split('/').pop();
  if (filename) {
    const filenameMatches = assets.filter((a) => a.name === filename);
    if (filenameMatches.length === 1) {
      return filenameMatches[0];
    }
  }

  return undefined;
}
