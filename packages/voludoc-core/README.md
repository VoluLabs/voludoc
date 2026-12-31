# @volulabs/voludoc

The lightweight, zero-bloat core engine and CLI for **VoluDoc** by VoluLabs. Turn any folder of Markdown files into a fast, multilingual static website with built-in themes, search, syntax highlighting, SEO outputs, and live-reloading preview.

## Install

```bash
# Project install
npm install -D @volulabs/voludoc

# Global install
npm install -g @volulabs/voludoc
```

> Prefer the shorter unscoped name? Install `voludoc` (`npx voludoc serve`) — it automatically wraps this exact package.

## CLI Usage

Once installed, the CLI command is simply **`voludoc`** (or `volu`):

```bash
voludoc init my-docs
voludoc serve ./my-docs
voludoc export ./my-docs --output ./public
voludoc check ./my-docs --strict
```

## Optional Visual UI Studio

Want the browser-based visual editor and live theme switcher? Install `@volulabs/voludoc-studio` separately:

```bash
npx @volulabs/voludoc-studio
```

## Programmatic API

```ts
import { compileContent, generateStaticSite } from '@volulabs/voludoc';

const { manifest } = await compileContent({ contentDir: './docs' });
const site = generateStaticSite(manifest, { theme: 'docs' });
```
