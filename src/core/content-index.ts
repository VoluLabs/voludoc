import { normalizePath, stripMarkdownExtension } from '../utils/paths.js';
import type { ContentIndex, ContentKind, ResolvedContent } from './types.js';

/**
 * In-memory implementation of the ContentIndex interface.
 * Stores canonical semantic content items and enables fast ID, path, and kind lookups.
 */
export class InMemoryContentIndex implements ContentIndex {
  private items: ResolvedContent[];
  private idMap: Map<string, ResolvedContent>;
  private pathMap: Map<string, ResolvedContent>;

  constructor(items: ResolvedContent[]) {
    this.items = [...items];
    this.idMap = new Map();
    this.pathMap = new Map();

    for (const item of this.items) {
      this.indexItem(item);
    }
  }

  private indexItem(item: ResolvedContent): void {
    const normRel = normalizePath(item.relativePath);
    const normWithoutExt = stripMarkdownExtension(normRel);

    this.idMap.set(item.id, item);
    this.pathMap.set(normRel, item);
    this.pathMap.set(normWithoutExt, item);

    if (item.slug) {
      this.pathMap.set(item.slug, item);
    }
  }

  getById(id: string): ResolvedContent | undefined {
    return this.idMap.get(id);
  }

  getByPath(pathOrSlug: string): ResolvedContent | undefined {
    if (!pathOrSlug) return undefined;
    const norm = normalizePath(pathOrSlug);
    const withoutExt = stripMarkdownExtension(norm);

    return this.idMap.get(pathOrSlug) ||
      this.idMap.get(norm) ||
      this.idMap.get(withoutExt) ||
      this.pathMap.get(norm) ||
      this.pathMap.get(withoutExt) ||
      this.pathMap.get(pathOrSlug);
  }

  all(): ResolvedContent[] {
    return [...this.items];
  }

  findByKind(kind: ContentKind): ResolvedContent[] {
    return this.items.filter((item) => item.kind === kind);
  }
}
