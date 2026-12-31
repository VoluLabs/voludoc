#!/usr/bin/env node
/**
 * Builds all three publishable npm packages from the single VoluDoc repository:
 *   1. packages/voludoc-core   -> @volulabs/voludoc       (core engine + CLI, 3 tiny deps)
 *   2. packages/voludoc        -> voludoc                 (thin unscoped wrapper)
 *   3. packages/voludoc-studio -> @volulabs/voludoc-studio (optional visual UI Studio)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function run(cmd) {
  console.log(`\x1b[36m▸\x1b[0m ${cmd}`);
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' });
}

function copyLicense(pkgDir) {
  const src = path.join(rootDir, 'LICENSE');
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(pkgDir, 'LICENSE'));
  }
}

function ensureExecutable(filePath) {
  if (fs.existsSync(filePath)) {
    fs.chmodSync(filePath, 0o755);
  }
}

const coreDir = path.join(rootDir, 'packages', 'voludoc-core');
const wrapperDir = path.join(rootDir, 'packages', 'voludoc');
const studioDir = path.join(rootDir, 'packages', 'voludoc-studio');
const themesDir = path.join(rootDir, 'packages', 'voludoc-themes');

// 1. Clean previous package build outputs
fs.rmSync(path.join(coreDir, 'dist'), { recursive: true, force: true });
fs.rmSync(path.join(coreDir, 'bin'), { recursive: true, force: true });
fs.rmSync(path.join(studioDir, 'dist'), { recursive: true, force: true });
fs.rmSync(path.join(themesDir, 'dist'), { recursive: true, force: true });
fs.mkdirSync(path.join(coreDir, 'dist'), { recursive: true });
fs.mkdirSync(path.join(coreDir, 'bin'), { recursive: true });

// 2. Build @volulabs/voludoc library ESM bundle + CLI executable + TypeScript declarations
run(
  'npx esbuild src/index.ts --bundle --platform=node --format=esm --packages=external --outfile=packages/voludoc-core/dist/index.js'
);
run(
  'npx esbuild src/cli/index.ts --bundle --platform=node --format=esm --packages=external --outfile=packages/voludoc-core/bin/voludoc.js'
);
run('npx tsc -p tsconfig.core.json');
ensureExecutable(path.join(coreDir, 'bin', 'voludoc.js'));
copyLicense(coreDir);

// 3. Prepare unscoped `voludoc` wrapper package
ensureExecutable(path.join(wrapperDir, 'bin', 'voludoc.js'));
copyLicense(wrapperDir);

// 4. Compile Astro-style theme folders (`packages/voludoc-themes/themes/*`) -> ESM TS modules
run('node scripts/compile-themes.mjs');

// 5. Build @volulabs/voludoc-studio (Vite web bundle -> packages/voludoc-studio/dist)
run('npx vite build');
fs.cpSync(path.join(rootDir, 'dist'), path.join(studioDir, 'dist'), { recursive: true });
ensureExecutable(path.join(studioDir, 'bin', 'voludoc-studio.js'));
copyLicense(studioDir);

// 6. Build @volulabs/voludoc-themes (multi-component community theme pack)
run('npx tsc -p tsconfig.themes.json');
copyLicense(themesDir);

console.log('\n\x1b[32m✔ All 4 npm packages built successfully!\x1b[0m');
console.log('  1. packages/voludoc-core   (@volulabs/voludoc)');
console.log('  2. packages/voludoc        (voludoc)');
console.log('  3. packages/voludoc-studio (@volulabs/voludoc-studio)');
console.log('  4. packages/voludoc-themes (@volulabs/voludoc-themes)\n');
