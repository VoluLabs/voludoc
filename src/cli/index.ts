#!/usr/bin/env node
import path from 'node:path';
import fs from 'node:fs';
import { Command } from 'commander';
import { compileContent } from '../core/compiler.js';
import {
  formatDiagnosticsGitHub,
  formatDiagnosticsJson,
  formatDiagnosticsTerminal,
  summarizeDiagnostics,
} from '../core/diagnostics-reporter.js';
import { exportStaticSiteCli } from '../generator/export-cli.js';
import { generateGitHubPagesWorkflow } from '../generator/github-workflow.js';
import { generateDeployPreset, type DeployProvider } from '../generator/deploy-presets.js';
import { startDevServer } from './serve.js';
import { initProject, initThemeFolder } from './init.js';

const program = new Command();

program
  .name('voludoc')
  .alias('volu')
  .description('VoluDoc — Just write. A content-first publishing tool that turns Markdown into beautiful websites.')
  .version('0.1.0');

// INIT COMMAND
program
  .command('init [targetDir]')
  .description('Scaffold a new documentation, landing page, magazine, or changelog project')
  .option(
    '-t, --template <template>',
    'Starter template (docs, landing, magazine, changelog, portfolio, developer, minimal, api)',
    'docs'
  )
  .option('--title <title>', 'Site title', 'My Documentation Site')
  .action((targetDir = '.', options) => {
    try {
      const resolved = path.resolve(targetDir);
      console.log(`\x1b[36m✨ Initializing new VoluDoc project in \x1b[1m${resolved}\x1b[0m...`);
      initProject(targetDir, {
        template: options.template,
        title: options.title,
      });
      console.log(`\x1b[32m✔ Project successfully initialized!\x1b[0m`);
      console.log(`\nNext steps:`);
      if (targetDir !== '.') {
        console.log(`  \x1b[36mcd ${targetDir}\x1b[0m`);
      }
      console.log(`  \x1b[36mnpx voludoc serve .\x1b[0m      (Start local preview server)`);
      console.log(`  \x1b[36mnpx voludoc export .\x1b[0m     (Generate production static site)`);
      console.log(`  \x1b[36mnpx voludoc check .\x1b[0m      (Audit links and assets)\n`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\x1b[31m✖ Initialization failed:\x1b[0m ${msg}`);
      process.exit(1);
    }
  });

// THEME SCAFFOLDING COMMAND
const themeCommand = program.command('theme').description('Manage and scaffold Astro-style folder themes');

themeCommand
  .command('init <targetDir>')
  .description('Scaffold a new multi-file Astro-style theme folder (theme.yaml, layouts/, components/, styles/, scripts/)')
  .option('--id <id>', 'Theme identifier (defaults to folder name)')
  .option('--name <name>', 'Human-readable theme name')
  .option('-c, --category <category>', 'Theme category (docs, landing, blog, portfolio, minimal)', 'docs')
  .option('--author <author>', 'Theme author name', 'Your Name')
  .action((targetDir: string, options) => {
    try {
      const createdDir = initThemeFolder(targetDir, {
        id: options.id,
        name: options.name,
        category: options.category,
        author: options.author,
      });
      console.log(`\x1b[32m✔ Astro-style theme folder created at:\x1b[0m \x1b[1m${createdDir}\x1b[0m`);
      console.log(`\nPreview your theme with live reload:`);
      console.log(`  \x1b[36mnpx voludoc serve ./content --theme ${targetDir}\x1b[0m\n`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\x1b[31m✖ Theme scaffolding failed:\x1b[0m ${msg}`);
      process.exit(1);
    }
  });

// SERVE / DEV COMMAND
program
  .command('serve [contentDir]')
  .alias('dev')
  .description('Start a local live-reloading preview server for your Markdown content')
  .option('-p, --port <number>', 'Port to bind server to', (v) => parseInt(v, 10), 3000)
  .option('-h, --host <host>', 'Host address to listen on', '0.0.0.0')
  .option('-t, --theme <theme>', 'Theme override (docs, portfolio, developer, hyperbook, minimal-stream, api-console, workspace; defaults to config.yaml theme or docs)')
  .option('-c, --config <path>', 'Path to YAML configuration file')
  .option('--css <path>', 'Path to custom CSS file')
  .option('--base-url <url>', 'Base path URL (e.g. /my-repo/)')
  .action(async (contentDir = '.', options) => {
    try {
      await startDevServer(contentDir, {
        port: options.port,
        host: options.host,
        theme: options.theme,
        config: options.config,
        customCss: options.css,
        baseUrl: options.baseUrl,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\x1b[31m✖ Failed to start preview server:\x1b[0m ${msg}`);
      process.exit(1);
    }
  });

// BUILD COMMAND
program
  .command('build')
  .description('Compile a Markdown content folder into a JSON manifest')
  .argument('<contentDir>', 'Directory path containing Markdown content files and optional config')
  .option('-c, --config <path>', 'Path to YAML configuration file')
  .option('-o, --output <path>', 'Output destination for JSON manifest', './dist/content-manifest.json')
  .option('--search-index <path>', 'Output destination for standalone search index JSON')
  .option('--no-search-index', 'Disable search index generation')
  .option('--format <format>', 'Diagnostics format (terminal, json, github)', 'terminal')
  .option('--strict', 'Fail build with non-zero exit code if warnings or errors are present', false)
  .option('--stdout', 'Print manifest JSON directly to stdout')
  .option('-s, --silent', 'Suppress info and success console logs', false)
  .action(async (contentDir: string, options) => {
    try {
      const startTime = performance.now();
      const resolvedContentDir = path.resolve(contentDir);

      if (!options.silent && !options.stdout) {
        console.log(`\x1b[36mℹ\x1b[0m Compiling Markdown content in \x1b[1m${resolvedContentDir}\x1b[0m...`);
      }

      const result = await compileContent({
        contentDir: resolvedContentDir,
        configPath: options.config ? path.resolve(options.config) : undefined,
        outputPath: options.stdout ? undefined : options.output,
        searchIndexPath: options.searchIndex ? path.resolve(options.searchIndex) : undefined,
        generateSearchIndex: options.searchIndex === false ? false : true,
      });

      const elapsed = (performance.now() - startTime).toFixed(1);

      if (options.stdout) {
        process.stdout.write(JSON.stringify(result.manifest, null, 2) + '\n');
        return;
      }

      // Output diagnostics if present
      if (result.diagnostics.length > 0 && !options.silent) {
        if (options.format === 'json') {
          console.log(formatDiagnosticsJson(result.diagnostics));
        } else if (options.format === 'github') {
          console.log(formatDiagnosticsGitHub(result.diagnostics));
        } else {
          console.log('\n' + formatDiagnosticsTerminal(result.diagnostics) + '\n');
        }
      }

      if (!options.silent) {
        console.log(`\x1b[32m✔\x1b[0m Compilation succeeded in \x1b[1m${elapsed}ms\x1b[0m`);
        console.log(`  - \x1b[90mSite Title:\x1b[0m ${result.manifest.title}`);
        console.log(
          `  - \x1b[90mTotal Pages:\x1b[0m ${result.manifest.stats.totalPages} (${result.manifest.stats.hiddenPages} hidden)`
        );
        console.log(`  - \x1b[90mTotal Sections:\x1b[0m ${result.manifest.stats.totalSections}`);
        if (result.manifest.stats.totalAssets) {
          console.log(`  - \x1b[90mTotal Assets:\x1b[0m ${result.manifest.stats.totalAssets}`);
        }
        if (result.manifest.stats.searchRecords) {
          console.log(`  - \x1b[90mSearch Records:\x1b[0m ${result.manifest.stats.searchRecords}`);
        }
        if (result.configPath) {
          console.log(`  - \x1b[90mConfig Loaded:\x1b[0m ${result.configPath}`);
        }
        if (options.output) {
          console.log(`  - \x1b[90mManifest Written:\x1b[0m \x1b[32m${path.resolve(options.output)}\x1b[0m`);
        }
        if (options.searchIndex) {
          console.log(`  - \x1b[90mSearch Index Written:\x1b[0m \x1b[32m${path.resolve(options.searchIndex)}\x1b[0m`);
        }
      }

      // Check strict mode
      if (options.strict && result.diagnostics.length > 0) {
        const summary = summarizeDiagnostics(result.diagnostics);
        console.error(
          `\x1b[31m✖ Strict mode failure: Found ${summary.errors} error(s) and ${summary.warnings} warning(s).\x1b[0m`
        );
        process.exit(1);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`\x1b[31m✖ Error during content compilation:\x1b[0m\n${errorMessage}`);
      process.exit(1);
    }
  });

// CHECK / AUDIT COMMAND
program
  .command('check')
  .description('Audit Markdown content files for broken links, missing assets, and quality defects')
  .argument('[contentDir]', 'Directory path containing Markdown content files', '.')
  .option('-c, --config <path>', 'Path to YAML configuration file')
  .option('--format <format>', 'Diagnostics format (terminal, json, github)', 'terminal')
  .option('--strict', 'Exit with non-zero code if any warnings or errors are found', false)
  .option('--fail-on-broken-links', 'Exit with non-zero code if broken internal links or missing assets exist', true)
  .option('--no-fail-on-broken-links', 'Do not fail exit code on broken link warnings')
  .action(async (contentDir: string, options) => {
    try {
      const resolvedContentDir = path.resolve(contentDir);
      const result = await compileContent({
        contentDir: resolvedContentDir,
        configPath: options.config ? path.resolve(options.config) : undefined,
      });

      const summary = summarizeDiagnostics(result.diagnostics);
      const brokenLinkIssues = result.diagnostics.filter(
        (d) => d.rule === 'broken-link' || d.rule === 'broken-asset' || d.rule === 'include-not-found' || d.rule === 'include-cycle'
      );

      if (options.format === 'json') {
        console.log(formatDiagnosticsJson(result.diagnostics));
      } else if (options.format === 'github') {
        console.log(formatDiagnosticsGitHub(result.diagnostics));
      } else {
        if (result.diagnostics.length > 0) {
          console.log(formatDiagnosticsTerminal(result.diagnostics));
        }
        const pages = result.manifest.stats.totalPages + result.manifest.stats.totalPosts;
        const assets = result.manifest.stats.totalAssets || 0;
        const statusColor = summary.errors > 0 || (options.failOnBrokenLinks && brokenLinkIssues.length > 0)
          ? '\x1b[31m✖'
          : summary.warnings > 0
          ? '\x1b[33m⚠'
          : '\x1b[32m✔';
        console.log(
          `${statusColor}\x1b[0m Checked ${pages} document(s) and ${assets} asset(s): ${summary.errors} error(s), ${summary.warnings} warning(s), ${brokenLinkIssues.length} link/asset issue(s).`
        );
      }

      if (
        summary.errors > 0 ||
        (options.strict && summary.warnings > 0) ||
        (options.failOnBrokenLinks && brokenLinkIssues.length > 0)
      ) {
        process.exit(1);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`\x1b[31m✖ Validation failed:\x1b[0m\n${errorMessage}`);
      process.exit(1);
    }
  });

// WATCH COMMAND
program
  .command('watch')
  .description('Watch Markdown content directory and recompile incrementally on file changes')
  .argument('<contentDir>', 'Directory path containing Markdown content files')
  .option('-c, --config <path>', 'Path to YAML configuration file')
  .option('-o, --output <path>', 'Output destination for JSON manifest', './dist/content-manifest.json')
  .action(async (contentDir: string, options) => {
    const resolvedContentDir = path.resolve(contentDir);
    console.log(`\x1b[36m👀 Watching for content changes in\x1b[0m \x1b[1m${resolvedContentDir}\x1b[0m...`);

    const recompile = async () => {
      const t0 = performance.now();
      try {
        const result = await compileContent({
          contentDir: resolvedContentDir,
          configPath: options.config ? path.resolve(options.config) : undefined,
          outputPath: options.output,
        });
        const elapsed = (performance.now() - t0).toFixed(1);
        console.log(`\x1b[32m✔ Recompiled\x1b[0m in ${elapsed}ms (${result.manifest.stats.totalPages} pages)`);
      } catch (err: unknown) {
        console.error(`\x1b[31m✖ Recompile failed:\x1b[0m`, err);
      }
    };

    await recompile();

    if (fs.existsSync(resolvedContentDir)) {
      let timeout: NodeJS.Timeout | null = null;
      fs.watch(resolvedContentDir, { recursive: true }, (_event, filename) => {
        if (filename && (filename.endsWith('.md') || filename.endsWith('.json') || filename.endsWith('.yaml') || filename.endsWith('.yml'))) {
          if (timeout) clearTimeout(timeout);
          timeout = setTimeout(() => {
            console.log(`\x1b[90m[change detected in ${filename}]\x1b[0m`);
            recompile();
          }, 100);
        }
      });
    }
  });

// EXPORT STATIC HTML SITE COMMAND
program
  .command('export')
  .alias('generate')
  .alias('site')
  .description('Generate a complete, ready-to-deploy static HTML website from Markdown content')
  .argument('<contentDir>', 'Directory path containing Markdown content files')
  .option('-o, --output <path>', 'Destination directory for generated static HTML site', './public')
  .option('-t, --theme <theme>', 'Theme override (docs, portfolio, developer, hyperbook, minimal-stream, api-console, workspace; defaults to config.yaml theme or docs)')
  .option('-c, --config <path>', 'Path to YAML configuration file')
  .option('--css <path>', 'Path to custom CSS file to include and inject')
  .option('--cname <domain>', 'Custom domain to write to CNAME file')
  .option('--base-url <url>', 'Base path URL (e.g. /my-repo/)')
  .option('--site-url <url>', 'Full public origin URL for sitemap, RSS, and canonical links (e.g. https://docs.example.com)')
  .option('--clean-urls', 'Emit folder-style clean URLs (about/index.html -> /about/)')
  .option('--github-workflow', 'Also generate .github/workflows/deploy.yml for GitHub Pages', false)
  .action(async (contentDir: string, options) => {
    try {
      const startTime = performance.now();
      console.log(`\x1b[36m🚀 Generating static website${options.theme ? ` with "${options.theme}" theme` : ''}...\x1b[0m`);

      const siteResult = await exportStaticSiteCli(contentDir, {
        outputDir: options.output,
        theme: options.theme,
        config: options.config,
        customCss: options.css,
        cname: options.cname,
        baseUrl: options.baseUrl,
        siteUrl: options.siteUrl,
        cleanUrls: options.cleanUrls,
        generateGhWorkflow: options.githubWorkflow,
      });

      const elapsed = (performance.now() - startTime).toFixed(1);
      console.log(`\x1b[32m✔ Static website successfully generated in ${elapsed}ms!\x1b[0m`);
      console.log(`  - Theme Used:    \x1b[36m${siteResult.stats.themeUsed}\x1b[0m`);
      console.log(`  - Output Folder: \x1b[32m${path.resolve(options.output)}\x1b[0m`);
      if (options.githubWorkflow) {
        console.log(`  - Workflow Created: \x1b[32m.github/workflows/deploy.yml\x1b[0m`);
      }
      console.log(`\n\x1b[90mReady to deploy to GitHub Pages, Netlify, Vercel, or Cloudflare Pages.\x1b[0m`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`\x1b[31m✖ Export failed:\x1b[0m ${msg}`);
      process.exit(1);
    }
  });

// INIT GITHUB PAGES COMMAND
program
  .command('init-gh-pages')
  .description('Create .github/workflows/deploy.yml configured for automated GitHub Pages publishing')
  .option('-b, --branch <branch>', 'Target git branch for automated deploys', 'main')
  .option('--cname <domain>', 'Custom domain name')
  .action((options) => {
    try {
      const workflowPath = path.resolve('.github/workflows/deploy.yml');
      const workflowDir = path.dirname(workflowPath);
      if (!fs.existsSync(workflowDir)) {
        fs.mkdirSync(workflowDir, { recursive: true });
      }
      const yaml = generateGitHubPagesWorkflow({
        branch: options.branch,
        customDomain: options.cname,
      });
      fs.writeFileSync(workflowPath, yaml, 'utf-8');
      console.log(`\x1b[32m✔ GitHub Pages workflow created at:\x1b[0m \x1b[1m${workflowPath}\x1b[0m`);
      console.log(`\nPush to \x1b[36m${options.branch}\x1b[0m branch to publish your site automatically!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\x1b[31m✖ Failed to generate workflow:\x1b[0m ${msg}`);
      process.exit(1);
    }
  });

// MULTI-HOST DEPLOY PRESET COMMAND
program
  .command('deploy-init <provider>')
  .description('Generate deployment config for github-pages, cloudflare, netlify, or vercel')
  .option('--content-dir <dir>', 'Markdown content directory', './content')
  .option('-o, --output <dir>', 'Built static site directory', './public')
  .option('-b, --branch <branch>', 'Git branch (GitHub Pages)', 'main')
  .option('--clean-urls', 'Enable clean URLs in deploy config', false)
  .option('--base-url <url>', 'Optional base URL path (e.g. /my-repo/)')
  .action((provider: string, options) => {
    try {
      const allowed: DeployProvider[] = ['github-pages', 'cloudflare', 'netlify', 'vercel'];
      if (!allowed.includes(provider as DeployProvider)) {
        console.error(`\x1b[31m✖ Unknown provider "${provider}". Choose one of: ${allowed.join(', ')}\x1b[0m`);
        process.exit(1);
      }
      const preset = generateDeployPreset(provider as DeployProvider, {
        contentDir: options.contentDir,
        outputDir: options.output,
        branch: options.branch,
        cleanUrls: options.cleanUrls,
        baseUrl: options.baseUrl,
      });

      for (const file of preset.files) {
        const abs = path.resolve(file.path);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        fs.writeFileSync(abs, file.content, 'utf-8');
        console.log(`\x1b[32m✔ Created\x1b[0m \x1b[1m${abs}\x1b[0m`);
      }
      console.log(`\n\x1b[36m${preset.label} quick steps:\x1b[0m`);
      preset.quickSteps.forEach((step, idx) => console.log(`  ${idx + 1}. ${step}`));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\x1b[31m✖ Failed to generate deploy config:\x1b[0m ${msg}`);
      process.exit(1);
    }
  });

program.parse(process.argv);
