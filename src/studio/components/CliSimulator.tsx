import React, { useState } from 'react';
import { Check, Copy, Play, RotateCcw, Terminal } from 'lucide-react';
import { compileContent } from '../../core/compiler.js';

interface CliSimulatorProps {
  virtualFiles: Record<string, string>;
}

export const CliSimulator: React.FC<CliSimulatorProps> = ({ virtualFiles }) => {
  const [command, setCommand] = useState('voludoc export ./content --theme docs');
  const [outputLines, setOutputLines] = useState<Array<{ text: string; type: 'cmd' | 'info' | 'success' | 'error' | 'json' | 'help' }>>([
    { text: '$ voludoc build ./content --output ./dist/content-manifest.json', type: 'cmd' },
    { text: 'ℹ Compiling Markdown content in /app/content...', type: 'info' },
    { text: '✔ Compilation succeeded in 18.4ms', type: 'success' },
    { text: '  - Site Title: Developer Platform', type: 'info' },
    { text: '  - Total Pages: 6 (1 hidden)', type: 'info' },
    { text: '  - Total Sections: 2', type: 'info' },
    { text: '  - Manifest Written: /app/dist/content-manifest.json', type: 'info' },
  ]);
  const [running, setRunning] = useState(false);

  const runCommand = async (cmdToRun: string) => {
    setRunning(true);
    const newLines = [...outputLines, { text: `$ ${cmdToRun}`, type: 'cmd' as const }];

    const trimmed = cmdToRun.trim();
    const isHelp =
      trimmed === 'voludoc --help' ||
      trimmed === 'voludoc -h' ||
      trimmed === 'voludoc' ||
      trimmed === 'voluwrite --help' ||
      trimmed === 'voluwrite -h' ||
      trimmed === 'voluwrite' ||
      trimmed === 'content-compiler --help' ||
      trimmed === 'content-compiler -h' ||
      trimmed === 'content-compiler';

    if (isHelp) {
      newLines.push({
        text: `Usage: voludoc|volu [options] [command]

VoluDoc — Just write. A content-first publishing tool that turns Markdown into beautiful websites.

Options:
  -V, --version                 output the version number
  -h, --help                    display help for command

Commands:
  init [options] [targetDir]    Scaffold a new documentation or site project with sample content
  serve [options] [contentDir]  Start a local live-reloading preview server for your Markdown
  build [options] <contentDir>  Compile a Markdown content folder into a JSON manifest & search index
  check [options] <contentDir>  Audit internal links, assets, and metadata quality without writing files
  export [options] <contentDir> Generate a complete, ready-to-deploy static HTML website
  watch [options] <contentDir>  Watch content folder and perform fast incremental recompilations
  help [command]                display help for command`,
        type: 'help',
      });
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed === 'voludoc --version' ||
      trimmed === 'voludoc -V' ||
      trimmed === 'voluwrite --version' ||
      trimmed === 'voluwrite -V' ||
      trimmed === 'content-compiler --version' ||
      trimmed === 'content-compiler -V'
    ) {
      newLines.push({ text: 'voludoc v0.1.0', type: 'info' });
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed.startsWith('voludoc init') ||
      trimmed.startsWith('voluwrite init') ||
      trimmed.startsWith('content-compiler init')
    ) {
      newLines.push({ text: '✨ Initializing new VoluDoc project in ./content...', type: 'info' });
      newLines.push({ text: '✔ Project successfully initialized with sample guides, config.yaml and Mermaid diagram!', type: 'success' });
      newLines.push({ text: 'Next steps:', type: 'info' });
      newLines.push({ text: '  npx voludoc serve .     (Start local preview server)', type: 'info' });
      newLines.push({ text: '  npx voludoc export .    (Generate production static site)', type: 'info' });
      newLines.push({ text: '  npx voludoc check .     (Audit links and assets)', type: 'info' });
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed.startsWith('voludoc serve') ||
      trimmed.startsWith('voluwrite serve') ||
      trimmed.startsWith('content-compiler serve')
    ) {
      newLines.push({ text: '⚡ VoluDoc Dev Server running at: http://localhost:3000/', type: 'success' });
      newLines.push({ text: '📁 Serving content from: /app/content', type: 'info' });
      newLines.push({ text: '👀 Live watching for edits...', type: 'info' });
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed.startsWith('voludoc export') ||
      trimmed.startsWith('voluwrite export') ||
      trimmed.startsWith('content-compiler export')
    ) {
      try {
        const t0 = performance.now();
        const result = await compileContent({
          contentDir: 'content',
          virtualFiles,
        });
        const elapsed = (performance.now() - t0).toFixed(1);
        const theme = trimmed.includes('-t docs') || trimmed.includes('--theme docs') ? 'docs' : 'portfolio';
        const hasWorkflow = trimmed.includes('--github-workflow');

        newLines.push({ text: `🚀 Generating static website with "${theme}" theme...`, type: 'info' });
        newLines.push({ text: `✔ Static website successfully generated in ${elapsed}ms!`, type: 'success' });
        newLines.push({ text: `  - Pages Rendered: ${result.manifest.stats.totalPages} HTML files`, type: 'info' });
        newLines.push({ text: `  - Theme Applied: ${theme === 'docs' ? 'Documentation & Knowledge Base' : 'Personal Profile & Portfolio'}`, type: 'info' });
        newLines.push({ text: `  - Output Folder: /app/public`, type: 'info' });
        if (hasWorkflow) {
          newLines.push({ text: `  - Workflow Created: .github/workflows/deploy.yml`, type: 'info' });
        }
        newLines.push({ text: `Ready to deploy to GitHub Pages, Netlify, or Vercel!`, type: 'success' });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        newLines.push({ text: `✖ Error during export:\n${msg}`, type: 'error' });
      }
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed.startsWith('voludoc init-gh-pages') ||
      trimmed.startsWith('voluwrite init-gh-pages') ||
      trimmed.startsWith('content-compiler init-gh-pages')
    ) {
      newLines.push({ text: `✔ GitHub Pages CI/CD workflow created at: /app/.github/workflows/deploy.yml`, type: 'success' });
      newLines.push({ text: `Push commits to main branch to trigger automatic zero-code deployment!`, type: 'info' });
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed.startsWith('voludoc check') ||
      trimmed.startsWith('voluwrite check') ||
      trimmed.startsWith('content-compiler check')
    ) {
      try {
        const t0 = performance.now();
        const result = await compileContent({
          contentDir: 'content',
          virtualFiles,
        });
        const elapsed = (performance.now() - t0).toFixed(1);
        const diags = result.manifest.diagnostics || [];
        const errors = diags.filter((d) => d.level === 'error').length;
        const warnings = diags.filter((d) => d.level === 'warning').length;

        newLines.push({ text: 'ℹ Auditing content directory in /app/content...', type: 'info' });
        if (diags.length === 0) {
          newLines.push({ text: `✔ Audit completed in ${elapsed}ms: 0 errors, 0 warnings. All links and assets valid!`, type: 'success' });
        } else {
          newLines.push({ text: `⚠ Audit completed in ${elapsed}ms: found ${errors} errors, ${warnings} warnings`, type: errors > 0 ? 'error' : 'info' });
          diags.forEach((d) => {
            newLines.push({
              text: `  [${d.level.toUpperCase()}] ${d.sourcePath || 'content'}${d.line ? `:${d.line}` : ''} - ${d.message} (${d.rule})`,
              type: d.level === 'error' ? 'error' : 'info',
            });
          });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        newLines.push({ text: `✖ Error during check:\n${msg}`, type: 'error' });
      }
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed.startsWith('voludoc watch') ||
      trimmed.startsWith('voluwrite watch') ||
      trimmed.startsWith('content-compiler watch')
    ) {
      newLines.push({ text: 'ℹ Initializing file watcher on /app/content...', type: 'info' });
      newLines.push({ text: '✔ Initial compilation completed (cache warm)', type: 'success' });
      newLines.push({ text: '👁 Watching for file changes (press Ctrl+C to stop)...', type: 'info' });
      newLines.push({ text: '  [change detected] content/index.md -> Incremental recompilation: 3.2ms (cache hit)', type: 'success' });
      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    if (
      trimmed.startsWith('voludoc build') ||
      trimmed.startsWith('voluwrite build') ||
      trimmed.startsWith('content-compiler build')
    ) {
      const isStdout = trimmed.includes('--stdout');
      const isSilent = trimmed.includes('--silent') || trimmed.includes('-s');
      const isGitHubFormat = trimmed.includes('--format github');

      try {
        const t0 = performance.now();
        const result = await compileContent({
          contentDir: 'content',
          virtualFiles,
        });
        const elapsed = (performance.now() - t0).toFixed(1);

        if (isStdout) {
          newLines.push({ text: JSON.stringify(result.manifest, null, 2), type: 'json' });
        } else if (isGitHubFormat) {
          result.manifest.diagnostics?.forEach((d) => {
            newLines.push({
              text: `::${d.level} file=${d.sourcePath || 'content'},line=${d.line || 1},title=${d.rule}::${d.message}`,
              type: 'info',
            });
          });
          newLines.push({ text: `✔ Completed build with GitHub Actions annotations in ${elapsed}ms`, type: 'success' });
        } else {
          if (!isSilent) {
            newLines.push({ text: 'ℹ Compiling Markdown content in /app/content...', type: 'info' });
            newLines.push({ text: `✔ Compilation succeeded in ${elapsed}ms`, type: 'success' });
            newLines.push({ text: `  - Site Title: ${result.manifest.title}`, type: 'info' });
            newLines.push({
              text: `  - Total Pages: ${result.manifest.stats.totalPages} (${result.manifest.stats.hiddenPages} hidden)`,
              type: 'info',
            });
            newLines.push({ text: `  - Total Sections: ${result.manifest.stats.totalSections}`, type: 'info' });
            newLines.push({
              text: `  - Search Records Indexed: ${result.manifest.searchIndex?.length || 0}`,
              type: 'info',
            });
            newLines.push({ text: `  - Diagnostics: ${result.manifest.diagnostics?.length || 0} issues`, type: 'info' });
            newLines.push({ text: `  - Output: ./dist/content-manifest.json`, type: 'info' });
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        newLines.push({ text: `✖ Error during content compilation:\n${msg}`, type: 'error' });
      }

      setOutputLines(newLines);
      setRunning(false);
      return;
    }

    newLines.push({ text: `Command not recognized: ${cmdToRun}. Try 'voludoc --help'`, type: 'error' });
    setOutputLines(newLines);
    setRunning(false);
  };

  const handlePresetCommand = (cmd: string) => {
    setCommand(cmd);
    runCommand(cmd);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 font-mono text-xs text-slate-200">
      {/* Terminal Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold text-slate-300">CLI Simulator (Commander v15)</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handlePresetCommand('voludoc export ./content --theme docs --github-workflow')}
            className="px-2 py-0.5 text-[11px] bg-emerald-950 hover:bg-emerald-900 text-emerald-300 rounded border border-emerald-700 font-semibold"
          >
            export ./content
          </button>
          <button
            type="button"
            onClick={() => handlePresetCommand('voludoc build ./content')}
            className="px-2 py-0.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700"
          >
            build ./content
          </button>
          <button
            type="button"
            onClick={() => handlePresetCommand('voludoc check ./content')}
            className="px-2 py-0.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-amber-300 rounded border border-slate-700"
          >
            check ./content
          </button>
          <button
            type="button"
            onClick={() => handlePresetCommand('voludoc serve ./content')}
            className="px-2 py-0.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded border border-slate-700"
          >
            serve ./content
          </button>
          <button
            type="button"
            onClick={() => handlePresetCommand('voludoc --help')}
            className="px-2 py-0.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700"
          >
            --help
          </button>
          <button
            type="button"
            onClick={() => setOutputLines([])}
            title="Clear terminal"
            className="p-1 text-slate-400 hover:text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Output Screen */}
      <div className="flex-1 p-4 overflow-y-auto space-y-1 select-text">
        {outputLines.map((line, idx) => {
          if (line.type === 'cmd') {
            return (
              <div key={idx} className="text-amber-400 font-semibold pt-1">
                {line.text}
              </div>
            );
          }
          if (line.type === 'success') {
            return (
              <div key={idx} className="text-emerald-400 font-medium">
                {line.text}
              </div>
            );
          }
          if (line.type === 'error') {
            return (
              <div key={idx} className="text-rose-400 font-medium whitespace-pre-wrap">
                {line.text}
              </div>
            );
          }
          if (line.type === 'json' || line.type === 'help') {
            return (
              <pre key={idx} className="text-slate-300 whitespace-pre font-mono text-[11px] py-1">
                {line.text}
              </pre>
            );
          }
          return (
            <div key={idx} className="text-slate-300">
              {line.text}
            </div>
          );
        })}
      </div>

      {/* Input Prompt Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!command.trim() || running) return;
          runCommand(command);
        }}
        className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2"
      >
        <span className="text-emerald-400 font-bold">$</span>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="content-compiler build ./content..."
          className="flex-1 bg-transparent border-none text-slate-100 text-xs focus:outline-none font-mono"
        />
        <button
          type="submit"
          disabled={running}
          className="flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold"
        >
          <Play className="w-3 h-3 fill-current" />
          Run
        </button>
      </form>
    </div>
  );
};
