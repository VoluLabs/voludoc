import { getBaseName, normalizePath, stripMarkdownExtension } from './paths.js';

/**
 * String manipulation utilities for humanizing filenames, slug generation, etc.
 */

// Common acronyms to preserve uppercase in humanized titles
const ACRONYMS = new Set(['api', 'cli', 'sdk', 'url', 'uri', 'html', 'css', 'js', 'ts', 'json', 'yaml', 'yml', 'faq', 'ui', 'ux', 'rest', 'graphql', 'jwt', 'oauth', 'sql', 'nosql', 'ci', 'cd']);

/**
 * Humanizes a filename or directory name into a title-cased readable string.
 * Examples:
 * - "getting-started.md" -> "Getting Started"
 * - "01-introduction" -> "Introduction"
 * - "api-reference" -> "API Reference"
 * - "faq.md" -> "FAQ"
 * - "ci-cd_pipelines" -> "CI/CD Pipelines"
 */
export function humanizeName(nameOrPath: string): string {
  if (!nameOrPath) return '';
  const base = stripMarkdownExtension(getBaseName(nameOrPath));

  // Remove leading numbers used for ordering e.g. "01-intro" -> "intro", "1.getting-started" -> "getting-started"
  const strippedOrder = base.replace(/^\d+[-_.]\s*/, '');

  // Split on hyphens, underscores, dots, or camelCase transitions
  const words = strippedOrder
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_.]+/g, ' ')
    .trim()
    .split(/\s+/);

  return words
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS.has(lower)) {
        return lower.toUpperCase();
      }
      if (lower === 'ci-cd' || lower === 'cicd') {
        return 'CI/CD';
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * Generates a clean URL slug from a relative file path.
 * Strips extensions and leading order prefixes from path segments.
 * Examples:
 * - "01-introduction/getting-started.md" -> "introduction/getting-started"
 * - "about.md" -> "about"
 * - "index.md" -> ""
 * - "tutorials/02-advanced.md" -> "tutorials/advanced"
 */
export function generateSlug(relativePath: string): string {
  const normalized = normalizePath(relativePath);
  const withoutExt = stripMarkdownExtension(normalized);

  const segments = withoutExt
    .split('/')
    .filter(Boolean)
    .map((seg) => {
      // Strip order prefix e.g. "01-intro" -> "intro"
      const stripped = seg.replace(/^\d+[-_.]\s*/, '');
      return stripped
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    });

  // If file is index or readme at root, slug is empty or root
  if (segments.length === 1 && (segments[0] === 'index' || segments[0] === 'readme')) {
    return '';
  }

  // If last segment is index or readme in subfolder e.g. "tutorials/index" -> "tutorials"
  if (segments.length > 1 && (segments[segments.length - 1] === 'index' || segments[segments.length - 1] === 'readme')) {
    segments.pop();
  }

  return segments.join('/');
}

/**
 * Converts a heading or title string to a URL anchor slug.
 */
export function slugify(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

