import { loadConfig } from '../config/loader.js';
import { resolveAssets } from './asset-resolver.js';
import { resolveCollections } from './collection-resolver.js';
import { InMemoryContentIndex } from './content-index.js';
import { getAllFolders } from './content-tree.js';
import { auditContentQuality } from './diagnostics-reporter.js';
import { expandMarkdownIncludes } from './includes.js';
import { resolveLinkGraph } from './link-resolver.js';
import { generateNavigationTree } from './navigation.js';
import { resolveContentItems } from './resolver.js';
import { scanDirectory, scanVirtualFiles } from './scanner.js';
import { generateSearchIndex } from './search-index.js';
import type {
  AssetManifestItem,
  CompilationResult,
  CompilerOptions,
  ContentManifest,
  Diagnostic,
  FolderNode,
  ManifestStats,
  ResolvedContent,
  SearchIndexConfig,
} from './types.js';

/**
 * Computes statistics from the resolved content list, content tree, and assets.
 */
function computeStats(
  root: FolderNode,
  resolvedList: ResolvedContent[],
  brokenLinks: number = 0,
  totalAssets: number = 0,
  searchRecords: number = 0
): ManifestStats {
  let totalPages = 0;
  let totalPosts = 0;
  let totalCollections = 0;
  let hiddenPages = 0;

  for (const item of resolvedList) {
    if (item.kind === 'page') {
      totalPages++;
    } else if (item.kind === 'post') {
      totalPosts++;
    } else if (item.kind === 'collection') {
      totalCollections++;
    }

    if (item.hidden) {
      hiddenPages++;
    }
  }

  // Count distinct folder sections (excluding root container if empty relativePath)
  const allFolders = getAllFolders(root);
  const totalSections = allFolders.filter((f) => f.relativePath).length;

  return {
    totalPages,
    totalPosts,
    totalCollections,
    totalSections,
    hiddenPages,
    brokenLinks,
    totalAssets,
    searchRecords,
  };
}

/**
 * Compiles a folder of Markdown files into a normalized content manifest and navigation tree.
 * Enforces the staged pipeline:
 * Filesystem -> Content Tree -> Page Semantics (Content Index) -> Collections -> Assets & Link Resolution -> Navigation -> Search Index -> Quality Auditing -> Compiled Site Model
 */
export async function compileContent(options: CompilerOptions): Promise<CompilationResult> {
  const { contentDir, configPath, outputPath, searchIndexPath, generateSearchIndex: forceSearchIndex, virtualFiles } = options;

  // 1. Filesystem scanner -> Normalized Content Tree (with FileNodes & AssetNodes)
  let rawContentTree: FolderNode;
  if (virtualFiles) {
    rawContentTree = scanVirtualFiles(virtualFiles, contentDir);
  } else {
    rawContentTree = await scanDirectory(contentDir);
  }

  // 1b. Expand reusable Markdown includes (<!-- @include: ./_partials/... -->) & filter partials
  const { contentTree, diagnostics: includeDiagnostics } = expandMarkdownIncludes(rawContentTree);

  // 2. Configuration loader -> SiteConfig
  const { config, configPath: loadedConfigPath } = loadConfig(contentDir, configPath, virtualFiles);

  // 3. Resolve Media & Static Assets
  const initialAssets = resolveAssets(contentTree);

  // 4. Resolve Content Semantics (Frontmatter + Filesystem defaults + TOC + Excerpt)
  const initialContentList = resolveContentItems(contentTree);

  // 5. Build Initial Content Index
  const initialIndex = new InMemoryContentIndex(initialContentList);

  // 6. Resolve Collections (Collection queries executed against ContentIndex)
  const collectionResolvedList = resolveCollections(initialContentList, initialIndex);

  // 7. Build Content Index with collection items
  const indexedList = new InMemoryContentIndex(collectionResolvedList);

  // 8. Resolve Link Graph, Image Assets & Internal Link Integrity Check
  const {
    contentList: linkedContentList,
    assets: resolvedAssets,
    diagnostics: linkDiagnostics,
    brokenLinkCount,
  } = resolveLinkGraph(collectionResolvedList, indexedList, config, initialAssets);

  // 9. Content Quality Audit (checks orphan docs, empty bodies, duplicate slugs, missing titles)
  const auditDiagnostics = auditContentQuality(linkedContentList, config);
  const allDiagnostics = [...includeDiagnostics, ...linkDiagnostics, ...auditDiagnostics];

  // 10. Build Final Content Index with full link graph
  const finalIndex = new InMemoryContentIndex(linkedContentList);

  // 11. Generate Presentation Navigation Tree
  const navigation = generateNavigationTree(contentTree, finalIndex, config);

  // 12. Generate Search Index (headings, snippets, keywords)
  const searchConfig: SearchIndexConfig | undefined =
    typeof forceSearchIndex === 'object'
      ? forceSearchIndex
      : forceSearchIndex === false
      ? { enabled: false }
      : config.search;

  const searchRecords = generateSearchIndex(linkedContentList, config, searchConfig);

  // 13. Statistics calculation
  const stats = computeStats(
    contentTree,
    linkedContentList,
    brokenLinkCount,
    resolvedAssets.length,
    searchRecords.length
  );

  // 14. Build Content Manifest
  const manifest: ContentManifest = {
    title: config.title || 'Documentation',
    description: config.description,
    baseUrl: config.baseUrl,
    generatedAt: new Date().toISOString(),
    stats,
    content: linkedContentList,
    assets: resolvedAssets.length > 0 ? resolvedAssets : undefined,
    navigation,
    searchIndex: searchRecords.length > 0 ? searchRecords : undefined,
    diagnostics: allDiagnostics.length > 0 ? allDiagnostics : undefined,
    siteConfig: config,
  };

  // 15. Write to output file if requested (Node.js runtime only)
  if (!virtualFiles && typeof process !== 'undefined' && process.versions?.node) {
    const fs = await import('node:fs');
    const path = await import('node:path');

    if (outputPath) {
      const resolvedOutputPath = path.resolve(outputPath);
      const parentDir = path.dirname(resolvedOutputPath);
      if (!fs.existsSync(parentDir)) {
        fs.mkdirSync(parentDir, { recursive: true });
      }
      const manifestJson = JSON.stringify(manifest, null, 2);
      fs.writeFileSync(resolvedOutputPath, manifestJson, 'utf-8');
    }

    if (searchIndexPath && searchRecords.length > 0) {
      const resolvedSearchPath = path.resolve(searchIndexPath);
      const searchParentDir = path.dirname(resolvedSearchPath);
      if (!fs.existsSync(searchParentDir)) {
        fs.mkdirSync(searchParentDir, { recursive: true });
      }
      fs.writeFileSync(resolvedSearchPath, JSON.stringify(searchRecords, null, 2), 'utf-8');
    }
  }

  return {
    manifest,
    contentTree,
    contentIndex: finalIndex,
    assets: resolvedAssets,
    searchIndex: searchRecords,
    diagnostics: allDiagnostics,
    config,
    configPath: loadedConfigPath,
  };
}
