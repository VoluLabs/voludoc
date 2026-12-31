import { normalizePath, stripMarkdownExtension } from '../utils/paths.js';
import { humanizeName } from '../utils/strings.js';
import { executeCollectionQuery } from './collection-resolver.js';
import { findNodeByPath, flattenNodes } from './content-tree.js';
import { extractFilesystemOrder } from './resolver.js';
import type {
  ContentIndex,
  ContentNode,
  FileNode,
  FolderNode,
  NavigationConfigItem,
  NavigationItem,
  ResolvedContent,
  SiteConfig,
} from './types.js';

export interface NavigationGeneratorOptions {
  foldersFirst?: boolean;
}

/**
 * Checks if a relative path matches any pattern in the exclude list.
 */
function matchesExclude(relPath: string, excludeList: string[]): boolean {
  const norm = normalizePath(relPath).toLowerCase();
  for (const pattern of excludeList) {
    const normPattern = normalizePath(pattern).toLowerCase().replace(/\/\*+$/, '').replace(/\*+$/, '');
    if (!normPattern) continue;
    if (norm === normPattern || norm.startsWith(normPattern + '/') || norm.endsWith('/' + normPattern)) {
      return true;
    }
  }
  return false;
}

/**
 * Deterministic sorter for navigation items:
 * 1. Explicit order (numerical order sorted ascending)
 * 2. Folders/Sections/Groups before Pages (if foldersFirst=true) within same order level
 * 3. Alphabetical by title
 * 4. Deterministic tie-breaker: item id
 */
export function sortNavigationItems(
  items: NavigationItem[],
  foldersFirst = true
): NavigationItem[] {
  return [...items].sort((a, b) => {
    const aHasOrder = a.order !== undefined && a.order !== null;
    const bHasOrder = b.order !== undefined && b.order !== null;

    // 1. Explicit numerical order
    if (aHasOrder && bHasOrder) {
      if (a.order !== b.order) {
        return (a.order as number) - (b.order as number);
      }
    } else if (aHasOrder) {
      return -1;
    } else if (bHasOrder) {
      return 1;
    }

    // 2. Sections/groups before pages
    if (foldersFirst && a.type !== b.type) {
      const aIsContainer = a.type === 'section' || a.type === 'group';
      const bIsContainer = b.type === 'section' || b.type === 'group';
      if (aIsContainer && !bIsContainer) return -1;
      if (!aIsContainer && bIsContainer) return 1;
    }

    // 3. Alphabetical fallback
    const titleCmp = a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });
    if (titleCmp !== 0) {
      return titleCmp;
    }

    // 4. Tie-breaker: ID
    return a.id.localeCompare(b.id);
  });
}

/**
 * Collects all source paths declared in a config navigation list.
 */
function collectConfigSources(items: NavigationConfigItem[]): string[] {
  const sources: string[] = [];
  function traverse(list: NavigationConfigItem[]) {
    for (const it of list) {
      if (it.source) {
        sources.push(it.source);
      }
      if (it.children && it.children.length > 0) {
        traverse(it.children);
      }
    }
  }
  traverse(items);
  return sources;
}

function extractIcon(cfg?: NavigationConfigItem, resolved?: ResolvedContent): string | undefined {
  if (cfg?.icon && typeof cfg.icon === 'string' && cfg.icon.trim()) return cfg.icon.trim();
  const fm = resolved?.frontmatter as Record<string, unknown> | undefined;
  if (fm) {
    if (typeof fm.icon === 'string' && fm.icon.trim()) return fm.icon.trim();
    if (fm.nav && typeof (fm.nav as any).icon === 'string') return (fm.nav as any).icon.trim();
  }
  return undefined;
}

function extractBadge(cfg?: NavigationConfigItem, resolved?: ResolvedContent): string | undefined {
  if (cfg?.badge && typeof cfg.badge === 'string' && cfg.badge.trim()) return cfg.badge.trim();
  const fm = resolved?.frontmatter as Record<string, unknown> | undefined;
  if (fm) {
    if (typeof fm.badge === 'string' && fm.badge.trim()) return fm.badge.trim();
    if (fm.nav && typeof (fm.nav as any).badge === 'string') return (fm.nav as any).badge.trim();
  }
  return undefined;
}

/**
 * Creates an automatic navigation item from a FileNode.
 */
function createPageNavItem(
  file: FileNode,
  index: ContentIndex,
  parentId = 'nav'
): NavigationItem | null {
  const resolved = index.getByPath(file.relativePath);
  if (!resolved || resolved.hidden) {
    return null;
  }

  const slug = resolved.slug ?? '';
  const href = slug ? `/${slug}` : '/';
  const icon = extractIcon(undefined, resolved);
  const badge = extractBadge(undefined, resolved);

  return {
    id: `${parentId}:${file.relativePath}`,
    type: 'page',
    title: resolved.title,
    description: resolved.description,
    icon,
    badge,
    href,
    sourceId: resolved.id,
    relativePath: file.relativePath,
    order: resolved.order,
  };
}

/**
 * Creates an automatic navigation item from a FolderNode.
 */
function createFolderNavItem(
  folder: FolderNode,
  index: ContentIndex,
  placedPaths: Set<string>,
  foldersFirst = true,
  parentId = 'nav',
  excludeList: string[] = []
): NavigationItem | null {
  const currentId = `${parentId}:${folder.relativePath}`;
  const children: NavigationItem[] = [];

  for (const child of folder.children) {
    const normChildRel = normalizePath(child.relativePath);
    if (placedPaths.has(normChildRel) || placedPaths.has(stripMarkdownExtension(normChildRel))) {
      continue;
    }
    if (excludeList.length > 0 && matchesExclude(child.relativePath, excludeList)) {
      continue;
    }

    if (child.type === 'folder') {
      const childFolderItem = createFolderNavItem(child, index, placedPaths, foldersFirst, currentId, excludeList);
      if (childFolderItem) {
        children.push(childFolderItem);
      }
    } else if (child.type === 'file') {
      const childPageItem = createPageNavItem(child, index, currentId);
      if (childPageItem) {
        children.push(childPageItem);
      }
    }
  }

  if (children.length === 0) {
    return null;
  }

  const sortedChildren = sortNavigationItems(children, foldersFirst);
  const fsOrder = extractFilesystemOrder(folder.name);

  return {
    id: currentId,
    type: 'section',
    title: humanizeName(folder.name),
    relativePath: folder.relativePath,
    order: fsOrder,
    children: sortedChildren,
  };
}

/**
 * Generates the presentation navigation tree from the content tree, content index, and configuration.
 *
 * Principle:
 * Configuration defines navigation. Markdown defines content semantics.
 * Automatic navigation is generated from the content tree, then configured items override placement/presentation.
 */
export function generateNavigationTree(
  root: FolderNode,
  index: ContentIndex,
  config: SiteConfig = {}
): NavigationItem[] {
  const foldersFirst = config.ordering?.foldersFirst ?? true;
  const navConfig = config.navigation;
  const autoConfig = config.autoDiscovery || config.ordering?.autoDiscovery;
  const autoDiscoveryEnabled = autoConfig?.enabled ?? true;
  const autoExclude = autoConfig?.exclude ?? [];

  // Validate declared config sources if any
  if (navConfig && navConfig.length > 0) {
    const declaredSources = collectConfigSources(navConfig);
    const allContent = index.all();
    const allTreeNodes = flattenNodes(root);

    for (const source of declaredSources) {
      const normSrc = normalizePath(source);
      const normWithoutExt = stripMarkdownExtension(normSrc);

      const found = allContent.some(
        (c) =>
          normalizePath(c.relativePath) === normSrc ||
          stripMarkdownExtension(normalizePath(c.relativePath)) === normWithoutExt ||
          c.id === normSrc ||
          c.id === normWithoutExt
      ) || allTreeNodes.some(
        (n) =>
          normalizePath(n.relativePath) === normSrc ||
          stripMarkdownExtension(normalizePath(n.relativePath)) === normWithoutExt ||
          n.name === normSrc ||
          stripMarkdownExtension(n.name) === normWithoutExt
      );

      if (!found) {
        const available = allContent.map((c) => c.relativePath);
        const suggestionText =
          available.length > 0
            ? `\nAvailable content sources:\n${available.map((p) => `  - ${p}`).join('\n')}`
            : '\nNo markdown content was found in the content directory.';
        throw new Error(`Configuration source not found: "${source}"${suggestionText}`);
      }
    }
  }

  // Case A: No config navigation declared -> pure automatic navigation
  if (!navConfig || navConfig.length === 0) {
    if (!autoDiscoveryEnabled) {
      return [];
    }

    const items: NavigationItem[] = [];
    const placedPaths = new Set<string>();

    for (const child of root.children) {
      if (autoExclude.length > 0 && matchesExclude(child.relativePath, autoExclude)) {
        continue;
      }

      if (child.type === 'folder') {
        const folderItem = createFolderNavItem(child, index, placedPaths, foldersFirst, 'nav', autoExclude);
        if (folderItem) {
          items.push(folderItem);
        }
      } else if (child.type === 'file') {
        const pageItem = createPageNavItem(child, index, 'nav');
        if (pageItem) {
          items.push(pageItem);
        }
      }
    }

    return sortNavigationItems(items, foldersFirst);
  }

  // Case B: Configured navigation customization
  const placedPaths = new Set<string>();

  function buildConfiguredItems(
    items: NavigationConfigItem[],
    parentPath = 'nav'
  ): NavigationItem[] {
    const result: NavigationItem[] = [];

    for (let i = 0; i < items.length; i++) {
      const cfg = items[i];
      const currentNavId = `${parentPath}:${i + 1}`;
      const effectiveQuery = cfg.query || cfg.collection;

      // B.1 Dynamic Collection Query or Virtual Navigation Group
      if (!cfg.source || effectiveQuery) {
        // If hidden, mark all configured children / query matches as placed and skip
        if (cfg.hidden) {
          if (cfg.children) {
            markAllConfigSourcesPlaced(cfg.children, placedPaths);
          }
          if (effectiveQuery) {
            const matches = executeCollectionQuery(effectiveQuery, index);
            for (const m of matches) {
              placedPaths.add(normalizePath(m.relativePath));
              placedPaths.add(stripMarkdownExtension(normalizePath(m.relativePath)));
            }
          }
          if (cfg.source) {
            const normRel = normalizePath(cfg.source);
            placedPaths.add(normRel);
            placedPaths.add(stripMarkdownExtension(normRel));
          }
          continue;
        }

        let childItems: NavigationItem[] = [];

        // 1. If explicit children provided
        if (cfg.children && cfg.children.length > 0) {
          childItems = buildConfiguredItems(cfg.children, currentNavId);
        }

        // 2. If dynamic query provided, populate child items dynamically from content index
        if (effectiveQuery) {
          const matchingContent = executeCollectionQuery(effectiveQuery, index);
          for (const item of matchingContent) {
            const normRel = normalizePath(item.relativePath);
            placedPaths.add(normRel);
            placedPaths.add(stripMarkdownExtension(normRel));

            if (item.hidden) {
              continue;
            }

            const slug = item.slug ?? '';
            const href = slug ? `/${slug}` : '/';
            const icon = extractIcon(undefined, item);
            const badge = extractBadge(undefined, item);

            childItems.push({
              id: `${currentNavId}:${normRel}`,
              type: 'page',
              title: item.title,
              description: item.description,
              icon,
              badge,
              href,
              sourceId: item.id,
              relativePath: item.relativePath,
              order: item.order,
            });
          }
        }

        // Parent group/section metadata
        let groupSourceId: string | undefined;
        let groupHref: string | undefined = cfg.href;
        let groupRelPath: string | undefined;

        if (cfg.source) {
          const node = findNodeByPath(root, cfg.source);
          const resolved = index.getByPath(cfg.source);
          const normRel = normalizePath(cfg.source);
          placedPaths.add(normRel);
          placedPaths.add(stripMarkdownExtension(normRel));

          if (resolved) {
            groupSourceId = resolved.id;
            groupRelPath = resolved.relativePath;
            if (!groupHref) {
              const slug = resolved.slug ?? '';
              groupHref = slug ? `/${slug}` : '/';
            }
          } else if (node) {
            groupRelPath = node.relativePath;
          }
        }

        result.push({
          id: currentNavId,
          type: cfg.source ? 'section' : 'group',
          title: cfg.title || (cfg.source ? humanizeName(cfg.source) : 'Group'),
          description: cfg.description,
          icon: cfg.icon,
          badge: cfg.badge,
          order: cfg.order,
          href: groupHref,
          sourceId: groupSourceId,
          relativePath: groupRelPath,
          children: childItems,
        });
        continue;
      }

      // B.2 Source-backed item (File or Folder)
      const node = findNodeByPath(root, cfg.source);
      const resolved = index.getByPath(cfg.source);

      // Source is a File / ResolvedContent
      if ((node && node.type === 'file') || resolved) {
        const fileRelPath = node ? node.relativePath : (resolved?.relativePath || cfg.source);
        const normRel = normalizePath(fileRelPath);
        placedPaths.add(normRel);
        placedPaths.add(stripMarkdownExtension(normRel));

        // Determine visibility:
        // config.hidden === false -> visible (even if frontmatter hidden)
        // config.hidden === true -> hidden
        // config.hidden === undefined -> frontmatter hidden decides
        const isHidden = cfg.hidden !== undefined ? cfg.hidden : (resolved?.hidden ?? false);
        if (isHidden) {
          continue;
        }

        const fallbackTitle = resolved?.title || humanizeName(fileRelPath);
        const title = cfg.title || fallbackTitle;
        const description = cfg.description || resolved?.description;
        const icon = extractIcon(cfg, resolved);
        const badge = extractBadge(cfg, resolved);
        const order = cfg.order ?? resolved?.order;
        const slug = cfg.href ? cfg.href.replace(/^\/+|\/+$/g, '') : (resolved?.slug ?? '');
        const href = cfg.href || (slug ? `/${slug}` : '/');

        result.push({
          id: `${currentNavId}:${normRel}`,
          type: 'page',
          title,
          description,
          icon,
          badge,
          href,
          sourceId: resolved?.id || stripMarkdownExtension(normRel),
          relativePath: fileRelPath,
          order,
        });
      } else if (node && node.type === 'folder') {
        // Source is a Folder
        const normRel = normalizePath(node.relativePath);
        placedPaths.add(normRel);

        if (cfg.hidden) {
          // Mark all descendants as placed so they don't appear in remaining auto navigation
          for (const d of flattenNodes(node)) {
            placedPaths.add(normalizePath(d.relativePath));
            placedPaths.add(stripMarkdownExtension(normalizePath(d.relativePath)));
          }
          continue;
        }

        const title = cfg.title || humanizeName(node.name);
        const description = cfg.description;
        const order = cfg.order;
        const icon = cfg.icon;
        const badge = cfg.badge;

        let children: NavigationItem[] = [];

        if (cfg.children && cfg.children.length > 0) {
          // Explicit children provided: mark all descendants as placed, only show explicit children
          for (const d of flattenNodes(node)) {
            placedPaths.add(normalizePath(d.relativePath));
            placedPaths.add(stripMarkdownExtension(normalizePath(d.relativePath)));
          }
          children = buildConfiguredItems(cfg.children, currentNavId);
        } else {
          // Inferred folder descendants
          for (const childNode of node.children) {
            const childNormRel = normalizePath(childNode.relativePath);
            if (placedPaths.has(childNormRel) || placedPaths.has(stripMarkdownExtension(childNormRel))) {
              continue;
            }
            if (autoExclude.length > 0 && matchesExclude(childNode.relativePath, autoExclude)) {
              continue;
            }

            if (childNode.type === 'folder') {
              const childFolder = createFolderNavItem(childNode, index, placedPaths, foldersFirst, currentNavId, autoExclude);
              if (childFolder) {
                children.push(childFolder);
              }
            } else if (childNode.type === 'file') {
              const childPage = createPageNavItem(childNode, index, currentNavId);
              if (childPage) {
                children.push(childPage);
              }
            }
          }
          children = sortNavigationItems(children, foldersFirst);
        }

        result.push({
          id: `${currentNavId}:${normRel}`,
          type: 'section',
          title,
          description,
          icon,
          badge,
          relativePath: node.relativePath,
          order,
          children,
        });
      }
    }

    return result;
  }

  function markAllConfigSourcesPlaced(items: NavigationConfigItem[], placed: Set<string>) {
    for (const item of items) {
      if (item.source) {
        const norm = normalizePath(item.source);
        placed.add(norm);
        placed.add(stripMarkdownExtension(norm));
      }
      if (item.children) {
        markAllConfigSourcesPlaced(item.children, placed);
      }
    }
  }

  // 1. Build configured items
  const configuredItems = buildConfiguredItems(navConfig, 'nav');

  // 2. Collect remaining unplaced items from automatic content tree (if autoDiscovery is enabled)
  const remainingAutomaticItems: NavigationItem[] = [];
  if (autoDiscoveryEnabled) {
    for (const child of root.children) {
      const normChild = normalizePath(child.relativePath);
      if (placedPaths.has(normChild) || placedPaths.has(stripMarkdownExtension(normChild))) {
        continue;
      }
      if (autoExclude.length > 0 && matchesExclude(child.relativePath, autoExclude)) {
        continue;
      }

      if (child.type === 'folder') {
        const folderItem = createFolderNavItem(child, index, placedPaths, foldersFirst, 'auto', autoExclude);
        if (folderItem) {
          remainingAutomaticItems.push(folderItem);
        }
      } else if (child.type === 'file') {
        const pageItem = createPageNavItem(child, index, 'auto');
        if (pageItem) {
          remainingAutomaticItems.push(pageItem);
        }
      }
    }
  }

  const sortedRemaining = sortNavigationItems(remainingAutomaticItems, foldersFirst);

  return [...configuredItems, ...sortedRemaining];
}
