import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { compileContent } from '../core/compiler.js';
import { generateStaticSite } from '../generator/site-generator.js';
import { resolveLocalThemeDir, resolveThemeAsync } from '../generator/theme-loader.js';

export interface ServeOptions {
  port?: number;
  host?: string;
  theme?: string;
  config?: string;
  customCss?: string;
  baseUrl?: string;
  liveReload?: boolean;
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

const LIVE_RELOAD_ENDPOINT = '/__voludoc_reload';

const LIVE_RELOAD_SNIPPET = `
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

function injectLiveReload(html: string): string {
  if (html.includes('</body>')) {
    return html.replace('</body>', `${LIVE_RELOAD_SNIPPET}\n</body>`);
  }
  return `${html}\n${LIVE_RELOAD_SNIPPET}`;
}

function escapeHtmlBasic(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function startDevServer(contentDir: string, options: ServeOptions = {}): Promise<http.Server> {
  const resolvedContentDir = path.resolve(contentDir);
  const port = options.port ?? 3000;
  const host = options.host || '0.0.0.0';
  const liveReloadEnabled = options.liveReload !== false;

  // In-memory site file map: path -> { content: string | Uint8Array, mimeType: string }
  let virtualSiteFiles = new Map<string, { content: string | Uint8Array; mimeType: string }>();
  const sseClients = new Set<http.ServerResponse>();

  const broadcastReload = () => {
    for (const client of sseClients) {
      try {
        client.write('data: reload\n\n');
      } catch {
        sseClients.delete(client);
      }
    }
  };

  let watchedThemeDir: string | undefined;
  let themeWatcher: fs.FSWatcher | null = null;
  let watchTimer: NodeJS.Timeout | null = null;

  const scheduleRebuild = (label: string) => {
    if (watchTimer) clearTimeout(watchTimer);
    watchTimer = setTimeout(() => {
      console.log(`\x1b[90m[change in ${label}]\x1b[0m Rebuilding site...`);
      build(true);
    }, 150);
  };

  const syncThemeWatcher = (themeDir?: string) => {
    const normalizedNext = themeDir ? path.resolve(themeDir) : undefined;
    // Skip separate watcher if themeDir lives inside resolvedContentDir (already recursively watched)
    const isInsideContentDir =
      normalizedNext &&
      (normalizedNext === resolvedContentDir ||
        normalizedNext.startsWith(resolvedContentDir + path.sep));
    const targetDir = isInsideContentDir ? undefined : normalizedNext;

    if (targetDir === watchedThemeDir) return;

    if (themeWatcher) {
      try {
        themeWatcher.close();
      } catch {
        // Ignore close errors
      }
      themeWatcher = null;
    }
    watchedThemeDir = targetDir;

    if (targetDir && fs.existsSync(targetDir)) {
      try {
        themeWatcher = fs.watch(targetDir, { recursive: true }, (_evt, filename) => {
          if (filename) {
            scheduleRebuild(`theme/${filename}`);
          }
        });
      } catch {
        // Recursive fs.watch may be unsupported on some virtual filesystems
      }
    }
  };

  const build = async (notifyClients = false) => {
    const t0 = performance.now();
    try {
      const compilation = await compileContent({
        contentDir: resolvedContentDir,
        configPath: options.config ? path.resolve(options.config) : undefined,
      });

      const configuredTheme =
        typeof compilation.manifest.siteConfig?.theme === 'string' && compilation.manifest.siteConfig.theme.trim()
          ? compilation.manifest.siteConfig.theme.trim()
          : undefined;
      const resolvedTheme = options.theme || configuredTheme || 'docs';
      const localThemeDir = resolveLocalThemeDir(resolvedTheme, resolvedContentDir);
      syncThemeWatcher(localThemeDir);

      const resolvedExternalTheme = await resolveThemeAsync(resolvedTheme, resolvedContentDir, {
        reload: true,
      });

      const site = generateStaticSite(compilation.manifest, {
        theme: resolvedTheme,
        customTheme: resolvedExternalTheme,
        customCss: options.customCss,
        baseUrl: options.baseUrl,
      });

      const newMap = new Map<string, { content: string | Uint8Array; mimeType: string }>();
      for (const file of site.files) {
        newMap.set(file.path, {
          content: file.content,
          mimeType: file.mimeType || MIME_TYPES[path.extname(file.path)] || 'application/octet-stream',
        });
      }

      virtualSiteFiles = newMap;
      const elapsed = (performance.now() - t0).toFixed(1);
      console.log(`\x1b[32m✔ Site compiled\x1b[0m (${site.files.length} files, ${site.stats.themeUsed} theme in ${elapsed}ms)`);
      if (notifyClients && liveReloadEnabled) {
        broadcastReload();
      }
    } catch (err: unknown) {
      console.error(`\x1b[31m✖ Compilation error:\x1b[0m`, err);
    }
  };

  await build(false);

  // Watch content directory for changes
  let watcher: fs.FSWatcher | null = null;
  if (fs.existsSync(resolvedContentDir)) {
    try {
      watcher = fs.watch(resolvedContentDir, { recursive: true }, (_evt, filename) => {
        if (filename) {
          scheduleRebuild(String(filename));
        }
      });
    } catch {
      // fs.watch recursive may be unsupported on some virtual filesystems
    }
  }

  const server = http.createServer((req, res) => {
    let reqUrl = req.url || '/';
    // Strip query strings and hash
    reqUrl = reqUrl.split('?')[0].split('#')[0];

    // Live-reload Server-Sent Events endpoint
    if (liveReloadEnabled && reqUrl === LIVE_RELOAD_ENDPOINT) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      sseClients.add(res);
      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    // Decode URI safely
    let decodedPath = reqUrl;
    try {
      decodedPath = decodeURIComponent(reqUrl);
    } catch {
      // Keep raw reqUrl on malformed encoding
    }

    // Normalize path
    let lookupPath = decodedPath.startsWith('/') ? decodedPath.slice(1) : decodedPath;
    if (lookupPath === '' || lookupPath.endsWith('/')) {
      lookupPath += 'index.html';
    }

    // Try direct lookup
    let file = virtualSiteFiles.get(lookupPath);

    // Try .html extension fallback (e.g., /guides/setup -> guides/setup.html)
    if (!file && !path.extname(lookupPath)) {
      file = virtualSiteFiles.get(`${lookupPath}.html`) || virtualSiteFiles.get(`${lookupPath}/index.html`);
    }

    // Also check on-disk content directory for raw asset requests (images, pdfs, etc.)
    if (!file) {
      const diskAssetPath = path.resolve(resolvedContentDir, lookupPath);
      if (
        (diskAssetPath.startsWith(resolvedContentDir + path.sep) || diskAssetPath === resolvedContentDir) &&
        fs.existsSync(diskAssetPath) &&
        fs.statSync(diskAssetPath).isFile()
      ) {
        const ext = path.extname(diskAssetPath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        const buffer = fs.readFileSync(diskAssetPath);
        res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
        res.end(buffer);
        return;
      }
    }

    if (file) {
      res.writeHead(200, {
        'Content-Type': file.mimeType,
        'Cache-Control': 'no-cache',
      });
      if (typeof file.content === 'string') {
        const isHtml = file.mimeType.includes('text/html');
        res.end(liveReloadEnabled && isHtml ? injectLiveReload(file.content) : file.content);
      } else {
        res.end(Buffer.from(file.content));
      }
    } else {
      const generated404 = virtualSiteFiles.get('404.html');
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      if (generated404 && typeof generated404.content === 'string') {
        res.end(liveReloadEnabled ? injectLiveReload(generated404.content) : generated404.content);
      } else {
        const safeUrl = escapeHtmlBasic(req.url || '/');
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

  server.on('close', () => {
    if (watchTimer) clearTimeout(watchTimer);
    if (watcher) {
      try {
        watcher.close();
      } catch {
        // Ignore close error
      }
    }
    if (themeWatcher) {
      try {
        themeWatcher.close();
      } catch {
        // Ignore close error
      }
    }
    for (const client of sseClients) {
      try {
        client.end();
      } catch {
        // Ignore
      }
    }
    sseClients.clear();
  });

  return new Promise((resolve) => {
    server.listen(port, host, () => {
      const addr = server.address();
      const boundPort = typeof addr === 'object' && addr ? addr.port : port;
      console.log(`\n\x1b[36m⚡ VoluDoc Dev Server running at:\x1b[0m \x1b[1m\x1b[32mhttp://${host === '0.0.0.0' ? 'localhost' : host}:${boundPort}/\x1b[0m`);
      console.log(`\x1b[90m📁 Serving content from:\x1b[0m ${resolvedContentDir}`);
      if (watchedThemeDir) {
        console.log(`\x1b[90m🎨 Watching theme folder:\x1b[0m ${watchedThemeDir}`);
      }
      console.log(`\x1b[90m👀 Live watching for edits (browser auto-reload enabled)...\x1b[0m\n`);
      resolve(server);
    });
  });
}
