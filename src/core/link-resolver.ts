import { getDirName, isMarkdownFile, joinPaths, normalizePath, stripMarkdownExtension } from '../utils/paths.js';
import { findAssetByPath } from './asset-resolver.js';
import { extractMarkdownLinks } from './markdown-structure.js';
import type { AssetManifestItem, ContentIndex, Diagnostic, ResolvedContent, SiteConfig } from './types.js';

export interface LinkResolutionResult {
  contentList: ResolvedContent[];
  assets: AssetManifestItem[];
  diagnostics: Diagnostic[];
  brokenLinkCount: number;
}

/**
 * Checks if a URL target is an external link or protocol link.
 */
export function isExternalLink(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:')
  );
}

/**
 * Parses a target link into its path component and optional anchor hash.
 * e.g. "../guides/setup.md#prerequisites" -> { pathPart: "../guides/setup.md", anchor: "prerequisites" }
 */
export function parseLinkTarget(url: string): { pathPart: string; anchor?: string } {
  const hashIndex = url.indexOf('#');
  if (hashIndex === -1) {
    return { pathPart: url.trim() };
  }
  const pathPart = url.slice(0, hashIndex).trim();
  const anchor = url.slice(hashIndex + 1).trim();
  return { pathPart, anchor: anchor || undefined };
}

/**
 * Resolves internal link references across all canonical content items.
 * Validates document and asset targets, populates `links`, `backlinks`, and `referencedBy`,
 * rewrites relative links when configured, and generates structured diagnostics.
 */
export function resolveLinkGraph(
  contentList: ResolvedContent[],
  contentIndex: ContentIndex,
  config?: SiteConfig,
  assets: AssetManifestItem[] = []
): LinkResolutionResult {
  const linkConfig = config?.links || {};
  const shouldValidate = linkConfig.validate !== false;
  const onBrokenLink = linkConfig.onBrokenLink || 'warn';
  const shouldRewrite = linkConfig.rewriteRelativeLinks === true;

  const diagnostics: Diagnostic[] = [];
  let brokenLinkCount = 0;

  // Initialize outbound and inbound link sets for each item
  const outboundMap = new Map<string, Set<string>>();
  const inboundMap = new Map<string, Set<string>>();

  for (const item of contentList) {
    outboundMap.set(item.id, new Set());
    inboundMap.set(item.id, new Set());
  }

  for (const item of contentList) {
    if (!item.content) continue;

    const extracted = extractMarkdownLinks(item.content);

    for (const link of extracted) {
      if (isExternalLink(link.url)) continue;

      if (link.isImage) {
        // Image / Media Asset Reference
        const asset = findAssetByPath(assets, link.url, item.relativePath);
        if (asset) {
          if (!asset.referencedBy) {
            asset.referencedBy = [];
          }
          if (!asset.referencedBy.includes(item.id)) {
            asset.referencedBy.push(item.id);
          }
        } else if (shouldValidate && onBrokenLink !== 'ignore') {
          diagnostics.push({
            level: onBrokenLink === 'error' ? 'error' : 'warning',
            message: `Broken image reference '${link.url}' in '${item.relativePath}'`,
            sourcePath: item.relativePath,
            targetPath: link.url,
            rule: 'broken-asset',
          });
          brokenLinkCount++;
        }
        continue;
      }

      // Markdown Document Link
      const { pathPart, anchor } = parseLinkTarget(link.url);

      // Handle same-page anchor links e.g. "#getting-started"
      if (!pathPart && anchor) {
        if (shouldValidate && item.toc) {
          const anchorExists = checkAnchorExists(item.toc, anchor);
          if (!anchorExists && onBrokenLink !== 'ignore') {
            diagnostics.push({
              level: onBrokenLink === 'error' ? 'error' : 'warning',
              message: `Broken anchor link '#${anchor}' in '${item.relativePath}'`,
              sourcePath: item.relativePath,
              targetPath: link.url,
              rule: 'broken-anchor',
            });
            brokenLinkCount++;
          }
        }
        continue;
      }

      if (!pathPart) continue;

      // Resolve candidate path targets
      const targetItem = resolveTargetItem(pathPart, item.relativePath, contentIndex);

      if (targetItem) {
        // Target found! Record outbound link from current item to target
        outboundMap.get(item.id)?.add(targetItem.id);
        // Record inbound backlink from current item to target
        inboundMap.get(targetItem.id)?.add(item.id);

        // Validate anchor on target if anchor is present
        if (anchor && shouldValidate && targetItem.toc) {
          const anchorExists = checkAnchorExists(targetItem.toc, anchor);
          if (!anchorExists && onBrokenLink !== 'ignore') {
            diagnostics.push({
              level: onBrokenLink === 'error' ? 'error' : 'warning',
              message: `Broken anchor '#${anchor}' in link to '${targetItem.relativePath}' from '${item.relativePath}'`,
              sourcePath: item.relativePath,
              targetPath: link.url,
              rule: 'broken-anchor',
            });
            brokenLinkCount++;
          }
        }
      } else {
        // Target NOT found -> Broken link!
        if (shouldValidate && onBrokenLink !== 'ignore') {
          diagnostics.push({
            level: onBrokenLink === 'error' ? 'error' : 'warning',
            message: `Broken internal link '${link.url}' in '${item.relativePath}'`,
            sourcePath: item.relativePath,
            targetPath: link.url,
            rule: 'broken-link',
          });
          brokenLinkCount++;
        }
      }
    }
  }

  // Assign populated link arrays back to resolved content items (and rewrite links if configured)
  const updatedList: ResolvedContent[] = contentList.map((item) => {
    const links = Array.from(outboundMap.get(item.id) || []).sort();
    const backlinks = Array.from(inboundMap.get(item.id) || []).sort();

    let content = item.content;
    if (shouldRewrite && content) {
      content = rewriteMarkdownLinks(content, item.relativePath, contentIndex, config?.baseUrl);
    }

    return {
      ...item,
      content,
      links,
      backlinks,
    };
  });

  // If onBrokenLink is 'error' and broken links were detected, throw compilation error
  if (onBrokenLink === 'error' && brokenLinkCount > 0) {
    const errorDetails = diagnostics
      .filter((d) => d.level === 'error')
      .map((d) => `  - ${d.message}`)
      .join('\n');
    throw new Error(`Compilation failed due to broken internal links or assets (onBrokenLink: 'error'):\n${errorDetails}`);
  }

  return {
    contentList: updatedList,
    assets,
    diagnostics,
    brokenLinkCount,
  };
}

/**
 * Rewrites relative markdown file links in content body to canonical permalinks.
 */
export function rewriteMarkdownLinks(
  markdown: string,
  currentRelativePath: string,
  contentIndex: ContentIndex,
  baseUrl?: string
): string {
  if (!markdown) return markdown;

  const lines = markdown.split('\n');
  const resultLines: string[] = [];
  let inFencedCode = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inFencedCode = !inFencedCode;
      resultLines.push(line);
      continue;
    }

    if (inFencedCode) {
      resultLines.push(line);
      continue;
    }

    // Match links that are NOT images: (?<!!)[text](url)
    const rewrittenLine = line.replace(
      /(^|[^!])\[([^\]]*)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)/g,
      (match, prefix, text, rawUrl, title) => {
        if (isExternalLink(rawUrl)) {
          return match;
        }

        const { pathPart, anchor } = parseLinkTarget(rawUrl);
        if (!pathPart) {
          return match; // Anchor-only link on same page
        }

        const targetItem = resolveTargetItem(pathPart, currentRelativePath, contentIndex);
        if (!targetItem) {
          return match; // Unresolved or non-markdown link
        }

        // Build canonical URL
        let canonicalUrl = `/${targetItem.slug}`;
        if (baseUrl) {
          const cleanBase = baseUrl.replace(/\/+$/, '');
          canonicalUrl = `${cleanBase}/${targetItem.slug.replace(/^\/+/, '')}`;
        }
        if (anchor) {
          canonicalUrl += `#${anchor}`;
        }

        const titleSuffix = title ? ` "${title}"` : '';
        return `${prefix}[${text}](${canonicalUrl}${titleSuffix})`;
      }
    );

    resultLines.push(rewrittenLine);
  }

  return resultLines.join('\n');
}

/**
 * Resolves a link target path relative to the current file or content root against ContentIndex.
 */
export function resolveTargetItem(
  targetPath: string,
  currentRelativePath: string,
  contentIndex: ContentIndex
): ResolvedContent | undefined {
  const normTarget = normalizePath(targetPath);

  // 1. Root-relative path e.g. "/guides/setup.md" or "/guides/setup"
  if (targetPath.startsWith('/')) {
    const cleanRootPath = targetPath.replace(/^\/+/, '');
    const found = contentIndex.getByPath(cleanRootPath);
    if (found) return found;
  }

  // 2. Relative to current file folder e.g. "./setup.md", "../intro.md"
  const currentDir = getDirName(currentRelativePath);
  const resolvedRelative = currentDir ? joinPaths(currentDir, normTarget) : normTarget;

  const foundRelative = contentIndex.getByPath(resolvedRelative);
  if (foundRelative) return foundRelative;

  // 3. Direct lookup by ID, relative path, or slug in index
  const directMatch = contentIndex.getByPath(normTarget);
  if (directMatch) return directMatch;

  // 4. Try stripping or adding markdown extension
  if (!isMarkdownFile(normTarget)) {
    const withMd = `${normTarget}.md`;
    const foundWithMd = contentIndex.getByPath(withMd) || (currentDir ? contentIndex.getByPath(joinPaths(currentDir, withMd)) : undefined);
    if (foundWithMd) return foundWithMd;
  }

  const withoutExt = stripMarkdownExtension(normTarget);
  if (withoutExt !== normTarget) {
    const foundWithoutExt = contentIndex.getByPath(withoutExt) || (currentDir ? contentIndex.getByPath(joinPaths(currentDir, withoutExt)) : undefined);
    if (foundWithoutExt) return foundWithoutExt;
  }

  return undefined;
}

/**
 * Recursively checks if an anchor slug exists in the HeadingNode TOC tree.
 */
function checkAnchorExists(headings: import('./types.js').HeadingNode[], anchor: string): boolean {
  for (const h of headings) {
    if (h.id === anchor || h.id === anchor.toLowerCase()) return true;
    if (h.children && checkAnchorExists(h.children, anchor)) return true;
  }
  return false;
}

