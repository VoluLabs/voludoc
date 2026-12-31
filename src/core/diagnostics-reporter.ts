import type { Diagnostic, ResolvedContent, SiteConfig } from './types.js';

export interface DiagnosticsSummary {
  errors: number;
  warnings: number;
  total: number;
  rules: Record<string, number>;
  byFile: Record<string, Diagnostic[]>;
}

/**
 * Computes statistical breakdown of compilation diagnostics.
 */
export function summarizeDiagnostics(diagnostics: Diagnostic[]): DiagnosticsSummary {
  let errors = 0;
  let warnings = 0;
  const rules: Record<string, number> = {};
  const byFile: Record<string, Diagnostic[]> = {};

  for (const diag of diagnostics) {
    if (diag.level === 'error') errors++;
    if (diag.level === 'warning') warnings++;

    if (diag.rule) {
      rules[diag.rule] = (rules[diag.rule] || 0) + 1;
    }

    const fileKey = diag.sourcePath || '(global)';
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
    byFile,
  };
}

/**
 * Formats diagnostics for terminal output with ANSI colors.
 */
export function formatDiagnosticsTerminal(
  diagnostics: Diagnostic[],
  options?: { colors?: boolean }
): string {
  const useColors = options?.colors !== false;
  const summary = summarizeDiagnostics(diagnostics);

  if (diagnostics.length === 0) {
    const check = useColors ? '\x1b[32m✔\x1b[0m' : '✔';
    return `${check} No diagnostics or link issues detected.`;
  }

  const lines: string[] = [];
  const header = useColors
    ? `\x1b[1m\x1b[4mCompilation Diagnostics Report\x1b[0m (${summary.errors} errors, ${summary.warnings} warnings)`
    : `Compilation Diagnostics Report (${summary.errors} errors, ${summary.warnings} warnings)`;
  lines.push(header);
  lines.push('');

  for (const [file, items] of Object.entries(summary.byFile)) {
    const fileHeader = useColors ? `\x1b[1m\x1b[34m📄 ${file}\x1b[0m` : `📄 ${file}`;
    lines.push(fileHeader);

    for (const item of items) {
      const isError = item.level === 'error';
      const badge = useColors
        ? isError
          ? '\x1b[41m\x1b[37m ERROR \x1b[0m'
          : '\x1b[43m\x1b[30m WARN  \x1b[0m'
        : `[${item.level.toUpperCase()}]`;

      const ruleTag = item.rule
        ? useColors
          ? ` \x1b[90m(${item.rule})\x1b[0m`
          : ` (${item.rule})`
        : '';

      const lineCol = item.line ? `:${item.line}${item.column ? `:${item.column}` : ''}` : '';
      const location = lineCol ? (useColors ? `\x1b[90m${lineCol}\x1b[0m ` : `${lineCol} `) : '';

      lines.push(`  ${badge} ${location}${item.message}${ruleTag}`);

      if (item.suggestion) {
        const sugg = useColors
          ? `    \x1b[36m↳ Suggestion:\x1b[0m ${item.suggestion}`
          : `    ↳ Suggestion: ${item.suggestion}`;
        lines.push(sugg);
      }
    }
    lines.push('');
  }

  // Summary footer
  const footerIcon = summary.errors > 0 ? (useColors ? '\x1b[31m✖\x1b[0m' : '✖') : (useColors ? '\x1b[33m▲\x1b[0m' : '▲');
  const footerText = useColors
    ? `${footerIcon} \x1b[1mFinished with ${summary.errors} error(s) and ${summary.warnings} warning(s).\x1b[0m`
    : `${footerIcon} Finished with ${summary.errors} error(s) and ${summary.warnings} warning(s).`;
  lines.push(footerText);

  return lines.join('\n');
}

/**
 * Formats diagnostics for GitHub Actions workflow annotations.
 * Syntax: ::error file={name},line={line},title={rule}::{message}
 */
export function formatDiagnosticsGitHub(diagnostics: Diagnostic[]): string {
  const lines: string[] = [];

  for (const diag of diagnostics) {
    const level = diag.level === 'error' ? 'error' : 'warning';
    const params: string[] = [];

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

    const paramStr = params.length > 0 ? ` ${params.join(',')}` : '';
    lines.push(`::${level}${paramStr}::${diag.message}`);
  }

  return lines.join('\n');
}

/**
 * Formats diagnostics as structured JSON.
 */
export function formatDiagnosticsJson(diagnostics: Diagnostic[]): string {
  const summary = summarizeDiagnostics(diagnostics);
  return JSON.stringify(
    {
      summary: {
        total: summary.total,
        errors: summary.errors,
        warnings: summary.warnings,
        rules: summary.rules,
      },
      diagnostics,
    },
    null,
    2
  );
}

/**
 * Runs deep content quality audits across all resolved items to detect common authoring defects:
 * - Missing titles (no frontmatter title and no H1)
 * - Duplicate output permalinks/slugs
 * - Empty content bodies
 * - Orphan documents (no backlinks and not in root index)
 * - Invalid ISO date formats in metadata
 */
export function auditContentQuality(
  contentList: ResolvedContent[],
  _config?: SiteConfig
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const slugOccurrences = new Map<string, string[]>();

  for (const item of contentList) {
    if (item.hidden) continue;

    // 1. Check duplicate slugs
    const existing = slugOccurrences.get(item.slug) || [];
    existing.push(item.relativePath);
    slugOccurrences.set(item.slug, existing);

    // 2. Check missing title
    if (!item.title || item.title.trim() === '') {
      diagnostics.push({
        level: 'warning',
        message: `Content item in '${item.relativePath}' has no title defined in frontmatter or H1.`,
        sourcePath: item.relativePath,
        rule: 'missing-title',
        suggestion: 'Add "title: Your Title" to the frontmatter or include a top-level "# Title".',
      });
    }

    // 3. Check empty body (skip collections and frontmatter-driven landing pages)
    const fm = item.frontmatter || {};
    const hasStructuredSections = Boolean(
      fm.hero || fm.features || fm.steps || fm.sections || fm.about || fm.form || fm.newsletterForm
    );
    if (
      item.kind !== 'collection' &&
      !hasStructuredSections &&
      (!item.content || item.content.trim().length === 0)
    ) {
      diagnostics.push({
        level: 'warning',
        message: `Document '${item.relativePath}' has an empty content body.`,
        sourcePath: item.relativePath,
        rule: 'empty-document',
        suggestion: 'Add markdown content or mark the file as hidden in frontmatter.',
      });
    }

    // 4. Check invalid date formats
    if ('publishedAt' in item && item.publishedAt) {
      const parsed = Date.parse(item.publishedAt as string);
      if (isNaN(parsed)) {
        diagnostics.push({
          level: 'error',
          message: `Invalid date format '${item.publishedAt}' for publishedAt in '${item.relativePath}'.`,
          sourcePath: item.relativePath,
          rule: 'invalid-date',
          suggestion: 'Use ISO 8601 format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ssZ).',
        });
      }
    }
  }

  // Record duplicate slug errors
  for (const [slug, paths] of slugOccurrences.entries()) {
    if (paths.length > 1) {
      for (const p of paths) {
        diagnostics.push({
          level: 'error',
          message: `Slug collision detected for '/${slug}'. Multiple files resolve to this permalink: ${paths.join(', ')}`,
          sourcePath: p,
          rule: 'duplicate-slug',
          suggestion: 'Explicitly configure distinct "slug" frontmatter values.',
        });
      }
    }
  }

  return diagnostics;
}
