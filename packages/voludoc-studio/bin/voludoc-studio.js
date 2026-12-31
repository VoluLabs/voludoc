#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function parseArgs(argv) {
  let port = 4173;
  let host = '127.0.0.1';
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if ((arg === '-p' || arg === '--port') && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(parsed) && parsed > 0) port = parsed;
    } else if ((arg === '-h' || arg === '--host') && argv[i + 1]) {
      host = argv[++i];
    } else if (arg === '--help') {
      console.log('Usage: voludoc-studio [--port 4173] [--host 127.0.0.1]');
      process.exit(0);
    }
  }
  return { port, host };
}

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('✖ VoluDoc Studio assets not found in:', distDir);
  process.exit(1);
}

const { port, host } = parseArgs(process.argv.slice(2));

const server = http.createServer((req, res) => {
  const rawUrl = (req.url || '/').split('?')[0].split('#')[0];
  let relPath = rawUrl;
  try {
    relPath = decodeURIComponent(rawUrl);
  } catch {
    // keep rawUrl
  }
  relPath = relPath.replace(/^\/+/, '') || 'index.html';

  const resolvedPath = path.resolve(distDir, relPath);
  const safeFile =
    (resolvedPath.startsWith(distDir + path.sep) || resolvedPath === distDir) &&
    fs.existsSync(resolvedPath) &&
    fs.statSync(resolvedPath).isFile()
      ? resolvedPath
      : path.join(distDir, 'index.html');

  const ext = path.extname(safeFile).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  });
  fs.createReadStream(safeFile).pipe(res);
});

server.listen(port, host, () => {
  const displayHost = host === '0.0.0.0' ? 'localhost' : host;
  console.log(`\n✨ VoluDoc Studio running at: http://${displayHost}:${port}/\n`);
});
