import YAML from 'yaml';
import type {
  CollectionFilter,
  CollectionQuery,
  CollectionSort,
  ContentKind,
  FrontmatterData,
  SortDirection,
  SortField,
} from './types.js';

export interface ParsedMarkdown {
  frontmatter: Record<string, unknown>;
  content: string;
  data: FrontmatterData;
}

const VALID_KINDS = new Set<ContentKind>(['page', 'post', 'collection']);
const VALID_SORT_FIELDS = new Set<SortField>(['publishedAt', 'title', 'order']);
const VALID_SORT_DIRECTIONS = new Set<SortDirection>(['asc', 'desc']);

/**
 * Extracts frontmatter block and markdown body without depending on Node.js Buffer.
 */
function extractFrontmatter(rawContent: string): { frontmatterStr: string | null; body: string } {
  // Normalize line endings to \n
  const normalized = rawContent.replace(/\r\n/g, '\n');

  // Match frontmatter enclosed in opening --- and closing --- (or ...)
  // Must start at the beginning of the file (allowing optional leading BOM)
  const match = normalized.match(/^(?:---|\ufeff---)\n([\s\S]*?)\n(?:---|\.\.\.)(?:\n|$)/);

  if (!match) {
    return { frontmatterStr: null, body: normalized.trim() };
  }

  const frontmatterStr = match[1];
  const body = normalized.slice(match[0].length).trim();

  return { frontmatterStr, body };
}

/**
 * Normalizes string array from input (accepts string, comma-separated string, or array of strings).
 */
function normalizeStringArray(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof input === 'string' && input.trim() !== '') {
    return input
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Validates whether a string is a valid ISO-compatible date string.
 */
function isValidDateString(dateStr: string): boolean {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const parsed = Date.parse(dateStr);
  return !isNaN(parsed);
}

/**
 * Parses markdown file content, extracting frontmatter and body.
 * Sanitizes and validates standard and kind-specific fields.
 */
export function parseMarkdown(rawContent: string, sourcePath?: string): ParsedMarkdown {
  const { frontmatterStr, body } = extractFrontmatter(rawContent);

  let rawData: Record<string, unknown> = {};

  if (frontmatterStr && frontmatterStr.trim().length > 0) {
    try {
      const parsedYaml = YAML.parse(frontmatterStr);
      if (parsedYaml && typeof parsedYaml === 'object' && !Array.isArray(parsedYaml)) {
        rawData = parsedYaml as Record<string, unknown>;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to parse frontmatter in ${sourcePath || 'markdown'}: ${msg}`);
    }
  }

  const sanitized: FrontmatterData = { ...rawData };

  // 1. Kind validation & normalization (default: 'page')
  let kind: ContentKind = 'page';
  if (rawData.kind !== undefined && rawData.kind !== null) {
    const rawKind = String(rawData.kind).trim().toLowerCase();
    if (VALID_KINDS.has(rawKind as ContentKind)) {
      kind = rawKind as ContentKind;
      sanitized.kind = kind;
    } else {
      throw new Error(
        `Invalid frontmatter in ${sourcePath || 'file'}: 'kind' must be one of 'page', 'post', 'collection'. Received: "${rawData.kind}"`
      );
    }
  } else {
    sanitized.kind = 'page';
  }

  // 2. Title sanitization
  if (rawData.title !== undefined && rawData.title !== null) {
    sanitized.title = String(rawData.title).trim();
  }

  // 3. Description sanitization
  if (rawData.description !== undefined && rawData.description !== null) {
    sanitized.description = String(rawData.description).trim();
  }

  // 4. Layout sanitization
  if (rawData.layout !== undefined && rawData.layout !== null) {
    sanitized.layout = String(rawData.layout).trim();
  }

  // 5. Order sanitization
  if (rawData.order !== undefined && rawData.order !== null) {
    const num = Number(rawData.order);
    if (!Number.isNaN(num)) {
      sanitized.order = num;
    } else {
      console.warn(`[markdown] Invalid order property '${rawData.order}' in ${sourcePath || 'file'}. Expected a number.`);
      delete sanitized.order;
    }
  }

  // 6. Hidden sanitization
  if (rawData.hidden !== undefined && rawData.hidden !== null) {
    if (typeof rawData.hidden === 'boolean') {
      sanitized.hidden = rawData.hidden;
    } else if (typeof rawData.hidden === 'string') {
      sanitized.hidden = rawData.hidden.toLowerCase() === 'true';
    }
  }

  // 7. Slug sanitization
  if (rawData.slug !== undefined && rawData.slug !== null) {
    sanitized.slug = String(rawData.slug)
      .trim()
      .toLowerCase()
      .replace(/^\/+|\/+$/g, '');
  }

  // 8. Post-specific fields validation (publishedAt, categories, tags)
  if (kind === 'post') {
    if (rawData.publishedAt !== undefined && rawData.publishedAt !== null) {
      const dateStr = String(rawData.publishedAt).trim();
      if (isValidDateString(dateStr)) {
        sanitized.publishedAt = dateStr;
      } else {
        throw new Error(
          `Invalid frontmatter in ${sourcePath || 'file'}: Field 'publishedAt' must be a valid ISO date string. Received: "${rawData.publishedAt}"`
        );
      }
    }

    sanitized.categories = normalizeStringArray(rawData.categories);
    sanitized.tags = normalizeStringArray(rawData.tags);
  }

  // 9. Collection-specific fields validation (query, filter, sort, limit, pageSize)
  if (kind === 'collection') {
    const query: CollectionQuery = {};
    const nestedQuery =
      rawData.query && typeof rawData.query === 'object'
        ? (rawData.query as Record<string, unknown>)
        : {};

    // Filter validation (supports top-level `filter` or `query.filter`)
    const rawFilterSource =
      rawData.filter && typeof rawData.filter === 'object'
        ? rawData.filter
        : nestedQuery.filter && typeof nestedQuery.filter === 'object'
        ? nestedQuery.filter
        : {};
    const rawFilter = rawFilterSource as Record<string, unknown>;
    const filter: CollectionFilter = {};

    if (rawFilter.kind !== undefined) {
      const fKind = String(rawFilter.kind).trim().toLowerCase();
      if (VALID_KINDS.has(fKind as ContentKind)) {
        filter.kind = fKind as ContentKind;
      } else {
        throw new Error(
          `Invalid collection filter in ${sourcePath || 'file'}: 'kind' must be one of 'page', 'post', 'collection'. Received: "${rawFilter.kind}"`
        );
      }
    }

    if (rawFilter.categories !== undefined) {
      filter.categories = normalizeStringArray(rawFilter.categories);
    }

    if (rawFilter.tags !== undefined) {
      filter.tags = normalizeStringArray(rawFilter.tags);
    }

    if (rawFilter.publishedAfter !== undefined) {
      const dateStr = String(rawFilter.publishedAfter).trim();
      if (isValidDateString(dateStr)) {
        filter.publishedAfter = dateStr;
      } else {
        throw new Error(
          `Invalid collection filter in ${sourcePath || 'file'}: 'publishedAfter' must be a valid ISO date string. Received: "${rawFilter.publishedAfter}"`
        );
      }
    }

    if (rawFilter.publishedBefore !== undefined) {
      const dateStr = String(rawFilter.publishedBefore).trim();
      if (isValidDateString(dateStr)) {
        filter.publishedBefore = dateStr;
      } else {
        throw new Error(
          `Invalid collection filter in ${sourcePath || 'file'}: 'publishedBefore' must be a valid ISO date string. Received: "${rawFilter.publishedBefore}"`
        );
      }
    }

    query.filter = filter;

    // Sort validation (supports top-level `sort` or `query.sort`)
    const rawSortSource =
      rawData.sort && typeof rawData.sort === 'object'
        ? rawData.sort
        : nestedQuery.sort && typeof nestedQuery.sort === 'object'
        ? nestedQuery.sort
        : {};
    const rawSort = rawSortSource as Record<string, unknown>;
    if (rawSort.field !== undefined || rawData.sortBy !== undefined) {
      const sortFieldRaw = String(rawSort.field || rawData.sortBy).trim();
      if (VALID_SORT_FIELDS.has(sortFieldRaw as SortField)) {
        const sortObj: CollectionSort = {
          field: sortFieldRaw as SortField,
        };
        const rawDir = String(rawSort.direction || rawData.sortDirection || '').trim().toLowerCase();
        if (VALID_SORT_DIRECTIONS.has(rawDir as SortDirection)) {
          sortObj.direction = rawDir as SortDirection;
        }
        query.sort = sortObj;
      } else {
        throw new Error(
          `Invalid collection sort in ${sourcePath || 'file'}: 'field' must be one of 'publishedAt', 'title', 'order'. Received: "${sortFieldRaw}"`
        );
      }
    }

    // Limit validation (supports top-level `limit`, `queryLimit`, or `query.limit`)
    const rawLimit =
      rawData.limit !== undefined
        ? rawData.limit
        : rawData.queryLimit !== undefined
        ? rawData.queryLimit
        : nestedQuery.limit;
    if (rawLimit !== undefined && rawLimit !== null) {
      const numLimit = Number(rawLimit);
      if (!Number.isNaN(numLimit) && Number.isInteger(numLimit) && numLimit > 0) {
        query.limit = numLimit;
      } else {
        throw new Error(
          `Invalid collection limit in ${sourcePath || 'file'}: 'limit' must be a positive integer. Received: "${rawLimit}"`
        );
      }
    }

    const rawPageSize = rawData.pageSize !== undefined ? rawData.pageSize : nestedQuery.pageSize;
    if (rawPageSize !== undefined && rawPageSize !== null) {
      const numPageSize = Number(rawPageSize);
      if (!Number.isNaN(numPageSize) && Number.isInteger(numPageSize) && numPageSize > 0) {
        query.pageSize = numPageSize;
      }
    }

    sanitized.filter = query.filter;
    sanitized.sort = query.sort;
    sanitized.limit = query.limit;
    if (query.pageSize !== undefined) {
      sanitized.pageSize = query.pageSize;
    }
  }

  return {
    frontmatter: rawData,
    content: body,
    data: sanitized,
  };
}
