import { generateSlug } from '../utils/strings.js';
import type { HeadingNode, ReadingTime } from './types.js';

export interface ExtractedLink {
  text: string;
  url: string;
  raw: string;
  isImage: boolean;
  line?: number;
}

/**
 * Removes fenced code blocks (```...``` and ~~~...~~~) and inline code snippets
 * to prevent extracting headings and links from code examples.
 */
export function stripCodeBlocks(markdown: string): string {
  // Replace fenced code blocks with empty lines to preserve line count
  return markdown
    .replace(/```[\s\S]*?```/g, (match) => '\n'.repeat(match.split('\n').length - 1))
    .replace(/~~~[\s\S]*?~~~/g, (match) => '\n'.repeat(match.split('\n').length - 1));
}

/**
 * Strips common inline Markdown formatting (bold, italic, inline code, links, images, HTML)
 * to produce clean plain text for titles and excerpts.
 */
export function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\{#[a-zA-Z0-9_-]+\}\s*$/g, '') // Custom heading IDs
    .replace(/!\[.*?\]\(.*?\)/g, '') // Images
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Links -> link text
    .replace(/`([^`]+)`/g, '$1') // Inline code
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Bold **
    .replace(/__([^_]+)__/g, '$1') // Bold __
    .replace(/\*([^*]+)\*/g, '$1') // Italic *
    .replace(/_([^_]+)_/g, '$1') // Italic _
    .replace(/~~([^~]+)~~/g, '$1') // Strikethrough
    .replace(/==([^=]+)==/g, '$1') // Highlight
    .replace(/\+\+([^+]+)\+\+/g, '$1') // Underline
    .replace(/<[^>]+>/g, '') // HTML tags
    .replace(/\s+/g, ' ') // Collapse whitespace
    .trim();
}

/**
 * Extracts a hierarchical Table of Contents (TOC) tree from Markdown content.
 */
export function extractHeadings(markdown: string): HeadingNode[] {
  const cleanMd = stripCodeBlocks(markdown);
  const lines = cleanMd.split('\n');

  const flatHeadings: Array<{ id: string; title: string; level: number }> = [];
  const seenSlugs = new Map<string, number>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Match ATX headings: # Heading up to ###### Heading
    const atxMatch = trimmed.match(/^(#{1,6})\s+(.+?)(?:\s+#+)?$/);
    if (atxMatch) {
      const level = atxMatch[1].length;
      let rawTitle = atxMatch[2];

      // Check for custom anchor ID syntax: ### Title {#my-custom-id}
      const customIdMatch = rawTitle.match(/\{#([a-zA-Z0-9_-]+)\}\s*$/);
      let customId: string | undefined;
      if (customIdMatch) {
        customId = customIdMatch[1];
        rawTitle = rawTitle.replace(/\{#([a-zA-Z0-9_-]+)\}\s*$/, '').trim();
      }

      const cleanTitle = stripMarkdownFormatting(rawTitle);
      if (!cleanTitle) continue;

      let id = customId;
      if (!id) {
        const baseSlug = generateSlug(cleanTitle) || `heading-${flatHeadings.length + 1}`;
        const count = seenSlugs.get(baseSlug) || 0;
        seenSlugs.set(baseSlug, count + 1);
        id = count === 0 ? baseSlug : `${baseSlug}-${count}`;
      }

      flatHeadings.push({
        id,
        title: cleanTitle,
        level,
      });
      continue;
    }

    // 2. Match Setext headings (Title\n=== for H1, Title\n--- for H2)
    if (i + 1 < lines.length && trimmed !== '' && !trimmed.startsWith('#') && !trimmed.startsWith('-') && !trimmed.startsWith('>')) {
      const nextLine = lines[i + 1].trim();
      const isSetextH1 = /^={3,}$/.test(nextLine);
      const isSetextH2 = /^-{3,}$/.test(nextLine);

      if (isSetextH1 || isSetextH2) {
        const level = isSetextH1 ? 1 : 2;
        const cleanTitle = stripMarkdownFormatting(trimmed);
        if (cleanTitle) {
          const baseSlug = generateSlug(cleanTitle) || `heading-${flatHeadings.length + 1}`;
          const count = seenSlugs.get(baseSlug) || 0;
          seenSlugs.set(baseSlug, count + 1);
          const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;

          flatHeadings.push({
            id,
            title: cleanTitle,
            level,
          });
        }
        i++; // Skip underline
        continue;
      }
    }
  }

  // Nest flat headings into a hierarchical tree
  const root: HeadingNode[] = [];
  const stack: HeadingNode[] = [];

  for (const h of flatHeadings) {
    const node: HeadingNode = {
      id: h.id,
      title: h.title,
      level: h.level,
    };

    while (stack.length > 0 && stack[stack.length - 1].level >= h.level) {
      stack.pop();
    }

    if (stack.length === 0) {
      root.push(node);
    } else {
      const parent = stack[stack.length - 1];
      if (!parent.children) {
        parent.children = [];
      }
      parent.children.push(node);
    }

    stack.push(node);
  }

  return root;
}

/**
 * Auto-generates a clean plain-text summary excerpt from the first meaningful paragraph.
 */
export function extractExcerpt(markdown: string, maxLength: number = 180): string {
  const cleanMd = stripCodeBlocks(markdown);
  const lines = cleanMd.split('\n');

  const paragraphLines: string[] = [];
  let inParagraph = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    // Skip empty lines, headings, blockquotes, lists, tables, hr
    if (
      !line ||
      line.startsWith('#') ||
      line.startsWith('>') ||
      line.startsWith('- ') ||
      line.startsWith('* ') ||
      line.startsWith('+ ') ||
      /^\d+\.\s/.test(line) ||
      line.startsWith('|') ||
      line.startsWith('---') ||
      line.startsWith('***') ||
      line.startsWith('___')
    ) {
      if (inParagraph) {
        // Finished capturing the first paragraph
        break;
      }
      continue;
    }

    inParagraph = true;
    paragraphLines.push(line);
  }

  const rawText = paragraphLines.join(' ');
  const cleanText = stripMarkdownFormatting(rawText);

  if (!cleanText) return '';

  if (cleanText.length <= maxLength) {
    return cleanText;
  }

  // Truncate cleanly at a word boundary
  const truncated = cleanText.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  if (lastSpace > maxLength * 0.6) {
    return `${truncated.slice(0, lastSpace)}...`;
  }
  return `${truncated}...`;
}

/**
 * Calculates estimated reading time and word count.
 */
export function calculateReadingTime(markdown: string): ReadingTime {
  const cleanMd = stripCodeBlocks(markdown);
  const plainText = stripMarkdownFormatting(cleanMd);

  // Match words (sequences of letters/numbers)
  const wordsMatch = plainText.match(/[\w\d'-]+/g);
  const words = wordsMatch ? wordsMatch.length : 0;
  const wordsPerMinute = 200;
  const minutes = Math.max(1, Math.ceil(words / wordsPerMinute));

  return {
    words,
    minutes,
    text: `${minutes} min read`,
  };
}

/**
 * Extracts all links (`[text](url)`) from Markdown body, ignoring code blocks.
 */
export function extractMarkdownLinks(markdown: string): ExtractedLink[] {
  const lines = markdown.split('\n');
  const links: ExtractedLink[] = [];
  let inFencedCode = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inFencedCode = !inFencedCode;
      continue;
    }

    if (inFencedCode) continue;

    // Remove inline code from line before extracting links to avoid code matches
    const lineWithoutInlineCode = line.replace(/`[^`]+`/g, ' ');

    // Match links: [text](url) and ![alt](url)
    const linkRegex = /(!)?\[([^\]]*)\]\(([^)]+)\)/g;
    let match: RegExpExecArray | null;

    while ((match = linkRegex.exec(lineWithoutInlineCode)) !== null) {
      const isImage = match[1] === '!';
      const text = match[2].trim();
      const rawUrl = match[3].trim();

      // Clean target URL of optional title quotes e.g. "path/to/file.md 'Title'"
      const urlMatch = rawUrl.match(/^([^\s'"]+)/);
      const url = urlMatch ? urlMatch[1] : rawUrl;

      links.push({
        text,
        url,
        raw: match[0],
        isImage,
        line: i + 1,
      });
    }
  }

  return links;
}
