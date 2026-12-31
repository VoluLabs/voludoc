import { normalizePath, stripMarkdownExtension } from '../utils/paths.js';
import { generateSlug, humanizeName } from '../utils/strings.js';
import { getAllFiles } from './content-tree.js';
import { calculateReadingTime, extractExcerpt, extractHeadings } from './markdown-structure.js';
import type {
  CollectionFilter,
  CollectionQuery,
  CollectionSort,
  ContentKind,
  FileNode,
  FolderNode,
  ResolvedCollection,
  ResolvedContent,
  ResolvedPage,
  ResolvedPost,
} from './types.js';

/**
 * Extracts numeric ordering prefix from a name if present (e.g., "01-intro" -> 1).
 */
export function extractFilesystemOrder(name: string): number | undefined {
  const match = name.match(/^(\d+)[-_.]/);
  if (match && match[1]) {
    const parsed = parseInt(match[1], 10);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

/**
 * Resolves canonical content semantics for all Markdown files in the content tree.
 * Enforces strict architectural separation:
 * Canonical content metadata is determined by Markdown frontmatter and filesystem defaults ONLY.
 * Navigation configuration overrides do not mutate canonical content metadata.
 */
export function resolveContentItems(root: FolderNode): ResolvedContent[] {
  const allFiles = getAllFiles(root);
  const resolvedList: ResolvedContent[] = [];

  for (const file of allFiles) {
    const item = resolveSingleFile(file);
    resolvedList.push(item);
  }

  return resolvedList;
}

/**
 * Resolves a single FileNode into a typed ResolvedContent item.
 */
export function resolveSingleFile(file: FileNode): ResolvedContent {
  const fm = file.frontmatter || {};
  const normRel = normalizePath(file.relativePath);
  const canonicalId = stripMarkdownExtension(normRel) || normRel;

  // 1. Kind (default: 'page')
  const kind: ContentKind = (fm.kind as ContentKind) || 'page';

  // 2. Title (Frontmatter > Filesystem Default)
  let title: string;
  if (fm.title !== undefined && String(fm.title).trim() !== '') {
    title = String(fm.title).trim();
  } else {
    title = humanizeName(file.name);
  }

  // 3. Description (Frontmatter > None)
  let description: string | undefined = undefined;
  if (fm.description !== undefined && String(fm.description).trim() !== '') {
    description = String(fm.description).trim();
  }

  // 4. Slug (Frontmatter > Filesystem Default)
  let slug: string;
  if (fm.slug !== undefined && String(fm.slug).trim() !== '') {
    slug = String(fm.slug).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  } else {
    slug = file.slug;
  }

  // 5. Layout (Frontmatter > undefined)
  const layout = fm.layout ? String(fm.layout).trim() : undefined;

  // 6. Order (Frontmatter > Filesystem Prefix)
  let order: number | undefined = undefined;
  if (fm.order !== undefined && typeof fm.order === 'number') {
    order = fm.order;
  } else {
    const fsOrder = extractFilesystemOrder(file.name);
    if (fsOrder !== undefined) {
      order = fsOrder;
    }
  }

  // 7. Hidden (Frontmatter > false)
  const hidden = fm.hidden !== undefined ? Boolean(fm.hidden) : false;

  // 8. Extract Table of Contents (TOC) from Markdown
  const toc = extractHeadings(file.content);

  // 9. Extract Excerpt (Frontmatter description > Auto-extracted first paragraph)
  let excerpt = description;
  if (!excerpt) {
    const autoExcerpt = extractExcerpt(file.content);
    if (autoExcerpt) {
      excerpt = autoExcerpt;
    }
  }

  // 10. Compute Reading Time Metrics
  const readingTime = calculateReadingTime(file.content);

  const base = {
    id: canonicalId,
    sourcePath: file.sourcePath,
    relativePath: file.relativePath,
    slug,
    title,
    description,
    excerpt,
    layout,
    content: file.content,
    frontmatter: fm,
    order,
    hidden,
    toc,
    readingTime,
    links: [] as string[],
    backlinks: [] as string[],
  };

  if (kind === 'post') {
    const postItem: ResolvedPost = {
      ...base,
      kind: 'post',
      publishedAt: fm.publishedAt ? String(fm.publishedAt) : undefined,
      categories: Array.isArray(fm.categories) ? (fm.categories as string[]) : [],
      tags: Array.isArray(fm.tags) ? (fm.tags as string[]) : [],
    };
    return postItem;
  }

  if (kind === 'collection') {
    const nested =
      fm.query && typeof fm.query === 'object' ? (fm.query as Record<string, unknown>) : {};
    const query: CollectionQuery = {
      filter: (fm.filter as CollectionFilter) || (nested.filter as CollectionFilter) || undefined,
      sort: (fm.sort as CollectionSort) || (nested.sort as CollectionSort) || undefined,
      limit:
        typeof fm.limit === 'number'
          ? fm.limit
          : typeof nested.limit === 'number'
          ? nested.limit
          : undefined,
      pageSize:
        typeof fm.pageSize === 'number'
          ? fm.pageSize
          : typeof nested.pageSize === 'number'
          ? nested.pageSize
          : undefined,
    };

    const collectionItem: ResolvedCollection = {
      ...base,
      kind: 'collection',
      query,
      items: [], // Populated by collection-resolver
    };
    return collectionItem;
  }

  const pageItem: ResolvedPage = {
    ...base,
    kind: 'page',
  };
  return pageItem;
}

// Backwards-compatible export
export function resolveContentMetadata(root: FolderNode) {
  const resolvedList = resolveContentItems(root);
  const resolvedMap = new Map<string, ResolvedContent>();
  for (const item of resolvedList) {
    resolvedMap.set(item.id, item);
    resolvedMap.set(item.relativePath, item);
  }
  return { resolvedList, resolvedMap };
}
