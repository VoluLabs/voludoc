/// <reference types="vite/client" />

/**
 * Studio Preset Registry — Lazy-loaded directly from real on-disk VoluDoc folders:
 * - `/tutorial/**` (single source of truth for the official VoluDoc Guide & Tutorial)
 * - `/examples/<preset-id>/**` (self-contained runnable VoluDoc example sites)
 *
 * Uses Vite's lazy `import.meta.glob(..., { query: '?raw', import: 'default' })` so
 * preset Markdown/YAML files are split into on-demand chunks rather than inflating the
 * initial Studio JS bundle.
 */

export interface PresetProject {
  id: string;
  name: string;
  description: string;
  /** Source directory prefix relative to workspace root (e.g. '/tutorial/' or '/examples/standard/') */
  sourcePrefix: string;
}

const tutorialLoaders = import.meta.glob<string>(
  '/tutorial/**/*.{md,markdown,yaml,yml,html,css,js,svg,json,txt}',
  { query: '?raw', import: 'default' }
);

const exampleLoaders = import.meta.glob<string>(
  '/examples/**/*.{md,markdown,yaml,yml,html,css,js,svg,json,txt}',
  { query: '?raw', import: 'default' }
);

const ALL_LOADERS: Record<string, () => Promise<string>> = {
  ...tutorialLoaders,
  ...exampleLoaders,
};

export const PRESET_PROJECTS: PresetProject[] = [
  {
    id: 'voludoc-official-tutorial',
    name: 'VoluDoc Official Guide (Just Write Tutorial)',
    description:
      'Complete 12-chapter interactive documentation & tutorial loaded directly from /tutorial/.',
    sourcePrefix: '/tutorial/',
  },
  {
    id: 'voludoc-landing',
    name: 'VoluDoc Landing Page (Product & Forms)',
    description:
      'Bilingual VoluDoc product landing site with split hero, CTA card, features, steps, newsletter signup, contact form, and blog.',
    sourcePrefix: '/examples/voludoc-landing/',
  },
  {
    id: 'portfolio-profile',
    name: 'Personal Profile & Portfolio (GitHub Pages)',
    description:
      'Hero profile avatar, biography, social media links, project showcases, and blog posts.',
    sourcePrefix: '/examples/portfolio-profile/',
  },
  {
    id: 'standard',
    name: 'Multi-Kind Docs & Blog Site',
    description:
      'Pages, Posts, and Collections with Virtual Navigation Groups and Queries.',
    sourcePrefix: '/examples/standard/',
  },
  {
    id: 'collections-showcase',
    name: 'Dynamic Collection Queries',
    description:
      'Multiple collections querying posts by category, tag, date range, with custom sorting and limits.',
    sourcePrefix: '/examples/collections-showcase/',
  },
  {
    id: 'zero-config',
    name: 'Zero-Config Filesystem Inferred',
    description:
      'No config.yaml. All sections, titles, and slugs inferred directly from folders and files.',
    sourcePrefix: '/examples/zero-config/',
  },
  {
    id: 'precedence-demo',
    name: 'Separation of Semantics vs Presentation',
    description:
      'Demonstrates that content semantics are owned by Markdown while navigation config controls presentation placement.',
    sourcePrefix: '/examples/precedence-demo/',
  },
];

const presetCache = new Map<string, Record<string, string>>();

/**
 * Lazily loads all files for a preset project and maps them under `content/<relativePath>`
 * for VoluDoc Studio's virtual filesystem compiler.
 */
export async function loadPresetFiles(presetId: string): Promise<Record<string, string>> {
  const cached = presetCache.get(presetId);
  if (cached) {
    return { ...cached };
  }

  const preset = PRESET_PROJECTS.find((p) => p.id === presetId);
  if (!preset) {
    throw new Error(`Unknown Studio preset: "${presetId}"`);
  }

  const matchingEntries = Object.entries(ALL_LOADERS)
    .filter(([filePath]) => filePath.startsWith(preset.sourcePrefix))
    .sort(([a], [b]) => a.localeCompare(b));

  const loadedPairs = await Promise.all(
    matchingEntries.map(async ([filePath, loader]) => {
      const relative = filePath.slice(preset.sourcePrefix.length);
      const rawContent = await loader();
      return [`content/${relative}`, rawContent] as const;
    })
  );

  const files: Record<string, string> = {};
  for (const [virtualPath, content] of loadedPairs) {
    files[virtualPath] = content;
  }

  presetCache.set(presetId, files);
  return { ...files };
}
