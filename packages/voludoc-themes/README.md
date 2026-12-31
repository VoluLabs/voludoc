# @volulabs/voludoc-themes

Optional, plug-and-play themes for **VoluDoc** by VoluLabs.

VoluDoc's core philosophy is simple: **focus on writing Markdown.** Themes are a complementary convenience layer so you can pick a polished presentation and swap looks anytime without touching your content.

## Included Themes

| Theme | Usage in `config.yaml` | Best For | Overridable Components |
| --- | --- | --- | --- |
| **Editorial Magazine** | `theme: "@volulabs/voludoc-themes/magazine"` | Blogs, engineering journals, publications | `Header`, `Hero`, `ArticleCard`, `TagList`, `Footer` |
| **Product Changelog** | `theme: "@volulabs/voludoc-themes/changelog"` | Release notes, product updates | `ReleaseHeader`, `ReleaseEntry`, `Footer` |
| **Landing Page** | `theme: "@volulabs/voludoc-themes/landing"` | Products, open-source projects, small businesses | `Header`, `Hero`, `FeatureGrid`, `StepsSection`, `NewsletterForm`, `ContactForm`, `CtaBand`, `AboutSection`, `BlogPreview`, `Footer` |

## Install & Use

```bash
npm install -D @volulabs/voludoc @volulabs/voludoc-themes
```

In your site's `config.yaml`:

```yaml
title: My Engineering Journal
theme: "@volulabs/voludoc-themes/magazine"
```

## Customize Brand Colors & Typography (`--volu-*` Design Tokens)

Every VoluDoc theme honors the standardized `--volu-*` design-token contract. Set your brand colors, fonts, or border radius once in `config.yaml` and switch themes anytime:

```yaml
title: My Engineering Journal
theme: "@volulabs/voludoc-themes/magazine"
themeConfig:
  tokens:
    accent: "#e11d48"
    fontSans: "'Inter', system-ui, sans-serif"
    radius: "12px"
    dark:
      accent: "#fb7185"
```

## Optional Component Overrides

Need to tweak just one piece without forking a theme? Drop a matching `.html` file into your site's `components/` or `.voludoc/overrides/` folder:

```html
<!-- components/Footer.html -->
<footer class="mag-footer">
  <div class="mag-footer-inner">
    <span>&copy; {{year}} {{siteTitle}} — Built by our team</span>
  </div>
</footer>
```

VoluDoc automatically swaps only `<Footer />` while keeping the rest of the theme intact.

## Contributing a Theme

See [CONTRIBUTING.md](./CONTRIBUTING.md) to submit a new theme to `@volulabs/voludoc-themes` or publish your own `voludoc-theme-*` npm package.
