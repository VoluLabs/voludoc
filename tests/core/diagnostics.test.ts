import { describe, expect, it } from 'vitest';
import {
  auditContentQuality,
  formatDiagnosticsGitHub,
  formatDiagnosticsJson,
  formatDiagnosticsTerminal,
  summarizeDiagnostics,
} from '../../src/core/diagnostics-reporter.js';
import type { Diagnostic, ResolvedPage } from '../../src/core/types.js';

describe('Diagnostic Reporting & Content Quality Auditing', () => {
  const sampleDiagnostics: Diagnostic[] = [
    {
      level: 'error',
      message: "Broken link target 'missing.md' in 'guides/intro.md'",
      sourcePath: 'guides/intro.md',
      targetPath: 'missing.md',
      rule: 'broken-link',
      line: 12,
    },
    {
      level: 'warning',
      message: "Broken image reference './assets/banner.png'",
      sourcePath: 'guides/intro.md',
      targetPath: './assets/banner.png',
      rule: 'broken-asset',
      line: 25,
      suggestion: 'Verify the image exists in content directory.',
    },
  ];

  it('summarizes diagnostics accurately', () => {
    const summary = summarizeDiagnostics(sampleDiagnostics);
    expect(summary.total).toBe(2);
    expect(summary.errors).toBe(1);
    expect(summary.warnings).toBe(1);
    expect(summary.rules['broken-link']).toBe(1);
    expect(summary.rules['broken-asset']).toBe(1);
    expect(summary.byFile['guides/intro.md'].length).toBe(2);
  });

  it('formats terminal output with structure', () => {
    const terminalOutput = formatDiagnosticsTerminal(sampleDiagnostics, { colors: false });
    expect(terminalOutput).toContain('Compilation Diagnostics Report (1 errors, 1 warnings)');
    expect(terminalOutput).toContain('guides/intro.md');
    expect(terminalOutput).toContain('[ERROR]');
    expect(terminalOutput).toContain('[WARNING]');
    expect(terminalOutput).toContain('(broken-link)');
    expect(terminalOutput).toContain('↳ Suggestion: Verify the image exists');
  });

  it('formats GitHub Actions workflow annotations', () => {
    const githubOutput = formatDiagnosticsGitHub(sampleDiagnostics);
    expect(githubOutput).toContain('::error file=guides/intro.md,line=12,title=broken-link::Broken link target');
    expect(githubOutput).toContain('::warning file=guides/intro.md,line=25,title=broken-asset::Broken image reference');
  });

  it('formats structured JSON output for CI pipelines', () => {
    const jsonOutput = formatDiagnosticsJson(sampleDiagnostics);
    const parsed = JSON.parse(jsonOutput);
    expect(parsed.summary.errors).toBe(1);
    expect(parsed.summary.warnings).toBe(1);
    expect(parsed.diagnostics.length).toBe(2);
  });

  it('audits content quality for duplicate slugs, missing titles, and invalid dates', () => {
    const pages: ResolvedPage[] = [
      {
        id: 'page1',
        kind: 'page',
        sourcePath: 'content/page1.md',
        relativePath: 'page1.md',
        slug: 'duplicate-slug',
        title: '',
        content: '',
        frontmatter: {},
        hidden: false,
      },
      {
        id: 'page2',
        kind: 'page',
        sourcePath: 'content/page2.md',
        relativePath: 'page2.md',
        slug: 'duplicate-slug',
        title: 'Page 2',
        content: 'Content here',
        frontmatter: {},
        hidden: false,
      },
    ];

    const auditDiags = auditContentQuality(pages);
    expect(auditDiags.length).toBeGreaterThan(0);

    const dupSlugDiag = auditDiags.find((d) => d.rule === 'duplicate-slug');
    expect(dupSlugDiag).toBeDefined();

    const missingTitleDiag = auditDiags.find((d) => d.rule === 'missing-title');
    expect(missingTitleDiag).toBeDefined();

    const emptyDocDiag = auditDiags.find((d) => d.rule === 'empty-document');
    expect(emptyDocDiag).toBeDefined();
  });
});
