import { slugify } from '../utils/strings.js';
import type {
  ResolvedContent,
  ResolvedPage,
  ResolvedPost,
  SearchIndexConfig,
  SearchRecord,
  SearchResult,
  SiteConfig,
} from './types.js';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'were', 'will', 'with',
]);

/**
 * Strips markdown markup to extract clean searchable plain text.
 */
export function cleanMarkdownText(markdown: string): string {
  if (!markdown) return '';

  return markdown
    // Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    // Remove inline code
    .replace(/`([^`]+)`/g, '$1')
    // Remove images
    .replace(/!\[(.*?)\]\(.*?\)/g, '$1')
    // Remove links keeping text
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    // Remove headings markers
    .replace(/^#{1,6}\s+/gm, '')
    // Remove blockquotes
    .replace(/^\s*>\s+/gm, '')
    // Remove bold/italic formatting
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    // Remove HTML tags
    .replace(/<[^>]*>/g, ' ')
    // Collapse multiple whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits text into normalized searchable tokens.
 */
export function tokenizeText(text: string): string[] {
  if (!text) return [];
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, ' ')
    .split(/\s+/);

  const set = new Set<string>();
  for (const w of words) {
    if (w.length >= 2 && !STOP_WORDS.has(w)) {
      set.add(w);
    }
  }
  return Array.from(set);
}

/**
 * Extracts sections from markdown by headings (H2, H3, H4).
 */
interface MarkdownHeadingSection {
  heading: string;
  anchor: string;
  depth: number;
  content: string;
}

function extractHeadingSections(
  markdown: string,
  minDepth = 2,
  maxDepth = 4
): { introContent: string; sections: MarkdownHeadingSection[] } {
  if (!markdown) {
    return { introContent: '', sections: [] };
  }

  const lines = markdown.split('\n');
  const sections: MarkdownHeadingSection[] = [];
  let currentSection: MarkdownHeadingSection | null = null;
  const introLines: string[] = [];

  let inFencedCode = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inFencedCode = !inFencedCode;
      if (currentSection) {
        currentSection.content += `\n${line}`;
      } else {
        introLines.push(line);
      }
      continue;
    }

    if (inFencedCode) {
      if (currentSection) {
        currentSection.content += `\n${line}`;
      } else {
        introLines.push(line);
      }
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const depth = headingMatch[1].length;
      const headingText = headingMatch[2].replace(/[#*`_]/g, '').trim();
      const anchor = slugify(headingText);

      if (depth >= minDepth && depth <= maxDepth) {
        if (currentSection) {
          sections.push(currentSection);
        }
        currentSection = {
          heading: headingText,
          anchor,
          depth,
          content: '',
        };
        continue;
      }
    }

    if (currentSection) {
      currentSection.content += `\n${line}`;
    } else {
      introLines.push(line);
    }
  }

  if (currentSection) {
    sections.push(currentSection);
  }

  return {
    introContent: introLines.join('\n'),
    sections,
  };
}

/**
 * Builds a search index from resolved content items.
 */
export function generateSearchIndex(
  contentList: ResolvedContent[],
  siteConfig?: SiteConfig,
  customConfig?: SearchIndexConfig
): SearchRecord[] {
  const config: SearchIndexConfig = {
    enabled: true,
    indexHeadings: true,
    minHeadingDepth: 2,
    maxHeadingDepth: 4,
    maxSnippetLength: 240,
    ...siteConfig?.search,
    ...customConfig,
  };

  if (config.enabled === false) {
    return [];
  }

  const records: SearchRecord[] = [];
  const baseUrl = siteConfig?.baseUrl ? siteConfig.baseUrl.replace(/\/+$/, '') : '';

  for (const item of contentList) {
    if (item.hidden) continue;

    const pageOrPost = item as ResolvedPage | ResolvedPost;
    const rawContent = pageOrPost.content || '';
    const tags = pageOrPost.tags || [];
    const category = pageOrPost.category || (pageOrPost.frontmatter?.section as string) || undefined;

    // Build hierarchy breadcrumb trail from relative path
    const pathParts = item.relativePath.split('/').filter(Boolean);
    pathParts.pop(); // remove filename
    const hierarchy = pathParts.map((p) =>
      p
        .replace(/^[0-9]+[_-]/, '')
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    );
    hierarchy.push(item.title);

    const docUrl = baseUrl ? `${baseUrl}/${item.slug}` : `/${item.slug}`;

    if (config.indexHeadings) {
      const { introContent, sections } = extractHeadingSections(
        rawContent,
        config.minHeadingDepth,
        config.maxHeadingDepth
      );

      // 1. Base document record (intro or overview)
      const cleanIntro = cleanMarkdownText(introContent || rawContent);
      const introSnippet = cleanIntro.slice(0, config.maxSnippetLength);

      const allTokens = tokenizeText(`${item.title} ${item.description || ''} ${tags.join(' ')} ${cleanIntro}`);

      records.push({
        id: item.id,
        documentId: item.id,
        slug: item.slug,
        url: docUrl,
        title: item.title,
        content: introSnippet || item.description || '',
        kind: item.kind,
        tags: tags.length > 0 ? tags : undefined,
        category,
        section: hierarchy[0],
        hierarchy,
        tokens: allTokens,
      });

      // 2. Heading sub-records
      for (const sec of sections) {
        const cleanSecContent = cleanMarkdownText(sec.content);
        const snippet = cleanSecContent.slice(0, config.maxSnippetLength);
        const secUrl = `${docUrl}#${sec.anchor}`;
        const secHierarchy = [...hierarchy, sec.heading];
        const secTokens = tokenizeText(`${sec.heading} ${item.title} ${cleanSecContent}`);

        records.push({
          id: `${item.id}#${sec.anchor}`,
          documentId: item.id,
          slug: item.slug,
          url: secUrl,
          title: item.title,
          heading: sec.heading,
          anchor: sec.anchor,
          content: snippet,
          kind: item.kind,
          tags: tags.length > 0 ? tags : undefined,
          category,
          section: hierarchy[0],
          hierarchy: secHierarchy,
          tokens: secTokens,
        });
      }
    } else {
      // Single record per document
      const cleanAll = cleanMarkdownText(rawContent);
      const snippet = cleanAll.slice(0, config.maxSnippetLength);
      const allTokens = tokenizeText(`${item.title} ${item.description || ''} ${tags.join(' ')} ${cleanAll}`);

      records.push({
        id: item.id,
        documentId: item.id,
        slug: item.slug,
        url: docUrl,
        title: item.title,
        content: snippet || item.description || '',
        kind: item.kind,
        tags: tags.length > 0 ? tags : undefined,
        category,
        section: hierarchy[0],
        hierarchy,
        tokens: allTokens,
      });
    }
  }

  return records;
}

/**
 * Escapes regex special characters.
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Highlights matches in text and returns HTML markup.
 */
export function highlightMatch(text: string, queryWords: string[]): string {
  if (!text || queryWords.length === 0) return text;

  let result = text;
  for (const word of queryWords) {
    if (word.length < 2) continue;
    const regex = new RegExp(`(${escapeRegex(word)})`, 'gi');
    result = result.replace(regex, '<mark class="bg-amber-200 dark:bg-amber-900/60 dark:text-amber-200 rounded px-0.5">$1</mark>');
  }
  return result;
}

/**
 * In-memory client search engine over SearchRecords.
 */
export function searchContent(
  records: SearchRecord[],
  query: string,
  options?: { limit?: number; threshold?: number }
): SearchResult[] {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  const limit = options?.limit ?? 15;
  const threshold = options?.threshold ?? 5;
  const queryWords = cleanQuery.split(/\s+/).filter((w) => w.length > 0);

  const scoredResults: SearchResult[] = [];

  for (const record of records) {
    let score = 0;
    let matchField: 'title' | 'heading' | 'tags' | 'content' = 'content';

    const titleLower = record.title.toLowerCase();
    const headingLower = record.heading?.toLowerCase() || '';
    const contentLower = record.content.toLowerCase();
    const tagsLower = record.tags?.map((t) => t.toLowerCase()) || [];

    // Title Matches
    if (titleLower === cleanQuery) {
      score += 120;
      matchField = 'title';
    } else if (titleLower.startsWith(cleanQuery)) {
      score += 80;
      matchField = 'title';
    } else if (titleLower.includes(cleanQuery)) {
      score += 50;
      matchField = 'title';
    }

    // Heading Matches
    if (record.heading) {
      if (headingLower === cleanQuery) {
        score += 100;
        matchField = 'heading';
      } else if (headingLower.includes(cleanQuery)) {
        score += 45;
        if (score < 50) matchField = 'heading';
      }
    }

    // Tags Matches
    for (const tag of tagsLower) {
      if (tag === cleanQuery) {
        score += 60;
        matchField = 'tags';
      } else if (tag.includes(cleanQuery)) {
        score += 30;
      }
    }

    // Word Overlap in tokens
    if (record.tokens) {
      for (const qw of queryWords) {
        if (record.tokens.includes(qw)) {
          score += 10;
        } else {
          // Partial token prefix match
          const hasPrefix = record.tokens.some((tok) => tok.startsWith(qw));
          if (hasPrefix) score += 5;
        }
      }
    }

    // Content substring match
    if (contentLower.includes(cleanQuery)) {
      score += 20;
    }

    if (score >= threshold) {
      // Find a snippet around the match
      let snippet = record.content;
      if (cleanQuery.length > 2 && contentLower.includes(cleanQuery)) {
        const matchIdx = contentLower.indexOf(cleanQuery);
        const start = Math.max(0, matchIdx - 40);
        const end = Math.min(record.content.length, matchIdx + cleanQuery.length + 80);
        snippet = (start > 0 ? '...' : '') + record.content.slice(start, end) + (end < record.content.length ? '...' : '');
      }

      scoredResults.push({
        record,
        score,
        matchField,
        snippetHtml: highlightMatch(snippet, queryWords),
      });
    }
  }

  scoredResults.sort((a, b) => b.score - a.score);

  return scoredResults.slice(0, limit);
}
