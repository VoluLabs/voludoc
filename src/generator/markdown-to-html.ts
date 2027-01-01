/**
 * Comprehensive, zero-dependency Markdown to HTML parser for static site generation.
 * Full CommonMark + GitHub Flavored Markdown (GFM) + Raw HTML support:
 * - Full Raw HTML Inline (<span style="...">, <kbd>, <mark>, <a>, <img ...>, <font>, <abbr>, <ruby>, <sub>, <sup>, etc.)
 * - Full Raw HTML Blocks (<details><summary>, <div>, <section>, <iframe>, <figure>, <video>, <audio>, <table>, etc.)
 * - Raw HTML comments (<!-- ... -->)
 * - Preserved standard & numeric HTML entities (&copy;, &mdash;, &trade;, &#9733;, &#x2605;, etc.)
 * - GFM Tables with alignments (:---, :---:, ---:), pipe escaping (\|), and rich inline HTML
 * - Fenced code blocks with language classes (``` and ~~~) & live Mermaid diagrams
 * - Task lists with checkboxes (- [ ], - [x], - [X])
 * - Multi-level nested lists (unordered and ordered with custom start numbers)
 * - Callouts / Admonitions (:::tip, :::warning, :::danger, :::note, :::info, :::caution, :::success) with custom titles
 * - Blockquotes with multi-line, multi-paragraph, and nested quote support (> and >>)
 * - ATX Headings (# to ######) with automated slug IDs and custom ID anchors ({#custom-id})
 * - Setext Headings (=== for H1, --- for H2)
 * - Inline formatting: Bold (**), Italic (*), Strikethrough (~~), Highlights (==), Underline (++), Subscript (~), Superscript (^)
 * - Reference-style links & images ([text][id], ![alt][id], and [id]: url "title")
 * - Footnotes ([^1] and [^1]: definition)
 * - Definition Lists (Term \n : Definition)
 * - Autolinks (<https://...>, <email@example.com>)
 * - Hard line breaks (two trailing spaces or trailing backslash)
 */

import { highlightCode } from './syntax-highlight.js';

export interface LinkReference {
  url: string;
  title?: string;
}

/**
 * Escapes characters for HTML text nodes, while preserving deliberately allowed tags
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Checks whether a Markdown document contains KaTeX display (`$$...$$`) or inline (`$...$`) math,
 * ignoring fenced code blocks and inline code spans so KaTeX assets are lazy-loaded only when needed.
 */
export function hasMathSyntax(markdown: string): boolean {
  if (!markdown || !markdown.includes('$')) return false;
  // Strip fenced code blocks and inline code spans
  const stripped = markdown
    .replace(/(^|\n)(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\2[ \t]*(?=\n|$)/g, '\n')
    .replace(/(`+)[\s\S]*?\1/g, '');
  if (/\$\$[\s\S]+?\$\$/.test(stripped)) return true;
  // Inline math: $...$ where opening $ is not followed by space and closing $ is not preceded by space or followed by digit
  return /(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s|\\)\$(?!\d)/.test(stripped);
}

/**
 * Parses a fenced code block info string like `bash [npm]` or `ts title="Client"` into language + label.
 */
function parseCodeFenceInfo(info: string): { lang: string; label: string } {
  const trimmed = info.trim();
  if (!trimmed) return { lang: '', label: '' };

  let label = '';
  let rest = trimmed;

  const bracketMatch = rest.match(/\[([^\]]+)\]/);
  if (bracketMatch) {
    label = bracketMatch[1].trim();
    rest = rest.replace(bracketMatch[0], '').trim();
  } else {
    const titleMatch = rest.match(/title=(?:"([^"]+)"|'([^']+)'|([^\s]+))/i);
    if (titleMatch) {
      label = (titleMatch[1] || titleMatch[2] || titleMatch[3] || '').trim();
      rest = rest.replace(titleMatch[0], '').trim();
    }
  }

  const [lang] = rest.split(/\s+/);
  return {
    lang: lang ? lang.toLowerCase() : '',
    label,
  };
}

/**
 * Renders a `:::tabs` / `:::code-group` container of labeled fenced code blocks into accessible HTML tabs.
 */
function renderCodeTabsBlock(rawLines: string[], groupIndex: number): string {
  const tabs: Array<{ label: string; lang: string; code: string }> = [];
  let inFence = false;
  let fenceChar = '`';
  let currentLang = '';
  let currentLabel = '';
  let buf: string[] = [];

  for (const line of rawLines) {
    const fenceMatch = line.trim().match(/^(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      if (inFence && fenceMatch[1][0] === fenceChar) {
        tabs.push({
          label: currentLabel || currentLang || `Tab ${tabs.length + 1}`,
          lang: currentLang,
          code: buf.join('\n'),
        });
        inFence = false;
        buf = [];
        currentLang = '';
        currentLabel = '';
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
    return renderMarkdownToHtml(rawLines.join('\n'));
  }

  const buttons = tabs
    .map((tab, idx) => {
      const isActive = idx === 0;
      const tabId = `voludoc-tab-${groupIndex}-${idx}`;
      const panelId = `voludoc-panel-${groupIndex}-${idx}`;
      return `    <button type="button" id="${tabId}" class="voludoc-code-tab${isActive ? ' active' : ''}" role="tab" aria-selected="${isActive ? 'true' : 'false'}" aria-controls="${panelId}" data-tab-index="${idx}" data-tab-label="${escapeHtml(tab.label.toLowerCase())}">${escapeHtml(tab.label)}</button>`;
    })
    .join('\n');

  const panels = tabs
    .map((tab, idx) => {
      const isActive = idx === 0;
      const tabId = `voludoc-tab-${groupIndex}-${idx}`;
      const panelId = `voludoc-panel-${groupIndex}-${idx}`;
      const highlighted = tab.lang ? highlightCode(tab.code, tab.lang) : escapeHtml(tab.code);
      const langClass = tab.lang ? ` class="language-${escapeHtml(tab.lang)}"` : '';
      return `    <div id="${panelId}" class="voludoc-code-tab-panel${isActive ? ' active' : ''}" role="tabpanel" aria-labelledby="${tabId}" data-tab-index="${idx}"${isActive ? '' : ' hidden'}>\n      <pre><code${langClass}>${highlighted}</code></pre>\n    </div>`;
    })
    .join('\n');

  return `<div class="voludoc-code-tabs" data-code-tabs>\n  <div class="voludoc-code-tabs-bar" role="tablist">\n${buttons}\n  </div>\n  <div class="voludoc-code-tab-panels">\n${panels}\n  </div>\n</div>`;
}

type ColumnAlign = 'left' | 'center' | 'right' | null;

/**
 * Splits a table row into cells, handling escaped pipes (\|)
 */
function splitTableRow(row: string): string[] {
  let trimmed = row.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1);

  const cells: string[] = [];
  let current = '';
  let escaped = false;

  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    if (char === '\\' && !escaped) {
      escaped = true;
      current += char;
      continue;
    }
    if (char === '|' && !escaped) {
      cells.push(current.trim().replace(/\\\|/g, '|'));
      current = '';
    } else {
      current += char;
    }
    escaped = false;
  }
  cells.push(current.trim().replace(/\\\|/g, '|'));
  return cells;
}

/**
 * Checks whether a line matches GFM table delimiter syntax (e.g. |:---|:---:|---:|)
 */
function isTableDelimiterRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('-') || !trimmed.includes('|')) return false;
  const cells = splitTableRow(trimmed);
  if (cells.length === 0) return false;
  return cells.every((cell) => /^\s*:?-{1,}:?\s*$/.test(cell));
}

/**
 * Parses alignment (:---, :---:, ---:) for each table column
 */
function parseColumnAlignments(delimiterLine: string): ColumnAlign[] {
  const cells = splitTableRow(delimiterLine);
  return cells.map((cell) => {
    const trimmed = cell.trim();
    const startsWithColon = trimmed.startsWith(':');
    const endsWithColon = trimmed.endsWith(':');
    if (startsWithColon && endsWithColon) return 'center';
    if (endsWithColon) return 'right';
    if (startsWithColon) return 'left';
    return null;
  });
}

/**
 * Renders parsed table rows into HTML with responsive table-container wrapper
 */
function renderTable(
  headerLine: string,
  delimiterLine: string,
  bodyLines: string[],
  linkDefs?: Map<string, LinkReference>
): string {
  const alignments = parseColumnAlignments(delimiterLine);
  const headerCells = splitTableRow(headerLine);

  let html = '<div class="table-container">\n<table>\n<thead>\n<tr>\n';
  for (let i = 0; i < headerCells.length; i++) {
    const align = alignments[i];
    const alignAttr = align ? ` style="text-align: ${align}"` : '';
    html += `  <th${alignAttr}>${renderInline(headerCells[i], linkDefs)}</th>\n`;
  }
  html += '</tr>\n</thead>\n';

  if (bodyLines.length > 0) {
    html += '<tbody>\n';
    for (const bodyLine of bodyLines) {
      const cells = splitTableRow(bodyLine);
      html += '<tr>\n';
      for (let i = 0; i < headerCells.length; i++) {
        const cellText = cells[i] !== undefined ? cells[i] : '';
        const align = alignments[i];
        const alignAttr = align ? ` style="text-align: ${align}"` : '';
        html += `  <td${alignAttr}>${renderInline(cellText, linkDefs)}</td>\n`;
      }
      html += '</tr>\n';
    }
    html += '</tbody>\n';
  }

  html += '</table>\n</div>';
  return html;
}

interface ListStackItem {
  type: 'ul' | 'ol';
  indent: number;
}

/**
 * Regex identifying block-level HTML tags that should NOT be wrapped in <p> tags
 */
const BLOCK_HTML_OPEN_OR_CLOSE_REGEX = /^\s*<\/?(address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|summary|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|picture|pre|section|source|style|table|tbody|td|tfoot|th|thead|title|tr|track|ul|video|audio|canvas|svg)\b/i;
const HTML_COMMENT_START_REGEX = /^\s*<!--/;

/**
 * Main Markdown to HTML compiler
 */
export function renderMarkdownToHtml(markdown: string): string {
  if (!markdown) return '';

  const rawLines = markdown.replace(/\r\n/g, '\n').split('\n');
  const output: string[] = [];

  // Footnote definitions dictionary: id -> definition text
  const footnotes = new Map<string, string>();
  // Reference-style link definitions: id -> { url, title }
  const linkDefs = new Map<string, LinkReference>();

  const lines: string[] = [];

  // --- PASS 1: Extract Footnotes & Link Reference Definitions ---
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];

    // Check for footnote definition: [^1]: Footnote body
    const fnMatch = line.match(/^\[\^([^\]]+)\]:\s+(.*)$/);
    if (fnMatch) {
      const id = fnMatch[1].trim();
      let text = fnMatch[2].trim();
      // Handle multi-line footnote definitions indented by 2 or 4 spaces
      while (i + 1 < rawLines.length && /^( {2,4}|\t)/.test(rawLines[i + 1])) {
        i++;
        text += ' ' + rawLines[i].trim();
      }
      footnotes.set(id, text);
      continue;
    }

    // Check for reference link definition: [id]: https://example.com "Optional Title"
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
  let codeLanguage = '';
  let codeBuffer: string[] = [];
  let codeFenceMarker = '```';

  let inMathBlock = false;
  let mathBuffer: string[] = [];

  let inCodeTabs = false;
  let codeTabsBuffer: string[] = [];
  let codeTabsCounter = 0;

  const listStack: ListStackItem[] = [];

  let inBlockquote = false;
  let blockquoteBuffer: string[] = [];

  let inAdmonition: { type: string; title: string } | null = null;
  let admonitionBuffer: string[] = [];

  const flushLists = () => {
    while (listStack.length > 0) {
      const top = listStack.pop()!;
      output.push(top.type === 'ul' ? '</ul>' : '</ol>');
    }
  };

  const flushBlockquote = () => {
    if (inBlockquote) {
      const bqHtml = blockquoteBuffer
        .map((p) => `<p>${renderInline(p, linkDefs)}</p>`)
        .join('\n');
      output.push(`<blockquote>${bqHtml}</blockquote>`);
      inBlockquote = false;
      blockquoteBuffer = [];
    }
  };

  const flushAdmonition = () => {
    if (inAdmonition) {
      const { type, title } = inAdmonition;
      const content = renderMarkdownToHtml(admonitionBuffer.join('\n'));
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

  // --- PASS 2: Line-by-Line Tokenization & Block Parsing ---
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 0. Inside `:::tabs` / `:::code-group` container (capture fenced code blocks intact)
    if (inCodeTabs) {
      if (line.trim() === ':::') {
        flushCodeTabs();
      } else {
        codeTabsBuffer.push(line);
      }
      continue;
    }

    // 0.5 Display Math Blocks ($$ ... $$)
    if (!inCodeBlock) {
      const trimmedMath = line.trim();
      if (inMathBlock) {
        if (trimmedMath === '$$') {
          output.push(
            `<div class="voludoc-math-block" data-math-display="true">$$\n${escapeHtml(mathBuffer.join('\n'))}\n$$</div>`
          );
          inMathBlock = false;
          mathBuffer = [];
          continue;
        }
        mathBuffer.push(line);
        continue;
      }

      // Single-line display math: $$ E = mc^2 $$
      const singleLineMath = trimmedMath.match(/^\$\$(.+?)\$\$$/);
      if (singleLineMath && singleLineMath[1].trim()) {
        flushLists();
        flushBlockquote();
        flushAdmonition();
        output.push(
          `<div class="voludoc-math-block" data-math-display="true">$$${escapeHtml(singleLineMath[1].trim())}$$</div>`
        );
        continue;
      }

      // Multi-line display math opener: $$
      if (trimmedMath === '$$') {
        flushLists();
        flushBlockquote();
        flushAdmonition();
        inMathBlock = true;
        mathBuffer = [];
        continue;
      }
    }

    // 1. Fenced Code Blocks (``` or ~~~)
    const fenceMatch = line.trim().match(/^(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const fenceMarker = fenceMatch[1];
      if (inCodeBlock) {
        // If closing current code fence
        if (fenceMarker[0] === codeFenceMarker[0]) {
          if (codeLanguage === 'mermaid') {
            const rawCode = codeBuffer.join('\n');
            output.push(`<div class="mermaid">${escapeHtml(rawCode)}</div>`);
          } else {
            const rawCode = codeBuffer.join('\n');
            const highlighted = codeLanguage ? highlightCode(rawCode, codeLanguage) : escapeHtml(rawCode);
            const langClass = codeLanguage ? ` class="language-${escapeHtml(codeLanguage)}"` : '';
            output.push(`<pre><code${langClass}>${highlighted}</code></pre>`);
          }
          inCodeBlock = false;
          codeBuffer = [];
          codeLanguage = '';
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

    // 2. Code Tabs (`:::tabs`, `:::code-group`) & Callouts / Admonitions (`:::tip`, `:::warning`, ...)
    if (line.trim().startsWith(':::')) {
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
        const customTitle = parts.slice(1).join(' ').replace(/^\[(.*)\]$/, '$1').trim();
        const displayTitle = customTitle || calloutType.toUpperCase();
        inAdmonition = { type: calloutType, title: displayTitle };
      }
      continue;
    }

    if (inAdmonition) {
      admonitionBuffer.push(line);
      continue;
    }

    // 3. Blockquotes (> text, >> nested quote)
    if (line.trim().startsWith('>')) {
      flushLists();
      flushAdmonition();
      inBlockquote = true;
      blockquoteBuffer.push(line.trim().replace(/^>\s?/, ''));
      continue;
    } else if (inBlockquote && line.trim() !== '') {
      blockquoteBuffer.push(line.trim());
      continue;
    } else if (inBlockquote && line.trim() === '') {
      flushBlockquote();
      continue;
    }

    // 4. Markdown Tables (GFM Syntax)
    if (line.includes('|') && i + 1 < lines.length && isTableDelimiterRow(lines[i + 1])) {
      flushLists();
      flushBlockquote();
      flushAdmonition();

      const headerLine = line;
      const delimiterLine = lines[i + 1];
      const bodyLines: string[] = [];
      i += 1; // Move past delimiter line

      // Collect all contiguous table body rows
      while (i + 1 < lines.length && lines[i + 1].trim() !== '' && lines[i + 1].includes('|')) {
        i++;
        bodyLines.push(lines[i]);
      }

      output.push(renderTable(headerLine, delimiterLine, bodyLines, linkDefs));
      continue;
    }

    // 5. Unordered Lists and Task Lists (- item, * item, + item, - [ ] task, - [x] task)
    const ulMatch = line.match(/^(\s*)([-*+])\s+(.*)$/);
    if (ulMatch) {
      flushBlockquote();
      flushAdmonition();

      const indent = ulMatch[1].length;
      const itemContent = ulMatch[3];

      while (listStack.length > 0 && indent < listStack[listStack.length - 1].indent) {
        const closed = listStack.pop()!;
        output.push(closed.type === 'ul' ? '</ul>' : '</ol>');
      }

      if (listStack.length === 0 || indent > listStack[listStack.length - 1].indent) {
        output.push('<ul class="task-list">');
        listStack.push({ type: 'ul', indent });
      }

      // Check for GFM Task List checkbox: [ ] or [x] or [X]
      const taskMatch = itemContent.match(/^\[([ xX])\]\s+(.*)$/);
      if (taskMatch) {
        const isChecked = taskMatch[1].toLowerCase() === 'x';
        const taskText = taskMatch[2];
        output.push(
          `<li class="task-list-item"><input type="checkbox" ${isChecked ? 'checked ' : ''}disabled /> ${renderInline(taskText, linkDefs)}</li>`
        );
      } else {
        output.push(`<li>${renderInline(itemContent, linkDefs)}</li>`);
      }
      continue;
    }

    // 6. Ordered Lists (1. item, 1. [ ] task)
    const olMatch = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
    if (olMatch) {
      flushBlockquote();
      flushAdmonition();

      const indent = olMatch[1].length;
      const startNum = parseInt(olMatch[2], 10);
      const itemContent = olMatch[3];

      while (listStack.length > 0 && indent < listStack[listStack.length - 1].indent) {
        const closed = listStack.pop()!;
        output.push(closed.type === 'ul' ? '</ul>' : '</ol>');
      }

      if (listStack.length === 0 || indent > listStack[listStack.length - 1].indent) {
        const startAttr = startNum !== 1 ? ` start="${startNum}"` : '';
        output.push(`<ol${startAttr}>`);
        listStack.push({ type: 'ol', indent });
      }

      const taskMatch = itemContent.match(/^\[([ xX])\]\s+(.*)$/);
      if (taskMatch) {
        const isChecked = taskMatch[1].toLowerCase() === 'x';
        const taskText = taskMatch[2];
        output.push(
          `<li class="task-list-item"><input type="checkbox" ${isChecked ? 'checked ' : ''}disabled /> ${renderInline(taskText, linkDefs)}</li>`
        );
      } else {
        output.push(`<li>${renderInline(itemContent, linkDefs)}</li>`);
      }
      continue;
    }

    // If blank line, close lists
    if (listStack.length > 0 && line.trim() === '') {
      flushLists();
      continue;
    }

    // 7. Empty line
    if (line.trim() === '') {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      continue;
    }

    // 8. Horizontal Rule (--- or *** or ___ or - - - or * * *)
    if (/^(\s*[-*_]\s*){3,}$/.test(line.trim())) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      output.push('<hr />');
      continue;
    }

    // 9. Setext Headings (Line followed by === or ---)
    if (i + 1 < lines.length && line.trim() !== '') {
      const nextLine = lines[i + 1].trim();
      const isSetextH1 = /^={3,}$/.test(nextLine);
      const isSetextH2 = /^-{3,}$/.test(nextLine) && !line.trim().startsWith('-');

      if (isSetextH1 || isSetextH2) {
        flushLists();
        flushBlockquote();
        flushAdmonition();
        const level = isSetextH1 ? 1 : 2;
        const headingText = line.trim();
        const slug = headingText.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
        output.push(`<h${level} id="${slug}">${renderInline(headingText, linkDefs)}</h${level}>`);
        i++; // Skip underline
        continue;
      }
    }

    // 10. ATX Headings (# Heading up to ###### Heading, optional custom ID {#custom-id})
    const headingMatch = line.match(/^(#{1,6})\s+(.*?)(?:\s+#+)?$/);
    if (headingMatch) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      const level = headingMatch[1].length;
      let rawTitle = headingMatch[2].trim();

      // Check for custom anchor ID syntax: ### Title {#my-custom-id}
      const customIdMatch = rawTitle.match(/\{#([a-zA-Z0-9_-]+)\}\s*$/);
      let slug = '';
      if (customIdMatch) {
        slug = customIdMatch[1];
        rawTitle = rawTitle.replace(/\{#([a-zA-Z0-9_-]+)\}\s*$/, '').trim();
      } else {
        slug = rawTitle.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
      }

      output.push(`<h${level} id="${slug}">${renderInline(rawTitle, linkDefs)}</h${level}>`);
      continue;
    }

    // 11. Definition Lists (Term \n : Definition)
    if (i + 1 < lines.length && /^:\s+(.*)$/.test(lines[i + 1].trim())) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      const term = line.trim();
      output.push('<dl>');
      output.push(`  <dt>${renderInline(term, linkDefs)}</dt>`);
      while (i + 1 < lines.length && /^:\s+(.*)$/.test(lines[i + 1].trim())) {
        i++;
        const defMatch = lines[i].trim().match(/^:\s+(.*)$/);
        const defText = defMatch ? defMatch[1] : '';
        output.push(`  <dd>${renderInline(defText, linkDefs)}</dd>`);
      }
      output.push('</dl>');
      continue;
    }

    // 12. Raw HTML Blocks & Comments (e.g. <details>, <summary>, <div>, <iframe>, <figure>, <!-- comment -->)
    // CommonMark spec: HTML block tags should not be wrapped inside <p>...</p> tags
    if (BLOCK_HTML_OPEN_OR_CLOSE_REGEX.test(line) || HTML_COMMENT_START_REGEX.test(line)) {
      flushLists();
      flushBlockquote();
      flushAdmonition();
      // Render inline markdown inside the block element while leaving HTML tags intact
      output.push(renderInline(line, linkDefs));
      continue;
    }

    // 13. Regular Paragraph
    flushLists();
    flushBlockquote();
    flushAdmonition();
    output.push(`<p>${renderInline(line, linkDefs)}</p>`);
  }

  if (inCodeBlock && codeBuffer.length > 0) {
    const rawCode = codeBuffer.join('\n');
    const highlighted = codeLanguage ? highlightCode(rawCode, codeLanguage) : escapeHtml(rawCode);
    const langClass = codeLanguage ? ` class="language-${escapeHtml(codeLanguage)}"` : '';
    output.push(`<pre><code${langClass}>${highlighted}</code></pre>`);
  }

  if (inMathBlock && mathBuffer.length > 0) {
    output.push(
      `<div class="voludoc-math-block" data-math-display="true">$$\n${escapeHtml(mathBuffer.join('\n'))}\n$$</div>`
    );
  }

  flushCodeTabs();
  flushLists();
  flushBlockquote();
  flushAdmonition();

  // Render Footnotes Section if any footnote definitions exist
  if (footnotes.size > 0) {
    let fnHtml = '<section class="footnotes">\n<hr />\n<ol>\n';
    footnotes.forEach((text, id) => {
      const slug = id.toLowerCase().replace(/[^\w-]/g, '');
      fnHtml += `  <li id="fn-${slug}"><p>${renderInline(text, linkDefs)} <a href="#fnref-${slug}" class="footnote-back" aria-label="Back to reference">↩</a></p></li>\n`;
    });
    fnHtml += '</ol>\n</section>';
    output.push(fnHtml);
  }

  return output.join('\n');
}

export interface PageBodyRenderResult {
  /** Inner HTML of the page's visible header H1 (from leading Markdown H1, or escaped fallbackTitle) */
  headingHtml: string;
  /** Plain text of the visible header H1 (from leading Markdown H1, or fallbackTitle) */
  headingText: string;
  /** Optional anchor id extracted from the leading Markdown H1 */
  headingId?: string;
  /** Whether the Markdown body began with a leading H1 that was promoted into the header */
  hadLeadingH1: boolean;
  /** Rendered HTML body with any promoted leading H1 removed so it does not render twice */
  bodyHtml: string;
}

function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

/**
 * Renders Markdown into HTML while promoting a leading `<h1>` into the theme's page header.
 *
 * - Frontmatter `title:` stays canonical for metadata (`<title>`, OpenGraph, sidebar,
 *   breadcrumbs, pagination, search index, RSS, `llms.txt`).
 * - When the Markdown body begins with a top-level `# Heading` (ATX, Setext `===`, or raw `<h1>`),
 *   that exact heading is promoted to the theme header `<h1>` and omitted from `bodyHtml`
 *   so the page renders a single `<h1>` matching what the writer typed.
 * - When the Markdown body has no leading `<h1>`, `fallbackTitle` is used as the header `<h1>`.
 */
export function renderPageBody(markdown: string, fallbackTitle: string): PageBodyRenderResult {
  const fullHtml = renderMarkdownToHtml(markdown);
  const leadingH1Match = fullHtml.match(/^\s*((?:<!--[\s\S]*?-->\s*)*)<h1(\s+[^>]*)?>([\s\S]*?)<\/h1>\s*/i);

  if (leadingH1Match) {
    const leadingComments = leadingH1Match[1] || '';
    const attrs = leadingH1Match[2] || '';
    const innerHtml = (leadingH1Match[3] || '').trim();
    const idMatch = attrs.match(/\bid=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    const headingId = idMatch ? (idMatch[1] || idMatch[2] || idMatch[3]) : undefined;
    const strippedText = decodeBasicHtmlEntities(innerHtml.replace(/<[^>]+>/g, '')).trim();
    const bodyHtml = `${leadingComments}${fullHtml.slice(leadingH1Match[0].length)}`.trim();

    return {
      headingHtml: innerHtml || escapeHtml(fallbackTitle),
      headingText: strippedText || fallbackTitle,
      headingId,
      hadLeadingH1: true,
      bodyHtml,
    };
  }

  return {
    headingHtml: escapeHtml(fallbackTitle),
    headingText: fallbackTitle,
    hadLeadingH1: false,
    bodyHtml: fullHtml,
  };
}

/**
 * Render inline markdown elements with complete raw HTML inline & entity preservation
 */
export function renderInline(text: string, linkDefs?: Map<string, LinkReference>): string {
  if (!text) return '';

  let result = text;

  // 1. Protect inline code spans (`code` and ``code with ` ``)
  const codeTokens: string[] = [];
  result = result.replace(/(`+)([\s\S]*?)\1/g, (_match, _ticks, code) => {
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return `\x1aCD${codeTokens.length - 1}\x1a`;
  });

  // 1.5 Protect inline KaTeX math ($...$) before Markdown emphasis/sub/sup rules run
  const mathTokens: string[] = [];
  result = result.replace(
    /(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s|\\)\$(?!\d)/g,
    (_match, prefix: string, expr: string) => {
      mathTokens.push(`<span class="voludoc-math-inline" data-math-inline="true">$${escapeHtml(expr)}$</span>`);
      return `${prefix}\x1aMT${mathTokens.length - 1}\x1a`;
    }
  );

  // 2. Autolinks: <https://...> or <mailto:...> or <email@domain.com>
  // Must be executed before HTML tag extraction to distinguish <https://...> from HTML tags
  result = result.replace(/<(https?:\/\/[^\s>]+)>/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  result = result.replace(/<(mailto:[^\s>]+)>/g, '<a href="$1">$1</a>');
  result = result.replace(/<([a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)>/g, '<a href="mailto:$1">$1</a>');

  // 3. Protect valid HTML entities (&copy;, &mdash;, &ndash;, &#9733;, &#x2605;, &quot;, &amp;, &lt;, &gt;, etc.)
  const entityTokens: string[] = [];
  result = result.replace(/&([a-zA-Z0-9]+|#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6});/g, (match) => {
    entityTokens.push(match);
    return `\x1aENT${entityTokens.length - 1}\x1a`;
  });

  // 4. Protect raw HTML tags (open, close, self-closing) and HTML comments
  // Matches:
  // - HTML comments: <!-- ... -->
  // - HTML tags: <tag attr="value">, </tag>, <tag />
  const htmlTokens: string[] = [];

  // Match HTML comments
  result = result.replace(/<!--[\s\S]*?-->/g, (comment) => {
    htmlTokens.push(comment);
    return `\x1aHT${htmlTokens.length - 1}\x1a`;
  });

  // Match standard HTML tags with attributes (supports quotes, single quotes, unquoted attributes, self-closing)
  result = result.replace(/<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:\s+[^<>"']*(?:"[^"]*"|'[^']*')*)*\s*\/?>/g, (tag) => {
    htmlTokens.push(tag);
    return `\x1aHT${htmlTokens.length - 1}\x1a`;
  });

  // 5. Safely escape remaining raw characters that are NOT HTML tags or protected entities
  // E.g. raw `<` in `5 < 10`, raw `>` in `10 > 5`, raw `&` in `Rock & Roll`, raw `"` in dialogue
  result = result
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  // 6. Images:
  // Inline Images: ![alt](url "title") or ![alt](url)
  result = result.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+(?:&quot;|"|')([^"']*)(?:&quot;|"|'))?\)/g,
    (_match, alt, url, title) => {
      const titleAttr = title ? ` title="${title}"` : '';
      return `<img src="${url}" alt="${alt}"${titleAttr} loading="lazy" class="content-image" />`;
    }
  );

  // Reference-style Images: ![alt][id] or ![alt]
  if (linkDefs) {
    result = result.replace(/!\[([^\]]*)\]\[([^\]]*)\]/g, (_match, alt, refId) => {
      const key = (refId || alt).trim().toLowerCase();
      const def = linkDefs.get(key);
      if (def) {
        const titleAttr = def.title ? ` title="${def.title}"` : '';
        return `<img src="${def.url}" alt="${alt}"${titleAttr} loading="lazy" class="content-image" />`;
      }
      return _match;
    });
  }

  // 7. Links:
  // Inline Links: [text](url "title") or [text](url)
  result = result.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+(?:&quot;|"|')([^"']*)(?:&quot;|"|'))?\)/g,
    (_match, linkText, url, title) => {
      const titleAttr = title ? ` title="${title}"` : '';
      const isExternal = url.startsWith('http://') || url.startsWith('https://');
      const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${url}"${target}${titleAttr}>${linkText}</a>`;
    }
  );

  // Reference-style Links: [text][id]
  if (linkDefs) {
    result = result.replace(/\[([^\]]+)\]\[([^\]]*)\]/g, (_match, linkText, refId) => {
      const key = (refId || linkText).trim().toLowerCase();
      const def = linkDefs.get(key);
      if (def) {
        const titleAttr = def.title ? ` title="${def.title}"` : '';
        const isExternal = def.url.startsWith('http://') || def.url.startsWith('https://');
        const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${def.url}"${target}${titleAttr}>${linkText}</a>`;
      }
      return _match;
    });

    // Shortcut reference links: [id] where id is in linkDefs
    result = result.replace(/\[([^\]]+)\](?!\()/g, (_match, linkText) => {
      const key = linkText.trim().toLowerCase();
      const def = linkDefs.get(key);
      if (def) {
        const titleAttr = def.title ? ` title="${def.title}"` : '';
        const isExternal = def.url.startsWith('http://') || def.url.startsWith('https://');
        const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${def.url}"${target}${titleAttr}>${linkText}</a>`;
      }
      return _match;
    });
  }

  // 8. Footnote references: [^1] or [^note]
  result = result.replace(/\[\^([^\]]+)\]/g, (_match, id) => {
    const slug = id.toLowerCase().replace(/[^\w-]/g, '');
    return `<sup class="footnote-ref"><a href="#fn-${slug}" id="fnref-${slug}">[${id}]</a></sup>`;
  });

  // 9. Strikethrough (~~text~~)
  result = result.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // 10. Text Highlights (==text==)
  result = result.replace(/==([^=]+)==/g, '<mark>$1</mark>');

  // 11. Underline (++text++)
  result = result.replace(/\+\+([^+]+)\+\+/g, '<u>$1</u>');

  // 12. Superscript (^text^)
  result = result.replace(/\^([^^]+)\^/g, '<sup>$1</sup>');

  // 13. Subscript (~text~) (note: runs after ~~ which is already converted to <del>)
  result = result.replace(/~([^~]+)~/g, '<sub>$1</sub>');

  // 14. Bold & Italic (***text*** or ___text___)
  result = result.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  result = result.replace(/___([^_]+)___/g, '<strong><em>$1</em></strong>');

  // 15. Bold (**text** or __text__)
  result = result.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  result = result.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // 16. Italic (*text* or _text_)
  result = result.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  result = result.replace(/_([^_]+)_/g, '<em>$1</em>');

  // 17. Hard line breaks: two or more spaces or a backslash at end of line
  result = result.replace(/(?: {2,}|\\)$/, '<br />');

  // 18. Restore protected tokens in reverse order:
  // Restore raw HTML tags and comments
  result = result.replace(/\x1aHT(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return htmlTokens[idx] || '';
  });

  // Restore HTML entities
  result = result.replace(/\x1aENT(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return entityTokens[idx] || '';
  });

  // Restore inline math tokens
  result = result.replace(/\x1aMT(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return mathTokens[idx] || '';
  });

  // Restore inline code tokens
  result = result.replace(/\x1aCD(\d+)\x1a/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return codeTokens[idx] || '';
  });

  return result;
}
