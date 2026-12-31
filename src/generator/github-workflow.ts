export interface GitHubPagesWorkflowOptions {
  branch?: string; // Default 'main'
  nodeVersion?: string; // Default '20'
  customDomain?: string;
}

/**
 * Generates production-ready GitHub Actions YAML for 1-click GitHub Pages deployment.
 */
export function generateGitHubPagesWorkflow(options: GitHubPagesWorkflowOptions = {}): string {
  const branch = options.branch || 'main';
  const nodeVersion = options.nodeVersion || '20';

  return `name: Deploy Content to GitHub Pages

on:
  push:
    branches:
      - ${branch}
  workflow_dispatch:

# Sets permissions of the GITHUB_TOKEN to allow deployment to GitHub Pages
permissions:
  contents: read
  pages: write
  id-token: write

# Allow one concurrent deployment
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

      - name: Install dependencies
        run: npm ci

      - name: Build site with Markdown Content Compiler
        run: npx tsx src/cli/index.ts export ./content --output ./public

      - name: Setup Pages
        uses: actions/configure-pages@v4

      - name: Upload Artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: './public'

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;
}
