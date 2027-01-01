/**
 * Custom Engine for Advanced User Customization in Content Repositories.
 * Supports:
 * 1. In-Repo Custom Layouts (layouts/*.html, .voludoc/layouts/*.html)
 * 2. In-Repo Reusable Custom Components & Slot Overrides (components/*.html, .voludoc/components/*.html, .voludoc/overrides/*.html)
 * 3. In-Repo Multi-Component Custom Themes (theme/ or .voludoc/theme/ with layouts/ and components/)
 * 4. Astro-style <Component prop="val">slot</Component>, <slot />, {{#if}}, and {{#each}} templates
 * 5. Built-in theme slot injection (Banner, BeforeContent, AfterContent, Footer)
 */

import YAML from 'yaml';
import type { AssetManifestItem, ContentManifest } from '../core/types.js';
import type { SiteTheme, ThemeRenderContext } from './types.js';
import {
  parseComponentAttributes,
  renderTemplate,
  type TemplateScope,
} from './template-engine.js';
import { buildTemplateScope, defineTheme, layoutPromotesLeadingH1 } from './theme-sdk.js';

/**
 * Extracts string content from an AssetManifestItem (handling string or Uint8Array)
 */
function getAssetText(asset: AssetManifestItem): string {
  if (!asset.rawContent) return '';
  if (typeof asset.rawContent === 'string') return asset.rawContent;
  return new TextDecoder().decode(asset.rawContent);
}

/**
 * Discovers custom layout templates from assets or directory structure.
 * Matches: layouts/*.html, .voludoc/layouts/*.html
 * (Excludes theme/layouts/*.html which belong to an in-repo theme itself.)
 */
export function discoverCustomLayouts(assets?: AssetManifestItem[]): Map<string, string> {
  const layouts = new Map<string, string>();
  if (!assets) return layouts;

  for (const asset of assets) {
    const rel = asset.relativePath.replace(/\\/g, '/');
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

/**
 * Discovers custom component templates & slot overrides from assets or directory structure.
 * Matches: components/*.html, .voludoc/components/*.html, .voludoc/overrides/*.html
 * (Excludes theme/components/*.html which belong to an in-repo theme itself.)
 */
export function discoverCustomComponents(assets?: AssetManifestItem[]): Map<string, string> {
  const components = new Map<string, string>();
  if (!assets) return components;

  for (const asset of assets) {
    const rel = asset.relativePath.replace(/\\/g, '/');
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

/**
 * Renders a single component invocation cleanly for Markdown expansion
 * (supports <slot />, named slots, {{#if}}, {{#each}}, and {{prop}}).
 */
function renderMarkdownComponent(
  template: string,
  attrs: Record<string, string>,
  innerContent: string,
  components: Map<string, string>
): string {
  // Wrap invocation through renderTemplate using a synthetic single-component call
  // so <slot />, named slots, {{#if}}, {{#each}}, and nested components all work identically.
  const scope: TemplateScope = {
    ...attrs,
    props: attrs,
    content: innerContent,
  };

  // Extract named slots and apply <slot> replacements before rendering
  const namedSlots = new Map<string, string>();
  const slotRegex = /<([a-zA-Z][a-zA-Z0-9-]*)([^>]*\bslot\s*=\s*["']([a-zA-Z0-9_-]+)["'][^>]*)>([\s\S]*?)<\/\1>/g;
  const defaultSlot = innerContent
    .replace(slotRegex, (_full, tag: string, slotAttrs: string, slotName: string, body: string) => {
      const key = slotName.toLowerCase();
      if (tag.toLowerCase() === 'template') {
        namedSlots.set(key, (namedSlots.get(key) || '') + body.trim());
      } else {
        const cleaned = slotAttrs.replace(/\s*\bslot\s*=\s*["'][a-zA-Z0-9_-]+["']/g, '');
        namedSlots.set(key, (namedSlots.get(key) || '') + `<${tag}${cleaned}>${body}</${tag}>`);
      }
      return '';
    })
    .trim();

  let hydrated = template;
  hydrated = hydrated.replace(
    /<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*>([\s\S]*?)<\/slot>/gi,
    (_m, name: string, fallback: string) => namedSlots.get(name.toLowerCase()) || fallback
  );
  hydrated = hydrated.replace(
    /<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*\/\s*>/gi,
    (_m, name: string) => namedSlots.get(name.toLowerCase()) || ''
  );
  hydrated = hydrated.replace(/<slot\s*>([\s\S]*?)<\/slot>/gi, (_m, fallback: string) =>
    defaultSlot !== '' ? defaultSlot : fallback
  );
  hydrated = hydrated.replace(/<slot\s*\/\s*>/gi, () => defaultSlot);

  scope.content = defaultSlot || attrs.content || '';

  return renderTemplate(hydrated, scope, {
    components,
    rawKeys: new Set(['content']),
  });
}

/**
 * Expands custom component shortcodes and Astro-style PascalCase tags in Markdown text before compilation:
 * 1. Astro-style PascalCase tags: <Hero title="Hi">slot content</Hero> or <Card title="Hi" />
 * 2. Block shortcode:             {{#component name="hero" prop="val"}}inner content{{/component}}
 * 3. Tag syntax:                  <component name="hero" prop="val">inner</component> or <component name="hero" />
 * 4. Partial syntax:              {{> hero prop="val" }}
 *
 * Protects fenced code blocks (``` / ~~~) so documentation examples of components are not expanded.
 */
export function expandCustomComponents(
  markdown: string,
  components: Map<string, string>
): string {
  if (!markdown || components.size === 0) return markdown;

  // Protect fenced code blocks so code examples showing component syntax stay literal
  const codeBlocks: string[] = [];
  let result = markdown.replace(/(^|\n)(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\2[ \t]*(?=\n|$)/g, (block) => {
    const idx = codeBlocks.length;
    codeBlocks.push(block);
    return `\x1aVCB${idx}\x1a`;
  });

  // 1. Block shortcode: {{#component name="hero" prop="val"}}inner content{{/component}}
  result = result.replace(
    /\{\{#component\s+name=["']([a-zA-Z0-9_-]+)["']([^}]*)\}\}([\s\S]*?)\{\{\/component\}\}/gi,
    (_match, name: string, attrStr: string, inner: string) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, inner.trim(), components);
    }
  );

  // 2. Tag block syntax: <component name="hero" prop="val">inner content</component>
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^>]*)>([\s\S]*?)<\/component>/gi,
    (_match, name: string, attrStr: string, inner: string) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, inner.trim(), components);
    }
  );

  // 3. Self-closing tag syntax: <component name="hero" prop="val" />
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^/>]*)\/>/gi,
    (_match, name: string, attrStr: string) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, '', components);
    }
  );

  // 4. Handlebars partial syntax: {{> componentName prop="val" ... }}
  result = result.replace(
    /\{\{>\s*([a-zA-Z0-9_-]+)([^}]*)\}\}/gi,
    (_match, name: string, attrStr: string) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, attrs.content || '', components);
    }
  );

  // 5. Astro-style PascalCase tags: <Card title="...">inner</Card> and <Card title="..." />
  result = result.replace(
    /<([A-Z][a-zA-Z0-9_-]*)([^>]*?)\/>/g,
    (_match, name: string, attrStr: string) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, '', components);
    }
  );

  result = result.replace(
    /<([A-Z][a-zA-Z0-9_-]*)(?=[\s>])([^>]*)>([\s\S]*?)<\/\1>/g,
    (_match, name: string, attrStr: string, inner: string) => {
      const template = components.get(name.toLowerCase());
      if (!template) return _match;
      const attrs = parseComponentAttributes(attrStr);
      return renderMarkdownComponent(template, attrs, inner.trim(), components);
    }
  );

  // Restore fenced code blocks
  if (codeBlocks.length > 0) {
    result = result.replace(/\x1aVCB(\d+)\x1a/g, (_m, idx) => codeBlocks[Number(idx)] ?? '');
  }

  return result;
}

/**
 * Renders a custom HTML layout template with full Astro-style component composition,
 * conditionals ({{#if}}), loops ({{#each}}), and context variables.
 */
export function renderCustomLayout(
  templateHtml: string,
  context: ThemeRenderContext,
  theme: SiteTheme,
  compiledCss: string,
  compiledJs: string
): string {
  const hasPosts = context.allPages.some((p) => !p.hidden && p.slug !== '404' && p.kind === 'post');
  const scope = buildTemplateScope(context, theme, compiledCss, compiledJs, {
    promoteLeadingH1: layoutPromotesLeadingH1(templateHtml, context, hasPosts),
  });
  return renderTemplate(templateHtml, scope, {
    components: context.components || {},
  });
}

/**
 * Applies optional Astro Starlight-style slot overrides to built-in themes when the user
 * supplies `Banner.html`, `BeforeContent.html`, `AfterContent.html`, or `Footer.html`
 * in `components/` or `.voludoc/overrides/`.
 */
export function applyBuiltInThemeSlotOverrides(
  html: string,
  context: ThemeRenderContext,
  theme: SiteTheme,
  compiledCss: string,
  compiledJs: string,
  customComponents: Map<string, string>
): string {
  if (!customComponents || customComponents.size === 0) return html;

  const hasBanner = customComponents.has('banner');
  const hasBeforeContent = customComponents.has('beforecontent');
  const hasAfterContent = customComponents.has('aftercontent');
  const hasFooter = customComponents.has('footer');

  if (!hasBanner && !hasBeforeContent && !hasAfterContent && !hasFooter) {
    return html;
  }

  const scope = buildTemplateScope(context, theme, compiledCss, compiledJs);
  const compObj = Object.fromEntries(customComponents);
  let out = html;

  if (hasBanner) {
    const bannerHtml = renderTemplate(customComponents.get('banner')!, scope, { components: compObj });
    out = out.replace(/(<body[^>]*>)/i, `$1\n<div class="voludoc-slot-banner">${bannerHtml}</div>`);
  }

  if (hasBeforeContent) {
    const beforeHtml = renderTemplate(customComponents.get('beforecontent')!, scope, { components: compObj });
    out = out.replace(/(<article\b[^>]*>)/i, `$1\n<div class="voludoc-slot-before-content">${beforeHtml}</div>`);
  }

  if (hasAfterContent) {
    const afterHtml = renderTemplate(customComponents.get('aftercontent')!, scope, { components: compObj });
    out = out.replace(/(<\/article>)/i, `<div class="voludoc-slot-after-content">${afterHtml}</div>\n$1`);
  }

  if (hasFooter) {
    const footerHtml = renderTemplate(customComponents.get('footer')!, scope, { components: compObj });
    out = out.replace(/(<\/body>)/i, `<div class="voludoc-slot-footer">${footerHtml}</div>\n$1`);
  }

  return out;
}

/**
 * Discovers and builds an in-repo custom theme from assets (e.g. theme/ or .voludoc/theme/),
 * supporting multi-layout (`theme/layouts/*.html`) and multi-component (`theme/components/*.html`) structure.
 */
export function discoverCustomTheme(manifest: ContentManifest): SiteTheme | null {
  if (!manifest.assets || manifest.assets.length === 0) return null;

  let themeYamlContent: string | null = null;
  let layoutHtmlContent: string | null = null;
  let styleCssContent: string | null = null;
  let scriptJsContent: string | null = null;
  const themeLayouts: Record<string, string> = {};
  const themeComponents: Record<string, string> = {};

  for (const asset of manifest.assets) {
    const rel = asset.relativePath.replace(/\\/g, '/');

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

  let themeConfig: Record<string, unknown> = {};
  if (themeYamlContent) {
    try {
      if (themeYamlContent.trim().startsWith('{')) {
        themeConfig = JSON.parse(themeYamlContent);
      } else {
        themeConfig = (YAML.parse(themeYamlContent) as Record<string, unknown>) || {};
      }
    } catch {
      // Fallback to empty config
    }
  }

  return defineTheme({
    id: String(themeConfig.id || 'repo-custom-theme'),
    name: String(themeConfig.name || 'Custom Repo Theme'),
    description: String(themeConfig.description || 'Custom theme loaded directly from repository'),
    author: typeof themeConfig.author === 'string' ? themeConfig.author : undefined,
    version: typeof themeConfig.version === 'string' ? themeConfig.version : undefined,
    category: (themeConfig.category as 'portfolio' | 'docs' | 'blog' | 'minimal') || 'docs',
    extends: typeof themeConfig.extends === 'string' ? themeConfig.extends : undefined,
    variables:
      themeConfig.variables && typeof themeConfig.variables === 'object'
        ? (themeConfig.variables as Record<string, string>)
        : undefined,
    styles: styleCssContent || undefined,
    scripts: scriptJsContent || undefined,
    layouts: Object.keys(themeLayouts).length > 0 ? themeLayouts : undefined,
    components: Object.keys(themeComponents).length > 0 ? themeComponents : undefined,
  });
}
