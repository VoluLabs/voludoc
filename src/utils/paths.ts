/**
 * Path manipulation utilities for cross-platform deterministic paths.
 * 100% isomorphic and browser-safe (zero node:path or node:fs dependencies).
 */

/**
 * Normalizes a file path to use forward slashes, collapses duplicate slashes,
 * and strips leading/trailing slashes where appropriate.
 */
export function normalizePath(pathStr: string): string {
  if (!pathStr) return '';
  // Convert Windows backslashes to forward slashes
  let normalized = pathStr.replace(/\\/g, '/');
  // Collapse duplicate slashes
  normalized = normalized.replace(/\/+/g, '/');
  // Remove trailing slash if not root
  if (normalized.length > 1 && normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  // Remove leading './'
  if (normalized.startsWith('./')) {
    normalized = normalized.slice(2);
  }
  return normalized;
}

/**
 * Joins multiple path segments into a normalized POSIX-style path string.
 */
export function joinPaths(...segments: (string | undefined | null)[]): string {
  const valid = segments.filter((s): s is string => typeof s === 'string' && s.length > 0);
  if (valid.length === 0) return '';

  const startsWithSlash = valid[0].startsWith('/') || valid[0].startsWith('\\');
  const parts: string[] = [];

  for (const seg of valid) {
    const norm = normalizePath(seg);
    const subParts = norm.split('/').filter((p) => p.length > 0 && p !== '.');
    for (const p of subParts) {
      if (p === '..') {
        if (parts.length > 0 && parts[parts.length - 1] !== '..') {
          parts.pop();
        } else if (!startsWithSlash) {
          parts.push('..');
        }
      } else {
        parts.push(p);
      }
    }
  }

  const joined = parts.join('/');
  return startsWithSlash ? `/${joined}` : joined;
}

/**
 * Strips markdown extensions (.md, .markdown) from a path or filename.
 */
export function stripMarkdownExtension(pathStr: string): string {
  return pathStr.replace(/\.(md|markdown)$/i, '');
}

/**
 * Checks if a path points to a Markdown file.
 */
export function isMarkdownFile(pathStr: string): boolean {
  return /\.(md|markdown)$/i.test(pathStr);
}

/**
 * Extracts base filename from a path with optional extension stripping.
 */
export function getBaseName(pathStr: string, ext?: string): string {
  if (!pathStr) return '';
  const norm = normalizePath(pathStr);
  const segments = norm.split('/');
  let base = segments[segments.length - 1] || '';
  if (ext && base.endsWith(ext)) {
    base = base.slice(0, -ext.length);
  }
  return base;
}

/**
 * Extracts directory name from a path.
 */
export function getDirName(pathStr: string): string {
  if (!pathStr) return '';
  const norm = normalizePath(pathStr);
  const segments = norm.split('/');
  if (segments.length <= 1) return '';
  return segments.slice(0, -1).join('/');
}

/**
 * Extracts the file extension (including dot, e.g. '.png', '.svg', '.pdf') in lowercase.
 */
export function getFileExtension(pathStr: string): string {
  if (!pathStr) return '';
  const base = getBaseName(pathStr);
  const lastDot = base.lastIndexOf('.');
  if (lastDot === -1 || lastDot === 0) return '';
  return base.slice(lastDot).toLowerCase();
}

const MIME_MAP: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.bmp': 'image/bmp',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
  '.json': 'application/json',
  '.yaml': 'application/yaml',
  '.yml': 'application/yaml',
  '.xml': 'application/xml',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

/**
 * Returns the MIME type corresponding to a file path.
 */
export function getMimeType(pathStr: string): string {
  const ext = getFileExtension(pathStr);
  return MIME_MAP[ext] || 'application/octet-stream';
}

/**
 * Checks if a filename is a known site configuration file.
 */
export function isConfigFile(pathStr: string): boolean {
  const base = getBaseName(pathStr).toLowerCase();
  return (
    base === 'config.json' ||
    base === 'config.yaml' ||
    base === 'config.yml' ||
    base === '.site.json' ||
    base === 'site.config.json' ||
    base === 'site.config.yaml' ||
    base === 'site.config.yml'
  );
}

/**
 * Pure POSIX path object mock for drop-in browser and isomorphic compatibility.
 */
export const posix = {
  join: joinPaths,
  normalize: normalizePath,
  basename: getBaseName,
  dirname: getDirName,
  resolve: joinPaths,
};


