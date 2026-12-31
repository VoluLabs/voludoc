#!/usr/bin/env node
/**
 * Syncs the version across root package.json, @volulabs/voludoc,
 * voludoc (including its pinned @volulabs/voludoc dependency),
 * @volulabs/voludoc-studio, and the CLI --version banner.
 *
 * Usage:
 *   node scripts/sync-versions.mjs          # syncs from root package.json version
 *   node scripts/sync-versions.mjs 1.2.0    # sets all packages to 1.2.0
 *   node scripts/sync-versions.mjs v1.2.0   # strips leading "v" and sets 1.2.0
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJson(filePath, obj) {
  fs.writeFileSync(filePath, JSON.stringify(obj, null, 2) + '\n', 'utf-8');
}

const rootPkgPath = path.join(rootDir, 'package.json');
const rootPkg = readJson(rootPkgPath);

const rawArg = process.argv[2];
const targetVersion = (rawArg ? rawArg.replace(/^v/i, '') : rootPkg.version).trim();

if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(targetVersion)) {
  console.error(`✖ Invalid semver version: "${targetVersion}"`);
  process.exit(1);
}

// 1. Update root package.json
if (rootPkg.version !== targetVersion) {
  rootPkg.version = targetVersion;
  writeJson(rootPkgPath, rootPkg);
}

// 2. Update packages/voludoc-core/package.json (@volulabs/voludoc)
const corePkgPath = path.join(rootDir, 'packages', 'voludoc-core', 'package.json');
const corePkg = readJson(corePkgPath);
corePkg.version = targetVersion;
writeJson(corePkgPath, corePkg);

// 3. Update packages/voludoc/package.json (unscoped wrapper pinned to @volulabs/voludoc)
const wrapperPkgPath = path.join(rootDir, 'packages', 'voludoc', 'package.json');
const wrapperPkg = readJson(wrapperPkgPath);
wrapperPkg.version = targetVersion;
wrapperPkg.dependencies = {
  ...(wrapperPkg.dependencies || {}),
  '@volulabs/voludoc': targetVersion,
};
writeJson(wrapperPkgPath, wrapperPkg);

// 4. Update packages/voludoc-studio/package.json (@volulabs/voludoc-studio)
const studioPkgPath = path.join(rootDir, 'packages', 'voludoc-studio', 'package.json');
const studioPkg = readJson(studioPkgPath);
studioPkg.version = targetVersion;
writeJson(studioPkgPath, studioPkg);

// 5. Update packages/voludoc-themes/package.json (@volulabs/voludoc-themes)
const themesPkgPath = path.join(rootDir, 'packages', 'voludoc-themes', 'package.json');
if (fs.existsSync(themesPkgPath)) {
  const themesPkg = readJson(themesPkgPath);
  themesPkg.version = targetVersion;
  if (themesPkg.peerDependencies && themesPkg.peerDependencies['@volulabs/voludoc']) {
    themesPkg.peerDependencies['@volulabs/voludoc'] = `>=${targetVersion}`;
  }
  writeJson(themesPkgPath, themesPkg);
}

// 6. Keep CLI .version('...') in sync
const cliPath = path.join(rootDir, 'src', 'cli', 'index.ts');
if (fs.existsSync(cliPath)) {
  const cliSource = fs.readFileSync(cliPath, 'utf-8');
  const updatedCli = cliSource.replace(/(\.version\(['"])([^'"]+)(['"]\))/, `$1${targetVersion}$3`);
  if (updatedCli !== cliSource) {
    fs.writeFileSync(cliPath, updatedCli, 'utf-8');
  }
}

console.log(`✔ Synced all VoluLabs packages to version ${targetVersion}:`);
console.log(`  - @volulabs/voludoc@${targetVersion}`);
console.log(`  - voludoc@${targetVersion} (depends on @volulabs/voludoc@${targetVersion})`);
console.log(`  - @volulabs/voludoc-studio@${targetVersion}`);
console.log(`  - @volulabs/voludoc-themes@${targetVersion}`);
