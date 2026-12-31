/**
 * Zero-dependency Astro-style Template & Component Composition Engine for VoluDoc.
 *
 * Supports:
 * - Nested conditionals:   {{#if expr}}...{{else}}...{{/if}}  (truthiness, !negation, ==, !=)
 * - Nested loops:          {{#each items}}...{{else}}...{{/each}}  (this, @index, @first, @last)
 * - Astro-style tags:      <Hero title="Hello">Slot body</Hero>, <Footer />
 * - Named & default slots: <slot />, <slot>fallback</slot>, <slot name="actions" />
 * - Classic shortcodes:    {{> name prop="val"}}, {{#component name="..."}}, <component name="..." />
 * - Raw & escaped values:  {{{ rawHtml }}} and {{ value }}
 */

import { escapeHtml } from './themes/base/html.js';

export type TemplateScope = Record<string, unknown>;

export interface TemplateRenderOptions {
  /** Component registry (lowercase name -> HTML template) */
  components?: Map<string, string> | Record<string, string>;
  /** Keys whose values are trusted pre-rendered HTML and should not be escaped in {{ key }} */
  rawKeys?: Set<string>;
  /** Maximum component nesting depth (guards against circular components) */
  maxDepth?: number;
}

export const DEFAULT_RAW_HTML_KEYS = new Set([
  'head',
  'styles',
  'css',
  'scripts',
  'js',
  'content',
  'body',
  'sidebar',
  'nav',
  'navigation',
  'toc',
  'breadcrumbs',
  'pagination',
  'searchmodal',
  'search_modal',
  'mobileheader',
  'mobile_header',
  'topbar',
  'standardtopbar',
  'navbackdrop',
  'nav_backdrop',
  'floatingexpandbutton',
  'floating_expand_button',
  'languagepicker',
  'langpicker',
]);

/**
 * Parses HTML/shortcode attributes: key="value", key='value', key=value, or boolean flags (compact).
 */
export function parseComponentAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (!attrString || !attrString.trim()) return attrs;

  const regex = /([a-zA-Z_][a-zA-Z0-9_-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(attrString)) !== null) {
    const key = match[1];
    if (match[2] !== undefined) {
      attrs[key] = match[2];
    } else if (match[3] !== undefined) {
      attrs[key] = match[3];
    } else if (match[4] !== undefined) {
      attrs[key] = match[4];
    } else {
      attrs[key] = 'true';
    }
  }
  return attrs;
}

/**
 * Normalizes component map into a lowercase-keyed Map.
 */
function normalizeComponentMap(
  components?: Map<string, string> | Record<string, string>
): Map<string, string> {
  const map = new Map<string, string>();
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

/**
 * Resolves a dot-delimited expression path against a stack of scopes (innermost first).
 */
export function resolvePath(expr: string, scopes: TemplateScope[]): unknown {
  const trimmed = expr.trim();
  if (!trimmed) return undefined;

  // Literal strings / numbers / booleans
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null' || trimmed === 'undefined') return undefined;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);

  const segments = trimmed.split('.');

  for (let s = scopes.length - 1; s >= 0; s--) {
    const scope = scopes[s];
    if (!scope || typeof scope !== 'object') continue;

    // Special case: `this` or `this.prop`
    if (segments[0] === 'this' && 'this' in scope) {
      let cur: unknown = scope.this;
      for (let i = 1; i < segments.length; i++) {
        if (cur == null || typeof cur !== 'object') {
          cur = undefined;
          break;
        }
        cur = (cur as Record<string, unknown>)[segments[i]];
      }
      if (cur !== undefined) return cur;
      continue;
    }

    // Direct lookup (case-insensitive fallback on first segment for backwards compatibility)
    let firstKey: string | undefined;
    if (segments[0] in scope) {
      firstKey = segments[0];
    } else {
      const lower = segments[0].toLowerCase();
      firstKey = Object.keys(scope).find((k) => k.toLowerCase() === lower);
    }

    if (firstKey !== undefined) {
      let cur: unknown = scope[firstKey];
      for (let i = 1; i < segments.length; i++) {
        if (cur == null) {
          cur = undefined;
          break;
        }
        if (segments[i] === 'length' && (Array.isArray(cur) || typeof cur === 'string')) {
          cur = cur.length;
        } else if (typeof cur === 'object') {
          const obj = cur as Record<string, unknown>;
          if (segments[i] in obj) {
            cur = obj[segments[i]];
          } else {
            const lowerSeg = segments[i].toLowerCase();
            const matched = Object.keys(obj).find((k) => k.toLowerCase() === lowerSeg);
            cur = matched !== undefined ? obj[matched] : undefined;
          }
        } else {
          cur = undefined;
          break;
        }
      }
      if (cur !== undefined) return cur;
    }
  }

  return undefined;
}

/**
 * Evaluates a boolean condition expression for {{#if ...}}:
 * Supports truthiness, !negation, ==, !=, &&, ||
 */
export function evaluateCondition(expr: string, scopes: TemplateScope[]): boolean {
  const trimmed = expr.trim();
  if (!trimmed) return false;

  // Logical OR
  if (trimmed.includes('||')) {
    return trimmed.split('||').some((part) => evaluateCondition(part, scopes));
  }
  // Logical AND
  if (trimmed.includes('&&')) {
    return trimmed.split('&&').every((part) => evaluateCondition(part, scopes));
  }

  // Equality / inequality
  const neqMatch = trimmed.match(/^(.+?)\s*!=\s*(.+)$/);
  if (neqMatch) {
    const left = resolvePath(neqMatch[1], scopes);
    const right = resolvePath(neqMatch[2], scopes);
    return String(left ?? '') !== String(right ?? '');
  }
  const eqMatch = trimmed.match(/^(.+?)\s*==\s*(.+)$/);
  if (eqMatch) {
    const left = resolvePath(eqMatch[1], scopes);
    const right = resolvePath(eqMatch[2], scopes);
    return String(left ?? '') === String(right ?? '');
  }

  // Negation
  if (trimmed.startsWith('!')) {
    return !evaluateCondition(trimmed.slice(1), scopes);
  }

  const val = resolvePath(trimmed, scopes);
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'string') return val.trim().length > 0 && val !== 'false';
  return Boolean(val);
}

/**
 * Finds the matching closing tag (`{{/if}}` or `{{/each}}`) and optional top-level `{{else}}`
 * for a block starting at `contentStart`.
 */
function findMatchingBlockEnd(
  template: string,
  blockType: 'if' | 'each',
  contentStart: number
): { elseIndex: number; elseEnd: number; closeIndex: number; closeEnd: number } | null {
  const tokenRegex = /\{\{#(if|each)\b[^}]*\}\}|\{\{\/(if|each)\}\}|\{\{else\}\}/g;
  tokenRegex.lastIndex = contentStart;

  const stack: Array<'if' | 'each'> = [blockType];
  let elseIndex = -1;
  let elseEnd = -1;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(template)) !== null) {
    const token = match[0];
    if (match[1]) {
      stack.push(match[1] as 'if' | 'each');
    } else if (token === '{{else}}') {
      if (stack.length === 1 && elseIndex === -1) {
        elseIndex = match.index;
        elseEnd = match.index + token.length;
      }
    } else if (match[2]) {
      const closeType = match[2] as 'if' | 'each';
      if (stack[stack.length - 1] === closeType) {
        stack.pop();
        if (stack.length === 0) {
          return {
            elseIndex,
            elseEnd,
            closeIndex: match.index,
            closeEnd: match.index + token.length,
          };
        }
      }
    }
  }

  return null;
}

/**
 * Extracts named slots (e.g. <div slot="actions">...</div> or <template slot="actions">...</template>)
 * and remaining default slot content from inner HTML passed to a component.
 */
function extractNamedSlots(innerHtml: string): { defaultSlot: string; namedSlots: Map<string, string> } {
  const namedSlots = new Map<string, string>();
  if (!innerHtml) return { defaultSlot: '', namedSlots };

  // Match <template slot="name">...</template> or <tag ... slot="name" ...>...</tag>
  const slotBlockRegex = /<([a-zA-Z][a-zA-Z0-9-]*)([^>]*\bslot\s*=\s*["']([a-zA-Z0-9_-]+)["'][^>]*)>([\s\S]*?)<\/\1>/g;
  const defaultSlot = innerHtml.replace(slotBlockRegex, (_full, tag: string, attrs: string, slotName: string, body: string) => {
    const key = slotName.toLowerCase();
    if (tag.toLowerCase() === 'template') {
      namedSlots.set(key, (namedSlots.get(key) || '') + body.trim());
    } else {
      const cleanedAttrs = attrs.replace(/\s*\bslot\s*=\s*["'][a-zA-Z0-9_-]+["']/g, '');
      namedSlots.set(key, (namedSlots.get(key) || '') + `<${tag}${cleanedAttrs}>${body}</${tag}>`);
    }
    return '';
  });

  return { defaultSlot: defaultSlot.trim(), namedSlots };
}

/**
 * Replaces <slot /> / <slot>fallback</slot> / <slot name="foo" /> inside a component template.
 */
function applySlots(
  componentTemplate: string,
  defaultSlot: string,
  namedSlots: Map<string, string>
): string {
  let out = componentTemplate;

  // 1. Named slots with fallback: <slot name="foo">fallback</slot>
  out = out.replace(
    /<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*>([\s\S]*?)<\/slot>/gi,
    (_m, name: string, fallback: string) => {
      const supplied = namedSlots.get(name.toLowerCase());
      return supplied !== undefined && supplied !== '' ? supplied : fallback;
    }
  );

  // 2. Self-closing named slots: <slot name="foo" />
  out = out.replace(/<slot\s+name=["']([a-zA-Z0-9_-]+)["'][^>]*\/\s*>/gi, (_m, name: string) => {
    return namedSlots.get(name.toLowerCase()) || '';
  });

  // 3. Default slot with fallback: <slot>fallback</slot>
  out = out.replace(/<slot\s*>([\s\S]*?)<\/slot>/gi, (_m, fallback: string) => {
    return defaultSlot !== '' ? defaultSlot : fallback;
  });

  // 4. Self-closing default slot: <slot />
  out = out.replace(/<slot\s*\/\s*>/gi, () => defaultSlot);

  return out;
}

/**
 * Finds the matching closing tag </TagName> for an Astro-style PascalCase component tag,
 * handling nested tags of the same name.
 */
function findMatchingComponentClose(
  input: string,
  tagName: string,
  contentStart: number
): { closeStart: number; closeEnd: number } | null {
  const openRe = new RegExp(`<${tagName}(?=[\\s/>])([^>]*)>`, 'g');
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
      const isSelfClosing = nextOpenMatch![1].trim().endsWith('/');
      if (!isSelfClosing) depth++;
      pos = nextOpen + nextOpenMatch![0].length;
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

/**
 * Expands Astro-style PascalCase tags (<Hero title="...">...</Hero>, <Footer />)
 * and classic VoluDoc component syntaxes when matching components exist in the registry.
 */
function expandComponentsInTemplate(
  input: string,
  scopes: TemplateScope[],
  components: Map<string, string>,
  rawKeys: Set<string>,
  depth: number,
  maxDepth: number
): string {
  if (!input || components.size === 0 || depth >= maxDepth) return input;

  const renderComponentInvocation = (
    name: string,
    rawAttrStr: string,
    rawInner: string
  ): string | null => {
    const template = components.get(name.toLowerCase());
    if (!template) return null;

    // Resolve any {{expr}} inside attribute values against the current scope
    const interpolatedAttrStr = interpolateVariables(rawAttrStr, scopes, rawKeys, false);
    const attrs = parseComponentAttributes(interpolatedAttrStr);

    // Render inner slot content first in caller's scope
    const renderedInner = rawInner
      ? renderTemplateInternal(rawInner, scopes, components, rawKeys, depth + 1, maxDepth)
      : '';
    const { defaultSlot, namedSlots } = extractNamedSlots(renderedInner);

    // Apply <slot> replacements, then render the component template with props + parent scope
    const withSlots = applySlots(template, defaultSlot, namedSlots);
    const componentScope: TemplateScope = {
      ...attrs,
      props: attrs,
      content: defaultSlot || attrs.content || '',
      slots: Object.fromEntries(namedSlots),
    };

    // Pass props + parent scopes so components can also access site/page/themeConfig/dict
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

  // 1. Block shortcode: {{#component name="hero" prop="val"}}...{{/component}}
  result = result.replace(
    /\{\{#component\s+name=["']([a-zA-Z0-9_-]+)["']([^}]*)\}\}([\s\S]*?)\{\{\/component\}\}/gi,
    (match, name: string, attrStr: string, inner: string) => {
      return renderComponentInvocation(name, attrStr, inner) ?? match;
    }
  );

  // 2. Classic <component name="hero" prop="val">...</component>
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^>]*)>([\s\S]*?)<\/component>/gi,
    (match, name: string, attrStr: string, inner: string) => {
      return renderComponentInvocation(name, attrStr, inner) ?? match;
    }
  );

  // 3. Classic self-closing <component name="card" prop="val" />
  result = result.replace(
    /<component\s+name=["']([a-zA-Z0-9_-]+)["']([^/>]*)\/>/gi,
    (match, name: string, attrStr: string) => {
      return renderComponentInvocation(name, attrStr, '') ?? match;
    }
  );

  // 4. Partial syntax: {{> Header title="..." }}
  result = result.replace(
    /\{\{>\s*([a-zA-Z0-9_-]+)([^}]*)\}\}/gi,
    (match, name: string, attrStr: string) => {
      return renderComponentInvocation(name, attrStr, '') ?? match;
    }
  );

  // 5. Astro-style PascalCase component tags: <Hero title="...">...</Hero> and <Footer />
  // Only PascalCase tags starting with an uppercase letter (A-Z) are treated as components
  // so standard lowercase HTML tags (<div>, <header>, <footer>) are never touched.
  const pascalTagRegex = /<([A-Z][a-zA-Z0-9_-]*)(?=[\s/>])([^>]*)>/g;
  let output = '';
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

    const isSelfClosing = rawAttrWithSlash.trim().endsWith('/');
    if (isSelfClosing) {
      const cleanAttrs = rawAttrWithSlash.trim().replace(/\/$/, '');
      const rendered = renderComponentInvocation(tagName, cleanAttrs, '');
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

/**
 * Processes {{#if ...}} and {{#each ...}} control blocks recursively.
 */
function processControlBlocks(
  template: string,
  scopes: TemplateScope[],
  components: Map<string, string>,
  rawKeys: Set<string>,
  depth: number,
  maxDepth: number
): string {
  let out = '';
  let cursor = 0;
  const blockStartRegex = /\{\{#(if|each)\s+([^}]+)\}\}/g;

  while (cursor < template.length) {
    blockStartRegex.lastIndex = cursor;
    const match = blockStartRegex.exec(template);
    if (!match) {
      out += template.slice(cursor);
      break;
    }

    const blockType = match[1] as 'if' | 'each';
    const expr = match[2].trim();
    const blockStart = match.index;
    const contentStart = blockStart + match[0].length;

    const endInfo = findMatchingBlockEnd(template, blockType, contentStart);
    if (!endInfo) {
      // Malformed/unclosed block: preserve literally
      out += template.slice(cursor, contentStart);
      cursor = contentStart;
      continue;
    }

    out += template.slice(cursor, blockStart);

    const primaryBody =
      endInfo.elseIndex !== -1
        ? template.slice(contentStart, endInfo.elseIndex)
        : template.slice(contentStart, endInfo.closeIndex);
    const elseBody =
      endInfo.elseIndex !== -1
        ? template.slice(endInfo.elseEnd, endInfo.closeIndex)
        : '';

    if (blockType === 'if') {
      const truthy = evaluateCondition(expr, scopes);
      const branch = truthy ? primaryBody : elseBody;
      out += renderTemplateInternal(branch, scopes, components, rawKeys, depth, maxDepth);
    } else {
      const listVal = resolvePath(expr, scopes);
      if (Array.isArray(listVal) && listVal.length > 0) {
        const len = listVal.length;
        for (let i = 0; i < len; i++) {
          const item = listVal[i];
          const itemScope: TemplateScope = {
            ...(item && typeof item === 'object' && !Array.isArray(item)
              ? (item as Record<string, unknown>)
              : {}),
            this: item,
            item,
            '@index': i,
            '@number': i + 1,
            '@first': i === 0,
            '@last': i === len - 1,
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

/**
 * Interpolates {{{ raw }}} and {{ expr }} placeholders.
 */
function interpolateVariables(
  input: string,
  scopes: TemplateScope[],
  rawKeys: Set<string>,
  escapeByDefault = true
): string {
  // 1. Triple-brace unescaped raw HTML: {{{ expr }}}
  let out = input.replace(/\{\{\{\s*([^{}]+?)\s*\}\}\}/g, (_match, expr: string) => {
    const val = resolvePath(expr, scopes);
    return val === undefined || val === null ? '' : String(val);
  });

  // 2. Double-brace interpolation: {{ expr }} (skip block/partial directives)
  out = out.replace(/\{\{\s*([a-zA-Z0-9_@.-]+)\s*\}\}/g, (_match, expr: string) => {
    const val = resolvePath(expr, scopes);
    if (val === undefined || val === null) return '';
    const str = String(val);
    if (!escapeByDefault || rawKeys.has(expr.toLowerCase())) {
      return str;
    }
    return escapeHtml(str);
  });

  return out;
}

function renderTemplateInternal(
  template: string,
  scopes: TemplateScope[],
  components: Map<string, string>,
  rawKeys: Set<string>,
  depth: number,
  maxDepth: number
): string {
  if (!template) return '';

  // 1. Evaluate control blocks ({{#if}}, {{#each}}) first so loops/conditions can emit components
  let out = processControlBlocks(template, scopes, components, rawKeys, depth, maxDepth);

  // 2. Expand Astro-style PascalCase components & shortcodes
  out = expandComponentsInTemplate(out, scopes, components, rawKeys, depth, maxDepth);

  // 3. Interpolate {{{ raw }}} and {{ escaped }} variables
  out = interpolateVariables(out, scopes, rawKeys, true);

  return out;
}

/**
 * Renders a VoluDoc HTML template with Astro-style components, slots, conditionals, loops, and interpolation.
 */
export function renderTemplate(
  template: string,
  scope: TemplateScope,
  options: TemplateRenderOptions = {}
): string {
  const components = normalizeComponentMap(options.components);
  const rawKeys = options.rawKeys || DEFAULT_RAW_HTML_KEYS;
  const maxDepth = options.maxDepth ?? 12;
  return renderTemplateInternal(template, [scope], components, rawKeys, 0, maxDepth);
}
