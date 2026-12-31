#!/usr/bin/env node
/**
 * Compiles Astro-style theme folders in `packages/voludoc-themes/themes/<id>/`
 * into browser-and-Node-safe TypeScript modules in `packages/voludoc-themes/src/`.
 *
 * Folder specification (matches `readThemeDefinitionFromFolder` in `@volulabs/voludoc`):
 *   themes/<id>/
 *     theme.yaml | theme.yml | theme.json   # meta, --volu-* tokens, options
 *     layouts/*.html                        # home.html, default.html, blog.html, post.html, ...
 *     components/**\/*.html                 # flat or nested subfolders (e.g. components/forms/NewsletterForm.html)
 *     styles/**\/*.css                      # auto-merged alphabetically
 *     scripts/**\/*.js                      # auto-merged alphabetically
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const themesSourceRoot = path.join(rootDir, 'packages', 'voludoc-themes', 'themes');
const outSrcRoot = path.join(rootDir, 'packages', 'voludoc-themes', 'src');
const outThemesDir = path.join(outSrcRoot, 'themes');

function collectFilesRecursive(dirPath, extPattern) {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    return [];
  }
  const collected = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collected.push(...collectFilesRecursive(fullPath, extPattern));
    } else if (entry.isFile() && extPattern.test(entry.name)) {
      collected.push(fullPath);
    }
  }
  return collected;
}

function readHtmlSubdir(dirPath, { lowercaseKeys = false } = {}) {
  const result = {};
  for (const filePath of collectFilesRecursive(dirPath, /\.html?$/i)) {
    const rawName = path.basename(filePath).replace(/\.html?$/i, '');
    const key = lowercaseKeys ? rawName.toLowerCase() : rawName;
    result[key] = fs.readFileSync(filePath, 'utf-8').trim();
  }
  return result;
}

function readMergedAssets(dirPath, rootNames, subdirName, extPattern) {
  const parts = [];
  for (const name of rootNames) {
    const candidate = path.join(dirPath, name);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const content = fs.readFileSync(candidate, 'utf-8').trim();
      if (content) parts.push(content);
    }
  }
  for (const filePath of collectFilesRecursive(path.join(dirPath, subdirName), extPattern)) {
    const content = fs.readFileSync(filePath, 'utf-8').trim();
    if (content) parts.push(content);
  }
  return parts.join('\n\n');
}

function toCamelExportName(id) {
  const camel = id.replace(/[-_]+([a-zA-Z0-9])/g, (_, ch) => ch.toUpperCase());
  return `${camel}Theme`;
}

function readThemeFolder(folderPath) {
  let config = {};
  const jsonPath = path.join(folderPath, 'theme.json');
  const yamlPath = path.join(folderPath, 'theme.yaml');
  const ymlPath = path.join(folderPath, 'theme.yml');

  if (fs.existsSync(jsonPath)) {
    config = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  } else if (fs.existsSync(yamlPath)) {
    config = YAML.parse(fs.readFileSync(yamlPath, 'utf-8')) || {};
  } else if (fs.existsSync(ymlPath)) {
    config = YAML.parse(fs.readFileSync(ymlPath, 'utf-8')) || {};
  }

  const folderName = path.basename(folderPath);
  const id = config.id || folderName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const name =
    config.name || folderName.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const styles = readMergedAssets(folderPath, ['style.css', 'styles.css'], 'styles', /\.css$/i);
  const scripts = readMergedAssets(folderPath, ['script.js', 'scripts.js'], 'scripts', /\.js$/i);
  const components = readHtmlSubdir(path.join(folderPath, 'components'), { lowercaseKeys: false });
  const layouts = readHtmlSubdir(path.join(folderPath, 'layouts'), { lowercaseKeys: true });

  if (!layouts.default) {
    const rootLayout = path.join(folderPath, 'layout.html');
    const rootTemplate = path.join(folderPath, 'template.html');
    if (fs.existsSync(rootLayout)) {
      layouts.default = fs.readFileSync(rootLayout, 'utf-8').trim();
    } else if (fs.existsSync(rootTemplate)) {
      layouts.default = fs.readFileSync(rootTemplate, 'utf-8').trim();
    }
  }

  const def = {
    id,
    name,
    description: config.description || `VoluDoc theme: ${name}`,
    ...(config.author ? { author: config.author } : {}),
    ...(config.version ? { version: config.version } : {}),
    category: config.category || 'docs',
    ...(config.extends ? { extends: config.extends } : {}),
    ...(config.tokens ? { tokens: config.tokens } : {}),
    ...(config.variables ? { variables: config.variables } : {}),
    ...(styles ? { styles } : {}),
    ...(scripts ? { scripts } : {}),
    ...(Object.keys(components).length > 0 ? { components } : {}),
    ...(Object.keys(layouts).length > 0 ? { layouts } : {}),
    ...(config.options ? { options: config.options } : {}),
  };

  return def;
}

function generateThemeTsModule(def, folderName) {
  const exportName = toCamelExportName(def.id);
  const serialized = JSON.stringify(def, null, 2);
  // Ensure narrow literal type for `category` so `defineTheme(...)` type-checks cleanly
  const typedSerialized = serialized.replace(
    /("category":\s*"[^"]+")/,
    '$1 as \'portfolio\' | \'docs\' | \'blog\' | \'minimal\' | \'landing\''
  );

  return [
    '/**',
    ` * AUTO-GENERATED from packages/voludoc-themes/themes/${folderName}/`,
    ' * Edit the modular .html, .css, .js, and theme.yaml files in that folder,',
    ' * then run `npm run build:themes` (also run automatically by `npm run build:packages`).',
    ' */',
    '',
    `export const ${exportName} = ${typedSerialized};`,
    '',
    `export default ${exportName};`,
    '',
  ].join('\n');
}

function generateIndexTs(compiledThemes) {
  const lines = [
    '/**',
    ' * @volulabs/voludoc-themes — Official & Community Theme Pack for VoluDoc.',
    ' * AUTO-GENERATED from packages/voludoc-themes/themes/* by scripts/compile-themes.mjs.',
    ' */',
    '',
  ];

  for (const t of compiledThemes) {
    lines.push(`import { ${t.exportName} } from './themes/${t.id}.js';`);
  }
  lines.push('');
  for (const t of compiledThemes) {
    lines.push(`export { ${t.exportName} } from './themes/${t.id}.js';`);
  }
  lines.push('');
  lines.push('export const themes = {');
  for (const t of compiledThemes) {
    lines.push(`  '${t.id}': ${t.exportName},`);
  }
  lines.push('};');
  lines.push('');
  lines.push('export default themes;');
  lines.push('');

  return lines.join('\n');
}

function main() {
  if (!fs.existsSync(themesSourceRoot)) {
    throw new Error(`Theme source directory not found: ${themesSourceRoot}`);
  }

  fs.mkdirSync(outThemesDir, { recursive: true });

  const themeDirs = fs
    .readdirSync(themesSourceRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  const compiled = [];
  const validFiles = new Set();

  for (const dirEntry of themeDirs) {
    const folderPath = path.join(themesSourceRoot, dirEntry.name);
    const def = readThemeFolder(folderPath);
    const exportName = toCamelExportName(def.id);
    const outFile = path.join(outThemesDir, `${def.id}.ts`);
    fs.writeFileSync(outFile, generateThemeTsModule(def, dirEntry.name), 'utf-8');
    validFiles.add(`${def.id}.ts`);
    compiled.push({
      id: def.id,
      name: def.name,
      exportName,
      components: Object.keys(def.components || {}).length,
      layouts: Object.keys(def.layouts || {}).length,
    });
  }

  // Remove stale generated files for deleted theme folders
  for (const existing of fs.readdirSync(outThemesDir)) {
    if (existing.endsWith('.ts') && !validFiles.has(existing)) {
      fs.rmSync(path.join(outThemesDir, existing), { force: true });
    }
  }

  fs.writeFileSync(path.join(outSrcRoot, 'index.ts'), generateIndexTs(compiled), 'utf-8');

  console.log(`\x1b[32m✔ Compiled ${compiled.length} folder theme(s) in @volulabs/voludoc-themes:\x1b[0m`);
  for (const t of compiled) {
    console.log(`  - ${t.id} (${t.name}: ${t.components} components, ${t.layouts} layouts)`);
  }
}

main();
