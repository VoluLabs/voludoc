#!/usr/bin/env node

// src/cli/index.ts
import path7 from "node:path";
import fs8 from "node:fs";
import { Command } from "commander";

// src/config/loader.ts
import YAML from "yaml";
import fs from "node:fs";
import path from "node:path";

// src/utils/paths.ts
function normalizePath(pathStr) {
  if (!pathStr) return "";
  let normalized = pathStr.replace(/\\/g, "/");
  normalized = normalized.replace(/\/+/g, "/");
  if (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  if (normalized.startsWith("./")) {
    normalized = normalized.slice(2);
  }
  return normalized;
}
function joinPaths(...segments) {
  const valid = segments.filter((s) => typeof s === "string" && s.length > 0);
  if (valid.length === 0) return "";
  const startsWithSlash = valid[0].startsWith("/") || valid[0].startsWith("\\");
  const parts = [];
  for (const seg of valid) {
    const norm = normalizePath(seg);
    const subParts = norm.split("/").filter((p) => p.length > 0 && p !== ".");
    for (const p of subParts) {
      if (p === "..") {
        if (parts.length > 0 && parts[parts.length - 1] !== "..") {
          parts.pop();
        } else if (!startsWithSlash) {
          parts.push("..");
        }
      } else {
        parts.push(p);
      }
    }
  }
  const joined = parts.join("/");
  return startsWithSlash ? `/${joined}` : joined;
}
function stripMarkdownExtension(pathStr) {
  return pathStr.replace(/\.(md|markdown)$/i, "");
}
function isMarkdownFile(pathStr) {
  return /\.(md|markdown)$/i.test(pathStr);
}
function getBaseName(pathStr, ext) {
  if (!pathStr) return "";
  const norm = normalizePath(pathStr);
  const segments = norm.split("/");
  let base = segments[segments.length - 1] || "";
  if (ext && base.endsWith(ext)) {
    base = base.slice(0, -ext.length);
  }
  return base;
}
function getDirName(pathStr) {
  if (!pathStr) return "";
  const norm = normalizePath(pathStr);
  const segments = norm.split("/");
  if (segments.length <= 1) return "";
  return segments.slice(0, -1).join("/");
}
function getFileExtension(pathStr) {
  if (!pathStr) return "";
  const base = getBaseName(pathStr);
  const lastDot = base.lastIndexOf(".");
  if (lastDot === -1 || lastDot === 0) return "";
  return base.slice(lastDot).toLowerCase();
}
var MIME_MAP = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".bmp": "image/bmp",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".tar": "application/x-tar",
  ".gz": "application/gzip",
  ".json": "application/json",
  ".yaml": "application/yaml",
  ".yml": "application/yaml",
  ".xml": "application/xml",
  ".csv": "text/csv",
  ".txt": "text/plain",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf"
};
function getMimeType(pathStr) {
  const ext = getFileExtension(pathStr);
  return MIME_MAP[ext] || "application/octet-stream";
}
function isConfigFile(pathStr) {
  const base = getBaseName(pathStr).toLowerCase();
  return base === "config.json" || base === "config.yaml" || base === "config.yml" || base === ".site.json" || base === "site.config.json" || base === "site.config.yaml" || base === "site.config.yml";
}

// src/utils/strings.ts
var ACRONYMS = /* @__PURE__ */ new Set(["api", "cli", "sdk", "url", "uri", "html", "css", "js", "ts", "json", "yaml", "yml", "faq", "ui", "ux", "rest", "graphql", "jwt", "oauth", "sql", "nosql", "ci", "cd"]);
function humanizeName(nameOrPath) {
  if (!nameOrPath) return "";
  const base = stripMarkdownExtension(getBaseName(nameOrPath));
  const strippedOrder = base.replace(/^\d+[-_.]\s*/, "");
  const words = strippedOrder.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_.]+/g, " ").trim().split(/\s+/);
  return words.map((word) => {
    const lower = word.toLowerCase();
    if (ACRONYMS.has(lower)) {
      return lower.toUpperCase();
    }
    if (lower === "ci-cd" || lower === "cicd") {
      return "CI/CD";
    }
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  }).join(" ");
}
function generateSlug(relativePath) {
  const normalized = normalizePath(relativePath);
  const withoutExt = stripMarkdownExtension(normalized);
  const segments = withoutExt.split("/").filter(Boolean).map((seg) => {
    const stripped = seg.replace(/^\d+[-_.]\s*/, "");
    return stripped.toLowerCase().replace(/[^a-z0-9-_]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  });
  if (segments.length === 1 && (segments[0] === "index" || segments[0] === "readme")) {
    return "";
  }
  if (segments.length > 1 && (segments[segments.length - 1] === "index" || segments[segments.length - 1] === "readme")) {
    segments.pop();
  }
  return segments.join("/");
}
function slugify(text) {
  if (!text) return "";
  return text.toLowerCase().replace(/[^a-z0-9\s-_]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-");
}

// src/config/schema.ts
import { z } from "zod";
var CollectionFilterSchema = z.object({
  kind: z.enum(["page", "post", "collection"]).optional(),
  categories: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  publishedAfter: z.string().optional(),
  publishedBefore: z.string().optional()
}).passthrough();
var CollectionSortSchema = z.object({
  field: z.enum(["publishedAt", "title", "order"]),
  direction: z.enum(["asc", "desc"]).optional()
}).passthrough();
var CollectionQuerySchema = z.object({
  filter: CollectionFilterSchema.optional(),
  sort: CollectionSortSchema.optional(),
  limit: z.number().positive().optional(),
  pageSize: z.number().positive().optional()
}).passthrough();
var AutoDiscoverySchema = z.object({
  enabled: z.boolean().default(true),
  exclude: z.array(z.string()).optional()
}).passthrough();
var NavigationConfigItemSchema = z.lazy(
  () => z.object({
    source: z.string().optional(),
    title: z.string().optional(),
    description: z.string().optional(),
    icon: z.string().optional(),
    badge: z.string().optional(),
    hidden: z.boolean().optional(),
    order: z.number().optional(),
    href: z.string().optional(),
    query: CollectionQuerySchema.optional(),
    collection: CollectionQuerySchema.optional(),
    children: z.array(NavigationConfigItemSchema).optional()
  }).refine(
    (item) => item.source && item.source.trim() !== "" || item.title && item.title.trim() !== "" || item.query !== void 0 || item.collection !== void 0,
    {
      message: 'Navigation item must have a "source", "title" (virtual group), or "query"/"collection" definition.'
    }
  ).passthrough()
);
var SiteConfigSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  baseUrl: z.string().optional(),
  siteUrl: z.string().optional(),
  theme: z.string().optional(),
  favicon: z.string().optional(),
  ogImage: z.string().optional(),
  cleanUrls: z.boolean().optional(),
  generateTagPages: z.boolean().optional(),
  generateLlmsTxt: z.boolean().optional(),
  customCss: z.union([z.string(), z.array(z.string())]).optional(),
  customJs: z.union([z.string(), z.array(z.string())]).optional(),
  navigation: z.array(NavigationConfigItemSchema).optional(),
  autoDiscovery: AutoDiscoverySchema.optional(),
  ordering: z.object({
    foldersFirst: z.boolean().default(true),
    autoDiscovery: AutoDiscoverySchema.optional()
  }).optional(),
  links: z.object({
    validate: z.boolean().default(true),
    onBrokenLink: z.enum(["warn", "error", "ignore"]).default("warn"),
    rewriteRelativeLinks: z.boolean().default(false)
  }).optional(),
  search: z.object({
    enabled: z.boolean().optional(),
    indexHeadings: z.boolean().optional(),
    minHeadingDepth: z.number().optional(),
    maxHeadingDepth: z.number().optional(),
    maxSnippetLength: z.number().optional()
  }).optional()
}).passthrough();

// src/config/loader.ts
var CANDIDATE_CONFIG_NAMES = [
  "voludoc.config.yaml",
  "voludoc.config.yml",
  "voludoc.config.json",
  "config.yaml",
  "config.yml",
  "config.json",
  ".site.json",
  "site.config.yaml",
  "site.config.yml",
  "site.config.json",
  ".contentrc.yaml",
  ".contentrc.yml",
  ".contentrc.json",
  "content.yaml",
  "content.yml",
  "content.json"
];
function loadConfig(contentDir, explicitConfigPath, virtualFiles) {
  let rawContent = null;
  let resolvedConfigPath = void 0;
  if (virtualFiles) {
    if (explicitConfigPath) {
      const norm = normalizePath(explicitConfigPath);
      if (virtualFiles[norm] !== void 0) {
        rawContent = virtualFiles[norm];
        resolvedConfigPath = norm;
      } else {
        throw new Error(`Configuration file not found in virtual filesystem: ${explicitConfigPath}`);
      }
    } else {
      for (const candidate of CANDIDATE_CONFIG_NAMES) {
        const fullCandidate = joinPaths(contentDir, candidate);
        const rootCandidate = normalizePath(candidate);
        if (virtualFiles[fullCandidate] !== void 0) {
          rawContent = virtualFiles[fullCandidate];
          resolvedConfigPath = fullCandidate;
          break;
        } else if (virtualFiles[rootCandidate] !== void 0) {
          rawContent = virtualFiles[rootCandidate];
          resolvedConfigPath = rootCandidate;
          break;
        }
      }
    }
  } else {
    if (typeof process === "undefined" || !process.versions?.node) {
      throw new Error("Disk configuration loading is only supported in Node.js runtime.");
    }
    if (explicitConfigPath) {
      const resolvedPath = path.resolve(explicitConfigPath);
      if (!fs.existsSync(resolvedPath)) {
        throw new Error(`Configuration file not found at: ${explicitConfigPath}`);
      }
      try {
        rawContent = fs.readFileSync(resolvedPath, "utf-8");
        resolvedConfigPath = resolvedPath;
      } catch (err) {
        throw new Error(`Unable to read configuration file at ${explicitConfigPath}: ${err instanceof Error ? err.message : String(err)}`);
      }
    } else {
      for (const candidate of CANDIDATE_CONFIG_NAMES) {
        const candidatePath = path.join(contentDir, candidate);
        if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
          try {
            rawContent = fs.readFileSync(candidatePath, "utf-8");
            resolvedConfigPath = candidatePath;
            break;
          } catch (err) {
            throw new Error(`Unable to read discovered configuration file at ${candidatePath}: ${err instanceof Error ? err.message : String(err)}`);
          }
        }
      }
    }
  }
  if (rawContent === null) {
    const defaultTitle = humanizeName(getBaseName(contentDir)) || "Documentation";
    return {
      config: {
        title: defaultTitle
      },
      configPath: void 0
    };
  }
  let parsedYaml;
  try {
    parsedYaml = YAML.parse(rawContent);
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid YAML syntax in configuration file (${resolvedConfigPath}):
${errorMsg}`);
  }
  if (parsedYaml === null || parsedYaml === void 0) {
    parsedYaml = {};
  }
  const parseResult = SiteConfigSchema.safeParse(parsedYaml);
  if (!parseResult.success) {
    const issues = parseResult.error.issues.map((issue) => `  - [${issue.path.join(".") || "root"}]: ${issue.message}`).join("\n");
    throw new Error(`Invalid configuration schema in ${resolvedConfigPath}:
${issues}`);
  }
  const config = parseResult.data;
  if (!config.title) {
    config.title = humanizeName(getBaseName(contentDir)) || "Documentation";
  }
  return {
    config,
    configPath: resolvedConfigPath
  };
}

// src/core/content-tree.ts
function flattenNodes(root) {
  const result = [];
  function traverse(node) {
    result.push(node);
    if (node.type === "folder") {
      for (const child of node.children) {
        traverse(child);
      }
    }
  }
  traverse(root);
  return result;
}
function getAllFiles(root) {
  return flattenNodes(root).filter((node) => node.type === "file");
}
function getAllAssets(root) {
  return flattenNodes(root).filter((node) => node.type === "asset");
}
function getAllFolders(root) {
  return flattenNodes(root).filter((node) => node.type === "folder");
}
function findNodeByPath(root, targetPath) {
  const norm = normalizePath(targetPath);
  const normWithoutExt = stripMarkdownExtension(norm);
  const all = flattenNodes(root);
  const exact = all.find((n) => normalizePath(n.relativePath) === norm);
  if (exact) return exact;
  const extMatch = all.find((n) => stripMarkdownExtension(normalizePath(n.relativePath)) === normWithoutExt);
  if (extMatch) return extMatch;
  const slugMatch = all.find((n) => n.type === "file" && (n.slug === norm || n.slug === normWithoutExt));
  if (slugMatch) return slugMatch;
  const nameMatch = all.find(
    (n) => n.name === norm || stripMarkdownExtension(n.name) === normWithoutExt
  );
  if (nameMatch) return nameMatch;
  return void 0;
}

// src/core/asset-resolver.ts
function resolveAssets(root) {
  const assetNodes = getAllAssets(root);
  return assetNodes.map((node) => {
    const item = {
      id: node.relativePath,
      sourcePath: node.sourcePath,
      relativePath: node.relativePath,
      name: node.name,
      extension: node.extension,
      mimeType: node.mimeType,
      size: node.size,
      rawContent: node.rawContent,
      referencedBy: []
    };
    return item;
  });
}
function findAssetByPath(assets, targetPath, fromDocumentRelPath) {
  if (!targetPath) return void 0;
  let cleanTarget = targetPath.trim();
  const queryIndex = cleanTarget.indexOf("?");
  if (queryIndex !== -1) {
    cleanTarget = cleanTarget.slice(0, queryIndex);
  }
  const hashIndex = cleanTarget.indexOf("#");
  if (hashIndex !== -1) {
    cleanTarget = cleanTarget.slice(0, hashIndex);
  }
  const norm = normalizePath(cleanTarget);
  const directMatch = assets.find((a) => a.relativePath === norm || a.id === norm);
  if (directMatch) return directMatch;
  if (fromDocumentRelPath && (norm.startsWith("./") || norm.startsWith("../") || !norm.startsWith("/"))) {
    const docDir = getDirName(fromDocumentRelPath);
    const resolvedRel = normalizePath(joinPaths(docDir, norm));
    const relMatch = assets.find((a) => a.relativePath === resolvedRel || a.id === resolvedRel);
    if (relMatch) return relMatch;
  }
  const strippedNorm = norm.replace(/^\/+/, "");
  const strippedMatch = assets.find((a) => a.relativePath === strippedNorm || a.id === strippedNorm);
  if (strippedMatch) return strippedMatch;
  const filename = norm.split("/").pop();
  if (filename) {
    const filenameMatches = assets.filter((a) => a.name === filename);
    if (filenameMatches.length === 1) {
      return filenameMatches[0];
    }
  }
  return void 0;
}

// src/core/collection-resolver.ts
function buildCollectionPagination(itemIds, pageSize) {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = itemIds.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const pages = [];
  for (let p = 1; p <= totalPages; p++) {
    const startIdx = (p - 1) * safePageSize;
    const endIdx = startIdx + safePageSize;
    const pageItemIds = itemIds.slice(startIdx, endIdx);
    pages.push({
      pageNumber: p,
      itemIds: pageItemIds,
      hasNextPage: p < totalPages,
      hasPrevPage: p > 1
    });
  }
  return {
    pageSize: safePageSize,
    totalPages,
    totalItems,
    pages
  };
}
function resolveCollections(contentList, index) {
  return contentList.map((item) => {
    if (item.kind !== "collection") {
      return item;
    }
    const matchingIds = queryCollectionItems(item, index);
    const pageSize = typeof item.query?.pageSize === "number" && item.query.pageSize > 0 ? item.query.pageSize : typeof item.frontmatter?.pageSize === "number" && item.frontmatter.pageSize > 0 ? item.frontmatter.pageSize : void 0;
    let pagination;
    if (pageSize !== void 0) {
      pagination = buildCollectionPagination(matchingIds, pageSize);
    }
    const updatedCollection = {
      ...item,
      items: matchingIds,
      pagination
    };
    return updatedCollection;
  });
}
function executeCollectionQuery(query = {}, index, selfId) {
  const filter = query.filter || {};
  const sort = query.sort;
  const limit = query.limit;
  const allItems = index.all();
  const filtered = allItems.filter((candidate) => {
    if (selfId && candidate.id === selfId) {
      return false;
    }
    if (filter.kind && candidate.kind !== filter.kind) {
      return false;
    }
    if (filter.categories && filter.categories.length > 0) {
      if (candidate.kind !== "post") {
        return false;
      }
      const post = candidate;
      const candidateCategories = (post.categories || []).map((c) => c.toLowerCase());
      const hasMatch = filter.categories.some((fc) => candidateCategories.includes(fc.toLowerCase()));
      if (!hasMatch) {
        return false;
      }
    }
    if (filter.tags && filter.tags.length > 0) {
      if (candidate.kind !== "post") {
        return false;
      }
      const post = candidate;
      const candidateTags = (post.tags || []).map((t) => t.toLowerCase());
      const hasMatch = filter.tags.some((ft) => candidateTags.includes(ft.toLowerCase()));
      if (!hasMatch) {
        return false;
      }
    }
    if (filter.publishedAfter) {
      if (candidate.kind !== "post") {
        return false;
      }
      const post = candidate;
      if (!post.publishedAt) {
        return false;
      }
      const candidateTime = new Date(post.publishedAt).getTime();
      const afterTime = new Date(filter.publishedAfter).getTime();
      if (isNaN(candidateTime) || isNaN(afterTime) || candidateTime < afterTime) {
        return false;
      }
    }
    if (filter.publishedBefore) {
      if (candidate.kind !== "post") {
        return false;
      }
      const post = candidate;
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
  const sortField = sort?.field || (filter.kind === "post" ? "publishedAt" : "title");
  const defaultDir = sortField === "publishedAt" ? "desc" : "asc";
  const sortDir = sort?.direction || defaultDir;
  filtered.sort((a, b) => {
    let comparison = 0;
    if (sortField === "publishedAt") {
      const dateA = a.kind === "post" && a.publishedAt ? new Date(a.publishedAt).getTime() : void 0;
      const dateB = b.kind === "post" && b.publishedAt ? new Date(b.publishedAt).getTime() : void 0;
      const hasDateA = dateA !== void 0 && !isNaN(dateA);
      const hasDateB = dateB !== void 0 && !isNaN(dateB);
      if (hasDateA && hasDateB) {
        comparison = dateA - dateB;
      } else if (hasDateA) {
        return -1;
      } else if (hasDateB) {
        return 1;
      } else {
        comparison = 0;
      }
    } else if (sortField === "order") {
      const hasOrderA = a.order !== void 0 && a.order !== null;
      const hasOrderB = b.order !== void 0 && b.order !== null;
      if (hasOrderA && hasOrderB) {
        comparison = a.order - b.order;
      } else if (hasOrderA) {
        return -1;
      } else if (hasOrderB) {
        return 1;
      } else {
        comparison = 0;
      }
    } else {
      comparison = a.title.localeCompare(b.title, void 0, { sensitivity: "base", numeric: true });
    }
    if (sortDir === "desc") {
      comparison = -comparison;
    }
    if (comparison === 0) {
      return a.id.localeCompare(b.id);
    }
    return comparison;
  });
  if (limit !== void 0 && limit > 0) {
    return filtered.slice(0, limit);
  }
  return filtered;
}
function queryCollectionItems(collection, index) {
  return executeCollectionQuery(collection.query || {}, index, collection.id).map((item) => item.id);
}

// src/core/content-index.ts
var InMemoryContentIndex = class {
  constructor(items) {
    this.items = [...items];
    this.idMap = /* @__PURE__ */ new Map();
    this.pathMap = /* @__PURE__ */ new Map();
    for (const item of this.items) {
      this.indexItem(item);
    }
  }
  indexItem(item) {
    const normRel = normalizePath(item.relativePath);
    const normWithoutExt = stripMarkdownExtension(normRel);
    this.idMap.set(item.id, item);
    this.pathMap.set(normRel, item);
    this.pathMap.set(normWithoutExt, item);
    if (item.slug) {
      this.pathMap.set(item.slug, item);
    }
  }
  getById(id) {
    return this.idMap.get(id);
  }
  getByPath(pathOrSlug) {
    if (!pathOrSlug) return void 0;
    const norm = normalizePath(pathOrSlug);
    const withoutExt = stripMarkdownExtension(norm);
    return this.idMap.get(pathOrSlug) || this.idMap.get(norm) || this.idMap.get(withoutExt) || this.pathMap.get(norm) || this.pathMap.get(withoutExt) || this.pathMap.get(pathOrSlug);
  }
  all() {
    return [...this.items];
  }
  findByKind(kind) {
    return this.items.filter((item) => item.kind === kind);
  }
};

// src/core/diagnostics-reporter.ts
function summarizeDiagnostics(diagnostics) {
  let errors = 0;
  let warnings = 0;
  const rules = {};
  const byFile = {};
  for (const diag of diagnostics) {
    if (diag.level === "error") errors++;
    if (diag.level === "warning") warnings++;
    if (diag.rule) {
      rules[diag.rule] = (rules[diag.rule] || 0) + 1;
    }
    const fileKey = diag.sourcePath || "(global)";
    if (!byFile[fileKey]) {
      byFile[fileKey] = [];
    }
    byFile[fileKey].push(diag);
  }
  return {
    errors,
    warnings,
    total: diagnostics.length,
    rules,
    byFile
  };
}
function formatDiagnosticsTerminal(diagnostics, options) {
  const useColors = options?.colors !== false;
  const summary = summarizeDiagnostics(diagnostics);
  if (diagnostics.length === 0) {
    const check = useColors ? "\x1B[32m\u2714\x1B[0m" : "\u2714";
    return `${check} No diagnostics or link issues detected.`;
  }
  const lines = [];
  const header = useColors ? `\x1B[1m\x1B[4mCompilation Diagnostics Report\x1B[0m (${summary.errors} errors, ${summary.warnings} warnings)` : `Compilation Diagnostics Report (${summary.errors} errors, ${summary.warnings} warnings)`;
  lines.push(header);
  lines.push("");
  for (const [file, items] of Object.entries(summary.byFile)) {
    const fileHeader = useColors ? `\x1B[1m\x1B[34m\u{1F4C4} ${file}\x1B[0m` : `\u{1F4C4} ${file}`;
    lines.push(fileHeader);
    for (const item of items) {
      const isError = item.level === "error";
      const badge = useColors ? isError ? "\x1B[41m\x1B[37m ERROR \x1B[0m" : "\x1B[43m\x1B[30m WARN  \x1B[0m" : `[${item.level.toUpperCase()}]`;
      const ruleTag = item.rule ? useColors ? ` \x1B[90m(${item.rule})\x1B[0m` : ` (${item.rule})` : "";
      const lineCol = item.line ? `:${item.line}${item.column ? `:${item.column}` : ""}` : "";
      const location = lineCol ? useColors ? `\x1B[90m${lineCol}\x1B[0m ` : `${lineCol} ` : "";
      lines.push(`  ${badge} ${location}${item.message}${ruleTag}`);
      if (item.suggestion) {
        const sugg = useColors ? `    \x1B[36m\u21B3 Suggestion:\x1B[0m ${item.suggestion}` : `    \u21B3 Suggestion: ${item.suggestion}`;
        lines.push(sugg);
      }
    }
    lines.push("");
  }
  const footerIcon = summary.errors > 0 ? useColors ? "\x1B[31m\u2716\x1B[0m" : "\u2716" : useColors ? "\x1B[33m\u25B2\x1B[0m" : "\u25B2";
  const footerText = useColors ? `${footerIcon} \x1B[1mFinished with ${summary.errors} error(s) and ${summary.warnings} warning(s).\x1B[0m` : `${footerIcon} Finished with ${summary.errors} error(s) and ${summary.warnings} warning(s).`;
  lines.push(footerText);
  return lines.join("\n");
}
function formatDiagnosticsGitHub(diagnostics) {
  const lines = [];
  for (const diag of diagnostics) {
    const level = diag.level === "error" ? "error" : "warning";
    const params = [];
    if (diag.sourcePath) {
      params.push(`file=${diag.sourcePath}`);
    }
    if (diag.line) {
      params.push(`line=${diag.line}`);
    }
    if (diag.column) {
      params.push(`col=${diag.column}`);
    }
    if (diag.rule) {
      params.push(`title=${diag.rule}`);
    }
    const paramStr = params.length > 0 ? ` ${params.join(",")}` : "";
    lines.push(`::${level}${paramStr}::${diag.message}`);
  }
  return lines.join("\n");
}
function formatDiagnosticsJson(diagnostics) {
  const summary = summarizeDiagnostics(diagnostics);
  return JSON.stringify(
    {
      summary: {
        total: summary.total,
        errors: summary.errors,
        warnings: summary.warnings,
        rules: summary.rules
      },
      diagnostics
    },
    null,
    2
  );
}
function auditContentQuality(contentList, _config) {
  const diagnostics = [];
  const slugOccurrences = /* @__PURE__ */ new Map();
  for (const item of contentList) {
    if (item.hidden) continue;
    const existing = slugOccurrences.get(item.slug) || [];
    existing.push(item.relativePath);
    slugOccurrences.set(item.slug, existing);
    if (!item.title || item.title.trim() === "") {
      diagnostics.push({
        level: "warning",
        message: `Content item in '${item.relativePath}' has no title defined in frontmatter or H1.`,
        sourcePath: item.relativePath,
        rule: "missing-title",
        suggestion: 'Add "title: Your Title" to the frontmatter or include a top-level "# Title".'
      });
    }
    const fm = item.frontmatter || {};
    const hasStructuredSections = Boolean(
      fm.hero || fm.features || fm.steps || fm.sections || fm.about || fm.form || fm.newsletterForm
    );
    if (item.kind !== "collection" && !hasStructuredSections && (!item.content || item.content.trim().length === 0)) {
      diagnostics.push({
        level: "warning",
        message: `Document '${item.relativePath}' has an empty content body.`,
        sourcePath: item.relativePath,
        rule: "empty-document",
        suggestion: "Add markdown content or mark the file as hidden in frontmatter."
      });
    }
    if ("publishedAt" in item && item.publishedAt) {
      const parsed = Date.parse(item.publishedAt);
      if (isNaN(parsed)) {
        diagnostics.push({
          level: "error",
          message: `Invalid date format '${item.publishedAt}' for publishedAt in '${item.relativePath}'.`,
          sourcePath: item.relativePath,
          rule: "invalid-date",
          suggestion: "Use ISO 8601 format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ssZ)."
        });
      }
    }
  }
  for (const [slug, paths] of slugOccurrences.entries()) {
    if (paths.length > 1) {
      for (const p of paths) {
        diagnostics.push({
          level: "error",
          message: `Slug collision detected for '/${slug}'. Multiple files resolve to this permalink: ${paths.join(", ")}`,
          sourcePath: p,
          rule: "duplicate-slug",
          suggestion: 'Explicitly configure distinct "slug" frontmatter values.'
        });
      }
    }
  }
  return diagnostics;
}

// src/core/includes.ts
var INCLUDE_DIRECTIVE_RE = /^([ \t]*)<!--\s*@include:\s*([^\s>][^>]*?)\s*-->[ \t]*$/;
var MAX_INCLUDE_DEPTH = 10;
function isPartialPath(relativePath) {
  const norm = normalizePath(relativePath);
  if (!norm) return false;
  return norm.split("/").some((seg) => seg.startsWith("_"));
}
function collectAllFiles(folder, map) {
  for (const child of folder.children) {
    if (child.type === "folder") {
      collectAllFiles(child, map);
    } else if (child.type === "file") {
      map.set(normalizePath(child.relativePath), child);
    }
  }
}
function resolveIncludePath(currentRelPath, rawTarget) {
  const trimmed = rawTarget.trim().replace(/^['"]|['"]$/g, "");
  if (!trimmed) return null;
  let segments;
  if (trimmed.startsWith("/")) {
    segments = trimmed.slice(1).split("/");
  } else {
    const currentParts = normalizePath(currentRelPath).split("/");
    currentParts.pop();
    segments = [...currentParts, ...trimmed.split("/")];
  }
  const resolved = [];
  for (const seg of segments) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      if (resolved.length === 0) {
        return null;
      }
      resolved.pop();
    } else {
      resolved.push(seg);
    }
  }
  return resolved.join("/");
}
function expandContentRecursive(file, fileMap, stack, diagnostics, depth) {
  const lines = file.content.split(/\r?\n/);
  const output = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && trimmed.slice(marker.length).trim() === "") {
        inFence = false;
      }
      output.push(line);
      continue;
    }
    if (inFence) {
      output.push(line);
      continue;
    }
    const match = line.match(INCLUDE_DIRECTIVE_RE);
    if (!match) {
      output.push(line);
      continue;
    }
    const indent = match[1] || "";
    const rawTarget = match[2].trim();
    const resolvedPath = resolveIncludePath(file.relativePath, rawTarget);
    if (!resolvedPath) {
      diagnostics.push({
        level: "warning",
        rule: "include-invalid-path",
        sourcePath: file.relativePath,
        targetPath: rawTarget,
        line: i + 1,
        message: `Invalid include path "${rawTarget}" (cannot traverse outside content root).`,
        suggestion: "Use a relative path inside your content directory, e.g. ./_partials/snippet.md."
      });
      output.push(line);
      continue;
    }
    const targetFile = fileMap.get(resolvedPath) || (!resolvedPath.endsWith(".md") ? fileMap.get(`${resolvedPath}.md`) : void 0);
    if (!targetFile) {
      diagnostics.push({
        level: "warning",
        rule: "include-not-found",
        sourcePath: file.relativePath,
        targetPath: resolvedPath,
        line: i + 1,
        message: `Included file "${rawTarget}" was not found (resolved to "${resolvedPath}").`,
        suggestion: `Create "${resolvedPath}" or update the @include directive path.`
      });
      output.push(line);
      continue;
    }
    const targetKey = normalizePath(targetFile.relativePath);
    if (stack.includes(targetKey) || depth >= MAX_INCLUDE_DEPTH) {
      diagnostics.push({
        level: "error",
        rule: "include-cycle",
        sourcePath: file.relativePath,
        targetPath: targetKey,
        line: i + 1,
        message: `Circular @include detected involving "${targetKey}".`,
        suggestion: "Remove the recursive @include cycle between partial files."
      });
      output.push(line);
      continue;
    }
    const expanded = expandContentRecursive(
      targetFile,
      fileMap,
      [...stack, targetKey],
      diagnostics,
      depth + 1
    );
    if (indent) {
      output.push(
        expanded.split(/\r?\n/).map((l) => l ? `${indent}${l}` : l).join("\n")
      );
    } else {
      output.push(expanded);
    }
  }
  return output.join("\n");
}
function transformFolder(folder, fileMap, diagnostics) {
  const newChildren = [];
  for (const child of folder.children) {
    if (child.type === "folder") {
      if (child.name.startsWith("_")) {
        continue;
      }
      newChildren.push(transformFolder(child, fileMap, diagnostics));
    } else if (child.type === "file") {
      if (isPartialPath(child.relativePath)) {
        continue;
      }
      const expandedContent = expandContentRecursive(
        child,
        fileMap,
        [normalizePath(child.relativePath)],
        diagnostics,
        0
      );
      newChildren.push({
        ...child,
        content: expandedContent
      });
    } else {
      newChildren.push(child);
    }
  }
  return {
    ...folder,
    children: newChildren
  };
}
function expandMarkdownIncludes(root) {
  const fileMap = /* @__PURE__ */ new Map();
  collectAllFiles(root, fileMap);
  const diagnostics = [];
  const contentTree = transformFolder(root, fileMap, diagnostics);
  return { contentTree, diagnostics };
}

// src/core/markdown-structure.ts
function stripCodeBlocks(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, (match) => "\n".repeat(match.split("\n").length - 1)).replace(/~~~[\s\S]*?~~~/g, (match) => "\n".repeat(match.split("\n").length - 1));
}
function stripMarkdownFormatting(text) {
  return text.replace(/\{#[a-zA-Z0-9_-]+\}\s*$/g, "").replace(/!\[.*?\]\(.*?\)/g, "").replace(/\[(.*?)\]\(.*?\)/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/_([^_]+)_/g, "$1").replace(/~~([^~]+)~~/g, "$1").replace(/==([^=]+)==/g, "$1").replace(/\+\+([^+]+)\+\+/g, "$1").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}
function extractHeadings(markdown) {
  const cleanMd = stripCodeBlocks(markdown);
  const lines = cleanMd.split("\n");
  const flatHeadings = [];
  const seenSlugs = /* @__PURE__ */ new Map();
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const atxMatch = trimmed.match(/^(#{1,6})\s+(.+?)(?:\s+#+)?$/);
    if (atxMatch) {
      const level = atxMatch[1].length;
      let rawTitle = atxMatch[2];
      const customIdMatch = rawTitle.match(/\{#([a-zA-Z0-9_-]+)\}\s*$/);
      let customId;
      if (customIdMatch) {
        customId = customIdMatch[1];
        rawTitle = rawTitle.replace(/\{#([a-zA-Z0-9_-]+)\}\s*$/, "").trim();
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
        level
      });
      continue;
    }
    if (i + 1 < lines.length && trimmed !== "" && !trimmed.startsWith("#") && !trimmed.startsWith("-") && !trimmed.startsWith(">")) {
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
            level
          });
        }
        i++;
        continue;
      }
    }
  }
  const root = [];
  const stack = [];
  for (const h of flatHeadings) {
    const node = {
      id: h.id,
      title: h.title,
      level: h.level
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
function extractExcerpt(markdown, maxLength = 180) {
  const cleanMd = stripCodeBlocks(markdown);
  const lines = cleanMd.split("\n");
  const paragraphLines = [];
  let inParagraph = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith(">") || line.startsWith("- ") || line.startsWith("* ") || line.startsWith("+ ") || /^\d+\.\s/.test(line) || line.startsWith("|") || line.startsWith("---") || line.startsWith("***") || line.startsWith("___")) {
      if (inParagraph) {
        break;
      }
      continue;
    }
    inParagraph = true;
    paragraphLines.push(line);
  }
  const rawText = paragraphLines.join(" ");
  const cleanText = stripMarkdownFormatting(rawText);
  if (!cleanText) return "";
  if (cleanText.length <= maxLength) {
    return cleanText;
  }
  const truncated = cleanText.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");
  if (lastSpace > maxLength * 0.6) {
    return `${truncated.slice(0, lastSpace)}...`;
  }
  return `${truncated}...`;
}
function calculateReadingTime(markdown) {
  const cleanMd = stripCodeBlocks(markdown);
  const plainText = stripMarkdownFormatting(cleanMd);
  const wordsMatch = plainText.match(/[\w\d'-]+/g);
  const words = wordsMatch ? wordsMatch.length : 0;
  const wordsPerMinute = 200;
  const minutes = Math.max(1, Math.ceil(words / wordsPerMinute));
  return {
    words,
    minutes,
    text: `${minutes} min read`
  };
}
function extractMarkdownLinks(markdown) {
  const lines = markdown.split("\n");
  const links = [];
  let inFencedCode = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFencedCode = !inFencedCode;
      continue;
    }
    if (inFencedCode) continue;
    const lineWithoutInlineCode = line.replace(/`[^`]+`/g, " ");
    const linkRegex = /(!)?\[([^\]]*)\]\(([^)]+)\)/g;
    let match;
    while ((match = linkRegex.exec(lineWithoutInlineCode)) !== null) {
      const isImage = match[1] === "!";
      const text = match[2].trim();
      const rawUrl = match[3].trim();
      const urlMatch = rawUrl.match(/^([^\s'"]+)/);
      const url = urlMatch ? urlMatch[1] : rawUrl;
      links.push({
        text,
        url,
        raw: match[0],
        isImage,
        line: i + 1
      });
    }
  }
  return links;
}

// src/core/link-resolver.ts
function isExternalLink(url) {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:") || trimmed.startsWith("//") || trimmed.startsWith("javascript:") || trimmed.startsWith("data:");
}
function parseLinkTarget(url) {
  const hashIndex = url.indexOf("#");
  if (hashIndex === -1) {
    return { pathPart: url.trim() };
  }
  const pathPart = url.slice(0, hashIndex).trim();
  const anchor = url.slice(hashIndex + 1).trim();
  return { pathPart, anchor: anchor || void 0 };
}
function resolveLinkGraph(contentList, contentIndex, config, assets = []) {
  const linkConfig = config?.links || {};
  const shouldValidate = linkConfig.validate !== false;
  const onBrokenLink = linkConfig.onBrokenLink || "warn";
  const shouldRewrite = linkConfig.rewriteRelativeLinks === true;
  const diagnostics = [];
  let brokenLinkCount = 0;
  const outboundMap = /* @__PURE__ */ new Map();
  const inboundMap = /* @__PURE__ */ new Map();
  for (const item of contentList) {
    outboundMap.set(item.id, /* @__PURE__ */ new Set());
    inboundMap.set(item.id, /* @__PURE__ */ new Set());
  }
  for (const item of contentList) {
    if (!item.content) continue;
    const extracted = extractMarkdownLinks(item.content);
    for (const link of extracted) {
      if (isExternalLink(link.url)) continue;
      if (link.isImage) {
        const asset = findAssetByPath(assets, link.url, item.relativePath);
        if (asset) {
          if (!asset.referencedBy) {
            asset.referencedBy = [];
          }
          if (!asset.referencedBy.includes(item.id)) {
            asset.referencedBy.push(item.id);
          }
        } else if (shouldValidate && onBrokenLink !== "ignore") {
          diagnostics.push({
            level: onBrokenLink === "error" ? "error" : "warning",
            message: `Broken image reference '${link.url}' in '${item.relativePath}'`,
            sourcePath: item.relativePath,
            targetPath: link.url,
            rule: "broken-asset"
          });
          brokenLinkCount++;
        }
        continue;
      }
      const { pathPart, anchor } = parseLinkTarget(link.url);
      if (!pathPart && anchor) {
        if (shouldValidate && item.toc) {
          const anchorExists = checkAnchorExists(item.toc, anchor);
          if (!anchorExists && onBrokenLink !== "ignore") {
            diagnostics.push({
              level: onBrokenLink === "error" ? "error" : "warning",
              message: `Broken anchor link '#${anchor}' in '${item.relativePath}'`,
              sourcePath: item.relativePath,
              targetPath: link.url,
              rule: "broken-anchor"
            });
            brokenLinkCount++;
          }
        }
        continue;
      }
      if (!pathPart) continue;
      const targetItem = resolveTargetItem(pathPart, item.relativePath, contentIndex);
      if (targetItem) {
        outboundMap.get(item.id)?.add(targetItem.id);
        inboundMap.get(targetItem.id)?.add(item.id);
        if (anchor && shouldValidate && targetItem.toc) {
          const anchorExists = checkAnchorExists(targetItem.toc, anchor);
          if (!anchorExists && onBrokenLink !== "ignore") {
            diagnostics.push({
              level: onBrokenLink === "error" ? "error" : "warning",
              message: `Broken anchor '#${anchor}' in link to '${targetItem.relativePath}' from '${item.relativePath}'`,
              sourcePath: item.relativePath,
              targetPath: link.url,
              rule: "broken-anchor"
            });
            brokenLinkCount++;
          }
        }
      } else {
        if (shouldValidate && onBrokenLink !== "ignore") {
          diagnostics.push({
            level: onBrokenLink === "error" ? "error" : "warning",
            message: `Broken internal link '${link.url}' in '${item.relativePath}'`,
            sourcePath: item.relativePath,
            targetPath: link.url,
            rule: "broken-link"
          });
          brokenLinkCount++;
        }
      }
    }
  }
  const updatedList = contentList.map((item) => {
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
      backlinks
    };
  });
  if (onBrokenLink === "error" && brokenLinkCount > 0) {
    const errorDetails = diagnostics.filter((d) => d.level === "error").map((d) => `  - ${d.message}`).join("\n");
    throw new Error(`Compilation failed due to broken internal links or assets (onBrokenLink: 'error'):
${errorDetails}`);
  }
  return {
    contentList: updatedList,
    assets,
    diagnostics,
    brokenLinkCount
  };
}
function rewriteMarkdownLinks(markdown, currentRelativePath, contentIndex, baseUrl) {
  if (!markdown) return markdown;
  const lines = markdown.split("\n");
  const resultLines = [];
  let inFencedCode = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFencedCode = !inFencedCode;
      resultLines.push(line);
      continue;
    }
    if (inFencedCode) {
      resultLines.push(line);
      continue;
    }
    const rewrittenLine = line.replace(
      /(^|[^!])\[([^\]]*)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)/g,
      (match, prefix, text, rawUrl, title) => {
        if (isExternalLink(rawUrl)) {
          return match;
        }
        const { pathPart, anchor } = parseLinkTarget(rawUrl);
        if (!pathPart) {
          return match;
        }
        const targetItem = resolveTargetItem(pathPart, currentRelativePath, contentIndex);
        if (!targetItem) {
          return match;
        }
        let canonicalUrl = `/${targetItem.slug}`;
        if (baseUrl) {
          const cleanBase = baseUrl.replace(/\/+$/, "");
          canonicalUrl = `${cleanBase}/${targetItem.slug.replace(/^\/+/, "")}`;
        }
        if (anchor) {
          canonicalUrl += `#${anchor}`;
        }
        const titleSuffix = title ? ` "${title}"` : "";
        return `${prefix}[${text}](${canonicalUrl}${titleSuffix})`;
      }
    );
    resultLines.push(rewrittenLine);
  }
  return resultLines.join("\n");
}
function resolveTargetItem(targetPath, currentRelativePath, contentIndex) {
  const normTarget = normalizePath(targetPath);
  if (targetPath.startsWith("/")) {
    const cleanRootPath = targetPath.replace(/^\/+/, "");
    const found = contentIndex.getByPath(cleanRootPath);
    if (found) return found;
  }
  const currentDir = getDirName(currentRelativePath);
  const resolvedRelative = currentDir ? joinPaths(currentDir, normTarget) : normTarget;
  const foundRelative = contentIndex.getByPath(resolvedRelative);
  if (foundRelative) return foundRelative;
  const directMatch = contentIndex.getByPath(normTarget);
  if (directMatch) return directMatch;
  if (!isMarkdownFile(normTarget)) {
    const withMd = `${normTarget}.md`;
    const foundWithMd = contentIndex.getByPath(withMd) || (currentDir ? contentIndex.getByPath(joinPaths(currentDir, withMd)) : void 0);
    if (foundWithMd) return foundWithMd;
  }
  const withoutExt = stripMarkdownExtension(normTarget);
  if (withoutExt !== normTarget) {
    const foundWithoutExt = contentIndex.getByPath(withoutExt) || (currentDir ? contentIndex.getByPath(joinPaths(currentDir, withoutExt)) : void 0);
    if (foundWithoutExt) return foundWithoutExt;
  }
  return void 0;
}
function checkAnchorExists(headings, anchor) {
  for (const h of headings) {
    if (h.id === anchor || h.id === anchor.toLowerCase()) return true;
    if (h.children && checkAnchorExists(h.children, anchor)) return true;
  }
  return false;
}

// src/core/resolver.ts
function extractFilesystemOrder(name) {
  const match = name.match(/^(\d+)[-_.]/);
  if (match && match[1]) {
    const parsed = parseInt(match[1], 10);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return void 0;
}
function resolveContentItems(root) {
  const allFiles = getAllFiles(root);
  const resolvedList = [];
  for (const file of allFiles) {
    const item = resolveSingleFile(file);
    resolvedList.push(item);
  }
  return resolvedList;
}
function resolveSingleFile(file) {
  const fm = file.frontmatter || {};
  const normRel = normalizePath(file.relativePath);
  const canonicalId = stripMarkdownExtension(normRel) || normRel;
  const kind = fm.kind || "page";
  let title;
  if (fm.title !== void 0 && String(fm.title).trim() !== "") {
    title = String(fm.title).trim();
  } else {
    title = humanizeName(file.name);
  }
  let description = void 0;
  if (fm.description !== void 0 && String(fm.description).trim() !== "") {
    description = String(fm.description).trim();
  }
  let slug;
  if (fm.slug !== void 0 && String(fm.slug).trim() !== "") {
    slug = String(fm.slug).trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  } else {
    slug = file.slug;
  }
  const layout = fm.layout ? String(fm.layout).trim() : void 0;
  let order = void 0;
  if (fm.order !== void 0 && typeof fm.order === "number") {
    order = fm.order;
  } else {
    const fsOrder = extractFilesystemOrder(file.name);
    if (fsOrder !== void 0) {
      order = fsOrder;
    }
  }
  const hidden = fm.hidden !== void 0 ? Boolean(fm.hidden) : false;
  const toc = extractHeadings(file.content);
  let excerpt = description;
  if (!excerpt) {
    const autoExcerpt = extractExcerpt(file.content);
    if (autoExcerpt) {
      excerpt = autoExcerpt;
    }
  }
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
    links: [],
    backlinks: []
  };
  if (kind === "post") {
    const postItem = {
      ...base,
      kind: "post",
      publishedAt: fm.publishedAt ? String(fm.publishedAt) : void 0,
      categories: Array.isArray(fm.categories) ? fm.categories : [],
      tags: Array.isArray(fm.tags) ? fm.tags : []
    };
    return postItem;
  }
  if (kind === "collection") {
    const nested = fm.query && typeof fm.query === "object" ? fm.query : {};
    const query = {
      filter: fm.filter || nested.filter || void 0,
      sort: fm.sort || nested.sort || void 0,
      limit: typeof fm.limit === "number" ? fm.limit : typeof nested.limit === "number" ? nested.limit : void 0,
      pageSize: typeof fm.pageSize === "number" ? fm.pageSize : typeof nested.pageSize === "number" ? nested.pageSize : void 0
    };
    const collectionItem = {
      ...base,
      kind: "collection",
      query,
      items: []
      // Populated by collection-resolver
    };
    return collectionItem;
  }
  const pageItem = {
    ...base,
    kind: "page"
  };
  return pageItem;
}

// src/core/navigation.ts
function matchesExclude(relPath, excludeList) {
  const norm = normalizePath(relPath).toLowerCase();
  for (const pattern of excludeList) {
    const normPattern = normalizePath(pattern).toLowerCase().replace(/\/\*+$/, "").replace(/\*+$/, "");
    if (!normPattern) continue;
    if (norm === normPattern || norm.startsWith(normPattern + "/") || norm.endsWith("/" + normPattern)) {
      return true;
    }
  }
  return false;
}
function sortNavigationItems(items, foldersFirst = true) {
  return [...items].sort((a, b) => {
    const aHasOrder = a.order !== void 0 && a.order !== null;
    const bHasOrder = b.order !== void 0 && b.order !== null;
    if (aHasOrder && bHasOrder) {
      if (a.order !== b.order) {
        return a.order - b.order;
      }
    } else if (aHasOrder) {
      return -1;
    } else if (bHasOrder) {
      return 1;
    }
    if (foldersFirst && a.type !== b.type) {
      const aIsContainer = a.type === "section" || a.type === "group";
      const bIsContainer = b.type === "section" || b.type === "group";
      if (aIsContainer && !bIsContainer) return -1;
      if (!aIsContainer && bIsContainer) return 1;
    }
    const titleCmp = a.title.localeCompare(b.title, void 0, { sensitivity: "base", numeric: true });
    if (titleCmp !== 0) {
      return titleCmp;
    }
    return a.id.localeCompare(b.id);
  });
}
function collectConfigSources(items) {
  const sources = [];
  function traverse(list) {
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
function extractIcon(cfg, resolved) {
  if (cfg?.icon && typeof cfg.icon === "string" && cfg.icon.trim()) return cfg.icon.trim();
  const fm = resolved?.frontmatter;
  if (fm) {
    if (typeof fm.icon === "string" && fm.icon.trim()) return fm.icon.trim();
    if (fm.nav && typeof fm.nav.icon === "string") return fm.nav.icon.trim();
  }
  return void 0;
}
function extractBadge(cfg, resolved) {
  if (cfg?.badge && typeof cfg.badge === "string" && cfg.badge.trim()) return cfg.badge.trim();
  const fm = resolved?.frontmatter;
  if (fm) {
    if (typeof fm.badge === "string" && fm.badge.trim()) return fm.badge.trim();
    if (fm.nav && typeof fm.nav.badge === "string") return fm.nav.badge.trim();
  }
  return void 0;
}
function createPageNavItem(file, index, parentId = "nav") {
  const resolved = index.getByPath(file.relativePath);
  if (!resolved || resolved.hidden) {
    return null;
  }
  const slug = resolved.slug ?? "";
  const href = slug ? `/${slug}` : "/";
  const icon = extractIcon(void 0, resolved);
  const badge = extractBadge(void 0, resolved);
  return {
    id: `${parentId}:${file.relativePath}`,
    type: "page",
    title: resolved.title,
    description: resolved.description,
    icon,
    badge,
    href,
    sourceId: resolved.id,
    relativePath: file.relativePath,
    order: resolved.order
  };
}
function createFolderNavItem(folder, index, placedPaths, foldersFirst = true, parentId = "nav", excludeList = []) {
  const currentId = `${parentId}:${folder.relativePath}`;
  const children = [];
  for (const child of folder.children) {
    const normChildRel = normalizePath(child.relativePath);
    if (placedPaths.has(normChildRel) || placedPaths.has(stripMarkdownExtension(normChildRel))) {
      continue;
    }
    if (excludeList.length > 0 && matchesExclude(child.relativePath, excludeList)) {
      continue;
    }
    if (child.type === "folder") {
      const childFolderItem = createFolderNavItem(child, index, placedPaths, foldersFirst, currentId, excludeList);
      if (childFolderItem) {
        children.push(childFolderItem);
      }
    } else if (child.type === "file") {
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
    type: "section",
    title: humanizeName(folder.name),
    relativePath: folder.relativePath,
    order: fsOrder,
    children: sortedChildren
  };
}
function generateNavigationTree(root, index, config = {}) {
  const foldersFirst = config.ordering?.foldersFirst ?? true;
  const navConfig = config.navigation;
  const autoConfig = config.autoDiscovery || config.ordering?.autoDiscovery;
  const autoDiscoveryEnabled = autoConfig?.enabled ?? true;
  const autoExclude = autoConfig?.exclude ?? [];
  if (navConfig && navConfig.length > 0) {
    const declaredSources = collectConfigSources(navConfig);
    const allContent = index.all();
    const allTreeNodes = flattenNodes(root);
    for (const source of declaredSources) {
      const normSrc = normalizePath(source);
      const normWithoutExt = stripMarkdownExtension(normSrc);
      const found = allContent.some(
        (c) => normalizePath(c.relativePath) === normSrc || stripMarkdownExtension(normalizePath(c.relativePath)) === normWithoutExt || c.id === normSrc || c.id === normWithoutExt
      ) || allTreeNodes.some(
        (n) => normalizePath(n.relativePath) === normSrc || stripMarkdownExtension(normalizePath(n.relativePath)) === normWithoutExt || n.name === normSrc || stripMarkdownExtension(n.name) === normWithoutExt
      );
      if (!found) {
        const available = allContent.map((c) => c.relativePath);
        const suggestionText = available.length > 0 ? `
Available content sources:
${available.map((p) => `  - ${p}`).join("\n")}` : "\nNo markdown content was found in the content directory.";
        throw new Error(`Configuration source not found: "${source}"${suggestionText}`);
      }
    }
  }
  if (!navConfig || navConfig.length === 0) {
    if (!autoDiscoveryEnabled) {
      return [];
    }
    const items = [];
    const placedPaths2 = /* @__PURE__ */ new Set();
    for (const child of root.children) {
      if (autoExclude.length > 0 && matchesExclude(child.relativePath, autoExclude)) {
        continue;
      }
      if (child.type === "folder") {
        const folderItem = createFolderNavItem(child, index, placedPaths2, foldersFirst, "nav", autoExclude);
        if (folderItem) {
          items.push(folderItem);
        }
      } else if (child.type === "file") {
        const pageItem = createPageNavItem(child, index, "nav");
        if (pageItem) {
          items.push(pageItem);
        }
      }
    }
    return sortNavigationItems(items, foldersFirst);
  }
  const placedPaths = /* @__PURE__ */ new Set();
  function buildConfiguredItems(items, parentPath = "nav") {
    const result = [];
    for (let i = 0; i < items.length; i++) {
      const cfg = items[i];
      const currentNavId = `${parentPath}:${i + 1}`;
      const effectiveQuery = cfg.query || cfg.collection;
      if (!cfg.source || effectiveQuery) {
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
        let childItems = [];
        if (cfg.children && cfg.children.length > 0) {
          childItems = buildConfiguredItems(cfg.children, currentNavId);
        }
        if (effectiveQuery) {
          const matchingContent = executeCollectionQuery(effectiveQuery, index);
          for (const item of matchingContent) {
            const normRel = normalizePath(item.relativePath);
            placedPaths.add(normRel);
            placedPaths.add(stripMarkdownExtension(normRel));
            if (item.hidden) {
              continue;
            }
            const slug = item.slug ?? "";
            const href = slug ? `/${slug}` : "/";
            const icon = extractIcon(void 0, item);
            const badge = extractBadge(void 0, item);
            childItems.push({
              id: `${currentNavId}:${normRel}`,
              type: "page",
              title: item.title,
              description: item.description,
              icon,
              badge,
              href,
              sourceId: item.id,
              relativePath: item.relativePath,
              order: item.order
            });
          }
        }
        let groupSourceId;
        let groupHref = cfg.href;
        let groupRelPath;
        if (cfg.source) {
          const node2 = findNodeByPath(root, cfg.source);
          const resolved2 = index.getByPath(cfg.source);
          const normRel = normalizePath(cfg.source);
          placedPaths.add(normRel);
          placedPaths.add(stripMarkdownExtension(normRel));
          if (resolved2) {
            groupSourceId = resolved2.id;
            groupRelPath = resolved2.relativePath;
            if (!groupHref) {
              const slug = resolved2.slug ?? "";
              groupHref = slug ? `/${slug}` : "/";
            }
          } else if (node2) {
            groupRelPath = node2.relativePath;
          }
        }
        result.push({
          id: currentNavId,
          type: cfg.source ? "section" : "group",
          title: cfg.title || (cfg.source ? humanizeName(cfg.source) : "Group"),
          description: cfg.description,
          icon: cfg.icon,
          badge: cfg.badge,
          order: cfg.order,
          href: groupHref,
          sourceId: groupSourceId,
          relativePath: groupRelPath,
          children: childItems
        });
        continue;
      }
      const node = findNodeByPath(root, cfg.source);
      const resolved = index.getByPath(cfg.source);
      if (node && node.type === "file" || resolved) {
        const fileRelPath = node ? node.relativePath : resolved?.relativePath || cfg.source;
        const normRel = normalizePath(fileRelPath);
        placedPaths.add(normRel);
        placedPaths.add(stripMarkdownExtension(normRel));
        const isHidden = cfg.hidden !== void 0 ? cfg.hidden : resolved?.hidden ?? false;
        if (isHidden) {
          continue;
        }
        const fallbackTitle = resolved?.title || humanizeName(fileRelPath);
        const title = cfg.title || fallbackTitle;
        const description = cfg.description || resolved?.description;
        const icon = extractIcon(cfg, resolved);
        const badge = extractBadge(cfg, resolved);
        const order = cfg.order ?? resolved?.order;
        const slug = cfg.href ? cfg.href.replace(/^\/+|\/+$/g, "") : resolved?.slug ?? "";
        const href = cfg.href || (slug ? `/${slug}` : "/");
        result.push({
          id: `${currentNavId}:${normRel}`,
          type: "page",
          title,
          description,
          icon,
          badge,
          href,
          sourceId: resolved?.id || stripMarkdownExtension(normRel),
          relativePath: fileRelPath,
          order
        });
      } else if (node && node.type === "folder") {
        const normRel = normalizePath(node.relativePath);
        placedPaths.add(normRel);
        if (cfg.hidden) {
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
        let children = [];
        if (cfg.children && cfg.children.length > 0) {
          for (const d of flattenNodes(node)) {
            placedPaths.add(normalizePath(d.relativePath));
            placedPaths.add(stripMarkdownExtension(normalizePath(d.relativePath)));
          }
          children = buildConfiguredItems(cfg.children, currentNavId);
        } else {
          for (const childNode of node.children) {
            const childNormRel = normalizePath(childNode.relativePath);
            if (placedPaths.has(childNormRel) || placedPaths.has(stripMarkdownExtension(childNormRel))) {
              continue;
            }
            if (autoExclude.length > 0 && matchesExclude(childNode.relativePath, autoExclude)) {
              continue;
            }
            if (childNode.type === "folder") {
              const childFolder = createFolderNavItem(childNode, index, placedPaths, foldersFirst, currentNavId, autoExclude);
              if (childFolder) {
                children.push(childFolder);
              }
            } else if (childNode.type === "file") {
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
          type: "section",
          title,
          description,
          icon,
          badge,
          relativePath: node.relativePath,
          order,
          children
        });
      }
    }
    return result;
  }
  function markAllConfigSourcesPlaced(items, placed) {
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
  const configuredItems = buildConfiguredItems(navConfig, "nav");
  const remainingAutomaticItems = [];
  if (autoDiscoveryEnabled) {
    for (const child of root.children) {
      const normChild = normalizePath(child.relativePath);
      if (placedPaths.has(normChild) || placedPaths.has(stripMarkdownExtension(normChild))) {
        continue;
      }
      if (autoExclude.length > 0 && matchesExclude(child.relativePath, autoExclude)) {
        continue;
      }
      if (child.type === "folder") {
        const folderItem = createFolderNavItem(child, index, placedPaths, foldersFirst, "auto", autoExclude);
        if (folderItem) {
          remainingAutomaticItems.push(folderItem);
        }
      } else if (child.type === "file") {
        const pageItem = createPageNavItem(child, index, "auto");
        if (pageItem) {
          remainingAutomaticItems.push(pageItem);
        }
      }
    }
  }
  const sortedRemaining = sortNavigationItems(remainingAutomaticItems, foldersFirst);
  return [...configuredItems, ...sortedRemaining];
}

// src/core/markdown.ts
import YAML2 from "yaml";
var VALID_KINDS = /* @__PURE__ */ new Set(["page", "post", "collection"]);
var VALID_SORT_FIELDS = /* @__PURE__ */ new Set(["publishedAt", "title", "order"]);
var VALID_SORT_DIRECTIONS = /* @__PURE__ */ new Set(["asc", "desc"]);
function extractFrontmatter(rawContent) {
  const normalized = rawContent.replace(/\r\n/g, "\n");
  const match = normalized.match(/^(?:---|\ufeff---)\n([\s\S]*?)\n(?:---|\.\.\.)(?:\n|$)/);
  if (!match) {
    return { frontmatterStr: null, body: normalized.trim() };
  }
  const frontmatterStr = match[1];
  const body = normalized.slice(match[0].length).trim();
  return { frontmatterStr, body };
}
function normalizeStringArray(input) {
  if (Array.isArray(input)) {
    return input.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof input === "string" && input.trim() !== "") {
    return input.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
}
function isValidDateString(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return false;
  const parsed = Date.parse(dateStr);
  return !isNaN(parsed);
}
function parseMarkdown(rawContent, sourcePath) {
  const { frontmatterStr, body } = extractFrontmatter(rawContent);
  let rawData = {};
  if (frontmatterStr && frontmatterStr.trim().length > 0) {
    try {
      const parsedYaml = YAML2.parse(frontmatterStr);
      if (parsedYaml && typeof parsedYaml === "object" && !Array.isArray(parsedYaml)) {
        rawData = parsedYaml;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to parse frontmatter in ${sourcePath || "markdown"}: ${msg}`);
    }
  }
  const sanitized = { ...rawData };
  let kind = "page";
  if (rawData.kind !== void 0 && rawData.kind !== null) {
    const rawKind = String(rawData.kind).trim().toLowerCase();
    if (VALID_KINDS.has(rawKind)) {
      kind = rawKind;
      sanitized.kind = kind;
    } else {
      throw new Error(
        `Invalid frontmatter in ${sourcePath || "file"}: 'kind' must be one of 'page', 'post', 'collection'. Received: "${rawData.kind}"`
      );
    }
  } else {
    sanitized.kind = "page";
  }
  if (rawData.title !== void 0 && rawData.title !== null) {
    sanitized.title = String(rawData.title).trim();
  }
  if (rawData.description !== void 0 && rawData.description !== null) {
    sanitized.description = String(rawData.description).trim();
  }
  if (rawData.layout !== void 0 && rawData.layout !== null) {
    sanitized.layout = String(rawData.layout).trim();
  }
  if (rawData.order !== void 0 && rawData.order !== null) {
    const num = Number(rawData.order);
    if (!Number.isNaN(num)) {
      sanitized.order = num;
    } else {
      console.warn(`[markdown] Invalid order property '${rawData.order}' in ${sourcePath || "file"}. Expected a number.`);
      delete sanitized.order;
    }
  }
  if (rawData.hidden !== void 0 && rawData.hidden !== null) {
    if (typeof rawData.hidden === "boolean") {
      sanitized.hidden = rawData.hidden;
    } else if (typeof rawData.hidden === "string") {
      sanitized.hidden = rawData.hidden.toLowerCase() === "true";
    }
  }
  if (rawData.slug !== void 0 && rawData.slug !== null) {
    sanitized.slug = String(rawData.slug).trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  }
  if (kind === "post") {
    if (rawData.publishedAt !== void 0 && rawData.publishedAt !== null) {
      const dateStr = String(rawData.publishedAt).trim();
      if (isValidDateString(dateStr)) {
        sanitized.publishedAt = dateStr;
      } else {
        throw new Error(
          `Invalid frontmatter in ${sourcePath || "file"}: Field 'publishedAt' must be a valid ISO date string. Received: "${rawData.publishedAt}"`
        );
      }
    }
    sanitized.categories = normalizeStringArray(rawData.categories);
    sanitized.tags = normalizeStringArray(rawData.tags);
  }
  if (kind === "collection") {
    const query = {};
    const nestedQuery = rawData.query && typeof rawData.query === "object" ? rawData.query : {};
    const rawFilterSource = rawData.filter && typeof rawData.filter === "object" ? rawData.filter : nestedQuery.filter && typeof nestedQuery.filter === "object" ? nestedQuery.filter : {};
    const rawFilter = rawFilterSource;
    const filter = {};
    if (rawFilter.kind !== void 0) {
      const fKind = String(rawFilter.kind).trim().toLowerCase();
      if (VALID_KINDS.has(fKind)) {
        filter.kind = fKind;
      } else {
        throw new Error(
          `Invalid collection filter in ${sourcePath || "file"}: 'kind' must be one of 'page', 'post', 'collection'. Received: "${rawFilter.kind}"`
        );
      }
    }
    if (rawFilter.categories !== void 0) {
      filter.categories = normalizeStringArray(rawFilter.categories);
    }
    if (rawFilter.tags !== void 0) {
      filter.tags = normalizeStringArray(rawFilter.tags);
    }
    if (rawFilter.publishedAfter !== void 0) {
      const dateStr = String(rawFilter.publishedAfter).trim();
      if (isValidDateString(dateStr)) {
        filter.publishedAfter = dateStr;
      } else {
        throw new Error(
          `Invalid collection filter in ${sourcePath || "file"}: 'publishedAfter' must be a valid ISO date string. Received: "${rawFilter.publishedAfter}"`
        );
      }
    }
    if (rawFilter.publishedBefore !== void 0) {
      const dateStr = String(rawFilter.publishedBefore).trim();
      if (isValidDateString(dateStr)) {
        filter.publishedBefore = dateStr;
      } else {
        throw new Error(
          `Invalid collection filter in ${sourcePath || "file"}: 'publishedBefore' must be a valid ISO date string. Received: "${rawFilter.publishedBefore}"`
        );
      }
    }
    query.filter = filter;
    const rawSortSource = rawData.sort && typeof rawData.sort === "object" ? rawData.sort : nestedQuery.sort && typeof nestedQuery.sort === "object" ? nestedQuery.sort : {};
    const rawSort = rawSortSource;
    if (rawSort.field !== void 0 || rawData.sortBy !== void 0) {
      const sortFieldRaw = String(rawSort.field || rawData.sortBy).trim();
      if (VALID_SORT_FIELDS.has(sortFieldRaw)) {
        const sortObj = {
          field: sortFieldRaw
        };
        const rawDir = String(rawSort.direction || rawData.sortDirection || "").trim().toLowerCase();
        if (VALID_SORT_DIRECTIONS.has(rawDir)) {
          sortObj.direction = rawDir;
        }
        query.sort = sortObj;
      } else {
        throw new Error(
          `Invalid collection sort in ${sourcePath || "file"}: 'field' must be one of 'publishedAt', 'title', 'order'. Received: "${sortFieldRaw}"`
        );
      }
    }
    const rawLimit = rawData.limit !== void 0 ? rawData.limit : rawData.queryLimit !== void 0 ? rawData.queryLimit : nestedQuery.limit;
    if (rawLimit !== void 0 && rawLimit !== null) {
      const numLimit = Number(rawLimit);
      if (!Number.isNaN(numLimit) && Number.isInteger(numLimit) && numLimit > 0) {
        query.limit = numLimit;
      } else {
        throw new Error(
          `Invalid collection limit in ${sourcePath || "file"}: 'limit' must be a positive integer. Received: "${rawLimit}"`
        );
      }
    }
    const rawPageSize = rawData.pageSize !== void 0 ? rawData.pageSize : nestedQuery.pageSize;
    if (rawPageSize !== void 0 && rawPageSize !== null) {
      const numPageSize = Number(rawPageSize);
      if (!Number.isNaN(numPageSize) && Number.isInteger(numPageSize) && numPageSize > 0) {
        query.pageSize = numPageSize;
      }
    }
    sanitized.filter = query.filter;
    sanitized.sort = query.sort;
    sanitized.limit = query.limit;
    if (query.pageSize !== void 0) {
      sanitized.pageSize = query.pageSize;
    }
  }
  return {
    frontmatter: rawData,
    content: body,
    data: sanitized
  };
}

// src/core/scanner.ts
var IGNORED_NAMES = /* @__PURE__ */ new Set([".git", "node_modules", ".DS_Store", "Thumbs.db"]);
var TEXT_ASSET_EXTENSIONS = /* @__PURE__ */ new Set([".css", ".js", ".mjs", ".html", ".htm", ".svg", ".json", ".txt"]);
var MAX_INLINE_TEXT_ASSET_BYTES = 2 * 1024 * 1024;
function shouldIgnore(name) {
  if (!name) return true;
  if (IGNORED_NAMES.has(name)) return true;
  if (name === ".voludoc") return false;
  if (name.startsWith(".") && name !== "." && name !== "..") return true;
  return false;
}
async function scanDirectory(contentDir) {
  if (typeof process === "undefined" || !process.versions?.node) {
    throw new Error("Physical filesystem scanning is only supported in Node.js runtime.");
  }
  const fs9 = await import("node:fs");
  const path8 = await import("node:path");
  const resolvedRoot = path8.resolve(contentDir);
  if (!fs9.existsSync(resolvedRoot)) {
    throw new Error(`Input directory not found: ${contentDir} (resolved to ${resolvedRoot})`);
  }
  const stat = fs9.statSync(resolvedRoot);
  if (!stat.isDirectory()) {
    throw new Error(`Input path is not a directory: ${contentDir}`);
  }
  return scanDirRecursiveNode(resolvedRoot, resolvedRoot, "", fs9, path8);
}
function scanDirRecursiveNode(currentAbsPath, rootAbsPath, currentRelPath, fs9, path8) {
  const folderName = path8.basename(currentAbsPath);
  const normalizedRel = normalizePath(currentRelPath);
  const folderId = normalizedRel || "root";
  const folderNode = {
    id: folderId,
    type: "folder",
    name: folderName,
    sourcePath: currentAbsPath,
    relativePath: normalizedRel,
    children: []
  };
  let entries = [];
  try {
    entries = fs9.readdirSync(currentAbsPath, { withFileTypes: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read directory at ${currentAbsPath}: ${msg}`);
  }
  for (const entry of entries) {
    if (shouldIgnore(entry.name)) {
      continue;
    }
    const entryAbsPath = path8.join(currentAbsPath, entry.name);
    const entryRelPath = normalizePath(path8.join(normalizedRel, entry.name));
    if (entry.isDirectory()) {
      const subFolder = scanDirRecursiveNode(entryAbsPath, rootAbsPath, entryRelPath, fs9, path8);
      folderNode.children.push(subFolder);
    } else if (entry.isFile()) {
      if (isMarkdownFile(entry.name)) {
        try {
          const rawContent = fs9.readFileSync(entryAbsPath, "utf-8");
          const { frontmatter, content } = parseMarkdown(rawContent, entryRelPath);
          const slug = generateSlug(entryRelPath);
          const fileNode = {
            id: entryRelPath,
            type: "file",
            name: entry.name,
            sourcePath: entryAbsPath,
            relativePath: entryRelPath,
            slug,
            content,
            rawContent,
            frontmatter
          };
          folderNode.children.push(fileNode);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          throw new Error(`Failed to process markdown file ${entryRelPath}: ${msg}`);
        }
      } else if (!isConfigFile(entry.name)) {
        const ext = getFileExtension(entry.name).toLowerCase();
        const mimeType = getMimeType(entry.name);
        let size = 0;
        try {
          const stats = fs9.statSync(entryAbsPath);
          size = stats.size;
        } catch {
        }
        let rawContent;
        if (TEXT_ASSET_EXTENSIONS.has(ext) && size <= MAX_INLINE_TEXT_ASSET_BYTES) {
          try {
            rawContent = fs9.readFileSync(entryAbsPath, "utf-8");
          } catch {
          }
        }
        const assetNode = {
          id: entryRelPath,
          type: "asset",
          name: entry.name,
          sourcePath: entryAbsPath,
          relativePath: entryRelPath,
          extension: ext,
          mimeType,
          size,
          ...rawContent !== void 0 ? { rawContent } : {}
        };
        folderNode.children.push(assetNode);
      }
    }
  }
  return folderNode;
}
function scanVirtualFiles(virtualFiles, rootDir = "content") {
  const normalizedRoot = normalizePath(rootDir);
  const rootNode = {
    id: "root",
    type: "folder",
    name: normalizedRoot || "content",
    sourcePath: normalizedRoot,
    relativePath: "",
    children: []
  };
  const fileEntries = [];
  for (const [rawPath, content] of Object.entries(virtualFiles)) {
    const norm = normalizePath(rawPath);
    let rel = norm;
    if (normalizedRoot && (norm === normalizedRoot || norm.startsWith(`${normalizedRoot}/`))) {
      rel = norm === normalizedRoot ? "" : norm.slice(normalizedRoot.length + 1);
    }
    if (!rel) continue;
    const parts = rel.split("/");
    if (parts.some((p) => shouldIgnore(p))) continue;
    const fileName = parts[parts.length - 1];
    if (isConfigFile(fileName)) continue;
    const isMarkdown = isMarkdownFile(fileName);
    fileEntries.push({ relPath: rel, content, isMarkdown });
  }
  for (const { relPath, content, isMarkdown } of fileEntries) {
    const segments = relPath.split("/");
    let currentFolder = rootNode;
    let currentPathAcc = "";
    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i];
      currentPathAcc = currentPathAcc ? `${currentPathAcc}/${seg}` : seg;
      let childFolder = currentFolder.children.find(
        (c) => c.type === "folder" && c.name === seg
      );
      if (!childFolder) {
        childFolder = {
          id: currentPathAcc,
          type: "folder",
          name: seg,
          sourcePath: currentPathAcc,
          relativePath: currentPathAcc,
          children: []
        };
        currentFolder.children.push(childFolder);
      }
      currentFolder = childFolder;
    }
    const fileName = segments[segments.length - 1];
    if (isMarkdown) {
      const { frontmatter, content: bodyContent } = parseMarkdown(content, relPath);
      const slug = generateSlug(relPath);
      const fileNode = {
        id: relPath,
        type: "file",
        name: fileName,
        sourcePath: relPath,
        relativePath: relPath,
        slug,
        content: bodyContent,
        rawContent: content,
        frontmatter
      };
      currentFolder.children.push(fileNode);
    } else {
      const ext = getFileExtension(fileName);
      const mimeType = getMimeType(fileName);
      const size = content ? typeof content === "string" ? new TextEncoder().encode(content).length : 0 : 0;
      const assetNode = {
        id: relPath,
        type: "asset",
        name: fileName,
        sourcePath: relPath,
        relativePath: relPath,
        extension: ext,
        mimeType,
        size,
        rawContent: content
      };
      currentFolder.children.push(assetNode);
    }
  }
  return rootNode;
}

// src/core/search-index.ts
var STOP_WORDS = /* @__PURE__ */ new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "has",
  "he",
  "in",
  "is",
  "it",
  "its",
  "of",
  "on",
  "that",
  "the",
  "to",
  "was",
  "were",
  "will",
  "with"
]);
function cleanMarkdownText(markdown) {
  if (!markdown) return "";
  return markdown.replace(/```[\s\S]*?```/g, " ").replace(/~~~[\s\S]*?~~~/g, " ").replace(/`([^`]+)`/g, "$1").replace(/!\[(.*?)\]\(.*?\)/g, "$1").replace(/\[(.*?)\]\(.*?\)/g, "$1").replace(/^#{1,6}\s+/gm, "").replace(/^\s*>\s+/gm, "").replace(/(\*\*|__)(.*?)\1/g, "$2").replace(/(\*|_)(.*?)\1/g, "$2").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function tokenizeText(text) {
  if (!text) return [];
  const words = text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, " ").split(/\s+/);
  const set = /* @__PURE__ */ new Set();
  for (const w of words) {
    if (w.length >= 2 && !STOP_WORDS.has(w)) {
      set.add(w);
    }
  }
  return Array.from(set);
}
function extractHeadingSections(markdown, minDepth = 2, maxDepth = 4) {
  if (!markdown) {
    return { introContent: "", sections: [] };
  }
  const lines = markdown.split("\n");
  const sections = [];
  let currentSection = null;
  const introLines = [];
  let inFencedCode = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFencedCode = !inFencedCode;
      if (currentSection) {
        currentSection.content += `
${line}`;
      } else {
        introLines.push(line);
      }
      continue;
    }
    if (inFencedCode) {
      if (currentSection) {
        currentSection.content += `
${line}`;
      } else {
        introLines.push(line);
      }
      continue;
    }
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const depth = headingMatch[1].length;
      const headingText = headingMatch[2].replace(/[#*`_]/g, "").trim();
      const anchor = slugify(headingText);
      if (depth >= minDepth && depth <= maxDepth) {
        if (currentSection) {
          sections.push(currentSection);
        }
        currentSection = {
          heading: headingText,
          anchor,
          depth,
          content: ""
        };
        continue;
      }
    }
    if (currentSection) {
      currentSection.content += `
${line}`;
    } else {
      introLines.push(line);
    }
  }
  if (currentSection) {
    sections.push(currentSection);
  }
  return {
    introContent: introLines.join("\n"),
    sections
  };
}
function generateSearchIndex(contentList, siteConfig, customConfig) {
  const config = {
    enabled: true,
    indexHeadings: true,
    minHeadingDepth: 2,
    maxHeadingDepth: 4,
    maxSnippetLength: 240,
    ...siteConfig?.search,
    ...customConfig
  };
  if (config.enabled === false) {
    return [];
  }
  const records = [];
  const baseUrl = siteConfig?.baseUrl ? siteConfig.baseUrl.replace(/\/+$/, "") : "";
  for (const item of contentList) {
    if (item.hidden) continue;
    const pageOrPost = item;
    const rawContent = pageOrPost.content || "";
    const tags = pageOrPost.tags || [];
    const category = pageOrPost.category || pageOrPost.frontmatter?.section || void 0;
    const pathParts = item.relativePath.split("/").filter(Boolean);
    pathParts.pop();
    const hierarchy = pathParts.map(
      (p) => p.replace(/^[0-9]+[_-]/, "").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    );
    hierarchy.push(item.title);
    const docUrl = baseUrl ? `${baseUrl}/${item.slug}` : `/${item.slug}`;
    if (config.indexHeadings) {
      const { introContent, sections } = extractHeadingSections(
        rawContent,
        config.minHeadingDepth,
        config.maxHeadingDepth
      );
      const cleanIntro = cleanMarkdownText(introContent || rawContent);
      const introSnippet = cleanIntro.slice(0, config.maxSnippetLength);
      const allTokens = tokenizeText(`${item.title} ${item.description || ""} ${tags.join(" ")} ${cleanIntro}`);
      records.push({
        id: item.id,
        documentId: item.id,
        slug: item.slug,
        url: docUrl,
        title: item.title,
        content: introSnippet || item.description || "",
        kind: item.kind,
        tags: tags.length > 0 ? tags : void 0,
        category,
        section: hierarchy[0],
        hierarchy,
        tokens: allTokens
      });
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
          tags: tags.length > 0 ? tags : void 0,
          category,
          section: hierarchy[0],
          hierarchy: secHierarchy,
          tokens: secTokens
        });
      }
    } else {
      const cleanAll = cleanMarkdownText(rawContent);
      const snippet = cleanAll.slice(0, config.maxSnippetLength);
      const allTokens = tokenizeText(`${item.title} ${item.description || ""} ${tags.join(" ")} ${cleanAll}`);
      records.push({
        id: item.id,
        documentId: item.id,
        slug: item.slug,
        url: docUrl,
        title: item.title,
        content: snippet || item.description || "",
        kind: item.kind,
        tags: tags.length > 0 ? tags : void 0,
        category,
        section: hierarchy[0],
        hierarchy,
        tokens: allTokens
      });
    }
  }
  return records;
}

// src/core/compiler.ts
function computeStats(root, resolvedList, brokenLinks = 0, totalAssets = 0, searchRecords = 0) {
  let totalPages = 0;
  let totalPosts = 0;
  let totalCollections = 0;
  let hiddenPages = 0;
  for (const item of resolvedList) {
    if (item.kind === "page") {
      totalPages++;
    } else if (item.kind === "post") {
      totalPosts++;
    } else if (item.kind === "collection") {
      totalCollections++;
    }
    if (item.hidden) {
      hiddenPages++;
    }
  }
  const allFolders = getAllFolders(root);
  const totalSections = allFolders.filter((f) => f.relativePath).length;
  return {
    totalPages,
    totalPosts,
    totalCollections,
    totalSections,
    hiddenPages,
    brokenLinks,
    totalAssets,
    searchRecords
  };
}
async function compileContent(options) {
  const { contentDir, configPath, outputPath, searchIndexPath, generateSearchIndex: forceSearchIndex, virtualFiles } = options;
  let rawContentTree;
  if (virtualFiles) {
    rawContentTree = scanVirtualFiles(virtualFiles, contentDir);
  } else {
    rawContentTree = await scanDirectory(contentDir);
  }
  const { contentTree, diagnostics: includeDiagnostics } = expandMarkdownIncludes(rawContentTree);
  const { config, configPath: loadedConfigPath } = loadConfig(contentDir, configPath, virtualFiles);
  const initialAssets = resolveAssets(contentTree);
  const initialContentList = resolveContentItems(contentTree);
  const initialIndex = new InMemoryContentIndex(initialContentList);
  const collectionResolvedList = resolveCollections(initialContentList, initialIndex);
  const indexedList = new InMemoryContentIndex(collectionResolvedList);
  const {
    contentList: linkedContentList,
    assets: resolvedAssets,
    diagnostics: linkDiagnostics,
    brokenLinkCount
  } = resolveLinkGraph(collectionResolvedList, indexedList, config, initialAssets);
  const auditDiagnostics = auditContentQuality(linkedContentList, config);
  const allDiagnostics = [...includeDiagnostics, ...linkDiagnostics, ...auditDiagnostics];
  const finalIndex = new InMemoryContentIndex(linkedContentList);
  const navigation = generateNavigationTree(contentTree, finalIndex, config);
  const searchConfig = typeof forceSearchIndex === "object" ? forceSearchIndex : forceSearchIndex === false ? { enabled: false } : config.search;
  const searchRecords = generateSearchIndex(linkedContentList, config, searchConfig);
  const stats = computeStats(
    contentTree,
    linkedContentList,
    brokenLinkCount,
    resolvedAssets.length,
    searchRecords.length
  );
  const manifest = {
    title: config.title || "Documentation",
    description: config.description,
    baseUrl: config.baseUrl,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    stats,
    content: linkedContentList,
    assets: resolvedAssets.length > 0 ? resolvedAssets : void 0,
    navigation,
    searchIndex: searchRecords.length > 0 ? searchRecords : void 0,
    diagnostics: allDiagnostics.length > 0 ? allDiagnostics : void 0,
    siteConfig: config
  };
  if (!virtualFiles && typeof process !== "undefined" && process.versions?.node) {
    const fs9 = await import("node:fs");
    const path8 = await import("node:path");
    if (outputPath) {
      const resolvedOutputPath = path8.resolve(outputPath);
      const parentDir = path8.dirname(resolvedOutputPath);
      if (!fs9.existsSync(parentDir)) {
        fs9.mkdirSync(parentDir, { recursive: true });
      }
      const manifestJson = JSON.stringify(manifest, null, 2);
      fs9.writeFileSync(resolvedOutputPath, manifestJson, "utf-8");
    }
    if (searchIndexPath && searchRecords.length > 0) {
      const resolvedSearchPath = path8.resolve(searchIndexPath);
      const searchParentDir = path8.dirname(resolvedSearchPath);
      if (!fs9.existsSync(searchParentDir)) {
        fs9.mkdirSync(searchParentDir, { recursive: true });
      }
      fs9.writeFileSync(resolvedSearchPath, JSON.stringify(searchRecords, null, 2), "utf-8");
    }
  }
  return {
    manifest,
    contentTree,
    contentIndex: finalIndex,
    assets: resolvedAssets,
    searchIndex: searchRecords,
    diagnostics: allDiagnostics,
    config,
    configPath: loadedConfigPath
  };
}

// src/generator/export-cli.ts
import path4 from "node:path";
import fs5 from "node:fs";

// src/generator/syntax-highlight.ts
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function span(cls, rawText) {
  return `<span class="hl-${cls}">${escapeHtml(rawText)}</span>`;
}
function tokenizeWithRules(code, rules) {
  let out = "";
  let pos = 0;
  const len = code.length;
  while (pos < len) {
    let bestMatch = null;
    let bestRule = null;
    for (const rule of rules) {
      rule.regex.lastIndex = pos;
      const m = rule.regex.exec(code);
      if (m && m.index === pos && m[0].length > 0) {
        bestMatch = m;
        bestRule = rule;
        break;
      }
    }
    if (bestMatch && bestRule) {
      const cls = typeof bestRule.cls === "function" ? bestRule.cls(bestMatch) : bestRule.cls;
      if (cls) {
        out += span(cls, bestMatch[0]);
      } else {
        out += escapeHtml(bestMatch[0]);
      }
      pos += bestMatch[0].length;
    } else {
      out += escapeHtml(code[pos]);
      pos += 1;
    }
  }
  return out;
}
var JS_KEYWORDS = /* @__PURE__ */ new Set([
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "from",
  "function",
  "get",
  "if",
  "implements",
  "import",
  "in",
  "instanceof",
  "interface",
  "let",
  "new",
  "null",
  "of",
  "package",
  "private",
  "protected",
  "public",
  "readonly",
  "return",
  "set",
  "static",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "type",
  "typeof",
  "undefined",
  "var",
  "void",
  "while",
  "with",
  "yield",
  "as"
]);
var PY_KEYWORDS = /* @__PURE__ */ new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
  "self"
]);
var GO_KEYWORDS = /* @__PURE__ */ new Set([
  "break",
  "case",
  "chan",
  "const",
  "continue",
  "default",
  "defer",
  "else",
  "fallthrough",
  "for",
  "func",
  "go",
  "goto",
  "if",
  "import",
  "interface",
  "map",
  "package",
  "range",
  "return",
  "select",
  "struct",
  "switch",
  "type",
  "var",
  "true",
  "false",
  "nil",
  "iota"
]);
var RUST_KEYWORDS = /* @__PURE__ */ new Set([
  "as",
  "async",
  "await",
  "break",
  "const",
  "continue",
  "crate",
  "dyn",
  "else",
  "enum",
  "extern",
  "false",
  "fn",
  "for",
  "if",
  "impl",
  "in",
  "let",
  "loop",
  "match",
  "mod",
  "move",
  "mut",
  "pub",
  "ref",
  "return",
  "self",
  "Self",
  "static",
  "struct",
  "super",
  "trait",
  "true",
  "type",
  "unsafe",
  "use",
  "where",
  "while",
  "Some",
  "None",
  "Ok",
  "Err"
]);
var SQL_KEYWORDS = /* @__PURE__ */ new Set([
  "SELECT",
  "FROM",
  "WHERE",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE",
  "CREATE",
  "TABLE",
  "ALTER",
  "DROP",
  "INDEX",
  "JOIN",
  "INNER",
  "LEFT",
  "RIGHT",
  "OUTER",
  "ON",
  "AS",
  "AND",
  "OR",
  "NOT",
  "IN",
  "IS",
  "NULL",
  "ORDER",
  "BY",
  "GROUP",
  "HAVING",
  "LIMIT",
  "OFFSET",
  "DISTINCT",
  "UNION",
  "ALL",
  "PRIMARY",
  "KEY",
  "FOREIGN",
  "REFERENCES",
  "DEFAULT",
  "UNIQUE",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "ASC",
  "DESC",
  "TRUE",
  "FALSE"
]);
var BASH_KEYWORDS = /* @__PURE__ */ new Set([
  "if",
  "then",
  "else",
  "elif",
  "fi",
  "for",
  "in",
  "do",
  "done",
  "while",
  "until",
  "case",
  "esac",
  "function",
  "return",
  "local",
  "export",
  "unset",
  "readonly",
  "shift",
  "exit",
  "echo",
  "cd",
  "pwd",
  "ls",
  "cp",
  "mv",
  "rm",
  "mkdir",
  "cat",
  "grep",
  "sed",
  "awk",
  "curl",
  "git",
  "npm",
  "npx",
  "yarn",
  "pnpm",
  "node",
  "voludoc",
  "docker",
  "sudo",
  "true",
  "false"
]);
function makeCLikeRules(keywords, hashComments = false, sqlMode = false) {
  const rules = [];
  if (sqlMode) {
    rules.push({ regex: /--[^\n]*/y, cls: "com" });
    rules.push({ regex: /\/\*[\s\S]*?\*\//y, cls: "com" });
  } else if (hashComments) {
    rules.push({ regex: /#[^\n]*/y, cls: "com" });
  } else {
    rules.push({ regex: /\/\/[^\n]*/y, cls: "com" });
    rules.push({ regex: /\/\*[\s\S]*?\*\//y, cls: "com" });
  }
  if (hashComments) {
    rules.push({ regex: /"""[\s\S]*?"""|'''[\s\S]*?'''/y, cls: "str" });
  }
  rules.push({ regex: /`(?:\\[\s\S]|[^`\\])*`/y, cls: "str" });
  rules.push({ regex: /"(?:\\.|[^"\\\n])*"/y, cls: "str" });
  rules.push({ regex: /'(?:\\.|[^'\\\n])*'/y, cls: "str" });
  rules.push({ regex: /\b(?:0x[0-9a-fA-F_]+|0b[01_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?\d+)?)\b/y, cls: "num" });
  rules.push({
    regex: /\b[A-Za-z_$][\w$]*(?=\s*\()/y,
    cls: (m) => {
      const word = sqlMode ? m[0].toUpperCase() : m[0];
      return keywords.has(word) ? "kw" : "fn";
    }
  });
  rules.push({
    regex: /\b[A-Za-z_$][\w$]*\b/y,
    cls: (m) => {
      const word = m[0];
      if (keywords.has(sqlMode ? word.toUpperCase() : word)) return "kw";
      if (!sqlMode && /^[A-Z][A-Za-z0-9_]*$/.test(word) && /[a-z]/.test(word)) return "type";
      return "";
    }
  });
  return rules;
}
function highlightJson(code) {
  const rules = [
    { regex: /\/\/[^\n]*/y, cls: "com" },
    { regex: /\/\*[\s\S]*?\*\//y, cls: "com" },
    // Property key before colon
    { regex: /"(?:\\.|[^"\\\n])*"(?=\s*:)/y, cls: "prop" },
    // String value
    { regex: /"(?:\\.|[^"\\\n])*"/y, cls: "str" },
    // Booleans / null
    { regex: /\b(?:true|false|null)\b/y, cls: "kw" },
    // Numbers
    { regex: /-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/y, cls: "num" }
  ];
  return tokenizeWithRules(code, rules);
}
function highlightYaml(code) {
  return code.split("\n").map((line) => {
    if (/^\s*#/.test(line)) {
      return span("com", line);
    }
    const kvMatch = line.match(/^(\s*(?:-\s+)?)([A-Za-z0-9_.-]+)(\s*:\s*)(.*)$/);
    if (kvMatch) {
      const [, indent, key, colon, rest] = kvMatch;
      return `${escapeHtml(indent)}${span("prop", key)}${escapeHtml(colon)}${highlightYamlValue(rest)}`;
    }
    const listMatch = line.match(/^(\s*-\s+)(.*)$/);
    if (listMatch) {
      return `${escapeHtml(listMatch[1])}${highlightYamlValue(listMatch[2])}`;
    }
    return escapeHtml(line);
  }).join("\n");
}
function highlightYamlValue(val) {
  if (!val) return "";
  const rules = [
    { regex: /#[^\n]*/y, cls: "com" },
    { regex: /"(?:\\.|[^"\\\n])*"/y, cls: "str" },
    { regex: /'(?:''|[^'\n])*'/y, cls: "str" },
    { regex: /\b(?:true|false|null|yes|no|on|off)\b/iy, cls: "kw" },
    { regex: /\b\d+(?:\.\d+)?\b/y, cls: "num" }
  ];
  return tokenizeWithRules(val, rules);
}
function highlightMarkup(code) {
  const rules = [
    { regex: /<!--[\s\S]*?-->/y, cls: "com" },
    { regex: /<!DOCTYPE[^>]*>/iy, cls: "kw" },
    {
      regex: /<\/?[A-Za-z][\w:-]*|\/>|>/y,
      cls: "tag"
    },
    { regex: /"(?:\\.|[^"\\])*"/y, cls: "str" },
    { regex: /'(?:\\.|[^'\\])*'/y, cls: "str" },
    { regex: /\b[A-Za-z_:][\w:.-]*(?=\s*=)/y, cls: "attr" }
  ];
  return tokenizeWithRules(code, rules);
}
function highlightCss(code) {
  const rules = [
    { regex: /\/\*[\s\S]*?\*\//y, cls: "com" },
    { regex: /@[a-zA-Z-]+/y, cls: "kw" },
    { regex: /"(?:\\.|[^"\\\n])*"/y, cls: "str" },
    { regex: /'(?:\\.|[^'\\\n])*'/y, cls: "str" },
    { regex: /#[0-9a-fA-F]{3,8}\b/y, cls: "num" },
    { regex: /-?\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|deg|fr)?\b/y, cls: "num" },
    { regex: /--[a-zA-Z0-9_-]+/y, cls: "prop" },
    { regex: /[a-z-]+(?=\s*:)/y, cls: "prop" },
    { regex: /[.#][a-zA-Z_-][\w-]*/y, cls: "type" }
  ];
  return tokenizeWithRules(code, rules);
}
function highlightBash(code) {
  const rules = [
    { regex: /#[^\n]*/y, cls: "com" },
    { regex: /"(?:\\.|[^"\\])*"/y, cls: "str" },
    { regex: /'[^']*'/y, cls: "str" },
    { regex: /\$\{[^}]+\}|\$[A-Za-z_]\w*/y, cls: "prop" },
    { regex: /\s--?[A-Za-z0-9-]+/y, cls: "attr" },
    { regex: /\b\d+(?:\.\d+)?\b/y, cls: "num" },
    {
      regex: /\b[A-Za-z_][\w-]*\b/y,
      cls: (m) => BASH_KEYWORDS.has(m[0]) ? "kw" : ""
    }
  ];
  return tokenizeWithRules(code, rules);
}
function highlightMarkdown(code) {
  return code.split("\n").map((line) => {
    if (/^\s*#{1,6}\s+/.test(line)) {
      return span("kw", line);
    }
    if (/^\s*```/.test(line)) {
      return span("com", line);
    }
    const rules = [
      { regex: /`[^`\n]+`/y, cls: "str" },
      { regex: /\*\*[^*\n]+\*\*/y, cls: "type" },
      { regex: /\[[^\]]+\]\([^)]+\)/y, cls: "fn" }
    ];
    return tokenizeWithRules(line, rules);
  }).join("\n");
}
function highlightCode(code, language) {
  if (!code) return "";
  const lang = (language || "").trim().toLowerCase();
  switch (lang) {
    case "js":
    case "javascript":
    case "ts":
    case "typescript":
    case "jsx":
    case "tsx":
    case "mjs":
    case "cjs":
      return tokenizeWithRules(code, makeCLikeRules(JS_KEYWORDS));
    case "json":
    case "jsonc":
      return highlightJson(code);
    case "yaml":
    case "yml":
      return highlightYaml(code);
    case "html":
    case "xml":
    case "svg":
    case "htm":
      return highlightMarkup(code);
    case "css":
    case "scss":
    case "less":
      return highlightCss(code);
    case "bash":
    case "sh":
    case "shell":
    case "zsh":
    case "console":
      return highlightBash(code);
    case "py":
    case "python":
      return tokenizeWithRules(code, makeCLikeRules(PY_KEYWORDS, true));
    case "go":
    case "golang":
      return tokenizeWithRules(code, makeCLikeRules(GO_KEYWORDS));
    case "rs":
    case "rust":
      return tokenizeWithRules(code, makeCLikeRules(RUST_KEYWORDS));
    case "sql":
      return tokenizeWithRules(code, makeCLikeRules(SQL_KEYWORDS, false, true));
    case "md":
    case "markdown":
      return highlightMarkdown(code);
    default:
      return escapeHtml(code);
  }
}

// src/generator/markdown-to-html.ts
function escapeHtml2(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function hasMathSyntax(markdown) {
  if (!markdown || !markdown.includes("$")) return false;
  const stripped = markdown.replace(/(^|\n)(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\2[ \t]*(?=\n|$)/g, "\n").replace(/(`+)[\s\S]*?\1/g, "");
  if (/\$\$[\s\S]+?\$\$/.test(stripped)) return true;
  return /(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s|\\)\$(?!\d)/.test(stripped);
}
function parseCodeFenceInfo(info) {
  const trimmed = info.trim();
  if (!trimmed) return { lang: "", label: "" };
  let label = "";
  let rest = trimmed;
  const bracketMatch = rest.match(/\[([^\]]+)\]/);
  if (bracketMatch) {
    label = bracketMatch[1].trim();
    rest = rest.replace(bracketMatch[0], "").trim();
  } else {
    const titleMatch = rest.match(/title=(?:"([^"]+)"|'([^']+)'|([^\s]+))/i);
    if (titleMatch) {
      label = (titleMatch[1] || titleMatch[2] || titleMatch[3] || "").trim();
      rest = rest.replace(titleMatch[0], "").trim();
    }
  }
  const [lang] = rest.split(/\s+/);
  return {
    lang: lang ? lang.toLowerCase() : "",
    label
  };
}
function renderCodeTabsBlock(rawLines, groupIndex) {
  const tabs = [];
  let inFence = false;
  let fenceChar = "`";
  let currentLang = "";
  let currentLabel = "";
  let buf = [];
  for (const line of rawLines) {
    const fenceMatch = line.trim().match(/^(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      if (inFence && fenceMatch[1][0] === fenceChar) {
        tabs.push({
          label: currentLabel || currentLang || `Tab ${tabs.length + 1}`,
          lang: currentLang,
          code: buf.join("\n")
        });
        inFence = false;
        buf = [];
        currentLang = "";
        currentLabel = "";
        continue;
      } else if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
        const parsed = parseCodeFenceInfo(fenceMatch[2]);
        currentLang = parsed.lang;
        currentLabel = parsed.label;
        continue;
      }
    }
    if (inFence) {
      buf.push(line);
    }
  }
  if (tabs.length === 0) {
    return renderMarkdownToHtml(rawLines.join("\n"));
  }
  const buttons = tabs.map((tab, idx) => {
    const isActive = idx === 0;
    const tabId = `voludoc-tab-${groupIndex}-${idx}`;
    const panelId = `voludoc-panel-${groupIndex}-${idx}`;
    return `    <button type="button" id="${tabId}" class="voludoc-code-tab${isActive ? " active" : ""}" role="tab" aria-selected="${isActive ? "true" : "false"}" aria-controls="${panelId}" data-tab-index="${idx}" data-tab-label="${escapeHtml2(tab.label.toLowerCase())}">${escapeHtml2(tab.label)}</button>`;
  }).join("\n");
  const panels = tabs.map((tab, idx) => {
    const isActive = idx === 0;
    const tabId = `voludoc-tab-${groupIndex}-${idx}`;
    const panelId = `voludoc-panel-${groupIndex}-${idx}`;
    const highlighted = tab.lang ? highlightCode(tab.code, tab.lang) : escapeHtml2(tab.code);
    const langClass = tab.lang ? ` class="language-${escapeHtml2(tab.lang)}"` : "";
    return `    <div id="${panelId}" class="voludoc-code-tab-panel${isActive ? " active" : ""}" role="tabpanel" aria-labelledby="${tabId}" data-tab-index="${idx}"${isActive ? "" : " hidden"}>
      <pre><code${langClass}>${highlighted}</code></pre>
    </div>`;
  }).join("\n");
  return `<div class="voludoc-code-tabs" data-code-tabs>
  <div class="voludoc-code-tabs-bar" role="tablist">
${buttons}
  </div>
  <div class="voludoc-code-tab-panels">
${panels}
  </div>
</div>`;
}
function splitTableRow(row) {
  let trimmed = row.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) trimmed = trimmed.slice(0, -1);
  const cells = [];
  let current = "";
  let escaped = false;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    if (char === "\\" && !escaped) {
      escaped = true;
      current += char;
      continue;
    }
    if (char === "|" && !escaped) {
      cells.push(current.trim().replace(/\\\|/g, "|"));
      current = "";
    } else {
      current += char;
    }
    escaped = false;
  }
  cells.push(current.trim().replace(/\\\|/g, "|"));
  return cells;
}
function isTableDelimiterRow(line) {
  const trimmed = line.trim();
  if (!trimmed.includes("-") || !trimmed.includes("|")) return false;
  const cells = splitTableRow(trimmed);
  if (cells.length === 0) return false;
  return cells.every((cell) => /^\s*:?-{1,}:?\s*$/.test(cell));
}
function parseColumnAlignments(delimiterLine) {
  const cells = splitTableRow(delimiterLine);
  return cells.map((cell) => {
    const trimmed = cell.trim();
    const startsWithColon = trimmed.startsWith(":");
    const endsWithColon = trimmed.endsWith(":");
    if (startsWithColon && endsWithColon) return "center";
    if (endsWithColon) return "right";
    if (startsWithColon) return "left";
    return null;
  });
}
function renderTable(headerLine, delimiterLine, bodyLines, linkDefs) {
  const alignments = parseColumnAlignments(delimiterLine);
  const headerCells = splitTableRow(headerLine);
  let html = '<div class="table-container">\n<table>\n<thead>\n<tr>\n';
  for (let i = 0; i < headerCells.length; i++) {
    const align = alignments[i];
    const alignAttr = align ? ` style="text-align: ${align}"` : "";
    html += `  <th${alignAttr}>${renderInline(headerCells[i], linkDefs)}</th>
`;
  }
  html += "</tr>\n</thead>\n";
  if (bodyLines.length > 0) {
    html += "<tbody>\n";
    for (const bodyLine of bodyLines) {
      const cells = splitTableRow(bodyLine);
      html += "<tr>\n";
      for (let i = 0; i < headerCells.length; i++) {
        const cellText = cells[i] !== void 0 ? cells[i] : "";
        const align = alignments[i];
        const alignAttr = align ? ` style="text-align: ${align}"` : "";
        html += `  <td${alignAttr}>${renderInline(cellText, linkDefs)}</td>
`;
      }
      html += "</tr>\n";
    }
    html += "</tbody>\n";
  }
  html += "</table>\n</div>";
  return html;
}
var BLOCK_HTML_OPEN_OR_CLOSE_REGEX = /^\s*<\/?(address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|summary|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|picture|pre|section|source|style|table|tbody|td|tfoot|th|thead|title|tr|track|ul|video|audio|canvas|svg)\b/i;
var HTML_COMMENT_START_REGEX = /^\s*<!--/;
function renderMarkdownToHtml(markdown) {
  if (!markdown) return "";
  const rawLines = markdown.replace(/\r\n/g, "\n").split("\n");
  const output = [];
  const footnotes = /* @__PURE__ */ new Map();
  const linkDefs = /* @__PURE__ */ new Map();
  const lines = [];
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const fnMatch = line.match(/^\[\^([^\]]+)\]:\s+(.*)$/);
    if (fnMatch) {
      const id = fnMatch[1].trim();
      let text = fnMatch[2].trim();
      while (i + 1 < rawLines.length && /^( {2,4}|\t)/.test(rawLines[i + 1])) {
        i++;
        text += " " + rawLines[i].trim();
      }
      footnotes.set(id, text);
      continue;
    }
    const refMatch = line.match(/^\s*\[([^\]]+)\]:\s*([^\s]+)(?:\s+(?:"([^"]*)"|'([^']*)'|\(([^)]*)\)))?\s*$/);
    if (refMatch) {
      const id = refMatch[1].trim().toLowerCase();
      const url = refMatch[2].trim();
      const title = refMatch[3] || refMatch[4] || refMatch[5];
      linkDefs.set(id, { url, title });
      continue;
    }
    lines.push(line);
  }
  let inCodeBlock = false;
  let codeLanguage = "";
  let codeBuffer = [];
  let codeFenceMarker = "```";
  let inMathBlock = false;
  let mathBuffer = [];
  let inCodeTabs = false;
  let codeTabsBuffer = [];
  let codeTabsCounter = 0;
  const listStack = [];
  let inBlockquote = false;
  let blockquoteBuffer = [];
  let inAdmonition = null;
  let admonitionBuffer = [];
  const flushLists = () => {
    while (listStack.length > 0) {
      const top = listStack.pop();
      output.push(top.type === "ul" ? "</ul>" : "</ol>");
    }
  };
  const flushBlockquote = () => {
    if (inBlockquote) {
      const bqHtml = blockquoteBuffer.map((p) => `<p>${renderInline(p, linkDefs)}</p>`).join("\n");
      output.push(`<blockquote>${bqHtml}</blockquote>`);
      inBlockquote = false;
      blockquoteBuffer = [];
    }
  };
  const flushAdmonition = () => {
    if (inAdmonition) {
      const { type, title } = inAdmonition;
      const content = renderMarkdownToHtml(admonitionBuffer.join("\n"));
      output.push(
        `<div class="callout callout-${type}"><div class="callout-title">${renderInline(title, linkDefs)}</div><div class="callout-content">${content}</div></div>`
      );
      inAdmonition = null;
      admonitionBuffer = [];
    }
  };
  const flushCodeTabs = () => {
    if (inCodeTabs) {
      codeTabsCounter += 1;
      output.push(renderCodeTabsBlock(codeTabsBuffer, codeTabsCounter));
      inCodeTabs = false;
      codeTabsBuffer = [];
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (inCodeTabs) {
      if (line.trim() === ":::") {
        flushCodeTabs();
      } else {
        codeTabsBuffer.push(line);
      }
      continue;
    }
    if (!inCodeBlock) {
      const trimmedMath = line.trim();
      if (inMathBlock) {
        if (trimmedMath === "$$") {
          output.push(
            `<div class="voludoc-math-block" data-math-display="true">$$
${escapeHtml2(mathBuffer.join("\n"))}
$$</div>`
          );
          inMathBlock = false;
          mathBuffer = [];
          continue;
        }
        mathBuffer.push(line);
        continue;
      }
      const singleLineMath = trimmedMath.match(/^\$\$(.+?)\$\$$/);
      if (singleLineMath && singleLineMath[1].trim()) {
        flushLists();
        flushBlockquote();
        flushAdmonition();
        output.push(
          `<div class="voludoc-math-block" data-math-display="true">$$${escapeHtml2(singleLineMath[1].trim())}$$</div>`
        );
        continue;
      }
      if (trimmedMath === "$$") {
        flushLists();
        flushBlockquote();
        flushAdmonition();
        inMathBlock = true;
        mathBuffer = [];
        continue;
      }
    }
    const fenceMatch = line.trim().match(/^(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const fenceMarker = fenceMatch[1];
      if (inCodeBlock) {
        if (fenceMarker[0] === codeFenceMarker[0]) {
          if (codeLanguage === "mermaid") {
            const rawCode = codeBuffer.join("\n");
            output.push(`<div class="mermaid">${escapeHtml2(rawCode)}</div>`);
          } else {
            const rawCode = codeBuffer.join("\n");
            const highlighted = codeLanguage ? highlightCode(rawCode, codeLanguage) : escapeHtml2(rawCode);
            const langClass = codeLanguage ? ` class="language-${escapeHtml2(codeLanguage)}"` : "";
            output.push(`<pre><code${langClass}>${highlighted}</code></pre>`);
          }
          inCodeBlock = false;
          codeBuffer = [];
          codeLanguage = "";
          continue;
        }
      } else {
        flushLists();
        flushBlockquote();
        flushAdmonition();
        inCodeBlock = true;
        codeFenceMarker = fenceMarker;
        const parsedInfo = parseCodeFenceInfo(fenceMatch[2]);
        codeLanguage = parsedInfo.lang;
        continue;
      }
    }
    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }
    if (line.trim().startsWith(":::")) {
      const afterColons = line.trim().slice(3).trim();
      if (inAdmonition) {
        flushAdmonition();
      } else if (/^(tabs|code-group)\b/i.test(afterColons)) {
        flushLists();
        flushBlockquote();
        inCodeTabs = true;
        codeTabsBuffer = [];
      } else if (afterColons) {
        flushLists();
        flushBlockquote();
        const parts = afterColons.split(/\s+/);
        const calloutType = parts[0].toLowerCase();
        const customTitle = parts.slice(1).join(" ").replace(/^\[(.*)\]$/, "$1").trim();
        const displayTitle = customTitle || calloutType.toUpperCase();
        inAdmonition = { type: calloutType, title: displayTitle };
      }
      continue;
    }
    if (inAdmonition) {
      admonitionBuffer.push(line);
      continue;
    }
    if (line.trim().startsWith(">")) {
      flushLists();
      flushAdmonition();
      inBlockquote = true;
      blockquoteBuffer.push(line.trim().replace(/^>\s?/, ""));
      continue;
    } else if (inBlockquote && line.trim() !== "") {
      blockquoteBuffer.push(line.trim());
      continue;
    } else if (inBlockquote && line.trim() === "") {
      flushBlockquote();
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && isTableDelimiterRow(lines[i + 1])) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      const headerLine = line;
      const delimiterLine = lines[i + 1];
      const bodyLines = [];
      i += 1;
      while (i + 1 < lines.length && lines[i + 1].trim() !== "" && lines[i + 1].includes("|")) {
        i++;
        bodyLines.push(lines[i]);
      }
      output.push(renderTable(headerLine, delimiterLine, bodyLines, linkDefs));
      continue;
    }
    const ulMatch = line.match(/^(\s*)([-*+])\s+(.*)$/);
    if (ulMatch) {
      flushBlockquote();
      flushAdmonition();
      const indent = ulMatch[1].length;
      const itemContent = ulMatch[3];
      while (listStack.length > 0 && indent < listStack[listStack.length - 1].indent) {
        const closed = listStack.pop();
        output.push(closed.type === "ul" ? "</ul>" : "</ol>");
      }
      if (listStack.length === 0 || indent > listStack[listStack.length - 1].indent) {
        output.push('<ul class="task-list">');
        listStack.push({ type: "ul", indent });
      }
      const taskMatch = itemContent.match(/^\[([ xX])\]\s+(.*)$/);
      if (taskMatch) {
        const isChecked = taskMatch[1].toLowerCase() === "x";
        const taskText = taskMatch[2];
        output.push(
          `<li class="task-list-item"><input type="checkbox" ${isChecked ? "checked " : ""}disabled /> ${renderInline(taskText, linkDefs)}</li>`
        );
      } else {
        output.push(`<li>${renderInline(itemContent, linkDefs)}</li>`);
      }
      continue;
    }
    const olMatch = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
    if (olMatch) {
      flushBlockquote();
      flushAdmonition();
      const indent = olMatch[1].length;
      const startNum = parseInt(olMatch[2], 10);
      const itemContent = olMatch[3];
      while (listStack.length > 0 && indent < listStack[listStack.length - 1].indent) {
        const closed = listStack.pop();
        output.push(closed.type === "ul" ? "</ul>" : "</ol>");
      }
      if (listStack.length === 0 || indent > listStack[listStack.length - 1].indent) {
        const startAttr = startNum !== 1 ? ` start="${startNum}"` : "";
        output.push(`<ol${startAttr}>`);
        listStack.push({ type: "ol", indent });
      }
      const taskMatch = itemContent.match(/^\[([ xX])\]\s+(.*)$/);
      if (taskMatch) {
        const isChecked = taskMatch[1].toLowerCase() === "x";
        const taskText = taskMatch[2];
        output.push(
          `<li class="task-list-item"><input type="checkbox" ${isChecked ? "checked " : ""}disabled /> ${renderInline(taskText, linkDefs)}</li>`
        );
      } else {
        output.push(`<li>${renderInline(itemContent, linkDefs)}</li>`);
      }
      continue;
    }
    if (listStack.length > 0 && line.trim() === "") {
      flushLists();
      continue;
    }
    if (line.trim() === "") {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      continue;
    }
    if (/^(\s*[-*_]\s*){3,}$/.test(line.trim())) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      output.push("<hr />");
      continue;
    }
    if (i + 1 < lines.length && line.trim() !== "") {
      const nextLine = lines[i + 1].trim();
      const isSetextH1 = /^={3,}$/.test(nextLine);
      const isSetextH2 = /^-{3,}$/.test(nextLine) && !line.trim().startsWith("-");
      if (isSetextH1 || isSetextH2) {
        flushLists();
        flushBlockquote();
        flushAdmonition();
        const level = isSetextH1 ? 1 : 2;
        const headingText = line.trim();
        const slug = headingText.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
        output.push(`<h${level} id="${slug}">${renderInline(headingText, linkDefs)}</h${level}>`);
        i++;
        continue;
      }
    }
    const headingMatch = line.match(/^(#{1,6})\s+(.*?)(?:\s+#+)?$/);
    if (headingMatch) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      const level = headingMatch[1].length;
      let rawTitle = headingMatch[2].trim();
      const customIdMatch = rawTitle.match(/\{#([a-zA-Z0-9_-]+)\}\s*$/);
      let slug = "";
      if (customIdMatch) {
        slug = customIdMatch[1];
        rawTitle = rawTitle.replace(/\{#([a-zA-Z0-9_-]+)\}\s*$/, "").trim();
      } else {
        slug = rawTitle.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
      }
      output.push(`<h${level} id="${slug}">${renderInline(rawTitle, linkDefs)}</h${level}>`);
      continue;
    }
    if (i + 1 < lines.length && /^:\s+(.*)$/.test(lines[i + 1].trim())) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      const term = line.trim();
      output.push("<dl>");
      output.push(`  <dt>${renderInline(term, linkDefs)}</dt>`);
      while (i + 1 < lines.length && /^:\s+(.*)$/.test(lines[i + 1].trim())) {
        i++;
        const defMatch = lines[i].trim().match(/^:\s+(.*)$/);
        const defText = defMatch ? defMatch[1] : "";
        output.push(`  <dd>${renderInline(defText, linkDefs)}</dd>`);
      }
      output.push("</dl>");
      continue;
    }
    if (BLOCK_HTML_OPEN_OR_CLOSE_REGEX.test(line) || HTML_COMMENT_START_REGEX.test(line)) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      output.push(renderInline(line, linkDefs));
      continue;
    }
    flushLists();
    flushBlockquote();
    flushAdmonition();
    output.push(`<p>${renderInline(line, linkDefs)}</p>`);
  }
  if (inCodeBlock && codeBuffer.length > 0) {
    const rawCode = codeBuffer.join("\n");
    const highlighted = codeLanguage ? highlightCode(rawCode, codeLanguage) : escapeHtml2(rawCode);
    const langClass = codeLanguage ? ` class="language-${escapeHtml2(codeLanguage)}"` : "";
    output.push(`<pre><code${langClass}>${highlighted}</code></pre>`);
  }
  if (inMathBlock && mathBuffer.length > 0) {
    output.push(
      `<div class="voludoc-math-block" data-math-display="true">$$
${escapeHtml2(mathBuffer.join("\n"))}
$$</div>`
    );
  }
  flushCodeTabs();
  flushLists();
  flushBlockquote();
  flushAdmonition();
  if (footnotes.size > 0) {
    let fnHtml = '<section class="footnotes">\n<hr />\n<ol>\n';
    footnotes.forEach((text, id) => {
      const slug = id.toLowerCase().replace(/[^\w-]/g, "");
      fnHtml += `  <li id="fn-${slug}"><p>${renderInline(text, linkDefs)} <a href="#fnref-${slug}" class="footnote-back" aria-label="Back to reference">\u21A9</a></p></li>
`;
    });
    fnHtml += "</ol>\n</section>";
    output.push(fnHtml);
  }
  return output.join("\n");
}
function renderInline(text, linkDefs) {
  if (!text) return "";
  let result = text;
  const codeTokens = [];
  result = result.replace(/(`+)([\s\S]*?)\1/g, (_match, _ticks, code) => {
    codeTokens.push(`<code>${escapeHtml2(code)}</code>`);
    return `CD${codeTokens.length - 1}`;
  });
  const mathTokens = [];
  result = result.replace(
    /(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s|\\)\$(?!\d)/g,
    (_match, prefix, expr) => {
      mathTokens.push(`<span class="voludoc-math-inline" data-math-inline="true">$${escapeHtml2(expr)}$</span>`);
      return `${prefix}MT${mathTokens.length - 1}`;
    }
  );
  result = result.replace(/<(https?:\/\/[^\s>]+)>/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  result = result.replace(/<(mailto:[^\s>]+)>/g, '<a href="$1">$1</a>');
  result = result.replace(/<([a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)>/g, '<a href="mailto:$1">$1</a>');
  const entityTokens = [];
  result = result.replace(/&([a-zA-Z0-9]+|#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6});/g, (match) => {
    entityTokens.push(match);
    return `ENT${entityTokens.length - 1}`;
  });
  const htmlTokens = [];
  result = result.replace(/<!--[\s\S]*?-->/g, (comment) => {
    htmlTokens.push(comment);
    return `HT${htmlTokens.length - 1}`;
  });
  result = result.replace(/<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:\s+[^<>"']*(?:"[^"]*"|'[^']*')*)*\s*\/?>/g, (tag) => {
    htmlTokens.push(tag);
    return `HT${htmlTokens.length - 1}`;
  });
  result = result.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  result = result.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+(?:&quot;|"|')([^"']*)(?:&quot;|"|'))?\)/g,
    (_match, alt, url, title) => {
      const titleAttr = title ? ` title="${title}"` : "";
      return `<img src="${url}" alt="${alt}"${titleAttr} loading="lazy" class="content-image" />`;
    }
  );
  if (linkDefs) {
    result = result.replace(/!\[([^\]]*)\]\[([^\]]*)\]/g, (_match, alt, refId) => {
      const key = (refId || alt).trim().toLowerCase();
      const def = linkDefs.get(key);
      if (def) {
        const titleAttr = def.title ? ` title="${def.title}"` : "";
        return `<img src="${def.url}" alt="${alt}"${titleAttr} loading="lazy" class="content-image" />`;
      }
      return _match;
    });
  }
  result = result.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+(?:&quot;|"|')([^"']*)(?:&quot;|"|'))?\)/g,
    (_match, linkText, url, title) => {
      const titleAttr = title ? ` title="${title}"` : "";
      const isExternal = url.startsWith("http://") || url.startsWith("https://");
      const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${url}"${target}${titleAttr}>${linkText}</a>`;
    }
  );
  if (linkDefs) {
    result = result.replace(/\[([^\]]+)\]\[([^\]]*)\]/g, (_match, linkText, refId) => {
      const key = (refId || linkText).trim().toLowerCase();
      const def = linkDefs.get(key);
      if (def) {
        const titleAttr = def.title ? ` title="${def.title}"` : "";
        const isExternal = def.url.startsWith("http://") || def.url.startsWith("https://");
        const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${def.url}"${target}${titleAttr}>${linkText}</a>`;
      }
      return _match;
    });
    result = result.replace(/\[([^\]]+)\](?!\()/g, (_match, linkText) => {
      const key = linkText.trim().toLowerCase();
      const def = linkDefs.get(key);
      if (def) {
        const titleAttr = def.title ? ` title="${def.title}"` : "";
        const isExternal = def.url.startsWith("http://") || def.url.startsWith("https://");
        const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${def.url}"${target}${titleAttr}>${linkText}</a>`;
      }
      return _match;
    });
  }
  result = result.replace(/\[\^([^\]]+)\]/g, (_match, id) => {
    const slug = id.toLowerCase().replace(/[^\w-]/g, "");
    return `<sup class="footnote-ref"><a href="#fn-${slug}" id="fnref-${slug}">[${id}]</a></sup>`;
  });
  result = result.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  result = result.replace(/==([^=]+)==/g, "<mark>$1</mark>");
  result = result.replace(/\+\+([^+]+)\+\+/g, "<u>$1</u>");
  result = result.replace(/\^([^^]+)\^/g, "<sup>$1</sup>");
  result = result.replace(/~([^~]+)~/g, "<sub>$1</sub>");
  result = result.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  result = result.replace(/___([^_]+)___/g, "<strong><em>$1</em></strong>");
  result = result.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  result = result.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  result = result.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  result = result.replace(/_([^_]+)_/g, "<em>$1</em>");
  result = result.replace(/(?: {2,}|\\)$/, "<br />");
  result = result.replace(/\x1aHT(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return htmlTokens[idx] || "";
  });
  result = result.replace(/\x1aENT(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return entityTokens[idx] || "";
  });
  result = result.replace(/\x1aMT(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return mathTokens[idx] || "";
  });
  result = result.replace(/\x1aCD(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return codeTokens[idx] || "";
  });
  return result;
}

// src/generator/design-tokens.ts
var DEFAULT_VOLU_TOKENS = {
  bg: "#ffffff",
  surface: "#ffffff",
  "surface-subtle": "#f8fafc",
  "sidebar-bg": "#f8fafc",
  text: "#0f172a",
  "text-secondary": "#334155",
  "text-muted": "#64748b",
  border: "#e2e8f0",
  accent: "#2563eb",
  "accent-hover": "#1d4ed8",
  "accent-soft": "#eff6ff",
  "code-bg": "#f1f5f9",
  "code-text": "#0f172a",
  "font-sans": "'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  "font-mono": "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  "font-size": "16px",
  radius: "8px",
  "content-width": "760px"
};
var DEFAULT_VOLU_DARK_TOKENS = {
  bg: "#0b0f17",
  surface: "#111827",
  "surface-subtle": "#161f30",
  "sidebar-bg": "#090d16",
  text: "#f8fafc",
  "text-secondary": "#cbd5e1",
  "text-muted": "#94a3b8",
  border: "#1e293b",
  accent: "#3b82f6",
  "accent-hover": "#60a5fa",
  "accent-soft": "#1e293b",
  "code-bg": "#1e293b",
  "code-text": "#f8fafc"
};
var KEY_ALIASES = {
  bg: "bg",
  background: "bg",
  bgpage: "bg",
  bgprimary: "bg",
  surface: "surface",
  bgsurface: "surface",
  card: "surface",
  surfacesubtle: "surface-subtle",
  bgsubtle: "surface-subtle",
  sidebarbg: "sidebar-bg",
  bgsidebar: "sidebar-bg",
  text: "text",
  ink: "text",
  textprimary: "text",
  textmain: "text",
  textsecondary: "text-secondary",
  textmuted: "text-muted",
  muted: "text-muted",
  border: "border",
  bordercolor: "border",
  accent: "accent",
  primary: "accent",
  brand: "accent",
  accenthover: "accent-hover",
  accentsoft: "accent-soft",
  accentlight: "accent-soft",
  codebg: "code-bg",
  codetext: "code-text",
  fontsans: "font-sans",
  font: "font-sans",
  fontmono: "font-mono",
  fontcode: "font-mono",
  fontsize: "font-size",
  radius: "radius",
  contentwidth: "content-width",
  maxwidth: "content-width"
};
var LEGACY_TOKEN_BRIDGES = {
  bg: ["--bg", "--bg-primary", "--bg-page", "--canvas-bg", "--bg-body", "--bg-main"],
  surface: ["--bg-surface", "--bg-card", "--bg-content", "--surface", "--bg-alt"],
  "surface-subtle": ["--bg-subtle", "--bg-aside"],
  "sidebar-bg": ["--bg-sidebar", "--sidebar-bg", "--bg-aside"],
  text: ["--text", "--text-primary", "--text-main"],
  "text-secondary": ["--text-secondary"],
  "text-muted": ["--text-muted", "--text-dim"],
  border: ["--border", "--border-color", "--border-line", "--border-subtle", "--line-dim", "--line-color"],
  accent: ["--accent", "--primary", "--brand", "--tint"],
  "accent-hover": ["--accent-hover", "--primary-hover", "--brand-hover"],
  "accent-soft": ["--accent-light", "--primary-light", "--brand-light", "--tint-light"],
  "code-bg": ["--code-bg"],
  "code-text": ["--code-text"],
  "font-sans": ["--font-sans", "--font-base", "--font-doc", "--font", "--font-heading", "--font-display"],
  "font-mono": ["--font-mono", "--font-code"],
  "font-size": ["--font-size"],
  radius: ["--radius"],
  "content-width": ["--content-width", "--max-width"]
};
function normalizeVoluTokenName(rawKey) {
  const trimmed = rawKey.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("--")) {
    return /^--[a-z0-9-]+$/i.test(trimmed) ? trimmed.toLowerCase() : null;
  }
  const compact = trimmed.replace(/[-_\s]/g, "").toLowerCase();
  const canonical = KEY_ALIASES[compact];
  if (canonical) {
    return `--volu-${canonical}`;
  }
  return null;
}
function sanitizeCssTokenValue(rawValue) {
  if (typeof rawValue !== "string" && typeof rawValue !== "number") return null;
  const val = String(rawValue).trim();
  if (!val || val.length > 300) return null;
  if (/[{};<>]/.test(val)) return null;
  if (/javascript:|expression\s*\(|@import|behavior\s*:/i.test(val)) return null;
  return val;
}
function collectNormalizedEntries(input, includeLegacyBridges) {
  const entries = /* @__PURE__ */ new Map();
  for (const [rawKey, rawValue] of Object.entries(input)) {
    if (rawKey === "dark" || rawKey === "light" || rawValue === void 0 || rawValue === null) {
      continue;
    }
    if (typeof rawValue === "object") continue;
    const cssVar = normalizeVoluTokenName(rawKey);
    const cssVal = sanitizeCssTokenValue(rawValue);
    if (!cssVar || !cssVal) continue;
    entries.set(cssVar, cssVal);
    if (includeLegacyBridges && cssVar.startsWith("--volu-")) {
      const tokenKey = cssVar.slice("--volu-".length);
      const legacyNames = LEGACY_TOKEN_BRIDGES[tokenKey];
      if (legacyNames) {
        for (const legacy of legacyNames) {
          if (!entries.has(legacy)) {
            entries.set(legacy, cssVal);
          }
        }
      }
    }
  }
  return Array.from(entries.entries());
}
function getDefaultVoluTokensStyles() {
  const lightDecls = Object.entries(DEFAULT_VOLU_TOKENS).map(([k, v]) => `  --volu-${k}: ${v};`).join("\n");
  const darkDecls = Object.entries(DEFAULT_VOLU_DARK_TOKENS).map(([k, v]) => `  --volu-${k}: ${v};`).join("\n");
  return `/* === VoluDoc Design Token Contract (--volu-*) === */
:root, [data-theme="light"] {
${lightDecls}
}

[data-theme="dark"] {
${darkDecls}
}
`;
}
function compileThemeTokensCss(tokens, extraVariables) {
  const lightSource = {};
  const darkSource = {};
  if (extraVariables) {
    Object.assign(lightSource, extraVariables);
  }
  if (tokens) {
    if (tokens.light && typeof tokens.light === "object") {
      Object.assign(lightSource, tokens.light);
    }
    for (const [k, v] of Object.entries(tokens)) {
      if (k !== "dark" && k !== "light") {
        lightSource[k] = v;
      }
    }
    if (tokens.dark && typeof tokens.dark === "object") {
      Object.assign(darkSource, tokens.dark);
    }
  }
  const lightDecls = collectNormalizedEntries(lightSource, false);
  const darkDecls = collectNormalizedEntries(darkSource, false);
  const blocks = [];
  if (lightDecls.length > 0) {
    blocks.push(
      `:root, [data-theme="light"] {
${lightDecls.map(([k, v]) => `  ${k}: ${v};`).join("\n")}
}`
    );
  }
  if (darkDecls.length > 0) {
    blocks.push(
      `[data-theme="dark"] {
${darkDecls.map(([k, v]) => `  ${k}: ${v};`).join("\n")}
}`
    );
  }
  return blocks.join("\n\n");
}
function buildUserTokenOverridesCss(themeConfig) {
  if (!themeConfig || typeof themeConfig !== "object") return "";
  const lightSource = {};
  const darkSource = {};
  for (const [k, v] of Object.entries(themeConfig)) {
    if (k === "tokens" || k === "dark" || k === "light" || k === "labels") continue;
    if (typeof v === "string" || typeof v === "number") {
      const normalized = normalizeVoluTokenName(k);
      if (normalized && normalized.startsWith("--volu-")) {
        lightSource[k] = v;
      }
    }
  }
  const tokensObj = themeConfig.tokens && typeof themeConfig.tokens === "object" && !Array.isArray(themeConfig.tokens) ? themeConfig.tokens : void 0;
  if (tokensObj) {
    if (tokensObj.light && typeof tokensObj.light === "object" && !Array.isArray(tokensObj.light)) {
      Object.assign(lightSource, tokensObj.light);
    }
    for (const [k, v] of Object.entries(tokensObj)) {
      if (k !== "dark" && k !== "light") {
        lightSource[k] = v;
      }
    }
    if (tokensObj.dark && typeof tokensObj.dark === "object" && !Array.isArray(tokensObj.dark)) {
      Object.assign(darkSource, tokensObj.dark);
    }
  }
  if (themeConfig.dark && typeof themeConfig.dark === "object" && !Array.isArray(themeConfig.dark)) {
    Object.assign(darkSource, themeConfig.dark);
  }
  const lightDecls = collectNormalizedEntries(lightSource, true);
  const darkDecls = collectNormalizedEntries(darkSource, true);
  if (lightDecls.length === 0 && darkDecls.length === 0) return "";
  const lightMap = new Map(lightDecls);
  const darkMap = new Map(darkDecls);
  const applyDerivedAccent = (map, isDark) => {
    const accent = map.get("--volu-accent");
    if (!accent) return;
    if (!map.has("--volu-accent-hover")) {
      const hoverVal = isDark ? `color-mix(in srgb, ${accent} 80%, #ffffff)` : `color-mix(in srgb, ${accent} 82%, #000000)`;
      map.set("--volu-accent-hover", hoverVal);
      map.set("--accent-hover", hoverVal);
      map.set("--primary-hover", hoverVal);
      map.set("--brand-hover", hoverVal);
    }
    if (!map.has("--volu-accent-soft")) {
      const softVal = isDark ? `color-mix(in srgb, ${accent} 22%, transparent)` : `color-mix(in srgb, ${accent} 12%, transparent)`;
      map.set("--volu-accent-soft", softVal);
      map.set("--accent-light", softVal);
      map.set("--primary-light", softVal);
      map.set("--brand-light", softVal);
      map.set("--tint-light", softVal);
    }
    if (!map.has("--accent-glow")) {
      map.set("--accent-glow", `color-mix(in srgb, ${accent} 22%, transparent)`);
    }
  };
  applyDerivedAccent(lightMap, false);
  applyDerivedAccent(darkMap, true);
  const sharedModeVars = [
    "--volu-font-sans",
    "--font-sans",
    "--font-base",
    "--font-doc",
    "--font",
    "--font-heading",
    "--font-display",
    "--volu-font-mono",
    "--font-mono",
    "--font-code",
    "--volu-font-size",
    "--font-size",
    "--volu-radius",
    "--radius",
    "--volu-content-width",
    "--content-width",
    "--max-width"
  ];
  for (const key of sharedModeVars) {
    if (lightMap.has(key) && !darkMap.has(key)) {
      darkMap.set(key, lightMap.get(key));
    }
  }
  const finalLightDecls = Array.from(lightMap.entries());
  const finalDarkDecls = Array.from(darkMap.entries());
  const blocks = ["/* VoluDoc User Design Token Overrides (--volu-*) */"];
  if (finalLightDecls.length > 0) {
    blocks.push(
      `html:root, html[data-theme="light"] {
${finalLightDecls.map(([k, v]) => `  ${k}: ${v};`).join("\n")}
}`
    );
  }
  if (finalDarkDecls.length > 0) {
    blocks.push(
      `html[data-theme="dark"] {
${finalDarkDecls.map(([k, v]) => `  ${k}: ${v};`).join("\n")}
}`
    );
  }
  const structuralRules = [];
  if (lightMap.has("--volu-bg")) {
    structuralRules.push(`html:root body, html[data-theme="light"] body { background-color: var(--volu-bg); }`);
  }
  if (darkMap.has("--volu-bg")) {
    structuralRules.push(`html[data-theme="dark"] body { background-color: var(--volu-bg); }`);
  }
  if (lightMap.has("--volu-font-sans") || darkMap.has("--volu-font-sans")) {
    structuralRules.push(
      `body, .prose, .kb-prose, .dev-prose, .ws-prose, .api-prose, .ms-prose, h1, h2, h3, h4, .hero-title, .ld-hero-title { font-family: var(--volu-font-sans) !important; }`,
      `code, pre, kbd, .code-block, .voludoc-code-tab { font-family: var(--volu-font-mono, var(--font-mono, var(--font-code, ui-monospace, SFMono-Regular, Menlo, monospace))) !important; }`
    );
  }
  if (lightMap.has("--volu-font-size") || darkMap.has("--volu-font-size")) {
    structuralRules.push(
      `.prose, .kb-prose, .dev-prose, .ws-prose, .api-prose, .ms-prose { font-size: var(--volu-font-size) !important; }`
    );
  }
  if (lightMap.has("--volu-radius") || darkMap.has("--volu-radius")) {
    structuralRules.push(
      `.callout, .prose pre, .kb-prose pre, .dev-prose pre, .ws-prose pre, .api-prose pre, .ms-prose pre, .pagination-link, .voludoc-code-tabs, .voludoc-search-box, .project-card, .post-card, .card, .ld-card, .ld-hero-card, .ld-btn, .btn, .voludoc-search-trigger, .search-trigger, .docs-search-btn, .kb-search-trigger, .kb-nav-link, .dev-nav-link, .ws-nav-link, .api-nav-link, .ms-nav-link, .nav-link, .sidebar-link, .voludoc-theme-toggle-btn, .voludoc-lang-btn { border-radius: var(--volu-radius) !important; }`
    );
  }
  if (lightMap.has("--volu-content-width") || darkMap.has("--volu-content-width")) {
    structuralRules.push(
      `.prose, .kb-article, .kb-content, .dev-content, .ws-page, .api-content, .ms-article, .docs-content, .docs-article, .content-container, .ld-prose-container { max-width: var(--volu-content-width) !important; }`
    );
  }
  if (structuralRules.length > 0) {
    blocks.push(structuralRules.join("\n"));
  }
  return blocks.join("\n\n");
}
function injectUserTokenOverrides(html, tokenOverridesCss) {
  if (!tokenOverridesCss) return html;
  const styleTag = `  <style id="voludoc-design-tokens">
${tokenOverridesCss}
  </style>
`;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${styleTag}</head>`);
  }
  return `${styleTag}${html}`;
}

// src/generator/themes/base/styles.ts
function getBaseResetStyles() {
  return `
${getDefaultVoluTokensStyles()}
/* === VoluDoc Base Reset === */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
html {
  font-size: 16px;
  -webkit-text-size-adjust: 100%;
  scroll-behavior: smooth;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
body {
  min-height: 100vh;
  line-height: 1.6;
}
a {
  color: inherit;
  text-decoration: none;
}
button, input, select, textarea {
  font: inherit;
}
img, svg, video, canvas {
  display: block;
  max-width: 100%;
}
`;
}
function getMarkdownProseStyles(options = {}) {
  const p = options.selectorPrefix ? `${options.selectorPrefix} ` : ".prose ";
  const accent = options.accentVar || "var(--accent, var(--volu-accent, #3b82f6))";
  const bgSubtle = options.bgSubtleVar || "var(--bg-subtle, var(--volu-surface-subtle, rgba(0, 0, 0, 0.03)))";
  const border = options.borderColorVar || "var(--border-color, var(--volu-border, rgba(0, 0, 0, 0.1)))";
  const textSec = options.textSecondaryVar || "var(--text-secondary, var(--volu-text-secondary, #475569))";
  const codeBg = options.codeBgVar || "var(--code-bg, var(--volu-code-bg, rgba(0, 0, 0, 0.05)))";
  return `
/* === Markdown Prose Styles === */
${p} {
  max-width: 100%;
  word-wrap: break-word;
}
${p}h1, ${p}h2, ${p}h3, ${p}h4, ${p}h5, ${p}h6 {
  color: var(--text-primary, inherit);
  font-weight: 700;
  line-height: 1.3;
  margin-top: 1.75em;
  margin-bottom: 0.6em;
  scroll-margin-top: 5rem;
  position: relative;
}
${p}h1:first-child { margin-top: 0; }
${p}h1 { font-size: 2.25rem; }
${p}h2 { font-size: 1.6rem; border-bottom: 1px solid ${border}; padding-bottom: 0.35rem; }
${p}h3 { font-size: 1.25rem; }
${p}h4 { font-size: 1.1rem; }
${p}p { margin-bottom: 1.25rem; color: ${textSec}; }
${p}ul, ${p}ol { margin: 0 0 1.25rem 1.6rem; color: ${textSec}; }
${p}li { margin-bottom: 0.35rem; }
${p}li > ul, ${p}li > ol { margin-top: 0.35rem; margin-bottom: 0.35rem; }
${p}blockquote {
  border-left: 4px solid ${accent};
  padding: 0.65rem 1.2rem;
  margin-bottom: 1.35rem;
  background: ${bgSubtle};
  border-radius: 0 8px 8px 0;
  font-style: italic;
  color: ${textSec};
}
${p}blockquote > p:last-child { margin-bottom: 0; }
${p}hr { border: 0; border-top: 1px solid ${border}; margin: 2.5rem 0; }
${p}del { text-decoration: line-through; opacity: 0.7; }
${p}mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
${p}kbd {
  font-family: var(--font-mono, monospace);
  font-size: 0.8em;
  background: ${codeBg};
  border: 1px solid ${border};
  border-bottom-width: 2px;
  padding: 0.15em 0.45em;
  border-radius: 4px;
}
${p}sup, ${p}sub { font-size: 0.75em; line-height: 0; position: relative; vertical-align: baseline; }
${p}sup { top: -0.5em; }
${p}sub { bottom: -0.25em; }
${p}u, ${p}ins { text-decoration: underline; text-underline-offset: 3px; }
${p}abbr { text-decoration: underline dotted; cursor: help; }
${p}img.content-image, ${p}figure img {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  border: 1px solid ${border};
  margin: 1.5rem 0;
}
${p}figure { margin: 1.5rem 0; text-align: center; }
${p}figcaption { font-size: 0.85rem; color: ${textSec}; opacity: 0.85; margin-top: 0.5rem; }
${p}iframe, ${p}video, ${p}audio {
  max-width: 100%;
  border-radius: 8px;
  border: 1px solid ${border};
  margin: 1.25rem 0;
}

/* Collapsible Details & Summary */
${p}details {
  border: 1px solid ${border};
  border-radius: 8px;
  padding: 0.75rem 1rem;
  margin-bottom: 1.25rem;
  background: ${bgSubtle};
  transition: all 0.2s ease;
}
${p}details[open] {
  padding-bottom: 1rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}
${p}summary {
  font-weight: 600;
  cursor: pointer;
  outline: none;
  user-select: none;
  color: var(--text-primary, inherit);
  display: list-item;
}
${p}details[open] > summary {
  margin-bottom: 0.75rem;
  border-bottom: 1px solid ${border};
  padding-bottom: 0.5rem;
}

/* Definition Lists */
${p}dl {
  margin: 0 0 1.5rem 0;
}
${p}dt {
  font-weight: 700;
  color: var(--text-primary, inherit);
  margin-top: 0.75rem;
}
${p}dd {
  margin-left: 1.25rem;
  margin-bottom: 0.5rem;
  color: ${textSec};
}

/* Inline Code & Code Blocks */
${p}code {
  font-family: var(--font-mono, monospace);
  font-size: 0.88em;
  background: ${codeBg};
  padding: 0.15em 0.35em;
  border-radius: 4px;
  border: 1px solid ${border};
}
${p}pre {
  position: relative;
  background: var(--code-bg, var(--volu-code-bg, #f1f5f9));
  color: var(--code-text, var(--volu-code-text, #0f172a));
  padding: 1rem 1.25rem;
  border-radius: var(--volu-radius, 8px);
  border: 1px solid ${border};
  overflow-x: auto;
  margin-bottom: 1.5rem;
  line-height: 1.5;
}
${p}pre code {
  background: transparent;
  padding: 0;
  border: none;
  font-size: 0.9em;
  color: inherit;
}

/* GFM Markdown Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border-radius: 8px;
  border: 1px solid ${border};
}
.table-container table, ${p}table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
  margin-bottom: 0;
}
.table-container th, ${p}th {
  background: ${bgSubtle};
  padding: 0.75rem 1rem;
  font-weight: 700;
  border-bottom: 1px solid ${border};
  color: var(--text-primary, inherit);
}
.table-container td, ${p}td {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid ${border};
  color: ${textSec};
}
.table-container tr:last-child td, ${p}tr:last-child td {
  border-bottom: none;
}
.table-container tr:nth-child(even) td {
  background: rgba(0, 0, 0, 0.015);
}

/* Task Lists */
.task-list { list-style: none !important; padding-left: 0 !important; margin-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.55rem; margin-bottom: 0.45rem; list-style: none !important; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: ${accent}; width: 1rem; height: 1rem; }

/* Callouts / Admonitions */
.callout {
  border-radius: 8px;
  padding: 1rem 1.25rem;
  margin-bottom: 1.5rem;
  border: 1px solid ${border};
  background: ${bgSubtle};
}
.callout-title {
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.05em;
  margin-bottom: 0.4rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #0284c7; }
.callout-info .callout-title { color: #0284c7; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes {
  margin-top: 3.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid ${border};
  font-size: 0.85rem;
  color: var(--text-muted, #94a3b8);
}
.footnote-ref {
  font-size: 0.75em;
  vertical-align: super;
  line-height: 0;
  padding-left: 0.15em;
}
.footnote-ref a {
  color: ${accent};
  font-weight: 600;
}
.footnote-back {
  text-decoration: none;
  margin-left: 0.35rem;
  color: ${accent};
}

/* Code Block Tabs (:::tabs / :::code-group) */
.voludoc-code-tabs {
  margin: 1.5rem 0;
  border: 1px solid ${border};
  border-radius: var(--volu-radius, 10px);
  overflow: hidden;
  background: var(--code-bg, var(--volu-code-bg, #f1f5f9));
}
.voludoc-code-tabs-bar {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.35rem 0.65rem 0;
  background: ${bgSubtle};
  border-bottom: 1px solid ${border};
  overflow-x: auto;
}
.voludoc-code-tab {
  appearance: none;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  font-family: var(--font-mono, var(--volu-font-mono, monospace));
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.45rem 0.8rem;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.voludoc-code-tab:hover {
  color: var(--text-primary, var(--volu-text, inherit));
}
.voludoc-code-tab.active {
  color: ${accent};
  border-bottom-color: ${accent};
}
.voludoc-code-tab-panel[hidden] {
  display: none;
}
.voludoc-code-tab-panel pre {
  margin: 0 !important;
  border: none !important;
  border-radius: 0 !important;
}

/* KaTeX Math Blocks */
.voludoc-math-block {
  margin: 1.5rem 0;
  padding: 0.75rem 1rem;
  overflow-x: auto;
  text-align: center;
}
.voludoc-math-inline {
  white-space: nowrap;
}
`;
}
function getCopyButtonStyles() {
  return `
/* === Code Block Copy Button === */
.code-copy-btn {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.3rem 0.6rem;
  font-size: 0.75rem;
  font-family: inherit;
  color: var(--text-secondary, var(--volu-text-secondary, #475569));
  background: var(--bg-surface, var(--volu-surface, rgba(255, 255, 255, 0.85)));
  border: 1px solid var(--border-color, var(--volu-border, #cbd5e1));
  border-radius: 4px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s ease, background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
  z-index: 10;
}
pre:hover .code-copy-btn {
  opacity: 1;
}
.code-copy-btn:hover {
  background: var(--bg-surface, var(--volu-surface, #ffffff));
  color: var(--text-primary, var(--volu-text, #0f172a));
  border-color: var(--accent, var(--volu-accent, #2563eb));
}
[data-theme="dark"] .code-copy-btn,
.api-code-col .code-copy-btn,
.api-code-panel .code-copy-btn {
  color: #cbd5e1;
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.16);
}
[data-theme="dark"] .code-copy-btn:hover,
.api-code-col .code-copy-btn:hover,
.api-code-panel .code-copy-btn:hover {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.3);
}
.code-copy-btn.copied {
  background: #10b981;
  color: #ffffff;
  border-color: #10b981;
  opacity: 1;
}
`;
}
function getSearchModalStyles() {
  return `
/* === VoluDoc Search Modal === */
.voludoc-search-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
  display: none;
  align-items: flex-start;
  justify-content: center;
  padding-top: 10vh;
  z-index: 1000;
  animation: vdFadeIn 0.15s ease-out;
}
.voludoc-search-overlay.active {
  display: flex;
}
.voludoc-search-box {
  width: 100%;
  max-width: 600px;
  background: var(--bg-surface, var(--bg-primary, var(--bg-content, var(--bg-card, var(--volu-surface, #ffffff)))));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25), 0 10px 10px -5px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  max-height: 80vh;
}
.voludoc-search-header {
  display: flex;
  align-items: center;
  padding: 0.85rem 1.25rem;
  border-bottom: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  gap: 0.75rem;
}
.voludoc-search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 1.05rem;
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  outline: none;
}
.voludoc-search-results {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
  max-height: 50vh;
}
.voludoc-search-item {
  display: block;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  margin-bottom: 0.25rem;
  transition: background 0.15s ease;
  text-decoration: none;
}
.voludoc-search-item:hover, .voludoc-search-item.selected {
  background: var(--bg-subtle, var(--accent-light, var(--volu-accent-soft, rgba(125, 125, 125, 0.1))));
}
.voludoc-search-title {
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  margin-bottom: 0.15rem;
}
.voludoc-search-snippet {
  font-size: 0.825rem;
  color: var(--text-secondary, var(--text-dim, var(--volu-text-muted, #64748b)));
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.voludoc-search-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 1.25rem;
  border-top: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  background: var(--bg-subtle, var(--bg-sidebar, var(--volu-surface-subtle, rgba(125, 125, 125, 0.05))));
  font-size: 0.75rem;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #94a3b8)));
}
.voludoc-search-key {
  display: inline-block;
  padding: 0.1rem 0.35rem;
  background: var(--bg-surface, var(--bg-primary, var(--volu-surface, rgba(125, 125, 125, 0.15))));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--volu-border, #cbd5e1))));
  border-radius: 3px;
  font-weight: 600;
}
@keyframes vdFadeIn {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}
`;
}
function getMermaidStyles() {
  return `
/* === Mermaid Diagram Container === */
.mermaid {
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--bg-subtle, var(--volu-surface-subtle, rgba(0, 0, 0, 0.02)));
  border: 1px solid var(--border-color, var(--volu-border, rgba(0, 0, 0, 0.1)));
  border-radius: var(--volu-radius, 8px);
  padding: 1.5rem;
  margin: 1.75rem 0;
  overflow-x: auto;
}
.mermaid svg {
  max-width: 100% !important;
  height: auto !important;
}
`;
}
function getResponsiveNavigationStyles() {
  return `
/* === Universal Responsive Navigation & Collapsible Sidebar === */

/* Backdrop overlay for mobile drawer */
.voludoc-nav-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  z-index: 90;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

body.nav-open .voludoc-nav-backdrop {
  opacity: 1;
  pointer-events: auto;
}

/* Nav toggle & collapse button styles */
.voludoc-nav-toggle-btn,
.voludoc-sidebar-collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 6px;
  border: 1px solid var(--border-color, var(--border-line, rgba(0, 0, 0, 0.1)));
  background: var(--bg-surface, var(--bg-primary, #ffffff));
  color: var(--text-primary, var(--text-main, #0f172a));
  cursor: pointer;
  padding: 0;
  transition: all 0.15s ease;
  flex-shrink: 0;
}

.voludoc-nav-toggle-btn:hover,
.voludoc-sidebar-collapse-btn:hover {
  background: var(--bg-subtle, var(--accent-light, rgba(0, 0, 0, 0.05)));
  border-color: var(--accent, var(--primary, #3b82f6));
  color: var(--accent, var(--primary, #3b82f6));
}

/* Universal Standard Topbar (Developer Hub Style) */
.voludoc-topbar {
  height: 56px;
  border-bottom: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, #e2e8f0))));
  background: var(--bg-surface, var(--bg-primary, var(--bg-page, #ffffff)));
  padding: 0 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 50;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.voludoc-topbar-brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  font-size: 1.05rem;
  color: var(--text-primary, var(--text-main, #0f172a));
  text-decoration: none;
}

.voludoc-brand-badge {
  background: var(--accent, var(--primary, var(--brand, #3b82f6)));
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.2rem 0.45rem;
  border-radius: 6px;
  letter-spacing: 0.05em;
}

.voludoc-topbar-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.voludoc-topbar-search {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: var(--bg-subtle, var(--bg-sidebar, rgba(125, 125, 125, 0.06)));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, #e2e8f0))));
  padding: 0.4rem 0.8rem;
  border-radius: 8px;
  font-size: 0.8125rem;
  color: var(--text-muted, var(--text-dim, #64748b));
  cursor: pointer;
  min-width: 200px;
  justify-content: space-between;
  font-family: inherit;
  transition: all 0.15s ease;
}

.voludoc-topbar-search:hover {
  border-color: var(--accent, var(--primary, var(--brand, #3b82f6)));
  color: var(--text-primary, var(--text-main, #0f172a));
}

.voludoc-kbd {
  font-size: 0.7rem;
  background: var(--code-bg, var(--bg-surface, rgba(125, 125, 125, 0.1)));
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, #e2e8f0)));
  font-family: var(--font-mono, monospace);
  color: var(--text-muted, var(--text-dim, #64748b));
}

.voludoc-theme-toggle-btn {
  background: transparent;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, transparent)));
  cursor: pointer;
  font-size: 1rem;
  width: 36px;
  height: 36px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: var(--text-primary, var(--text-main, #0f172a));
  transition: all 0.15s ease;
}

.voludoc-theme-toggle-btn:hover {
  background: var(--bg-subtle, var(--accent-light, rgba(125, 125, 125, 0.1)));
  border-color: var(--accent, var(--primary, #3b82f6));
}

/* Language Picker Dropdown */
.voludoc-lang-picker {
  position: relative;
  display: inline-block;
}

.voludoc-lang-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  background: var(--bg-subtle, var(--bg-sidebar, rgba(125, 125, 125, 0.06)));
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, #e2e8f0)));
  padding: 0.35rem 0.65rem;
  border-radius: 8px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-primary, #0f172a);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.voludoc-lang-btn:hover {
  border-color: var(--accent, #3b82f6);
  background: var(--bg-subtle, rgba(125, 125, 125, 0.12));
}

.voludoc-lang-icon {
  font-size: 0.95rem;
  line-height: 1;
}

.voludoc-lang-chevron {
  font-size: 0.7rem;
  color: var(--text-muted, #64748b);
  transition: transform 0.2s ease;
}

.voludoc-lang-picker:hover .voludoc-lang-chevron,
.voludoc-lang-picker.open .voludoc-lang-chevron {
  transform: rotate(180deg);
}

.voludoc-lang-menu {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  min-width: 140px;
  background: var(--bg-primary, var(--bg-surface, #ffffff));
  border: 1px solid var(--border-color, var(--border-line, #e2e8f0));
  border-radius: 8px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  padding: 0.35rem;
  z-index: 100;
  flex-direction: column;
  gap: 2px;
}

.voludoc-lang-picker:hover .voludoc-lang-menu,
.voludoc-lang-picker:focus-within .voludoc-lang-menu,
.voludoc-lang-picker.open .voludoc-lang-menu {
  display: flex;
}

.voludoc-lang-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.65rem;
  border-radius: 6px;
  font-size: 0.8125rem;
  color: var(--text-secondary, #334155);
  text-decoration: none;
  transition: all 0.12s ease;
}

.voludoc-lang-item:hover {
  background: var(--accent-light, rgba(59, 130, 246, 0.1));
  color: var(--accent, #3b82f6);
}

.voludoc-lang-item.active {
  font-weight: 600;
  color: var(--accent, #3b82f6);
  background: var(--accent-light, rgba(59, 130, 246, 0.08));
}

.voludoc-lang-check {
  font-size: 0.85rem;
  color: var(--accent, #3b82f6);
}

@media (max-width: 768px) {
  .voludoc-topbar {
    padding: 0 1rem;
  }
  .voludoc-topbar-search {
    min-width: auto;
  }
  .voludoc-topbar-search span:first-child {
    display: none;
  }
}

/* Mobile Top Navigation Header */
.voludoc-mobile-header {
  display: none;
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  height: 56px;
  background: var(--bg-primary, var(--bg-surface, #ffffff));
  border-bottom: 1px solid var(--border-color, var(--border-line, rgba(0, 0, 0, 0.1)));
  padding: 0 1rem;
  align-items: center;
  justify-content: space-between;
  z-index: 80;
}

.voludoc-mobile-brand {
  font-weight: 700;
  font-size: 1rem;
  color: var(--text-primary, var(--text-main, #0f172a));
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 55vw;
}

.voludoc-mobile-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* Desktop Collapsible Sidebar transitions */
@media (min-width: 769px) {
  .docs-sidebar,
  .dev-sidebar,
  .kb-sidebar,
  .ws-sidebar,
  .ms-aside,
  .api-sidebar,
  .voludoc-sidebar {
    transition: margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
  }

  body.sidebar-collapsed .docs-sidebar,
  body.sidebar-collapsed .dev-sidebar,
  body.sidebar-collapsed .kb-sidebar,
  body.sidebar-collapsed .ws-sidebar,
  body.sidebar-collapsed .ms-aside,
  body.sidebar-collapsed .api-sidebar,
  body.sidebar-collapsed .voludoc-sidebar {
    margin-left: -300px !important;
  }

  body.sidebar-collapsed .docs-main,
  body.sidebar-collapsed .dev-content,
  body.sidebar-collapsed .dev-content-area,
  body.sidebar-collapsed .kb-main,
  body.sidebar-collapsed .ws-main,
  body.sidebar-collapsed .ws-canvas,
  body.sidebar-collapsed .ms-main,
  body.sidebar-collapsed .ms-content,
  body.sidebar-collapsed .api-split,
  body.sidebar-collapsed .api-prose-col {
    max-width: 100% !important;
    width: 100% !important;
  }
}

/* Tablet & Mobile Breakpoints */
@media (max-width: 1100px) {
  .docs-toc,
  .dev-toc,
  .kb-toc,
  .api-code-col {
    display: none !important;
  }
}

@media (max-width: 768px) {
  .voludoc-mobile-header {
    display: flex !important;
  }

  body.nav-open {
    overflow: hidden !important;
  }

  /* Universal Off-Canvas Sidebar on Mobile */
  .docs-sidebar,
  .dev-sidebar,
  .kb-sidebar,
  .ws-sidebar,
  .ms-aside,
  .api-sidebar,
  .voludoc-sidebar {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    bottom: 0 !important;
    height: 100vh !important;
    width: 290px !important;
    max-width: 85vw !important;
    z-index: 100 !important;
    transform: translateX(-100%) !important;
    transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.28s ease !important;
    box-shadow: none !important;
    overflow-y: auto !important;
    background: var(--bg-sidebar, var(--bg-primary, #ffffff)) !important;
  }

  body.nav-open .docs-sidebar,
  body.nav-open .dev-sidebar,
  body.nav-open .kb-sidebar,
  body.nav-open .ws-sidebar,
  body.nav-open .ms-aside,
  body.nav-open .api-sidebar,
  body.nav-open .voludoc-sidebar {
    transform: translateX(0) !important;
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.35) !important;
  }

  /* Layout container adjusts to full width on mobile */
  .docs-layout,
  .dev-layout,
  .kb-layout,
  .ws-container,
  .ms-wrap,
  .api-layout {
    flex-direction: column !important;
    display: block !important;
  }

  .docs-main,
  .dev-content,
  .dev-content-area,
  .kb-main,
  .ws-main,
  .ws-canvas,
  .ms-main,
  .ms-content,
  .api-split,
  .api-prose-col {
    max-width: 100% !important;
    width: 100% !important;
    padding: 1.5rem 1.25rem !important;
  }
}

${getSyntaxHighlightStyles()}
`;
}
function getSyntaxHighlightStyles() {
  return `
/* Built-in Zero-Dependency Syntax Highlighting */
.hl-com  { color: #57606a; font-style: italic; }
.hl-kw   { color: #cf222e; font-weight: 500; }
.hl-str  { color: #0a3069; }
.hl-num  { color: #0550ae; }
.hl-fn   { color: #6639ba; }
.hl-type { color: #953800; }
.hl-prop { color: #0550ae; }
.hl-tag  { color: #116329; }
.hl-attr { color: #0550ae; }

[data-theme="dark"] .hl-com,
.api-code-col .hl-com,
.api-code-panel .hl-com  { color: #8b949e; }
[data-theme="dark"] .hl-kw,
.api-code-col .hl-kw,
.api-code-panel .hl-kw   { color: #ff7b72; }
[data-theme="dark"] .hl-str,
.api-code-col .hl-str,
.api-code-panel .hl-str  { color: #a5d6ff; }
[data-theme="dark"] .hl-num,
.api-code-col .hl-num,
.api-code-panel .hl-num  { color: #79c0ff; }
[data-theme="dark"] .hl-fn,
.api-code-col .hl-fn,
.api-code-panel .hl-fn   { color: #d2a8ff; }
[data-theme="dark"] .hl-type,
.api-code-col .hl-type,
.api-code-panel .hl-type { color: #ffa657; }
[data-theme="dark"] .hl-prop,
.api-code-col .hl-prop,
.api-code-panel .hl-prop { color: #79c0ff; }
[data-theme="dark"] .hl-tag,
.api-code-col .hl-tag,
.api-code-panel .hl-tag  { color: #7ee787; }
[data-theme="dark"] .hl-attr,
.api-code-col .hl-attr,
.api-code-panel .hl-attr { color: #79c0ff; }
`;
}
function getPaginationStyles() {
  return `
/* === Document Footer Pagination (Previous / Next Cards) === */
.page-pagination {
  margin-top: 3.5rem;
  padding-top: 1.75rem;
  border-top: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, rgba(148, 163, 184, 0.28))))));
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  align-items: stretch;
}

.pagination-spacer {
  display: block;
}

.page-pagination .pagination-link {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.35rem;
  min-height: 4.5rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  border-radius: var(--radius, var(--volu-radius, 10px));
  background: var(--bg-surface, var(--bg-card, var(--bg-content, var(--bg-subtle, var(--surface, var(--bg-aside, var(--bg-sidebar, var(--volu-surface, #ffffff))))))));
  text-decoration: none !important;
  color: inherit;
  transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
}

.page-pagination .pagination-link:hover {
  border-color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
  background: color-mix(
    in srgb,
    var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb))))) 4%,
    var(--bg-surface, var(--bg-card, var(--bg-content, var(--bg-subtle, var(--surface, var(--bg-aside, var(--bg-sidebar, var(--volu-surface, #ffffff))))))))
  );
  box-shadow: 0 6px 18px -6px rgba(15, 23, 42, 0.1);
  transform: translateY(-1px);
}

[data-theme="dark"] .page-pagination .pagination-link:hover {
  background: color-mix(
    in srgb,
    var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #60a5fa))))) 8%,
    var(--bg-surface, var(--bg-card, var(--bg-content, var(--bg-subtle, var(--surface, var(--bg-aside, var(--bg-sidebar, var(--volu-surface, #161b22))))))))
  );
  box-shadow: 0 8px 24px -6px rgba(0, 0, 0, 0.45);
}

.page-pagination .pagination-link:focus-visible {
  outline: 2px solid var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
  outline-offset: 2px;
}

.page-pagination .pagination-prev {
  align-items: flex-start;
  text-align: left;
}

.page-pagination .pagination-next {
  align-items: flex-end;
  text-align: right;
}

.page-pagination .pagination-sub {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  line-height: 1.2;
  color: var(--text-muted, var(--text-dim, var(--text-secondary, var(--volu-text-muted, #64748b))));
  transition: color 0.18s ease;
}

.page-pagination .pagination-link:hover .pagination-sub {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}

.page-pagination .pagination-arrow {
  flex-shrink: 0;
  transition: transform 0.18s ease;
}

.page-pagination .pagination-prev:hover .pagination-arrow-prev {
  transform: translateX(-3px);
}

.page-pagination .pagination-next:hover .pagination-arrow-next {
  transform: translateX(3px);
}

.page-pagination .pagination-title {
  font-size: 0.96rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  word-break: break-word;
  transition: color 0.18s ease;
}

.page-pagination .pagination-link:hover .pagination-title {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}

[dir="rtl"] .page-pagination .pagination-arrow {
  transform: scaleX(-1);
}

[dir="rtl"] .page-pagination .pagination-prev:hover .pagination-arrow-prev {
  transform: scaleX(-1) translateX(-3px);
}

[dir="rtl"] .page-pagination .pagination-next:hover .pagination-arrow-next {
  transform: scaleX(-1) translateX(3px);
}

@media (max-width: 640px) {
  .page-pagination {
    grid-template-columns: 1fr;
    gap: 0.75rem;
    margin-top: 2.5rem;
    padding-top: 1.25rem;
  }

  .pagination-spacer {
    display: none;
  }

  .page-pagination .pagination-link {
    padding: 0.875rem 1rem;
    min-height: 4rem;
  }
}
`;
}
function getCodeTabsAndMathStyles() {
  return `
/* === Code Block Tabs (:::tabs) & KaTeX Math === */
.voludoc-code-tabs {
  margin: 1.5rem 0;
  border: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  border-radius: var(--radius, var(--volu-radius, 10px));
  overflow: hidden;
  background: var(--code-bg, var(--volu-code-bg, #f1f5f9));
}
.voludoc-code-tabs-bar {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.35rem 0.65rem 0;
  background: var(--bg-subtle, var(--bg-sidebar, var(--bg-aside, var(--sidebar-bg, var(--volu-surface-subtle, rgba(0, 0, 0, 0.03))))));
  border-bottom: 1px solid var(--border-color, var(--border-line, var(--border-subtle, var(--line-dim, var(--volu-border, #e2e8f0)))));
  overflow-x: auto;
}
.voludoc-code-tab {
  appearance: none;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #64748b)));
  font-family: var(--font-mono, var(--font-code, var(--volu-font-mono, monospace)));
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.45rem 0.8rem;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.voludoc-code-tab:hover {
  color: var(--text-primary, var(--text-main, var(--volu-text, inherit)));
}
.voludoc-code-tab.active {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
  border-bottom-color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}
.voludoc-code-tab-panel[hidden] {
  display: none;
}
.voludoc-code-tab-panel pre {
  margin: 0 !important;
  border: none !important;
  border-radius: 0 !important;
}
.voludoc-math-block {
  margin: 1.5rem 0;
  padding: 0.75rem 1rem;
  overflow-x: auto;
  text-align: center;
}
.voludoc-math-inline {
  white-space: nowrap;
}
`;
}
function getBreadcrumbsStyles() {
  return `
/* === Breadcrumbs Navigation === */
.breadcrumbs {
  margin-bottom: 1.25rem;
}
.breadcrumbs ol {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #64748b)));
}
.breadcrumbs li {
  display: inline-flex;
  align-items: center;
  margin: 0;
}
.breadcrumbs a {
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #64748b)));
  text-decoration: none;
  transition: color 0.15s ease;
}
.breadcrumbs a:hover {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}
.breadcrumbs li[aria-current="page"] {
  color: var(--text-primary, var(--text-main, var(--volu-text, #0f172a)));
  font-weight: 500;
}
.crumb-separator {
  display: inline-flex;
  align-items: center;
  opacity: 0.5;
}
`;
}
function getReadingEnhancementsStyles() {
  return `
/* === Heading Copy-Link Anchors === */
.voludoc-heading-anchor {
  display: inline-flex;
  align-items: center;
  margin-left: 0.45rem;
  color: var(--text-muted, var(--text-dim, var(--volu-text-muted, #94a3b8)));
  text-decoration: none !important;
  font-weight: 500;
  opacity: 0;
  transition: opacity 0.15s ease, color 0.15s ease;
  vertical-align: middle;
  position: relative;
}
h2:hover .voludoc-heading-anchor,
h3:hover .voludoc-heading-anchor,
h4:hover .voludoc-heading-anchor,
.voludoc-heading-anchor:focus-visible,
.voludoc-heading-anchor[data-copied="true"] {
  opacity: 1;
}
.voludoc-heading-anchor:hover {
  color: var(--accent, var(--primary, var(--brand, var(--tint, var(--volu-accent, #2563eb)))));
}
.voludoc-heading-anchor[data-copied="true"]::after {
  content: "Copied";
  position: absolute;
  left: calc(100% + 0.35rem);
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.68rem;
  font-weight: 600;
  font-family: var(--font-sans, var(--volu-font-sans, system-ui, sans-serif));
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  background: var(--text-primary, var(--text-main, #0f172a));
  color: var(--bg-primary, var(--bg-page, #ffffff));
  white-space: nowrap;
  pointer-events: none;
}

/* === Click-to-Zoom Image Lightbox === */
article img:not([data-no-zoom]),
.prose img:not([data-no-zoom]) {
  cursor: zoom-in;
}
.voludoc-lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.88);
  backdrop-filter: blur(6px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  cursor: zoom-out;
  animation: vdFadeIn 0.16s ease-out;
}
.voludoc-lightbox-overlay[hidden] {
  display: none;
}
.voludoc-lightbox-img {
  max-width: min(92vw, 1280px);
  max-height: 84vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  cursor: default;
}
.voludoc-lightbox-caption {
  margin-top: 0.75rem;
  color: #e2e8f0;
  font-size: 0.875rem;
  text-align: center;
  max-width: 70ch;
}
.voludoc-lightbox-close {
  position: fixed;
  top: 1.25rem;
  right: 1.25rem;
  width: 40px;
  height: 40px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(15, 23, 42, 0.7);
  color: #f8fafc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease;
}
.voludoc-lightbox-close:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* === Clean Print / Save-as-PDF Stylesheet === */
@media print {
  .voludoc-topbar,
  .voludoc-mobile-header,
  .voludoc-nav-backdrop,
  .voludoc-search-overlay,
  .voludoc-lightbox-overlay,
  .docs-sidebar,
  .kb-sidebar,
  .dev-sidebar,
  .ws-sidebar,
  .ms-aside,
  .api-sidebar,
  .portfolio-sidebar,
  .voludoc-sidebar,
  .docs-toc,
  .kb-toc,
  .dev-toc,
  .page-pagination,
  .code-copy-btn,
  .voludoc-heading-anchor,
  .site-header,
  .site-footer {
    display: none !important;
  }
  body {
    background: #ffffff !important;
    color: #0f172a !important;
    font-size: 11pt;
  }
  .docs-layout,
  .kb-layout,
  .dev-layout,
  .ws-container,
  .ms-wrap,
  .api-layout,
  .portfolio-layout {
    display: block !important;
    max-width: 100% !important;
  }
  .docs-main,
  .kb-main,
  .kb-content-wrapper,
  .dev-content,
  .ws-canvas,
  .ws-sheet,
  .ms-main,
  .api-prose-col,
  .site-container {
    max-width: 100% !important;
    width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
    box-shadow: none !important;
    border: none !important;
  }
  pre, blockquote, table, figure, .callout {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  a[href^="http"]::after {
    content: " (" attr(href) ")";
    font-size: 0.8em;
    color: #475569;
  }
}
`;
}

// src/generator/themes/base/scripts.ts
function getBaseClientBundle(options = {}) {
  const scripts = [];
  if (options.enableThemeToggle !== false) {
    scripts.push(getThemeToggleScript(options.themeStorageKey));
  }
  if (options.enableResponsiveNav !== false) {
    scripts.push(getResponsiveNavigationScript());
  }
  if (options.enableCodeCopy !== false) {
    scripts.push(getCodeCopyScript(options.dict));
    scripts.push(getCodeTabsScript());
  }
  if (options.enableSearch !== false) {
    scripts.push(getSearchScript(options.baseUrl || "", options.searchIndex, options.searchIndexUrl, options.dict));
  }
  if (options.enableMermaid !== false) {
    scripts.push(getMermaidScript());
  }
  if (options.enableTocScrollSpy !== false) {
    scripts.push(getTocScrollSpyScript());
  }
  if (options.enableHeadingAnchors !== false) {
    scripts.push(getHeadingAnchorsScript());
  }
  if (options.enableImageLightbox !== false) {
    scripts.push(getImageLightboxScript());
  }
  return `
(function() {
  'use strict';
${scripts.join("\n\n")}
})();
`;
}
function getCodeCopyScript(dict) {
  const copyLabel = dict?.copy || "Copy";
  const copiedLabel = dict?.copied || "Copied!";
  return `
  // --- Code Copy Buttons ---
  function initCodeCopyButtons() {
    document.querySelectorAll('pre').forEach(function(pre) {
      if (pre.querySelector('.code-copy-btn')) return;
      var btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.setAttribute('aria-label', '${copyLabel}');
      btn.innerHTML = '<span>${copyLabel}</span>';
      
      btn.addEventListener('click', function() {
        var code = pre.querySelector('code');
        var text = code ? code.innerText : pre.innerText;
        navigator.clipboard.writeText(text).then(function() {
          btn.classList.add('copied');
          btn.innerHTML = '<span>${copiedLabel}</span>';
          setTimeout(function() {
            btn.classList.remove('copied');
            btn.innerHTML = '<span>${copyLabel}</span>';
          }, 2000);
        }).catch(function(err) {
          console.error('Failed to copy code: ', err);
        });
      });
      
      pre.style.position = 'relative';
      pre.appendChild(btn);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCodeCopyButtons);
  } else {
    initCodeCopyButtons();
  }
`;
}
function getCodeTabsScript() {
  return `
  // --- Code Block Tabs ---
  function initCodeTabs() {
    var groups = document.querySelectorAll('[data-code-tabs]');
    if (!groups.length) return;

    function activateTab(group, index) {
      var tabs = group.querySelectorAll('[role="tab"]');
      var panels = group.querySelectorAll('[role="tabpanel"]');
      tabs.forEach(function(tab, i) {
        var active = i === index;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panels.forEach(function(panel, i) {
        var active = i === index;
        panel.classList.toggle('active', active);
        if (active) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', '');
        }
      });
    }

    groups.forEach(function(group) {
      var tabs = group.querySelectorAll('[role="tab"]');
      tabs.forEach(function(tab, idx) {
        tab.addEventListener('click', function() {
          activateTab(group, idx);
          var label = tab.getAttribute('data-tab-label');
          if (label) {
            groups.forEach(function(otherGroup) {
              if (otherGroup === group) return;
              var otherTabs = otherGroup.querySelectorAll('[role="tab"]');
              otherTabs.forEach(function(ot, oIdx) {
                if (ot.getAttribute('data-tab-label') === label) {
                  activateTab(otherGroup, oIdx);
                }
              });
            });
          }
        });
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCodeTabs);
  } else {
    initCodeTabs();
  }
`;
}
function getThemeToggleScript(storageKey = "voludoc_theme") {
  return `
  // --- Theme Toggle ---
  function initThemeToggle() {
    var STORAGE_KEY = '${storageKey}';
    var toggleButtons = document.querySelectorAll('[data-theme-toggle], #theme-toggle-btn, .voludoc-theme-toggle-btn, .theme-btn, [data-toggle-theme]');
    
    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      if (document.body) document.body.setAttribute('data-theme', theme);
      try { localStorage.setItem(STORAGE_KEY, theme); } catch(e) {}
      
      var sunSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
      var moonSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>';

      toggleButtons.forEach(function(btn) {
        var isDark = theme === 'dark';
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        var icon = btn.querySelector('.theme-toggle-icon');
        if (icon) {
          icon.innerHTML = isDark ? sunSvg : moonSvg;
        } else {
          btn.innerHTML = '<span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">' + (isDark ? sunSvg : moonSvg) + '</span>';
        }
      });

      // Dispatch custom event for embeddable elements (e.g. mermaid, charts)
      try {
        window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: theme } }));
      } catch(e) {}
    }

    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch(e) {}
    if (!saved) {
      saved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    applyTheme(saved);

    toggleButtons.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        var current = document.documentElement.getAttribute('data-theme') || 'light';
        var next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      });
    });

    // System theme change listener
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
        var userSet = null;
        try { userSet = localStorage.getItem(STORAGE_KEY); } catch(err) {}
        if (!userSet) {
          applyTheme(e.matches ? 'dark' : 'light');
        }
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThemeToggle);
  } else {
    initThemeToggle();
  }
`;
}
function getSearchScript(baseUrl = "", searchIndexData, searchIndexUrl, dict) {
  const serializedIndex = searchIndexData && searchIndexData.length > 0 ? JSON.stringify(
    searchIndexData.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      heading: r.heading,
      anchor: r.anchor,
      content: r.content,
      category: r.category,
      section: r.section,
      tags: r.tags,
      tokens: r.tokens,
      kind: r.kind
    }))
  ) : "null";
  return `
  // --- Interactive Full-Text Search Engine ---
  function initSearch() {
    var searchOverlay = document.querySelector('.voludoc-search-overlay');
    var searchInput = document.querySelector('.voludoc-search-input');
    var searchResults = document.querySelector('.voludoc-search-results');
    var searchTriggers = document.querySelectorAll('[data-search-trigger], #search-open-btn, .search-btn, .voludoc-topbar-search, .voludoc-search-btn, [data-open-search]');
    var embeddedIndex = ${serializedIndex};
    var searchIndex = (embeddedIndex && embeddedIndex.length > 0)
      ? embeddedIndex
      : (typeof window !== 'undefined' && (window.__VOLUDOC_SEARCH_INDEX__ || window.__SEARCH_INDEX__)) || null;
    var selectedIndex = -1;
    var isFetchingIndex = false;

    function openSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.add('active');
      document.body.classList.add('search-modal-open');
      loadIndex();
      if (searchInput) {
        searchInput.value = '';
        setTimeout(function() { searchInput.focus(); }, 50);
      }
      renderResults([], '');
    }

    function closeSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.remove('active');
      document.body.classList.remove('search-modal-open');
      selectedIndex = -1;
    }

    function loadIndex() {
      if (searchIndex && searchIndex.length > 0) return;
      if (typeof window !== 'undefined' && window.__VOLUDOC_SEARCH_INDEX__ && window.__VOLUDOC_SEARCH_INDEX__.length > 0) {
        searchIndex = window.__VOLUDOC_SEARCH_INDEX__;
        return;
      }
      if (isFetchingIndex) return;
      isFetchingIndex = true;
      var cleanBase = '${baseUrl}'.replace(/\\/+$/, '');
      var defaultUrl = (cleanBase ? cleanBase : '') + '/search-index.json';
      var searchUrl = '${searchIndexUrl || ""}' || defaultUrl;
      fetch(searchUrl)
        .then(function(res) {
          if (!res.ok) throw new Error('Status ' + res.status);
          return res.json();
        })
        .then(function(data) {
          searchIndex = data;
          isFetchingIndex = false;
          if (searchInput && searchInput.value.trim()) {
            performSearch(searchInput.value);
          }
        })
        .catch(function(err) {
          // If custom locale search-index fails, fallback to root search-index.json
          if (searchUrl !== defaultUrl) {
            fetch(defaultUrl)
              .then(function(r) { return r.json(); })
              .then(function(d) {
                searchIndex = d;
                isFetchingIndex = false;
                if (searchInput && searchInput.value.trim()) {
                  performSearch(searchInput.value);
                }
              })
              .catch(function() { isFetchingIndex = false; });
          } else {
            isFetchingIndex = false;
            console.warn('Could not load search index asynchronously', err);
          }
        });
    }

    function escapeHtml(str) {
      return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function escapeRegExp(str) {
      return (str || '')
        .split('')
        .map(function(c) {
          return '.*+?^$|()[]{}'.indexOf(c) !== -1 ? '\\\\' + c : c;
        })
        .join('');
    }

    function highlight(text, words) {
      if (!text) return '';
      var escaped = escapeHtml(text);
      if (!words || words.length === 0) return escaped;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (!w || w.length < 2) continue;
        var reg = new RegExp('(' + escapeRegExp(escapeHtml(w)) + ')', 'gi');
        escaped = escaped.replace(reg, '<mark style="background: rgba(234, 179, 8, 0.35); color: inherit; border-radius: 2px; padding: 0 2px;">$1</mark>');
      }
      return escaped;
    }

    function renderResults(items, query, words) {
      if (!searchResults) return;
      var cleanQuery = (query || '').trim();
      var emptyPlaceholder = '${dict?.searchPlaceholder ? dict.searchPlaceholder.replace(/'/g, "\\'") : "Type a keyword to search documentation, guides, and API endpoints..."}';
      var noResultsLabel = '${dict?.noResults ? dict.noResults.replace(/'/g, "\\'") : "No results found"}';
      if (!cleanQuery) {
        searchResults.innerHTML = '<div style="padding: 2.25rem 1rem; text-align: center; color: var(--text-muted, #94a3b8); font-size: 0.875rem;">' + escapeHtml(emptyPlaceholder) + '</div>';
        return;
      }

      if (items.length === 0) {
        searchResults.innerHTML = '<div style="padding: 2.25rem 1rem; text-align: center; color: var(--text-muted, #94a3b8); font-size: 0.875rem;">' + escapeHtml(noResultsLabel) + ' for "<strong>' + escapeHtml(cleanQuery) + '</strong>"</div>';
        return;
      }

      var html = '';
      var cleanBase = '${baseUrl}'.replace(/\\/+$/, '');
      var isCleanUrls = typeof document !== 'undefined' && Boolean(document.querySelector('meta[name="voludoc-clean-urls"]'));
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var isSel = i === selectedIndex ? ' selected' : '';
        var slug = (item.slug || '').replace(/^\\/+|\\/+$/g, '');
        var baseFile;
        if (isCleanUrls) {
          var stripped = slug.replace(/\\.html$/, '');
          baseFile = stripped === 'index' || stripped === '' ? '' : stripped + '/';
        } else {
          baseFile = slug === 'index' || slug === '' ? 'index.html' : slug + (slug.endsWith('.html') ? '' : '.html');
        }
        var anchor = item.anchor ? '#' + item.anchor : (item.id && item.id.indexOf('#') !== -1 ? '#' + item.id.split('#')[1] : '');
        var href = (cleanBase ? cleanBase : '') + '/' + baseFile + anchor;

        var titleHtml = highlight(item.title || 'Untitled', words);
        var headingHtml = item.heading
          ? ' <span style="color: var(--text-muted, #94a3b8); font-weight: normal; margin: 0 0.35rem;">\u203A</span> <span style="color: var(--accent, #3b82f6); font-weight: 600;">' + highlight(item.heading, words) + '</span>'
          : '';

        var badgeText = item.section || item.category || (item.kind === 'post' ? 'Post' : '');
        var badgeHtml = badgeText
          ? '<span style="font-size: 0.65rem; text-transform: uppercase; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: var(--bg-subtle, rgba(148, 163, 184, 0.15)); color: var(--text-muted, #64748b); margin-left: auto; border: 1px solid var(--border-color, rgba(148, 163, 184, 0.2)); flex-shrink: 0;">' + escapeHtml(badgeText) + '</span>'
          : '';

        var rawSnippet = item.content || item.description || '';
        if (rawSnippet.length > 180) {
          rawSnippet = rawSnippet.substring(0, 180) + '...';
        }
        var snippetHtml = rawSnippet ? highlight(rawSnippet, words) : '';

        html += '<a href="' + href + '" class="voludoc-search-item' + isSel + '" data-index="' + i + '" style="cursor: pointer;">'
          + '<div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">'
          + '<div class="voludoc-search-title" style="margin-bottom: 0; font-size: 0.925rem;">' + titleHtml + headingHtml + '</div>'
          + badgeHtml
          + '</div>'
          + (snippetHtml ? '<div class="voludoc-search-snippet" style="margin-top: 0.3rem; font-size: 0.8125rem; line-height: 1.45;">' + snippetHtml + '</div>' : '')
          + '</a>';
      }
      searchResults.innerHTML = html;
    }

    function performSearch(query) {
      if (!query || !query.trim()) {
        renderResults([], '', []);
        return;
      }

      var q = query.toLowerCase().trim();
      var words = q.split(/\\s+/).filter(function(w) { return w.length > 0; });
      if (words.length === 0) {
        renderResults([], '', []);
        return;
      }

      var pool = searchIndex || (typeof window !== 'undefined' && (window.__VOLUDOC_SEARCH_INDEX__ || window.__SEARCH_INDEX__)) || [];
      if (!pool || pool.length === 0) {
        loadIndex();
        renderResults([], query, words);
        return;
      }

      var scored = [];

      for (var i = 0; i < pool.length; i++) {
        var doc = pool[i];
        var title = (doc.title || '').toLowerCase();
        var heading = (doc.heading || '').toLowerCase();
        var content = (doc.content || '').toLowerCase();
        var category = (doc.category || '').toLowerCase();
        var section = (doc.section || '').toLowerCase();
        var slug = (doc.slug || '').toLowerCase();
        var tags = Array.isArray(doc.tags) ? doc.tags.map(function(t) { return t.toLowerCase(); }) : [];
        var tokens = Array.isArray(doc.tokens) ? doc.tokens.map(function(tk) { return String(tk).toLowerCase(); }) : [];

        var score = 0;

        // Exact match boosts
        if (title === q) {
          score += 200;
        } else if (title.indexOf(q) === 0) {
          score += 120;
        } else if (title.indexOf(q) !== -1) {
          score += 80;
        }

        if (heading) {
          if (heading === q) {
            score += 150;
          } else if (heading.indexOf(q) === 0) {
            score += 90;
          } else if (heading.indexOf(q) !== -1) {
            score += 60;
          }
        }

        for (var t = 0; t < tags.length; t++) {
          if (tags[t] === q) {
            score += 90;
          } else if (tags[t].indexOf(q) !== -1) {
            score += 40;
          }
        }

        if (section && section.indexOf(q) !== -1) score += 30;
        if (category && category.indexOf(q) !== -1) score += 30;
        if (slug && slug.indexOf(q) !== -1) score += 25;
        if (content && content.indexOf(q) !== -1) score += 20;

        // Multi-word scoring
        var matchedWords = 0;
        for (var w = 0; w < words.length; w++) {
          var word = words[w];
          var inTitle = title.indexOf(word) !== -1;
          var inHeading = heading.indexOf(word) !== -1;
          var inTags = tags.some(function(tg) { return tg.indexOf(word) !== -1; });
          var inTokens = tokens.some(function(tk) { return tk.indexOf(word) !== -1; });
          var inContent = content.indexOf(word) !== -1;

          if (inTitle) { score += 30; matchedWords++; }
          else if (inHeading) { score += 25; matchedWords++; }
          else if (inTags) { score += 20; matchedWords++; }
          else if (inTokens) { score += 15; matchedWords++; }
          else if (inContent) { score += 8; matchedWords++; }
        }

        if (score > 0 && (matchedWords === words.length || score >= 20 || words.length === 1)) {
          scored.push({
            doc: doc,
            score: score
          });
        }
      }

      scored.sort(function(a, b) { return b.score - a.score; });
      var matches = scored.slice(0, 15).map(function(s) { return s.doc; });
      selectedIndex = matches.length > 0 ? 0 : -1;
      renderResults(matches, query, words);
    }

    // Keyboard Shortcuts (Cmd+K / Ctrl+K and '/' key when not in inputs)
    document.addEventListener('keydown', function(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (searchOverlay && searchOverlay.classList.contains('active')) {
          closeSearch();
        } else {
          openSearch();
        }
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) {
        if (!searchOverlay || !searchOverlay.classList.contains('active')) {
          e.preventDefault();
          openSearch();
        }
      }
      if (e.key === 'Escape' && searchOverlay && searchOverlay.classList.contains('active')) {
        closeSearch();
      }
    });

    if (searchInput) {
      searchInput.addEventListener('input', function() {
        performSearch(searchInput.value);
      });
      searchInput.addEventListener('keydown', function(e) {
        var items = searchResults ? searchResults.querySelectorAll('.voludoc-search-item') : [];
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (items.length > 0) {
            selectedIndex = (selectedIndex + 1) % items.length;
            updateSelection(items);
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (items.length > 0) {
            selectedIndex = (selectedIndex - 1 + items.length) % items.length;
            updateSelection(items);
          }
        } else if (e.key === 'Enter') {
          if (selectedIndex >= 0 && items[selectedIndex]) {
            e.preventDefault();
            items[selectedIndex].click();
          }
        }
      });
    }

    function updateSelection(items) {
      items.forEach(function(el, idx) {
        if (idx === selectedIndex) {
          el.classList.add('selected');
          el.scrollIntoView({ block: 'nearest' });
        } else {
          el.classList.remove('selected');
        }
      });
    }

    if (searchOverlay) {
      searchOverlay.addEventListener('click', function(e) {
        if (e.target === searchOverlay) closeSearch();
      });
    }

    searchTriggers.forEach(function(trigger) {
      trigger.addEventListener('click', function(e) {
        e.preventDefault();
        openSearch();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSearch);
  } else {
    initSearch();
  }
`;
}
function getMermaidScript() {
  return `
  // --- Mermaid Diagrams ---
  function initMermaid() {
    var mermaidElements = document.querySelectorAll('.mermaid');
    if (mermaidElements.length === 0) return;
    
    if (typeof window.mermaid !== 'undefined') {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      window.mermaid.initialize({
        startOnLoad: true,
        theme: isDark ? 'dark' : 'default',
        securityLevel: 'loose'
      });
      window.mermaid.run();
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMermaid);
  } else {
    initMermaid();
  }
`;
}
function getTocScrollSpyScript() {
  return `
  // --- TOC ScrollSpy ---
  function initTocScrollSpy() {
    var tocLinks = document.querySelectorAll('.toc-link, [data-toc-link]');
    if (tocLinks.length === 0) return;
    
    var headings = [];
    tocLinks.forEach(function(link) {
      var href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        var el = document.getElementById(href.slice(1));
        if (el) headings.push({ link: link, heading: el });
      }
    });

    if (headings.length === 0) return;

    function onScroll() {
      var top = window.scrollY + 100;
      var current = headings[0];
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].heading.offsetTop <= top) {
          current = headings[i];
        }
      }
      tocLinks.forEach(function(l) { l.classList.remove('active'); });
      if (current) current.link.classList.add('active');
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTocScrollSpy);
  } else {
    initTocScrollSpy();
  }
`;
}
function getResponsiveNavigationScript(storageKey = "voludoc_sidebar_collapsed") {
  return `
  // --- Responsive Navigation & Collapsible Sidebar ---
  function initResponsiveNav() {
    var STORAGE_KEY = '${storageKey}';
    var backdrop = document.querySelector('.voludoc-nav-backdrop');
    var navToggles = document.querySelectorAll('[data-nav-toggle], [data-mobile-menu-toggle], .voludoc-nav-toggle-btn');
    var collapseToggles = document.querySelectorAll('[data-sidebar-collapse], [data-sidebar-toggle], .voludoc-sidebar-collapse-btn');

    // Restore desktop collapsed state
    try {
      if (window.innerWidth > 768 && localStorage.getItem(STORAGE_KEY) === 'true') {
        document.body.classList.add('sidebar-collapsed');
      }
    } catch(e) {}

    function closeMobileNav() {
      document.body.classList.remove('nav-open');
    }

    function toggleMobileNav() {
      document.body.classList.toggle('nav-open');
    }

    function toggleDesktopCollapse() {
      var isCollapsed = document.body.classList.toggle('sidebar-collapsed');
      try {
        localStorage.setItem(STORAGE_KEY, isCollapsed ? 'true' : 'false');
      } catch(e) {}
    }

    // Toggle button listeners
    navToggles.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (window.innerWidth <= 768) {
          toggleMobileNav();
        } else {
          toggleDesktopCollapse();
        }
      });
    });

    collapseToggles.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (window.innerWidth <= 768) {
          toggleMobileNav();
        } else {
          toggleDesktopCollapse();
        }
      });
    });

    // Backdrop click to close drawer
    if (backdrop) {
      backdrop.addEventListener('click', closeMobileNav);
    }

    // Escape key closes mobile nav, Ctrl+B / Cmd+B toggles sidebar
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        closeMobileNav();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        if (window.innerWidth <= 768) {
          toggleMobileNav();
        } else {
          toggleDesktopCollapse();
        }
      }
    });

    // Search and Theme Toggle triggers delegation
    document.querySelectorAll('[data-search-trigger]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (typeof window.openSearchModal === 'function') {
          window.openSearchModal();
        }
      });
    });

    document.querySelectorAll('[data-theme-toggle]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        var current = document.documentElement.getAttribute('data-theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        var next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try {
          localStorage.setItem('voludoc_theme', next);
        } catch(err) {}
      });
    });

    // Language Picker Dropdown Toggle
    document.querySelectorAll('[data-lang-picker]').forEach(function(picker) {
      var btn = picker.querySelector('.voludoc-lang-btn');
      if (!btn) return;
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        var isOpen = picker.classList.contains('open');
        document.querySelectorAll('[data-lang-picker].open').forEach(function(p) {
          if (p !== picker) {
            p.classList.remove('open');
            var b = p.querySelector('.voludoc-lang-btn');
            if (b) b.setAttribute('aria-expanded', 'false');
          }
        });
        picker.classList.toggle('open');
        btn.setAttribute('aria-expanded', (!isOpen).toString());
      });
    });

    document.addEventListener('click', function(e) {
      if (!e.target.closest('[data-lang-picker]')) {
        document.querySelectorAll('[data-lang-picker].open').forEach(function(p) {
          p.classList.remove('open');
          var b = p.querySelector('.voludoc-lang-btn');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
      }
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('[data-lang-picker].open').forEach(function(p) {
          p.classList.remove('open');
          var b = p.querySelector('.voludoc-lang-btn');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
      }
    });

    // Auto-close mobile drawer when an internal navigation link is tapped
    var sidebars = document.querySelectorAll('.docs-sidebar, .dev-sidebar, .kb-sidebar, .ws-sidebar, .ms-aside, .api-sidebar, .voludoc-sidebar, .sidebar, aside');
    sidebars.forEach(function(sb) {
      sb.addEventListener('click', function(e) {
        var link = e.target.closest('a');
        if (link && window.innerWidth <= 768) {
          closeMobileNav();
        }
      });
    });

    // Auto-expand parent folders for active navigation item
    var activeLink = document.querySelector('.nav-link.active, .nav-tree-link.active, .kb-nav-item.active, .dev-sidebar-item.active, .dev-nav-item.active, .ws-item.active, .ms-link.active, .api-nav-link.active');
    if (activeLink) {
      var parent = activeLink.parentElement;
      while (parent && parent !== document.body) {
        if (parent.tagName === 'DETAILS') {
          parent.open = true;
        }
        parent = parent.parentElement;
      }
      // Auto-scroll active item into view inside sidebar
      try {
        activeLink.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch(e) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResponsiveNav);
  } else {
    initResponsiveNav();
  }
`;
}
function getHeadingAnchorsScript() {
  return `
  // --- Heading Copy-Link Anchors ---
  function initHeadingAnchors() {
    var headings = document.querySelectorAll('article h2[id], article h3[id], article h4[id], .prose h2[id], .prose h3[id], .prose h4[id]');
    headings.forEach(function(h) {
      if (h.querySelector('.voludoc-heading-anchor')) return;
      var id = h.getAttribute('id');
      if (!id) return;
      var link = document.createElement('a');
      link.className = 'voludoc-heading-anchor';
      link.href = '#' + id;
      link.setAttribute('aria-label', 'Copy link to section: ' + (h.textContent || id).trim());
      link.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
      link.addEventListener('click', function(e) {
        e.preventDefault();
        try {
          history.replaceState(null, '', '#' + id);
        } catch(err) {}
        var fullUrl = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(fullUrl).then(function() {
            link.setAttribute('data-copied', 'true');
            setTimeout(function() { link.removeAttribute('data-copied'); }, 1600);
          }).catch(function() {});
        }
      });
      h.appendChild(link);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeadingAnchors);
  } else {
    initHeadingAnchors();
  }
`;
}
function getImageLightboxScript() {
  return `
  // --- Image Lightbox ---
  function initImageLightbox() {
    var images = document.querySelectorAll('article img:not([data-no-zoom]), .prose img:not([data-no-zoom])');
    if (!images.length) return;

    var overlay = null;
    var overlayImg = null;
    var overlayCap = null;

    function ensureOverlay() {
      if (overlay) return;
      overlay = document.createElement('div');
      overlay.className = 'voludoc-lightbox-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('hidden', '');

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'voludoc-lightbox-close';
      closeBtn.setAttribute('aria-label', 'Close image preview');
      closeBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

      overlayImg = document.createElement('img');
      overlayImg.className = 'voludoc-lightbox-img';
      overlayImg.setAttribute('data-no-zoom', 'true');

      overlayCap = document.createElement('div');
      overlayCap.className = 'voludoc-lightbox-caption';

      overlay.appendChild(closeBtn);
      overlay.appendChild(overlayImg);
      overlay.appendChild(overlayCap);
      document.body.appendChild(overlay);

      function close() {
        if (!overlay) return;
        overlay.setAttribute('hidden', '');
      }

      closeBtn.addEventListener('click', function(e) { e.stopPropagation(); close(); });
      overlay.addEventListener('click', function(e) {
        if (e.target === overlay) close();
      });
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && overlay && !overlay.hasAttribute('hidden')) close();
      });
    }

    images.forEach(function(img) {
      if (img.closest('a')) return;
      img.addEventListener('click', function() {
        ensureOverlay();
        if (!overlay || !overlayImg || !overlayCap) return;
        overlayImg.src = img.currentSrc || img.src;
        overlayImg.alt = img.alt || '';
        overlayCap.textContent = img.alt || '';
        overlayCap.style.display = img.alt ? 'block' : 'none';
        overlay.removeAttribute('hidden');
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImageLightbox);
  } else {
    initImageLightbox();
  }
`;
}

// src/generator/themes/base/html.ts
function escapeHtml3(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function renderHead(ctx, options = {}) {
  const pageTitle = ctx.currentPage.title || ctx.siteTitle;
  const fullTitle = options.titleSuffix ? `${escapeHtml3(pageTitle)} | ${escapeHtml3(options.titleSuffix)}` : `${escapeHtml3(pageTitle)} | ${escapeHtml3(ctx.siteTitle)}`;
  const description = ctx.currentPage.description || ctx.manifest.description || "Built with VoluDoc";
  const cleanBase = ctx.baseUrl.replace(/\/+$/, "");
  const customCssLinks = ctx.customCss && ctx.customCss.length > 0 ? ctx.customCss.map((cssPath) => {
    const href = cssPath.startsWith("http://") || cssPath.startsWith("https://") || cssPath.startsWith("/") ? cssPath : `${cleanBase}/${cssPath.replace(/^\/+/, "")}`;
    return `  <link rel="stylesheet" href="${escapeHtml3(href)}" />`;
  }).join("\n") : "";
  const inlinedCustomStyles = ctx.customStyles ? `
  <style id="voludoc-custom-styles">
${ctx.customStyles}
  </style>` : "";
  const customJsLinks = ctx.customJs && ctx.customJs.length > 0 ? ctx.customJs.map((jsPath) => {
    const href = jsPath.startsWith("http://") || jsPath.startsWith("https://") || jsPath.startsWith("/") ? jsPath : `${cleanBase}/${jsPath.replace(/^\/+/, "")}`;
    return `  <script src="${escapeHtml3(href)}" defer></script>`;
  }).join("\n") : "";
  const inlinedCustomScripts = ctx.customScripts ? `
  <script id="voludoc-custom-scripts">
${ctx.customScripts}
  </script>` : "";
  const customFontFamily = ctx.themeConfig?.tokens?.fontSans || ctx.themeConfig?.tokens?.["font-sans"] || ctx.themeConfig?.fontSans || "";
  const extraFontFamilies = [];
  const knownGoogleFonts = [
    [/\bDM Sans\b/i, "DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400"],
    [/\bLora\b/i, "Lora:ital,wght@0,400;0,500;0,600;0,700;1,400"],
    [/\bMerriweather\b/i, "Merriweather:ital,wght@0,400;0,700;1,400"],
    [/\bBricolage Grotesque\b/i, "Bricolage+Grotesque:wght@400;500;600;700"],
    [/\bOutfit\b/i, "Outfit:wght@400;500;600;700"],
    [/\bManrope\b/i, "Manrope:wght@400;500;600;700"],
    [/\bIBM Plex Sans\b/i, "IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400"],
    [/\bIBM Plex Mono\b/i, "IBM+Plex+Mono:wght@400;500;600"]
  ];
  for (const [pattern, queryPart] of knownGoogleFonts) {
    if (pattern.test(customFontFamily)) {
      extraFontFamilies.push(`family=${queryPart}`);
    }
  }
  const extraGoogleFontTag = extraFontFamilies.length > 0 ? `
  <link href="https://fonts.googleapis.com/css2?${extraFontFamilies.join("&")}&display=swap" rel="stylesheet">` : "";
  const defaultFonts = (options.fonts || `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">`) + extraGoogleFontTag;
  const mermaidScript = options.mermaidCdn !== false ? `  <script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js" defer></script>` : "";
  const shouldLoadKatex = options.katexCdn === true || options.katexCdn !== false && hasMathSyntax(ctx.currentPage.content || "");
  const katexAssets = shouldLoadKatex ? `  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" crossorigin="anonymous" onload="if(typeof renderMathInElement==='function'){renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});}"></script>` : "";
  const alternateLinks = ctx.translations && ctx.translations.length > 0 ? ctx.translations.map((t) => {
    const fullUrl = t.url.startsWith("http://") || t.url.startsWith("https://") || t.url.startsWith("/") ? t.url : `${cleanBase}/${t.url.replace(/^\/+/, "")}`;
    return `  <link rel="alternate" hreflang="${escapeHtml3(t.locale.code)}" href="${escapeHtml3(fullUrl)}" />`;
  }).join("\n") : "";
  const defaultHomeTarget = ctx.cleanUrls ? cleanBase ? `${cleanBase}/` : "/" : cleanBase ? `${cleanBase}/index.html` : "index.html";
  const defaultAlternateLink = ctx.translations && ctx.translations.length > 0 ? `  <link rel="alternate" hreflang="x-default" href="${escapeHtml3(defaultHomeTarget)}" />
` : "";
  const canonicalLink = ctx.canonicalUrl ? `  <link rel="canonical" href="${escapeHtml3(ctx.canonicalUrl)}" />` : "";
  const ogUrlMeta = ctx.canonicalUrl ? `
  <meta property="og:url" content="${escapeHtml3(ctx.canonicalUrl)}" />` : "";
  const fm = ctx.currentPage.frontmatter || {};
  const rawOgImage = [
    fm.ogImage,
    fm.image,
    fm.cover,
    ctx.manifest.siteConfig?.ogImage,
    ctx.manifest.siteConfig?.image
  ].find((v) => typeof v === "string" && v.trim().length > 0)?.trim();
  let resolvedOgImage = "";
  if (rawOgImage) {
    if (rawOgImage.startsWith("http://") || rawOgImage.startsWith("https://") || rawOgImage.startsWith("data:")) {
      resolvedOgImage = rawOgImage;
    } else {
      const relImg = rawOgImage.replace(/^\/+/, "");
      const cleanOrigin = (ctx.siteUrl || "").replace(/\/+$/, "");
      const basePart = cleanBase && !cleanBase.startsWith("http://") && !cleanBase.startsWith("https://") ? cleanBase.replace(/^\/+/, "") : "";
      const pathStr = [basePart, relImg].filter(Boolean).join("/");
      resolvedOgImage = cleanOrigin ? `${cleanOrigin}/${pathStr}` : `/${pathStr}`;
    }
  }
  const ogImageMeta = resolvedOgImage ? `
  <meta property="og:image" content="${escapeHtml3(resolvedOgImage)}" />` : "";
  const twitterCardType = resolvedOgImage ? "summary_large_image" : "summary";
  const twitterImageMeta = resolvedOgImage ? `
  <meta name="twitter:image" content="${escapeHtml3(resolvedOgImage)}" />` : "";
  const cleanUrlsMeta = ctx.cleanUrls ? `
  <meta name="voludoc-clean-urls" content="true" />` : "";
  const configuredFavicon = typeof ctx.manifest.siteConfig?.favicon === "string" && ctx.manifest.siteConfig.favicon.trim() ? ctx.manifest.siteConfig.favicon.trim() : void 0;
  const detectedFavicon = !configuredFavicon && ctx.assets ? ctx.assets.find((a) => {
    const norm = a.relativePath.replace(/\\/g, "/").toLowerCase();
    return norm === "favicon.svg" || norm === "favicon.ico" || norm === "favicon.png" || norm === "assets/favicon.svg" || norm === "assets/favicon.ico" || norm === "assets/favicon.png";
  })?.relativePath : void 0;
  const faviconPath = configuredFavicon || detectedFavicon;
  let faviconLink = "";
  if (faviconPath) {
    const faviconHref = faviconPath.startsWith("http://") || faviconPath.startsWith("https://") || faviconPath.startsWith("/") || faviconPath.startsWith("data:") ? faviconPath : cleanBase ? `${cleanBase}/${faviconPath.replace(/^\/+/, "")}` : `/${faviconPath.replace(/^\/+/, "")}`;
    const lowerFav = faviconPath.toLowerCase();
    const favType = lowerFav.endsWith(".svg") ? "image/svg+xml" : lowerFav.endsWith(".png") ? "image/png" : "image/x-icon";
    faviconLink = `  <link rel="icon" type="${favType}" href="${escapeHtml3(faviconHref)}" />`;
  }
  const hasPosts = ctx.manifest.content.some((p) => p.kind === "post" && !p.hidden);
  const rssHref = cleanBase ? `${cleanBase}/rss.xml` : "/rss.xml";
  const rssLink = hasPosts ? `  <link rel="alternate" type="application/rss+xml" title="${escapeHtml3(ctx.siteTitle)} RSS Feed" href="${escapeHtml3(rssHref)}" />` : "";
  return `
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${fullTitle}</title>
  <meta name="description" content="${escapeHtml3(description)}" />${cleanUrlsMeta}
${canonicalLink}
${faviconLink}
${rssLink}
  
  <!-- OpenGraph / Social -->
  <meta property="og:site_name" content="${escapeHtml3(ctx.siteTitle)}" />
  <meta property="og:title" content="${fullTitle}" />
  <meta property="og:description" content="${escapeHtml3(description)}" />
  <meta property="og:type" content="${ctx.currentPage.kind === "post" ? "article" : "website"}" />${ogUrlMeta}${ogImageMeta}
  <meta name="twitter:card" content="${twitterCardType}" />
  <meta name="twitter:title" content="${fullTitle}" />
  <meta name="twitter:description" content="${escapeHtml3(description)}" />${twitterImageMeta}

  <script>
    (function() {
      try {
        var s = localStorage.getItem('voludoc_theme');
        if (!s) s = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', s);
      } catch (e) {}
    })();
  </script>

  ${defaultFonts}
${mermaidScript}
${katexAssets}
${customCssLinks}${inlinedCustomStyles}
${customJsLinks}${inlinedCustomScripts}
${defaultAlternateLink}${alternateLinks}
${options.extraMeta ? options.extraMeta.join("\n") : ""}
${options.extraLinks ? options.extraLinks.join("\n") : ""}
`;
}
function renderSearchModal(dict) {
  const placeholder = dict?.searchPlaceholder || "Search documentation, articles, tags (Ctrl+K)...";
  const noQueryText = dict?.noResults || "Type to search documentation...";
  const selectKey = "\u21B5";
  const closeKey = "Esc";
  return `
<!-- Search Modal Dialog -->
<div class="voludoc-search-overlay" role="dialog" aria-modal="true" aria-label="Documentation Search">
  <div class="voludoc-search-box">
    <div class="voludoc-search-header">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted, #94a3b8); flex-shrink: 0;">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      <input type="search" class="voludoc-search-input" placeholder="${escapeHtml3(placeholder)}" autocomplete="off" spellcheck="false" />
    </div>
    <div class="voludoc-search-results">
      <div style="padding: 1.5rem; text-align: center; color: var(--text-muted, #94a3b8); font-size: 0.9rem;">${escapeHtml3(noQueryText)}</div>
    </div>
    <div class="voludoc-search-footer">
      <div>${escapeHtml3(dict?.navigateWith || "Navigate with")} <span class="voludoc-search-key">\u2191</span> <span class="voludoc-search-key">\u2193</span></div>
      <div>${escapeHtml3(dict?.select || "Select")} <span class="voludoc-search-key">${selectKey}</span> &bull; ${escapeHtml3(dict?.close || "Close")} <span class="voludoc-search-key">${closeKey}</span></div>
    </div>
  </div>
</div>
`;
}
function renderNavBackdrop() {
  return '<div class="voludoc-nav-backdrop" aria-hidden="true"></div>';
}
function renderSidebarToggleBtn(label = "Toggle Navigation Sidebar") {
  return `
<button type="button" class="voludoc-nav-toggle-btn" data-nav-toggle aria-label="${escapeHtml3(label)}">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="3" y1="12" x2="21" y2="12"></line>
    <line x1="3" y1="6" x2="21" y2="6"></line>
    <line x1="3" y1="18" x2="21" y2="18"></line>
  </svg>
</button>
`;
}
function renderLanguagePicker(ctx) {
  if (!ctx.locales || ctx.locales.length <= 1) return "";
  const currentLocale = ctx.currentLocale || ctx.locales[0];
  const translations = ctx.translations || [];
  const switchLabel = ctx.dict?.switchLanguage || "Switch language";
  return `
<!-- VoluDoc Language Picker -->
<div class="voludoc-lang-picker" data-lang-picker>
  <button type="button" class="voludoc-lang-btn" aria-haspopup="true" aria-expanded="false" aria-label="${escapeHtml3(switchLabel)}" title="${escapeHtml3(switchLabel)}">
    <span class="voludoc-lang-icon" aria-hidden="true" style="display:inline-flex;align-items:center;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path><path d="M2 12h20"></path></svg></span>
    <span class="voludoc-lang-current">${escapeHtml3(currentLocale.label)}</span>
    <span class="voludoc-lang-chevron" aria-hidden="true" style="display:inline-flex;align-items:center;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"></path></svg></span>
  </button>
  <div class="voludoc-lang-menu" role="menu">
    ${translations.map((t) => {
    let href = t.url;
    if (!href.startsWith("http://") && !href.startsWith("https://") && !href.startsWith("#") && !href.startsWith("/")) {
      const cleanBase = ctx.baseUrl ? ctx.baseUrl.replace(/\/+$/, "") : "";
      href = cleanBase ? `${cleanBase}/${href}` : `/${href}`;
    }
    return `
      <a href="${escapeHtml3(href)}" role="menuitem" class="voludoc-lang-item${t.isCurrent ? " active" : ""}">
        <span>${escapeHtml3(t.locale.label)}</span>
        ${t.isCurrent ? '<span class="voludoc-lang-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span>' : ""}
      </a>`;
  }).join("\n")}
  </div>
</div>
`;
}
function renderFloatingExpandButton() {
  return "";
}
function getLocalizedHomeHref(ctx) {
  const cleanBase = ctx.baseUrl.replace(/\/+$/, "");
  const defaultLoc = (ctx.manifest.defaultLocale || ctx.manifest.siteConfig?.defaultLocale || "en").toLowerCase();
  const currentCode = (ctx.currentLocale?.code || defaultLoc).toLowerCase();
  const isDefaultLocale = currentCode === defaultLoc;
  if (ctx.cleanUrls) {
    if (isDefaultLocale) {
      return cleanBase ? `${cleanBase}/` : "/";
    }
    return cleanBase ? `${cleanBase}/${currentCode}/` : `/${currentCode}/`;
  }
  const homePath = isDefaultLocale ? "index.html" : `${currentCode}/index.html`;
  return cleanBase ? `${cleanBase}/${homePath}` : `/${homePath}`;
}
function renderStandardTopBar(ctx, options = {}) {
  const homeHref = getLocalizedHomeHref(ctx);
  const searchPlaceholder = options.searchPlaceholder || ctx.dict?.searchPlaceholder || "Search documentation...";
  const searchShortcut = ctx.dict?.searchShortcut || "\u2318K";
  const langPickerHtml = renderLanguagePicker(ctx);
  const toggleThemeLabel = ctx.dict?.toggleTheme || "Toggle dark/light mode";
  return `
<!-- Standard Topbar -->
<header class="voludoc-topbar">
  <div style="display: flex; align-items: center; gap: 0.75rem;">
    <button type="button" class="voludoc-nav-toggle-btn" data-nav-toggle aria-label="${escapeHtml3(ctx.dict?.toggleNav || "Toggle navigation menu")}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
      </svg>
    </button>
    <a href="${escapeHtml3(homeHref)}" class="voludoc-topbar-brand">
      <span>${escapeHtml3(ctx.siteTitle)}</span>
    </a>
  </div>

  <div class="voludoc-topbar-actions">
    <button type="button" class="voludoc-topbar-search" data-search-trigger>
      <span style="display:inline-flex;align-items:center;gap:0.45rem;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
        <span>${escapeHtml3(searchPlaceholder)}</span>
      </span>
      <span class="voludoc-kbd">${escapeHtml3(searchShortcut)}</span>
    </button>

    ${langPickerHtml}

    <button type="button" class="voludoc-theme-toggle-btn" data-theme-toggle aria-label="${escapeHtml3(toggleThemeLabel)}" title="${escapeHtml3(toggleThemeLabel)}">
      <span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
      </span>
    </button>
  </div>
</header>
`;
}
function renderMobileHeader(ctx) {
  const homeHref = getLocalizedHomeHref(ctx);
  const langPickerHtml = renderLanguagePicker(ctx);
  const openMenuLabel = ctx.dict?.openMenu || "Open navigation menu";
  const toggleThemeLabel = ctx.dict?.toggleTheme || "Switch theme";
  return `
<!-- Mobile Top Navigation Header -->
<header class="voludoc-mobile-header">
  <div style="display: flex; align-items: center; gap: 0.75rem;">
    ${renderSidebarToggleBtn(openMenuLabel)}
    <a href="${escapeHtml3(homeHref)}" class="voludoc-mobile-brand">${escapeHtml3(ctx.siteTitle)}</a>
  </div>
  <div class="voludoc-mobile-actions">
    ${langPickerHtml}
    <button type="button" class="voludoc-sidebar-collapse-btn" data-search-trigger aria-label="${escapeHtml3(ctx.dict?.searchPlaceholder || "Open search")}">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
    </button>
    <button type="button" class="voludoc-sidebar-collapse-btn" data-theme-toggle aria-label="${escapeHtml3(toggleThemeLabel)}">
      <span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
      </span>
    </button>
  </div>
</header>
`;
}
function renderTableOfContents(toc, maxDepth = 3) {
  if (!toc || toc.length === 0) return "";
  const filtered = toc.filter((item) => item.level >= 2 && item.level <= maxDepth);
  if (filtered.length === 0) return "";
  let html = '<ul class="toc-list">\n';
  for (const item of filtered) {
    const indentClass = item.level === 3 ? " toc-h3" : "";
    const anchor = item.id;
    html += `  <li class="toc-item${indentClass}"><a href="#${escapeHtml3(anchor)}" class="toc-link">${escapeHtml3(item.title)}</a></li>
`;
  }
  html += "</ul>";
  return html;
}
function renderBreadcrumbs(ctx) {
  const page = ctx.currentPage;
  const homeHref = getLocalizedHomeHref(ctx);
  const unloc = (page.unlocalizedSlug ?? page.slug ?? "").replace(/^\/+|\/+$/g, "");
  if (!unloc || unloc === "index" || page.relativePath === "index.md") {
    return "";
  }
  let parts = (page.relativePath || unloc).replace(/\\/g, "/").split("/").filter(Boolean);
  const locCode = ctx.currentLocale?.code?.toLowerCase();
  if (locCode && parts.length > 1 && parts[0].toLowerCase() === locCode) {
    parts = parts.slice(1);
  }
  if (parts.length === 1 && parts[0].toLowerCase() === "index.md") {
    return "";
  }
  const homeText = ctx.dict?.home || "Home";
  const crumbs = [{ title: homeText, href: homeHref }];
  if (parts.length > 1) {
    const sectionName = parts[0].replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    crumbs.push({ title: sectionName });
  }
  crumbs.push({ title: page.title || "Page" });
  const chevronSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>';
  let html = '<nav class="breadcrumbs" aria-label="Breadcrumb">\n<ol>\n';
  for (let i = 0; i < crumbs.length; i++) {
    const isLast = i === crumbs.length - 1;
    const crumb = crumbs[i];
    if (isLast || !crumb.href) {
      html += `  <li aria-current="${isLast ? "page" : "false"}">${escapeHtml3(crumb.title)}</li>
`;
    } else {
      html += `  <li><a href="${escapeHtml3(crumb.href)}">${escapeHtml3(crumb.title)}</a></li>
`;
    }
    if (!isLast) {
      html += `  <li class="crumb-separator" aria-hidden="true">${chevronSvg}</li>
`;
    }
  }
  html += "</ol>\n</nav>";
  return html;
}
function normalizeSlugKey(raw, baseUrl = "", localeCode = "") {
  if (!raw) return "";
  let val = raw.trim();
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (cleanBase && val.startsWith(cleanBase + "/")) {
    val = val.slice(cleanBase.length);
  }
  val = val.replace(/^\/+/, "").replace(/\/+$/, "");
  val = val.replace(/\.(html|md|markdown)$/i, "");
  if (val === "index" || val === "") return "index";
  if (val.endsWith("/index")) {
    val = val.slice(0, -"/index".length) || "index";
  }
  if (localeCode && val.toLowerCase().startsWith(`${localeCode.toLowerCase()}/`)) {
    val = val.slice(localeCode.length + 1) || "index";
  } else if (localeCode && val.toLowerCase() === localeCode.toLowerCase()) {
    return "index";
  }
  return val.toLowerCase();
}
function normalizePathKey(raw) {
  if (!raw) return "";
  return raw.replace(/\\/g, "/").replace(/^\/+/, "").trim().toLowerCase();
}
function getOrderedPaginationEntries(ctx) {
  const visiblePages = ctx.allPages.filter(
    (p) => !p.hidden && p.slug !== "404" && p.unlocalizedSlug !== "404" && p.frontmatter?.pagination !== false
  );
  if (visiblePages.length === 0) return [];
  const defaultLoc = (ctx.manifest.defaultLocale || ctx.manifest.siteConfig?.defaultLocale || "en").toLowerCase();
  const currentCode = (ctx.currentLocale?.code || defaultLoc).toLowerCase();
  const byId = /* @__PURE__ */ new Map();
  const byRelPath = /* @__PURE__ */ new Map();
  const bySlug = /* @__PURE__ */ new Map();
  for (const p of visiblePages) {
    byId.set(p.id, p);
    const relKey = normalizePathKey(p.relativePath);
    if (relKey) byRelPath.set(relKey, p);
    const slugKey = normalizeSlugKey(p.slug, ctx.baseUrl, currentCode);
    if (slugKey && !bySlug.has(slugKey)) bySlug.set(slugKey, p);
    if (p.unlocalizedSlug !== void 0) {
      const unlocKey = normalizeSlugKey(p.unlocalizedSlug, ctx.baseUrl, currentCode);
      if (unlocKey && !bySlug.has(unlocKey)) bySlug.set(unlocKey, p);
    }
  }
  const navEntries = [];
  const seenIds = /* @__PURE__ */ new Set();
  const matchNavItem = (item) => {
    if (item.sourceId && byId.has(item.sourceId)) {
      return byId.get(item.sourceId);
    }
    if (item.relativePath) {
      const relMatch = byRelPath.get(normalizePathKey(item.relativePath));
      if (relMatch) return relMatch;
    }
    if (item.href) {
      if (item.href.startsWith("http://") || item.href.startsWith("https://") || item.href.startsWith("mailto:") || item.href.startsWith("#")) {
        return void 0;
      }
      const hrefKey = normalizeSlugKey(item.href, ctx.baseUrl, currentCode);
      if (hrefKey && bySlug.has(hrefKey)) return bySlug.get(hrefKey);
    }
    const derivedKey = normalizeSlugKey(item.sourceId || item.relativePath, ctx.baseUrl, currentCode);
    if (derivedKey && bySlug.has(derivedKey)) return bySlug.get(derivedKey);
    return void 0;
  };
  const walk = (items) => {
    for (const item of items) {
      if (item.hidden) continue;
      const matched = matchNavItem(item);
      if (matched && !seenIds.has(matched.id)) {
        seenIds.add(matched.id);
        navEntries.push({
          page: matched,
          title: item.title?.trim() || matched.title
        });
      }
      if (item.children && item.children.length > 0) {
        walk(item.children);
      }
    }
  };
  if (ctx.navigation && ctx.navigation.length > 0) {
    walk(ctx.navigation);
  }
  const matchesCurrent = (entry) => entry.page.id === ctx.currentPage.id || entry.page.slug === ctx.currentPage.slug && (entry.page.unlocalizedSlug ?? "") === (ctx.currentPage.unlocalizedSlug ?? "");
  if (navEntries.length > 0 && navEntries.some(matchesCurrent)) {
    return navEntries;
  }
  return visiblePages.map((page) => ({ page, title: page.title }));
}
function stripDirectionArrows(label) {
  return label.replace(/^[←→‹›«»\s]+|[←→‹›«»\s]+$/g, "").trim() || label;
}
function renderPagination(ctx) {
  if (ctx.currentPage.hidden || ctx.currentPage.slug === "404" || ctx.currentPage.unlocalizedSlug === "404" || ctx.currentPage.frontmatter?.pagination === false) {
    return "";
  }
  const ordered = getOrderedPaginationEntries(ctx);
  const currentIndex = ordered.findIndex(
    (entry) => entry.page.id === ctx.currentPage.id || entry.page.slug === ctx.currentPage.slug && (entry.page.unlocalizedSlug ?? "") === (ctx.currentPage.unlocalizedSlug ?? "")
  );
  if (currentIndex === -1) return "";
  const prev = currentIndex > 0 ? ordered[currentIndex - 1] : null;
  const next = currentIndex < ordered.length - 1 ? ordered[currentIndex + 1] : null;
  if (!prev && !next) return "";
  const cleanBase = ctx.baseUrl.replace(/\/+$/, "");
  const defaultLoc = (ctx.manifest.defaultLocale || ctx.manifest.siteConfig?.defaultLocale || "en").toLowerCase();
  const currentCode = (ctx.currentLocale?.code || defaultLoc).toLowerCase();
  const isDefault = currentCode === defaultLoc;
  const getHref = (p) => {
    const unloc = (p.unlocalizedSlug ?? (p.slug === "index" ? "" : p.slug)).replace(/^\/+/, "");
    if (ctx.cleanUrls) {
      const cleanPath = isDefault ? unloc === "" || unloc === "index" ? "" : `${unloc}/` : unloc === "" || unloc === "index" ? `${currentCode}/` : `${currentCode}/${unloc}/`;
      return cleanBase ? `${cleanBase}/${cleanPath}` : `/${cleanPath}`;
    }
    const filename = isDefault ? unloc === "" || unloc === "index" ? "index.html" : `${unloc}.html` : unloc === "" || unloc === "index" ? `${currentCode}/index.html` : `${currentCode}/${unloc}.html`;
    return cleanBase ? `${cleanBase}/${filename}` : `/${filename}`;
  };
  const prevLabel = stripDirectionArrows(ctx.dict?.previous || "Previous");
  const nextLabel = stripDirectionArrows(ctx.dict?.next || "Next");
  const prevArrowSvg = `<svg class="pagination-arrow pagination-arrow-prev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"></path><path d="m12 19-7-7 7-7"></path></svg>`;
  const nextArrowSvg = `<svg class="pagination-arrow pagination-arrow-next" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>`;
  let html = '<nav class="page-pagination" aria-label="Document pagination">\n';
  if (prev) {
    html += `  <a href="${escapeHtml3(getHref(prev.page))}" class="pagination-link pagination-prev" rel="prev">
`;
    html += `    <span class="pagination-sub">${prevArrowSvg}<span>${escapeHtml3(prevLabel)}</span></span>
`;
    html += `    <span class="pagination-title">${escapeHtml3(prev.title)}</span>
`;
    html += `  </a>
`;
  } else {
    html += '  <div class="pagination-spacer" aria-hidden="true"></div>\n';
  }
  if (next) {
    html += `  <a href="${escapeHtml3(getHref(next.page))}" class="pagination-link pagination-next" rel="next">
`;
    html += `    <span class="pagination-sub"><span>${escapeHtml3(nextLabel)}</span>${nextArrowSvg}</span>
`;
    html += `    <span class="pagination-title">${escapeHtml3(next.title)}</span>
`;
    html += `  </a>
`;
  } else {
    html += '  <div class="pagination-spacer" aria-hidden="true"></div>\n';
  }
  html += "</nav>";
  return html;
}
function renderNavTree(items, activeSlug, baseUrl, options = {}) {
  if (!items || items.length === 0) return "";
  const level = options.level || 0;
  const cleanBase = baseUrl.replace(/\/+$/, "");
  let html = `<ul class="nav-tree-level nav-tree-level-${level}">
`;
  for (const item of items) {
    const hasChildren = item.children && item.children.length > 0;
    const itemSlug = (item.sourceId || item.relativePath || "").replace(/\.(md|markdown)$/i, "").replace(/\/index$/i, "") || "index";
    const isCurrent = item.href ? item.href === activeSlug : itemSlug === activeSlug || itemSlug === "index" && activeSlug === "";
    const activeClass = isCurrent ? " active" : "";
    const iconHtml = item.icon ? `<span class="nav-icon">${escapeHtml3(item.icon)}</span>` : "";
    const badgeHtml = item.badge ? `<span class="nav-badge">${escapeHtml3(item.badge)}</span>` : "";
    if (hasChildren) {
      if (options.collapsibleDetails) {
        html += `  <li class="nav-tree-item has-children">
`;
        html += `    <details open class="nav-details">
`;
        html += `      <summary class="nav-summary">${iconHtml}<span class="nav-title">${escapeHtml3(item.title)}</span>${badgeHtml}<span class="nav-chevron">\u25BE</span></summary>
`;
        html += `      ${renderNavTree(item.children, activeSlug, baseUrl, { ...options, level: level + 1 })}
`;
        html += `    </details>
`;
        html += `  </li>
`;
      } else {
        html += `  <li class="nav-tree-item has-children">
`;
        html += `    <div class="nav-group-header">${iconHtml}<span class="nav-title">${escapeHtml3(item.title)}</span>${badgeHtml}</div>
`;
        html += `    ${renderNavTree(item.children, activeSlug, baseUrl, { ...options, level: level + 1 })}
`;
        html += `  </li>
`;
      }
    } else {
      let href = item.href;
      if (!href) {
        if (options.cleanUrls) {
          href = itemSlug === "index" || itemSlug === "" ? cleanBase ? `${cleanBase}/` : "/" : cleanBase ? `${cleanBase}/${itemSlug}/` : `/${itemSlug}/`;
        } else {
          href = itemSlug === "index" || itemSlug === "" ? cleanBase ? `${cleanBase}/index.html` : "/index.html" : cleanBase ? `${cleanBase}/${itemSlug}.html` : `/${itemSlug}.html`;
        }
      } else if (!href.startsWith("http://") && !href.startsWith("https://") && !href.startsWith("#") && !href.startsWith("/")) {
        href = cleanBase ? `${cleanBase}/${href.replace(/^\/+/, "")}` : `/${href.replace(/^\/+/, "")}`;
      } else if (href.startsWith("/") && cleanBase && !href.startsWith(cleanBase + "/")) {
        href = `${cleanBase}${href}`;
      }
      html += `  <li class="nav-tree-item">
`;
      html += `    <a href="${escapeHtml3(href)}" class="nav-tree-link${activeClass}"${isCurrent ? ' aria-current="page"' : ""}>${iconHtml}<span class="nav-title">${escapeHtml3(item.title)}</span>${badgeHtml}</a>
`;
      html += `  </li>
`;
    }
  }
  html += "</ul>";
  return html;
}
function injectAnnouncementBanner(html, announcement, baseUrl = "") {
  if (!announcement || !announcement.text || !announcement.text.trim()) {
    return html;
  }
  const dismissible = announcement.dismissible !== false;
  const tone = announcement.tone || "accent";
  const rawId = (announcement.id || announcement.text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "default";
  const storageKey = `voludoc_announcement_${rawId}`;
  const cleanBase = baseUrl.replace(/\/+$/, "");
  let linkHtml = "";
  if (announcement.linkText && announcement.linkHref) {
    const rawHref = announcement.linkHref.trim();
    const isExternal = /^https?:\/\//i.test(rawHref) || rawHref.startsWith("mailto:") || rawHref.startsWith("#");
    const resolvedHref = isExternal ? rawHref : rawHref.startsWith("/") ? cleanBase && !rawHref.startsWith(`${cleanBase}/`) ? `${cleanBase}${rawHref}` : rawHref : cleanBase ? `${cleanBase}/${rawHref}` : `/${rawHref}`;
    const extAttrs = /^https?:\/\//i.test(rawHref) ? ' target="_blank" rel="noopener noreferrer"' : "";
    linkHtml = ` <a class="voludoc-announcement-link" href="${escapeHtml3(resolvedHref)}"${extAttrs}>${escapeHtml3(announcement.linkText)} &rarr;</a>`;
  }
  const closeButtonHtml = dismissible ? `<button type="button" class="voludoc-announcement-close" aria-label="Dismiss announcement" data-voludoc-banner-close><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>` : "";
  const bannerStyles = `  <style id="voludoc-announcement-styles">
    .voludoc-announcement {
      position: relative;
      z-index: 90;
      width: 100%;
      padding: 0.55rem 2.75rem 0.55rem 1rem;
      font-family: var(--volu-font-sans, var(--font-sans, system-ui, -apple-system, sans-serif));
      font-size: 0.84rem;
      line-height: 1.45;
      text-align: center;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    }
    .voludoc-announcement[data-tone="accent"] {
      background: var(--volu-accent, var(--accent, var(--primary, #2563eb)));
      color: #ffffff;
    }
    .voludoc-announcement[data-tone="subtle"] {
      background: var(--volu-surface-subtle, var(--bg-subtle, #f1f5f9));
      color: var(--volu-text, var(--text-primary, #0f172a));
      border-bottom-color: var(--volu-border, var(--border-color, #e2e8f0));
    }
    .voludoc-announcement[data-tone="warning"] {
      background: #fef3c7;
      color: #78350f;
      border-bottom-color: #fde68a;
    }
    [data-theme="dark"] .voludoc-announcement[data-tone="warning"] {
      background: #451a03;
      color: #fde68a;
      border-bottom-color: #78350f;
    }
    .voludoc-announcement-inner {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
    }
    .voludoc-announcement-link {
      color: inherit !important;
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 2px;
      white-space: nowrap;
    }
    .voludoc-announcement-close {
      position: absolute;
      right: 0.75rem;
      top: 50%;
      transform: translateY(-50%);
      width: 26px;
      height: 26px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: inherit;
      opacity: 0.78;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: opacity 0.15s, background-color 0.15s;
    }
    .voludoc-announcement-close:hover {
      opacity: 1;
      background: rgba(127, 127, 127, 0.18);
    }
    .voludoc-announcement[hidden] { display: none !important; }
    @media print { .voludoc-announcement { display: none !important; } }
  </style>`;
  const bannerMarkup = `<div class="voludoc-announcement" role="region" aria-label="Announcement" data-tone="${escapeHtml3(tone)}" data-voludoc-banner-id="${escapeHtml3(storageKey)}"><div class="voludoc-announcement-inner"><span>${escapeHtml3(announcement.text)}</span>${linkHtml}</div>${closeButtonHtml}</div><script>(function(){try{var k=${JSON.stringify(storageKey)};var el=document.querySelector('[data-voludoc-banner-id="'+k+'"]');if(!el)return;if(localStorage.getItem(k)==='1'){el.setAttribute('hidden','');return;}var btn=el.querySelector('[data-voludoc-banner-close]');if(btn){btn.addEventListener('click',function(){el.setAttribute('hidden','');try{localStorage.setItem(k,'1');}catch(e){}});}}catch(e){}})();</script>`;
  let out = html;
  if (/<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `${bannerStyles}
</head>`);
  }
  if (/<body[^>]*>/i.test(out)) {
    out = out.replace(/<body[^>]*>/i, (match) => `${match}
${bannerMarkup}`);
  }
  return out;
}
function renderRedirectPageHtml(targetUrl, siteTitle = "Documentation") {
  const safeUrl = escapeHtml3(targetUrl);
  const safeTitle = escapeHtml3(siteTitle);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Redirecting... | ${safeTitle}</title>
  <meta name="robots" content="noindex" />
  <link rel="canonical" href="${safeUrl}" />
  <meta http-equiv="refresh" content="0; url=${safeUrl}" />
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; color: #334155; background: #f8fafc; }
    a { color: #2563eb; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <p>Redirecting to <a href="${safeUrl}">${safeUrl}</a>&hellip;</p>
</body>
</html>`;
}

// src/generator/themes/portfolio.ts
var portfolioTheme = {
  meta: {
    id: "portfolio",
    name: "Personal & Portfolio",
    description: "Clean personal website with profile hero, showcase cards, blog feed, and social links.",
    category: "portfolio",
    version: "1.0.0",
    author: "VoluDoc Team"
  },
  renderStyles() {
    return `
:root {
  --bg-primary: #f8fafc;
  --bg-surface: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --border-color: #e2e8f0;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-light: #eff6ff;
  --code-bg: #f1f5f9;
  --radius: 12px;
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

${getBaseResetStyles()}
${getResponsiveNavigationStyles()}
${getMermaidStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-primary: #090d16;
    --bg-surface: #111827;
    --text-primary: #f8fafc;
    --text-secondary: #94a3b8;
    --text-muted: #64748b;
    --border-color: #1f2937;
    --accent: #3b82f6;
    --accent-hover: #60a5fa;
    --accent-light: #1e293b;
    --code-bg: #1e293b;
  }
}

[data-theme="dark"] {
  --bg-primary: #090d16;
  --bg-surface: #111827;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #1f2937;
  --accent: #3b82f6;
  --accent-hover: #60a5fa;
  --accent-light: #1e293b;
  --code-bg: #1e293b;
}

[data-theme="light"] {
  --bg-primary: #f8fafc;
  --bg-surface: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --border-color: #e2e8f0;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-light: #eff6ff;
  --code-bg: #f1f5f9;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

${getMarkdownProseStyles({
      accentVar: "var(--accent)",
      bgSubtleVar: "var(--bg-surface)",
      borderColorVar: "var(--border-color)",
      textSecondaryVar: "var(--text-secondary)",
      codeBgVar: "var(--code-bg)"
    })}

a { color: var(--accent); text-decoration: none; transition: color 0.15s; }
a:hover { color: var(--accent-hover); text-decoration: underline; }

.site-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 1.5rem;
  width: 100%;
  flex: 1;
}

/* Header & Nav */
.site-header {
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-surface);
  position: sticky;
  top: 0;
  z-index: 40;
  backdrop-filter: blur(8px);
}
.header-inner {
  max-width: 900px;
  margin: 0 auto;
  padding: 1rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.site-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.site-nav {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.nav-item {
  position: relative;
  list-style: none;
}
.nav-link, .nav-dropdown-toggle {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.65rem;
  border-radius: 6px;
  transition: all 0.15s;
  text-decoration: none;
  font-family: inherit;
}
.nav-link:hover, .nav-link.active, .nav-dropdown-toggle:hover, .nav-dropdown-toggle.active, .nav-item:hover .nav-dropdown-toggle {
  color: var(--accent);
  background: var(--accent-light);
  text-decoration: none;
}
.dropdown-chevron {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  display: inline-block;
  line-height: 1;
}
.nav-item:hover .dropdown-chevron, .nav-item.open .dropdown-chevron {
  transform: rotate(180deg);
}
.nav-dropdown-menu {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 180px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  padding: 0.35rem;
  z-index: 50;
  list-style: none;
  margin-top: 0.25rem;
}
.nav-item:hover > .nav-dropdown-menu,
.nav-item:focus-within > .nav-dropdown-menu,
.nav-item.open > .nav-dropdown-menu {
  display: block;
  animation: fadeIn 0.15s ease-out;
}
.dropdown-item {
  list-style: none;
}
.dropdown-link {
  display: block;
  padding: 0.45rem 0.75rem;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  border-radius: 6px;
  text-decoration: none;
  transition: all 0.12s;
  white-space: nowrap;
}
.dropdown-link:hover, .dropdown-link.active {
  background: var(--accent-light);
  color: var(--accent);
  text-decoration: none;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.theme-btn, .search-btn, .portfolio-nav-toggle {
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 0.4rem 0.6rem;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  transition: all 0.15s;
}
.theme-btn:hover, .search-btn:hover, .portfolio-nav-toggle:hover {
  background: var(--accent-light);
  color: var(--accent);
  border-color: var(--accent);
}
.portfolio-layout {
  display: flex;
  max-width: 1240px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
  width: 100%;
}
.portfolio-sidebar {
  width: 270px;
  background: var(--bg-surface);
  border-right: 1px solid var(--border-color);
  padding: 1.5rem 1rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.portfolio-sidebar-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin-bottom: 1rem;
  display: block;
}
.portfolio-sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.portfolio-sidebar-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.65rem;
  border-radius: 6px;
  font-size: 0.85rem;
  color: var(--text-secondary);
  text-decoration: none;
  transition: all 0.12s;
  font-weight: 500;
}
.portfolio-sidebar-link:hover {
  background: var(--accent-light);
  color: var(--accent);
  text-decoration: none;
}
.portfolio-sidebar-link.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
  text-decoration: none;
}
.portfolio-nav-toggle {
  display: none;
}

@media (max-width: 768px) {
  .portfolio-nav-toggle {
    display: inline-flex;
  }
  .site-nav {
    display: none;
    position: fixed;
    top: 57px;
    left: 0;
    right: 0;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-color);
    flex-direction: column;
    padding: 1rem 1.5rem;
    gap: 0.5rem;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.15);
    z-index: 100;
  }
  body.nav-open .site-nav {
    display: flex;
  }
  body.nav-open {
    overflow: hidden;
  }
}

/* Hero Section */
.profile-hero {
  padding: 3rem 0 2rem;
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.hero-header {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}
.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--border-color);
}
.avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--accent-light);
  color: var(--accent);
  font-size: 2rem;
  font-weight: 700;
}
.hero-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.hero-name {
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--text-primary);
  margin: 0;
}
.hero-role {
  font-size: 1.1rem;
  color: var(--text-secondary);
  font-weight: 500;
}
.hero-bio {
  font-size: 1.05rem;
  color: var(--text-secondary);
  line-height: 1.6;
  max-width: 650px;
}
.social-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.social-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.75rem;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 9999px;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  text-decoration: none;
  transition: all 0.15s;
}
.social-badge:hover {
  background: var(--accent-light);
  color: var(--accent);
  border-color: var(--accent);
  text-decoration: none;
}

/* Content Area */
.content-wrapper {
  padding: 2rem 0 4rem;
}

/* Portfolio Section */
.portfolio-section {
  margin: 3rem 0;
}
.section-heading {
  font-size: 1.35rem;
  font-weight: 700;
  margin-bottom: 1.25rem;
  color: var(--text-primary);
}

/* Grid / Cards (Collections & Posts) */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.25rem;
  margin: 1.5rem 0;
}
.item-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 0.15s, border-color 0.15s;
  text-decoration: none;
}
.item-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  text-decoration: none;
}
.card-meta {
  font-size: 0.75rem;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.card-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}
.card-excerpt {
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin-bottom: 1rem;
}
.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: auto;
}
.card-tag {
  font-size: 0.7rem;
  padding: 0.15rem 0.5rem;
  background: var(--bg-primary);
  border-radius: 4px;
  color: var(--text-muted);
}

/* Posts Feed */
.posts-feed {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.post-item {
  display: block;
  padding: 1rem 1.25rem;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  text-decoration: none;
  transition: all 0.15s;
}
.post-item:hover {
  border-color: var(--accent);
  text-decoration: none;
}
.post-item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.25rem;
}
.post-item-title {
  font-weight: 600;
  color: var(--text-primary);
  font-size: 1rem;
}
.post-item-date {
  font-size: 0.8rem;
  color: var(--text-muted);
}
.post-item-desc {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

/* Post Metadata Row */
.post-meta-row {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-bottom: 1.5rem;
}

/* Backlinks Section */
.backlinks-section {
  margin-top: 3.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border-color);
}
.backlinks-title {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.75rem;
}
.backlinks-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
}

/* Footer */
.site-footer {
  border-top: 1px solid var(--border-color);
  background: var(--bg-surface);
  padding: 2rem 0;
  margin-top: auto;
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-muted);
}
    `;
  },
  renderScripts(baseUrl = "", searchIndex, dict, currentLocale) {
    const searchIndexUrl = currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, "") : ""}/search-index-${currentLocale.code}.json` : void 0;
    return getBaseClientBundle({ baseUrl, searchIndex, searchIndexUrl, dict });
  },
  renderPage(context) {
    const { currentPage, siteTitle, baseUrl, navigation, manifest, allPages } = context;
    const bodyHtml = renderMarkdownToHtml(currentPage.content);
    const isHome = currentPage.slug === "" || currentPage.slug === "index" || currentPage.relativePath === "index.md" || currentPage.unlocalizedSlug === "" && (!currentPage.frontmatter || !currentPage.frontmatter.layout);
    const fm = currentPage.frontmatter || {};
    const isProfile = isHome || fm.layout === "profile" || !!fm.avatar || !!fm.bio;
    const resolveHref = (navItem) => {
      if (navItem.href) {
        if (navItem.href.startsWith("http://") || navItem.href.startsWith("https://") || navItem.href.startsWith("mailto:") || navItem.href.startsWith("#")) {
          return navItem.href;
        }
        if (navItem.href.startsWith("/")) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, "")}${navItem.href}` : navItem.href;
        }
        const clean = navItem.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const filename = clean === "" || clean === "index" ? "index.html" : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      if (navItem.sourceId || navItem.relativePath) {
        const src = (navItem.sourceId || navItem.relativePath || "").replace(/^\/+/, "").replace(/\.html$/, "").replace(/\.(md|markdown)$/i, "");
        const filename = src === "" || src === "index" ? "index.html" : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      return "#";
    };
    const isMatchActive = (navItem) => {
      if (navItem.sourceId === currentPage.id) return true;
      if (navItem.relativePath && navItem.relativePath === currentPage.relativePath) return true;
      if (navItem.href) {
        const cleanHref = navItem.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const cleanCurrent = (currentPage.slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
        if (cleanHref === cleanCurrent || cleanHref === "index" && (cleanCurrent === "" || cleanCurrent === "index")) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, "") === cleanCurrent.replace(/\/index$/, "")) {
          return true;
        }
      }
      if (navItem.children && navItem.children.length > 0) {
        return navItem.children.some(isMatchActive);
      }
      return false;
    };
    const navHtml = (navigation || []).filter((item) => !item.hidden).map((item) => {
      const iconSpan = item.icon ? `<span class="nav-icon">${item.icon}</span>` : "";
      const badgeSpan = item.badge ? `<span class="nav-badge">${item.badge}</span>` : "";
      const hasChildren = item.children && item.children.length > 0;
      const isActive = isMatchActive(item);
      if (hasChildren) {
        const subLinks = (item.children || []).filter((c) => !c.hidden).map((c) => {
          const cActive = isMatchActive(c);
          const cHref = resolveHref(c);
          const cIcon = c.icon ? `<span class="nav-icon">${c.icon}</span>` : "";
          const cBadge = c.badge ? `<span class="nav-badge">${c.badge}</span>` : "";
          return `
                <li class="dropdown-item">
                  <a href="${cHref}" class="dropdown-link ${cActive ? "active" : ""}">
                    ${cIcon}
                    <span>${escapeHtml3(c.title)}</span>
                    ${cBadge}
                  </a>
                </li>
              `;
        }).join("");
        return `
            <li class="nav-item has-dropdown">
              <button type="button" class="nav-dropdown-toggle ${isActive ? "active" : ""}">
                ${iconSpan}
                <span>${escapeHtml3(item.title)}</span>
                ${badgeSpan}
                <span class="dropdown-chevron">\u25BE</span>
              </button>
              <ul class="nav-dropdown-menu">
                ${subLinks}
              </ul>
            </li>
          `;
      }
      const href = resolveHref(item);
      return `
          <li class="nav-item">
            <a href="${href}" class="nav-link ${isActive ? "active" : ""}">
              ${iconSpan}
              <span>${escapeHtml3(item.title)}</span>
              ${badgeSpan}
            </a>
          </li>
        `;
    }).join("");
    const sidebarNavHtml = (navigation || []).filter((item) => !item.hidden).map((item) => {
      const iconSpan = item.icon ? `<span style="margin-right:0.4rem;">${item.icon}</span>` : "";
      const badgeSpan = item.badge ? `<span class="card-tag" style="margin-left:auto;font-size:0.65rem;">${item.badge}</span>` : "";
      const isActive = isMatchActive(item);
      const href = resolveHref(item);
      if (item.children && item.children.length > 0) {
        return `
            <details class="nav-details" open style="margin-bottom: 0.5rem;">
              <summary class="portfolio-sidebar-link ${isActive ? "active" : ""}" style="cursor:pointer;list-style:none;">
                <span style="display:inline-flex;align-items:center;">
                  ${iconSpan}
                  <span>${escapeHtml3(item.title)}</span>
                </span>
                <span style="font-size:0.7rem;color:var(--text-muted);margin-left:auto;">\u25BE</span>
              </summary>
              <div style="padding-left: 0.75rem; display: flex; flex-direction: column; gap: 2px; margin-top: 2px;">
                ${item.children.filter((c) => !c.hidden).map((c) => {
          const cActive = isMatchActive(c);
          const cHref = resolveHref(c);
          const cIcon = c.icon ? `<span style="margin-right:0.4rem;">${c.icon}</span>` : "";
          return `
                      <a href="${cHref}" class="portfolio-sidebar-link ${cActive ? "active" : ""}"${cActive ? ' aria-current="page"' : ""}>
                        <span style="display:inline-flex;align-items:center;">
                          ${cIcon}
                          <span>${escapeHtml3(c.title)}</span>
                        </span>
                      </a>
                    `;
        }).join("")}
              </div>
            </details>
          `;
      }
      return `
          <a href="${href}" class="portfolio-sidebar-link ${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>
            <span style="display:inline-flex;align-items:center;">
              ${iconSpan}
              <span>${escapeHtml3(item.title)}</span>
            </span>
            ${badgeSpan}
          </a>
        `;
    }).join("");
    let heroHtml = "";
    if (isProfile) {
      const siteAuthor = manifest.siteConfig?.author || "";
      const avatarUrl = fm.avatar || (siteAuthor ? `https://unavatar.io/${encodeURIComponent(siteAuthor)}` : "");
      const name = fm.name || fm.author || siteAuthor || siteTitle;
      const role = fm.role || (fm.title && fm.title !== siteTitle ? fm.title : "") || "";
      const bio = fm.bio || fm.description || manifest.description || "";
      const socials = fm.socials || {};
      const socialsList = Object.entries(socials).map(([platform, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="social-badge">${escapeHtml3(platform)} \u2197</a>`).join("");
      heroHtml = `
        <div class="profile-hero">
          <div class="hero-header">
            ${avatarUrl ? `<img src="${avatarUrl}" alt="${escapeHtml3(name)}" class="avatar" />` : `<div class="avatar avatar-placeholder">${escapeHtml3(name.charAt(0).toUpperCase())}</div>`}
            <div class="hero-info">
              <h1 class="hero-name">${escapeHtml3(name)}</h1>
              ${role ? `<div class="hero-role">${escapeHtml3(role)}</div>` : ""}
            </div>
          </div>
          ${bio ? `<div class="hero-bio">${escapeHtml3(bio)}</div>` : ""}
          ${socialsList ? `<div class="social-links">${socialsList}</div>` : ""}
        </div>
      `;
    }
    let showcaseHtml = "";
    const projects = fm.projects || fm.showcase;
    if (projects && Array.isArray(projects) && projects.length > 0) {
      showcaseHtml = `
        <section class="portfolio-section">
          <h2 class="section-heading">${escapeHtml3(context.dict?.featuredProjects || "Featured Projects")}</h2>
          <div class="card-grid">
            ${projects.map((p) => {
        const title = p.title || "Project";
        const desc = p.description || "";
        const link = p.link || p.url || "#";
        const tags = (p.tags || []).map((t) => `<span class="card-tag">${escapeHtml3(t)}</span>`).join("");
        return `
                  <a href="${link}" class="item-card" ${link.startsWith("http") ? 'target="_blank" rel="noopener noreferrer"' : ""}>
                    <div>
                      <h3 class="card-title">${escapeHtml3(title)}</h3>
                      ${desc ? `<p class="card-excerpt">${escapeHtml3(desc)}</p>` : ""}
                    </div>
                    ${tags ? `<div class="card-tags">${tags}</div>` : ""}
                  </a>
                `;
      }).join("")}
          </div>
        </section>
      `;
    }
    let feedHtml = "";
    if (isProfile) {
      const posts = allPages.filter((p) => p.slug !== "index" && p.slug !== "" && p.relativePath !== "index.md").slice(0, 6);
      if (posts.length > 0) {
        feedHtml = `
          <section class="portfolio-section">
            <h2 class="section-heading">${escapeHtml3(context.dict?.recentNotes || context.dict?.recentPosts || "Recent Notes & Articles")}</h2>
            <div class="posts-feed">
              ${posts.map((post) => {
          const postHref = baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${post.slug === "index" ? "index.html" : `${post.slug.replace(/^\/+/, "").replace(/\.html$/, "")}.html`}` : `${post.slug}.html`;
          const pFm = post.frontmatter || {};
          const date = pFm.date || pFm.publishedAt || "";
          return `
                    <a href="${postHref}" class="post-item">
                      <div class="post-item-header">
                        <span class="post-item-title">${escapeHtml3(post.title)}</span>
                        ${date ? `<span class="post-item-date">${escapeHtml3(date)}</span>` : ""}
                      </div>
                      ${post.description ? `<div class="post-item-desc">${escapeHtml3(post.description)}</div>` : ""}
                    </a>
                  `;
        }).join("")}
            </div>
          </section>
        `;
      }
    }
    const backlinksHtml = currentPage.backlinks && currentPage.backlinks.length > 0 ? `
      <div class="backlinks-section">
        <div class="backlinks-title">${escapeHtml3(context.dict?.referencedIn || "Referenced in:")}</div>
        <ul class="backlinks-list">
          ${currentPage.backlinks.map((backlinkId) => {
      const backlinkDoc = allPages.find((p) => p.id === backlinkId);
      return backlinkDoc ? `<li><a href="${baseUrl}${backlinkDoc.slug}" class="social-badge">\u{1F4C4} ${escapeHtml3(backlinkDoc.title)}</a></li>` : "";
    }).join("")}
        </ul>
      </div>
    ` : "";
    const lang = context.currentLocale?.lang || context.currentLocale?.code || "en";
    const dir = context.currentLocale?.dir || "ltr";
    const homeHref = getLocalizedHomeHref(context);
    const hasSidebar = !isProfile && (navigation || []).length > 0;
    const sidebarTitle = context.dict?.navigation || context.dict?.documentation || "Navigation";
    return `<!DOCTYPE html>
<html lang="${escapeHtml3(lang)}" dir="${escapeHtml3(dir)}">
<head>
${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  <header class="site-header">
    <div class="header-inner">
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <button type="button" class="portfolio-nav-toggle" data-mobile-menu-toggle aria-label="${escapeHtml3(context.dict?.toggleNav || "Toggle navigation menu")}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
        <a href="${escapeHtml3(homeHref)}" class="site-title">${escapeHtml3(siteTitle)}</a>
      </div>
      <nav>
        <ul class="site-nav">
          ${navHtml}
        </ul>
      </nav>
      <div class="header-actions">
        <button type="button" id="search-open-btn" class="search-btn" data-search-trigger title="${escapeHtml3(context.dict?.searchPlaceholder || "Search")}" aria-label="${escapeHtml3(context.dict?.searchPlaceholder || "Open search")}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
          <span style="font-size:0.75rem;opacity:0.8">${escapeHtml3(context.dict?.searchShortcut || "\u2318K")}</span>
        </button>
        ${renderLanguagePicker(context)}
        <button type="button" id="theme-toggle-btn" class="theme-btn" data-theme-toggle title="${escapeHtml3(context.dict?.toggleTheme || "Toggle dark/light mode")}" aria-label="${escapeHtml3(context.dict?.toggleTheme || "Toggle dark/light mode")}">
          <span class="theme-toggle-icon" style="display:inline-flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
          </span>
        </button>
      </div>
    </div>
  </header>

  ${hasSidebar ? `
  <div class="portfolio-layout">
    <aside class="portfolio-sidebar voludoc-sidebar">
      <span class="portfolio-sidebar-title">${escapeHtml3(sidebarTitle)}</span>
      <nav class="portfolio-sidebar-nav">
        ${sidebarNavHtml}
      </nav>
    </aside>

    <main class="site-container content-wrapper">
      <article class="prose">
        ${currentPage.title ? `<h1>${escapeHtml3(currentPage.title)}</h1>` : ""}
        ${currentPage.kind === "post" && currentPage.publishedAt ? `
          <div class="post-meta-row">
            <span>\u{1F4C5} ${currentPage.publishedAt}</span>
            ${currentPage.readingTime ? `<span>\u23F1\uFE0F ${(context.dict?.readingTime || "{min} min read").replace("{min}", String(currentPage.readingTime.minutes))}</span>` : ""}
          </div>
        ` : ""}
        ${bodyHtml}
      </article>
      ${backlinksHtml}
      ${renderPagination(context)}
    </main>
  </div>
  ` : `
  <!-- Off-canvas Mobile Sidebar for Profile / Home -->
  <aside class="portfolio-sidebar voludoc-sidebar" style="display:none;">
    <span class="portfolio-sidebar-title">${escapeHtml3(sidebarTitle)}</span>
    <nav class="portfolio-sidebar-nav">
      ${sidebarNavHtml}
    </nav>
  </aside>

  <main class="site-container content-wrapper">
    ${heroHtml}
    <article class="prose">
      ${!isProfile && currentPage.title ? `<h1>${escapeHtml3(currentPage.title)}</h1>` : ""}
      ${currentPage.kind === "post" && currentPage.publishedAt ? `
        <div class="post-meta-row">
          <span>\u{1F4C5} ${currentPage.publishedAt}</span>
          ${currentPage.readingTime ? `<span>\u23F1\uFE0F ${(context.dict?.readingTime || "{min} min read").replace("{min}", String(currentPage.readingTime.minutes))}</span>` : ""}
        </div>
      ` : ""}
      ${bodyHtml}
    </article>
    ${showcaseHtml}
    ${feedHtml}
    ${backlinksHtml}
    ${!isProfile ? renderPagination(context) : ""}
  </main>
  `}

  <footer class="site-footer">
    <div class="site-container">
      <p>${(context.dict?.publishedWith || "Published with {brand} \u2022 {year}").replace("{brand}", "<strong>VoluDoc</strong>").replace("{year}", String((/* @__PURE__ */ new Date()).getFullYear()))}</p>
    </div>
  </footer>

  ${renderSearchModal(context.dict)}
  <script>${this.renderScripts(baseUrl, manifest.searchIndex, context.dict, context.currentLocale)}</script>
</body>
</html>`;
  }
};

// src/generator/themes/docs.ts
var docsTheme = {
  meta: {
    id: "docs",
    name: "Documentation & Knowledge Base",
    description: "Technical documentation theme with left sidebar navigation, on-page table of contents, and search.",
    category: "docs",
    version: "1.0.0",
    author: "VoluDoc Team"
  },
  renderStyles() {
    return `
:root, [data-theme="light"] {
  --bg-primary: #ffffff;
  --bg-sidebar: #f8fafc;
  --text-primary: #0f172a;
  --text-secondary: #334155;
  --text-muted: #64748b;
  --border-color: #e2e8f0;
  --accent: #0284c7;
  --accent-hover: #0369a1;
  --accent-light: #e0f2fe;
  --code-bg: #f1f5f9;
  --font-sans: system-ui, -apple-system, sans-serif;
  --font-mono: ui-monospace, Menlo, Monaco, monospace;
}

[data-theme="dark"] {
  --bg-primary: #0f172a;
  --bg-sidebar: #090d16;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #1e293b;
  --accent: #38bdf8;
  --accent-hover: #7dd3fc;
  --accent-light: #0c4a6e;
  --code-bg: #1e293b;
}

${getBaseResetStyles()}

body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  transition: background-color 0.2s ease, color 0.2s ease;
}

${getMarkdownProseStyles({
      accentVar: "var(--accent)",
      bgSubtleVar: "var(--bg-sidebar)",
      borderColorVar: "var(--border-color)",
      textSecondaryVar: "var(--text-secondary)",
      codeBgVar: "var(--code-bg)"
    })}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getMermaidStyles()}
${getResponsiveNavigationStyles()}
${getPaginationStyles()}
${getBreadcrumbsStyles()}
${getReadingEnhancementsStyles()}

.docs-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Left Sidebar */
.docs-sidebar {
  width: 280px;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  padding: 1.5rem 1rem;
  overflow-y: auto;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  flex-shrink: 0;
}
.sidebar-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}
.sidebar-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  display: block;
}
details.nav-section {
  margin-bottom: 0.75rem;
}
details.nav-section summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.nav-section summary::-webkit-details-marker {
  display: none;
}
.nav-section-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.4rem 0.5rem;
  text-align: left;
  border-radius: 6px;
  transition: all 0.15s;
  font-family: inherit;
}
.nav-section-header:hover {
  background: var(--accent-light);
}
.nav-section-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.nav-section-header:hover .nav-section-title {
  color: var(--accent);
}
.section-toggle {
  font-size: 0.7rem;
  color: var(--text-muted);
  transition: transform 0.2s ease;
}
details.nav-section[open] > summary .section-toggle {
  transform: rotate(0deg);
}
details.nav-section:not([open]) > summary .section-toggle {
  transform: rotate(-90deg);
}
.nav-section-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.nav-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.6rem;
  font-size: 0.875rem;
  color: var(--text-secondary);
  border-radius: 6px;
  text-decoration: none;
  margin-bottom: 2px;
  transition: all 0.12s;
}
.nav-link:hover {
  background: var(--accent-light);
  color: var(--accent);
  text-decoration: none;
}
.nav-link.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
}
.nav-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95em;
  margin-right: 0.35rem;
}
.nav-badge {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: var(--accent-light);
  color: var(--accent);
}

/* Main Content */
.docs-main {
  flex: 1;
  max-width: 820px;
  padding: 3rem 3.5rem;
}

/* Right Table of Contents */
.docs-toc {
  width: 240px;
  padding: 2.5rem 1.5rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
  font-size: 0.85rem;
}
.toc-title { font-weight: 700; color: var(--text-muted); margin-bottom: 0.75rem; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.05em; }
.toc-list { list-style: none; }
.toc-item { margin-bottom: 0.4rem; }
.toc-link { color: var(--text-muted); text-decoration: none; display: block; }
.toc-link:hover, .toc-link.active { color: var(--accent); }
.toc-level-3 { padding-left: 1rem; }
    `;
  },
  renderScripts(baseUrl = "", searchIndex, dict, currentLocale) {
    const searchIndexUrl = currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, "") : ""}/search-index-${currentLocale.code}.json` : void 0;
    return getBaseClientBundle({ baseUrl, searchIndex, searchIndexUrl, dict });
  },
  renderPage(context) {
    const { currentPage, siteTitle, baseUrl, navigation } = context;
    const bodyHtml = renderMarkdownToHtml(currentPage.content);
    const resolveHref = (item) => {
      if (item.href) {
        if (item.href.startsWith("http://") || item.href.startsWith("https://") || item.href.startsWith("mailto:") || item.href.startsWith("#")) {
          return item.href;
        }
        if (item.href.startsWith("/")) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, "")}${item.href}` : item.href;
        }
        const clean = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const filename = clean === "" || clean === "index" ? "index.html" : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      if (item.sourceId || item.relativePath) {
        const src = (item.sourceId || item.relativePath || "").replace(/^\/+/, "").replace(/\.html$/, "").replace(/\.(md|markdown)$/i, "");
        const filename = src === "" || src === "index" ? "index.html" : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      return "#";
    };
    const isMatchActive = (item) => {
      if (item.sourceId === currentPage.id) return true;
      if (item.relativePath && item.relativePath === currentPage.relativePath) return true;
      if (item.href) {
        const cleanHref = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const cleanCurrent = (currentPage.slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
        if (cleanHref === cleanCurrent || cleanHref === "index" && (cleanCurrent === "" || cleanCurrent === "index")) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, "") === cleanCurrent.replace(/\/index$/, "")) {
          return true;
        }
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(isMatchActive);
      }
      return false;
    };
    const renderNavTree2 = (items, depth = 0) => {
      return items.filter((i) => !i.hidden).map((item) => {
        const iconSpan = item.icon ? `<span class="nav-icon">${item.icon}</span>` : "";
        const badgeSpan = item.badge ? `<span class="nav-badge">${item.badge}</span>` : "";
        if (item.children && item.children.length > 0) {
          const hasActiveChild = isMatchActive(item);
          return `
              <details class="nav-section ${hasActiveChild ? "section-active" : ""}" open>
                <summary class="nav-section-header">
                  <span class="nav-section-title">
                    ${iconSpan}
                    <span>${escapeHtml3(item.title)}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="section-toggle">\u25BE</span>
                  </span>
                </summary>
                <div class="nav-section-children" style="padding-left: ${depth > 0 ? "0.75rem" : "0.25rem"}">
                  ${renderNavTree2(item.children, depth + 1)}
                </div>
              </details>
            `;
        }
        const href = resolveHref(item);
        const isActive = isMatchActive(item);
        return `
            <a href="${href}" class="nav-link ${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>
              <span style="display:inline-flex;align-items:center;">
                ${iconSpan}
                <span>${escapeHtml3(item.title)}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
      }).join("");
    };
    const renderToc = (nodes) => {
      if (!nodes || nodes.length === 0) return `<p style="color:var(--text-muted)">${escapeHtml3(context.dict?.tocNoOutline || "No outline")}</p>`;
      return `
        <ul class="toc-list">
          ${nodes.map(
        (h) => `
            <li class="toc-item toc-level-${h.level}">
              <a href="#${h.id}" class="toc-link">${escapeHtml3(h.title)}</a>
            </li>
          `
      ).join("")}
        </ul>
      `;
    };
    const docTitle = context.dict?.documentation || context.dict?.navigation || "Documentation";
    const tocTitle = context.dict?.onThisPage || "On This Page";
    const lang = context.currentLocale?.lang || context.currentLocale?.code || "en";
    const dir = context.currentLocale?.dir || "ltr";
    return `<!DOCTYPE html>
<html lang="${escapeHtml3(lang)}" dir="${escapeHtml3(dir)}">
<head>
${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}
  <div class="docs-layout">
    <aside class="docs-sidebar voludoc-sidebar">
      <div class="sidebar-header-row">
        <span class="sidebar-title">${escapeHtml3(docTitle)}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>
      ${renderNavTree2(navigation)}
    </aside>

    <main class="docs-main">
      ${renderBreadcrumbs(context)}
      <article class="prose">
        <h1>${escapeHtml3(currentPage.title)}</h1>
        ${bodyHtml}
      </article>
      ${renderPagination(context)}
    </main>

    <aside class="docs-toc">
      <div class="toc-title">${escapeHtml3(tocTitle)}</div>
      ${renderToc(currentPage.toc)}
    </aside>
  </div>
  ${renderSearchModal(context.dict)}
  <script>${this.renderScripts(baseUrl, context.manifest.searchIndex, context.dict, context.currentLocale)}</script>
</body>
</html>`;
  }
};

// src/generator/mermaid-helper.ts
function getMermaidStyles2() {
  return `
/* Mermaid Diagram Styling */
.mermaid {
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--code-bg, #f8fafc);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 8px;
  padding: 1.5rem;
  margin: 1.5rem 0;
  overflow-x: auto;
}
[data-theme="dark"] .mermaid {
  background: var(--code-bg, #111827);
  border-color: var(--border-color, #1e293b);
}
`;
}

// src/generator/themes/hyperbook.ts
var hyperbookTheme = {
  meta: {
    id: "hyperbook",
    name: "Knowledge Base (Hyperbook)",
    description: "Modern wiki and knowledge base layout with hierarchical tree, frontmatter icons, floating TOC, and reading metrics.",
    category: "docs",
    version: "1.0.0",
    author: "Markdown Content Engine"
  },
  renderStyles() {
    return `
:root, [data-theme="light"] {
  --bg-primary: #ffffff;
  --bg-sidebar: #f8fafc;
  --bg-card: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #334155;
  --text-muted: #64748b;
  --border-color: #e2e8f0;
  --accent: #6366f1;
  --accent-hover: #4f46e5;
  --accent-light: #eef2ff;
  --accent-glow: rgba(99, 102, 241, 0.15);
  --code-bg: #f1f5f9;
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

${getMermaidStyles2()}
${getResponsiveNavigationStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getBreadcrumbsStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

[data-theme="dark"] {
  --bg-primary: #0b0f19;
  --bg-sidebar: #070a12;
  --bg-card: #111827;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #1e293b;
  --accent: #818cf8;
  --accent-hover: #a5b4fc;
  --accent-light: #1e1b4b;
  --accent-glow: rgba(129, 140, 248, 0.2);
  --code-bg: #111827;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.kb-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Left Sidebar */
.kb-sidebar {
  width: 290px;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  padding: 1.25rem 1rem;
  overflow-y: auto;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.kb-brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
  text-decoration: none;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-color);
}
.kb-logo-icon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: var(--accent);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  font-weight: bold;
}

.kb-search-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.55rem 0.75rem;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  color: var(--text-muted);
  font-size: 0.8125rem;
  cursor: pointer;
  margin-bottom: 1.25rem;
  transition: all 0.15s ease;
  font-family: inherit;
}
.kb-search-trigger:hover {
  border-color: var(--accent);
  color: var(--text-primary);
  box-shadow: 0 0 0 3px var(--accent-glow);
}
.kb-kbd {
  font-size: 0.7rem;
  font-family: var(--font-mono);
  background: var(--code-bg);
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--border-color);
}

.kb-nav-tree {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

details.kb-section {
  margin-bottom: 0.5rem;
}
details.kb-section summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.kb-section summary::-webkit-details-marker {
  display: none;
}
.kb-section-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.5rem;
  background: transparent;
  border: none;
  cursor: pointer;
  text-align: left;
  border-radius: 6px;
  font-family: inherit;
  transition: background 0.15s;
}
.kb-section-header:hover {
  background: var(--accent-light);
}
.kb-section-title {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}
.kb-section-icon {
  font-size: 0.9rem;
}
.kb-toggle-arrow {
  font-size: 0.65rem;
  color: var(--text-muted);
  transition: transform 0.2s;
}
details.kb-section[open] > summary .kb-toggle-arrow {
  transform: rotate(0deg);
}
details.kb-section:not([open]) > summary .kb-toggle-arrow {
  transform: rotate(-90deg);
}
.kb-section-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}

.kb-nav-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.65rem;
  font-size: 0.84rem;
  color: var(--text-secondary);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
}
.kb-nav-link:hover {
  background: var(--accent-light);
  color: var(--accent);
}
.kb-nav-link.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
}
.kb-item-icon {
  font-size: 0.95rem;
  line-height: 1;
}

/* Main Content Area */
.kb-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.kb-header {
  height: 56px;
  border-bottom: 1px solid var(--border-color);
  padding: 0 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--bg-primary);
  position: sticky;
  top: 0;
  z-index: 10;
}

.kb-breadcrumbs {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8125rem;
  color: var(--text-muted);
}
.kb-breadcrumbs a {
  color: var(--text-secondary);
  text-decoration: none;
}
.kb-breadcrumbs a:hover {
  color: var(--accent);
}

.kb-body-container {
  display: flex;
  flex: 1;
  padding: 2.5rem 2rem;
  max-width: 1380px;
  margin: 0 auto;
  width: 100%;
  gap: 3rem;
}

.kb-content-wrapper {
  flex: 1;
  min-width: 0;
  max-width: 780px;
}

.kb-doc-title {
  font-size: 2.15rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.kb-doc-desc {
  font-size: 1.05rem;
  color: var(--text-muted);
  margin-bottom: 1.5rem;
  line-height: 1.5;
}

.kb-meta-bar {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding-bottom: 1.25rem;
  margin-bottom: 2rem;
  border-bottom: 1px solid var(--border-color);
  font-size: 0.775rem;
  color: var(--text-muted);
}
.kb-meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: var(--code-bg);
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
}

/* Floating Table of Contents */
.kb-toc {
  width: 240px;
  position: sticky;
  top: 80px;
  height: fit-content;
  max-height: calc(100vh - 100px);
  overflow-y: auto;
  font-size: 0.8125rem;
  flex-shrink: 0;
}
.kb-toc-title {
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 0.725rem;
  color: var(--text-muted);
  margin-bottom: 0.75rem;
}
.kb-toc-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  border-left: 2px solid var(--border-color);
}
.kb-toc-item {
  padding-left: 0.75rem;
}
.kb-toc-item a {
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.12s;
  display: block;
}
.kb-toc-item a:hover {
  color: var(--accent);
}
.kb-toc-item.level-3 {
  padding-left: 1.5rem;
  font-size: 0.775rem;
}

/* Markdown Typography */
.kb-prose {
  color: var(--text-secondary);
  font-size: 0.96rem;
  line-height: 1.7;
}
.kb-prose h2 {
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 2rem 0 1rem 0;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--border-color);
}
.kb-prose h3 {
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 1.5rem 0 0.75rem 0;
}
.kb-prose p { margin-bottom: 1.1rem; }
.kb-prose ul, .kb-prose ol { margin: 0 0 1.1rem 1.4rem; }
.kb-prose li { margin-bottom: 0.35rem; }
.kb-prose pre {
  background: var(--code-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 1rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  margin-bottom: 1.25rem;
}
.kb-prose code {
  font-family: var(--font-mono);
  font-size: 0.85em;
  background: var(--code-bg);
  padding: 0.15em 0.35em;
  border-radius: 4px;
  color: var(--accent);
}
.kb-prose pre code {
  padding: 0;
  background: transparent;
  color: inherit;
}
.kb-prose blockquote {
  border-left: 4px solid var(--accent);
  padding: 0.6rem 1rem;
  background: var(--accent-light);
  border-radius: 0 8px 8px 0;
  margin-bottom: 1.25rem;
  color: var(--text-primary);
}
.kb-prose del { text-decoration: line-through; opacity: 0.7; }
.kb-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.kb-prose kbd { font-family: var(--font-mono); font-size: 0.8em; background: var(--code-bg); border: 1px solid var(--border-color); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
}
.table-container table, .kb-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
}
.table-container th, .table-container td, .kb-prose th, .kb-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--border-color);
  text-align: left;
}
.table-container th, .kb-prose th {
  background: var(--bg-sidebar);
  font-weight: 600;
  color: var(--text-primary);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--accent); }

/* Callouts / Admonitions */
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-color); background: var(--bg-sidebar); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #6366f1; }
.callout-info .callout-title { color: #6366f1; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); font-size: 0.85rem; color: var(--text-muted); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }

/* Search Modal */
.kb-search-modal {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  z-index: 100;
  align-items: flex-start;
  justify-content: center;
  padding-top: 10vh;
}
.kb-search-modal.active { display: flex; }
.kb-search-dialog {
  width: 100%;
  max-width: 580px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25);
  overflow: hidden;
}
.kb-search-input {
  width: 100%;
  padding: 1rem 1.25rem;
  font-size: 0.95rem;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  outline: none;
}
.kb-search-results {
  max-height: 380px;
  overflow-y: auto;
  padding: 0.5rem;
}
.kb-search-item {
  padding: 0.75rem 1rem;
  border-radius: 8px;
  display: block;
  text-decoration: none;
  color: var(--text-primary);
  transition: background 0.12s;
}
.kb-search-item:hover {
  background: var(--accent-light);
  color: var(--accent);
}
.kb-search-item-title {
  font-weight: 600;
  font-size: 0.875rem;
  margin-bottom: 0.2rem;
}
.kb-search-item-snippet {
  font-size: 0.775rem;
  color: var(--text-muted);
}

@media (max-width: 1024px) {
  .kb-toc { display: none; }
}
`;
  },
  renderScripts() {
    return ``;
  },
  renderPage(context) {
    const { currentPage, siteTitle, baseUrl, navigation, manifest } = context;
    const bodyHtml = renderMarkdownToHtml(currentPage.content);
    const fm = currentPage.frontmatter || {};
    const pageIcon = fm.icon || "";
    const resolveHref = (item) => {
      if (item.href) {
        if (item.href.startsWith("http://") || item.href.startsWith("https://") || item.href.startsWith("mailto:") || item.href.startsWith("#")) {
          return item.href;
        }
        if (item.href.startsWith("/")) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, "")}${item.href}` : item.href;
        }
        const clean = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const filename = clean === "" || clean === "index" ? "index.html" : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      if (item.sourceId || item.relativePath) {
        const src = (item.sourceId || item.relativePath || "").replace(/^\/+/, "").replace(/\.html$/, "").replace(/\.(md|markdown)$/i, "");
        const filename = src === "" || src === "index" ? "index.html" : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      return "#";
    };
    const isMatchActive = (item) => {
      if (item.sourceId === currentPage.id) return true;
      if (item.relativePath && item.relativePath === currentPage.relativePath) return true;
      if (item.href) {
        const cleanHref = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const cleanCurrent = (currentPage.slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
        if (cleanHref === cleanCurrent || cleanHref === "index" && (cleanCurrent === "" || cleanCurrent === "index")) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, "") === cleanCurrent.replace(/\/index$/, "")) {
          return true;
        }
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(isMatchActive);
      }
      return false;
    };
    const renderNavTree2 = (items, depth = 0) => {
      return items.filter((i) => !i.hidden).map((item) => {
        const iconSpan = item.icon ? `<span class="kb-item-icon">${item.icon}</span>` : "";
        const badgeSpan = item.badge ? `<span class="nav-badge" style="margin-left:auto;font-size:0.65rem;font-weight:700;padding:0.1rem 0.35rem;border-radius:4px;background:var(--accent-light);color:var(--accent);">${item.badge}</span>` : "";
        if (item.children && item.children.length > 0) {
          const hasActiveChild = isMatchActive(item);
          return `
              <details class="kb-section ${hasActiveChild ? "section-active" : ""}" open>
                <summary class="kb-section-header">
                  <span class="kb-section-title">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="kb-toggle-arrow">\u25BE</span>
                  </span>
                </summary>
                <div class="kb-section-children" style="padding-left: ${depth > 0 ? "0.75rem" : "0.5rem"}">
                  ${renderNavTree2(item.children, depth + 1)}
                </div>
              </details>
            `;
        }
        const href = resolveHref(item);
        const isActive = isMatchActive(item);
        return `
            <a href="${href}" class="kb-nav-link ${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>
              <span style="display:inline-flex;align-items:center;gap:0.4rem;">
                ${iconSpan}
                <span>${item.title}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
      }).join("");
    };
    const renderToc = (headings) => {
      if (!headings || headings.length === 0) return "";
      const items = headings.filter((h) => h.level >= 2 && h.level <= 3);
      if (items.length === 0) return "";
      return `
        <div class="kb-toc">
          <div class="kb-toc-title">${escapeHtml3(context.dict?.onThisPage || "On this page")}</div>
          <ul class="kb-toc-list">
            ${items.map(
        (h) => `<li class="kb-toc-item level-${h.level}">
                    <a href="#${h.id}">${h.title}</a>
                  </li>`
      ).join("")}
          </ul>
        </div>
      `;
    };
    const wordCount = currentPage.readingTime?.words || (currentPage.content ? currentPage.content.split(/\s+/).length : 0);
    const readingMinutes = currentPage.readingTime?.minutes || Math.max(1, Math.ceil(wordCount / 200));
    const lang = context.currentLocale?.lang || context.currentLocale?.code || "en";
    const dir = context.currentLocale?.dir || "ltr";
    return `<!DOCTYPE html>
<html lang="${escapeHtml3(lang)}" dir="${escapeHtml3(dir)}">
<head>
  ${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}
  <div class="kb-layout">
    <!-- Left Navigation Tree -->
    <aside class="kb-sidebar hb-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted);">${escapeHtml3(context.dict?.chapters || context.dict?.documentation || "Chapters")}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <nav class="kb-nav-tree">
        ${renderNavTree2(navigation)}
      </nav>
    </aside>

    <!-- Main Reader Area -->
    <main class="kb-main">
      <div class="kb-body-container">
        <div class="kb-content-wrapper">
          ${renderBreadcrumbs(context)}
          <h1 class="kb-doc-title">
            ${pageIcon ? `<span>${pageIcon}</span>` : ""}
            <span>${currentPage.title}</span>
          </h1>

          ${currentPage.description ? `<div class="kb-doc-desc">${currentPage.description}</div>` : ""}

          <div class="kb-meta-bar">
            <span class="kb-meta-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg><span>${(context.dict?.readingTime || "{min} min read").replace("{min}", String(readingMinutes))}</span></span>
            <span class="kb-meta-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg><span>${(context.dict?.words || "{count} words").replace("{count}", String(wordCount))}</span></span>
            ${fm.category ? `<span class="kb-meta-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"></path><path d="M7 7h.01"></path></svg><span>${escapeHtml3(fm.category)}</span></span>` : ""}
          </div>

          <article class="kb-prose">
            ${bodyHtml}
          </article>
          ${renderPagination(context)}
        </div>

        <!-- Floating Table of Contents -->
        ${renderToc(currentPage.toc)}
      </div>
    </main>
  </div>

  ${renderSearchModal(context.dict)}
  <script>
    ${getBaseClientBundle({
      baseUrl,
      searchIndex: manifest.searchIndex,
      searchIndexUrl: context.currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, "") : ""}/search-index-${context.currentLocale.code}.json` : void 0,
      dict: context.dict
    })}
  </script>
</body>
</html>`;
  }
};

// src/generator/themes/developer.ts
var developerTheme = {
  meta: {
    id: "developer",
    name: "Developer Hub",
    description: "Clean developer-first technical documentation layout with top search header, grouped category sidebars, and code syntax cards.",
    category: "docs",
    version: "1.0.0",
    author: "Markdown Content Engine"
  },
  renderStyles() {
    return `
:root, [data-theme="light"] {
  --bg-primary: #ffffff;
  --bg-subtle: #fafafa;
  --bg-sidebar: #ffffff;
  --text-primary: #171717;
  --text-secondary: #404040;
  --text-muted: #737373;
  --border-color: #e5e5e5;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-light: #eff6ff;
  --code-bg: #f5f5f5;
  --badge-bg: #f3f4f6;
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, Menlo, Monaco, Consolas, monospace;
}

${getMermaidStyles2()}
${getResponsiveNavigationStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getBreadcrumbsStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

[data-theme="dark"] {
  --bg-primary: #0a0a0a;
  --bg-subtle: #121212;
  --bg-sidebar: #0a0a0a;
  --text-primary: #ededed;
  --text-secondary: #a1a1aa;
  --text-muted: #71717a;
  --border-color: #262626;
  --accent: #3b82f6;
  --accent-hover: #60a5fa;
  --accent-light: #172554;
  --code-bg: #171717;
  --badge-bg: #27272a;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  transition: background-color 0.2s ease, color 0.2s ease;
}

/* Top Navigation Bar */
.dev-topbar {
  height: 60px;
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-primary);
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
}

.dev-brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  font-size: 1.05rem;
  color: var(--text-primary);
  text-decoration: none;
}
.dev-logo-badge {
  background: var(--accent);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.2rem 0.45rem;
  border-radius: 6px;
  letter-spacing: 0.05em;
}

.dev-top-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.dev-search-btn {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: var(--bg-subtle);
  border: 1px solid var(--border-color);
  padding: 0.4rem 0.8rem;
  border-radius: 8px;
  font-size: 0.8125rem;
  color: var(--text-muted);
  cursor: pointer;
  min-width: 220px;
  justify-content: space-between;
  font-family: inherit;
}
.dev-search-btn:hover {
  border-color: var(--text-muted);
}
.dev-kbd {
  font-size: 0.7rem;
  background: var(--code-bg);
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  font-family: var(--font-mono);
}

/* App Container */
.dev-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 60px);
}

/* Left Sidebar */
.dev-sidebar {
  width: 270px;
  border-right: 1px solid var(--border-color);
  padding: 1.5rem 1rem;
  position: sticky;
  top: 60px;
  height: calc(100vh - 60px);
  overflow-y: auto;
  flex-shrink: 0;
}

details.dev-nav-group {
  margin-bottom: 1.25rem;
}
details.dev-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.dev-nav-group summary::-webkit-details-marker {
  display: none;
}
.dev-group-label {
  font-size: 0.725rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  padding: 0.35rem 0.6rem;
  margin-bottom: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 6px;
  transition: background 0.15s;
}
.dev-group-label:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}
.dev-toggle-icon {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  color: var(--text-muted);
}
details.dev-nav-group[open] > summary .dev-toggle-icon {
  transform: rotate(0deg);
}
details.dev-nav-group:not([open]) > summary .dev-toggle-icon {
  transform: rotate(-90deg);
}
.dev-group-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.dev-nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.65rem;
  font-size: 0.84rem;
  color: var(--text-secondary);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
  font-weight: 500;
}
.dev-nav-item:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}
.dev-nav-item.active {
  background: var(--accent-light);
  color: var(--accent);
  font-weight: 600;
}
.dev-badge {
  font-size: 0.65rem;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: var(--badge-bg);
  color: var(--text-muted);
  font-weight: 600;
}

/* Main Doc Center */
.dev-content {
  flex: 1;
  min-width: 0;
  padding: 2.5rem 3rem;
  max-width: 820px;
}

.dev-page-title {
  font-size: 2.25rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  margin-bottom: 0.75rem;
  color: var(--text-primary);
}
.dev-page-lead {
  font-size: 1.1rem;
  color: var(--text-muted);
  line-height: 1.6;
  margin-bottom: 2rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--border-color);
}

/* Prose Typography */
.dev-prose {
  color: var(--text-secondary);
  font-size: 0.96rem;
  line-height: 1.7;
}
.dev-prose h2 {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  margin: 2.25rem 0 1rem 0;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--border-color);
}
.dev-prose h3 {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 1.5rem 0 0.75rem 0;
}
.dev-prose p { margin-bottom: 1.2rem; }
.dev-prose ul, .dev-prose ol { margin: 0 0 1.2rem 1.4rem; }
.dev-prose li { margin-bottom: 0.35rem; }
.dev-prose pre {
  background: var(--code-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 1.1rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  margin-bottom: 1.4rem;
}
.dev-prose code {
  font-family: var(--font-mono);
  font-size: 0.85em;
  background: var(--code-bg);
  padding: 0.15em 0.35em;
  border-radius: 4px;
  color: var(--accent);
}
.dev-prose pre code {
  padding: 0;
  background: transparent;
  color: inherit;
}
.dev-prose blockquote {
  border-left: 3px solid var(--accent);
  padding: 0.75rem 1rem;
  background: var(--bg-subtle);
  border-radius: 0 8px 8px 0;
  margin-bottom: 1.25rem;
}
.dev-prose del { text-decoration: line-through; opacity: 0.7; }
.dev-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.dev-prose kbd { font-family: var(--font-mono); font-size: 0.8em; background: var(--code-bg); border: 1px solid var(--border-color); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
}
.table-container table, .dev-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
}
.table-container th, .table-container td, .dev-prose th, .dev-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--border-color);
  text-align: left;
}
.table-container th, .dev-prose th {
  background: var(--bg-subtle);
  font-weight: 600;
  color: var(--text-primary);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--accent); }

/* Callouts / Admonitions */
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-color); background: var(--bg-subtle); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #3b82f6; }
.callout-info .callout-title { color: #3b82f6; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); font-size: 0.85rem; color: var(--text-muted); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }

/* Right TOC */
.dev-toc {
  width: 220px;
  position: sticky;
  top: 80px;
  height: fit-content;
  max-height: calc(100vh - 100px);
  overflow-y: auto;
  padding-left: 1.5rem;
  margin-top: 2.5rem;
  flex-shrink: 0;
}
.dev-toc-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 0.75rem;
  letter-spacing: 0.05em;
}
.dev-toc a {
  display: block;
  font-size: 0.8125rem;
  color: var(--text-muted);
  text-decoration: none;
  margin-bottom: 0.4rem;
  transition: color 0.12s;
}
.dev-toc a:hover { color: var(--accent); }

/* Search Modal */
.dev-search-modal {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  z-index: 100;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;
}
.dev-search-modal.active { display: flex; }
.dev-search-box {
  width: 100%;
  max-width: 560px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  overflow: hidden;
}
.dev-search-input {
  width: 100%;
  padding: 1rem 1.25rem;
  font-size: 0.95rem;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  outline: none;
}
.dev-search-results {
  max-height: 350px;
  overflow-y: auto;
  padding: 0.5rem;
}
.dev-search-result {
  padding: 0.75rem 1rem;
  border-radius: 6px;
  display: block;
  text-decoration: none;
  color: var(--text-primary);
}
.dev-search-result:hover {
  background: var(--accent-light);
  color: var(--accent);
}
.dev-search-title { font-weight: 600; font-size: 0.875rem; }
.dev-search-snippet { font-size: 0.75rem; color: var(--text-muted); margin-top: 2px; }

@media (max-width: 1024px) {
  .dev-toc { display: none; }
}
`;
  },
  renderScripts() {
    return ``;
  },
  renderPage(context) {
    const { currentPage, siteTitle, baseUrl, navigation, manifest } = context;
    const bodyHtml = renderMarkdownToHtml(currentPage.content);
    const fm = currentPage.frontmatter || {};
    const resolveHref = (item) => {
      if (item.href) {
        if (item.href.startsWith("http://") || item.href.startsWith("https://") || item.href.startsWith("mailto:") || item.href.startsWith("#")) {
          return item.href;
        }
        if (item.href.startsWith("/")) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, "")}${item.href}` : item.href;
        }
        const clean = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const filename = clean === "" || clean === "index" ? "index.html" : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      if (item.sourceId || item.relativePath) {
        const src = (item.sourceId || item.relativePath || "").replace(/^\/+/, "").replace(/\.html$/, "").replace(/\.(md|markdown)$/i, "");
        const filename = src === "" || src === "index" ? "index.html" : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      return "#";
    };
    const isMatchActive = (item) => {
      if (item.sourceId === currentPage.id) return true;
      if (item.relativePath && item.relativePath === currentPage.relativePath) return true;
      if (item.href) {
        const cleanHref = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const cleanCurrent = (currentPage.slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
        if (cleanHref === cleanCurrent || cleanHref === "index" && (cleanCurrent === "" || cleanCurrent === "index")) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, "") === cleanCurrent.replace(/\/index$/, "")) {
          return true;
        }
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(isMatchActive);
      }
      return false;
    };
    const renderNav = (items) => {
      return items.filter((i) => !i.hidden).map((item) => {
        const iconSpan = item.icon ? `<span class="dev-icon" style="margin-right:0.35rem;">${item.icon}</span>` : "";
        const badgeSpan = item.badge ? `<span class="dev-badge">${item.badge}</span>` : "";
        if (item.children && item.children.length > 0) {
          const hasActiveChild = isMatchActive(item);
          return `
              <details class="dev-nav-group" ${hasActiveChild ? "open" : "open"}>
                <summary class="dev-group-label">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="dev-toggle-icon">\u25BE</span>
                  </span>
                </summary>
                <div class="dev-group-children">
                  ${item.children.filter((child) => !child.hidden).map((child) => {
            const href2 = resolveHref(child);
            const isActive2 = isMatchActive(child);
            const childIcon = child.icon ? `<span class="dev-icon" style="margin-right:0.35rem;">${child.icon}</span>` : "";
            const childBadge = child.badge ? `<span class="dev-badge">${child.badge}</span>` : "";
            return `
                        <a href="${href2}" class="dev-nav-item ${isActive2 ? "active" : ""}"${isActive2 ? ' aria-current="page"' : ""}>
                          <span style="display:inline-flex;align-items:center;">
                            ${childIcon}
                            <span>${child.title}</span>
                          </span>
                          ${childBadge}
                        </a>
                      `;
          }).join("")}
                </div>
              </details>
            `;
        }
        const href = resolveHref(item);
        const isActive = isMatchActive(item);
        return `
            <a href="${href}" class="dev-nav-item ${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>
              <span style="display:inline-flex;align-items:center;">
                ${iconSpan}
                <span>${item.title}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
      }).join("");
    };
    const tocTitle = context.dict?.onThisPage || "On this page";
    const renderToc = (headings) => {
      if (!headings || headings.length === 0) return "";
      const items = headings.filter((h) => h.level === 2);
      if (items.length === 0) return "";
      return `
        <div class="dev-toc">
          <div class="dev-toc-title">${escapeHtml3(tocTitle)}</div>
          ${items.map((h) => `<a href="#${h.id}">${h.title}</a>`).join("")}
        </div>
      `;
    };
    const lang = context.currentLocale?.lang || context.currentLocale?.code || "en";
    const dir = context.currentLocale?.dir || "ltr";
    const searchIndexUrl = context.currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, "") : ""}/search-index-${context.currentLocale.code}.json` : void 0;
    return `<!DOCTYPE html>
<html lang="${escapeHtml3(lang)}" dir="${escapeHtml3(dir)}">
<head>
  ${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}

  <div class="dev-layout">
    <!-- Left Sidebar -->
    <aside class="dev-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted);">${escapeHtml3(context.dict?.documentation || "Navigation")}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>
      ${renderNav(navigation)}
    </aside>

    <!-- Center Content -->
    <main class="dev-content">
      ${renderBreadcrumbs(context)}
      <h1 class="dev-page-title">${currentPage.title}</h1>
      ${currentPage.description ? `<p class="dev-page-lead">${currentPage.description}</p>` : ""}

      <article class="dev-prose">
        ${bodyHtml}
      </article>
      ${renderPagination(context)}
    </main>

    <!-- Right TOC -->
    ${renderToc(currentPage.toc)}
  </div>

  ${renderSearchModal(context.dict)}
  <script>
    ${getBaseClientBundle({ baseUrl, searchIndex: manifest.searchIndex, searchIndexUrl, dict: context.dict })}
  </script>
</body>
</html>`;
  }
};

// src/generator/themes/minimal-stream.ts
var minimalStreamTheme = {
  meta: {
    id: "minimal-stream",
    name: "Minimal Stream",
    description: "Ultra-fast, lightweight reading experience with accordion navigation, breadcrumbs, and sequential next/previous footer cards.",
    category: "minimal",
    version: "1.0.0",
    author: "Markdown Content Engine"
  },
  renderStyles() {
    return `
:root, [data-theme="light"] {
  --bg-page: #ffffff;
  --bg-aside: #fafafa;
  --text-main: #18181b;
  --text-dim: #71717a;
  --line-color: #f4f4f5;
  --border-subtle: #e4e4e7;
  --brand: #10b981;
  --brand-light: #ecfdf5;
  --font: -apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-code: ui-monospace, SFMono-Regular, monospace;
}

${getMermaidStyles2()}
${getResponsiveNavigationStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getBreadcrumbsStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

[data-theme="dark"] {
  --bg-page: #09090b;
  --bg-aside: #121215;
  --text-main: #f4f4f5;
  --text-dim: #a1a1aa;
  --line-color: #27272a;
  --border-subtle: #27272a;
  --brand: #34d399;
  --brand-light: #064e3b;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-page);
  color: var(--text-main);
  font-family: var(--font);
  line-height: 1.65;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.ms-wrap {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Sidebar */
.ms-aside {
  width: 270px;
  background: var(--bg-aside);
  border-right: 1px solid var(--border-subtle);
  padding: 1.25rem 1rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.ms-brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-subtle);
}
.ms-brand-link {
  font-weight: 700;
  font-size: 1rem;
  color: var(--text-main);
  text-decoration: none;
}
.ms-search-input {
  width: 100%;
  padding: 0.4rem 0.6rem;
  font-size: 0.8rem;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-page);
  color: var(--text-main);
  margin-bottom: 1rem;
  outline: none;
}

details.ms-nav-group {
  margin-bottom: 1rem;
}
details.ms-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.ms-nav-group summary::-webkit-details-marker {
  display: none;
}
.ms-nav-title {
  font-size: 0.725rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-dim);
  margin-bottom: 0.25rem;
  padding: 0.35rem 0.4rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 4px;
  transition: background 0.15s;
}
.ms-nav-title:hover {
  background: var(--line-color);
  color: var(--text-main);
}
.ms-toggle-arrow {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  color: var(--text-dim);
}
details.ms-nav-group[open] > summary .ms-toggle-arrow {
  transform: rotate(0deg);
}
details.ms-nav-group:not([open]) > summary .ms-toggle-arrow {
  transform: rotate(-90deg);
}
.ms-nav-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.ms-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4rem 0.6rem;
  font-size: 0.835rem;
  color: var(--text-dim);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
}
.ms-link:hover {
  background: var(--line-color);
  color: var(--text-main);
}
.ms-link.active {
  background: var(--brand-light);
  color: var(--brand);
  font-weight: 600;
}
.ms-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9em;
  margin-right: 0.35rem;
}
.ms-badge {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  background: var(--brand-light);
  color: var(--brand);
}

/* Core Document Area */
.ms-main {
  flex: 1;
  min-width: 0;
  padding: 2.5rem 3rem;
  max-width: 820px;
  margin: 0 auto;
}

.ms-breadcrumb {
  font-size: 0.8rem;
  color: var(--text-dim);
  margin-bottom: 1.5rem;
}
.ms-title {
  font-size: 2.2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}
.ms-desc {
  font-size: 1.1rem;
  color: var(--text-dim);
  margin-bottom: 2rem;
  line-height: 1.5;
}

.ms-prose {
  color: var(--text-main);
  font-size: 0.95rem;
  line-height: 1.75;
}
.ms-prose h2 {
  font-size: 1.45rem;
  font-weight: 700;
  margin: 2rem 0 1rem 0;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--border-subtle);
}
.ms-prose h3 {
  font-size: 1.15rem;
  font-weight: 600;
  margin: 1.5rem 0 0.75rem 0;
}
.ms-prose p { margin-bottom: 1.25rem; }
.ms-prose ul, .ms-prose ol { margin: 0 0 1.25rem 1.5rem; }
.ms-prose li { margin-bottom: 0.35rem; }
.ms-prose pre {
  background: var(--bg-aside);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 1rem;
  overflow-x: auto;
  font-family: var(--font-code);
  font-size: 0.85rem;
  margin-bottom: 1.5rem;
}
.ms-prose code {
  font-family: var(--font-code);
  font-size: 0.85em;
  background: var(--bg-aside);
  padding: 0.15em 0.35em;
  border-radius: 4px;
}
.ms-prose pre code {
  padding: 0;
  background: transparent;
}
.ms-prose blockquote {
  border-left: 3px solid var(--brand);
  padding: 0.6rem 1rem;
  background: var(--brand-light);
  border-radius: 0 8px 8px 0;
  margin-bottom: 1.25rem;
  font-style: italic;
}
.ms-prose del { text-decoration: line-through; opacity: 0.7; }
.ms-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.ms-prose kbd { font-family: var(--font-code); font-size: 0.8em; background: var(--bg-aside); border: 1px solid var(--border-subtle); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
}
.table-container table, .ms-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
  font-size: 0.9rem;
}
.table-container th, .table-container td, .ms-prose th, .ms-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--border-subtle);
  text-align: left;
}
.table-container th, .ms-prose th {
  background: var(--bg-aside);
  font-weight: 600;
  color: var(--text-main);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--brand); }

/* Callouts / Admonitions */
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-subtle); background: var(--bg-aside); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #0284c7; }
.callout-info .callout-title { color: #0284c7; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-subtle); font-size: 0.85rem; color: var(--text-dim); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }
`;
  },
  renderScripts() {
    return ``;
  },
  renderPage(context) {
    const { currentPage, baseUrl, navigation, manifest } = context;
    const bodyHtml = renderMarkdownToHtml(currentPage.content);
    const resolveHref = (item) => {
      if (item.href) {
        if (item.href.startsWith("http://") || item.href.startsWith("https://") || item.href.startsWith("mailto:") || item.href.startsWith("#")) {
          return item.href;
        }
        if (item.href.startsWith("/")) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, "")}${item.href}` : item.href;
        }
        const clean = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const filename = clean === "" || clean === "index" ? "index.html" : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      if (item.sourceId || item.relativePath) {
        const src = (item.sourceId || item.relativePath || "").replace(/^\/+/, "").replace(/\.html$/, "").replace(/\.(md|markdown)$/i, "");
        const filename = src === "" || src === "index" ? "index.html" : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      return "#";
    };
    const isMatchActive = (item) => {
      if (item.sourceId === currentPage.id) return true;
      if (item.relativePath && item.relativePath === currentPage.relativePath) return true;
      if (item.href) {
        const cleanHref = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const cleanCurrent = (currentPage.slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
        if (cleanHref === cleanCurrent || cleanHref === "index" && (cleanCurrent === "" || cleanCurrent === "index")) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, "") === cleanCurrent.replace(/\/index$/, "")) {
          return true;
        }
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(isMatchActive);
      }
      return false;
    };
    const renderNav = (items) => {
      return items.filter((i) => !i.hidden).map((item) => {
        const iconSpan = item.icon ? `<span class="ms-icon">${item.icon}</span>` : "";
        const badgeSpan = item.badge ? `<span class="ms-badge">${item.badge}</span>` : "";
        if (item.children && item.children.length > 0) {
          const hasActiveChild = isMatchActive(item);
          return `
              <details class="ms-nav-group" ${hasActiveChild ? "open" : "open"}>
                <summary class="ms-nav-title">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="ms-toggle-arrow">\u25BE</span>
                  </span>
                </summary>
                <div class="ms-nav-children">
                  ${item.children.filter((c) => !c.hidden).map((c) => {
            const href2 = resolveHref(c);
            const isActive2 = isMatchActive(c);
            const childIcon = c.icon ? `<span class="ms-icon">${c.icon}</span>` : "";
            const childBadge = c.badge ? `<span class="ms-badge">${c.badge}</span>` : "";
            return `
                        <a href="${href2}" class="ms-link ${isActive2 ? "active" : ""}"${isActive2 ? ' aria-current="page"' : ""}>
                          <span style="display:inline-flex;align-items:center;">
                            ${childIcon}
                            <span>${c.title}</span>
                          </span>
                          ${childBadge}
                        </a>
                      `;
          }).join("")}
                </div>
              </details>
            `;
        }
        const href = resolveHref(item);
        const isActive = isMatchActive(item);
        return `
            <a href="${href}" class="ms-link ${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>
              <span style="display:inline-flex;align-items:center;">
                ${iconSpan}
                <span>${item.title}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
      }).join("");
    };
    const lang = context.currentLocale?.lang || context.currentLocale?.code || "en";
    const dir = context.currentLocale?.dir || "ltr";
    return `<!DOCTYPE html>
<html lang="${escapeHtml3(lang)}" dir="${escapeHtml3(dir)}">
<head>
  ${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}
  <div class="ms-wrap">
    <!-- Left Minimal Sidebar -->
    <aside class="ms-aside stream-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-dim);">${escapeHtml3(context.dict?.navigation || context.dict?.documentation || "Index")}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <nav>
        ${renderNav(navigation)}
      </nav>
    </aside>

    <!-- Main Content Reader -->
    <main class="ms-main">
      ${renderBreadcrumbs(context)}
      <h1 class="ms-title">${currentPage.title}</h1>
      ${currentPage.description ? `<p class="ms-desc">${currentPage.description}</p>` : ""}

      <article class="ms-prose">
        ${bodyHtml}
      </article>

      ${renderPagination(context)}
    </main>
  </div>
  ${renderSearchModal(context.dict)}
  <script>
    ${getBaseClientBundle({
      baseUrl,
      searchIndex: manifest.searchIndex,
      searchIndexUrl: context.currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, "") : ""}/search-index-${context.currentLocale.code}.json` : void 0,
      dict: context.dict
    })}
  </script>
</body>
</html>`;
  }
};

// src/generator/themes/api-console.ts
var apiConsoleTheme = {
  meta: {
    id: "api-console",
    name: "API Reference Console",
    description: "Interactive multi-column documentation for APIs, SDKs, and platform specifications with code panels and parameter tables.",
    category: "docs",
    version: "1.0.0",
    author: "Markdown Content Engine"
  },
  renderStyles() {
    return `
:root, [data-theme="light"] {
  --bg-page: #f8fafc;
  --bg-sidebar: #0f172a;
  --bg-content: #ffffff;
  --bg-panel: #0b0f19;
  --text-main: #0f172a;
  --text-dim: #64748b;
  --text-sidebar: #cbd5e1;
  --border-line: #e2e8f0;
  --primary: #0284c7;
  --primary-light: #e0f2fe;
  --font-base: system-ui, -apple-system, sans-serif;
  --font-code: ui-monospace, Menlo, Monaco, monospace;
}

${getMermaidStyles2()}
${getResponsiveNavigationStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getBreadcrumbsStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

[data-theme="dark"] {
  --bg-page: #020617;
  --bg-sidebar: #020617;
  --bg-content: #0f172a;
  --bg-panel: #020617;
  --text-main: #f8fafc;
  --text-dim: #94a3b8;
  --text-sidebar: #94a3b8;
  --border-line: #1e293b;
  --primary: #38bdf8;
  --primary-light: #075985;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-page);
  color: var(--text-main);
  font-family: var(--font-base);
  line-height: 1.6;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.api-layout {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Left Sidebar (Dark Console Theme) */
.api-sidebar {
  width: 280px;
  background: var(--bg-sidebar);
  color: var(--text-sidebar);
  border-right: 1px solid var(--border-line);
  padding: 1.5rem 1rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.api-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.1rem;
  font-weight: 700;
  color: #ffffff;
  text-decoration: none;
  margin-bottom: 1.5rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
.api-badge {
  font-size: 0.65rem;
  background: #38bdf8;
  color: #000;
  padding: 0.15rem 0.4rem;
  border-radius: 4px;
  font-weight: 800;
}

details.api-nav-group {
  margin-bottom: 1.25rem;
}
details.api-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.api-nav-group summary::-webkit-details-marker {
  display: none;
}
.api-group-title {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  margin-bottom: 0.25rem;
  padding: 0.35rem 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 6px;
  transition: background 0.15s;
}
.api-group-title:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #94a3b8;
}
.api-toggle-icon {
  font-size: 0.65rem;
  color: #64748b;
  transition: transform 0.2s ease;
}
details.api-nav-group[open] > summary .api-toggle-icon {
  transform: rotate(0deg);
}
details.api-nav-group:not([open]) > summary .api-toggle-icon {
  transform: rotate(-90deg);
}
.api-group-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.api-nav-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  color: var(--text-sidebar);
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.12s;
}
.api-nav-link:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}
.api-nav-link.active {
  background: rgba(56, 189, 248, 0.15);
  color: #38bdf8;
  font-weight: 600;
}

.api-method {
  font-family: var(--font-code);
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
}
.api-method.get { background: #065f46; color: #34d399; }
.api-method.post { background: #1e40af; color: #93c5fd; }
.api-method.put { background: #854d0e; color: #fde047; }
.api-method.patch { background: #6b21a8; color: #d8b4fe; }
.api-method.delete { background: #991b1b; color: #fca5a5; }

/* Main Split View */
.api-split {
  flex: 1;
  display: flex;
  min-width: 0;
}

/* Middle Column: Prose & Specs */
.api-prose-col {
  flex: 1;
  min-width: 0;
  max-width: 680px;
  padding: 2.5rem 3rem;
  background: var(--bg-content);
}
.api-title {
  font-size: 2.2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}
.api-desc {
  font-size: 1.05rem;
  color: var(--text-dim);
  margin-bottom: 2rem;
  line-height: 1.5;
}

.api-prose {
  color: var(--text-main);
  font-size: 0.95rem;
  line-height: 1.7;
}
.api-prose h2 {
  font-size: 1.35rem;
  font-weight: 700;
  margin: 2rem 0 0.75rem 0;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--border-line);
}
.api-prose p { margin-bottom: 1.1rem; }
.api-prose del { text-decoration: line-through; opacity: 0.7; }
.api-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.api-prose kbd { font-family: var(--font-code); font-size: 0.8em; background: var(--bg-page); border: 1px solid var(--border-line); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--border-line);
  border-radius: 8px;
}
.table-container table, .api-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
  font-size: 0.875rem;
}
.table-container th, .table-container td, .api-prose th, .api-prose td {
  padding: 0.6rem 0.8rem;
  border-bottom: 1px solid var(--border-line);
  text-align: left;
}
.table-container th, .api-prose th {
  background: var(--bg-page);
  font-weight: 600;
  color: var(--text-main);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--primary); }

/* Callouts / Admonitions */
.callout { border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--border-line); background: var(--bg-page); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #0284c7; }
.callout-info .callout-title { color: #0284c7; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border-line); font-size: 0.85rem; color: var(--text-dim); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }

/* Right Column: Code & Response Sandbox */
.api-code-col {
  width: 440px;
  background: var(--bg-panel);
  color: #f8fafc;
  padding: 2.5rem 1.5rem;
  overflow-y: auto;
  position: sticky;
  top: 0;
  height: 100vh;
  flex-shrink: 0;
}
.api-panel-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  margin-bottom: 1.5rem;
  overflow: hidden;
}
.api-panel-header {
  padding: 0.5rem 0.75rem;
  background: rgba(255, 255, 255, 0.06);
  font-size: 0.75rem;
  font-weight: 600;
  font-family: var(--font-code);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #cbd5e1;
}
.api-panel-body {
  padding: 0.85rem;
  font-family: var(--font-code);
  font-size: 0.8rem;
  overflow-x: auto;
  color: #93c5fd;
}

@media (max-width: 1200px) {
  .api-code-col { display: none; }
}
`;
  },
  renderScripts(baseUrl = "") {
    return getBaseClientBundle({ baseUrl });
  },
  renderPage(context) {
    const { currentPage, siteTitle, baseUrl, navigation, manifest } = context;
    const bodyHtml = renderMarkdownToHtml(currentPage.content);
    const fm = currentPage.frontmatter || {};
    const resolveHref = (item) => {
      if (item.href) {
        if (item.href.startsWith("http://") || item.href.startsWith("https://") || item.href.startsWith("mailto:") || item.href.startsWith("#")) {
          return item.href;
        }
        if (item.href.startsWith("/")) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, "")}${item.href}` : item.href;
        }
        const clean = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const filename = clean === "" || clean === "index" ? "index.html" : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      if (item.sourceId || item.relativePath) {
        const src = (item.sourceId || item.relativePath || "").replace(/^\/+/, "").replace(/\.html$/, "").replace(/\.(md|markdown)$/i, "");
        const filename = src === "" || src === "index" ? "index.html" : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      return "#";
    };
    const isMatchActive = (item) => {
      if (item.sourceId === currentPage.id) return true;
      if (item.relativePath && item.relativePath === currentPage.relativePath) return true;
      if (item.href) {
        const cleanHref = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const cleanCurrent = (currentPage.slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
        if (cleanHref === cleanCurrent || cleanHref === "index" && (cleanCurrent === "" || cleanCurrent === "index")) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, "") === cleanCurrent.replace(/\/index$/, "")) {
          return true;
        }
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(isMatchActive);
      }
      return false;
    };
    const renderNav = (items) => {
      return items.filter((i) => !i.hidden).map((item) => {
        const iconSpan = item.icon ? `<span class="api-icon" style="margin-right:0.35rem;">${item.icon}</span>` : "";
        const badgeSpan = item.badge ? `<span class="api-method ${(item.badge || "").toLowerCase()}">${item.badge}</span>` : "";
        if (item.children && item.children.length > 0) {
          const hasActiveChild = isMatchActive(item);
          return `
              <details class="api-nav-group" ${hasActiveChild ? "open" : "open"}>
                <summary class="api-group-title">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="api-toggle-icon">\u25BE</span>
                  </span>
                </summary>
                <div class="api-group-children">
                  ${item.children.filter((c) => !c.hidden).map((c) => {
            const href2 = resolveHref(c);
            const isActive2 = isMatchActive(c);
            const childIcon = c.icon ? `<span class="api-icon" style="margin-right:0.35rem;">${c.icon}</span>` : "";
            const childBadge = c.badge ? `<span class="api-method ${c.badge.toLowerCase()}">${c.badge}</span>` : "";
            return `
                        <a href="${href2}" class="api-nav-link ${isActive2 ? "active" : ""}"${isActive2 ? ' aria-current="page"' : ""}>
                          <span style="display:inline-flex;align-items:center;">
                            ${childIcon}
                            <span>${c.title}</span>
                          </span>
                          ${childBadge}
                        </a>
                      `;
          }).join("")}
                </div>
              </details>
            `;
        }
        const href = resolveHref(item);
        const isActive = isMatchActive(item);
        return `
            <a href="${href}" class="api-nav-link ${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>
              <span style="display:inline-flex;align-items:center;">
                ${iconSpan}
                <span>${item.title}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
      }).join("");
    };
    const endpointPath = fm.endpoint || `/${currentPage.slug || "api/v1"}`;
    const wordCount = currentPage.readingTime?.words || (currentPage.content ? currentPage.content.split(/\s+/).length : 0);
    const lang = context.currentLocale?.lang || context.currentLocale?.code || "en";
    const dir = context.currentLocale?.dir || "ltr";
    return `<!DOCTYPE html>
<html lang="${escapeHtml3(lang)}" dir="${escapeHtml3(dir)}">
<head>
  ${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}
  <div class="api-layout">
    <!-- Left Dark Navigation Sidebar -->
    <aside class="api-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-sidebar);">${escapeHtml3(context.dict?.apiReference || context.dict?.documentation || "Endpoints")}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <nav>
        ${renderNav(navigation)}
      </nav>
    </aside>

    <!-- Split Screen Core Area -->
    <div class="api-split">
      <!-- Middle Prose Specification -->
      <main class="api-prose-col">
        ${renderBreadcrumbs(context)}
        <h1 class="api-title">${currentPage.title}</h1>
        ${currentPage.description ? `<p class="api-desc">${currentPage.description}</p>` : ""}

        <article class="api-prose">
          ${bodyHtml}
        </article>
        ${renderPagination(context)}
      </main>

      <!-- Right Interactive Code Rail -->
      <aside class="api-code-col">
        <div class="api-panel-card">
          <div class="api-panel-header">
            <span>${escapeHtml3(context.dict?.request || "REQUEST")}</span>
            <span>HTTP 1.1</span>
          </div>
          <pre class="api-panel-body"><code>GET ${endpointPath} HTTP/1.1
Host: api.example.com
Authorization: Bearer &lt;token&gt;
Accept: application/json</code></pre>
        </div>

        <div class="api-panel-card">
          <div class="api-panel-header">
            <span>${escapeHtml3(context.dict?.response || "RESPONSE")}</span>
            <span style="color:#34d399;">200 OK</span>
          </div>
          <pre class="api-panel-body" style="color:#a7f3d0;"><code>{
  "status": "success",
  "document": "${currentPage.id}",
  "title": "${currentPage.title.replace(/"/g, '\\"')}",
  "slug": "${currentPage.slug}",
  "words": ${wordCount}
}</code></pre>
        </div>
      </aside>
    </div>
  </div>
  ${renderSearchModal(context.dict)}
  <script>
    ${getBaseClientBundle({
      baseUrl,
      searchIndex: manifest.searchIndex,
      searchIndexUrl: context.currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, "") : ""}/search-index-${context.currentLocale.code}.json` : void 0,
      dict: context.dict
    })}
  </script>
</body>
</html>`;
  }
};

// src/generator/themes/workspace.ts
var workspaceTheme = {
  meta: {
    id: "workspace",
    name: "Workspace Canvas",
    description: "Minimalist glassmorphic workspace layout with translucent sidebar, cover headers, dynamic property chips, and subtle border accents.",
    category: "minimal",
    version: "1.0.0",
    author: "Markdown Content Engine"
  },
  renderStyles() {
    return `
:root, [data-theme="light"] {
  --canvas-bg: #fbfbfa;
  --sidebar-bg: #f7f6f3;
  --surface: #ffffff;
  --text-main: #37352f;
  --text-muted: #787774;
  --line-dim: #e9e9e7;
  --tint: #2383e2;
  --tint-light: #edf5fc;
  --font-doc: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif;
  --font-mono: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
}

${getMermaidStyles2()}
${getResponsiveNavigationStyles()}
${getSearchModalStyles()}
${getCopyButtonStyles()}
${getCodeTabsAndMathStyles()}
${getBreadcrumbsStyles()}
${getPaginationStyles()}
${getReadingEnhancementsStyles()}

[data-theme="dark"] {
  --canvas-bg: #191919;
  --sidebar-bg: #202020;
  --surface: #252525;
  --text-main: #e6e6e5;
  --text-muted: #9b9a97;
  --line-dim: #2f2f2f;
  --tint: #529cca;
  --tint-light: #1b2f3d;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--canvas-bg);
  color: var(--text-main);
  font-family: var(--font-doc);
  line-height: 1.65;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.ws-container {
  display: flex;
  max-width: 1440px;
  margin: 0 auto;
  min-height: calc(100vh - 56px);
}

/* Translucent Workspace Sidebar */
.ws-sidebar {
  width: 270px;
  background: var(--sidebar-bg);
  border-right: 1px solid var(--line-dim);
  padding: 1.25rem 0.85rem;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  overflow-y: auto;
  flex-shrink: 0;
}
.ws-team-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.35rem 0.5rem;
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--text-main);
  margin-bottom: 1.25rem;
  text-decoration: none;
}
.ws-avatar {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: var(--tint);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: bold;
}

details.ws-nav-group {
  margin-top: 0.75rem;
  margin-bottom: 0.5rem;
}
details.ws-nav-group summary {
  list-style: none;
  cursor: pointer;
  user-select: none;
}
details.ws-nav-group summary::-webkit-details-marker {
  display: none;
}
.ws-nav-section-title {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.35rem 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 4px;
  transition: background 0.15s;
}
.ws-nav-section-title:hover {
  background: rgba(0, 0, 0, 0.04);
  color: var(--text-main);
}
.ws-toggle-arrow {
  font-size: 0.65rem;
  transition: transform 0.2s ease;
  color: var(--text-muted);
}
details.ws-nav-group[open] > summary .ws-toggle-arrow {
  transform: rotate(0deg);
}
details.ws-nav-group:not([open]) > summary .ws-toggle-arrow {
  transform: rotate(-90deg);
}
.ws-nav-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.ws-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.35rem 0.6rem;
  font-size: 0.84rem;
  color: var(--text-muted);
  text-decoration: none;
  border-radius: 4px;
  transition: all 0.1s;
}
.ws-item:hover {
  background: rgba(0, 0, 0, 0.04);
  color: var(--text-main);
}
.ws-item.active {
  background: rgba(0, 0, 0, 0.07);
  color: var(--text-main);
  font-weight: 600;
}
.ws-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9em;
  margin-right: 0.35rem;
}
.ws-badge {
  font-size: 0.65rem;
  font-weight: 600;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.06);
  color: var(--text-muted);
}

/* Workspace Canvas Viewport */
.ws-canvas {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.ws-top-banner {
  height: 48px;
  padding: 0 2.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--line-dim);
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.ws-sheet {
  max-width: 780px;
  width: 100%;
  margin: 0 auto;
  padding: 3rem 2rem;
}

.ws-page-icon {
  font-size: 3.25rem;
  margin-bottom: 1rem;
  line-height: 1;
}
.ws-title {
  font-size: 2.35rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-main);
  margin-bottom: 0.75rem;
}

/* Notion-style Properties Table */
.ws-properties-grid {
  display: grid;
  grid-template-columns: 140px 1fr;
  row-gap: 0.6rem;
  padding: 1rem 0;
  margin-bottom: 2rem;
  border-top: 1px solid var(--line-dim);
  border-bottom: 1px solid var(--line-dim);
  font-size: 0.8125rem;
}
.ws-prop-label {
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
.ws-prop-val {
  color: var(--text-main);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.ws-prop-chip {
  background: var(--tint-light);
  color: var(--tint);
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
  font-weight: 500;
}

.ws-prose {
  color: var(--text-main);
  font-size: 0.975rem;
  line-height: 1.75;
}
.ws-prose h2 {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 2.25rem 0 0.85rem 0;
}
.ws-prose h3 {
  font-size: 1.2rem;
  font-weight: 600;
  margin: 1.5rem 0 0.6rem 0;
}
.ws-prose p { margin-bottom: 1.25rem; }
.ws-prose ul, .ws-prose ol { margin: 0 0 1.25rem 1.5rem; }
.ws-prose li { margin-bottom: 0.35rem; }
.ws-prose blockquote {
  border-left: 3px solid var(--text-main);
  padding-left: 1rem;
  margin-bottom: 1.25rem;
  color: var(--text-muted);
}
.ws-prose pre {
  background: var(--sidebar-bg);
  border: 1px solid var(--line-dim);
  border-radius: 6px;
  padding: 1rem;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  margin-bottom: 1.4rem;
  overflow-x: auto;
}
.ws-prose code {
  font-family: var(--font-mono);
  font-size: 0.85em;
  background: var(--sidebar-bg);
  padding: 0.15em 0.35em;
  border-radius: 4px;
}
.ws-prose pre code {
  padding: 0;
  background: transparent;
}
.ws-prose del { text-decoration: line-through; opacity: 0.7; }
.ws-prose mark { background: #fef08a; color: #713f12; padding: 0.1em 0.3em; border-radius: 3px; }
.ws-prose kbd { font-family: var(--font-mono); font-size: 0.8em; background: var(--sidebar-bg); border: 1px solid var(--line-dim); border-bottom-width: 2px; padding: 0.1em 0.4em; border-radius: 4px; }

/* Tables */
.table-container {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 1.5rem;
  border: 1px solid var(--line-dim);
  border-radius: 6px;
}
.table-container table, .ws-prose table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
  font-size: 0.9rem;
}
.table-container th, .table-container td, .ws-prose th, .ws-prose td {
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--line-dim);
  text-align: left;
}
.table-container th, .ws-prose th {
  background: var(--sidebar-bg);
  font-weight: 600;
  color: var(--text-main);
}
.table-container tr:last-child td {
  border-bottom: none;
}

/* Task List */
.task-list { list-style: none; padding-left: 0 !important; }
.task-list-item { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; list-style: none; }
.task-list-item input[type="checkbox"] { cursor: pointer; accent-color: var(--tint); }

/* Callouts / Admonitions */
.callout { border-radius: 6px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; border: 1px solid var(--line-dim); background: var(--sidebar-bg); }
.callout-title { font-weight: 700; font-size: 0.8rem; letter-spacing: 0.05em; margin-bottom: 0.3rem; }
.callout-tip { border-left: 4px solid #10b981; }
.callout-tip .callout-title { color: #10b981; }
.callout-warning { border-left: 4px solid #f59e0b; }
.callout-warning .callout-title { color: #f59e0b; }
.callout-danger { border-left: 4px solid #ef4444; }
.callout-danger .callout-title { color: #ef4444; }
.callout-info { border-left: 4px solid #0284c7; }
.callout-info .callout-title { color: #0284c7; }
.callout-note { border-left: 4px solid #8b5cf6; }
.callout-note .callout-title { color: #8b5cf6; }

/* Footnotes */
.footnotes { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--line-dim); font-size: 0.85rem; color: var(--text-muted); }
.footnote-ref { font-size: 0.75em; vertical-align: super; line-height: 0; padding-left: 0.15em; }
.footnote-back { text-decoration: none; margin-left: 0.3rem; }
`;
  },
  renderScripts() {
    return ``;
  },
  renderPage(context) {
    const { currentPage, siteTitle, baseUrl, navigation, manifest } = context;
    const bodyHtml = renderMarkdownToHtml(currentPage.content);
    const fm = currentPage.frontmatter || {};
    const docIcon = fm.icon || "";
    const resolveHref = (item) => {
      if (item.href) {
        if (item.href.startsWith("http://") || item.href.startsWith("https://") || item.href.startsWith("mailto:") || item.href.startsWith("#")) {
          return item.href;
        }
        if (item.href.startsWith("/")) {
          return baseUrl ? `${baseUrl.replace(/\/+$/, "")}${item.href}` : item.href;
        }
        const clean = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const filename = clean === "" || clean === "index" ? "index.html" : `${clean}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      if (item.sourceId || item.relativePath) {
        const src = (item.sourceId || item.relativePath || "").replace(/^\/+/, "").replace(/\.html$/, "").replace(/\.(md|markdown)$/i, "");
        const filename = src === "" || src === "index" ? "index.html" : `${src}.html`;
        return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/${filename}` : `/${filename}`;
      }
      return "#";
    };
    const isMatchActive = (item) => {
      if (item.sourceId === currentPage.id) return true;
      if (item.relativePath && item.relativePath === currentPage.relativePath) return true;
      if (item.href) {
        const cleanHref = item.href.replace(/^\/+/, "").replace(/\.html$/, "");
        const cleanCurrent = (currentPage.slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
        if (cleanHref === cleanCurrent || cleanHref === "index" && (cleanCurrent === "" || cleanCurrent === "index")) {
          return true;
        }
        if (cleanHref.replace(/\/index$/, "") === cleanCurrent.replace(/\/index$/, "")) {
          return true;
        }
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(isMatchActive);
      }
      return false;
    };
    const renderNav = (items) => {
      return items.filter((i) => !i.hidden).map((item) => {
        const iconSpan = item.icon ? `<span class="ws-icon">${item.icon}</span>` : "";
        const badgeSpan = item.badge ? `<span class="ws-badge">${item.badge}</span>` : "";
        if (item.children && item.children.length > 0) {
          const hasActiveChild = isMatchActive(item);
          return `
              <details class="ws-nav-group" ${hasActiveChild ? "open" : "open"}>
                <summary class="ws-nav-section-title">
                  <span style="display:inline-flex;align-items:center;">
                    ${iconSpan}
                    <span>${item.title}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                    ${badgeSpan}
                    <span class="ws-toggle-arrow">\u25BE</span>
                  </span>
                </summary>
                <div class="ws-nav-children">
                  ${item.children.filter((c) => !c.hidden).map((c) => {
            const href2 = resolveHref(c);
            const isActive2 = isMatchActive(c);
            const childIcon = c.icon ? `<span class="ws-icon">${c.icon}</span>` : "";
            const childBadge = c.badge ? `<span class="ws-badge">${c.badge}</span>` : "";
            return `
                        <a href="${href2}" class="ws-item ${isActive2 ? "active" : ""}"${isActive2 ? ' aria-current="page"' : ""}>
                          <span style="display:inline-flex;align-items:center;">
                            ${childIcon}
                            <span>${c.title}</span>
                          </span>
                          ${childBadge}
                        </a>
                      `;
          }).join("")}
                </div>
              </details>
            `;
        }
        const href = resolveHref(item);
        const isActive = isMatchActive(item);
        return `
            <a href="${href}" class="ws-item ${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>
              <span style="display:inline-flex;align-items:center;">
                ${iconSpan}
                <span>${item.title}</span>
              </span>
              ${badgeSpan}
            </a>
          `;
      }).join("");
    };
    const lang = context.currentLocale?.lang || context.currentLocale?.code || "en";
    const dir = context.currentLocale?.dir || "ltr";
    return `<!DOCTYPE html>
<html lang="${escapeHtml3(lang)}" dir="${escapeHtml3(dir)}">
<head>
  ${renderHead(context)}
  <style>${this.renderStyles()}</style>
</head>
<body>
  ${renderNavBackdrop()}
  ${renderStandardTopBar(context)}
  <div class="ws-container">
    <!-- Left Notion-Style Workspace Tree -->
    <aside class="ws-sidebar voludoc-sidebar">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
        <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted);">${escapeHtml3(context.dict?.pages || context.dict?.documentation || "Pages")}</span>
        <button type="button" class="voludoc-sidebar-collapse-btn" data-sidebar-collapse aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <nav>
        ${renderNav(navigation)}
      </nav>
    </aside>

    <!-- Canvas -->
    <div class="ws-canvas">
      <main class="ws-sheet">
        ${renderBreadcrumbs(context)}
        <div class="ws-page-icon">${docIcon}</div>
        <h1 class="ws-title">${currentPage.title}</h1>

        <div class="ws-properties-grid">
          <div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>${escapeHtml3(context.dict?.type || "Type")}</div>
          <div class="ws-prop-val"><span class="ws-prop-chip">${escapeHtml3(context.dict?.[`kind_${currentPage.kind}`] || context.dict?.[currentPage.kind] || currentPage.kind)}</span></div>

          <div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>${escapeHtml3(context.dict?.readingTimeLabel || "Reading Time")}</div>
          <div class="ws-prop-val">${currentPage.readingTime?.minutes || Math.max(1, Math.ceil((currentPage.readingTime?.words || (currentPage.content ? currentPage.content.split(/\s+/).length : 0)) / 200))} ${escapeHtml3(context.dict?.minuteShort || "mins")}</div>

          ${fm.author ? `<div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>${escapeHtml3(context.dict?.author || "Author")}</div><div class="ws-prop-val">${escapeHtml3(fm.author)}</div>` : ""}
          ${fm.category ? `<div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"></path><path d="M7 7h.01"></path></svg>${escapeHtml3(context.dict?.category || "Category")}</div><div class="ws-prop-val"><span class="ws-prop-chip">${escapeHtml3(fm.category)}</span></div>` : ""}
          ${fm.date || fm.publishedAt ? `<div class="ws-prop-label"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-2px;margin-right:0.35rem;" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>${escapeHtml3(context.dict?.date || "Date")}</div><div class="ws-prop-val">${escapeHtml3(fm.date || fm.publishedAt)}</div>` : ""}
        </div>

        <article class="ws-prose">
          ${bodyHtml}
        </article>
        ${renderPagination(context)}
      </main>
    </div>
  </div>
  ${renderSearchModal(context.dict)}
  <script>
    ${getBaseClientBundle({
      baseUrl,
      searchIndex: manifest.searchIndex,
      searchIndexUrl: context.currentLocale ? `${baseUrl ? baseUrl.replace(/\/+$/, "") : ""}/search-index-${context.currentLocale.code}.json` : void 0,
      dict: context.dict
    })}
  </script>
</body>
</html>`;
  }
};

// src/generator/themes/folder-loader.ts
import path2 from "node:path";
import fs2 from "node:fs";
import YAML3 from "yaml";

// src/generator/template-engine.ts
var DEFAULT_RAW_HTML_KEYS = /* @__PURE__ */ new Set([
  "head",
  "styles",
  "css",
  "scripts",
  "js",
  "content",
  "body",
  "sidebar",
  "nav",
  "navigation",
  "toc",
  "breadcrumbs",
  "pagination",
  "searchmodal",
  "search_modal",
  "mobileheader",
  "mobile_header",
  "topbar",
  "standardtopbar",
  "navbackdrop",
  "nav_backdrop",
  "floatingexpandbutton",
  "floating_expand_button",
  "languagepicker",
  "langpicker"
]);
function parseComponentAttributes(attrString) {
  const attrs = {};
  if (!attrString || !attrString.trim()) return attrs;
  const regex = /([a-zA-Z_][a-zA-Z0-9_-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = regex.exec(attrString)) !== null) {
    const key = match[1];
    if (match[2] !== void 0) {
      attrs[key] = match[2];
    } else if (match[3] !== void 0) {
      attrs[key] = match[3];
    } else if (match[4] !== void 0) {
      attrs[key] = match[4];
    } else {
      attrs[key] = "true";
    }
  }
  return attrs;
}
function normalizeComponentMap(components) {
  const map = /* @__PURE__ */ new Map();
  if (!components) return map;
  if (components instanceof Map) {
    for (const [k, v] of components.entries()) {
      map.set(k.toLowerCase(), v);
    }
  } else {
    for (const [k, v] of Object.entries(components)) {
      map.set(k.toLowerCase(), v);
    }
  }
  return map;
}
function resolvePath(expr, scopes) {
  const trimmed = expr.trim();
  if (!trimmed) return void 0;
  if (trimmed.startsWith('"') && trimmed.endsWith('"') || trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null" || trimmed === "undefined") return void 0;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  const segments = trimmed.split(".");
  for (let s = scopes.length - 1; s >= 0; s--) {
    const scope = scopes[s];
    if (!scope || typeof scope !== "object") continue;
    if (segments[0] === "this" && "this" in scope) {
      let cur = scope.this;
      for (let i = 1; i < segments.length; i++) {
        if (cur == null || typeof cur !== "object") {
          cur = void 0;
          break;
        }
        cur = cur[segments[i]];
      }
      if (cur !== void 0) return cur;
      continue;
    }
    let firstKey;
    if (segments[0] in scope) {
      firstKey = segments[0];
    } else {
      const lower = segments[0].toLowerCase();
      firstKey = Object.keys(scope).find((k) => k.toLowerCase() === lower);
    }
    if (firstKey !== void 0) {
      let cur = scope[firstKey];
      for (let i = 1; i < segments.length; i++) {
        if (cur == null) {
          cur = void 0;
          break;
        }
        if (segments[i] === "length" && (Array.isArray(cur) || typeof cur === "string")) {
          cur = cur.length;
        } else if (typeof cur === "object") {
          const obj = cur;
          if (segments[i] in obj) {
            cur = obj[segments[i]];
          } else {
            const lowerSeg = segments[i].toLowerCase();
            const matched = Object.keys(obj).find((k) => k.toLowerCase() === lowerSeg);
            cur = matched !== void 0 ? obj[matched] : void 0;
          }
        } else {
          cur = void 0;
          break;
        }
      }
      if (cur !== void 0) return cur;
    }
  }
  return void 0;
}
function evaluateCondition(expr, scopes) {
  const trimmed = expr.trim();
  if (!trimmed) return false;
  if (trimmed.includes("||")) {
    return trimmed.split("||").some((part) => evaluateCondition(part, scopes));
  }
  if (trimmed.includes("&&")) {
    return trimmed.split("&&").every((part) => evaluateCondition(part, scopes));
  }
  const neqMatch = trimmed.match(/^(.+?)\s*!=\s*(.+)$/);
  if (neqMatch) {
    const left = resolvePath(neqMatch[1], scopes);
    const right = resolvePath(neqMatch[2], scopes);
    return String(left ?? "") !== String(right ?? "");
  }
  const eqMatch = trimmed.match(/^(.+?)\s*==\s*(.+)$/);
  if (eqMatch) {
    const left = resolvePath(eqMatch[1], scopes);
    const right = resolvePath(eqMatch[2], scopes);
    return String(left ?? "") === String(right ?? "");
  }
  if (trimmed.startsWith("!")) {
    return !evaluateCondition(trimmed.slice(1), scopes);
  }
  const val = resolvePath(trimmed, scopes);
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === "string") return val.trim().length > 0 && val !== "false";
  return Boolean(val);
}
function findMatchingBlockEnd(template, blockType, contentStart) {
  const tokenRegex = /\{\{#(if|each)\b[^}]*\}\}|\{\{\/(if|each)\}\}|\{\{else\}\}/g;
  tokenRegex.lastIndex = contentStart;
  const stack = [blockType];
  let elseIndex = -1;
  let elseEnd = -1;
  let match;
  while ((match = tokenRegex.exec(template)) !== null) {
    const token = match[0];
    if (match[1]) {
      stack.push(match[1]);
    } else if (token === "{{else}}") {
      if (stack.length === 1 && elseIndex === -1) {
        elseIndex = match.index;
        elseEnd = match.index + token.length;
      }
    } else if (match[2]) {
      const closeType = match[2];
      if (stack[stack.length - 1] === closeType) {
        stack.pop();
        if (stack.length === 0) {
          return {
            elseIndex,
            elseEnd,
            closeIndex: match.index,
            closeEnd: match.index + token.length
          };
        }
      }
    }
  }
  return null;
}
function extractNamedSlots(innerHtml) {
  const namedSlots = /* @__PURE__ */ new Map();
  if (!innerHtml) return { defaultSlot: "", namedSlots };
  const slotBlockRegex = /<([a-zA-Z][a-zA-Z0-9-]*)([^>]*\bslot\s*=\s*["']([a-zA-Z0-9_-]+)["'][^>]*)>([\s\S]*?)<\/\1>/g;
  const defaultSlot = innerHtml.replace(slotBlockRegex, (_full, tag, attrs, slotName, body) => {
    const key = slotName.toLowerCase();
    if (tag.toLowerCase() === "template") {
      namedSlots.set(key, (namedSlots.get(key) || "") + body.trim());
    } else {
      const cleanedAttrs = attrs.replace(/\s*\bslot\s*=\s*["'][a-zA-Z0-9_-]+["']/g, "");
      namedSlots.set(key, (namedSlots.get(key) || "") + `<${tag}${cleanedAttrs}>${body}</${tag}>`);
    }
    return "";
  });
  return { defaultSlot: defaultSlot.trim(), namedSlots };
}
function applySlots(componentTemplate, defaultSlot, namedSlots) {
  let out = componentTemplate;
  out = out.replace(
    /<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*>([\s\S]*?)<\/slot>/gi,
    (_m, name, fallback) => {
      const supplied = namedSlots.get(name.toLowerCase());
      return supplied !== void 0 && supplied !== "" ? supplied : fallback;
    }
  );
  out = out.replace(/<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*\/\s*>/gi, (_m, name) => {
    return namedSlots.get(name.toLowerCase()) || "";
  });
  out = out.replace(/<slot\s*>([\s\S]*?)<\/slot>/gi, (_m, fallback) => {
    return defaultSlot !== "" ? defaultSlot : fallback;
  });
  out = out.replace(/<slot\s*\/\s*>/gi, () => defaultSlot);
  return out;
}
function findMatchingComponentClose(input, tagName, contentStart) {
  const openRe = new RegExp(`<${tagName}(?=[\\s/>])([^>]*)>`, "g");
  const closeStr = `</${tagName}>`;
  let depth = 1;
  let pos = contentStart;
  while (pos < input.length) {
    const nextClose = input.indexOf(closeStr, pos);
    if (nextClose === -1) return null;
    openRe.lastIndex = pos;
    const nextOpenMatch = openRe.exec(input);
    const nextOpen = nextOpenMatch ? nextOpenMatch.index : -1;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      const isSelfClosing = nextOpenMatch[1].trim().endsWith("/");
      if (!isSelfClosing) depth++;
      pos = nextOpen + nextOpenMatch[0].length;
    } else {
      depth--;
      if (depth === 0) {
        return { closeStart: nextClose, closeEnd: nextClose + closeStr.length };
      }
      pos = nextClose + closeStr.length;
    }
  }
  return null;
}
function expandComponentsInTemplate(input, scopes, components, rawKeys, depth, maxDepth) {
  if (!input || components.size === 0 || depth >= maxDepth) return input;
  const renderComponentInvocation = (name, rawAttrStr, rawInner) => {
    const template = components.get(name.toLowerCase());
    if (!template) return null;
    const interpolatedAttrStr = interpolateVariables(rawAttrStr, scopes, rawKeys, false);
    const attrs = parseComponentAttributes(interpolatedAttrStr);
    const renderedInner = rawInner ? renderTemplateInternal(rawInner, scopes, components, rawKeys, depth + 1, maxDepth) : "";
    const { defaultSlot, namedSlots } = extractNamedSlots(renderedInner);
    const withSlots = applySlots(template, defaultSlot, namedSlots);
    const componentScope = {
      ...attrs,
      props: attrs,
      content: defaultSlot || attrs.content || "",
      slots: Object.fromEntries(namedSlots)
    };
    return renderTemplateInternal(
      withSlots,
      [...scopes, componentScope],
      components,
      rawKeys,
      depth + 1,
      maxDepth
    );
  };
  let result = input;
  result = result.replace(
    /\{\{#component\s+name=["']([a-zA-Z0-9_-]+)["']([^}]*)\}\}([\s\S]*?)\{\{\/component\}\}/gi,
    (match, name, attrStr, inner) => {
      return renderComponentInvocation(name, attrStr, inner) ?? match;
    }
  );
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^>]*)>([\s\S]*?)<\/component>/gi,
    (match, name, attrStr, inner) => {
      return renderComponentInvocation(name, attrStr, inner) ?? match;
    }
  );
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^/>]*)\/>/gi,
    (match, name, attrStr) => {
      return renderComponentInvocation(name, attrStr, "") ?? match;
    }
  );
  result = result.replace(
    /\{\{>\s*([a-zA-Z0-9_-]+)([^}]*)\}\}/gi,
    (match, name, attrStr) => {
      return renderComponentInvocation(name, attrStr, "") ?? match;
    }
  );
  const pascalTagRegex = /<([A-Z][a-zA-Z0-9_-]*)(?=[\s/>])([^>]*)>/g;
  let output = "";
  let cursor = 0;
  while (cursor < result.length) {
    pascalTagRegex.lastIndex = cursor;
    const match = pascalTagRegex.exec(result);
    if (!match) {
      output += result.slice(cursor);
      break;
    }
    const tagName = match[1];
    const rawAttrWithSlash = match[2];
    const tagStart = match.index;
    const tagEnd = tagStart + match[0].length;
    if (!components.has(tagName.toLowerCase())) {
      output += result.slice(cursor, tagEnd);
      cursor = tagEnd;
      continue;
    }
    output += result.slice(cursor, tagStart);
    const isSelfClosing = rawAttrWithSlash.trim().endsWith("/");
    if (isSelfClosing) {
      const cleanAttrs = rawAttrWithSlash.trim().replace(/\/$/, "");
      const rendered = renderComponentInvocation(tagName, cleanAttrs, "");
      output += rendered !== null ? rendered : match[0];
      cursor = tagEnd;
    } else {
      const closeInfo = findMatchingComponentClose(result, tagName, tagEnd);
      if (!closeInfo) {
        output += match[0];
        cursor = tagEnd;
      } else {
        const inner = result.slice(tagEnd, closeInfo.closeStart);
        const rendered = renderComponentInvocation(tagName, rawAttrWithSlash, inner);
        output += rendered !== null ? rendered : result.slice(tagStart, closeInfo.closeEnd);
        cursor = closeInfo.closeEnd;
      }
    }
  }
  return output;
}
function processControlBlocks(template, scopes, components, rawKeys, depth, maxDepth) {
  let out = "";
  let cursor = 0;
  const blockStartRegex = /\{\{#(if|each)\s+([^}]+)\}\}/g;
  while (cursor < template.length) {
    blockStartRegex.lastIndex = cursor;
    const match = blockStartRegex.exec(template);
    if (!match) {
      out += template.slice(cursor);
      break;
    }
    const blockType = match[1];
    const expr = match[2].trim();
    const blockStart = match.index;
    const contentStart = blockStart + match[0].length;
    const endInfo = findMatchingBlockEnd(template, blockType, contentStart);
    if (!endInfo) {
      out += template.slice(cursor, contentStart);
      cursor = contentStart;
      continue;
    }
    out += template.slice(cursor, blockStart);
    const primaryBody = endInfo.elseIndex !== -1 ? template.slice(contentStart, endInfo.elseIndex) : template.slice(contentStart, endInfo.closeIndex);
    const elseBody = endInfo.elseIndex !== -1 ? template.slice(endInfo.elseEnd, endInfo.closeIndex) : "";
    if (blockType === "if") {
      const truthy = evaluateCondition(expr, scopes);
      const branch = truthy ? primaryBody : elseBody;
      out += renderTemplateInternal(branch, scopes, components, rawKeys, depth, maxDepth);
    } else {
      const listVal = resolvePath(expr, scopes);
      if (Array.isArray(listVal) && listVal.length > 0) {
        const len = listVal.length;
        for (let i = 0; i < len; i++) {
          const item = listVal[i];
          const itemScope = {
            ...item && typeof item === "object" && !Array.isArray(item) ? item : {},
            this: item,
            item,
            "@index": i,
            "@number": i + 1,
            "@first": i === 0,
            "@last": i === len - 1
          };
          out += renderTemplateInternal(
            primaryBody,
            [...scopes, itemScope],
            components,
            rawKeys,
            depth,
            maxDepth
          );
        }
      } else if (elseBody) {
        out += renderTemplateInternal(elseBody, scopes, components, rawKeys, depth, maxDepth);
      }
    }
    cursor = endInfo.closeEnd;
  }
  return out;
}
function interpolateVariables(input, scopes, rawKeys, escapeByDefault = true) {
  let out = input.replace(/\{\{\{\s*([^{}]+?)\s*\}\}\}/g, (_match, expr) => {
    const val = resolvePath(expr, scopes);
    return val === void 0 || val === null ? "" : String(val);
  });
  out = out.replace(/\{\{\s*([a-zA-Z0-9_@.-]+)\s*\}\}/g, (_match, expr) => {
    const val = resolvePath(expr, scopes);
    if (val === void 0 || val === null) return "";
    const str = String(val);
    if (!escapeByDefault || rawKeys.has(expr.toLowerCase())) {
      return str;
    }
    return escapeHtml3(str);
  });
  return out;
}
function renderTemplateInternal(template, scopes, components, rawKeys, depth, maxDepth) {
  if (!template) return "";
  let out = processControlBlocks(template, scopes, components, rawKeys, depth, maxDepth);
  out = expandComponentsInTemplate(out, scopes, components, rawKeys, depth, maxDepth);
  out = interpolateVariables(out, scopes, rawKeys, true);
  return out;
}
function renderTemplate(template, scope, options = {}) {
  const components = normalizeComponentMap(options.components);
  const rawKeys = options.rawKeys || DEFAULT_RAW_HTML_KEYS;
  const maxDepth = options.maxDepth ?? 12;
  return renderTemplateInternal(template, [scope], components, rawKeys, 0, maxDepth);
}

// src/generator/homepage-sections.ts
function resolveSectionHref(href, baseUrl) {
  if (!href) return "#";
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:")) {
    return trimmed;
  }
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (trimmed.startsWith("/")) {
    return cleanBase && !trimmed.startsWith(`${cleanBase}/`) ? `${cleanBase}${trimmed}` : trimmed;
  }
  return cleanBase ? `${cleanBase}/${trimmed}` : trimmed;
}
function renderSectionHead(title, subtitle, centered = false) {
  if (!title && !subtitle) return "";
  return `<div class="vh-section-head${centered ? " vh-section-head--center" : ""}">
    ${title ? `<h2 class="vh-section-title">${escapeHtml2(title)}</h2>` : ""}
    ${subtitle ? `<p class="vh-section-sub">${escapeHtml2(subtitle)}</p>` : ""}
  </div>`;
}
function renderHomepageSectionsHtml(sections, options = {}) {
  const baseUrl = options.baseUrl || "";
  const siteTitle = options.siteTitle || "Site";
  const posts = options.posts || [];
  const visibleSections = sections.filter((s) => s && !s.hidden);
  if (visibleSections.length === 0) return "";
  const htmlParts = [];
  visibleSections.forEach((section, index) => {
    const tone = section.tone === "muted" || section.tone === "default" ? section.tone : section.type === "hero" ? "default" : index % 2 === 1 ? "muted" : "default";
    const idAttr = section.id ? ` id="${escapeHtml2(section.id)}"` : "";
    const toneClass = tone === "muted" ? " vh-section--muted" : "";
    switch (section.type) {
      case "hero": {
        const hasCard = Boolean(section.card && (section.card.title || section.card.text || section.card.primaryLabel));
        const hasImage = Boolean(!hasCard && section.image);
        const isSplit = hasCard || hasImage;
        const inlineActions = !hasCard && (section.primaryLabel || section.secondaryLabel) ? `<div class="vh-hero-actions">
                ${section.primaryLabel ? `<a class="vh-btn vh-btn--primary" href="${escapeHtml2(resolveSectionHref(section.primaryHref, baseUrl))}">${escapeHtml2(section.primaryLabel)}</a>` : ""}
                ${section.secondaryLabel ? `<a class="vh-btn vh-btn--secondary" href="${escapeHtml2(resolveSectionHref(section.secondaryHref, baseUrl))}">${escapeHtml2(section.secondaryLabel)}</a>` : ""}
              </div>` : "";
        const rightPane = hasCard && section.card ? `<aside class="vh-cta-card" aria-label="${escapeHtml2(section.card.title || "Action")}">
              ${section.card.title ? `<h2>${escapeHtml2(section.card.title)}</h2>` : ""}
              ${section.card.text ? `<p class="vh-cta-card-text">${escapeHtml2(section.card.text)}</p>` : ""}
              <div class="vh-cta-card-actions">
                ${section.card.primaryLabel ? `<a class="vh-btn vh-btn--primary" href="${escapeHtml2(resolveSectionHref(section.card.primaryHref, baseUrl))}">${escapeHtml2(section.card.primaryLabel)}</a>` : ""}
                ${section.card.secondaryLabel ? `<a class="vh-btn vh-btn--secondary" href="${escapeHtml2(resolveSectionHref(section.card.secondaryHref, baseUrl))}">${escapeHtml2(section.card.secondaryLabel)}</a>` : ""}
              </div>
              ${section.card.note ? `<p class="vh-cta-card-note">${escapeHtml2(section.card.note)}</p>` : ""}
            </aside>` : hasImage && section.image ? `<div class="vh-hero-media">
              <img src="${escapeHtml2(resolveSectionHref(section.image, baseUrl))}" alt="${escapeHtml2(section.imageAlt || section.headline)}" loading="eager" />
            </div>` : "";
        htmlParts.push(`<section class="vh-hero"${idAttr}>
          <div class="vh-container">
            <div class="vh-hero-grid${isSplit ? "" : " vh-hero-grid--single"}">
              <div class="vh-hero-copy">
                ${section.eyebrow ? `<p class="vh-eyebrow">${escapeHtml2(section.eyebrow)}</p>` : ""}
                <h1 class="vh-hero-title">${escapeHtml2(section.headline || siteTitle)}</h1>
                ${section.highlight ? `<p class="vh-hero-highlight">${escapeHtml2(section.highlight)}</p>` : ""}
                ${section.lead ? `<p class="vh-hero-lead">${escapeHtml2(section.lead)}</p>` : ""}
                ${inlineActions}
              </div>
              ${rightPane}
            </div>
          </div>
        </section>`);
        break;
      }
      case "logos": {
        if (!section.items || section.items.length === 0) break;
        const itemsHtml = section.items.map((item) => {
          const inner = item.logo ? `<img class="vh-logo-img" src="${escapeHtml2(resolveSectionHref(item.logo, baseUrl))}" alt="${escapeHtml2(item.name)}" loading="lazy" />` : `<span class="vh-logo-wordmark">${escapeHtml2(item.name)}</span>${item.subtitle ? `<span class="vh-logo-sub">${escapeHtml2(item.subtitle)}</span>` : ""}`;
          return item.url ? `<a class="vh-logo-item" href="${escapeHtml2(resolveSectionHref(item.url, baseUrl))}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<div class="vh-logo-item">${inner}</div>`;
        }).join("\n");
        htmlParts.push(`<section class="vh-section vh-section--compact${toneClass}"${idAttr}>
          <div class="vh-container">
            ${section.title ? `<p class="vh-logos-title">${escapeHtml2(section.title)}</p>` : ""}
            <div class="vh-logos-row">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "stats": {
        if (!section.items || section.items.length === 0) break;
        const cols = Math.min(4, Math.max(2, section.items.length));
        const itemsHtml = section.items.map(
          (st) => `<div class="vh-stat-item">
              <div class="vh-stat-value">${escapeHtml2(st.value)}</div>
              <div class="vh-stat-label">${escapeHtml2(st.label)}</div>
              ${st.detail ? `<p class="vh-stat-detail">${escapeHtml2(st.detail)}</p>` : ""}
            </div>`
        ).join("\n");
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-stats-grid vh-stats-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "features": {
        if (!section.items || section.items.length === 0) break;
        const cols = section.columns === 2 ? 2 : 3;
        const itemsHtml = section.items.map(
          (item, i) => `<article class="vh-card">
              <span class="vh-kicker">${escapeHtml2(item.label || String(i + 1).padStart(2, "0"))}</span>
              <h3>${escapeHtml2(item.title)}</h3>
              <p>${escapeHtml2(item.text)}</p>
              ${item.linkLabel ? `<a class="vh-inline-link" href="${escapeHtml2(resolveSectionHref(item.linkHref, baseUrl))}">${escapeHtml2(item.linkLabel)} &rarr;</a>` : ""}
            </article>`
        ).join("\n");
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "split": {
        const bulletsHtml = section.bullets && section.bullets.length > 0 ? `<ul class="vh-checklist">${section.bullets.map((b) => `<li>${escapeHtml2(b)}</li>`).join("")}</ul>` : "";
        const mediaHtml = section.image ? `<div class="vh-split-media"><img src="${escapeHtml2(resolveSectionHref(section.image, baseUrl))}" alt="${escapeHtml2(section.imageAlt || section.title)}" loading="lazy" /></div>` : `<div class="vh-split-media vh-split-media--editorial" aria-hidden="true">
              <div class="vh-editorial-plate">
                <span>${escapeHtml2(section.eyebrow || siteTitle)}</span>
                <strong>${escapeHtml2(section.title)}</strong>
              </div>
            </div>`;
        const copyHtml = `<div class="vh-split-copy">
          ${section.eyebrow ? `<p class="vh-eyebrow">${escapeHtml2(section.eyebrow)}</p>` : ""}
          <h2 class="vh-section-title">${escapeHtml2(section.title)}</h2>
          ${section.text ? `<p class="vh-section-sub">${escapeHtml2(section.text)}</p>` : ""}
          ${bulletsHtml}
          ${section.buttonLabel ? `<div class="vh-split-actions"><a class="vh-btn vh-btn--primary" href="${escapeHtml2(resolveSectionHref(section.buttonHref, baseUrl))}">${escapeHtml2(section.buttonLabel)}</a></div>` : ""}
        </div>`;
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-split-grid${section.imageSide === "left" ? " vh-split-grid--reverse" : ""}">
              ${copyHtml}
              ${mediaHtml}
            </div>
          </div>
        </section>`);
        break;
      }
      case "steps": {
        if (!section.items || section.items.length === 0) break;
        const itemsHtml = section.items.map(
          (st, i) => `<article class="vh-card">
              <div class="vh-step-num" aria-hidden="true">${escapeHtml2(st.step || String(i + 1))}</div>
              <h3>${escapeHtml2(st.title)}</h3>
              <p>${escapeHtml2(st.text)}</p>
            </article>`
        ).join("\n");
        const calloutHtml = section.callout && (section.callout.title || section.callout.text) ? `<div class="vh-callout-banner">
                <div>
                  ${section.callout.title ? `<h3>${escapeHtml2(section.callout.title)}</h3>` : ""}
                  ${section.callout.text ? `<p>${escapeHtml2(section.callout.text)}</p>` : ""}
                </div>
                ${section.callout.linkLabel ? `<a class="vh-inline-link" href="${escapeHtml2(resolveSectionHref(section.callout.linkHref, baseUrl))}">${escapeHtml2(section.callout.linkLabel)} &rarr;</a>` : ""}
              </div>` : "";
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--3">${itemsHtml}</div>
            ${calloutHtml}
          </div>
        </section>`);
        break;
      }
      case "testimonials": {
        if (!section.items || section.items.length === 0) break;
        const cols = section.items.length === 2 ? 2 : 3;
        const itemsHtml = section.items.map(
          (t) => `<figure class="vh-quote-card">
              <blockquote>&ldquo;${escapeHtml2(t.quote)}&rdquo;</blockquote>
              <figcaption>
                <strong>${escapeHtml2(t.author)}</strong>
                ${t.role ? `<span>${escapeHtml2(t.role)}</span>` : ""}
              </figcaption>
            </figure>`
        ).join("\n");
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "pricing": {
        if (!section.plans || section.plans.length === 0) break;
        const cols = section.plans.length === 2 ? 2 : 3;
        const plansHtml = section.plans.map(
          (plan) => `<article class="vh-price-card${plan.featured ? " vh-price-card--featured" : ""}">
              <div class="vh-price-head">
                <h3>${escapeHtml2(plan.name)}</h3>
                <div class="vh-price-row">
                  <span class="vh-price-amount">${escapeHtml2(plan.price)}</span>
                  ${plan.period ? `<span class="vh-price-period">${escapeHtml2(plan.period)}</span>` : ""}
                </div>
                ${plan.description ? `<p class="vh-price-desc">${escapeHtml2(plan.description)}</p>` : ""}
              </div>
              <ul class="vh-checklist">
                ${(plan.features || []).map((feat) => `<li>${escapeHtml2(feat)}</li>`).join("")}
              </ul>
              ${plan.buttonLabel ? `<a class="vh-btn ${plan.featured ? "vh-btn--primary" : "vh-btn--secondary"} vh-btn--full" href="${escapeHtml2(resolveSectionHref(plan.buttonHref, baseUrl))}">${escapeHtml2(plan.buttonLabel)}</a>` : ""}
            </article>`
        ).join("\n");
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle, true)}
            <div class="vh-card-grid vh-card-grid--${cols}">${plansHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "faq": {
        if (!section.items || section.items.length === 0) break;
        const itemsHtml = section.items.map(
          (qa, i) => `<details class="vh-faq-item"${i === 0 ? " open" : ""}>
              <summary>${escapeHtml2(qa.question)}</summary>
              <div class="vh-faq-answer"><p>${escapeHtml2(qa.answer)}</p></div>
            </details>`
        ).join("\n");
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container vh-container--narrow">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-faq-list">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "gallery": {
        if (!section.items || section.items.length === 0) break;
        const cols = section.columns === 2 ? 2 : 3;
        const itemsHtml = section.items.map((item, i) => {
          const media = item.image ? `<img src="${escapeHtml2(resolveSectionHref(item.image, baseUrl))}" alt="${escapeHtml2(item.alt || item.caption || `Gallery item ${i + 1}`)}" loading="lazy" />` : `<div class="vh-gallery-empty"><span>Image ${String(i + 1).padStart(2, "0")}</span></div>`;
          const body = `<div class="vh-gallery-frame">${media}</div>${item.caption ? `<figcaption>${escapeHtml2(item.caption)}</figcaption>` : ""}`;
          return item.href ? `<a class="vh-gallery-card" href="${escapeHtml2(resolveSectionHref(item.href, baseUrl))}"><figure>${body}</figure></a>` : `<figure class="vh-gallery-card">${body}</figure>`;
        }).join("\n");
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "about": {
        const initials = section.initials || siteTitle.slice(0, 2).toUpperCase();
        const mediaHtml = section.photo ? `<img class="vh-about-photo" src="${escapeHtml2(resolveSectionHref(section.photo, baseUrl))}" alt="${escapeHtml2(section.photoAlt || section.title || siteTitle)}" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" />
             <div class="vh-about-monogram" style="display:none;" aria-hidden="true">${escapeHtml2(initials)}</div>` : `<div class="vh-about-monogram" aria-hidden="true">${escapeHtml2(initials)}</div>`;
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-about-grid">
              <div class="vh-about-media">${mediaHtml}</div>
              <div class="vh-about-body">
                ${section.role ? `<p class="vh-about-role">${escapeHtml2(section.role)}</p>` : ""}
                ${section.title ? `<h2 class="vh-section-title">${escapeHtml2(section.title)}</h2>` : ""}
                ${(section.paragraphs || []).map((p) => `<p>${escapeHtml2(p)}</p>`).join("\n")}
                ${section.signature ? `<p class="vh-about-signature">${escapeHtml2(section.signature)}</p>` : ""}
              </div>
            </div>
          </div>
        </section>`);
        break;
      }
      case "blog": {
        const limit = typeof section.limit === "number" && section.limit > 0 ? section.limit : 3;
        const recent = posts.slice(0, limit);
        if (recent.length === 0) break;
        const cardsHtml = recent.map(
          (post) => `<a class="vh-post-card" href="${escapeHtml2(post.href)}">
              <div class="vh-meta-line">
                ${post.date ? `<span>${escapeHtml2(post.date)}</span>` : ""}
                ${post.author ? `<span aria-hidden="true">&middot;</span><span>${escapeHtml2(post.author)}</span>` : ""}
                ${post.readingTime ? `<span aria-hidden="true">&middot;</span><span>${escapeHtml2(post.readingTime)}</span>` : ""}
              </div>
              <h3>${escapeHtml2(post.title)}</h3>
              ${post.description ? `<p>${escapeHtml2(post.description)}</p>` : ""}
            </a>`
        ).join("\n");
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-section-bar">
              ${renderSectionHead(section.title || "Latest articles", section.subtitle)}
              ${section.ctaLabel ? `<a class="vh-inline-link" href="${escapeHtml2(resolveSectionHref(section.ctaHref || "blog.html", baseUrl))}">${escapeHtml2(section.ctaLabel)} &rarr;</a>` : ""}
            </div>
            <div class="vh-post-grid">${cardsHtml}</div>
          </div>
        </section>`);
        break;
      }
      case "cta": {
        let actionHtml = "";
        if (section.newsletter) {
          const nl = section.newsletter;
          const isMailto = !nl.action || nl.provider === "mailto";
          const formAction = isMailto ? `mailto:${nl.email || "hello@example.com"}?subject=${encodeURIComponent(nl.subject || "Newsletter signup")}` : nl.action || "#";
          actionHtml = `<form class="vh-newsletter-form" action="${escapeHtml2(formAction)}" method="${isMailto ? "GET" : "POST"}"${isMailto ? ' enctype="text/plain"' : ""}>
            <input type="email" name="email" required placeholder="${escapeHtml2(nl.emailPlaceholder || "you@domain.com")}" aria-label="Email address" />
            <button type="submit" class="vh-btn vh-btn--primary">${escapeHtml2(nl.buttonLabel || "Subscribe")}</button>
          </form>`;
        } else if (section.buttonLabel || section.secondaryLabel) {
          actionHtml = `<div class="vh-cta-actions">
            ${section.buttonLabel ? `<a class="vh-btn vh-btn--primary" href="${escapeHtml2(resolveSectionHref(section.buttonHref, baseUrl))}">${escapeHtml2(section.buttonLabel)}</a>` : ""}
            ${section.secondaryLabel ? `<a class="vh-btn vh-btn--secondary" href="${escapeHtml2(resolveSectionHref(section.secondaryHref, baseUrl))}">${escapeHtml2(section.secondaryLabel)}</a>` : ""}
          </div>`;
        }
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-cta-band">
              <h2>${escapeHtml2(section.title)}</h2>
              ${section.text ? `<p>${escapeHtml2(section.text)}</p>` : ""}
              ${actionHtml}
              ${section.note ? `<p class="vh-cta-note">${escapeHtml2(section.note)}</p>` : ""}
            </div>
          </div>
        </section>`);
        break;
      }
      case "contact": {
        const provider = section.provider || "mailto";
        const isMailto = provider === "mailto" && !section.action;
        const formAction = isMailto ? `mailto:${section.email || "hello@example.com"}` : provider === "web3forms" ? "https://api.web3forms.com/submit" : section.action || "#";
        const netlifyAttr = provider === "netlify" ? ' data-netlify="true" name="contact"' : "";
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container vh-container--narrow">
            ${renderSectionHead(section.title || "Get in touch", section.subtitle)}
            <form class="vh-contact-form" action="${escapeHtml2(formAction)}" method="${isMailto ? "GET" : "POST"}"${netlifyAttr}${isMailto ? ' enctype="text/plain"' : ""}>
              ${provider === "web3forms" && section.accessKey ? `<input type="hidden" name="access_key" value="${escapeHtml2(section.accessKey)}" />` : ""}
              <div class="vh-form-row">
                <label class="vh-field">
                  <span>Name</span>
                  <input type="text" name="name" required placeholder="Your name" />
                </label>
                <label class="vh-field">
                  <span>Email</span>
                  <input type="email" name="email" required placeholder="you@domain.com" />
                </label>
              </div>
              <label class="vh-field">
                <span>Message</span>
                <textarea name="message" rows="4" required placeholder="How can we help?"></textarea>
              </label>
              <div class="vh-form-footer">
                <button type="submit" class="vh-btn vh-btn--primary">${escapeHtml2(section.buttonLabel || "Send message")}</button>
                ${section.note ? `<span class="vh-form-note">${escapeHtml2(section.note)}</span>` : ""}
              </div>
            </form>
          </div>
        </section>`);
        break;
      }
    }
  });
  return `<div class="voludoc-homepage-sections">
${htmlParts.join("\n")}
</div>`;
}
function getHomepageSectionsStyles() {
  return `
/* VoluDoc Homepage Section System */
.voludoc-homepage-sections {
  --vh-bg: var(--volu-bg, var(--bg-page, var(--bg, #ffffff)));
  --vh-surface: var(--volu-surface, var(--bg-surface, #ffffff));
  --vh-surface-subtle: var(--volu-surface-subtle, var(--bg-alt, #f6f8f7));
  --vh-text: var(--volu-text, var(--text-main, var(--text, #0f172a)));
  --vh-text-sec: var(--volu-text-secondary, var(--text-muted, #475569));
  --vh-text-muted: var(--volu-text-muted, var(--text-muted, #64748b));
  --vh-border: var(--volu-border, var(--border-color, var(--border, #e2e8f0)));
  --vh-accent: var(--volu-accent, var(--accent, var(--primary, #0f766e)));
  --vh-accent-hover: var(--volu-accent-hover, var(--accent-hover, color-mix(in srgb, var(--vh-accent) 85%, black)));
  --vh-accent-soft: var(--volu-accent-soft, color-mix(in srgb, var(--vh-accent) 10%, transparent));
  --vh-radius: var(--volu-radius, var(--radius, 12px));
  color: var(--vh-text);
  font-family: var(--volu-font-sans, var(--font-sans, inherit));
}
.vh-container {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 1.5rem;
}
.vh-container--narrow {
  max-width: 780px;
}
.vh-section {
  padding: 4.5rem 0;
  background: var(--vh-bg);
}
.vh-section--compact {
  padding: 2.5rem 0;
}
.vh-section--muted {
  background: var(--vh-surface-subtle);
  border-top: 1px solid var(--vh-border);
  border-bottom: 1px solid var(--vh-border);
}
.vh-section-head {
  max-width: 680px;
  margin-bottom: 2.4rem;
}
.vh-section-head--center {
  margin-left: auto;
  margin-right: auto;
  text-align: center;
}
.vh-section-bar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}
.vh-section-title {
  margin: 0 0 0.65rem;
  font-size: clamp(1.65rem, 2.8vw, 2.25rem);
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.025em;
  text-wrap: balance;
  color: var(--vh-text);
}
.vh-section-sub {
  margin: 0;
  font-size: 1.04rem;
  line-height: 1.65;
  color: var(--vh-text-sec);
}
.vh-eyebrow {
  margin: 0 0 0.75rem;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--vh-accent);
  letter-spacing: 0.01em;
}

/* Buttons */
.vh-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.72rem 1.35rem;
  border-radius: calc(var(--vh-radius) - 4px);
  font-size: 0.94rem;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none !important;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.vh-btn--primary {
  background: var(--vh-accent);
  color: #ffffff !important;
}
.vh-btn--primary:hover {
  background: var(--vh-accent-hover);
}
.vh-btn--secondary {
  background: var(--vh-surface);
  color: var(--vh-text) !important;
  border-color: var(--vh-border);
}
.vh-btn--secondary:hover {
  border-color: var(--vh-accent);
  color: var(--vh-accent) !important;
}
.vh-btn--full {
  width: 100%;
  box-sizing: border-box;
}
.vh-inline-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--vh-accent) !important;
  text-decoration: none !important;
  margin-top: auto;
  padding-top: 0.35rem;
}
.vh-inline-link:hover {
  text-decoration: underline !important;
}

/* Hero */
.vh-hero {
  padding: 5.25rem 0 4.75rem;
  background: radial-gradient(75% 65% at 50% 0%, color-mix(in srgb, var(--vh-accent) 7%, transparent) 0%, transparent 72%), var(--vh-bg);
}
.vh-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.85fr);
  gap: 3rem;
  align-items: center;
}
.vh-hero-grid--single {
  grid-template-columns: minmax(0, 760px);
}
.vh-hero-title {
  margin: 0 0 1rem;
  font-size: clamp(2.15rem, 4.4vw, 3.35rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.03em;
  text-wrap: balance;
  color: var(--vh-text);
}
.vh-hero-highlight {
  margin: 0 0 0.85rem;
  font-size: 1.18rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vh-text);
}
.vh-hero-lead {
  margin: 0;
  font-size: 1.02rem;
  line-height: 1.7;
  color: var(--vh-text-sec);
  max-width: 60ch;
}
.vh-hero-actions {
  margin-top: 1.85rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.vh-cta-card {
  background: var(--vh-surface);
  border: 1px solid var(--vh-border);
  border-radius: var(--vh-radius);
  padding: 2rem;
  box-shadow: 0 12px 32px -18px rgba(15, 23, 42, 0.16);
}
.vh-cta-card h2 {
  margin: 0 0 0.65rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--vh-text);
}
.vh-cta-card-text {
  margin: 0 0 1.4rem;
  font-size: 0.95rem;
  line-height: 1.65;
  color: var(--vh-text-sec);
}
.vh-cta-card-actions {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vh-cta-card-note {
  margin: 1rem 0 0;
  font-size: 0.82rem;
  color: var(--vh-text-muted);
}
.vh-hero-media img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
}

/* Logos */
.vh-logos-title {
  margin: 0 0 1.25rem;
  text-align: center;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--vh-text-muted);
}
.vh-logos-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 1.25rem 2.75rem;
}
.vh-logo-item {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  text-decoration: none;
  color: var(--vh-text-sec);
  opacity: 0.82;
  transition: opacity 0.15s ease;
}
.vh-logo-item:hover { opacity: 1; }
.vh-logo-wordmark {
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.vh-logo-sub {
  font-size: 0.75rem;
  color: var(--vh-text-muted);
}
.vh-logo-img {
  max-height: 30px;
  width: auto;
  display: block;
}

/* Stats */
.vh-stats-grid {
  display: grid;
  gap: 1.5rem;
}
.vh-stats-grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.vh-stats-grid--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.vh-stats-grid--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.vh-stat-item {
  padding: 1.5rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
}
.vh-stat-value {
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
  color: var(--vh-accent);
  line-height: 1.1;
}
.vh-stat-label {
  margin-top: 0.45rem;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--vh-text);
}
.vh-stat-detail {
  margin: 0.3rem 0 0;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--vh-text-muted);
}

/* Cards & Grids */
.vh-card-grid {
  display: grid;
  gap: 1.5rem;
}
.vh-card-grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.vh-card-grid--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.vh-card {
  background: var(--vh-surface);
  border: 1px solid var(--vh-border);
  border-radius: var(--vh-radius);
  padding: 1.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vh-kicker {
  font-size: 0.82rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--vh-accent);
}
.vh-card h3 {
  margin: 0;
  font-size: 1.12rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--vh-text);
}
.vh-card p {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.65;
  color: var(--vh-text-sec);
}
.vh-step-num {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--vh-accent-soft);
  color: var(--vh-accent);
  font-size: 0.9rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.vh-callout-banner {
  margin-top: 2rem;
  background: var(--vh-accent-soft);
  border: 1px solid color-mix(in srgb, var(--vh-accent) 24%, var(--vh-border));
  border-radius: var(--vh-radius);
  padding: 1.5rem 1.8rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}
.vh-callout-banner h3 { margin: 0 0 0.25rem; font-size: 1.08rem; color: var(--vh-text); }
.vh-callout-banner p { margin: 0; font-size: 0.94rem; color: var(--vh-text-sec); max-width: 65ch; }

/* Split Spotlight */
.vh-split-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 3rem;
  align-items: center;
}
.vh-split-grid--reverse .vh-split-media { order: -1; }
.vh-checklist {
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.vh-checklist li {
  position: relative;
  padding-left: 1.4rem;
  font-size: 0.94rem;
  line-height: 1.55;
  color: var(--vh-text-sec);
}
.vh-checklist li::before {
  content: "\u2713";
  position: absolute;
  left: 0;
  top: 0;
  color: var(--vh-accent);
  font-weight: 700;
}
.vh-split-actions { margin-top: 1.6rem; }
.vh-split-media img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
}
.vh-editorial-plate {
  min-height: 260px;
  padding: 2.25rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: linear-gradient(145deg, var(--vh-accent-soft) 0%, var(--vh-surface-subtle) 100%);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.5rem;
}
.vh-editorial-plate span { font-size: 0.84rem; font-weight: 700; color: var(--vh-accent); }
.vh-editorial-plate strong { font-size: 1.45rem; line-height: 1.25; color: var(--vh-text); text-wrap: balance; }

/* Testimonials */
.vh-quote-card {
  margin: 0;
  padding: 1.75rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.25rem;
}
.vh-quote-card blockquote {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 0.98rem;
  line-height: 1.68;
  color: var(--vh-text);
}
.vh-quote-card figcaption {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  font-size: 0.86rem;
}
.vh-quote-card figcaption strong { color: var(--vh-text); }
.vh-quote-card figcaption span { color: var(--vh-text-muted); }

/* Pricing */
.vh-price-card {
  padding: 2rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.vh-price-card--featured {
  border-color: var(--vh-accent);
  box-shadow: 0 12px 28px -18px color-mix(in srgb, var(--vh-accent) 45%, transparent);
}
.vh-price-head h3 { margin: 0 0 0.5rem; font-size: 1.15rem; color: var(--vh-text); }
.vh-price-row { display: flex; align-items: baseline; gap: 0.35rem; }
.vh-price-amount { font-size: 2.25rem; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -0.03em; color: var(--vh-text); }
.vh-price-period { font-size: 0.9rem; color: var(--vh-text-muted); }
.vh-price-desc { margin: 0.65rem 0 0; font-size: 0.92rem; line-height: 1.55; color: var(--vh-text-sec); }
.vh-price-card .vh-checklist { margin-top: 0; flex: 1; }

/* FAQ */
.vh-faq-list {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--vh-border);
}
.vh-faq-item {
  border-bottom: 1px solid var(--vh-border);
}
.vh-faq-item summary {
  list-style: none;
  padding: 1.15rem 0;
  font-size: 1.02rem;
  font-weight: 700;
  color: var(--vh-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.vh-faq-item summary::-webkit-details-marker { display: none; }
.vh-faq-item summary::after {
  content: "+";
  font-size: 1.25rem;
  font-weight: 500;
  color: var(--vh-accent);
  flex-shrink: 0;
}
.vh-faq-item[open] summary::after { content: "\u2212"; }
.vh-faq-answer p {
  margin: 0 0 1.25rem;
  font-size: 0.96rem;
  line-height: 1.7;
  color: var(--vh-text-sec);
  max-width: 68ch;
}

/* Gallery */
.vh-gallery-card {
  margin: 0;
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vh-gallery-card figure { margin: 0; display: flex; flex-direction: column; gap: 0.65rem; }
.vh-gallery-frame {
  aspect-ratio: 16 / 10;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  overflow: hidden;
  background: var(--vh-surface-subtle);
}
.vh-gallery-frame img { width: 100%; height: 100%; object-fit: cover; display: block; }
.vh-gallery-empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--vh-text-muted);
}
.vh-gallery-card figcaption {
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--vh-text-sec);
}

/* About */
.vh-about-grid {
  display: grid;
  grid-template-columns: 212px minmax(0, 1fr);
  gap: 3rem;
  align-items: start;
}
.vh-about-media {
  width: 212px;
  height: 212px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--vh-border);
  background: var(--vh-surface-subtle);
}
.vh-about-photo { width: 100%; height: 100%; object-fit: cover; display: block; }
.vh-about-monogram {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, var(--vh-accent-soft) 0%, var(--vh-surface-subtle) 100%);
  color: var(--vh-accent);
  font-size: 2.8rem;
  font-weight: 800;
}
.vh-about-role { margin: 0 0 0.45rem; font-size: 0.88rem; font-weight: 600; color: var(--vh-text-muted); }
.vh-about-body p { margin: 0 0 1rem; font-size: 1rem; line-height: 1.72; color: var(--vh-text-sec); max-width: 65ch; }
.vh-about-signature { font-weight: 700; color: var(--vh-text) !important; margin-top: 1.25rem !important; }

/* Blog Preview */
.vh-post-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}
.vh-post-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.6rem;
  background: var(--vh-surface);
  border: 1px solid var(--vh-border);
  border-radius: var(--vh-radius);
  text-decoration: none !important;
  color: inherit !important;
  transition: border-color 0.16s ease, transform 0.16s ease;
}
.vh-post-card:hover { border-color: var(--vh-accent); transform: translateY(-2px); }
.vh-meta-line { display: flex; flex-wrap: wrap; gap: 0.45rem; font-size: 0.82rem; color: var(--vh-text-muted); font-variant-numeric: tabular-nums; }
.vh-post-card h3 { margin: 0; font-size: 1.12rem; font-weight: 700; line-height: 1.35; color: var(--vh-text); }
.vh-post-card p { margin: 0; font-size: 0.93rem; line-height: 1.6; color: var(--vh-text-sec); }

/* CTA & Forms */
.vh-cta-band { max-width: 640px; margin: 0 auto; text-align: center; }
.vh-cta-band h2 { margin: 0 0 0.8rem; font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; letter-spacing: -0.025em; text-wrap: balance; color: var(--vh-text); }
.vh-cta-band p { margin: 0 0 1.65rem; font-size: 1.02rem; line-height: 1.65; color: var(--vh-text-sec); }
.vh-cta-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 0.75rem; }
.vh-cta-note { margin: 1rem 0 0 !important; font-size: 0.84rem !important; color: var(--vh-text-muted) !important; }
.vh-newsletter-form {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.65rem;
  max-width: 480px;
  margin: 0 auto;
}
.vh-newsletter-form input {
  flex: 1 1 240px;
  padding: 0.72rem 0.95rem;
  font-size: 0.95rem;
  font-family: inherit;
  border-radius: calc(var(--vh-radius) - 4px);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  color: var(--vh-text);
}
.vh-contact-form { display: flex; flex-direction: column; gap: 1.15rem; }
.vh-form-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
.vh-field { display: flex; flex-direction: column; gap: 0.4rem; }
.vh-field span { font-size: 0.86rem; font-weight: 600; color: var(--vh-text); }
.vh-field input,
.vh-field textarea {
  padding: 0.72rem 0.9rem;
  font-size: 0.94rem;
  font-family: inherit;
  border-radius: calc(var(--vh-radius) - 4px);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  color: var(--vh-text);
  box-sizing: border-box;
  width: 100%;
}
.vh-form-footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.vh-form-note { font-size: 0.82rem; color: var(--vh-text-muted); }

@media (max-width: 860px) {
  .vh-hero-grid,
  .vh-split-grid,
  .vh-about-grid,
  .vh-card-grid--3,
  .vh-card-grid--2,
  .vh-stats-grid--4,
  .vh-stats-grid--3,
  .vh-form-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .vh-split-grid--reverse .vh-split-media { order: 0; }
  .vh-about-media { width: 140px; height: 140px; }
  .vh-section { padding: 3.25rem 0; }
  .vh-hero { padding: 3.5rem 0 3rem; }
}
`;
}
var HOMEPAGE_SECTIONS_PLACEHOLDER = "<!-- VOLUDOC_HOMEPAGE_SECTIONS_PLACEHOLDER -->";
function injectHomepageSectionsStyles(html) {
  if (html.includes('id="voludoc-homepage-sections-styles"')) return html;
  const tag = `  <style id="voludoc-homepage-sections-styles">${getHomepageSectionsStyles()}</style>
`;
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${tag}</head>`) : `${tag}${html}`;
}

// src/generator/theme-sdk.ts
function getPageHref(page, context) {
  const cleanBase = context.baseUrl.replace(/\/+$/, "");
  const defaultLoc = (context.manifest.defaultLocale || context.manifest.siteConfig?.defaultLocale || "en").toLowerCase();
  const currentCode = (page.locale || context.currentLocale?.code || defaultLoc).toLowerCase();
  const isDefault = currentCode === defaultLoc;
  const unloc = (page.unlocalizedSlug ?? (page.slug === "index" ? "" : page.slug)).replace(/^\/+/, "");
  if (context.cleanUrls) {
    const cleanPath = isDefault ? unloc === "" || unloc === "index" ? "" : `${unloc}/` : unloc === "" || unloc === "index" ? `${currentCode}/` : `${currentCode}/${unloc}/`;
    return cleanBase ? `${cleanBase}/${cleanPath}` : `/${cleanPath}`;
  }
  const filename = isDefault ? unloc === "" || unloc === "index" ? "index.html" : `${unloc}.html` : unloc === "" || unloc === "index" ? `${currentCode}/index.html` : `${currentCode}/${unloc}.html`;
  return cleanBase ? `${cleanBase}/${filename}` : `/${filename}`;
}
function buildTemplateScope(context, theme, compiledCss, compiledJs, options = {}) {
  const head = renderHead(context);
  const searchModal = renderSearchModal(context.dict);
  const mobileHeader = renderMobileHeader(context);
  const topbar = renderStandardTopBar(context);
  const navBackdrop = renderNavBackdrop();
  const floatingExpandButton = renderFloatingExpandButton();
  const breadcrumbs = renderBreadcrumbs(context);
  const toc = renderTableOfContents(context.currentPage.toc);
  const pagination = renderPagination(context);
  const sidebar = renderNavTree(context.navigation, context.currentPage.slug, context.baseUrl, {
    collapsibleDetails: options.collapsibleNav !== false,
    cleanUrls: context.cleanUrls
  });
  const languagePicker = renderLanguagePicker(context);
  const homeHref = getLocalizedHomeHref(context);
  const page = context.currentPage;
  const frontmatter = page.frontmatter || {};
  const layoutName = String(frontmatter.layout || page.layout || "default");
  const bodyHtml = renderMarkdownToHtml(page.content);
  const isHome = page.unlocalizedSlug === "" || page.slug === "" || page.slug === "index" || page.relativePath === "index.md";
  const publishedAt = page.kind === "post" && page.publishedAt ? String(page.publishedAt) : frontmatter.publishedAt ? String(frontmatter.publishedAt) : frontmatter.date ? String(frontmatter.date) : "";
  const author = frontmatter.author ? String(frontmatter.author) : "";
  const tags = page.kind === "post" && Array.isArray(page.tags) ? page.tags : Array.isArray(frontmatter.tags) ? frontmatter.tags : [];
  const categories = page.kind === "post" && Array.isArray(page.categories) ? page.categories : Array.isArray(frontmatter.categories) ? frontmatter.categories : [];
  const visiblePages = context.allPages.filter((p) => !p.hidden && p.slug !== "404").map((p) => {
    const pFm = p.frontmatter || {};
    const pDate = p.kind === "post" && p.publishedAt ? String(p.publishedAt) : pFm.publishedAt ? String(pFm.publishedAt) : pFm.date ? String(pFm.date) : "";
    const pTags = p.kind === "post" && Array.isArray(p.tags) ? p.tags : Array.isArray(pFm.tags) ? pFm.tags : [];
    const pCats = p.kind === "post" && Array.isArray(p.categories) ? p.categories : Array.isArray(pFm.categories) ? pFm.categories : [];
    return {
      id: p.id,
      kind: p.kind,
      title: p.title,
      description: p.description || "",
      slug: p.slug,
      unlocalizedSlug: p.unlocalizedSlug ?? p.slug,
      href: getPageHref(p, context),
      publishedAt: pDate,
      date: pDate,
      author: pFm.author || "",
      tags: pTags,
      categories: pCats,
      badge: pFm.badge || pFm.version || "",
      version: pFm.version || "",
      cover: pFm.cover || pFm.image || "",
      readingTime: p.readingTime?.text || "",
      frontmatter: pFm,
      isCurrent: p.id === page.id
    };
  });
  const posts = visiblePages.filter((p) => p.kind === "post").sort((a, b) => {
    const da = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const db = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return db - da;
  });
  const navItems = context.navigation.map((item) => {
    const cleanBase2 = context.baseUrl.replace(/\/+$/, "");
    let href = item.href;
    if (!href) {
      const slug = (item.sourceId || item.relativePath || "").replace(/\.(md|markdown)$/i, "").replace(/\/index$/i, "") || "index";
      if (context.cleanUrls) {
        href = slug === "index" ? cleanBase2 ? `${cleanBase2}/` : "/" : cleanBase2 ? `${cleanBase2}/${slug}/` : `/${slug}/`;
      } else {
        href = slug === "index" ? cleanBase2 ? `${cleanBase2}/index.html` : "/index.html" : cleanBase2 ? `${cleanBase2}/${slug}.html` : `/${slug}.html`;
      }
    } else if (!href.startsWith("http://") && !href.startsWith("https://") && !href.startsWith("/") && !href.startsWith("#")) {
      href = cleanBase2 ? `${cleanBase2}/${href}` : `/${href}`;
    } else if (href.startsWith("/") && cleanBase2 && !href.startsWith(cleanBase2 + "/")) {
      href = `${cleanBase2}${href}`;
    }
    return {
      title: item.title,
      href,
      icon: item.icon || "",
      badge: item.badge || ""
    };
  });
  const cleanBase = context.baseUrl.replace(/\/+$/, "");
  const translations = (context.translations || []).map((t) => {
    let href = t.url;
    if (href && !href.startsWith("http://") && !href.startsWith("https://") && !href.startsWith("#") && !href.startsWith("/")) {
      href = cleanBase ? `${cleanBase}/${href}` : `/${href}`;
    }
    return {
      code: t.locale.code,
      upperCode: t.locale.code.toUpperCase(),
      label: t.locale.label,
      href,
      isCurrent: t.isCurrent
    };
  });
  const rawSections = Array.isArray(frontmatter.sections) ? frontmatter.sections : [];
  const homepageSections = rawSections.length > 0 ? renderHomepageSectionsHtml(rawSections, {
    baseUrl: context.baseUrl,
    siteTitle: context.siteTitle,
    posts: posts.map((p) => ({
      title: p.title,
      href: p.href,
      description: p.description,
      date: p.date,
      author: p.author,
      readingTime: p.readingTime
    }))
  }) : "";
  return {
    // Trusted pre-rendered HTML tokens (also accessible via {{{ ... }}})
    head,
    styles: compiledCss,
    css: compiledCss,
    scripts: compiledJs,
    js: compiledJs,
    content: bodyHtml,
    body: bodyHtml,
    homepageSections,
    hasSections: rawSections.length > 0,
    sidebar,
    nav: sidebar,
    navigation: sidebar,
    toc,
    breadcrumbs,
    pagination,
    searchModal,
    search_modal: searchModal,
    mobileHeader,
    mobile_header: mobileHeader,
    topbar,
    standardTopBar: topbar,
    navBackdrop,
    nav_backdrop: navBackdrop,
    floatingExpandButton,
    floating_expand_button: floatingExpandButton,
    languagePicker,
    langPicker: languagePicker,
    // Flat page/site metadata (backwards compatible with existing layouts)
    title: page.title || context.siteTitle,
    description: page.description || context.manifest.description || "",
    siteTitle: context.siteTitle,
    site_title: context.siteTitle,
    siteDescription: context.manifest.description || "",
    homeHref,
    baseUrl: context.baseUrl,
    siteUrl: context.siteUrl || "",
    locale: context.currentLocale?.code || "en",
    lang: context.currentLocale?.lang || context.currentLocale?.code || "en",
    dir: context.currentLocale?.dir || "ltr",
    themeName: theme.meta.name,
    layout: layoutName,
    year: (/* @__PURE__ */ new Date()).getFullYear(),
    publishedAt,
    date: publishedAt,
    author,
    tags,
    categories,
    readingTime: page.readingTime?.text || "",
    isHome,
    hasToc: toc.length > 0,
    hasPosts: posts.length > 0,
    isMultilingual: Boolean(context.locales && context.locales.length > 1),
    // Rich structured objects for Astro-style templates
    site: {
      title: context.siteTitle,
      description: context.manifest.description || "",
      baseUrl: context.baseUrl,
      siteUrl: context.siteUrl || "",
      homeHref
    },
    page: {
      id: page.id,
      kind: page.kind,
      title: page.title || context.siteTitle,
      description: page.description || "",
      slug: page.slug,
      unlocalizedSlug: page.unlocalizedSlug ?? page.slug,
      href: getPageHref(page, context),
      publishedAt,
      date: publishedAt,
      author,
      tags,
      categories,
      readingTime: page.readingTime?.text || "",
      frontmatter,
      isHome
    },
    posts,
    featuredPost: posts[0] || null,
    otherPosts: posts.slice(1),
    pages: visiblePages,
    navItems,
    translations,
    frontmatter,
    themeConfig: context.themeConfig || {},
    dict: context.dict || {}
  };
}
function defineTheme(def) {
  const meta = {
    id: def.id,
    name: def.name,
    description: def.description,
    author: def.author,
    version: def.version,
    category: def.category,
    extends: def.extends
  };
  const baseTheme = def.extends ? themeRegistry.get(def.extends) : void 0;
  const normalizedLayouts = {};
  if (def.layouts) {
    for (const [k, v] of Object.entries(def.layouts)) {
      normalizedLayouts[k.toLowerCase()] = v;
    }
  }
  const normalizedComponents = {};
  if (def.components) {
    for (const [k, v] of Object.entries(def.components)) {
      normalizedComponents[k.toLowerCase()] = v;
    }
  }
  const variablesCss = compileThemeTokensCss(def.tokens, def.variables);
  const theme = {
    meta,
    renderStyles() {
      const parts = [];
      if (baseTheme?.renderStyles) {
        parts.push(baseTheme.renderStyles());
      } else if (def.options?.includeBaseStyles !== false) {
        parts.push(
          getBaseResetStyles(),
          getMarkdownProseStyles(),
          getSearchModalStyles(),
          getCopyButtonStyles(),
          getMermaidStyles(),
          getResponsiveNavigationStyles(),
          getPaginationStyles(),
          getBreadcrumbsStyles(),
          getReadingEnhancementsStyles()
        );
      }
      if (variablesCss) parts.push(variablesCss);
      if (def.styles) parts.push(def.styles);
      return parts.filter(Boolean).join("\n\n");
    },
    renderScripts() {
      const parts = [];
      if (baseTheme?.renderScripts) {
        parts.push(baseTheme.renderScripts());
      } else {
        parts.push(getBaseClientBundle());
      }
      if (def.scripts) parts.push(def.scripts);
      return parts.filter(Boolean).join("\n\n");
    },
    renderPage(context) {
      const mergedComponents = { ...normalizedComponents };
      if (context.components) {
        for (const [k, v] of Object.entries(context.components)) {
          mergedComponents[k.toLowerCase()] = v;
        }
      }
      const fmLayout = String(context.currentPage.frontmatter?.layout || "").toLowerCase();
      const isHome = context.currentPage.unlocalizedSlug === "" || context.currentPage.slug === "" || context.currentPage.slug === "index";
      let chosenLayout;
      if (fmLayout && normalizedLayouts[fmLayout]) {
        chosenLayout = normalizedLayouts[fmLayout];
      } else if (isHome && normalizedLayouts.home) {
        chosenLayout = normalizedLayouts.home;
      } else if (context.currentPage.kind === "post" && normalizedLayouts.post) {
        chosenLayout = normalizedLayouts.post;
      } else {
        chosenLayout = normalizedLayouts.default || normalizedLayouts.layout || normalizedLayouts.base;
      }
      if (chosenLayout) {
        const compiledCss = this.renderStyles();
        const compiledJs = this.renderScripts();
        const scope = buildTemplateScope(context, this, compiledCss, compiledJs, {
          collapsibleNav: def.options?.collapsibleNav
        });
        return renderTemplate(chosenLayout, scope, { components: mergedComponents });
      }
      const fallback = baseTheme || themeRegistry.get("docs");
      return fallback.renderPage({
        ...context,
        customStyles: [context.customStyles, variablesCss, def.styles].filter(Boolean).join("\n\n"),
        customScripts: [context.customScripts, def.scripts].filter(Boolean).join("\n\n")
      });
    }
  };
  return theme;
}
function isSiteTheme(value) {
  return Boolean(value) && typeof value === "object" && typeof value.renderPage === "function" && typeof value.renderStyles === "function" && typeof value.renderScripts === "function" && Boolean(value.meta?.id);
}
function isComposableThemeDefinition(value) {
  return Boolean(value) && typeof value === "object" && typeof value.id === "string" && typeof value.name === "string" && !isSiteTheme(value);
}

// src/generator/themes/folder-loader.ts
function collectFilesRecursive(dirPath, extPattern, baseDir = dirPath) {
  if (!fs2.existsSync(dirPath) || !fs2.statSync(dirPath).isDirectory()) {
    return [];
  }
  const collected = [];
  const entries = fs2.readdirSync(dirPath, { withFileTypes: true }).sort(
    (a, b) => a.name.localeCompare(b.name)
  );
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const fullPath = path2.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collected.push(...collectFilesRecursive(fullPath, extPattern, baseDir));
    } else if (entry.isFile() && extPattern.test(entry.name)) {
      collected.push(fullPath);
    }
  }
  return collected;
}
function readHtmlFilesInSubdir(dirPath, options = {}) {
  const result = {};
  const files = collectFilesRecursive(dirPath, /\.html?$/i);
  for (const filePath of files) {
    const rawName = path2.basename(filePath).replace(/\.html?$/i, "");
    const key = options.lowercaseKeys ? rawName.toLowerCase() : rawName;
    result[key] = fs2.readFileSync(filePath, "utf-8").trim();
  }
  return result;
}
function readMergedAssets(rootDir, rootFilenames, subdirName, extPattern) {
  const parts = [];
  for (const fileName of rootFilenames) {
    const candidate = path2.join(rootDir, fileName);
    if (fs2.existsSync(candidate) && fs2.statSync(candidate).isFile()) {
      const content = fs2.readFileSync(candidate, "utf-8").trim();
      if (content) parts.push(content);
    }
  }
  const subFiles = collectFilesRecursive(path2.join(rootDir, subdirName), extPattern);
  for (const filePath of subFiles) {
    const content = fs2.readFileSync(filePath, "utf-8").trim();
    if (content) parts.push(content);
  }
  return parts.join("\n\n");
}
function readThemeDefinitionFromFolder(folderPath) {
  const resolvedDir = path2.resolve(folderPath);
  if (!fs2.existsSync(resolvedDir) || !fs2.statSync(resolvedDir).isDirectory()) {
    throw new Error(`Theme directory not found: ${resolvedDir}`);
  }
  let config = {};
  const jsonPath = path2.join(resolvedDir, "theme.json");
  const yamlPath = path2.join(resolvedDir, "theme.yaml");
  const ymlPath = path2.join(resolvedDir, "theme.yml");
  if (fs2.existsSync(jsonPath)) {
    try {
      config = JSON.parse(fs2.readFileSync(jsonPath, "utf-8"));
    } catch (e) {
      console.warn(`Failed to parse theme.json in ${resolvedDir}:`, e);
    }
  } else if (fs2.existsSync(yamlPath)) {
    try {
      config = YAML3.parse(fs2.readFileSync(yamlPath, "utf-8")) || {};
    } catch (e) {
      console.warn(`Failed to parse theme.yaml in ${resolvedDir}:`, e);
    }
  } else if (fs2.existsSync(ymlPath)) {
    try {
      config = YAML3.parse(fs2.readFileSync(ymlPath, "utf-8")) || {};
    } catch (e) {
      console.warn(`Failed to parse theme.yml in ${resolvedDir}:`, e);
    }
  }
  const folderName = path2.basename(resolvedDir);
  const themeId = config.id || folderName.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  const themeName = config.name || folderName.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const customCss = readMergedAssets(resolvedDir, ["style.css", "styles.css"], "styles", /\.css$/i);
  const customJs = readMergedAssets(resolvedDir, ["script.js", "scripts.js"], "scripts", /\.js$/i);
  const layouts = readHtmlFilesInSubdir(path2.join(resolvedDir, "layouts"), {
    lowercaseKeys: true
  });
  const layoutHtmlPath = path2.join(resolvedDir, "layout.html");
  const templateHtmlPath = path2.join(resolvedDir, "template.html");
  if (!layouts.default) {
    if (fs2.existsSync(layoutHtmlPath)) {
      layouts.default = fs2.readFileSync(layoutHtmlPath, "utf-8").trim();
    } else if (fs2.existsSync(templateHtmlPath)) {
      layouts.default = fs2.readFileSync(templateHtmlPath, "utf-8").trim();
    }
  }
  const components = readHtmlFilesInSubdir(path2.join(resolvedDir, "components"), {
    lowercaseKeys: false
  });
  const def = {
    id: themeId,
    name: themeName,
    description: config.description || `Custom theme loaded from ${folderName}`,
    category: config.category || "docs"
  };
  if (config.author) def.author = config.author;
  if (config.version) def.version = config.version;
  if (config.extends) def.extends = config.extends;
  if (config.tokens) def.tokens = config.tokens;
  if (config.variables) def.variables = config.variables;
  if (customCss) def.styles = customCss;
  if (customJs) def.scripts = customJs;
  if (Object.keys(components).length > 0) def.components = components;
  if (Object.keys(layouts).length > 0) def.layouts = layouts;
  if (config.options && (config.options.collapsibleNav !== void 0 || config.options.includeBaseStyles !== void 0)) {
    def.options = {};
    if (config.options.collapsibleNav !== void 0) {
      def.options.collapsibleNav = config.options.collapsibleNav;
    }
    if (config.options.includeBaseStyles !== void 0) {
      def.options.includeBaseStyles = config.options.includeBaseStyles;
    }
  }
  return def;
}
function loadThemeFromFolder(folderPath) {
  return defineTheme(readThemeDefinitionFromFolder(folderPath));
}

// src/generator/theme-registry.ts
import fs3 from "node:fs";
var ThemeRegistry = class {
  constructor() {
    this.themes = /* @__PURE__ */ new Map();
    this.register(portfolioTheme);
    this.register(docsTheme);
    this.register(hyperbookTheme);
    this.register(developerTheme);
    this.register(minimalStreamTheme);
    this.register(apiConsoleTheme);
    this.register(workspaceTheme);
  }
  register(theme) {
    this.themes.set(theme.meta.id, theme);
  }
  registerFromFolder(folderPath) {
    const theme = loadThemeFromFolder(folderPath);
    this.register(theme);
    return theme;
  }
  get(themeIdOrPath) {
    if (!themeIdOrPath) return void 0;
    const direct = this.themes.get(themeIdOrPath);
    if (direct) return direct;
    if (themeIdOrPath.toLowerCase() === "personal") {
      return this.themes.get("portfolio");
    }
    const packMatch = themeIdOrPath.trim().match(/^@volulabs\/voludoc-themes[/:]([a-z0-9-]+)$/i);
    if (packMatch) {
      const registeredPackTheme = this.themes.get(packMatch[1].toLowerCase());
      if (registeredPackTheme) return registeredPackTheme;
    }
    const isNodeRuntime = typeof process !== "undefined" && Boolean(process.versions && process.versions.node);
    if (isNodeRuntime && !themeIdOrPath.startsWith("@") && (themeIdOrPath.startsWith(".") || themeIdOrPath.startsWith("/") || themeIdOrPath.includes("/") || themeIdOrPath.includes("\\")) && fs3.existsSync(themeIdOrPath) && fs3.statSync(themeIdOrPath).isDirectory()) {
      try {
        return this.registerFromFolder(themeIdOrPath);
      } catch (err) {
        console.warn(`Could not load theme from folder ${themeIdOrPath}:`, err);
      }
    }
    return void 0;
  }
  getAll() {
    return Array.from(this.themes.values());
  }
};
var themeRegistry = new ThemeRegistry();

// src/generator/custom-engine.ts
import YAML4 from "yaml";
function getAssetText(asset) {
  if (!asset.rawContent) return "";
  if (typeof asset.rawContent === "string") return asset.rawContent;
  return new TextDecoder().decode(asset.rawContent);
}
function discoverCustomLayouts(assets) {
  const layouts = /* @__PURE__ */ new Map();
  if (!assets) return layouts;
  for (const asset of assets) {
    const rel = asset.relativePath.replace(/\\/g, "/");
    if (/(?:^|\/)(?:\.voludoc\/)?theme\/layouts\//i.test(rel)) continue;
    const match = rel.match(/(?:^|\/|\.voludoc\/)layouts\/([^/]+)\.html$/i);
    if (match) {
      const layoutName = match[1].toLowerCase();
      const content = getAssetText(asset);
      if (content.trim()) {
        layouts.set(layoutName, content);
      }
    }
  }
  return layouts;
}
function discoverCustomComponents(assets) {
  const components = /* @__PURE__ */ new Map();
  if (!assets) return components;
  for (const asset of assets) {
    const rel = asset.relativePath.replace(/\\/g, "/");
    if (/(?:^|\/)(?:\.voludoc\/)?theme\/components\//i.test(rel)) continue;
    const match = rel.match(/(?:^|\/|\.voludoc\/)(?:components|overrides)\/([^/]+)\.html$/i);
    if (match) {
      const componentName = match[1].toLowerCase();
      const content = getAssetText(asset);
      if (content.trim()) {
        components.set(componentName, content);
      }
    }
  }
  return components;
}
function renderMarkdownComponent(template, attrs, innerContent, components) {
  const scope = {
    ...attrs,
    props: attrs,
    content: innerContent
  };
  const namedSlots = /* @__PURE__ */ new Map();
  const slotRegex = /<([a-zA-Z][a-zA-Z0-9-]*)([^>]*\bslot\s*=\s*["']([a-zA-Z0-9_-]+)["'][^>]*)>([\s\S]*?)<\/\1>/g;
  const defaultSlot = innerContent.replace(slotRegex, (_full, tag, slotAttrs, slotName, body) => {
    const key = slotName.toLowerCase();
    if (tag.toLowerCase() === "template") {
      namedSlots.set(key, (namedSlots.get(key) || "") + body.trim());
    } else {
      const cleaned = slotAttrs.replace(/\s*\bslot\s*=\s*["'][a-zA-Z0-9_-]+["']/g, "");
      namedSlots.set(key, (namedSlots.get(key) || "") + `<${tag}${cleaned}>${body}</${tag}>`);
    }
    return "";
  }).trim();
  let hydrated = template;
  hydrated = hydrated.replace(
    /<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*>([\s\S]*?)<\/slot>/gi,
    (_m, name, fallback) => namedSlots.get(name.toLowerCase()) || fallback
  );
  hydrated = hydrated.replace(
    /<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*\/\s*>/gi,
    (_m, name) => namedSlots.get(name.toLowerCase()) || ""
  );
  hydrated = hydrated.replace(
    /<slot\s*>([\s\S]*?)<\/slot>/gi,
    (_m, fallback) => defaultSlot !== "" ? defaultSlot : fallback
  );
  hydrated = hydrated.replace(/<slot\s*\/\s*>/gi, () => defaultSlot);
  scope.content = defaultSlot || attrs.content || "";
  return renderTemplate(hydrated, scope, {
    components,
    rawKeys: /* @__PURE__ */ new Set(["content"])
  });
}
function expandCustomComponents(markdown, components) {
  if (!markdown || components.size === 0) return markdown;
  const codeBlocks = [];
  let result = markdown.replace(/(^|\n)(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\2[ \t]*(?=\n|$)/g, (block) => {
    const idx = codeBlocks.length;
    codeBlocks.push(block);
    return `VCB${idx}`;
  });
  result = result.replace(
    /\{\{#component\s+name=["']([a-zA-Z0-9_-]+)["']([^}]*)\}\}([\s\S]*?)\{\{\/component\}\}/gi,
    (_match, name, attrStr, inner) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, inner.trim(), components);
    }
  );
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^>]*)>([\s\S]*?)<\/component>/gi,
    (_match, name, attrStr, inner) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, inner.trim(), components);
    }
  );
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^/>]*)\/>/gi,
    (_match, name, attrStr) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, "", components);
    }
  );
  result = result.replace(
    /\{\{>\s*([a-zA-Z0-9_-]+)([^}]*)\}\}/gi,
    (_match, name, attrStr) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, attrs.content || "", components);
    }
  );
  result = result.replace(
    /<([A-Z][a-zA-Z0-9_-]*)([^>]*?)\/>/g,
    (_match, name, attrStr) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, "", components);
    }
  );
  result = result.replace(
    /<([A-Z][a-zA-Z0-9_-]*)(?=[\s>])([^>]*)>([\s\S]*?)<\/\1>/g,
    (_match, name, attrStr, inner) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, inner.trim(), components);
    }
  );
  if (codeBlocks.length > 0) {
    result = result.replace(/\x1aVCB(\d+)\x1a/g, (_m, idx) => codeBlocks[Number(idx)] ?? "");
  }
  return result;
}
function renderCustomLayout(templateHtml, context, theme, compiledCss, compiledJs) {
  const scope = buildTemplateScope(context, theme, compiledCss, compiledJs);
  return renderTemplate(templateHtml, scope, {
    components: context.components || {}
  });
}
function applyBuiltInThemeSlotOverrides(html, context, theme, compiledCss, compiledJs, customComponents) {
  if (!customComponents || customComponents.size === 0) return html;
  const hasBanner = customComponents.has("banner");
  const hasBeforeContent = customComponents.has("beforecontent");
  const hasAfterContent = customComponents.has("aftercontent");
  const hasFooter = customComponents.has("footer");
  if (!hasBanner && !hasBeforeContent && !hasAfterContent && !hasFooter) {
    return html;
  }
  const scope = buildTemplateScope(context, theme, compiledCss, compiledJs);
  const compObj = Object.fromEntries(customComponents);
  let out = html;
  if (hasBanner) {
    const bannerHtml = renderTemplate(customComponents.get("banner"), scope, { components: compObj });
    out = out.replace(/(<body[^>]*>)/i, `$1
<div class="voludoc-slot-banner">${bannerHtml}</div>`);
  }
  if (hasBeforeContent) {
    const beforeHtml = renderTemplate(customComponents.get("beforecontent"), scope, { components: compObj });
    out = out.replace(/(<article\b[^>]*>)/i, `$1
<div class="voludoc-slot-before-content">${beforeHtml}</div>`);
  }
  if (hasAfterContent) {
    const afterHtml = renderTemplate(customComponents.get("aftercontent"), scope, { components: compObj });
    out = out.replace(/(<\/article>)/i, `<div class="voludoc-slot-after-content">${afterHtml}</div>
$1`);
  }
  if (hasFooter) {
    const footerHtml = renderTemplate(customComponents.get("footer"), scope, { components: compObj });
    out = out.replace(/(<\/body>)/i, `<div class="voludoc-slot-footer">${footerHtml}</div>
$1`);
  }
  return out;
}
function discoverCustomTheme(manifest) {
  if (!manifest.assets || manifest.assets.length === 0) return null;
  let themeYamlContent = null;
  let layoutHtmlContent = null;
  let styleCssContent = null;
  let scriptJsContent = null;
  const themeLayouts = {};
  const themeComponents = {};
  for (const asset of manifest.assets) {
    const rel = asset.relativePath.replace(/\\/g, "/");
    const layoutDirMatch = rel.match(/(?:^|\/)(?:\.voludoc\/)?theme\/layouts\/([^/]+)\.html$/i);
    const compDirMatch = rel.match(/(?:^|\/)(?:\.voludoc\/)?theme\/components\/([^/]+)\.html$/i);
    if (layoutDirMatch) {
      themeLayouts[layoutDirMatch[1].toLowerCase()] = getAssetText(asset);
    } else if (compDirMatch) {
      themeComponents[compDirMatch[1].toLowerCase()] = getAssetText(asset);
    } else if (rel.match(/(?:^|\/|\.voludoc\/|theme\/)(?:theme\.ya?ml|theme\.json)$/i)) {
      themeYamlContent = getAssetText(asset);
    } else if (rel.match(/(?:^|\/|\.voludoc\/|theme\/)(?:layout|template)\.html$/i)) {
      layoutHtmlContent = getAssetText(asset);
    } else if (rel.match(/(?:^|\/|\.voludoc\/|theme\/)(?:style|styles)\.css$/i)) {
      styleCssContent = getAssetText(asset);
    } else if (rel.match(/(?:^|\/|\.voludoc\/|theme\/)(?:script|scripts)\.js$/i)) {
      scriptJsContent = getAssetText(asset);
    }
  }
  if (layoutHtmlContent && !themeLayouts.default) {
    themeLayouts.default = layoutHtmlContent;
  }
  if (!themeYamlContent && Object.keys(themeLayouts).length === 0) {
    return null;
  }
  let themeConfig = {};
  if (themeYamlContent) {
    try {
      if (themeYamlContent.trim().startsWith("{")) {
        themeConfig = JSON.parse(themeYamlContent);
      } else {
        themeConfig = YAML4.parse(themeYamlContent) || {};
      }
    } catch {
    }
  }
  return defineTheme({
    id: String(themeConfig.id || "repo-custom-theme"),
    name: String(themeConfig.name || "Custom Repo Theme"),
    description: String(themeConfig.description || "Custom theme loaded directly from repository"),
    author: typeof themeConfig.author === "string" ? themeConfig.author : void 0,
    version: typeof themeConfig.version === "string" ? themeConfig.version : void 0,
    category: themeConfig.category || "docs",
    extends: typeof themeConfig.extends === "string" ? themeConfig.extends : void 0,
    variables: themeConfig.variables && typeof themeConfig.variables === "object" ? themeConfig.variables : void 0,
    styles: styleCssContent || void 0,
    scripts: scriptJsContent || void 0,
    layouts: Object.keys(themeLayouts).length > 0 ? themeLayouts : void 0,
    components: Object.keys(themeComponents).length > 0 ? themeComponents : void 0
  });
}

// src/generator/i18n.ts
var BUILTIN_I18N_DICTIONARIES = {
  en: {
    searchPlaceholder: "Search documentation...",
    searchShortcut: "Ctrl+K",
    onThisPage: "On this page",
    previous: "Previous",
    next: "Next",
    toggleTheme: "Toggle dark/light mode",
    toggleNav: "Toggle navigation menu",
    openMenu: "Open navigation menu",
    collapseSidebar: "Collapse sidebar",
    copied: "Copied!",
    copy: "Copy",
    home: "Home",
    readingTime: "{min} min read",
    tocNoOutline: "No outline",
    language: "Language",
    switchLanguage: "Switch language",
    noResults: "No results found",
    selectLanguage: "Select language",
    documentation: "Documentation",
    navigation: "Navigation",
    chapters: "Chapters",
    pages: "Pages",
    apiReference: "API Reference",
    type: "Type",
    readingTimeLabel: "Reading Time",
    minuteShort: "mins",
    author: "Author",
    category: "Category",
    date: "Date",
    tags: "Tags",
    words: "{count} words",
    wordsLabel: "words",
    featuredProjects: "Featured Projects",
    recentNotes: "Recent Notes & Articles",
    referencedIn: "Referenced in:",
    publishedWith: "Published with {brand} \u2022 {year}",
    request: "REQUEST",
    response: "RESPONSE",
    navigateWith: "Navigate with",
    select: "Select",
    close: "Close",
    kind_page: "Page",
    kind_post: "Post",
    kind_collection: "Collection"
  },
  vi: {
    searchPlaceholder: "T\xECm ki\u1EBFm t\xE0i li\u1EC7u...",
    searchShortcut: "Ctrl+K",
    onThisPage: "M\u1EE5c l\u1EE5c",
    previous: "Trang tr\u01B0\u1EDBc",
    next: "Trang sau",
    toggleTheme: "\u0110\u1ED5i giao di\u1EC7n s\xE1ng/t\u1ED1i",
    toggleNav: "B\u1EADt/t\u1EAFt menu \u0111i\u1EC1u h\u01B0\u1EDBng",
    openMenu: "M\u1EDF menu \u0111i\u1EC1u h\u01B0\u1EDBng",
    collapseSidebar: "Thu g\u1ECDn thanh b\xEAn",
    copied: "\u0110\xE3 sao ch\xE9p!",
    copy: "Sao ch\xE9p",
    home: "Trang ch\u1EE7",
    readingTime: "{min} ph\xFAt \u0111\u1ECDc",
    tocNoOutline: "Kh\xF4ng c\xF3 m\u1EE5c l\u1EE5c",
    language: "Ng\xF4n ng\u1EEF",
    switchLanguage: "\u0110\u1ED5i ng\xF4n ng\u1EEF",
    noResults: "Kh\xF4ng t\xECm th\u1EA5y k\u1EBFt qu\u1EA3",
    selectLanguage: "Ch\u1ECDn ng\xF4n ng\u1EEF",
    documentation: "T\xE0i li\u1EC7u",
    navigation: "\u0110i\u1EC1u h\u01B0\u1EDBng",
    chapters: "Ch\u01B0\u01A1ng m\u1EE5c",
    pages: "Trang",
    apiReference: "Tham chi\u1EBFu API",
    type: "Lo\u1EA1i",
    readingTimeLabel: "Th\u1EDDi gian \u0111\u1ECDc",
    minuteShort: "ph\xFAt",
    author: "T\xE1c gi\u1EA3",
    category: "Danh m\u1EE5c",
    date: "Ng\xE0y",
    tags: "Th\u1EBB",
    words: "{count} t\u1EEB",
    wordsLabel: "t\u1EEB",
    featuredProjects: "D\u1EF1 \xE1n n\u1ED5i b\u1EADt",
    recentNotes: "B\xE0i vi\u1EBFt & Ghi ch\xFA g\u1EA7n \u0111\xE2y",
    referencedIn: "\u0110\u01B0\u1EE3c li\xEAn k\u1EBFt t\u1EA1i:",
    publishedWith: "Xu\u1EA5t b\u1EA3n v\u1EDBi {brand} \u2022 {year}",
    request: "Y\xCAU C\u1EA6U",
    response: "PH\u1EA2N H\u1ED2I",
    navigateWith: "\u0110i\u1EC1u h\u01B0\u1EDBng b\u1EB1ng",
    select: "Ch\u1ECDn",
    close: "\u0110\xF3ng",
    kind_page: "Trang",
    kind_post: "B\xE0i vi\u1EBFt",
    kind_collection: "B\u1ED9 s\u01B0u t\u1EADp"
  },
  fr: {
    searchPlaceholder: "Rechercher dans la documentation...",
    searchShortcut: "Ctrl+K",
    onThisPage: "Sur cette page",
    previous: "Pr\xE9c\xE9dent",
    next: "Suivant",
    toggleTheme: "Changer de th\xE8me clair/sombre",
    toggleNav: "Basculer le menu de navigation",
    openMenu: "Ouvrir le menu de navigation",
    collapseSidebar: "R\xE9duire le panneau lat\xE9ral",
    copied: "Copi\xE9 !",
    copy: "Copier",
    home: "Accueil",
    readingTime: "{min} min de lecture",
    tocNoOutline: "Aucun sommaire",
    language: "Langue",
    switchLanguage: "Changer de langue",
    noResults: "Aucun r\xE9sultat trouv\xE9",
    selectLanguage: "Choisir la langue",
    documentation: "Documentation",
    navigation: "Navigation",
    chapters: "Chapitres",
    pages: "Pages",
    apiReference: "R\xE9f\xE9rence API",
    type: "Type",
    readingTimeLabel: "Temps de lecture",
    minuteShort: "min",
    author: "Auteur",
    category: "Cat\xE9gorie",
    date: "Date",
    tags: "\xC9tiquettes",
    words: "{count} mots",
    wordsLabel: "mots",
    featuredProjects: "Projets phares",
    recentNotes: "Notes et articles r\xE9cents",
    referencedIn: "R\xE9f\xE9renc\xE9 dans :",
    publishedWith: "Publi\xE9 avec {brand} \u2022 {year}",
    request: "REQU\xCATE",
    response: "R\xC9PONSE",
    navigateWith: "Naviguer avec",
    select: "S\xE9lectionner",
    close: "Fermer",
    kind_page: "Page",
    kind_post: "Article",
    kind_collection: "Collection"
  },
  es: {
    searchPlaceholder: "Buscar documentaci\xF3n...",
    searchShortcut: "Ctrl+K",
    onThisPage: "En esta p\xE1gina",
    previous: "Anterior",
    next: "Siguiente",
    toggleTheme: "Alternar modo oscuro/claro",
    toggleNav: "Alternar men\xFA de navegaci\xF3n",
    openMenu: "Abrir men\xFA de navegaci\xF3n",
    collapseSidebar: "Colapsar barra lateral",
    copied: "\xA1Copiado!",
    copy: "Copiar",
    home: "Inicio",
    readingTime: "{min} min de lectura",
    tocNoOutline: "Sin contenido",
    language: "Idioma",
    switchLanguage: "Cambiar idioma",
    noResults: "No se encontraron resultados",
    selectLanguage: "Seleccionar idioma",
    documentation: "Documentaci\xF3n",
    navigation: "Navegaci\xF3n",
    chapters: "Cap\xEDtulos",
    pages: "P\xE1ginas",
    apiReference: "Referencia API",
    type: "Tipo",
    readingTimeLabel: "Tiempo de lectura",
    minuteShort: "min",
    author: "Autor",
    category: "Categor\xEDa",
    date: "Fecha",
    tags: "Etiquetas",
    words: "{count} palabras",
    wordsLabel: "palabras",
    featuredProjects: "Proyectos destacados",
    recentNotes: "Notas y art\xEDculos recientes",
    referencedIn: "Referenciado en:",
    publishedWith: "Publicado con {brand} \u2022 {year}",
    request: "PETICI\xD3N",
    response: "RESPUESTA",
    navigateWith: "Navegar con",
    select: "Seleccionar",
    close: "Cerrar",
    kind_page: "P\xE1gina",
    kind_post: "Art\xEDculo",
    kind_collection: "Colecci\xF3n"
  }
};
var WELL_KNOWN_LOCALES = {
  en: { label: "English", lang: "en-US", dir: "ltr" },
  vi: { label: "Ti\u1EBFng Vi\u1EC7t", lang: "vi-VN", dir: "ltr" },
  fr: { label: "Fran\xE7ais", lang: "fr-FR", dir: "ltr" },
  es: { label: "Espa\xF1ol", lang: "es-ES", dir: "ltr" },
  de: { label: "Deutsch", lang: "de-DE", dir: "ltr" },
  ja: { label: "\u65E5\u672C\u8A9E", lang: "ja-JP", dir: "ltr" },
  zh: { label: "\u4E2D\u6587", lang: "zh-CN", dir: "ltr" },
  ar: { label: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629", lang: "ar", dir: "rtl" },
  pt: { label: "Portugu\xEAs", lang: "pt-BR", dir: "ltr" },
  it: { label: "Italiano", lang: "it-IT", dir: "ltr" },
  ru: { label: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439", lang: "ru-RU", dir: "ltr" },
  ko: { label: "\uD55C\uAD6D\uC5B4", lang: "ko-KR", dir: "ltr" }
};
function getI18nDictionary(localeCode, customOverrides) {
  const baseDict = BUILTIN_I18N_DICTIONARIES[localeCode.toLowerCase()] || BUILTIN_I18N_DICTIONARIES.en;
  const merged = {
    ...BUILTIN_I18N_DICTIONARIES.en,
    ...baseDict,
    ...customOverrides || {}
  };
  return merged;
}
function detectLocales(manifest) {
  const siteConfig = manifest.siteConfig || {};
  const defaultLocale = (siteConfig.defaultLocale || manifest.defaultLocale || "en").toLowerCase();
  if (siteConfig.locales) {
    const rawLocales = siteConfig.locales;
    const localesList = [];
    if (Array.isArray(rawLocales) && rawLocales.length > 0) {
      for (const item of rawLocales) {
        if (!item || !item.code) continue;
        const code = String(item.code).toLowerCase();
        const known2 = WELL_KNOWN_LOCALES[code] || {};
        localesList.push({
          code,
          label: item.label || known2.label || code.toUpperCase(),
          lang: item.lang || known2.lang || code,
          dir: item.dir || known2.dir || "ltr",
          title: item.title || (code === defaultLocale ? siteConfig.title : void 0),
          description: item.description || (code === defaultLocale ? siteConfig.description : void 0),
          path: item.path || code,
          dict: item.dict,
          navigation: item.navigation
        });
      }
    } else if (typeof rawLocales === "object" && Object.keys(rawLocales).length > 0) {
      for (const [key, cfgVal] of Object.entries(rawLocales)) {
        const code = key.toLowerCase();
        const cfg = cfgVal || {};
        const known2 = WELL_KNOWN_LOCALES[code] || {};
        localesList.push({
          code,
          label: cfg.label || known2.label || code.toUpperCase(),
          lang: cfg.lang || known2.lang || code,
          dir: cfg.dir || known2.dir || "ltr",
          title: cfg.title || (code === defaultLocale ? siteConfig.title : void 0),
          description: cfg.description || (code === defaultLocale ? siteConfig.description : void 0),
          path: cfg.path || code,
          dict: cfg.dict,
          navigation: cfg.navigation
        });
      }
    }
    if (!localesList.some((l) => l.code === defaultLocale)) {
      const knownDefault = WELL_KNOWN_LOCALES[defaultLocale] || {};
      localesList.unshift({
        code: defaultLocale,
        label: knownDefault.label || defaultLocale.toUpperCase(),
        lang: knownDefault.lang || defaultLocale,
        dir: knownDefault.dir || "ltr",
        title: siteConfig.title,
        description: siteConfig.description,
        path: defaultLocale
      });
    }
    return {
      isMultilingual: localesList.length > 1,
      defaultLocale,
      locales: localesList
    };
  }
  const detectedCodes = /* @__PURE__ */ new Set();
  if (manifest.content && manifest.content.length > 0) {
    for (const page of manifest.content) {
      const rel = page.relativePath.replace(/\\/g, "/");
      const firstSegment = rel.split("/")[0]?.toLowerCase();
      if (firstSegment && WELL_KNOWN_LOCALES[firstSegment] && rel.includes("/")) {
        detectedCodes.add(firstSegment);
      }
    }
  }
  if (detectedCodes.size > 0) {
    detectedCodes.add(defaultLocale);
    const localesList = [];
    const sortedCodes = Array.from(detectedCodes).sort((a, b) => {
      if (a === defaultLocale) return -1;
      if (b === defaultLocale) return 1;
      return a.localeCompare(b);
    });
    for (const code of sortedCodes) {
      const known2 = WELL_KNOWN_LOCALES[code] || {};
      localesList.push({
        code,
        label: known2.label || code.toUpperCase(),
        lang: known2.lang || code,
        dir: known2.dir || "ltr",
        title: code === defaultLocale ? siteConfig.title : void 0,
        description: code === defaultLocale ? siteConfig.description : void 0,
        path: code
      });
    }
    return {
      isMultilingual: localesList.length > 1,
      defaultLocale,
      locales: localesList
    };
  }
  const known = WELL_KNOWN_LOCALES[defaultLocale] || {};
  return {
    isMultilingual: false,
    defaultLocale,
    locales: [
      {
        code: defaultLocale,
        label: known.label || defaultLocale.toUpperCase(),
        lang: known.lang || defaultLocale,
        dir: known.dir || "ltr",
        title: siteConfig.title,
        description: siteConfig.description
      }
    ]
  };
}
function resolvePageLocale(page, locales, defaultLocale) {
  const normRel = page.relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = normRel.split("/");
  const firstSeg = segments[0]?.toLowerCase();
  const matchingLocale = locales.find((l) => (l.path || l.code).toLowerCase() === firstSeg);
  if (matchingLocale && segments.length > 1) {
    const remainingSegments = segments.slice(1);
    const unlocalizedPath = remainingSegments.join("/");
    const lastSeg = remainingSegments[remainingSegments.length - 1].replace(/\.(md|markdown)$/i, "");
    const cleanLastSeg = lastSeg.replace(/^\d+[-_.]\s*/, "").toLowerCase();
    let unlocalizedSlug2;
    if (remainingSegments.length === 1 && (cleanLastSeg === "index" || cleanLastSeg === "readme")) {
      unlocalizedSlug2 = "";
    } else {
      const middle = remainingSegments.slice(0, -1).map((s) => s.replace(/^\d+[-_.]\s*/, "").toLowerCase());
      if (cleanLastSeg === "index" || cleanLastSeg === "readme") {
        unlocalizedSlug2 = middle.join("/");
      } else {
        unlocalizedSlug2 = [...middle, cleanLastSeg].join("/");
      }
    }
    return {
      locale: matchingLocale.code,
      unlocalizedSlug: unlocalizedSlug2,
      unlocalizedPath
    };
  }
  const cleanSlug = (page.slug || "").replace(/^\/+|\/+$/g, "");
  const unlocalizedSlug = cleanSlug === "index" ? "" : cleanSlug;
  return {
    locale: defaultLocale,
    unlocalizedSlug,
    unlocalizedPath: normRel
  };
}
function resolveTargetLocaleUrl(targetLocale, currentUnlocalizedSlug, targetLocalePages, defaultLocale, baseUrl = "", cleanUrls = false) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const isTargetDefault = targetLocale.code.toLowerCase() === defaultLocale.toLowerCase();
  const matchingPage = targetLocalePages.find((p) => p.unlocalizedSlug === currentUnlocalizedSlug);
  if (cleanUrls) {
    if (matchingPage) {
      if (isTargetDefault) {
        if (matchingPage.unlocalizedSlug === "") {
          return cleanBase ? `${cleanBase}/` : "/";
        }
        return cleanBase ? `${cleanBase}/${matchingPage.unlocalizedSlug}/` : `/${matchingPage.unlocalizedSlug}/`;
      }
      if (matchingPage.unlocalizedSlug === "") {
        return cleanBase ? `${cleanBase}/${targetLocale.code}/` : `/${targetLocale.code}/`;
      }
      return cleanBase ? `${cleanBase}/${targetLocale.code}/${matchingPage.unlocalizedSlug}/` : `/${targetLocale.code}/${matchingPage.unlocalizedSlug}/`;
    }
    if (isTargetDefault) {
      return cleanBase ? `${cleanBase}/` : "/";
    }
    return cleanBase ? `${cleanBase}/${targetLocale.code}/` : `/${targetLocale.code}/`;
  }
  if (matchingPage) {
    if (isTargetDefault) {
      if (matchingPage.unlocalizedSlug === "") {
        return cleanBase ? `${cleanBase}/index.html` : "index.html";
      }
      return cleanBase ? `${cleanBase}/${matchingPage.unlocalizedSlug}.html` : `${matchingPage.unlocalizedSlug}.html`;
    }
    if (matchingPage.unlocalizedSlug === "") {
      return cleanBase ? `${cleanBase}/${targetLocale.code}/index.html` : `${targetLocale.code}/index.html`;
    }
    return cleanBase ? `${cleanBase}/${targetLocale.code}/${matchingPage.unlocalizedSlug}.html` : `${targetLocale.code}/${matchingPage.unlocalizedSlug}.html`;
  }
  if (isTargetDefault) {
    return cleanBase ? `${cleanBase}/index.html` : "index.html";
  }
  return cleanBase ? `${cleanBase}/${targetLocale.code}/index.html` : `${targetLocale.code}/index.html`;
}

// src/generator/collection-renderer.ts
var COLLECTION_FEED_PLACEHOLDER = "<!-- VOLUDOC_COLLECTION_FEED_PLACEHOLDER -->";
function getItemCategories(item) {
  if (item.kind === "post" && Array.isArray(item.categories) && item.categories.length > 0) {
    return item.categories;
  }
  const fmCats = item.frontmatter?.categories;
  if (Array.isArray(fmCats)) return fmCats.map(String).filter(Boolean);
  if (typeof fmCats === "string" && fmCats.trim()) return [fmCats.trim()];
  return [];
}
function getItemTags(item) {
  if (item.kind === "post" && Array.isArray(item.tags) && item.tags.length > 0) {
    return item.tags;
  }
  const fmTags = item.frontmatter?.tags;
  if (Array.isArray(fmTags)) return fmTags.map(String).filter(Boolean);
  if (typeof fmTags === "string" && fmTags.trim()) return [fmTags.trim()];
  return [];
}
function getItemDate(item) {
  if (item.kind === "post" && item.publishedAt) {
    return String(item.publishedAt).slice(0, 10);
  }
  if (item.frontmatter?.publishedAt) return String(item.frontmatter.publishedAt).slice(0, 10);
  if (item.frontmatter?.date) return String(item.frontmatter.date).slice(0, 10);
  return "";
}
function buildQuerySummary(collection) {
  const parts = [];
  const f = collection.query?.filter;
  if (f?.kind) parts.push(`Kind: ${f.kind}`);
  if (f?.categories && f.categories.length > 0) parts.push(`Category: ${f.categories.join(", ")}`);
  if (f?.tags && f.tags.length > 0) parts.push(`Tag: ${f.tags.join(", ")}`);
  if (f?.publishedAfter) parts.push(`From ${f.publishedAfter}`);
  if (f?.publishedBefore) parts.push(`Until ${f.publishedBefore}`);
  if (collection.query?.sort?.field) {
    const dir = collection.query.sort.direction || (collection.query.sort.field === "publishedAt" ? "desc" : "asc");
    parts.push(`Sorted by ${collection.query.sort.field} (${dir})`);
  }
  if (collection.query?.limit) {
    parts.push(`Limit: ${collection.query.limit}`);
  }
  return parts.join(" \xB7 ");
}
function resolveFilterBarConfig(frontmatter) {
  const raw = frontmatter?.showFilters ?? frontmatter?.filterBar ?? frontmatter?.interactiveFilter;
  if (raw === true) {
    return { enabled: true, search: true, categories: true, tags: true, sort: true };
  }
  if (raw && typeof raw === "object") {
    const obj = raw;
    const search = obj.search !== false;
    const categories = obj.categories !== false;
    const tags = obj.tags !== false;
    const sort = obj.sort !== false;
    return {
      enabled: search || categories || tags || sort,
      search,
      categories,
      tags,
      sort
    };
  }
  return { enabled: false, search: false, categories: false, tags: false, sort: false };
}
function renderCollectionFeedHtml(collection, allPages, options) {
  const pageById = /* @__PURE__ */ new Map();
  for (const p of allPages) {
    pageById.set(p.id, p);
  }
  const matchedItems = [];
  for (const id of collection.items || []) {
    const found = pageById.get(id);
    if (found && !found.hidden) {
      matchedItems.push(found);
    }
  }
  const filterBar = resolveFilterBarConfig(collection.frontmatter);
  const showQuerySummary = Boolean(collection.frontmatter?.showQuerySummary);
  const allCategories = filterBar.categories ? Array.from(
    new Set(matchedItems.flatMap((it) => getItemCategories(it).map((c) => c.trim())).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b)) : [];
  const allTags = filterBar.tags ? Array.from(
    new Set(matchedItems.flatMap((it) => getItemTags(it).map((t) => t.trim())).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b)) : [];
  const querySummary = showQuerySummary ? buildQuerySummary(collection) : "";
  const collectionDomId = `vc-${collection.slug.replace(/[^a-z0-9]+/gi, "-") || "collection"}`;
  const categoryButtonsHtml = filterBar.categories && allCategories.length > 1 ? `<div class="vc-filter-group" role="group" aria-label="Filter by category">
          <span class="vc-filter-label">Category</span>
          <div class="vc-btn-row">
            <button type="button" class="vc-filter-btn is-active" data-vc-cat="">All</button>
            ${allCategories.map(
    (cat) => `<button type="button" class="vc-filter-btn" data-vc-cat="${escapeHtml2(cat.toLowerCase())}">${escapeHtml2(cat)}</button>`
  ).join("")}
          </div>
        </div>` : "";
  const tagButtonsHtml = filterBar.tags && allTags.length > 1 ? `<div class="vc-filter-group" role="group" aria-label="Filter by tag">
          <span class="vc-filter-label">Tag</span>
          <div class="vc-btn-row">
            <button type="button" class="vc-filter-btn is-active" data-vc-tag="">All</button>
            ${allTags.map(
    (tag) => `<button type="button" class="vc-filter-btn" data-vc-tag="${escapeHtml2(tag.toLowerCase())}">#${escapeHtml2(tag)}</button>`
  ).join("")}
          </div>
        </div>` : "";
  const cardsHtml = matchedItems.length > 0 ? matchedItems.map((item, idx) => {
    const href = options.resolveItemHref(item);
    const date = getItemDate(item);
    const cats = getItemCategories(item);
    const tags = getItemTags(item);
    const readingTime = item.readingTime?.text || "";
    const desc = item.description || item.excerpt || "";
    const metaParts = [];
    if (date) metaParts.push(`<span>${escapeHtml2(date)}</span>`);
    if (cats.length > 0) metaParts.push(`<span>${escapeHtml2(cats.join(", "))}</span>`);
    if (readingTime) metaParts.push(`<span>${escapeHtml2(readingTime)}</span>`);
    if (tags.length > 0) {
      metaParts.push(`<span class="vc-card-tags">${tags.map((t) => `#${escapeHtml2(t)}`).join(" ")}</span>`);
    }
    const searchBlob = [item.title, desc, ...cats, ...tags, date].join(" ").toLowerCase();
    return `<article
              class="vc-card"
              data-vc-item="true"
              data-vc-order="${idx}"
              data-vc-title="${escapeHtml2(item.title.toLowerCase())}"
              data-vc-date="${escapeHtml2(date)}"
              data-vc-cats="${escapeHtml2(cats.map((c) => c.toLowerCase()).join("|"))}"
              data-vc-tags="${escapeHtml2(tags.map((t) => t.toLowerCase()).join("|"))}"
              data-vc-search="${escapeHtml2(searchBlob)}"
            >
              ${metaParts.length > 0 ? `<div class="vc-card-meta">${metaParts.join('<span aria-hidden="true">\xB7</span>')}</div>` : ""}
              <h3 class="vc-card-title"><a href="${escapeHtml2(href)}">${escapeHtml2(item.title)}</a></h3>
              ${desc ? `<p class="vc-card-desc">${escapeHtml2(desc)}</p>` : ""}
            </article>`;
  }).join("\n") : `<div class="vc-empty-initial">No documents match this collection query yet.</div>`;
  const showControls = filterBar.enabled && matchedItems.length > 0;
  const topRowHtml = filterBar.search || filterBar.sort ? `<div class="vc-toolbar-top">
      ${filterBar.search ? `<div class="vc-search-wrap">
        <input type="search" class="vc-search-input" data-vc-search-input placeholder="Filter ${matchedItems.length} ${matchedItems.length === 1 ? "item" : "items"}..." aria-label="Filter collection items" />
      </div>` : ""}
      ${filterBar.sort ? `<div class="vc-sort-wrap">
        <label class="vc-sort-label" for="${escapeHtml2(collectionDomId)}-sort">Sort</label>
        <select id="${escapeHtml2(collectionDomId)}-sort" class="vc-sort-select" data-vc-sort>
          <option value="default">Collection order</option>
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="title-asc">Title (A\u2013Z)</option>
          <option value="title-desc">Title (Z\u2013A)</option>
        </select>
      </div>` : ""}
    </div>` : "";
  return `<section class="voludoc-collection-view" id="${escapeHtml2(collectionDomId)}"${showControls ? ' data-voludoc-collection="true"' : ""}>
  ${querySummary ? `<p class="vc-query-summary">${escapeHtml2(querySummary)}</p>` : ""}
  ${showControls ? `<div class="vc-toolbar">
    ${topRowHtml}
    ${categoryButtonsHtml}
    ${tagButtonsHtml}
    <div class="vc-status-row">
      <span class="vc-count" data-vc-count>Showing ${matchedItems.length} of ${matchedItems.length}</span>
      <button type="button" class="vc-reset-btn" data-vc-reset hidden>Clear filters</button>
    </div>
  </div>` : ""}
  <div class="vc-list" data-vc-list>
    ${cardsHtml}
  </div>
  ${showControls ? `<div class="vc-empty-filtered" data-vc-empty hidden>
    <p>No items match your active filters.</p>
    <button type="button" class="vc-reset-btn" data-vc-reset>Clear all filters</button>
  </div>` : ""}
</section>`;
}
function getCollectionFeedStyles() {
  return `
/* VoluDoc Dynamic Collection View & Interactive Filters */
.voludoc-collection-view {
  margin-top: 2rem;
  font-family: var(--font-sans, var(--volu-font-sans, inherit));
}
.vc-query-summary {
  margin: 0 0 1.15rem !important;
  font-size: 0.84rem;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  letter-spacing: 0.01em;
}
.vc-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1rem 1.15rem;
  margin-bottom: 1.5rem;
  border-radius: var(--radius, var(--volu-radius, 10px));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
  background: var(--bg-surface, var(--bg-alt, var(--volu-surface-subtle, #f8fafc)));
}
.vc-toolbar-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.vc-search-wrap {
  flex: 1 1 220px;
}
.vc-search-input {
  width: 100%;
  box-sizing: border-box;
  padding: 0.55rem 0.85rem;
  font-size: 0.9rem;
  font-family: inherit;
  color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
  background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  border-radius: 8px;
  outline: none;
  transition: border-color 0.15s ease;
}
.vc-search-input:focus {
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
}
.vc-sort-wrap {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}
.vc-sort-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
}
.vc-sort-select {
  padding: 0.5rem 0.75rem;
  font-size: 0.86rem;
  font-family: inherit;
  color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
  background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  border-radius: 8px;
  cursor: pointer;
}
.vc-filter-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}
.vc-filter-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  min-width: 60px;
}
.vc-btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.vc-filter-btn {
  appearance: none;
  padding: 0.32rem 0.72rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  border-radius: 7px;
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
  color: var(--text-secondary, var(--text-muted, var(--volu-text-secondary, #475569)));
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.vc-filter-btn:hover {
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
}
.vc-filter-btn.is-active {
  background: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  color: #ffffff;
}
.vc-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.5rem;
  border-top: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
  font-size: 0.82rem;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  font-variant-numeric: tabular-nums;
}
.vc-reset-btn {
  appearance: none;
  background: transparent;
  border: none;
  padding: 0.2rem 0.4rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  cursor: pointer;
}
.vc-reset-btn:hover {
  text-decoration: underline;
}
.vc-list {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}
.vc-card {
  padding: 1.15rem 1.3rem;
  border-radius: var(--radius, var(--volu-radius, 10px));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
  background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #ffffff)));
  transition: border-color 0.16s ease, transform 0.16s ease;
}
.vc-card:hover {
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  transform: translateY(-1px);
}
.vc-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.8rem;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  font-variant-numeric: tabular-nums;
  margin-bottom: 0.35rem;
}
.vc-card-tags {
  color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  font-weight: 600;
}
.vc-card-title {
  margin: 0 !important;
  font-size: 1.12rem !important;
  font-weight: 700 !important;
  line-height: 1.35 !important;
  border: none !important;
  padding: 0 !important;
}
.vc-card-title a {
  color: var(--text-main, var(--text, var(--volu-text, #0f172a))) !important;
  text-decoration: none !important;
}
.vc-card-title a:hover {
  color: var(--accent, var(--primary, var(--volu-accent, #2563eb))) !important;
}
.vc-card-desc {
  margin: 0.45rem 0 0 !important;
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--text-secondary, var(--text-muted, var(--volu-text-secondary, #475569)));
}
.vc-empty-initial,
.vc-empty-filtered {
  padding: 2rem 1.25rem;
  text-align: center;
  border-radius: var(--radius, var(--volu-radius, 10px));
  border: 1px dashed var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  color: var(--text-muted, var(--volu-text-muted, #64748b));
}
.vc-empty-filtered p {
  margin: 0 0 0.5rem;
}
`;
}
function getCollectionFeedScript() {
  return `
(function() {
  var sections = document.querySelectorAll('[data-voludoc-collection="true"]');
  sections.forEach(function(root) {
    var listEl = root.querySelector('[data-vc-list]');
    if (!listEl) return;
    var items = Array.prototype.slice.call(listEl.querySelectorAll('[data-vc-item="true"]'));
    var searchInput = root.querySelector('[data-vc-search-input]');
    var sortSelect = root.querySelector('[data-vc-sort]');
    var catBtns = Array.prototype.slice.call(root.querySelectorAll('[data-vc-cat]'));
    var tagBtns = Array.prototype.slice.call(root.querySelectorAll('[data-vc-tag]'));
    var countEl = root.querySelector('[data-vc-count]');
    var emptyEl = root.querySelector('[data-vc-empty]');
    var resetBtns = Array.prototype.slice.call(root.querySelectorAll('[data-vc-reset]'));

    var state = { q: '', cat: '', tag: '', sort: 'default' };

    function apply() {
      var q = state.q.trim().toLowerCase();
      var sorted = items.slice().sort(function(a, b) {
        if (state.sort === 'date-desc') {
          return (b.getAttribute('data-vc-date') || '').localeCompare(a.getAttribute('data-vc-date') || '');
        }
        if (state.sort === 'date-asc') {
          return (a.getAttribute('data-vc-date') || '').localeCompare(b.getAttribute('data-vc-date') || '');
        }
        if (state.sort === 'title-asc') {
          return (a.getAttribute('data-vc-title') || '').localeCompare(b.getAttribute('data-vc-title') || '');
        }
        if (state.sort === 'title-desc') {
          return (b.getAttribute('data-vc-title') || '').localeCompare(a.getAttribute('data-vc-title') || '');
        }
        return Number(a.getAttribute('data-vc-order') || '0') - Number(b.getAttribute('data-vc-order') || '0');
      });

      var visible = 0;
      sorted.forEach(function(el) {
        listEl.appendChild(el);
        var cats = (el.getAttribute('data-vc-cats') || '').split('|').filter(Boolean);
        var tags = (el.getAttribute('data-vc-tags') || '').split('|').filter(Boolean);
        var blob = el.getAttribute('data-vc-search') || '';
        var ok = true;
        if (q && blob.indexOf(q) === -1) ok = false;
        if (ok && state.cat && cats.indexOf(state.cat) === -1) ok = false;
        if (ok && state.tag && tags.indexOf(state.tag) === -1) ok = false;
        el.style.display = ok ? '' : 'none';
        if (ok) visible++;
      });

      if (countEl) {
        countEl.textContent = 'Showing ' + visible + ' of ' + items.length;
      }
      var hasActiveFilter = Boolean(q || state.cat || state.tag || state.sort !== 'default');
      resetBtns.forEach(function(btn) {
        if (btn.closest('[data-vc-empty]')) return;
        btn.hidden = !hasActiveFilter;
      });
      if (emptyEl) {
        emptyEl.hidden = visible > 0;
      }
    }

    if (searchInput) {
      searchInput.addEventListener('input', function(e) {
        state.q = e.target.value || '';
        apply();
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener('change', function(e) {
        state.sort = e.target.value || 'default';
        apply();
      });
    }
    catBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.cat = btn.getAttribute('data-vc-cat') || '';
        catBtns.forEach(function(b) { b.classList.toggle('is-active', b === btn); });
        apply();
      });
    });
    tagBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.tag = btn.getAttribute('data-vc-tag') || '';
        tagBtns.forEach(function(b) { b.classList.toggle('is-active', b === btn); });
        apply();
      });
    });
    resetBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.q = '';
        state.cat = '';
        state.tag = '';
        state.sort = 'default';
        if (searchInput) searchInput.value = '';
        if (sortSelect) sortSelect.value = 'default';
        catBtns.forEach(function(b) { b.classList.toggle('is-active', (b.getAttribute('data-vc-cat') || '') === ''); });
        tagBtns.forEach(function(b) { b.classList.toggle('is-active', (b.getAttribute('data-vc-tag') || '') === ''); });
        apply();
      });
    });
  });
})();
`;
}
function injectCollectionFeedIntoHtml(html, feedHtml) {
  let out = html;
  if (out.includes(COLLECTION_FEED_PLACEHOLDER)) {
    out = out.replace(COLLECTION_FEED_PLACEHOLDER, feedHtml);
  } else if (/<\/article>/i.test(out)) {
    out = out.replace(/<\/article>/i, `${feedHtml}
</article>`);
  } else if (/<\/main>/i.test(out)) {
    out = out.replace(/<\/main>/i, `${feedHtml}
</main>`);
  } else if (/<\/body>/i.test(out)) {
    out = out.replace(/<\/body>/i, `${feedHtml}
</body>`);
  } else {
    out += `
${feedHtml}`;
  }
  const styleTag = `  <style id="voludoc-collection-styles">${getCollectionFeedStyles()}</style>
`;
  if (!out.includes('id="voludoc-collection-styles"')) {
    out = /<\/head>/i.test(out) ? out.replace(/<\/head>/i, `${styleTag}</head>`) : `${styleTag}${out}`;
  }
  if (feedHtml.includes('data-voludoc-collection="true"') && !out.includes('id="voludoc-collection-script"')) {
    const scriptTag = `  <script id="voludoc-collection-script">${getCollectionFeedScript()}</script>
`;
    out = /<\/body>/i.test(out) ? out.replace(/<\/body>/i, `${scriptTag}</body>`) : `${out}${scriptTag}`;
  }
  return out;
}

// src/generator/site-generator.ts
function escapeXml(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function joinPublicUrl(siteOrigin, basePath, relPath, cleanUrls = false) {
  const cleanOrigin = siteOrigin.replace(/\/+$/, "");
  const cleanBase = basePath.startsWith("http://") || basePath.startsWith("https://") ? "" : basePath.replace(/\/+$/, "").replace(/^\/+/, "");
  let cleanRel = relPath.replace(/^\/+/, "");
  let trailingSlash = false;
  if (cleanRel === "index.html") {
    cleanRel = "";
    trailingSlash = true;
  } else if (cleanUrls && cleanRel.endsWith("/index.html")) {
    cleanRel = cleanRel.slice(0, -"/index.html".length);
    trailingSlash = true;
  }
  const pathParts = [cleanBase, cleanRel].filter(Boolean);
  let pathStr = pathParts.length > 0 ? `/${pathParts.join("/")}` : "/";
  if (trailingSlash && !pathStr.endsWith("/")) {
    pathStr += "/";
  }
  if (cleanOrigin) {
    return `${cleanOrigin}${pathStr}`;
  }
  return pathStr;
}
function slugifyTag(tag) {
  return tag.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function normalizeNavigationForCleanUrls(items) {
  return items.map((item) => {
    const children = item.children ? normalizeNavigationForCleanUrls(item.children) : void 0;
    let href = item.href;
    const isExternal = typeof href === "string" && (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:") || href.startsWith("#"));
    if (!isExternal) {
      if (href) {
        const stripped = href.replace(/^\/+/, "").replace(/\/+$/, "");
        if (stripped === "" || stripped === "index" || stripped === "index.html") {
          href = "/";
        } else if (stripped.endsWith("/index.html")) {
          href = `/${stripped.slice(0, -"/index.html".length)}/`;
        } else if (stripped.endsWith(".html")) {
          href = `/${stripped.slice(0, -".html".length)}/`;
        } else {
          href = `/${stripped}/`;
        }
      } else if (!children || children.length === 0) {
        const src = (item.sourceId || item.relativePath || "").replace(/^\/+/, "").replace(/\.(md|markdown|html)$/i, "").replace(/\/index$/i, "");
        href = src === "" || src === "index" ? "/" : `/${src}/`;
      }
    }
    return {
      ...item,
      href,
      children
    };
  });
}
function sortPagesForNavigation(pages) {
  return [...pages].sort((a, b) => {
    const aIsHome = a.unlocalizedSlug === "" || a.slug === "" || a.slug === "index" || a.relativePath.endsWith("index.md");
    const bIsHome = b.unlocalizedSlug === "" || b.slug === "" || b.slug === "index" || b.relativePath.endsWith("index.md");
    if (aIsHome && !bIsHome) return -1;
    if (!aIsHome && bIsHome) return 1;
    const aOrder = typeof a.order === "number" ? a.order : typeof a.frontmatter?.order === "number" ? a.frontmatter.order : 9999;
    const bOrder = typeof b.order === "number" ? b.order : typeof b.frontmatter?.order === "number" ? b.frontmatter.order : 9999;
    if (aOrder !== bOrder) return aOrder - bOrder;
    const aNumMatch = a.relativePath.match(/(?:^|\/)(\d+)[-_.]/);
    const bNumMatch = b.relativePath.match(/(?:^|\/)(\d+)[-_.]/);
    if (aNumMatch && bNumMatch) {
      const aNum = parseInt(aNumMatch[1], 10);
      const bNum = parseInt(bNumMatch[1], 10);
      if (aNum !== bNum) return aNum - bNum;
    } else if (aNumMatch && !bNumMatch) {
      return -1;
    } else if (!aNumMatch && bNumMatch) {
      return 1;
    }
    return (a.title || "").localeCompare(b.title || "");
  });
}
function getItemUnlocalizedSlug(item, locales) {
  const raw = (item.sourceId || item.relativePath || item.href || "").replace(/\\/g, "/").replace(/^\/+/, "").replace(/\.(md|markdown|html)$/i, "");
  if (!raw || raw === "index") return "";
  const segs = raw.split("/");
  if (locales.some((l) => l.code.toLowerCase() === segs[0].toLowerCase() || l.path && l.path.toLowerCase() === segs[0].toLowerCase())) {
    const remaining = segs.slice(1);
    if (remaining.length === 0 || remaining.length === 1 && (remaining[0] === "index" || remaining[0] === "readme")) return "";
    return remaining.map((s) => s.replace(/^\d+[-_.]\s*/, "").toLowerCase()).join("/").replace(/\/index$/, "");
  }
  return segs.map((s) => s.replace(/^\d+[-_.]\s*/, "").toLowerCase()).join("/").replace(/\/index$/, "");
}
function filterNavigationForLocale(items, targetLocale, defaultLocale, locales, pagesInTargetLocale, siteConfig) {
  const isDefault = targetLocale.toLowerCase() === defaultLocale.toLowerCase();
  const targetLocObj = locales.find((l) => l.code.toLowerCase() === targetLocale.toLowerCase());
  const targetPrefix = `${(targetLocObj?.path || targetLocale).toLowerCase()}/`;
  let explicitLocaleConfig;
  if (siteConfig?.locales) {
    if (Array.isArray(siteConfig.locales)) {
      explicitLocaleConfig = siteConfig.locales.find(
        (l) => l && l.code && l.code.toLowerCase() === targetLocale.toLowerCase()
      );
    } else if (typeof siteConfig.locales === "object") {
      const explicitLocales = siteConfig.locales;
      explicitLocaleConfig = explicitLocales[targetLocale] || explicitLocales[targetLocale.toLowerCase()];
    }
  }
  if (explicitLocaleConfig && Array.isArray(explicitLocaleConfig.navigation) && explicitLocaleConfig.navigation.length > 0) {
    const rawNav = explicitLocaleConfig.navigation;
    const parseExplicitNav = (navArr) => {
      return navArr.map((it) => {
        const itemSource = (it.source || it.sourceId || "").trim();
        const normSource = itemSource.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\.(md|markdown)$/i, "");
        const unlocSource = normSource.toLowerCase().startsWith(targetPrefix.toLowerCase()) ? normSource.slice(targetPrefix.length) : normSource;
        const matchingPage = pagesInTargetLocale.find((p) => {
          const pRelNorm = p.relativePath.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\.(md|markdown)$/i, "");
          const pUnlocNorm = (p.unlocalizedSlug || "").replace(/^\/+/, "");
          const pSlugNorm = (p.slug || "").replace(/^\/+/, "");
          return p.relativePath === itemSource || p.id === itemSource || pRelNorm === normSource || pUnlocNorm === unlocSource || pSlugNorm === normSource || unlocSource === "" && pUnlocNorm === "" || unlocSource === "index" && pUnlocNorm === "";
        });
        const hasChildren = Array.isArray(it.items) && it.items.length > 0;
        return {
          id: matchingPage?.id || it.id || it.source || it.title || "nav-item",
          type: hasChildren ? "group" : "page",
          title: it.title || matchingPage?.title || "Page",
          href: it.href || (matchingPage ? isDefault ? matchingPage.unlocalizedSlug === "" ? "index.html" : `${matchingPage.unlocalizedSlug}.html` : matchingPage.unlocalizedSlug === "" ? `${targetLocale}/index.html` : `${targetLocale}/${matchingPage.unlocalizedSlug}.html` : void 0),
          sourceId: matchingPage?.id || it.source,
          relativePath: matchingPage?.relativePath || it.source,
          children: hasChildren ? parseExplicitNav(it.items) : void 0
        };
      });
    };
    return parseExplicitNav(rawNav);
  }
  const hasExplicitNav = Array.isArray(siteConfig?.navigation) && siteConfig.navigation.length > 0 || Boolean(explicitLocaleConfig && Array.isArray(explicitLocaleConfig.navigation) && explicitLocaleConfig.navigation.length > 0);
  if (items && items.length > 0) {
    const directMatch = items.find((it) => {
      if (hasExplicitNav && it.id?.startsWith("auto:")) {
        return false;
      }
      const norm = (it.sourceId || it.relativePath || it.href || it.title || "").toLowerCase().replace(/^\/+/, "");
      return norm === targetLocale.toLowerCase() || norm === (targetLocObj?.path || "").toLowerCase();
    });
    if (directMatch && directMatch.children && directMatch.children.length > 0) {
      return directMatch.children;
    }
  }
  const matchedPageIds = /* @__PURE__ */ new Set();
  const filterAndMapItems = (navItems) => {
    const result = [];
    for (const item of navItems) {
      if (hasExplicitNav && item.id?.startsWith("auto:")) {
        continue;
      }
      const itemPath = (item.relativePath || item.sourceId || item.href || "").toLowerCase().replace(/\\/g, "/").replace(/^\/+/, "");
      if (isDefault) {
        const belongsToOtherLocale = locales.some(
          (l) => l.code !== defaultLocale && itemPath.startsWith(`${(l.path || l.code).toLowerCase()}/`)
        );
        if (!belongsToOtherLocale) {
          const children = item.children ? filterAndMapItems(item.children) : void 0;
          if (item.sourceId) matchedPageIds.add(item.sourceId);
          result.push({
            ...item,
            children
          });
        }
      } else {
        if (itemPath.startsWith(targetPrefix)) {
          const matchingPage = pagesInTargetLocale.find(
            (p) => p.relativePath.toLowerCase() === itemPath || p.id.toLowerCase().includes(itemPath)
          );
          if (matchingPage) matchedPageIds.add(matchingPage.id);
          const children = item.children ? filterAndMapItems(item.children) : void 0;
          const pageH1 = matchingPage?.toc?.find((h) => h.level === 1)?.title || matchingPage?.content.match(/^#\s+(.+)$/m)?.[1]?.trim();
          const localizedTitle = matchingPage?.frontmatter?.title || pageH1 || matchingPage?.title || item.title;
          result.push({
            ...item,
            title: localizedTitle,
            href: item.href || (matchingPage ? matchingPage.unlocalizedSlug === "" ? `${targetLocale}/index.html` : `${targetLocale}/${matchingPage.unlocalizedSlug}.html` : void 0),
            sourceId: matchingPage?.id || item.sourceId,
            relativePath: matchingPage?.relativePath || item.relativePath,
            children
          });
        } else {
          const itemUnlocalized = getItemUnlocalizedSlug(item, locales);
          const matchingPage = pagesInTargetLocale.find(
            (p) => (p.unlocalizedSlug || "").toLowerCase() === itemUnlocalized
          );
          const mappedChildren = item.children ? filterAndMapItems(item.children) : void 0;
          if (matchingPage) {
            matchedPageIds.add(matchingPage.id);
            const pageH1 = matchingPage.toc?.find((h) => h.level === 1)?.title || matchingPage.content.match(/^#\s+(.+)$/m)?.[1]?.trim();
            const localizedTitle = matchingPage.frontmatter?.title || pageH1 || matchingPage.title || item.title;
            result.push({
              ...item,
              id: matchingPage.id,
              title: localizedTitle,
              href: matchingPage.unlocalizedSlug === "" ? `${targetLocale}/index.html` : `${targetLocale}/${matchingPage.unlocalizedSlug}.html`,
              sourceId: matchingPage.id,
              relativePath: matchingPage.relativePath,
              order: matchingPage.order ?? item.order,
              children: mappedChildren
            });
          } else if (mappedChildren && mappedChildren.length > 0) {
            result.push({
              ...item,
              children: mappedChildren
            });
          }
        }
      }
    }
    return result;
  };
  const filtered = items && items.length > 0 ? filterAndMapItems(items) : [];
  if (!hasExplicitNav) {
    const remainingPages = pagesInTargetLocale.filter(
      (p) => !p.hidden && !matchedPageIds.has(p.id)
    );
    if (remainingPages.length > 0) {
      const sortedRemaining = sortPagesForNavigation(remainingPages);
      if (filtered.length === 0) {
        return sortedRemaining.map((p) => ({
          id: p.id,
          type: "page",
          title: p.title,
          href: isDefault ? p.unlocalizedSlug === "" ? "index.html" : `${p.unlocalizedSlug}.html` : p.unlocalizedSlug === "" ? `${targetLocale}/index.html` : `${targetLocale}/${p.unlocalizedSlug}.html`,
          sourceId: p.id,
          relativePath: p.relativePath,
          order: p.order
        }));
      }
      for (const p of sortedRemaining) {
        filtered.push({
          id: p.id,
          type: "page",
          title: p.title,
          href: isDefault ? p.unlocalizedSlug === "" ? "index.html" : `${p.unlocalizedSlug}.html` : p.unlocalizedSlug === "" ? `${targetLocale}/index.html` : `${targetLocale}/${p.unlocalizedSlug}.html`,
          sourceId: p.id,
          relativePath: p.relativePath,
          order: p.order
        });
      }
    }
    if (filtered.length === 0 && pagesInTargetLocale.length > 0) {
      return sortPagesForNavigation(pagesInTargetLocale).filter((p) => !p.hidden).map((p) => ({
        id: p.id,
        type: "page",
        title: p.title,
        href: isDefault ? p.unlocalizedSlug === "" ? "index.html" : `${p.unlocalizedSlug}.html` : p.unlocalizedSlug === "" ? `${targetLocale}/index.html` : `${targetLocale}/${p.unlocalizedSlug}.html`,
        sourceId: p.id,
        relativePath: p.relativePath,
        order: p.order
      }));
    }
  }
  return filtered;
}
function generateStaticSite(manifest, options = {}) {
  const themeId = options.theme || manifest.siteConfig?.theme || "portfolio";
  const inRepoTheme = !options.customTheme && (!options.theme || options.theme.includes("/") || options.theme === "custom" || options.theme === "theme") ? discoverCustomTheme(manifest) : null;
  const theme = options.customTheme || inRepoTheme || themeRegistry.get(themeId) || discoverCustomTheme(manifest) || themeRegistry.get("portfolio");
  const baseUrl = options.baseUrl || manifest.baseUrl || "";
  const rawSiteUrl = options.siteUrl || (typeof manifest.siteConfig?.siteUrl === "string" ? manifest.siteConfig.siteUrl : "") || (options.cname ? `https://${options.cname.trim()}` : "") || (baseUrl.startsWith("http://") || baseUrl.startsWith("https://") ? baseUrl : "");
  const siteUrl = rawSiteUrl.replace(/\/+$/, "");
  const cleanUrls = options.cleanUrls ?? Boolean(manifest.siteConfig?.cleanUrls);
  const siteTitle = manifest.title || "My Site";
  const allPages = manifest.content;
  const files = [];
  const { isMultilingual, defaultLocale, locales } = detectLocales(manifest);
  const customLayouts = discoverCustomLayouts(manifest.assets);
  const customComponents = discoverCustomComponents(manifest.assets);
  const rawCustomCss = options.customCss || manifest.siteConfig?.customCss;
  const configuredCssList = rawCustomCss ? Array.isArray(rawCustomCss) ? rawCustomCss : [rawCustomCss] : [];
  const customCssPaths = new Set(configuredCssList);
  if (configuredCssList.length === 0 && manifest.assets) {
    for (const asset of manifest.assets) {
      if (asset.extension === ".css" || asset.relativePath.endsWith(".css")) {
        customCssPaths.add(asset.relativePath);
      }
    }
  }
  const customStylesArray = [];
  if (manifest.assets) {
    for (const asset of manifest.assets) {
      if (customCssPaths.has(asset.relativePath) && asset.rawContent) {
        const text = typeof asset.rawContent === "string" ? asset.rawContent : new TextDecoder().decode(asset.rawContent);
        customStylesArray.push(`/* Custom CSS: ${asset.relativePath} */
${text}`);
      }
    }
  }
  const aggregatedCustomStyles = customStylesArray.length > 0 ? customStylesArray.join("\n\n") : void 0;
  const finalCustomCssList = Array.from(customCssPaths);
  const rawCustomJs = options.customJs || manifest.siteConfig?.customJs;
  const configuredJsList = rawCustomJs ? Array.isArray(rawCustomJs) ? rawCustomJs : [rawCustomJs] : [];
  const customJsPaths = new Set(configuredJsList);
  if (configuredJsList.length === 0 && manifest.assets) {
    for (const asset of manifest.assets) {
      const rel = asset.relativePath.replace(/\\/g, "/");
      if (rel === "script.js" || rel === "custom.js" || rel.endsWith("/custom.js") || rel.endsWith("/script.js")) {
        customJsPaths.add(asset.relativePath);
      }
    }
  }
  const customScriptsArray = [];
  if (manifest.assets) {
    for (const asset of manifest.assets) {
      if (customJsPaths.has(asset.relativePath) && asset.rawContent) {
        const text = typeof asset.rawContent === "string" ? asset.rawContent : new TextDecoder().decode(asset.rawContent);
        customScriptsArray.push(`/* Custom JS: ${asset.relativePath} */
${text}`);
      }
    }
  }
  const aggregatedCustomScripts = customScriptsArray.length > 0 ? customScriptsArray.join("\n\n") : void 0;
  const finalCustomJsList = Array.from(customJsPaths);
  const localizedPages = [];
  for (const page of allPages) {
    const { locale, unlocalizedSlug, unlocalizedPath } = resolvePageLocale(page, locales, defaultLocale);
    let outPath;
    if (locale === defaultLocale) {
      if (unlocalizedSlug === "" || unlocalizedSlug === "index") {
        outPath = "index.html";
      } else {
        outPath = cleanUrls ? `${unlocalizedSlug}/index.html` : `${unlocalizedSlug}.html`;
      }
    } else {
      if (unlocalizedSlug === "" || unlocalizedSlug === "index") {
        outPath = `${locale}/index.html`;
      } else {
        outPath = cleanUrls ? `${locale}/${unlocalizedSlug}/index.html` : `${locale}/${unlocalizedSlug}.html`;
      }
    }
    localizedPages.push({
      raw: {
        ...page,
        locale,
        unlocalizedSlug
      },
      locale,
      unlocalizedSlug,
      unlocalizedPath,
      outPath
    });
  }
  const themeCompiledCss = theme.renderStyles();
  const themeCompiledJs = theme.renderScripts();
  const userTokenOverridesCss = buildUserTokenOverridesCss(
    manifest.siteConfig?.themeConfig
  );
  for (const item of localizedPages) {
    const rawPage = item.raw;
    const page = customComponents.size > 0 ? {
      ...rawPage,
      content: expandCustomComponents(rawPage.content, customComponents)
    } : rawPage;
    const currentLocale = locales.find((l) => l.code === item.locale) || locales[0];
    const siteConfigDict = manifest.siteConfig?.dict || {};
    const themeConfigLabels = manifest.siteConfig?.themeConfig?.labels || {};
    const mergedOverrides = {
      ...siteConfigDict,
      ...themeConfigLabels,
      ...currentLocale.dict || {}
    };
    const dict = getI18nDictionary(currentLocale.code, mergedOverrides);
    const translations = isMultilingual ? locales.map((loc) => {
      const pagesInTarget = localizedPages.filter((p) => p.locale === loc.code).map((p) => ({
        unlocalizedSlug: p.unlocalizedSlug,
        slug: p.raw.slug,
        relativePath: p.raw.relativePath
      }));
      const url = resolveTargetLocaleUrl(loc, item.unlocalizedSlug, pagesInTarget, defaultLocale, baseUrl, cleanUrls);
      return {
        locale: loc,
        url,
        isCurrent: loc.code === item.locale
      };
    }) : void 0;
    const pagesInSameLocale = isMultilingual ? localizedPages.filter((p) => p.locale === item.locale).map((p) => p.raw) : allPages;
    const rawLocaleNavigation = isMultilingual ? filterNavigationForLocale(manifest.navigation, item.locale, defaultLocale, locales, pagesInSameLocale, manifest.siteConfig) : manifest.navigation;
    const localeNavigation = cleanUrls ? normalizeNavigationForCleanUrls(rawLocaleNavigation) : rawLocaleNavigation;
    const localeSearchIndex = options.includeSearchIndex === false ? void 0 : isMultilingual && manifest.searchIndex ? manifest.searchIndex.filter((rec) => {
      const doc = manifest.content.find((c) => c.id === rec.documentId || c.relativePath === rec.documentId || c.slug === rec.slug);
      if (!doc) return item.locale === defaultLocale;
      const { locale } = resolvePageLocale(doc, locales, defaultLocale);
      return locale === item.locale;
    }) : manifest.searchIndex;
    const isCollectionPage = page.kind === "collection";
    const rawSections = Array.isArray(page.frontmatter?.sections) ? page.frontmatter.sections : [];
    const hasHomepageSections = rawSections.length > 0;
    let renderPageObj = page;
    if (isCollectionPage) {
      renderPageObj = {
        ...renderPageObj,
        content: `${renderPageObj.content || ""}

${COLLECTION_FEED_PLACEHOLDER}`
      };
    }
    const context = {
      manifest: { ...manifest, searchIndex: localeSearchIndex },
      currentPage: renderPageObj,
      allPages: pagesInSameLocale,
      navigation: localeNavigation,
      assets: manifest.assets || [],
      siteTitle: currentLocale.title || siteTitle,
      baseUrl,
      siteUrl: siteUrl || void 0,
      canonicalUrl: siteUrl ? joinPublicUrl(siteUrl, baseUrl, item.outPath, cleanUrls) : void 0,
      cleanUrls,
      themeConfig: manifest.siteConfig?.themeConfig || {},
      customCss: finalCustomCssList.length > 0 ? finalCustomCssList : void 0,
      customStyles: aggregatedCustomStyles,
      customJs: finalCustomJsList.length > 0 ? finalCustomJsList : void 0,
      customScripts: aggregatedCustomScripts,
      layouts: Object.fromEntries(customLayouts),
      components: Object.fromEntries(customComponents),
      currentLocale,
      locales: isMultilingual ? locales : void 0,
      translations,
      dict
    };
    const frontmatter = page.frontmatter || {};
    const layoutName = (frontmatter.layout || page.layout || "").toLowerCase();
    let html;
    if (layoutName && customLayouts.has(layoutName)) {
      html = renderCustomLayout(customLayouts.get(layoutName), context, theme, themeCompiledCss, themeCompiledJs);
    } else if (customLayouts.has("default")) {
      html = renderCustomLayout(customLayouts.get("default"), context, theme, themeCompiledCss, themeCompiledJs);
    } else {
      html = theme.renderPage(context);
      if (customComponents.size > 0) {
        html = applyBuiltInThemeSlotOverrides(
          html,
          context,
          theme,
          themeCompiledCss,
          themeCompiledJs,
          customComponents
        );
      }
    }
    if (isCollectionPage) {
      const entryById = new Map(localizedPages.map((lp) => [lp.raw.id, lp]));
      const feedHtml = renderCollectionFeedHtml(page, pagesInSameLocale, {
        baseUrl,
        cleanUrls,
        resolveItemHref: (target) => {
          const targetEntry = entryById.get(target.id);
          const outPath = targetEntry ? targetEntry.outPath : `${target.slug}.html`;
          return joinPublicUrl("", baseUrl, outPath, cleanUrls);
        }
      });
      html = injectCollectionFeedIntoHtml(html, feedHtml);
    }
    if (hasHomepageSections) {
      if (!html.includes('class="voludoc-homepage-sections"')) {
        const entryById = new Map(localizedPages.map((lp) => [lp.raw.id, lp]));
        const localePosts = pagesInSameLocale.filter((p) => p.kind === "post" && !p.hidden).sort((a, b) => {
          const da = a.kind === "post" && a.publishedAt ? Date.parse(String(a.publishedAt)) : 0;
          const db = b.kind === "post" && b.publishedAt ? Date.parse(String(b.publishedAt)) : 0;
          return db - da;
        }).map((p) => {
          const targetEntry = entryById.get(p.id);
          const outPath = targetEntry ? targetEntry.outPath : `${p.slug}.html`;
          return {
            title: p.title,
            href: joinPublicUrl("", baseUrl, outPath, cleanUrls),
            description: p.description || p.excerpt || "",
            date: p.kind === "post" && p.publishedAt ? String(p.publishedAt).slice(0, 10) : "",
            author: p.frontmatter?.author ? String(p.frontmatter.author) : "",
            readingTime: p.readingTime?.text || ""
          };
        });
        const sectionsHtml = renderHomepageSectionsHtml(rawSections, {
          baseUrl,
          siteTitle: currentLocale.title || siteTitle,
          posts: localePosts
        });
        if (html.includes(HOMEPAGE_SECTIONS_PLACEHOLDER)) {
          html = html.replace(HOMEPAGE_SECTIONS_PLACEHOLDER, sectionsHtml);
        } else if (/<article[^>]*>/i.test(html)) {
          html = html.replace(/(<article[^>]*>)/i, `$1
${sectionsHtml}
`);
        } else if (/<main[^>]*>/i.test(html)) {
          html = html.replace(/(<main[^>]*>)/i, `$1
${sectionsHtml}
`);
        }
      }
      html = injectHomepageSectionsStyles(html);
    }
    if (userTokenOverridesCss) {
      html = injectUserTokenOverrides(html, userTokenOverridesCss);
    }
    if (manifest.siteConfig?.announcement) {
      html = injectAnnouncementBanner(html, manifest.siteConfig.announcement, baseUrl);
    }
    files.push({
      path: item.outPath,
      content: html,
      mimeType: "text/html"
    });
    if (item.locale !== defaultLocale && item.unlocalizedSlug === "") {
      files.push({
        path: `${item.locale}.html`,
        content: html,
        mimeType: "text/html"
      });
    }
  }
  if (options.includeSearchIndex !== false && manifest.searchIndex && manifest.searchIndex.length > 0) {
    files.push({
      path: "search-index.json",
      content: JSON.stringify(manifest.searchIndex, null, 2),
      mimeType: "application/json"
    });
    if (isMultilingual) {
      for (const loc of locales) {
        const recordsForLocale = manifest.searchIndex.filter((rec) => {
          const doc = manifest.content.find((c) => c.id === rec.documentId || c.relativePath === rec.documentId || c.slug === rec.slug);
          if (!doc) return loc.code === defaultLocale;
          const { locale } = resolvePageLocale(doc, locales, defaultLocale);
          return locale === loc.code;
        });
        if (recordsForLocale.length > 0) {
          files.push({
            path: `search-index-${loc.code}.json`,
            content: JSON.stringify(recordsForLocale, null, 2),
            mimeType: "application/json"
          });
        }
      }
    }
  }
  if (options.cname) {
    files.push({
      path: "CNAME",
      content: options.cname.trim(),
      mimeType: "text/plain"
    });
  }
  files.push({
    path: ".nojekyll",
    content: "",
    mimeType: "text/plain"
  });
  const indexablePages = localizedPages.filter(
    (p) => !p.raw.hidden && p.raw.slug !== "404" && p.outPath !== "404.html"
  );
  const defaultLocaleObj = locales.find((l) => l.code === defaultLocale) || locales[0];
  const defaultDict = getI18nDictionary(defaultLocaleObj.code, {
    ...manifest.siteConfig?.dict || {},
    ...manifest.siteConfig?.themeConfig?.labels || {},
    ...defaultLocaleObj.dict || {}
  });
  const cleanBaseHref = baseUrl.replace(/\/+$/, "");
  const rootHomeHref = cleanUrls ? cleanBaseHref ? `${cleanBaseHref}/` : "/" : cleanBaseHref ? `${cleanBaseHref}/index.html` : "/index.html";
  const shouldGenerateTagPages = options.generateTagPages !== false && manifest.siteConfig?.generateTagPages !== false;
  const generatedTagOutPaths = [];
  if (shouldGenerateTagPages) {
    const tagMap = /* @__PURE__ */ new Map();
    for (const entry of indexablePages) {
      const fmTags = Array.isArray(entry.raw.frontmatter?.tags) ? entry.raw.frontmatter.tags.map(String) : [];
      const rawTags = Array.isArray(entry.raw.tags) && entry.raw.tags.length > 0 ? entry.raw.tags.map(String) : fmTags;
      const seenForPage = /* @__PURE__ */ new Set();
      for (const rawTag of rawTags) {
        const trimmed = rawTag.trim();
        if (!trimmed) continue;
        const slug = slugifyTag(trimmed);
        if (!slug || seenForPage.has(slug)) continue;
        seenForPage.add(slug);
        if (!tagMap.has(slug)) {
          tagMap.set(slug, { label: trimmed, slug, entries: [] });
        }
        tagMap.get(slug).entries.push(entry);
      }
    }
    if (tagMap.size > 0) {
      const existingPaths = new Set(files.map((f) => f.path));
      const sortedTags = Array.from(tagMap.values()).sort((a, b) => a.label.localeCompare(b.label));
      const tagsIndexOutPath = cleanUrls ? "tags/index.html" : "tags.html";
      const tagsIndexHref = joinPublicUrl("", baseUrl, tagsIndexOutPath, cleanUrls);
      const renderTagArchiveShell = (title, description, outPath, bodyInner) => {
        const syntheticPage = {
          id: outPath.replace(/\.html$/, ""),
          kind: "page",
          title,
          description,
          slug: outPath.replace(/\.html$/, ""),
          sourcePath: outPath,
          relativePath: outPath,
          hidden: false,
          content: "",
          frontmatter: {}
        };
        const tagCtx = {
          manifest,
          currentPage: syntheticPage,
          allPages,
          navigation: cleanUrls ? normalizeNavigationForCleanUrls(manifest.navigation) : manifest.navigation,
          assets: manifest.assets || [],
          siteTitle: defaultLocaleObj.title || siteTitle,
          baseUrl,
          siteUrl: siteUrl || void 0,
          canonicalUrl: siteUrl ? joinPublicUrl(siteUrl, baseUrl, outPath, cleanUrls) : void 0,
          cleanUrls,
          themeConfig: manifest.siteConfig?.themeConfig || {},
          customCss: finalCustomCssList.length > 0 ? finalCustomCssList : void 0,
          customStyles: aggregatedCustomStyles,
          currentLocale: defaultLocaleObj,
          locales: isMultilingual ? locales : void 0,
          dict: defaultDict
        };
        const pageHtml = `<!DOCTYPE html>
<html lang="${escapeHtml3(defaultLocaleObj.lang || defaultLocaleObj.code || "en")}" dir="${escapeHtml3(defaultLocaleObj.dir || "ltr")}">
<head>
${renderHead(tagCtx, { mermaidCdn: false, katexCdn: false })}
  <style>
${themeCompiledCss}
    .voludoc-tags-shell {
      min-height: 100vh;
      background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
      color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
      font-family: var(--font-sans, var(--volu-font-sans, 'Plus Jakarta Sans', system-ui, sans-serif));
      padding: 3rem 1.5rem 5rem;
    }
    .voludoc-tags-container {
      max-width: 820px;
      margin: 0 auto;
    }
    .voludoc-tags-nav {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 0.875rem;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin-bottom: 2rem;
    }
    .voludoc-tags-nav a {
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      text-decoration: none;
      font-weight: 600;
    }
    .voludoc-tags-nav a:hover { text-decoration: underline; }
    .voludoc-tags-header {
      margin-bottom: 2rem;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
    }
    .voludoc-tags-title {
      font-size: clamp(1.75rem, 3vw, 2.4rem);
      font-weight: 800;
      letter-spacing: -0.03em;
      margin: 0 0 0.5rem;
    }
    .voludoc-tags-subtitle {
      font-size: 0.95rem;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin: 0;
    }
    .voludoc-tag-cloud {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .voludoc-tag-card {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      padding: 0.65rem 1rem;
      border-radius: var(--volu-radius, 10px);
      border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
      background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #f8fafc)));
      color: inherit;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.925rem;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .voludoc-tag-card:hover {
      border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      transform: translateY(-1px);
    }
    .voludoc-tag-count {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 0.12rem 0.5rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent, var(--volu-accent, #2563eb)) 14%, transparent);
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
    }
    .voludoc-tag-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .voludoc-tag-article {
      padding: 1.25rem 1.4rem;
      border-radius: var(--volu-radius, 12px);
      border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
      background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #f8fafc)));
    }
    .voludoc-tag-article a {
      color: inherit;
      text-decoration: none;
      font-size: 1.125rem;
      font-weight: 700;
    }
    .voludoc-tag-article a:hover {
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
    }
    .voludoc-tag-article-meta {
      font-size: 0.8rem;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin-top: 0.3rem;
    }
    .voludoc-tag-article-desc {
      margin: 0.5rem 0 0;
      font-size: 0.925rem;
      line-height: 1.6;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
    }
  </style>
</head>
<body>
  <main class="voludoc-tags-shell">
    <div class="voludoc-tags-container">
      ${bodyInner}
    </div>
  </main>
</body>
</html>`;
        return userTokenOverridesCss ? injectUserTokenOverrides(pageHtml, userTokenOverridesCss) : pageHtml;
      };
      if (!existingPaths.has(tagsIndexOutPath)) {
        const cloudHtml = sortedTags.map((t) => {
          const detailOutPath = cleanUrls ? `tags/${t.slug}/index.html` : `tags/${t.slug}.html`;
          const detailHref = joinPublicUrl("", baseUrl, detailOutPath, cleanUrls);
          return `<a class="voludoc-tag-card" href="${escapeHtml3(detailHref)}"><span>#${escapeHtml3(t.label)}</span><span class="voludoc-tag-count">${t.entries.length}</span></a>`;
        }).join("\n");
        const tagsLabel = defaultDict.tags || "Tags";
        const indexBody = `
      <nav class="voludoc-tags-nav" aria-label="Breadcrumb">
        <a href="${escapeHtml3(rootHomeHref)}">${escapeHtml3(defaultDict.home || "Home")}</a>
        <span>/</span>
        <span>${escapeHtml3(tagsLabel)}</span>
      </nav>
      <header class="voludoc-tags-header">
        <h1 class="voludoc-tags-title">${escapeHtml3(tagsLabel)}</h1>
        <p class="voludoc-tags-subtitle">${sortedTags.length} ${sortedTags.length === 1 ? "topic" : "topics"} across ${escapeHtml3(siteTitle)}.</p>
      </header>
      <div class="voludoc-tag-cloud">
        ${cloudHtml}
      </div>`;
        files.push({
          path: tagsIndexOutPath,
          content: renderTagArchiveShell(tagsLabel, `Browse all ${tagsLabel.toLowerCase()} in ${siteTitle}.`, tagsIndexOutPath, indexBody),
          mimeType: "text/html"
        });
        existingPaths.add(tagsIndexOutPath);
        generatedTagOutPaths.push(tagsIndexOutPath);
      }
      for (const tagGroup of sortedTags) {
        const detailOutPath = cleanUrls ? `tags/${tagGroup.slug}/index.html` : `tags/${tagGroup.slug}.html`;
        if (existingPaths.has(detailOutPath)) continue;
        const sortedEntries = [...tagGroup.entries].sort((a, b) => {
          const da = a.raw.kind === "post" && a.raw.publishedAt ? Date.parse(String(a.raw.publishedAt)) : 0;
          const db = b.raw.kind === "post" && b.raw.publishedAt ? Date.parse(String(b.raw.publishedAt)) : 0;
          if (da !== db) return db - da;
          return (a.raw.title || "").localeCompare(b.raw.title || "");
        });
        const articlesHtml = sortedEntries.map((entry) => {
          const href = joinPublicUrl("", baseUrl, entry.outPath, cleanUrls);
          const dateStr = entry.raw.kind === "post" && entry.raw.publishedAt ? String(entry.raw.publishedAt) : typeof entry.raw.frontmatter?.date === "string" ? entry.raw.frontmatter.date : "";
          const desc = entry.raw.description || entry.raw.excerpt || "";
          return `<li class="voludoc-tag-article">
          <a href="${escapeHtml3(href)}">${escapeHtml3(entry.raw.title)}</a>
          ${dateStr ? `<div class="voludoc-tag-article-meta">${escapeHtml3(dateStr)}</div>` : ""}
          ${desc ? `<p class="voludoc-tag-article-desc">${escapeHtml3(desc)}</p>` : ""}
        </li>`;
        }).join("\n");
        const tagsLabel = defaultDict.tags || "Tags";
        const detailBody = `
      <nav class="voludoc-tags-nav" aria-label="Breadcrumb">
        <a href="${escapeHtml3(rootHomeHref)}">${escapeHtml3(defaultDict.home || "Home")}</a>
        <span>/</span>
        <a href="${escapeHtml3(tagsIndexHref)}">${escapeHtml3(tagsLabel)}</a>
        <span>/</span>
        <span>#${escapeHtml3(tagGroup.label)}</span>
      </nav>
      <header class="voludoc-tags-header">
        <h1 class="voludoc-tags-title">#${escapeHtml3(tagGroup.label)}</h1>
        <p class="voludoc-tags-subtitle">${sortedEntries.length} ${sortedEntries.length === 1 ? "entry" : "entries"} tagged with "${escapeHtml3(tagGroup.label)}".</p>
      </header>
      <ul class="voludoc-tag-list">
        ${articlesHtml}
      </ul>`;
        files.push({
          path: detailOutPath,
          content: renderTagArchiveShell(
            `Tag: ${tagGroup.label}`,
            `Pages and posts tagged with ${tagGroup.label} in ${siteTitle}.`,
            detailOutPath,
            detailBody
          ),
          mimeType: "text/html"
        });
        existingPaths.add(detailOutPath);
        generatedTagOutPaths.push(detailOutPath);
      }
    }
  }
  const sitemapOrigin = siteUrl || "https://example.com";
  const defaultLastMod = (manifest.generatedAt || (/* @__PURE__ */ new Date()).toISOString()).slice(0, 10);
  const sitemapUrlEntries = indexablePages.map((entry) => {
    const loc = joinPublicUrl(sitemapOrigin, baseUrl, entry.outPath, cleanUrls);
    const lastmod = entry.raw.kind === "post" && entry.raw.publishedAt ? String(entry.raw.publishedAt).slice(0, 10) : defaultLastMod;
    let hreflangXml = "";
    if (isMultilingual) {
      const siblingEntries = indexablePages.filter(
        (other) => other.unlocalizedSlug === entry.unlocalizedSlug
      );
      if (siblingEntries.length > 1) {
        hreflangXml = siblingEntries.map((sib) => {
          const sibHref = joinPublicUrl(sitemapOrigin, baseUrl, sib.outPath, cleanUrls);
          return `
    <xhtml:link rel="alternate" hreflang="${escapeXml(sib.locale)}" href="${escapeXml(sibHref)}" />`;
        }).join("");
      }
    }
    return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>${hreflangXml}
  </url>`;
  });
  for (const tagOutPath of generatedTagOutPaths) {
    const loc = joinPublicUrl(sitemapOrigin, baseUrl, tagOutPath, cleanUrls);
    sitemapUrlEntries.push(`  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(defaultLastMod)}</lastmod>
  </url>`);
  }
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${isMultilingual ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}>
${sitemapUrlEntries.join("\n")}
</urlset>
`;
  files.push({
    path: "sitemap.xml",
    content: sitemapXml,
    mimeType: "application/xml"
  });
  const sitemapPublicUrl = joinPublicUrl(siteUrl, baseUrl, "sitemap.xml", cleanUrls);
  const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${sitemapPublicUrl}
`;
  files.push({
    path: "robots.txt",
    content: robotsTxt,
    mimeType: "text/plain"
  });
  const postEntries = indexablePages.filter((p) => p.raw.kind === "post").sort((a, b) => {
    const da = a.raw.publishedAt ? Date.parse(String(a.raw.publishedAt)) : 0;
    const db = b.raw.publishedAt ? Date.parse(String(b.raw.publishedAt)) : 0;
    return db - da;
  });
  if (postEntries.length > 0) {
    const channelLink = joinPublicUrl(sitemapOrigin, baseUrl, "index.html", cleanUrls);
    const feedSelfLink = joinPublicUrl(sitemapOrigin, baseUrl, "rss.xml", cleanUrls);
    const rssItemsXml = postEntries.map((entry) => {
      const post = entry.raw;
      const itemLink = joinPublicUrl(sitemapOrigin, baseUrl, entry.outPath, cleanUrls);
      const pubDate = post.publishedAt ? new Date(String(post.publishedAt)).toUTCString() : new Date(manifest.generatedAt || Date.now()).toUTCString();
      const desc = post.description || "";
      const categories = [...post.categories || [], ...post.tags || []].map((cat) => `      <category>${escapeXml(cat)}</category>`).join("\n");
      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(itemLink)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(itemLink)}</guid>`,
        `      <description>${escapeXml(desc)}</description>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        ...categories ? [categories] : [],
        "    </item>"
      ].join("\n");
    }).join("\n");
    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteTitle)}</title>
    <link>${escapeXml(channelLink)}</link>
    <description>${escapeXml(manifest.description || `${siteTitle} RSS Feed`)}</description>
    <atom:link href="${escapeXml(feedSelfLink)}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${escapeXml(new Date(manifest.generatedAt || Date.now()).toUTCString())}</lastBuildDate>
${rssItemsXml}
  </channel>
</rss>
`;
    files.push({
      path: "rss.xml",
      content: rssXml,
      mimeType: "application/rss+xml"
    });
  }
  const shouldGenerateLlmsTxt = options.generateLlmsTxt !== false && manifest.siteConfig?.generateLlmsTxt !== false;
  const hasUserLlmsTxt = Boolean(
    manifest.assets?.some((a) => a.relativePath.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase() === "llms.txt")
  );
  if (shouldGenerateLlmsTxt && !hasUserLlmsTxt) {
    const llmsLines = [`# ${siteTitle}`, ""];
    if (manifest.description) {
      llmsLines.push(`> ${manifest.description}`, "");
    }
    const pageEntries = indexablePages.filter((e) => e.raw.kind !== "post");
    if (pageEntries.length > 0) {
      llmsLines.push("## Pages", "");
      for (const entry of pageEntries) {
        const url = joinPublicUrl(siteUrl, baseUrl, entry.outPath, cleanUrls);
        const desc = (entry.raw.description || entry.raw.excerpt || "").replace(/\s+/g, " ").trim();
        llmsLines.push(desc ? `- [${entry.raw.title}](${url}): ${desc}` : `- [${entry.raw.title}](${url})`);
      }
      llmsLines.push("");
    }
    if (postEntries.length > 0) {
      llmsLines.push("## Posts", "");
      for (const entry of postEntries) {
        const url = joinPublicUrl(siteUrl, baseUrl, entry.outPath, cleanUrls);
        const desc = (entry.raw.description || entry.raw.excerpt || "").replace(/\s+/g, " ").trim();
        llmsLines.push(desc ? `- [${entry.raw.title}](${url}): ${desc}` : `- [${entry.raw.title}](${url})`);
      }
      llmsLines.push("");
    }
    if (generatedTagOutPaths.length > 0) {
      llmsLines.push("## Tags", "");
      const tagsIndexPath = generatedTagOutPaths[0];
      llmsLines.push(`- [All Tags](${joinPublicUrl(siteUrl, baseUrl, tagsIndexPath, cleanUrls)})`);
      llmsLines.push("");
    }
    files.push({
      path: "llms.txt",
      content: llmsLines.join("\n").trimEnd() + "\n",
      mimeType: "text/plain"
    });
  }
  const redirectPairs = [];
  for (const item of localizedPages) {
    const fm = item.raw.frontmatter || {};
    const rawFrom = fm.redirect_from ?? fm.redirectFrom;
    if (!rawFrom) continue;
    const sources = Array.isArray(rawFrom) ? rawFrom : [rawFrom];
    const targetUrl = joinPublicUrl("", baseUrl, item.outPath, cleanUrls);
    for (const src of sources) {
      if (typeof src === "string" && src.trim()) {
        redirectPairs.push({ from: src.trim(), to: targetUrl });
      }
    }
  }
  const configRedirects = manifest.siteConfig?.redirects;
  if (configRedirects && typeof configRedirects === "object") {
    for (const [fromRaw, toRaw] of Object.entries(configRedirects)) {
      if (!fromRaw || typeof toRaw !== "string" || !toRaw.trim()) continue;
      const trimmedTo = toRaw.trim();
      const isExternal = /^https?:\/\//i.test(trimmedTo);
      let targetUrl;
      if (isExternal) {
        targetUrl = trimmedTo;
      } else {
        const cleanTo = trimmedTo.replace(/^\/+/, "");
        const hasExt = /\.[a-z0-9]+$/i.test(cleanTo);
        const relOut = !cleanTo ? "index.html" : hasExt ? cleanTo : cleanUrls ? `${cleanTo.replace(/\/+$/, "")}/index.html` : `${cleanTo.replace(/\/+$/, "")}.html`;
        targetUrl = joinPublicUrl("", baseUrl, relOut, cleanUrls);
      }
      redirectPairs.push({ from: fromRaw.trim(), to: targetUrl });
    }
  }
  if (redirectPairs.length > 0) {
    const occupiedPaths = new Set(files.map((f) => f.path));
    for (const { from, to } of redirectPairs) {
      const cleaned = from.replace(/^\/+/, "").replace(/\/+$/, "");
      if (!cleaned) continue;
      const candidatePaths = [];
      if (/\.html?$/i.test(cleaned)) {
        candidatePaths.push(cleaned);
      } else {
        candidatePaths.push(`${cleaned}/index.html`);
        if (!cleanUrls) {
          candidatePaths.push(`${cleaned}.html`);
        }
      }
      const redirectHtml = renderRedirectPageHtml(to, siteTitle);
      for (const outPath of candidatePaths) {
        if (occupiedPaths.has(outPath)) continue;
        occupiedPaths.add(outPath);
        files.push({
          path: outPath,
          content: redirectHtml,
          mimeType: "text/html"
        });
      }
    }
  }
  const hasCustom404 = files.some((f) => f.path === "404.html");
  if (!hasCustom404) {
    const notFoundPage = {
      id: "404",
      kind: "page",
      title: "404 \u2014 Page Not Found",
      description: "The requested page could not be found.",
      slug: "404",
      sourcePath: "404.md",
      relativePath: "404.md",
      hidden: true,
      content: "",
      frontmatter: {}
    };
    const notFoundCtx = {
      manifest,
      currentPage: notFoundPage,
      allPages,
      navigation: cleanUrls ? normalizeNavigationForCleanUrls(manifest.navigation) : manifest.navigation,
      assets: manifest.assets || [],
      siteTitle: defaultLocaleObj.title || siteTitle,
      baseUrl,
      siteUrl: siteUrl || void 0,
      cleanUrls,
      themeConfig: manifest.siteConfig?.themeConfig || {},
      customCss: finalCustomCssList.length > 0 ? finalCustomCssList : void 0,
      customStyles: aggregatedCustomStyles,
      currentLocale: defaultLocaleObj,
      locales: isMultilingual ? locales : void 0,
      dict: defaultDict
    };
    const homeHref = rootHomeHref;
    const notFoundHtml = theme.renderNotFound ? theme.renderNotFound(notFoundCtx) : `<!DOCTYPE html>
<html lang="${escapeHtml3(defaultLocaleObj.lang || defaultLocaleObj.code || "en")}" dir="${escapeHtml3(defaultLocaleObj.dir || "ltr")}">
<head>
${renderHead(notFoundCtx, { mermaidCdn: false, katexCdn: false })}
  <style>
${themeCompiledCss}
    .voludoc-404-shell {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      text-align: center;
      background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
      color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
      font-family: var(--font-sans, var(--volu-font-sans, 'Plus Jakarta Sans', system-ui, sans-serif));
    }
    .voludoc-404-card {
      max-width: 480px;
      padding: 2.5rem 2rem;
      border-radius: 16px;
      border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
      background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #f8fafc)));
    }
    .voludoc-404-code {
      font-size: 4rem;
      font-weight: 800;
      line-height: 1;
      letter-spacing: -0.04em;
      color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      margin-bottom: 0.75rem;
    }
    .voludoc-404-title {
      font-size: 1.35rem;
      font-weight: 700;
      margin: 0 0 0.75rem;
    }
    .voludoc-404-desc {
      font-size: 0.95rem;
      line-height: 1.6;
      color: var(--text-muted, var(--volu-text-muted, #64748b));
      margin: 0 0 1.75rem;
    }
    .voludoc-404-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.65rem 1.25rem;
      border-radius: var(--volu-radius, 8px);
      background: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
      color: #ffffff;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9rem;
    }
    .voludoc-404-btn:hover { opacity: 0.92; }
  </style>
</head>
<body>
  <main class="voludoc-404-shell">
    <div class="voludoc-404-card">
      <div class="voludoc-404-code">404</div>
      <h1 class="voludoc-404-title">${escapeHtml3(defaultDict.notFoundTitle || "Page Not Found")}</h1>
      <p class="voludoc-404-desc">${escapeHtml3(defaultDict.notFoundDescription || "The page you are looking for might have been moved, renamed, or deleted.")}</p>
      <a href="${escapeHtml3(homeHref)}" class="voludoc-404-btn">&larr; ${escapeHtml3(defaultDict.home || "Home")}</a>
    </div>
  </main>
</body>
</html>`;
    files.push({
      path: "404.html",
      content: userTokenOverridesCss ? injectUserTokenOverrides(notFoundHtml, userTokenOverridesCss) : notFoundHtml,
      mimeType: "text/html"
    });
  }
  if (manifest.assets) {
    for (const asset of manifest.assets) {
      if (asset.rawContent) {
        files.push({
          path: asset.relativePath,
          content: asset.rawContent,
          mimeType: asset.mimeType
        });
      }
    }
  }
  return {
    files,
    stats: {
      totalPages: allPages.length,
      totalFiles: files.length,
      themeUsed: theme.meta.name,
      generatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
}

// src/generator/theme-loader.ts
import fs4 from "node:fs";
import path3 from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
function normalizeLoadedTheme(mod, preferredName) {
  if (!mod) return null;
  if (isSiteTheme(mod)) return mod;
  if (isComposableThemeDefinition(mod)) return defineTheme(mod);
  if (typeof mod === "object") {
    const record = mod;
    if (isSiteTheme(record.default)) return record.default;
    if (isComposableThemeDefinition(record.default)) return defineTheme(record.default);
    if (isSiteTheme(record.theme)) return record.theme;
    if (isComposableThemeDefinition(record.theme)) return defineTheme(record.theme);
    if (preferredName && record.themes && typeof record.themes === "object") {
      const candidate = record.themes[preferredName];
      if (isSiteTheme(candidate)) return candidate;
      if (isComposableThemeDefinition(candidate)) return defineTheme(candidate);
    }
    if (preferredName && preferredName in record) {
      const candidate = record[preferredName];
      if (isSiteTheme(candidate)) return candidate;
      if (isComposableThemeDefinition(candidate)) return defineTheme(candidate);
    }
  }
  return null;
}
function resolveLocalThemeDir(themeSpec, contentDir) {
  if (!themeSpec || !themeSpec.trim()) return void 0;
  const spec = themeSpec.trim();
  if (spec.startsWith("@")) return void 0;
  const candidateDirs = [
    ...contentDir ? [path3.resolve(contentDir, spec)] : [],
    path3.resolve(process.cwd(), spec)
  ];
  for (const dir of candidateDirs) {
    if (fs4.existsSync(dir) && fs4.statSync(dir).isDirectory()) {
      return dir;
    }
  }
  return void 0;
}
async function resolveThemeAsync(themeSpec, contentDir, options = {}) {
  if (!themeSpec || !themeSpec.trim()) return void 0;
  const spec = themeSpec.trim();
  const localDir = resolveLocalThemeDir(spec, contentDir);
  if (localDir) {
    const loaded = loadThemeFromFolder(localDir);
    themeRegistry.register(loaded);
    return loaded;
  }
  if (!options.reload || !localDir) {
    const builtIn = themeRegistry.get(spec);
    if (builtIn) return builtIn;
  }
  const colonSplit = spec.includes(":") && !path3.isAbsolute(spec) ? spec.split(":") : null;
  const moduleId = colonSplit ? colonSplit[0] : spec;
  const subThemeName = colonSplit ? colonSplit[1] : void 0;
  const tryImport = async (target) => {
    try {
      const mod = await import(target);
      return normalizeLoadedTheme(mod, subThemeName);
    } catch {
      return null;
    }
  };
  let resolved = await tryImport(moduleId);
  if (!resolved && contentDir) {
    try {
      const req = createRequire(path3.join(path3.resolve(contentDir), "package.json"));
      const entryPath = req.resolve(moduleId);
      resolved = await tryImport(pathToFileURL(entryPath).href);
    } catch {
    }
  }
  if (!resolved) {
    try {
      const req = createRequire(path3.join(process.cwd(), "package.json"));
      const entryPath = req.resolve(moduleId);
      resolved = await tryImport(pathToFileURL(entryPath).href);
    } catch {
    }
  }
  if (resolved) {
    themeRegistry.register(resolved);
    return resolved;
  }
  return void 0;
}

// src/generator/github-workflow.ts
function generateGitHubPagesWorkflow(options = {}) {
  const branch = options.branch || "main";
  const nodeVersion = options.nodeVersion || "20";
  return `name: Deploy Content to GitHub Pages

on:
  push:
    branches:
      - ${branch}
  workflow_dispatch:

# Sets permissions of the GITHUB_TOKEN to allow deployment to GitHub Pages
permissions:
  contents: read
  pages: write
  id-token: write

# Allow one concurrent deployment
concurrency:
  group: 'pages'
  cancel-in-progress: true

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '${nodeVersion}'

      - name: Install dependencies
        run: npm ci

      - name: Build site with Markdown Content Compiler
        run: npx tsx src/cli/index.ts export ./content --output ./public

      - name: Setup Pages
        uses: actions/configure-pages@v4

      - name: Upload Artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: './public'

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;
}

// src/generator/export-cli.ts
async function exportStaticSiteCli(contentDir, options) {
  const resolvedContentDir = path4.resolve(contentDir);
  const resolvedOutputDir = path4.resolve(options.outputDir || "./public");
  const compilation = await compileContent({
    contentDir: resolvedContentDir,
    configPath: options.config ? path4.resolve(options.config) : void 0
  });
  const configuredTheme = typeof compilation.manifest.siteConfig?.theme === "string" && compilation.manifest.siteConfig.theme.trim() ? compilation.manifest.siteConfig.theme.trim() : void 0;
  const resolvedTheme = options.theme || configuredTheme || "docs";
  const resolvedExternalTheme = options.customTheme || await resolveThemeAsync(resolvedTheme, resolvedContentDir);
  const siteResult = generateStaticSite(compilation.manifest, {
    theme: resolvedTheme,
    customTheme: resolvedExternalTheme,
    customCss: options.customCss,
    customJs: options.customJs,
    cname: options.cname,
    baseUrl: options.baseUrl,
    siteUrl: options.siteUrl,
    cleanUrls: options.cleanUrls,
    generateTagPages: options.generateTagPages,
    generateLlmsTxt: options.generateLlmsTxt
  });
  if (!fs5.existsSync(resolvedOutputDir)) {
    fs5.mkdirSync(resolvedOutputDir, { recursive: true });
  }
  const writtenPaths = /* @__PURE__ */ new Set();
  for (const file of siteResult.files) {
    const normalizedRel = file.path.replace(/\\/g, "/").replace(/^\/+/, "");
    const targetFilePath = path4.resolve(resolvedOutputDir, normalizedRel);
    if (!targetFilePath.startsWith(resolvedOutputDir + path4.sep) && targetFilePath !== resolvedOutputDir) {
      continue;
    }
    const parentDir = path4.dirname(targetFilePath);
    if (!fs5.existsSync(parentDir)) {
      fs5.mkdirSync(parentDir, { recursive: true });
    }
    if (typeof file.content === "string") {
      fs5.writeFileSync(targetFilePath, file.content, "utf-8");
    } else {
      fs5.writeFileSync(targetFilePath, Buffer.from(file.content));
    }
    writtenPaths.add(normalizedRel);
  }
  let copiedAssetsCount = 0;
  if (compilation.manifest.assets) {
    for (const asset of compilation.manifest.assets) {
      const normalizedRel = asset.relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
      if (writtenPaths.has(normalizedRel)) continue;
      if (!asset.sourcePath || !fs5.existsSync(asset.sourcePath)) continue;
      const targetFilePath = path4.resolve(resolvedOutputDir, normalizedRel);
      if (!targetFilePath.startsWith(resolvedOutputDir + path4.sep)) continue;
      try {
        const stat = fs5.statSync(asset.sourcePath);
        if (!stat.isFile()) continue;
        const parentDir = path4.dirname(targetFilePath);
        if (!fs5.existsSync(parentDir)) {
          fs5.mkdirSync(parentDir, { recursive: true });
        }
        fs5.copyFileSync(asset.sourcePath, targetFilePath);
        writtenPaths.add(normalizedRel);
        copiedAssetsCount++;
      } catch {
      }
    }
  }
  if (options.generateGhWorkflow) {
    const workflowPath = path4.resolve(".github/workflows/deploy.yml");
    const workflowDir = path4.dirname(workflowPath);
    if (!fs5.existsSync(workflowDir)) {
      fs5.mkdirSync(workflowDir, { recursive: true });
    }
    const yaml = generateGitHubPagesWorkflow({
      customDomain: options.cname
    });
    fs5.writeFileSync(workflowPath, yaml, "utf-8");
  }
  return {
    ...siteResult,
    stats: {
      ...siteResult.stats,
      totalFiles: siteResult.stats.totalFiles + copiedAssetsCount
    }
  };
}

// src/generator/deploy-presets.ts
function generateDeployPreset(provider, options = {}) {
  const contentDir = options.contentDir || "./content";
  const outputDir = options.outputDir || "./public";
  const branch = options.branch || "main";
  const nodeVersion = options.nodeVersion || "20";
  const cleanUrlsFlag = options.cleanUrls ? " --clean-urls" : "";
  const baseUrlFlag = options.baseUrl && options.baseUrl !== "/" ? ` --base-url ${options.baseUrl}` : "";
  const buildCmd = `npx voludoc export ${contentDir} --output ${outputDir}${cleanUrlsFlag}${baseUrlFlag}`;
  if (provider === "github-pages") {
    const workflow = `name: Deploy VoluDoc Site to GitHub Pages

on:
  push:
    branches:
      - ${branch}
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: 'pages'
  cancel-in-progress: true

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '${nodeVersion}'

      - name: Validate content & links
        run: npx voludoc check ${contentDir}

      - name: Build static site
        run: ${buildCmd}

      - name: Setup Pages
        uses: actions/configure-pages@v4

      - name: Upload Artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: '${outputDir}'

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;
    return {
      provider,
      label: "GitHub Pages",
      description: "Automated GitHub Actions workflow with content validation on every push.",
      files: [{ path: ".github/workflows/deploy.yml", content: workflow, language: "yaml" }],
      quickSteps: [
        "Push your repository with .github/workflows/deploy.yml to GitHub.",
        'Go to Repository Settings -> Pages -> Source -> select "GitHub Actions".',
        "Every push to main validates links and publishes automatically."
      ]
    };
  }
  if (provider === "netlify") {
    const redirectBlocks = options.redirects ? Object.entries(options.redirects).map(
      ([from, to]) => `
[[redirects]]
  from = "${from.startsWith("/") ? from : `/${from}`}"
  to = "${to}"
  status = 301`
    ).join("\n") : "";
    const netlifyToml = `[build]
  command = "${buildCmd}"
  publish = "${outputDir.replace(/^\.\//, "")}"

[build.environment]
  NODE_VERSION = "${nodeVersion}"

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
${redirectBlocks}
`;
    return {
      provider,
      label: "Netlify",
      description: "Zero-config netlify.toml with build command, security headers, and 301 redirects.",
      files: [{ path: "netlify.toml", content: netlifyToml, language: "toml" }],
      quickSteps: [
        "Save netlify.toml in your repository root.",
        "Connect your repo in Netlify \u2014 build command and publish folder are detected automatically.",
        "Or drag-and-drop the exported static ZIP directly into Netlify Drop."
      ]
    };
  }
  if (provider === "vercel") {
    const vercelRedirects = options.redirects ? Object.entries(options.redirects).map(([from, to]) => ({
      source: from.startsWith("/") ? from : `/${from}`,
      destination: to,
      permanent: true
    })) : void 0;
    const vercelConfig = {
      buildCommand: buildCmd,
      outputDirectory: outputDir.replace(/^\.\//, ""),
      cleanUrls: Boolean(options.cleanUrls),
      ...vercelRedirects && vercelRedirects.length > 0 ? { redirects: vercelRedirects } : {}
    };
    return {
      provider,
      label: "Vercel",
      description: "Production vercel.json with clean URLs, redirects, and static output mapping.",
      files: [{ path: "vercel.json", content: JSON.stringify(vercelConfig, null, 2) + "\n", language: "json" }],
      quickSteps: [
        "Save vercel.json in your repository root.",
        "Import the repository in Vercel or run `npx vercel --prod`.",
        "Vercel builds your Markdown site and serves static HTML at the edge."
      ]
    };
  }
  const cfRedirectsLines = options.redirects ? Object.entries(options.redirects).map(([from, to]) => `${from.startsWith("/") ? from : `/${from}`} ${to} 301`) : [];
  const wranglerConfig = {
    name: "voludoc-site",
    compatibility_date: "2026-01-01",
    assets: {
      directory: outputDir,
      not_found_handling: "404-page"
    }
  };
  const files = [
    { path: "wrangler.jsonc", content: JSON.stringify(wranglerConfig, null, 2) + "\n", language: "json" }
  ];
  if (cfRedirectsLines.length > 0) {
    files.push({
      path: `${outputDir.replace(/^\.\//, "")}/_redirects`,
      content: cfRedirectsLines.join("\n") + "\n",
      language: "text"
    });
  }
  return {
    provider: "cloudflare",
    label: "Cloudflare Pages",
    description: "Edge-ready Cloudflare Pages / Workers Static Assets config with custom 404 support.",
    files,
    quickSteps: [
      `Set Build command to: ${buildCmd}`,
      `Set Build output directory to: ${outputDir.replace(/^\.\//, "")}`,
      "Or deploy directly from CLI with `npx wrangler deploy` using wrangler.jsonc."
    ]
  };
}

// src/cli/serve.ts
import http from "node:http";
import fs6 from "node:fs";
import path5 from "node:path";
var MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8"
};
var LIVE_RELOAD_ENDPOINT = "/__voludoc_reload";
var LIVE_RELOAD_SNIPPET = `
<!-- VoluDoc Live Reload -->
<script>
(function() {
  if (typeof EventSource === 'undefined') return;
  try {
    var es = new EventSource('${LIVE_RELOAD_ENDPOINT}');
    es.onmessage = function(ev) {
      if (ev.data === 'reload') {
        window.location.reload();
      }
    };
  } catch (e) {}
})();
</script>`;
function injectLiveReload(html) {
  if (html.includes("</body>")) {
    return html.replace("</body>", `${LIVE_RELOAD_SNIPPET}
</body>`);
  }
  return `${html}
${LIVE_RELOAD_SNIPPET}`;
}
function escapeHtmlBasic(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
async function startDevServer(contentDir, options = {}) {
  const resolvedContentDir = path5.resolve(contentDir);
  const port = options.port ?? 3e3;
  const host = options.host || "0.0.0.0";
  const liveReloadEnabled = options.liveReload !== false;
  let virtualSiteFiles = /* @__PURE__ */ new Map();
  const sseClients = /* @__PURE__ */ new Set();
  const broadcastReload = () => {
    for (const client of sseClients) {
      try {
        client.write("data: reload\n\n");
      } catch {
        sseClients.delete(client);
      }
    }
  };
  let watchedThemeDir;
  let themeWatcher = null;
  let watchTimer = null;
  const scheduleRebuild = (label) => {
    if (watchTimer) clearTimeout(watchTimer);
    watchTimer = setTimeout(() => {
      console.log(`\x1B[90m[change in ${label}]\x1B[0m Rebuilding site...`);
      build(true);
    }, 150);
  };
  const syncThemeWatcher = (themeDir) => {
    const normalizedNext = themeDir ? path5.resolve(themeDir) : void 0;
    const isInsideContentDir = normalizedNext && (normalizedNext === resolvedContentDir || normalizedNext.startsWith(resolvedContentDir + path5.sep));
    const targetDir = isInsideContentDir ? void 0 : normalizedNext;
    if (targetDir === watchedThemeDir) return;
    if (themeWatcher) {
      try {
        themeWatcher.close();
      } catch {
      }
      themeWatcher = null;
    }
    watchedThemeDir = targetDir;
    if (targetDir && fs6.existsSync(targetDir)) {
      try {
        themeWatcher = fs6.watch(targetDir, { recursive: true }, (_evt, filename) => {
          if (filename) {
            scheduleRebuild(`theme/${filename}`);
          }
        });
      } catch {
      }
    }
  };
  const build = async (notifyClients = false) => {
    const t0 = performance.now();
    try {
      const compilation = await compileContent({
        contentDir: resolvedContentDir,
        configPath: options.config ? path5.resolve(options.config) : void 0
      });
      const configuredTheme = typeof compilation.manifest.siteConfig?.theme === "string" && compilation.manifest.siteConfig.theme.trim() ? compilation.manifest.siteConfig.theme.trim() : void 0;
      const resolvedTheme = options.theme || configuredTheme || "docs";
      const localThemeDir = resolveLocalThemeDir(resolvedTheme, resolvedContentDir);
      syncThemeWatcher(localThemeDir);
      const resolvedExternalTheme = await resolveThemeAsync(resolvedTheme, resolvedContentDir, {
        reload: true
      });
      const site = generateStaticSite(compilation.manifest, {
        theme: resolvedTheme,
        customTheme: resolvedExternalTheme,
        customCss: options.customCss,
        baseUrl: options.baseUrl
      });
      const newMap = /* @__PURE__ */ new Map();
      for (const file of site.files) {
        newMap.set(file.path, {
          content: file.content,
          mimeType: file.mimeType || MIME_TYPES[path5.extname(file.path)] || "application/octet-stream"
        });
      }
      virtualSiteFiles = newMap;
      const elapsed = (performance.now() - t0).toFixed(1);
      console.log(`\x1B[32m\u2714 Site compiled\x1B[0m (${site.files.length} files, ${site.stats.themeUsed} theme in ${elapsed}ms)`);
      if (notifyClients && liveReloadEnabled) {
        broadcastReload();
      }
    } catch (err) {
      console.error(`\x1B[31m\u2716 Compilation error:\x1B[0m`, err);
    }
  };
  await build(false);
  let watcher = null;
  if (fs6.existsSync(resolvedContentDir)) {
    try {
      watcher = fs6.watch(resolvedContentDir, { recursive: true }, (_evt, filename) => {
        if (filename) {
          scheduleRebuild(String(filename));
        }
      });
    } catch {
    }
  }
  const server = http.createServer((req, res) => {
    let reqUrl = req.url || "/";
    reqUrl = reqUrl.split("?")[0].split("#")[0];
    if (liveReloadEnabled && reqUrl === LIVE_RELOAD_ENDPOINT) {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive"
      });
      res.write(": connected\n\n");
      sseClients.add(res);
      req.on("close", () => {
        sseClients.delete(res);
      });
      return;
    }
    let decodedPath = reqUrl;
    try {
      decodedPath = decodeURIComponent(reqUrl);
    } catch {
    }
    let lookupPath = decodedPath.startsWith("/") ? decodedPath.slice(1) : decodedPath;
    if (lookupPath === "" || lookupPath.endsWith("/")) {
      lookupPath += "index.html";
    }
    let file = virtualSiteFiles.get(lookupPath);
    if (!file && !path5.extname(lookupPath)) {
      file = virtualSiteFiles.get(`${lookupPath}.html`) || virtualSiteFiles.get(`${lookupPath}/index.html`);
    }
    if (!file) {
      const diskAssetPath = path5.resolve(resolvedContentDir, lookupPath);
      if ((diskAssetPath.startsWith(resolvedContentDir + path5.sep) || diskAssetPath === resolvedContentDir) && fs6.existsSync(diskAssetPath) && fs6.statSync(diskAssetPath).isFile()) {
        const ext = path5.extname(diskAssetPath).toLowerCase();
        const mime = MIME_TYPES[ext] || "application/octet-stream";
        const buffer = fs6.readFileSync(diskAssetPath);
        res.writeHead(200, { "Content-Type": mime, "Cache-Control": "no-cache" });
        res.end(buffer);
        return;
      }
    }
    if (file) {
      res.writeHead(200, {
        "Content-Type": file.mimeType,
        "Cache-Control": "no-cache"
      });
      if (typeof file.content === "string") {
        const isHtml = file.mimeType.includes("text/html");
        res.end(liveReloadEnabled && isHtml ? injectLiveReload(file.content) : file.content);
      } else {
        res.end(Buffer.from(file.content));
      }
    } else {
      const generated404 = virtualSiteFiles.get("404.html");
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
      if (generated404 && typeof generated404.content === "string") {
        res.end(liveReloadEnabled ? injectLiveReload(generated404.content) : generated404.content);
      } else {
        const safeUrl = escapeHtmlBasic(req.url || "/");
        res.end(`<!DOCTYPE html>
<html>
<head><title>404 Not Found</title><style>body{font-family:sans-serif;padding:3rem;text-align:center;color:#333;}</style></head>
<body>
  <h1>404 - Page Not Found</h1>
  <p>The requested path <code>${safeUrl}</code> was not found.</p>
  <p><a href="/">Return to Home</a></p>
</body>
</html>`);
      }
    }
  });
  server.on("close", () => {
    if (watchTimer) clearTimeout(watchTimer);
    if (watcher) {
      try {
        watcher.close();
      } catch {
      }
    }
    if (themeWatcher) {
      try {
        themeWatcher.close();
      } catch {
      }
    }
    for (const client of sseClients) {
      try {
        client.end();
      } catch {
      }
    }
    sseClients.clear();
  });
  return new Promise((resolve) => {
    server.listen(port, host, () => {
      const addr = server.address();
      const boundPort = typeof addr === "object" && addr ? addr.port : port;
      console.log(`
\x1B[36m\u26A1 VoluDoc Dev Server running at:\x1B[0m \x1B[1m\x1B[32mhttp://${host === "0.0.0.0" ? "localhost" : host}:${boundPort}/\x1B[0m`);
      console.log(`\x1B[90m\u{1F4C1} Serving content from:\x1B[0m ${resolvedContentDir}`);
      if (watchedThemeDir) {
        console.log(`\x1B[90m\u{1F3A8} Watching theme folder:\x1B[0m ${watchedThemeDir}`);
      }
      console.log(`\x1B[90m\u{1F440} Live watching for edits (browser auto-reload enabled)...\x1B[0m
`);
      resolve(server);
    });
  });
}

// src/cli/init.ts
import fs7 from "node:fs";
import path6 from "node:path";
function writeFileEnsureDir(filePath, content) {
  fs7.mkdirSync(path6.dirname(filePath), { recursive: true });
  fs7.writeFileSync(filePath, content, "utf-8");
}
function initLandingTemplate(resolvedDir, siteTitle) {
  writeFileEnsureDir(
    path6.join(resolvedDir, "config.yaml"),
    `title: "${siteTitle}"
description: "A fast, static product landing page powered by VoluDoc."
theme: "@volulabs/voludoc-themes/landing"
cleanUrls: false

navigation:
  - source: blog.md
    title: Blog
  - source: newsletter.md
    title: Newsletter
  - source: contact.md
    title: Contact

themeConfig:
  cta:
    label: Get Started
    href: contact.html
  footerNote: Built with VoluDoc
  footerLinks:
    - label: Blog
      href: blog.html
    - label: Newsletter
      href: newsletter.html
    - label: Contact
      href: contact.html
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "index.md"),
    `---
title: ${siteTitle}
description: A content-first landing page built from plain Markdown.
hero:
  eyebrow: Built with VoluDoc
  headline: Focus on your message. Ship a fast static site.
  highlight: Plain Markdown files, plug-and-play themes, zero server maintenance.
  lead: Edit this index.md frontmatter to update your headline, benefits, steps, newsletter form, and founder story.
  card:
    title: Start in minutes
    text: Launch a clean landing page, blog, and contact form with zero framework boilerplate.
    primaryLabel: Contact us
    primaryHref: contact.html
    secondaryLabel: Read the blog
    secondaryHref: blog.html
    note: 100% static HTML \xB7 Deploy anywhere
features:
  title: Why teams choose ${siteTitle}
  subtitle: Keep everything simple, fast, and maintainable in version-controlled Markdown.
  items:
    - title: Plain Markdown workflow
      text: Write pages and articles in any editor without fighting build configs.
    - title: Design-token theming
      text: Customize colors, typography, and spacing directly from config.yaml.
    - title: Static forms included
      text: Collect newsletter signups and inquiries via Formspree, Web3Forms, Netlify Forms, or mailto.
steps:
  title: How it works
  items:
    - title: Write your content
      text: Edit index.md, add posts under posts/, and configure navigation in config.yaml.
    - title: Preview locally
      text: Run npx voludoc serve . for instant live reload as you type.
    - title: Deploy anywhere
      text: Run npx voludoc export . and host on GitHub Pages, Cloudflare Pages, Netlify, or Vercel.
ctaBand:
  title: Stay updated
  text: Occasional updates when new releases ship. No spam.
  form:
    provider: mailto
    email: hello@example.com
    emailPlaceholder: you@example.com
    buttonLabel: Subscribe
    successMessage: "Thanks for subscribing! Connect Formspree, Buttondown, or Netlify Forms in index.md for live list delivery."
  note: Zero spam \xB7 Unsubscribe anytime
about:
  role: About
  title: Built for clarity and speed
  initials: VD
  paragraphs:
    - "${siteTitle} is powered by VoluDoc so your team spends time writing instead of maintaining frontend glue."
showLatestPosts: true
latestPostsTitle: Latest updates
---
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "blog.md"),
    `---
layout: blog
title: Blog
description: News, tutorials, and product notes from ${siteTitle}.
---
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "newsletter.md"),
    `---
layout: newsletter
title: Newsletter
description: Subscribe for product releases and practical guides.
newsletterForm:
  provider: mailto
  email: hello@example.com
  emailPlaceholder: you@example.com
  buttonLabel: Subscribe
  note: Zero spam \xB7 Unsubscribe anytime
---

Point \`newsletterForm.action\` in this file to Buttondown, Kit, Beehiiv, Formspree, or set \`provider: netlify\` for direct form handling.
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "contact.md"),
    `---
layout: contact
title: Contact
description: Have a question or want to work together? Send us a note.
form:
  title: Send a message
  provider: mailto
  email: hello@example.com
  showSubject: true
  buttonLabel: Send message
  note: We usually reply within one business day.
---

Replace \`provider: mailto\` with Formspree, Web3Forms, or Netlify Forms to receive submissions directly without a backend server.
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "posts", "welcome.md"),
    `---
kind: post
title: Welcome to ${siteTitle}
description: Your new static landing page and blog are ready to edit.
publishedAt: ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}
author: ${siteTitle}
tags: [announcement, launch]
---

# Welcome to ${siteTitle}

Your VoluDoc landing page and blog are ready! Add more Markdown posts inside \`posts/\` and VoluDoc will automatically update your blog index, RSS feed, tag pages, and sitemap.
`
  );
}
function initMagazineTemplate(resolvedDir, siteTitle) {
  writeFileEnsureDir(
    path6.join(resolvedDir, "config.yaml"),
    `title: "${siteTitle}"
description: "Essays, engineering notes, and long-form stories."
theme: "@volulabs/voludoc-themes/magazine"

navigation:
  - source: index.md
    title: Home
  - source: about.md
    title: About

themeConfig:
  kicker: Editorial
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "index.md"),
    `---
title: ${siteTitle}
description: Independent writing on software, craft, and ideas.
---
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "about.md"),
    `---
title: About ${siteTitle}
description: About this publication.
---

# About ${siteTitle}

This publication is authored in plain Markdown and published with **VoluDoc**.
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "posts", "first-story.md"),
    `---
kind: post
title: Welcome to ${siteTitle}
description: Introducing our new Markdown-first publication.
publishedAt: ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}
author: Editorial Team
categories: [Editorial]
tags: [welcome, publishing]
---

# Welcome to ${siteTitle}

Start writing stories under \`posts/\`. VoluDoc automatically highlights the latest featured article, builds your RSS feed, and generates tag archive pages.
`
  );
}
function initChangelogTemplate(resolvedDir, siteTitle) {
  writeFileEnsureDir(
    path6.join(resolvedDir, "config.yaml"),
    `title: "${siteTitle}"
description: "Product updates, improvements, and release notes."
theme: "@volulabs/voludoc-themes/changelog"
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "index.md"),
    `---
title: ${siteTitle}
description: Chronological release notes and product improvements.
---
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "releases", "v1-0-0.md"),
    `---
kind: post
title: Initial Release
description: Launching ${siteTitle} with core capabilities and documentation.
publishedAt: ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}
version: v1.0.0
badge: v1.0.0
tags: [release, launch]
---

# v1.0.0 \u2014 Initial Release

## Highlights

- Launched the initial version of **${siteTitle}**.
- Added automated static publishing with VoluDoc.
`
  );
}
function initProject(targetDir, options = {}) {
  const resolvedDir = path6.resolve(targetDir);
  const template = options.template || "docs";
  const siteTitle = options.title || "My Documentation Site";
  if (!fs7.existsSync(resolvedDir)) {
    fs7.mkdirSync(resolvedDir, { recursive: true });
  }
  fs7.mkdirSync(path6.join(resolvedDir, "assets"), { recursive: true });
  if (template === "landing") {
    initLandingTemplate(resolvedDir, siteTitle);
    return;
  }
  if (template === "magazine") {
    initMagazineTemplate(resolvedDir, siteTitle);
    return;
  }
  if (template === "changelog") {
    initChangelogTemplate(resolvedDir, siteTitle);
    return;
  }
  const theme = template === "api" ? "api-console" : template === "minimal" ? "minimal-stream" : template;
  const configContent = `title: "${siteTitle}"
description: "A content-first publishing tool that turns Markdown into beautiful websites."
theme: "${theme}"

# Auto-discovery and ordering
foldersFirst: true
autoDiscovery:
  enabled: true
  exclude:
    - "drafts/**"
    - "private/**"

# Link and asset integrity verification
links:
  validate: true
  onBrokenLink: "warn" # "warn" | "error" | "ignore"
  rewriteRelativeLinks: true

assets:
  validate: true

# Search Index configuration
search:
  enabled: true
  indexHeadings: true
  minHeadingDepth: 2
  maxHeadingDepth: 4

# Custom Navigation Hierarchy
navigation:
  - title: "Home"
    path: "index.md"
  - title: "Guides"
    children:
      - title: "Getting Started"
        path: "guides/getting-started.md"
      - title: "Configuration"
        path: "guides/configuration.md"
  - title: "GitHub Repository"
    href: "https://github.com"
`;
  fs7.writeFileSync(path6.join(resolvedDir, "config.yaml"), configContent, "utf-8");
  const indexContent = `---
title: Welcome to ${siteTitle}
description: Get started with your new documentation project.
order: 1
---

# Welcome to ${siteTitle}

This website is compiled with **VoluDoc** \u2014 *Just write.* A content-first publishing tool that turns Markdown into beautiful websites with link integrity verification, heading-level search indexing, and native Mermaid diagram support.

## Overview

\`\`\`mermaid
graph LR
  A[Write Markdown] --> B[Run voludoc build]
  B --> C[Instant Static Site]
\`\`\`

## Quick Start

1. Edit any \`.md\` file in this directory.
2. Run \`voludoc serve .\` to launch the live preview server.
3. Run \`voludoc export .\` to produce static HTML files ready for GitHub Pages or Vercel.

## Next Steps

- Check out the [Getting Started Guide](./guides/getting-started.md).
- Learn about [Configuration Options](./guides/configuration.md).
`;
  fs7.writeFileSync(path6.join(resolvedDir, "index.md"), indexContent, "utf-8");
  const guidesDir = path6.join(resolvedDir, "guides");
  if (!fs7.existsSync(guidesDir)) {
    fs7.mkdirSync(guidesDir, { recursive: true });
  }
  const gettingStartedContent = `---
title: Getting Started
description: How to install and work with your content.
order: 1
---

# Getting Started

Follow these simple steps to customize your site.

## Writing Content

Markdown files support standard CommonMark syntax plus extended features:

- **Frontmatter**: YAML frontmatter at the top of files for title, description, order, tags, and custom metadata.
- **Admonitions**: Callout blocks like \`:::tip\`, \`:::warning\`, \`:::note\`.
- **Code Tabs**: Group commands inside \`:::tabs\` blocks.
- **Math & Diagrams**: LaTeX math (\`$E = mc^2$\`) and Mermaid diagrams inside \`\`\`mermaid code fences.
- **Anchor Linking**: Linking to specific headings with real-time broken link diagnostics.

## Code Example

\`\`\`typescript
import { compileContent } from '@volulabs/voludoc';

const result = await compileContent({
  contentDir: './docs',
});

console.log(\`Compiled \${result.manifest.stats.totalPages} pages!\`);
\`\`\`
`;
  fs7.writeFileSync(path6.join(guidesDir, "getting-started.md"), gettingStartedContent, "utf-8");
  const configGuideContent = `---
title: Configuration Guide
description: Understanding the config.yaml options.
order: 2
---

# Configuration Guide

Your \`config.yaml\` file controls global site settings, navigation trees, themes, search indexes, and link validation.

## Available Themes

You can switch themes at any time by updating the \`theme\` field in \`config.yaml\`:

- \`docs\` \u2014 Clean, technical documentation theme with multi-level sidebar and Table of Contents.
- \`developer\` \u2014 High-contrast developer hub theme with split-pane layout and API callouts.
- \`hyperbook\` \u2014 Interactive book-style layout with reading progress and chapter navigation.
- \`api-console\` \u2014 Three-column API documentation theme with sticky parameter tables.
- \`workspace\` \u2014 Minimalist canvas documentation layout.
- \`minimal-stream\` \u2014 Streamlined single-column reading theme.
- \`portfolio\` \u2014 Modern project showcase theme with filterable collection cards.
- \`@volulabs/voludoc-themes/landing\` \u2014 Product & small-business landing page theme with static forms.
- \`@volulabs/voludoc-themes/magazine\` \u2014 Editorial blog & publication theme.
- \`@volulabs/voludoc-themes/changelog\` \u2014 Chronological product changelog theme.
`;
  fs7.writeFileSync(path6.join(guidesDir, "configuration.md"), configGuideContent, "utf-8");
}
function initThemeFolder(targetDir, options = {}) {
  const resolvedDir = path6.resolve(targetDir);
  const folderName = path6.basename(resolvedDir);
  const themeId = options.id || folderName.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "custom-theme";
  const themeName = options.name || themeId.split("-").map((part) => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
  const category = options.category || "docs";
  const author = options.author || "Your Name";
  writeFileEnsureDir(
    path6.join(resolvedDir, "theme.yaml"),
    `id: ${themeId}
name: ${themeName}
description: Custom Astro-style multi-file VoluDoc theme.
author: ${author}
version: 1.0.0
category: ${category}

tokens:
  bg: "#ffffff"
  surface: "#ffffff"
  surfaceSubtle: "#f6f8f7"
  text: "#0c1917"
  textSecondary: "#3b4a47"
  textMuted: "#63736f"
  border: "#e2e8e6"
  accent: "#0f766e"
  accentHover: "#115e59"
  accentSoft: "#eaf6f4"
  radius: "12px"
  contentWidth: "780px"
  dark:
    bg: "#090e0e"
    surface: "#101818"
    surfaceSubtle: "#131f1e"
    text: "#f2f7f6"
    textSecondary: "#c4d2cf"
    textMuted: "#8ba09c"
    border: "#1f2e2c"
    accent: "#2dd4bf"
    accentHover: "#5eead4"
    accentSoft: "#112e2b"
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "styles", "01-base.css"),
    `/* ${themeName} \u2014 Base Styles using standardized --volu-* design tokens */
body.vt-body {
  margin: 0;
  background: var(--volu-bg);
  color: var(--volu-text);
  font-family: var(--volu-font-sans);
  line-height: 1.65;
}
.vt-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: color-mix(in srgb, var(--volu-bg) 90%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--volu-border);
}
.vt-header-inner {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0.95rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
}
.vt-brand {
  font-weight: 800;
  font-size: 1.1rem;
  letter-spacing: -0.025em;
  color: var(--volu-text);
  text-decoration: none;
}
.vt-nav {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}
.vt-nav a {
  color: var(--volu-text-secondary);
  text-decoration: none;
  font-size: 0.92rem;
  font-weight: 500;
}
.vt-nav a:hover {
  color: var(--volu-accent);
}
.vt-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.vt-btn {
  border: 1px solid var(--volu-border);
  background: var(--volu-surface);
  color: var(--volu-text);
  border-radius: 8px;
  padding: 0.38rem 0.65rem;
  cursor: pointer;
  font-size: 0.85rem;
}
.vt-main {
  max-width: var(--volu-content-width, 780px);
  margin: 0 auto;
  padding: 3rem 1.5rem 4.5rem;
}
.vt-page-header {
  border-bottom: 1px solid var(--volu-border);
  padding-bottom: 1.5rem;
  margin-bottom: 2rem;
}
.vt-page-header h1 {
  margin: 0 0 0.6rem;
  font-size: clamp(1.9rem, 3.6vw, 2.7rem);
  letter-spacing: -0.03em;
  line-height: 1.15;
}
.vt-lead {
  margin: 0;
  color: var(--volu-text-secondary);
  font-size: 1.06rem;
}
.vt-footer {
  border-top: 1px solid var(--volu-border);
  padding: 2rem 1.5rem;
  color: var(--volu-text-muted);
  font-size: 0.86rem;
  text-align: center;
}
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "scripts", "main.js"),
    `/* ${themeName} \u2014 Optional theme client-side enhancements */
(function () {
  // Add progressive enhancement hooks here if needed.
})();
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "components", "Header.html"),
    `<header class="vt-header">
  <div class="vt-header-inner">
    <a class="vt-brand" href="{{homeHref}}">{{siteTitle}}</a>
    <nav class="vt-nav" aria-label="Primary Navigation">
      {{#each navItems}}
      <a href="{{href}}">{{title}}</a>
      {{/each}}
    </nav>
    <div class="vt-actions">
      <button type="button" class="vt-btn" data-search-trigger aria-label="Search">\u{1F50D}</button>
      {{{languagePicker}}}
      <button type="button" class="vt-btn" data-theme-toggle aria-label="Toggle theme">\u{1F313}</button>
    </div>
  </div>
</header>
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "components", "Footer.html"),
    `<footer class="vt-footer">
  <slot>&copy; {{year}} {{siteTitle}} &middot; Built with VoluDoc</slot>
</footer>
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "layouts", "default.html"),
    `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
  {{{head}}}
  <style>{{{styles}}}</style>
</head>
<body class="vt-body">
  <Header />
  <main class="vt-main">
    <header class="vt-page-header">
      <h1>{{title}}</h1>
      {{#if description}}<p class="vt-lead">{{description}}</p>{{/if}}
    </header>
    <article class="prose">{{{content}}}</article>
    {{{pagination}}}
  </main>
  <Footer />
  {{{searchModal}}}
  <script>{{{scripts}}}</script>
</body>
</html>
`
  );
  writeFileEnsureDir(
    path6.join(resolvedDir, "layouts", "home.html"),
    `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
  {{{head}}}
  <style>{{{styles}}}</style>
</head>
<body class="vt-body">
  <Header />
  <main class="vt-main">
    <header class="vt-page-header">
      <h1>{{title}}</h1>
      {{#if description}}<p class="vt-lead">{{description}}</p>{{/if}}
    </header>
    <article class="prose">{{{content}}}</article>
  </main>
  <Footer />
  {{{searchModal}}}
  <script>{{{scripts}}}</script>
</body>
</html>
`
  );
  return resolvedDir;
}

// src/cli/index.ts
var program = new Command();
program.name("voludoc").alias("volu").description("VoluDoc \u2014 Just write. A content-first publishing tool that turns Markdown into beautiful websites.").version("0.1.0");
program.command("init [targetDir]").description("Scaffold a new documentation, landing page, magazine, or changelog project").option(
  "-t, --template <template>",
  "Starter template (docs, landing, magazine, changelog, portfolio, developer, minimal, api)",
  "docs"
).option("--title <title>", "Site title", "My Documentation Site").action((targetDir = ".", options) => {
  try {
    const resolved = path7.resolve(targetDir);
    console.log(`\x1B[36m\u2728 Initializing new VoluDoc project in \x1B[1m${resolved}\x1B[0m...`);
    initProject(targetDir, {
      template: options.template,
      title: options.title
    });
    console.log(`\x1B[32m\u2714 Project successfully initialized!\x1B[0m`);
    console.log(`
Next steps:`);
    if (targetDir !== ".") {
      console.log(`  \x1B[36mcd ${targetDir}\x1B[0m`);
    }
    console.log(`  \x1B[36mnpx voludoc serve .\x1B[0m      (Start local preview server)`);
    console.log(`  \x1B[36mnpx voludoc export .\x1B[0m     (Generate production static site)`);
    console.log(`  \x1B[36mnpx voludoc check .\x1B[0m      (Audit links and assets)
`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\x1B[31m\u2716 Initialization failed:\x1B[0m ${msg}`);
    process.exit(1);
  }
});
var themeCommand = program.command("theme").description("Manage and scaffold Astro-style folder themes");
themeCommand.command("init <targetDir>").description("Scaffold a new multi-file Astro-style theme folder (theme.yaml, layouts/, components/, styles/, scripts/)").option("--id <id>", "Theme identifier (defaults to folder name)").option("--name <name>", "Human-readable theme name").option("-c, --category <category>", "Theme category (docs, landing, blog, portfolio, minimal)", "docs").option("--author <author>", "Theme author name", "Your Name").action((targetDir, options) => {
  try {
    const createdDir = initThemeFolder(targetDir, {
      id: options.id,
      name: options.name,
      category: options.category,
      author: options.author
    });
    console.log(`\x1B[32m\u2714 Astro-style theme folder created at:\x1B[0m \x1B[1m${createdDir}\x1B[0m`);
    console.log(`
Preview your theme with live reload:`);
    console.log(`  \x1B[36mnpx voludoc serve ./content --theme ${targetDir}\x1B[0m
`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\x1B[31m\u2716 Theme scaffolding failed:\x1B[0m ${msg}`);
    process.exit(1);
  }
});
program.command("serve [contentDir]").alias("dev").description("Start a local live-reloading preview server for your Markdown content").option("-p, --port <number>", "Port to bind server to", (v) => parseInt(v, 10), 3e3).option("-h, --host <host>", "Host address to listen on", "0.0.0.0").option("-t, --theme <theme>", "Theme override (docs, portfolio, developer, hyperbook, minimal-stream, api-console, workspace; defaults to config.yaml theme or docs)").option("-c, --config <path>", "Path to YAML configuration file").option("--css <path>", "Path to custom CSS file").option("--base-url <url>", "Base path URL (e.g. /my-repo/)").action(async (contentDir = ".", options) => {
  try {
    await startDevServer(contentDir, {
      port: options.port,
      host: options.host,
      theme: options.theme,
      config: options.config,
      customCss: options.css,
      baseUrl: options.baseUrl
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\x1B[31m\u2716 Failed to start preview server:\x1B[0m ${msg}`);
    process.exit(1);
  }
});
program.command("build").description("Compile a Markdown content folder into a JSON manifest").argument("<contentDir>", "Directory path containing Markdown content files and optional config").option("-c, --config <path>", "Path to YAML configuration file").option("-o, --output <path>", "Output destination for JSON manifest", "./dist/content-manifest.json").option("--search-index <path>", "Output destination for standalone search index JSON").option("--no-search-index", "Disable search index generation").option("--format <format>", "Diagnostics format (terminal, json, github)", "terminal").option("--strict", "Fail build with non-zero exit code if warnings or errors are present", false).option("--stdout", "Print manifest JSON directly to stdout").option("-s, --silent", "Suppress info and success console logs", false).action(async (contentDir, options) => {
  try {
    const startTime = performance.now();
    const resolvedContentDir = path7.resolve(contentDir);
    if (!options.silent && !options.stdout) {
      console.log(`\x1B[36m\u2139\x1B[0m Compiling Markdown content in \x1B[1m${resolvedContentDir}\x1B[0m...`);
    }
    const result = await compileContent({
      contentDir: resolvedContentDir,
      configPath: options.config ? path7.resolve(options.config) : void 0,
      outputPath: options.stdout ? void 0 : options.output,
      searchIndexPath: options.searchIndex ? path7.resolve(options.searchIndex) : void 0,
      generateSearchIndex: options.searchIndex === false ? false : true
    });
    const elapsed = (performance.now() - startTime).toFixed(1);
    if (options.stdout) {
      process.stdout.write(JSON.stringify(result.manifest, null, 2) + "\n");
      return;
    }
    if (result.diagnostics.length > 0 && !options.silent) {
      if (options.format === "json") {
        console.log(formatDiagnosticsJson(result.diagnostics));
      } else if (options.format === "github") {
        console.log(formatDiagnosticsGitHub(result.diagnostics));
      } else {
        console.log("\n" + formatDiagnosticsTerminal(result.diagnostics) + "\n");
      }
    }
    if (!options.silent) {
      console.log(`\x1B[32m\u2714\x1B[0m Compilation succeeded in \x1B[1m${elapsed}ms\x1B[0m`);
      console.log(`  - \x1B[90mSite Title:\x1B[0m ${result.manifest.title}`);
      console.log(
        `  - \x1B[90mTotal Pages:\x1B[0m ${result.manifest.stats.totalPages} (${result.manifest.stats.hiddenPages} hidden)`
      );
      console.log(`  - \x1B[90mTotal Sections:\x1B[0m ${result.manifest.stats.totalSections}`);
      if (result.manifest.stats.totalAssets) {
        console.log(`  - \x1B[90mTotal Assets:\x1B[0m ${result.manifest.stats.totalAssets}`);
      }
      if (result.manifest.stats.searchRecords) {
        console.log(`  - \x1B[90mSearch Records:\x1B[0m ${result.manifest.stats.searchRecords}`);
      }
      if (result.configPath) {
        console.log(`  - \x1B[90mConfig Loaded:\x1B[0m ${result.configPath}`);
      }
      if (options.output) {
        console.log(`  - \x1B[90mManifest Written:\x1B[0m \x1B[32m${path7.resolve(options.output)}\x1B[0m`);
      }
      if (options.searchIndex) {
        console.log(`  - \x1B[90mSearch Index Written:\x1B[0m \x1B[32m${path7.resolve(options.searchIndex)}\x1B[0m`);
      }
    }
    if (options.strict && result.diagnostics.length > 0) {
      const summary = summarizeDiagnostics(result.diagnostics);
      console.error(
        `\x1B[31m\u2716 Strict mode failure: Found ${summary.errors} error(s) and ${summary.warnings} warning(s).\x1B[0m`
      );
      process.exit(1);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`\x1B[31m\u2716 Error during content compilation:\x1B[0m
${errorMessage}`);
    process.exit(1);
  }
});
program.command("check").description("Audit Markdown content files for broken links, missing assets, and quality defects").argument("[contentDir]", "Directory path containing Markdown content files", ".").option("-c, --config <path>", "Path to YAML configuration file").option("--format <format>", "Diagnostics format (terminal, json, github)", "terminal").option("--strict", "Exit with non-zero code if any warnings or errors are found", false).option("--fail-on-broken-links", "Exit with non-zero code if broken internal links or missing assets exist", true).option("--no-fail-on-broken-links", "Do not fail exit code on broken link warnings").action(async (contentDir, options) => {
  try {
    const resolvedContentDir = path7.resolve(contentDir);
    const result = await compileContent({
      contentDir: resolvedContentDir,
      configPath: options.config ? path7.resolve(options.config) : void 0
    });
    const summary = summarizeDiagnostics(result.diagnostics);
    const brokenLinkIssues = result.diagnostics.filter(
      (d) => d.rule === "broken-link" || d.rule === "broken-asset" || d.rule === "include-not-found" || d.rule === "include-cycle"
    );
    if (options.format === "json") {
      console.log(formatDiagnosticsJson(result.diagnostics));
    } else if (options.format === "github") {
      console.log(formatDiagnosticsGitHub(result.diagnostics));
    } else {
      if (result.diagnostics.length > 0) {
        console.log(formatDiagnosticsTerminal(result.diagnostics));
      }
      const pages = result.manifest.stats.totalPages + result.manifest.stats.totalPosts;
      const assets = result.manifest.stats.totalAssets || 0;
      const statusColor = summary.errors > 0 || options.failOnBrokenLinks && brokenLinkIssues.length > 0 ? "\x1B[31m\u2716" : summary.warnings > 0 ? "\x1B[33m\u26A0" : "\x1B[32m\u2714";
      console.log(
        `${statusColor}\x1B[0m Checked ${pages} document(s) and ${assets} asset(s): ${summary.errors} error(s), ${summary.warnings} warning(s), ${brokenLinkIssues.length} link/asset issue(s).`
      );
    }
    if (summary.errors > 0 || options.strict && summary.warnings > 0 || options.failOnBrokenLinks && brokenLinkIssues.length > 0) {
      process.exit(1);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`\x1B[31m\u2716 Validation failed:\x1B[0m
${errorMessage}`);
    process.exit(1);
  }
});
program.command("watch").description("Watch Markdown content directory and recompile incrementally on file changes").argument("<contentDir>", "Directory path containing Markdown content files").option("-c, --config <path>", "Path to YAML configuration file").option("-o, --output <path>", "Output destination for JSON manifest", "./dist/content-manifest.json").action(async (contentDir, options) => {
  const resolvedContentDir = path7.resolve(contentDir);
  console.log(`\x1B[36m\u{1F440} Watching for content changes in\x1B[0m \x1B[1m${resolvedContentDir}\x1B[0m...`);
  const recompile = async () => {
    const t0 = performance.now();
    try {
      const result = await compileContent({
        contentDir: resolvedContentDir,
        configPath: options.config ? path7.resolve(options.config) : void 0,
        outputPath: options.output
      });
      const elapsed = (performance.now() - t0).toFixed(1);
      console.log(`\x1B[32m\u2714 Recompiled\x1B[0m in ${elapsed}ms (${result.manifest.stats.totalPages} pages)`);
    } catch (err) {
      console.error(`\x1B[31m\u2716 Recompile failed:\x1B[0m`, err);
    }
  };
  await recompile();
  if (fs8.existsSync(resolvedContentDir)) {
    let timeout = null;
    fs8.watch(resolvedContentDir, { recursive: true }, (_event, filename) => {
      if (filename && (filename.endsWith(".md") || filename.endsWith(".json") || filename.endsWith(".yaml") || filename.endsWith(".yml"))) {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => {
          console.log(`\x1B[90m[change detected in ${filename}]\x1B[0m`);
          recompile();
        }, 100);
      }
    });
  }
});
program.command("export").alias("generate").alias("site").description("Generate a complete, ready-to-deploy static HTML website from Markdown content").argument("<contentDir>", "Directory path containing Markdown content files").option("-o, --output <path>", "Destination directory for generated static HTML site", "./public").option("-t, --theme <theme>", "Theme override (docs, portfolio, developer, hyperbook, minimal-stream, api-console, workspace; defaults to config.yaml theme or docs)").option("-c, --config <path>", "Path to YAML configuration file").option("--css <path>", "Path to custom CSS file to include and inject").option("--cname <domain>", "Custom domain to write to CNAME file").option("--base-url <url>", "Base path URL (e.g. /my-repo/)").option("--site-url <url>", "Full public origin URL for sitemap, RSS, and canonical links (e.g. https://docs.example.com)").option("--clean-urls", "Emit folder-style clean URLs (about/index.html -> /about/)").option("--github-workflow", "Also generate .github/workflows/deploy.yml for GitHub Pages", false).action(async (contentDir, options) => {
  try {
    const startTime = performance.now();
    console.log(`\x1B[36m\u{1F680} Generating static website${options.theme ? ` with "${options.theme}" theme` : ""}...\x1B[0m`);
    const siteResult = await exportStaticSiteCli(contentDir, {
      outputDir: options.output,
      theme: options.theme,
      config: options.config,
      customCss: options.css,
      cname: options.cname,
      baseUrl: options.baseUrl,
      siteUrl: options.siteUrl,
      cleanUrls: options.cleanUrls,
      generateGhWorkflow: options.githubWorkflow
    });
    const elapsed = (performance.now() - startTime).toFixed(1);
    console.log(`\x1B[32m\u2714 Static website successfully generated in ${elapsed}ms!\x1B[0m`);
    console.log(`  - Theme Used:    \x1B[36m${siteResult.stats.themeUsed}\x1B[0m`);
    console.log(`  - Output Folder: \x1B[32m${path7.resolve(options.output)}\x1B[0m`);
    if (options.githubWorkflow) {
      console.log(`  - Workflow Created: \x1B[32m.github/workflows/deploy.yml\x1B[0m`);
    }
    console.log(`
\x1B[90mReady to deploy to GitHub Pages, Netlify, Vercel, or Cloudflare Pages.\x1B[0m`);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`\x1B[31m\u2716 Export failed:\x1B[0m ${msg}`);
    process.exit(1);
  }
});
program.command("init-gh-pages").description("Create .github/workflows/deploy.yml configured for automated GitHub Pages publishing").option("-b, --branch <branch>", "Target git branch for automated deploys", "main").option("--cname <domain>", "Custom domain name").action((options) => {
  try {
    const workflowPath = path7.resolve(".github/workflows/deploy.yml");
    const workflowDir = path7.dirname(workflowPath);
    if (!fs8.existsSync(workflowDir)) {
      fs8.mkdirSync(workflowDir, { recursive: true });
    }
    const yaml = generateGitHubPagesWorkflow({
      branch: options.branch,
      customDomain: options.cname
    });
    fs8.writeFileSync(workflowPath, yaml, "utf-8");
    console.log(`\x1B[32m\u2714 GitHub Pages workflow created at:\x1B[0m \x1B[1m${workflowPath}\x1B[0m`);
    console.log(`
Push to \x1B[36m${options.branch}\x1B[0m branch to publish your site automatically!`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\x1B[31m\u2716 Failed to generate workflow:\x1B[0m ${msg}`);
    process.exit(1);
  }
});
program.command("deploy-init <provider>").description("Generate deployment config for github-pages, cloudflare, netlify, or vercel").option("--content-dir <dir>", "Markdown content directory", "./content").option("-o, --output <dir>", "Built static site directory", "./public").option("-b, --branch <branch>", "Git branch (GitHub Pages)", "main").option("--clean-urls", "Enable clean URLs in deploy config", false).option("--base-url <url>", "Optional base URL path (e.g. /my-repo/)").action((provider, options) => {
  try {
    const allowed = ["github-pages", "cloudflare", "netlify", "vercel"];
    if (!allowed.includes(provider)) {
      console.error(`\x1B[31m\u2716 Unknown provider "${provider}". Choose one of: ${allowed.join(", ")}\x1B[0m`);
      process.exit(1);
    }
    const preset = generateDeployPreset(provider, {
      contentDir: options.contentDir,
      outputDir: options.output,
      branch: options.branch,
      cleanUrls: options.cleanUrls,
      baseUrl: options.baseUrl
    });
    for (const file of preset.files) {
      const abs = path7.resolve(file.path);
      fs8.mkdirSync(path7.dirname(abs), { recursive: true });
      fs8.writeFileSync(abs, file.content, "utf-8");
      console.log(`\x1B[32m\u2714 Created\x1B[0m \x1B[1m${abs}\x1B[0m`);
    }
    console.log(`
\x1B[36m${preset.label} quick steps:\x1B[0m`);
    preset.quickSteps.forEach((step, idx) => console.log(`  ${idx + 1}. ${step}`));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\x1B[31m\u2716 Failed to generate deploy config:\x1B[0m ${msg}`);
    process.exit(1);
  }
});
program.parse(process.argv);
