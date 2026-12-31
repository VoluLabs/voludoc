---
kind: post
title: One --volu-* token contract across every theme
description: Customize brand color, surface tones, typography, and border radius once in config.yaml and carry them across any VoluDoc theme.
publishedAt: 2026-10-04
author: VoluLabs
tags:
  - themes
  - design-tokens
---

Every official and community VoluDoc theme reads from the same standardized `--volu-*` CSS custom property contract.

## Customize once in `config.yaml`

```yaml
theme: "@volulabs/voludoc-themes/landing"
themeConfig:
  tokens:
    accent: "#0f766e"
    accentHover: "#115e59"
    radius: "14px"
    dark:
      accent: "#2dd4bf"
```

Because every theme honors the same core variables (`--volu-bg`, `--volu-surface`, `--volu-surface-subtle`, `--volu-text`, `--volu-border`, `--volu-accent`), switching from a documentation hub to a product landing page preserves your brand identity automatically.
