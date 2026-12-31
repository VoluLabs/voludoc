---
layout: newsletter
title: VoluDoc Release Newsletter
description: Occasional notes when major VoluDoc releases, design-token upgrades, or new community themes ship.
newsletterForm:
  provider: mailto
  email: hello@volulabs.dev
  emailPlaceholder: you@domain.com
  buttonLabel: Subscribe to updates
  subject: VoluDoc Newsletter Signup
  successMessage: Thanks for subscribing! Swap provider/action in newsletter.md to connect Buttondown, Kit, Beehiiv, or Formspree.
  note: Zero spam · Unsubscribe anytime
---

## How static newsletter forms work in VoluDoc

VoluDoc generates 100% static HTML, so you never need to run a server to collect newsletter signups. Point `newsletterForm.action` in your frontmatter to any hosted newsletter endpoint:

```yaml
newsletterForm:
  action: https://buttondown.com/api/emails/embed-subscribe/your-handle
  mode: post
  emailPlaceholder: you@domain.com
  buttonLabel: Subscribe
```

Supported out of the box:
- **Buttondown, Kit (ConvertKit), Beehiiv, MailerLite** via `action` + `mode: post` or `mode: ajax`
- **Formspree & Web3Forms** via `action` + `mode: ajax` (with inline confirmation)
- **Netlify Forms** via `provider: netlify`
- **Zero-backend fallback** via `provider: mailto` + `email`

## Recent issues

- [Why VoluDoc puts Markdown ahead of frameworks](posts/just-write-philosophy.md)
- [One --volu-* token contract across every theme](posts/design-tokens-and-themes.md)
