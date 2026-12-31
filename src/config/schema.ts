import { z } from 'zod';
import type { AutoDiscoveryConfig, NavigationConfigItem, SiteConfig } from '../core/types.js';

export const CollectionFilterSchema = z
  .object({
    kind: z.enum(['page', 'post', 'collection']).optional(),
    categories: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    publishedAfter: z.string().optional(),
    publishedBefore: z.string().optional(),
  })
  .passthrough();

export const CollectionSortSchema = z
  .object({
    field: z.enum(['publishedAt', 'title', 'order']),
    direction: z.enum(['asc', 'desc']).optional(),
  })
  .passthrough();

export const CollectionQuerySchema = z
  .object({
    filter: CollectionFilterSchema.optional(),
    sort: CollectionSortSchema.optional(),
    limit: z.number().positive().optional(),
    pageSize: z.number().positive().optional(),
  })
  .passthrough();

export const AutoDiscoverySchema: z.ZodType<AutoDiscoveryConfig> = z
  .object({
    enabled: z.boolean().default(true),
    exclude: z.array(z.string()).optional(),
  })
  .passthrough();

/**
 * Zod schema for individual navigation config item.
 * Supports:
 * 1. Source-backed items (source: string)
 * 2. Virtual navigation groups (title: string, children: [...])
 * 3. Dynamic collection queries (query: { filter: ... } or collection: { filter: ... })
 */
export const NavigationConfigItemSchema: z.ZodType<NavigationConfigItem> = z.lazy(() =>
  z
    .object({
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
      children: z.array(NavigationConfigItemSchema).optional(),
    })
    .refine(
      (item) =>
        (item.source && item.source.trim() !== '') ||
        (item.title && item.title.trim() !== '') ||
        item.query !== undefined ||
        item.collection !== undefined,
      {
        message: 'Navigation item must have a "source", "title" (virtual group), or "query"/"collection" definition.',
      }
    )
    .passthrough()
);

/**
 * Zod schema for full site configuration file.
 */
export const SiteConfigSchema: z.ZodType<SiteConfig> = z
  .object({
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
    ordering: z
      .object({
        foldersFirst: z.boolean().default(true),
        autoDiscovery: AutoDiscoverySchema.optional(),
      })
      .optional(),
    links: z
      .object({
        validate: z.boolean().default(true),
        onBrokenLink: z.enum(['warn', 'error', 'ignore']).default('warn'),
        rewriteRelativeLinks: z.boolean().default(false),
      })
      .optional(),
    search: z
      .object({
        enabled: z.boolean().optional(),
        indexHeadings: z.boolean().optional(),
        minHeadingDepth: z.number().optional(),
        maxHeadingDepth: z.number().optional(),
        maxSnippetLength: z.number().optional(),
      })
      .optional(),
  })
  .passthrough();

