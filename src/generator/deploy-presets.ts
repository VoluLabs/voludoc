export type DeployProvider = 'github-pages' | 'cloudflare' | 'netlify' | 'vercel';

export interface DeployPresetOptions {
  contentDir?: string;
  outputDir?: string;
  branch?: string;
  nodeVersion?: string;
  cleanUrls?: boolean;
  baseUrl?: string;
  customDomain?: string;
  redirects?: Record<string, string>;
}

export interface DeployPresetFile {
  path: string;
  content: string;
  language: 'yaml' | 'toml' | 'json' | 'text';
}

export interface DeployPresetResult {
  provider: DeployProvider;
  label: string;
  description: string;
  files: DeployPresetFile[];
  quickSteps: string[];
}

export function generateDeployPreset(
  provider: DeployProvider,
  options: DeployPresetOptions = {}
): DeployPresetResult {
  const contentDir = options.contentDir || './content';
  const outputDir = options.outputDir || './public';
  const branch = options.branch || 'main';
  const nodeVersion = options.nodeVersion || '20';
  const cleanUrlsFlag = options.cleanUrls ? ' --clean-urls' : '';
  const baseUrlFlag = options.baseUrl && options.baseUrl !== '/' ? ` --base-url ${options.baseUrl}` : '';
  const buildCmd = `npx voludoc export ${contentDir} --output ${outputDir}${cleanUrlsFlag}${baseUrlFlag}`;

  if (provider === 'github-pages') {
    const workflow = `name: Deploy VoluDoc Site to GitHub Pages

on:
  push:
    branches:
      - ${branch}
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: 'pages'
  cancel-in-progress: true

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '${nodeVersion}'

      - name: Validate content & links
        run: npx voludoc check ${contentDir}

      - name: Build static site
        run: ${buildCmd}

      - name: Setup Pages
        uses: actions/configure-pages@v4

      - name: Upload Artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: '${outputDir}'

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;
    return {
      provider,
      label: 'GitHub Pages',
      description: 'Automated GitHub Actions workflow with content validation on every push.',
      files: [{ path: '.github/workflows/deploy.yml', content: workflow, language: 'yaml' }],
      quickSteps: [
        'Push your repository with .github/workflows/deploy.yml to GitHub.',
        'Go to Repository Settings -> Pages -> Source -> select "GitHub Actions".',
        'Every push to main validates links and publishes automatically.',
      ],
    };
  }

  if (provider === 'netlify') {
    const redirectBlocks = options.redirects
      ? Object.entries(options.redirects)
          .map(
            ([from, to]) =>
              `\n[[redirects]]\n  from = "${from.startsWith('/') ? from : `/${from}`}"\n  to = "${to}"\n  status = 301`
          )
          .join('\n')
      : '';

    const netlifyToml = `[build]
  command = "${buildCmd}"
  publish = "${outputDir.replace(/^\.\//, '')}"

[build.environment]
  NODE_VERSION = "${nodeVersion}"

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
${redirectBlocks}
`;
    return {
      provider,
      label: 'Netlify',
      description: 'Zero-config netlify.toml with build command, security headers, and 301 redirects.',
      files: [{ path: 'netlify.toml', content: netlifyToml, language: 'toml' }],
      quickSteps: [
        'Save netlify.toml in your repository root.',
        'Connect your repo in Netlify — build command and publish folder are detected automatically.',
        'Or drag-and-drop the exported static ZIP directly into Netlify Drop.',
      ],
    };
  }

  if (provider === 'vercel') {
    const vercelRedirects = options.redirects
      ? Object.entries(options.redirects).map(([from, to]) => ({
          source: from.startsWith('/') ? from : `/${from}`,
          destination: to,
          permanent: true,
        }))
      : undefined;

    const vercelConfig: Record<string, unknown> = {
      buildCommand: buildCmd,
      outputDirectory: outputDir.replace(/^\.\//, ''),
      cleanUrls: Boolean(options.cleanUrls),
      ...(vercelRedirects && vercelRedirects.length > 0 ? { redirects: vercelRedirects } : {}),
    };

    return {
      provider,
      label: 'Vercel',
      description: 'Production vercel.json with clean URLs, redirects, and static output mapping.',
      files: [{ path: 'vercel.json', content: JSON.stringify(vercelConfig, null, 2) + '\n', language: 'json' }],
      quickSteps: [
        'Save vercel.json in your repository root.',
        'Import the repository in Vercel or run `npx vercel --prod`.',
        'Vercel builds your Markdown site and serves static HTML at the edge.',
      ],
    };
  }

  // Cloudflare Pages
  const cfRedirectsLines = options.redirects
    ? Object.entries(options.redirects).map(([from, to]) => `${from.startsWith('/') ? from : `/${from}`} ${to} 301`)
    : [];
  const wranglerConfig = {
    name: 'voludoc-site',
    compatibility_date: '2026-01-01',
    assets: {
      directory: outputDir,
      not_found_handling: '404-page',
    },
  };
  const files: DeployPresetFile[] = [
    { path: 'wrangler.jsonc', content: JSON.stringify(wranglerConfig, null, 2) + '\n', language: 'json' },
  ];
  if (cfRedirectsLines.length > 0) {
    files.push({
      path: `${outputDir.replace(/^\.\//, '')}/_redirects`,
      content: cfRedirectsLines.join('\n') + '\n',
      language: 'text',
    });
  }

  return {
    provider: 'cloudflare',
    label: 'Cloudflare Pages',
    description: 'Edge-ready Cloudflare Pages / Workers Static Assets config with custom 404 support.',
    files,
    quickSteps: [
      `Set Build command to: ${buildCmd}`,
      `Set Build output directory to: ${outputDir.replace(/^\.\//, '')}`,
      'Or deploy directly from CLI with `npx wrangler deploy` using wrangler.jsonc.',
    ],
  };
}
