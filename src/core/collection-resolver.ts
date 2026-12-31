import type {
  CollectionPage,
  CollectionPagination,
  CollectionQuery,
  ContentIndex,
  ResolvedCollection,
  ResolvedContent,
  ResolvedPost,
} from './types.js';

/**
 * Builds deterministic pagination chunks for collection items.
 */
export function buildCollectionPagination(itemIds: string[], pageSize: number): CollectionPagination {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = itemIds.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const pages: CollectionPage[] = [];

  for (let p = 1; p <= totalPages; p++) {
    const startIdx = (p - 1) * safePageSize;
    const endIdx = startIdx + safePageSize;
    const pageItemIds = itemIds.slice(startIdx, endIdx);

    pages.push({
      pageNumber: p,
      itemIds: pageItemIds,
      hasNextPage: p < totalPages,
      hasPrevPage: p > 1,
    });
  }

  return {
    pageSize: safePageSize,
    totalPages,
    totalItems,
    pages,
  };
}

/**
 * Resolves collection queries against a ContentIndex.
 * Updates all collection nodes with their matching resolved content IDs and optional pagination.
 */
export function resolveCollections(
  contentList: ResolvedContent[],
  index: ContentIndex
): ResolvedContent[] {
  return contentList.map((item) => {
    if (item.kind !== 'collection') {
      return item;
    }

    const matchingIds = queryCollectionItems(item, index);

    const pageSize =
      typeof item.query?.pageSize === 'number' && item.query.pageSize > 0
        ? item.query.pageSize
        : typeof item.frontmatter?.pageSize === 'number' && (item.frontmatter.pageSize as number) > 0
        ? (item.frontmatter.pageSize as number)
        : undefined;

    let pagination: CollectionPagination | undefined;
    if (pageSize !== undefined) {
      pagination = buildCollectionPagination(matchingIds, pageSize);
    }

    const updatedCollection: ResolvedCollection = {
      ...item,
      items: matchingIds,
      pagination,
    };
    return updatedCollection;
  });
}

/**
 * Executes a collection query against the ContentIndex and returns matching resolved content items.
 * Operates purely on indexed semantic content metadata.
 */
export function executeCollectionQuery(
  query: CollectionQuery = {},
  index: ContentIndex,
  selfId?: string
): ResolvedContent[] {
  const filter = query.filter || {};
  const sort = query.sort;
  const limit = query.limit;

  const allItems = index.all();

  // 1. Filter phase
  const filtered = allItems.filter((candidate) => {
    // Self-reference protection
    if (selfId && candidate.id === selfId) {
      return false;
    }

    // Filter by kind
    if (filter.kind && candidate.kind !== filter.kind) {
      return false;
    }

    // Filter by categories (any match)
    if (filter.categories && filter.categories.length > 0) {
      if (candidate.kind !== 'post') {
        return false;
      }
      const post = candidate as ResolvedPost;
      const candidateCategories = (post.categories || []).map((c) => c.toLowerCase());
      const hasMatch = filter.categories.some((fc) => candidateCategories.includes(fc.toLowerCase()));
      if (!hasMatch) {
        return false;
      }
    }

    // Filter by tags (any match)
    if (filter.tags && filter.tags.length > 0) {
      if (candidate.kind !== 'post') {
        return false;
      }
      const post = candidate as ResolvedPost;
      const candidateTags = (post.tags || []).map((t) => t.toLowerCase());
      const hasMatch = filter.tags.some((ft) => candidateTags.includes(ft.toLowerCase()));
      if (!hasMatch) {
        return false;
      }
    }

    // Filter by publishedAfter (inclusive)
    if (filter.publishedAfter) {
      if (candidate.kind !== 'post') {
        return false;
      }
      const post = candidate as ResolvedPost;
      if (!post.publishedAt) {
        return false;
      }
      const candidateTime = new Date(post.publishedAt).getTime();
      const afterTime = new Date(filter.publishedAfter).getTime();
      if (isNaN(candidateTime) || isNaN(afterTime) || candidateTime < afterTime) {
        return false;
      }
    }

    // Filter by publishedBefore (inclusive)
    if (filter.publishedBefore) {
      if (candidate.kind !== 'post') {
        return false;
      }
      const post = candidate as ResolvedPost;
      if (!post.publishedAt) {
        return false;
      }
      const candidateTime = new Date(post.publishedAt).getTime();
      const beforeTime = new Date(filter.publishedBefore).getTime();
      if (isNaN(candidateTime) || isNaN(beforeTime) || candidateTime > beforeTime) {
        return false;
      }
    }

    return true;
  });

  // 2. Sort phase
  const sortField = sort?.field || (filter.kind === 'post' ? 'publishedAt' : 'title');
  const defaultDir = sortField === 'publishedAt' ? 'desc' : 'asc';
  const sortDir = sort?.direction || defaultDir;

  filtered.sort((a, b) => {
    let comparison = 0;

    if (sortField === 'publishedAt') {
      const dateA = a.kind === 'post' && a.publishedAt ? new Date(a.publishedAt).getTime() : undefined;
      const dateB = b.kind === 'post' && b.publishedAt ? new Date(b.publishedAt).getTime() : undefined;

      const hasDateA = dateA !== undefined && !isNaN(dateA);
      const hasDateB = dateB !== undefined && !isNaN(dateB);

      if (hasDateA && hasDateB) {
        comparison = dateA - dateB;
      } else if (hasDateA) {
        return -1; // Valid dates always precede missing dates
      } else if (hasDateB) {
        return 1;
      } else {
        comparison = 0;
      }
    } else if (sortField === 'order') {
      const hasOrderA = a.order !== undefined && a.order !== null;
      const hasOrderB = b.order !== undefined && b.order !== null;

      if (hasOrderA && hasOrderB) {
        comparison = (a.order as number) - (b.order as number);
      } else if (hasOrderA) {
        return -1;
      } else if (hasOrderB) {
        return 1;
      } else {
        comparison = 0;
      }
    } else {
      // sortField === 'title'
      comparison = a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });
    }

    if (sortDir === 'desc') {
      comparison = -comparison;
    }

    // Deterministic tie-breaker: Canonical ID
    if (comparison === 0) {
      return a.id.localeCompare(b.id);
    }

    return comparison;
  });

  // 3. Limit phase
  if (limit !== undefined && limit > 0) {
    return filtered.slice(0, limit);
  }

  return filtered;
}

/**
 * Executes a collection query against the ContentIndex and returns matching canonical item IDs.
 */
export function queryCollectionItems(
  collection: ResolvedCollection,
  index: ContentIndex
): string[] {
  return executeCollectionQuery(collection.query || {}, index, collection.id).map((item) => item.id);
}
