import path from 'node:path';
import fs from 'node:fs';
import { compileContent } from '../core/compiler.js';
import { generateStaticSite } from '../generator/site-generator.js';
import { resolveThemeAsync } from '../generator/theme-loader.js';
import { generateGitHubPagesWorkflow } from '../generator/github-workflow.js';
import type { SiteGenerationResult, SiteGeneratorOptions } from '../generator/types.js';

export interface ExportCliOptions extends SiteGeneratorOptions {
  config?: string;
  outputDir: string;
  generateGhWorkflow?: boolean;
}

/**
 * Builds and exports static site HTML and assets to destination folder.
 */
export async function exportStaticSiteCli(
  contentDir: string,
  options: ExportCliOptions
): Promise<SiteGenerationResult> {
  const resolvedContentDir = path.resolve(contentDir);
  const resolvedOutputDir = path.resolve(options.outputDir || './public');

  const compilation = await compileContent({
    contentDir: resolvedContentDir,
    configPath: options.config ? path.resolve(options.config) : undefined,
  });

  // CLI flag overrides config.yaml theme; otherwise fall back to config.yaml theme or 'docs'
  const configuredTheme =
    typeof compilation.manifest.siteConfig?.theme === 'string' && compilation.manifest.siteConfig.theme.trim()
      ? compilation.manifest.siteConfig.theme.trim()
      : undefined;
  const resolvedTheme = options.theme || configuredTheme || 'docs';
  const resolvedExternalTheme =
    options.customTheme || (await resolveThemeAsync(resolvedTheme, resolvedContentDir));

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
    generateLlmsTxt: options.generateLlmsTxt,
  });

  // Ensure output directory exists
  if (!fs.existsSync(resolvedOutputDir)) {
    fs.mkdirSync(resolvedOutputDir, { recursive: true });
  }

  const writtenPaths = new Set<string>();

  // Write all generated files
  for (const file of siteResult.files) {
    const normalizedRel = file.path.replace(/\\/g, '/').replace(/^\/+/, '');
    const targetFilePath = path.resolve(resolvedOutputDir, normalizedRel);
    if (!targetFilePath.startsWith(resolvedOutputDir + path.sep) && targetFilePath !== resolvedOutputDir) {
      continue;
    }
    const parentDir = path.dirname(targetFilePath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    if (typeof file.content === 'string') {
      fs.writeFileSync(targetFilePath, file.content, 'utf-8');
    } else {
      fs.writeFileSync(targetFilePath, Buffer.from(file.content));
    }
    writtenPaths.add(normalizedRel);
  }

  // Copy on-disk binary/static assets (images, PDFs, fonts, etc.) that were not inlined in siteResult.files
  let copiedAssetsCount = 0;
  if (compilation.manifest.assets) {
    for (const asset of compilation.manifest.assets) {
      const normalizedRel = asset.relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
      if (writtenPaths.has(normalizedRel)) continue;
      if (!asset.sourcePath || !fs.existsSync(asset.sourcePath)) continue;

      const targetFilePath = path.resolve(resolvedOutputDir, normalizedRel);
      if (!targetFilePath.startsWith(resolvedOutputDir + path.sep)) continue;

      try {
        const stat = fs.statSync(asset.sourcePath);
        if (!stat.isFile()) continue;
        const parentDir = path.dirname(targetFilePath);
        if (!fs.existsSync(parentDir)) {
          fs.mkdirSync(parentDir, { recursive: true });
        }
        fs.copyFileSync(asset.sourcePath, targetFilePath);
        writtenPaths.add(normalizedRel);
        copiedAssetsCount++;
      } catch {
        // Ignore unreadable asset file
      }
    }
  }

  // Optionally generate GitHub Actions Workflow
  if (options.generateGhWorkflow) {
    const workflowPath = path.resolve('.github/workflows/deploy.yml');
    const workflowDir = path.dirname(workflowPath);
    if (!fs.existsSync(workflowDir)) {
      fs.mkdirSync(workflowDir, { recursive: true });
    }
    const yaml = generateGitHubPagesWorkflow({
      customDomain: options.cname,
    });
    fs.writeFileSync(workflowPath, yaml, 'utf-8');
  }

  return {
    ...siteResult,
    stats: {
      ...siteResult.stats,
      totalFiles: siteResult.stats.totalFiles + copiedAssetsCount,
    },
  };
}
