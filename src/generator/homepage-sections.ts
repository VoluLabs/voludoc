import { escapeHtml } from './markdown-to-html.js';

export type HomepageSectionType =
  | 'hero'
  | 'logos'
  | 'stats'
  | 'features'
  | 'split'
  | 'steps'
  | 'testimonials'
  | 'pricing'
  | 'faq'
  | 'gallery'
  | 'about'
  | 'blog'
  | 'cta'
  | 'contact';

export type HomepageSectionTone = 'default' | 'muted';

export interface HomepageSectionBase {
  type: HomepageSectionType;
  id?: string;
  hidden?: boolean;
  tone?: HomepageSectionTone;
}

export interface HeroSectionData extends HomepageSectionBase {
  type: 'hero';
  eyebrow?: string;
  headline: string;
  highlight?: string;
  lead?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  image?: string;
  imageAlt?: string;
  card?: {
    title?: string;
    text?: string;
    primaryLabel?: string;
    primaryHref?: string;
    secondaryLabel?: string;
    secondaryHref?: string;
    note?: string;
  };
}

export interface LogosSectionData extends HomepageSectionBase {
  type: 'logos';
  title?: string;
  items: Array<{ name: string; subtitle?: string; url?: string; logo?: string }>;
}

export interface StatsSectionData extends HomepageSectionBase {
  type: 'stats';
  title?: string;
  subtitle?: string;
  items: Array<{ value: string; label: string; detail?: string }>;
}

export interface FeaturesSectionData extends HomepageSectionBase {
  type: 'features';
  title?: string;
  subtitle?: string;
  columns?: 2 | 3;
  items: Array<{ label?: string; title: string; text: string; linkLabel?: string; linkHref?: string }>;
}

export interface SplitSectionData extends HomepageSectionBase {
  type: 'split';
  eyebrow?: string;
  title: string;
  text: string;
  bullets?: string[];
  image?: string;
  imageAlt?: string;
  imageSide?: 'right' | 'left';
  buttonLabel?: string;
  buttonHref?: string;
}

export interface StepsSectionData extends HomepageSectionBase {
  type: 'steps';
  title?: string;
  subtitle?: string;
  items: Array<{ step?: string; title: string; text: string }>;
  callout?: {
    title?: string;
    text?: string;
    linkLabel?: string;
    linkHref?: string;
  };
}

export interface TestimonialsSectionData extends HomepageSectionBase {
  type: 'testimonials';
  title?: string;
  subtitle?: string;
  items: Array<{ quote: string; author: string; role?: string }>;
}

export interface PricingSectionData extends HomepageSectionBase {
  type: 'pricing';
  title?: string;
  subtitle?: string;
  plans: Array<{
    name: string;
    price: string;
    period?: string;
    description?: string;
    featured?: boolean;
    features: string[];
    buttonLabel?: string;
    buttonHref?: string;
  }>;
}

export interface FaqSectionData extends HomepageSectionBase {
  type: 'faq';
  title?: string;
  subtitle?: string;
  items: Array<{ question: string; answer: string }>;
}

export interface GallerySectionData extends HomepageSectionBase {
  type: 'gallery';
  title?: string;
  subtitle?: string;
  columns?: 2 | 3;
  items: Array<{ image: string; caption?: string; alt?: string; href?: string }>;
}

export interface AboutSectionData extends HomepageSectionBase {
  type: 'about';
  role?: string;
  title?: string;
  initials?: string;
  photo?: string;
  photoAlt?: string;
  paragraphs: string[];
  signature?: string;
}

export interface BlogSectionData extends HomepageSectionBase {
  type: 'blog';
  title?: string;
  subtitle?: string;
  limit?: number;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface CtaSectionData extends HomepageSectionBase {
  type: 'cta';
  title: string;
  text?: string;
  buttonLabel?: string;
  buttonHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  note?: string;
  newsletter?: {
    provider?: string;
    action?: string;
    email?: string;
    emailPlaceholder?: string;
    buttonLabel?: string;
    subject?: string;
    successMessage?: string;
  };
}

export interface ContactSectionData extends HomepageSectionBase {
  type: 'contact';
  title?: string;
  subtitle?: string;
  provider?: 'mailto' | 'formspree' | 'web3forms' | 'netlify' | 'custom';
  action?: string;
  email?: string;
  accessKey?: string;
  buttonLabel?: string;
  note?: string;
}

export type HomepageSection =
  | HeroSectionData
  | LogosSectionData
  | StatsSectionData
  | FeaturesSectionData
  | SplitSectionData
  | StepsSectionData
  | TestimonialsSectionData
  | PricingSectionData
  | FaqSectionData
  | GallerySectionData
  | AboutSectionData
  | BlogSectionData
  | CtaSectionData
  | ContactSectionData;

export interface SectionCatalogItem {
  type: HomepageSectionType;
  label: string;
  category: 'Hero & Intro' | 'Features & Proof' | 'Conversion & Forms' | 'Content & Story';
  description: string;
}

export const HOMEPAGE_SECTION_CATALOG: SectionCatalogItem[] = [
  {
    type: 'hero',
    label: 'Hero Banner',
    category: 'Hero & Intro',
    description: 'Main headline, intro text, primary actions, and an optional side card or hero image.',
  },
  {
    type: 'logos',
    label: 'Partner & Trust Bar',
    category: 'Hero & Intro',
    description: 'Clean horizontal strip of partner names, publications, or client logos.',
  },
  {
    type: 'stats',
    label: 'Key Metrics',
    category: 'Features & Proof',
    description: '3–4 bold numbers with short captions to highlight traction or milestones.',
  },
  {
    type: 'features',
    label: 'Feature Grid',
    category: 'Features & Proof',
    description: '2- or 3-column grid of product benefits, services, or capabilities.',
  },
  {
    type: 'split',
    label: 'Image & Text Spotlight',
    category: 'Features & Proof',
    description: 'Side-by-side visual and story block with checklist highlights and CTA link.',
  },
  {
    type: 'steps',
    label: 'How It Works (Steps)',
    category: 'Features & Proof',
    description: 'Numbered step-by-step walkthrough with an optional summary callout.',
  },
  {
    type: 'testimonials',
    label: 'Testimonials',
    category: 'Features & Proof',
    description: 'Reader or customer quotes with author name and role.',
  },
  {
    type: 'pricing',
    label: 'Pricing & Plans',
    category: 'Conversion & Forms',
    description: 'Clear 2- or 3-tier plan comparison with featured tier highlight and buttons.',
  },
  {
    type: 'cta',
    label: 'Call to Action / Newsletter',
    category: 'Conversion & Forms',
    description: 'Centered announcement band with action buttons or a static newsletter signup.',
  },
  {
    type: 'contact',
    label: 'Contact Form',
    category: 'Conversion & Forms',
    description: 'Static-ready contact form supporting mailto, Formspree, Web3Forms, or Netlify.',
  },
  {
    type: 'faq',
    label: 'FAQ Accordion',
    category: 'Content & Story',
    description: 'Expandable questions and answers using native zero-JS disclosures.',
  },
  {
    type: 'gallery',
    label: 'Image Gallery',
    category: 'Content & Story',
    description: 'Responsive 2- or 3-column showcase for screenshots, photos, or portfolio work.',
  },
  {
    type: 'about',
    label: 'About / Founder Story',
    category: 'Content & Story',
    description: 'Portrait or monogram beside your story, mission paragraphs, and signature.',
  },
  {
    type: 'blog',
    label: 'Latest Blog Posts',
    category: 'Content & Story',
    description: 'Automatically displays your most recent published posts with links and dates.',
  },
];

export function createDefaultSection(type: HomepageSectionType): HomepageSection {
  switch (type) {
    case 'hero':
      return {
        type: 'hero',
        eyebrow: 'Welcome',
        headline: 'Build a clear, fast website from your ideas.',
        highlight: 'Simple to edit, effortless to maintain, and ready to publish anywhere.',
        lead: 'Customize this headline, swap out the button links, or add a side card—everything stays crisp on desktop and mobile.',
        primaryLabel: 'Get started',
        primaryHref: '#features',
        secondaryLabel: 'Learn more',
        secondaryHref: '#about',
      };
    case 'logos':
      return {
        type: 'logos',
        title: 'Trusted by independent teams and studios',
        items: [
          { name: 'Northstar Labs' },
          { name: 'Fieldwork Press' },
          { name: 'Cinder Studio' },
          { name: 'Harbor & Pine' },
          { name: 'Linearity Co.' },
        ],
      };
    case 'stats':
      return {
        type: 'stats',
        title: 'Built for reliability and speed',
        items: [
          { value: '99.9%', label: 'Uptime', detail: 'Served as pure static HTML' },
          { value: '< 100ms', label: 'Page loads', detail: 'No heavy client bundles' },
          { value: '10+', label: 'Ready themes', detail: 'Switch looks anytime' },
          { value: '100%', label: 'Content ownership', detail: 'Plain Markdown & YAML' },
        ],
      };
    case 'features':
      return {
        type: 'features',
        id: 'features',
        title: 'Everything you need, nothing in the way',
        subtitle: 'Clean, practical building blocks designed for clarity.',
        columns: 3,
        items: [
          {
            label: '01',
            title: 'Simple visual editing',
            text: 'Update text, reorder sections, and add new blocks without touching HTML or CSS.',
          },
          {
            label: '02',
            title: 'Fast on every device',
            text: 'Every section adapts naturally to laptops, tablets, and phones in light or dark mode.',
          },
          {
            label: '03',
            title: 'Publish anywhere',
            text: 'Export a self-contained static site ready for GitHub Pages, Cloudflare, Netlify, or Vercel.',
          },
        ],
      };
    case 'split':
      return {
        type: 'split',
        eyebrow: 'Spotlight',
        title: 'Show your work alongside a clear story',
        text: 'Pair a screenshot, product photo, or diagram with concise points so visitors immediately understand what makes your offering different.',
        bullets: [
          'Flip image alignment left or right in one click',
          'Add bullet highlights for quick scanning',
          'Link directly to a product page, guide, or booking form',
        ],
        imageSide: 'right',
        buttonLabel: 'Explore details',
        buttonHref: '#contact',
      };
    case 'steps':
      return {
        type: 'steps',
        id: 'how-it-works',
        title: 'How it works',
        subtitle: 'Three simple steps from idea to live site.',
        items: [
          { step: '1', title: 'Choose your sections', text: 'Pick the blocks that match your message and drag them into order.' },
          { step: '2', title: 'Add your words & links', text: 'Fill in headlines, descriptions, and buttons with live preview.' },
          { step: '3', title: 'Export and go live', text: 'Download your site or deploy directly to your preferred static host.' },
        ],
      };
    case 'testimonials':
      return {
        type: 'testimonials',
        id: 'testimonials',
        title: 'What people are saying',
        subtitle: 'Real feedback from readers, customers, and partners.',
        items: [
          {
            quote: 'We launched our new site in an afternoon and can finally update the homepage ourselves without waiting on an agency.',
            author: 'Maya Lin',
            role: 'Founder, Fieldwork Press',
          },
          {
            quote: 'Clean typography, instant loading, and zero maintenance headaches. Easily the calmest publishing workflow we have used.',
            author: 'Daniel Okafor',
            role: 'Product Lead, Northstar Labs',
          },
          {
            quote: 'Switching themes while keeping all our pages and blog posts intact saved us weeks of redesign work.',
            author: 'Elena Novak',
            role: 'Managing Editor, Harbor Notes',
          },
        ],
      };
    case 'pricing':
      return {
        type: 'pricing',
        id: 'pricing',
        title: 'Simple, transparent pricing',
        subtitle: 'Start small and grow at your own pace.',
        plans: [
          {
            name: 'Starter',
            price: '$0',
            period: '/ month',
            description: 'Everything you need for a personal site or documentation hub.',
            features: ['Unlimited pages & posts', 'All built-in themes', 'Offline search & RSS'],
            buttonLabel: 'Start free',
            buttonHref: '#contact',
          },
          {
            name: 'Team',
            price: '$29',
            period: '/ month',
            description: 'Ideal for growing products, agencies, and client publications.',
            featured: true,
            features: ['Custom domain setup', 'Multilingual sites', 'Priority support & reviews'],
            buttonLabel: 'Choose Team',
            buttonHref: '#contact',
          },
          {
            name: 'Studio',
            price: '$99',
            period: '/ month',
            description: 'Tailored design tokens and dedicated onboarding for organizations.',
            features: ['Bespoke theme styling', 'Migration assistance', 'Direct engineering channel'],
            buttonLabel: 'Contact us',
            buttonHref: '#contact',
          },
        ],
      };
    case 'faq':
      return {
        type: 'faq',
        id: 'faq',
        title: 'Frequently asked questions',
        subtitle: 'Quick answers to common questions before getting started.',
        items: [
          {
            question: 'Do I need to know how to code to update my homepage?',
            answer: 'No. Use the Visual Builder to add, hide, reorder, and edit sections with instant live preview.',
          },
          {
            question: 'Where can I host the finished website?',
            answer: 'Because the output is pure static HTML and CSS, you can host it for free on GitHub Pages, Cloudflare Pages, Netlify, or Vercel.',
          },
          {
            question: 'Can I switch themes later without rewriting my content?',
            answer: 'Yes. Your homepage sections and articles live in plain Markdown files, so switching themes preserves all your content.',
          },
        ],
      };
    case 'gallery':
      return {
        type: 'gallery',
        id: 'gallery',
        title: 'Showcase',
        subtitle: 'Highlight product screens, photography, or recent work.',
        columns: 3,
        items: [
          { image: '', caption: 'Drop or paste an image into your workspace and enter its path here.', alt: 'Showcase item 1' },
          { image: '', caption: 'Add a second visual with a short, descriptive caption.', alt: 'Showcase item 2' },
          { image: '', caption: 'Optional links let visitors click through to a case study.', alt: 'Showcase item 3' },
        ],
      };
    case 'about':
      return {
        type: 'about',
        id: 'about',
        role: 'About us',
        title: 'Our story',
        initials: 'VS',
        paragraphs: [
          'Share why you started, who you help, and what principles guide your work.',
          'Keep it personal and direct—readers love knowing the real people behind a site.',
        ],
        signature: 'The Team',
      };
    case 'blog':
      return {
        type: 'blog',
        id: 'blog',
        title: 'Latest articles',
        subtitle: 'Recent updates, guides, and stories from our blog.',
        limit: 3,
      };
    case 'cta':
      return {
        type: 'cta',
        id: 'cta',
        title: 'Ready to get started?',
        text: 'Publish a fast, clean website today—or subscribe for occasional updates.',
        buttonLabel: 'Get in touch',
        buttonHref: '#contact',
        note: 'No lock-in · Export anytime',
      };
    case 'contact':
      return {
        type: 'contact',
        id: 'contact',
        title: 'Get in touch',
        subtitle: 'Send a note and we will reply within one business day.',
        provider: 'mailto',
        email: 'hello@example.com',
        buttonLabel: 'Send message',
        note: 'Works statically with mailto, Formspree, Web3Forms, or Netlify Forms.',
      };
  }
}

export interface HomepagePostPreview {
  title: string;
  href: string;
  description?: string;
  date?: string;
  author?: string;
  readingTime?: string;
}

/**
 * Extracts normalized HomepageSection[] from page frontmatter.
 * - If `frontmatter.sections` is an array, returns it directly.
 * - Otherwise, converts legacy Landing theme keys (`hero`, `features`, `steps`, `ctaBand`, `about`, `showLatestPosts`)
 *   into an equivalent ordered section list so existing sites can be edited in the Visual Builder seamlessly.
 */
export function extractSectionsFromFrontmatter(
  frontmatter: Record<string, unknown> | undefined
): HomepageSection[] {
  if (!frontmatter || typeof frontmatter !== 'object') return [];

  if (Array.isArray(frontmatter.sections)) {
    return frontmatter.sections.filter(
      (s): s is HomepageSection => Boolean(s && typeof s === 'object' && typeof (s as { type?: unknown }).type === 'string')
    );
  }

  const legacy: HomepageSection[] = [];

  if (frontmatter.hero && typeof frontmatter.hero === 'object') {
    const h = frontmatter.hero as Record<string, unknown>;
    legacy.push({
      type: 'hero',
      eyebrow: h.eyebrow ? String(h.eyebrow) : undefined,
      headline: h.headline ? String(h.headline) : String(frontmatter.title || 'Welcome'),
      highlight: h.highlight ? String(h.highlight) : undefined,
      lead: h.lead ? String(h.lead) : undefined,
      primaryLabel: h.primaryLabel ? String(h.primaryLabel) : undefined,
      primaryHref: h.primaryHref ? String(h.primaryHref) : undefined,
      secondaryLabel: h.secondaryLabel ? String(h.secondaryLabel) : undefined,
      secondaryHref: h.secondaryHref ? String(h.secondaryHref) : undefined,
      image: h.image ? String(h.image) : undefined,
      imageAlt: h.imageAlt ? String(h.imageAlt) : undefined,
      card: h.card && typeof h.card === 'object' ? (h.card as HeroSectionData['card']) : undefined,
    });
  }

  if (frontmatter.features && typeof frontmatter.features === 'object') {
    const f = frontmatter.features as Record<string, unknown>;
    if (Array.isArray(f.items) && f.items.length > 0) {
      legacy.push({
        type: 'features',
        id: 'features',
        tone: 'muted',
        title: f.title ? String(f.title) : undefined,
        subtitle: f.subtitle ? String(f.subtitle) : undefined,
        items: f.items.map((it) => {
          const item = (it && typeof it === 'object' ? it : {}) as Record<string, unknown>;
          return {
            label: item.label ? String(item.label) : undefined,
            title: String(item.title || ''),
            text: String(item.text || ''),
            linkLabel: item.linkLabel ? String(item.linkLabel) : undefined,
            linkHref: item.linkHref ? String(item.linkHref) : undefined,
          };
        }),
      });
    }
  }

  if (frontmatter.steps && typeof frontmatter.steps === 'object') {
    const st = frontmatter.steps as Record<string, unknown>;
    if (Array.isArray(st.items) && st.items.length > 0) {
      legacy.push({
        type: 'steps',
        id: 'how-it-works',
        title: st.title ? String(st.title) : undefined,
        subtitle: st.subtitle ? String(st.subtitle) : undefined,
        items: st.items.map((it) => {
          const item = (it && typeof it === 'object' ? it : {}) as Record<string, unknown>;
          return {
            step: item.step ? String(item.step) : undefined,
            title: String(item.title || ''),
            text: String(item.text || ''),
          };
        }),
        callout:
          st.callout && typeof st.callout === 'object'
            ? (st.callout as StepsSectionData['callout'])
            : undefined,
      });
    }
  }

  if (frontmatter.ctaBand && typeof frontmatter.ctaBand === 'object') {
    const c = frontmatter.ctaBand as Record<string, unknown>;
    const form = c.form && typeof c.form === 'object' ? (c.form as Record<string, unknown>) : undefined;
    legacy.push({
      type: 'cta',
      id: 'newsletter',
      tone: 'muted',
      title: String(c.title || ''),
      text: c.text ? String(c.text) : undefined,
      buttonLabel: c.buttonLabel ? String(c.buttonLabel) : undefined,
      buttonHref: c.buttonHref ? String(c.buttonHref) : undefined,
      note: c.note ? String(c.note) : undefined,
      newsletter: form
        ? {
            provider: form.provider ? String(form.provider) : 'mailto',
            action: form.action ? String(form.action) : undefined,
            email: form.email ? String(form.email) : undefined,
            emailPlaceholder: form.emailPlaceholder ? String(form.emailPlaceholder) : undefined,
            buttonLabel: form.buttonLabel ? String(form.buttonLabel) : undefined,
            subject: form.subject ? String(form.subject) : undefined,
            successMessage: form.successMessage ? String(form.successMessage) : undefined,
          }
        : undefined,
    });
  }

  if (frontmatter.about && typeof frontmatter.about === 'object') {
    const a = frontmatter.about as Record<string, unknown>;
    const paragraphs = Array.isArray(a.paragraphs)
      ? a.paragraphs.map(String)
      : a.text
      ? [String(a.text)]
      : [];
    legacy.push({
      type: 'about',
      id: 'about',
      role: a.role ? String(a.role) : undefined,
      title: a.title ? String(a.title) : undefined,
      initials: a.initials ? String(a.initials) : undefined,
      photo: a.photo ? String(a.photo) : undefined,
      photoAlt: a.photoAlt ? String(a.photoAlt) : undefined,
      paragraphs,
      signature: a.signature ? String(a.signature) : undefined,
    });
  }

  if (frontmatter.showLatestPosts) {
    legacy.push({
      type: 'blog',
      id: 'blog',
      tone: 'muted',
      title: frontmatter.latestPostsTitle ? String(frontmatter.latestPostsTitle) : 'Latest articles',
      subtitle: frontmatter.latestPostsSubtitle ? String(frontmatter.latestPostsSubtitle) : undefined,
      limit: 3,
    });
  }

  return legacy;
}

function resolveSectionHref(href: string | undefined, baseUrl: string): string {
  if (!href) return '#';
  const trimmed = href.trim();
  if (
    !trimmed ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  ) {
    return trimmed;
  }
  const cleanBase = baseUrl.replace(/\/+$/, '');
  if (trimmed.startsWith('/')) {
    return cleanBase && !trimmed.startsWith(`${cleanBase}/`) ? `${cleanBase}${trimmed}` : trimmed;
  }
  return cleanBase ? `${cleanBase}/${trimmed}` : trimmed;
}

function renderSectionHead(title?: string, subtitle?: string, centered = false): string {
  if (!title && !subtitle) return '';
  return `<div class="vh-section-head${centered ? ' vh-section-head--center' : ''}">
    ${title ? `<h2 class="vh-section-title">${escapeHtml(title)}</h2>` : ''}
    ${subtitle ? `<p class="vh-section-sub">${escapeHtml(subtitle)}</p>` : ''}
  </div>`;
}

export interface RenderHomepageSectionsOptions {
  baseUrl?: string;
  siteTitle?: string;
  posts?: HomepagePostPreview[];
}

/**
 * Renders an ordered list of HomepageSection definitions into clean, responsive,
 * accessible semantic HTML using `--volu-*` design tokens.
 */
export function renderHomepageSectionsHtml(
  sections: HomepageSection[],
  options: RenderHomepageSectionsOptions = {}
): string {
  const baseUrl = options.baseUrl || '';
  const siteTitle = options.siteTitle || 'Site';
  const posts = options.posts || [];
  const visibleSections = sections.filter((s) => s && !s.hidden);
  if (visibleSections.length === 0) return '';

  const htmlParts: string[] = [];

  visibleSections.forEach((section, index) => {
    // Auto-alternate tone after Hero if tone not explicitly specified
    const tone: HomepageSectionTone =
      section.tone === 'muted' || section.tone === 'default'
        ? section.tone
        : section.type === 'hero'
        ? 'default'
        : index % 2 === 1
        ? 'muted'
        : 'default';

    const idAttr = section.id ? ` id="${escapeHtml(section.id)}"` : '';
    const toneClass = tone === 'muted' ? ' vh-section--muted' : '';

    switch (section.type) {
      case 'hero': {
        const hasCard = Boolean(section.card && (section.card.title || section.card.text || section.card.primaryLabel));
        const hasImage = Boolean(!hasCard && section.image);
        const isSplit = hasCard || hasImage;

        const inlineActions =
          !hasCard && (section.primaryLabel || section.secondaryLabel)
            ? `<div class="vh-hero-actions">
                ${section.primaryLabel ? `<a class="vh-btn vh-btn--primary" href="${escapeHtml(resolveSectionHref(section.primaryHref, baseUrl))}">${escapeHtml(section.primaryLabel)}</a>` : ''}
                ${section.secondaryLabel ? `<a class="vh-btn vh-btn--secondary" href="${escapeHtml(resolveSectionHref(section.secondaryHref, baseUrl))}">${escapeHtml(section.secondaryLabel)}</a>` : ''}
              </div>`
            : '';

        const rightPane = hasCard && section.card
          ? `<aside class="vh-cta-card" aria-label="${escapeHtml(section.card.title || 'Action')}">
              ${section.card.title ? `<h2>${escapeHtml(section.card.title)}</h2>` : ''}
              ${section.card.text ? `<p class="vh-cta-card-text">${escapeHtml(section.card.text)}</p>` : ''}
              <div class="vh-cta-card-actions">
                ${section.card.primaryLabel ? `<a class="vh-btn vh-btn--primary" href="${escapeHtml(resolveSectionHref(section.card.primaryHref, baseUrl))}">${escapeHtml(section.card.primaryLabel)}</a>` : ''}
                ${section.card.secondaryLabel ? `<a class="vh-btn vh-btn--secondary" href="${escapeHtml(resolveSectionHref(section.card.secondaryHref, baseUrl))}">${escapeHtml(section.card.secondaryLabel)}</a>` : ''}
              </div>
              ${section.card.note ? `<p class="vh-cta-card-note">${escapeHtml(section.card.note)}</p>` : ''}
            </aside>`
          : hasImage && section.image
          ? `<div class="vh-hero-media">
              <img src="${escapeHtml(resolveSectionHref(section.image, baseUrl))}" alt="${escapeHtml(section.imageAlt || section.headline)}" loading="eager" />
            </div>`
          : '';

        htmlParts.push(`<section class="vh-hero"${idAttr}>
          <div class="vh-container">
            <div class="vh-hero-grid${isSplit ? '' : ' vh-hero-grid--single'}">
              <div class="vh-hero-copy">
                ${section.eyebrow ? `<p class="vh-eyebrow">${escapeHtml(section.eyebrow)}</p>` : ''}
                <h1 class="vh-hero-title">${escapeHtml(section.headline || siteTitle)}</h1>
                ${section.highlight ? `<p class="vh-hero-highlight">${escapeHtml(section.highlight)}</p>` : ''}
                ${section.lead ? `<p class="vh-hero-lead">${escapeHtml(section.lead)}</p>` : ''}
                ${inlineActions}
              </div>
              ${rightPane}
            </div>
          </div>
        </section>`);
        break;
      }

      case 'logos': {
        if (!section.items || section.items.length === 0) break;
        const itemsHtml = section.items
          .map((item) => {
            const inner = item.logo
              ? `<img class="vh-logo-img" src="${escapeHtml(resolveSectionHref(item.logo, baseUrl))}" alt="${escapeHtml(item.name)}" loading="lazy" />`
              : `<span class="vh-logo-wordmark">${escapeHtml(item.name)}</span>${item.subtitle ? `<span class="vh-logo-sub">${escapeHtml(item.subtitle)}</span>` : ''}`;
            return item.url
              ? `<a class="vh-logo-item" href="${escapeHtml(resolveSectionHref(item.url, baseUrl))}" target="_blank" rel="noopener noreferrer">${inner}</a>`
              : `<div class="vh-logo-item">${inner}</div>`;
          })
          .join('\n');
        htmlParts.push(`<section class="vh-section vh-section--compact${toneClass}"${idAttr}>
          <div class="vh-container">
            ${section.title ? `<p class="vh-logos-title">${escapeHtml(section.title)}</p>` : ''}
            <div class="vh-logos-row">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'stats': {
        if (!section.items || section.items.length === 0) break;
        const cols = Math.min(4, Math.max(2, section.items.length));
        const itemsHtml = section.items
          .map(
            (st) => `<div class="vh-stat-item">
              <div class="vh-stat-value">${escapeHtml(st.value)}</div>
              <div class="vh-stat-label">${escapeHtml(st.label)}</div>
              ${st.detail ? `<p class="vh-stat-detail">${escapeHtml(st.detail)}</p>` : ''}
            </div>`
          )
          .join('\n');
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-stats-grid vh-stats-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'features': {
        if (!section.items || section.items.length === 0) break;
        const cols = section.columns === 2 ? 2 : 3;
        const itemsHtml = section.items
          .map(
            (item, i) => `<article class="vh-card">
              <span class="vh-kicker">${escapeHtml(item.label || String(i + 1).padStart(2, '0'))}</span>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.text)}</p>
              ${item.linkLabel ? `<a class="vh-inline-link" href="${escapeHtml(resolveSectionHref(item.linkHref, baseUrl))}">${escapeHtml(item.linkLabel)} &rarr;</a>` : ''}
            </article>`
          )
          .join('\n');
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'split': {
        const bulletsHtml =
          section.bullets && section.bullets.length > 0
            ? `<ul class="vh-checklist">${section.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
            : '';
        const mediaHtml = section.image
          ? `<div class="vh-split-media"><img src="${escapeHtml(resolveSectionHref(section.image, baseUrl))}" alt="${escapeHtml(section.imageAlt || section.title)}" loading="lazy" /></div>`
          : `<div class="vh-split-media vh-split-media--editorial" aria-hidden="true">
              <div class="vh-editorial-plate">
                <span>${escapeHtml(section.eyebrow || siteTitle)}</span>
                <strong>${escapeHtml(section.title)}</strong>
              </div>
            </div>`;
        const copyHtml = `<div class="vh-split-copy">
          ${section.eyebrow ? `<p class="vh-eyebrow">${escapeHtml(section.eyebrow)}</p>` : ''}
          <h2 class="vh-section-title">${escapeHtml(section.title)}</h2>
          ${section.text ? `<p class="vh-section-sub">${escapeHtml(section.text)}</p>` : ''}
          ${bulletsHtml}
          ${section.buttonLabel ? `<div class="vh-split-actions"><a class="vh-btn vh-btn--primary" href="${escapeHtml(resolveSectionHref(section.buttonHref, baseUrl))}">${escapeHtml(section.buttonLabel)}</a></div>` : ''}
        </div>`;

        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-split-grid${section.imageSide === 'left' ? ' vh-split-grid--reverse' : ''}">
              ${copyHtml}
              ${mediaHtml}
            </div>
          </div>
        </section>`);
        break;
      }

      case 'steps': {
        if (!section.items || section.items.length === 0) break;
        const itemsHtml = section.items
          .map(
            (st, i) => `<article class="vh-card">
              <div class="vh-step-num" aria-hidden="true">${escapeHtml(st.step || String(i + 1))}</div>
              <h3>${escapeHtml(st.title)}</h3>
              <p>${escapeHtml(st.text)}</p>
            </article>`
          )
          .join('\n');
        const calloutHtml =
          section.callout && (section.callout.title || section.callout.text)
            ? `<div class="vh-callout-banner">
                <div>
                  ${section.callout.title ? `<h3>${escapeHtml(section.callout.title)}</h3>` : ''}
                  ${section.callout.text ? `<p>${escapeHtml(section.callout.text)}</p>` : ''}
                </div>
                ${section.callout.linkLabel ? `<a class="vh-inline-link" href="${escapeHtml(resolveSectionHref(section.callout.linkHref, baseUrl))}">${escapeHtml(section.callout.linkLabel)} &rarr;</a>` : ''}
              </div>`
            : '';

        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--3">${itemsHtml}</div>
            ${calloutHtml}
          </div>
        </section>`);
        break;
      }

      case 'testimonials': {
        if (!section.items || section.items.length === 0) break;
        const cols = section.items.length === 2 ? 2 : 3;
        const itemsHtml = section.items
          .map(
            (t) => `<figure class="vh-quote-card">
              <blockquote>&ldquo;${escapeHtml(t.quote)}&rdquo;</blockquote>
              <figcaption>
                <strong>${escapeHtml(t.author)}</strong>
                ${t.role ? `<span>${escapeHtml(t.role)}</span>` : ''}
              </figcaption>
            </figure>`
          )
          .join('\n');
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'pricing': {
        if (!section.plans || section.plans.length === 0) break;
        const cols = section.plans.length === 2 ? 2 : 3;
        const plansHtml = section.plans
          .map(
            (plan) => `<article class="vh-price-card${plan.featured ? ' vh-price-card--featured' : ''}">
              <div class="vh-price-head">
                <h3>${escapeHtml(plan.name)}</h3>
                <div class="vh-price-row">
                  <span class="vh-price-amount">${escapeHtml(plan.price)}</span>
                  ${plan.period ? `<span class="vh-price-period">${escapeHtml(plan.period)}</span>` : ''}
                </div>
                ${plan.description ? `<p class="vh-price-desc">${escapeHtml(plan.description)}</p>` : ''}
              </div>
              <ul class="vh-checklist">
                ${(plan.features || []).map((feat) => `<li>${escapeHtml(feat)}</li>`).join('')}
              </ul>
              ${plan.buttonLabel ? `<a class="vh-btn ${plan.featured ? 'vh-btn--primary' : 'vh-btn--secondary'} vh-btn--full" href="${escapeHtml(resolveSectionHref(plan.buttonHref, baseUrl))}">${escapeHtml(plan.buttonLabel)}</a>` : ''}
            </article>`
          )
          .join('\n');
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle, true)}
            <div class="vh-card-grid vh-card-grid--${cols}">${plansHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'faq': {
        if (!section.items || section.items.length === 0) break;
        const itemsHtml = section.items
          .map(
            (qa, i) => `<details class="vh-faq-item"${i === 0 ? ' open' : ''}>
              <summary>${escapeHtml(qa.question)}</summary>
              <div class="vh-faq-answer"><p>${escapeHtml(qa.answer)}</p></div>
            </details>`
          )
          .join('\n');
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container vh-container--narrow">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-faq-list">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'gallery': {
        if (!section.items || section.items.length === 0) break;
        const cols = section.columns === 2 ? 2 : 3;
        const itemsHtml = section.items
          .map((item, i) => {
            const media = item.image
              ? `<img src="${escapeHtml(resolveSectionHref(item.image, baseUrl))}" alt="${escapeHtml(item.alt || item.caption || `Gallery item ${i + 1}`)}" loading="lazy" />`
              : `<div class="vh-gallery-empty"><span>Image ${String(i + 1).padStart(2, '0')}</span></div>`;
            const body = `<div class="vh-gallery-frame">${media}</div>${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ''}`;
            return item.href
              ? `<a class="vh-gallery-card" href="${escapeHtml(resolveSectionHref(item.href, baseUrl))}"><figure>${body}</figure></a>`
              : `<figure class="vh-gallery-card">${body}</figure>`;
          })
          .join('\n');
        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            ${renderSectionHead(section.title, section.subtitle)}
            <div class="vh-card-grid vh-card-grid--${cols}">${itemsHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'about': {
        const initials = section.initials || siteTitle.slice(0, 2).toUpperCase();
        const mediaHtml = section.photo
          ? `<img class="vh-about-photo" src="${escapeHtml(resolveSectionHref(section.photo, baseUrl))}" alt="${escapeHtml(section.photoAlt || section.title || siteTitle)}" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" />
             <div class="vh-about-monogram" style="display:none;" aria-hidden="true">${escapeHtml(initials)}</div>`
          : `<div class="vh-about-monogram" aria-hidden="true">${escapeHtml(initials)}</div>`;

        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-about-grid">
              <div class="vh-about-media">${mediaHtml}</div>
              <div class="vh-about-body">
                ${section.role ? `<p class="vh-about-role">${escapeHtml(section.role)}</p>` : ''}
                ${section.title ? `<h2 class="vh-section-title">${escapeHtml(section.title)}</h2>` : ''}
                ${(section.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')}
                ${section.signature ? `<p class="vh-about-signature">${escapeHtml(section.signature)}</p>` : ''}
              </div>
            </div>
          </div>
        </section>`);
        break;
      }

      case 'blog': {
        const limit = typeof section.limit === 'number' && section.limit > 0 ? section.limit : 3;
        const recent = posts.slice(0, limit);
        if (recent.length === 0) break;
        const cardsHtml = recent
          .map(
            (post) => `<a class="vh-post-card" href="${escapeHtml(post.href)}">
              <div class="vh-meta-line">
                ${post.date ? `<span>${escapeHtml(post.date)}</span>` : ''}
                ${post.author ? `<span aria-hidden="true">&middot;</span><span>${escapeHtml(post.author)}</span>` : ''}
                ${post.readingTime ? `<span aria-hidden="true">&middot;</span><span>${escapeHtml(post.readingTime)}</span>` : ''}
              </div>
              <h3>${escapeHtml(post.title)}</h3>
              ${post.description ? `<p>${escapeHtml(post.description)}</p>` : ''}
            </a>`
          )
          .join('\n');

        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-section-bar">
              ${renderSectionHead(section.title || 'Latest articles', section.subtitle)}
              ${section.ctaLabel ? `<a class="vh-inline-link" href="${escapeHtml(resolveSectionHref(section.ctaHref || 'blog.html', baseUrl))}">${escapeHtml(section.ctaLabel)} &rarr;</a>` : ''}
            </div>
            <div class="vh-post-grid">${cardsHtml}</div>
          </div>
        </section>`);
        break;
      }

      case 'cta': {
        let actionHtml = '';
        if (section.newsletter) {
          const nl = section.newsletter;
          const isMailto = !nl.action || nl.provider === 'mailto';
          const formAction = isMailto
            ? `mailto:${nl.email || 'hello@example.com'}?subject=${encodeURIComponent(nl.subject || 'Newsletter signup')}`
            : nl.action || '#';
          actionHtml = `<form class="vh-newsletter-form" action="${escapeHtml(formAction)}" method="${isMailto ? 'GET' : 'POST'}"${isMailto ? ' enctype="text/plain"' : ''}>
            <input type="email" name="email" required placeholder="${escapeHtml(nl.emailPlaceholder || 'you@domain.com')}" aria-label="Email address" />
            <button type="submit" class="vh-btn vh-btn--primary">${escapeHtml(nl.buttonLabel || 'Subscribe')}</button>
          </form>`;
        } else if (section.buttonLabel || section.secondaryLabel) {
          actionHtml = `<div class="vh-cta-actions">
            ${section.buttonLabel ? `<a class="vh-btn vh-btn--primary" href="${escapeHtml(resolveSectionHref(section.buttonHref, baseUrl))}">${escapeHtml(section.buttonLabel)}</a>` : ''}
            ${section.secondaryLabel ? `<a class="vh-btn vh-btn--secondary" href="${escapeHtml(resolveSectionHref(section.secondaryHref, baseUrl))}">${escapeHtml(section.secondaryLabel)}</a>` : ''}
          </div>`;
        }

        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container">
            <div class="vh-cta-band">
              <h2>${escapeHtml(section.title)}</h2>
              ${section.text ? `<p>${escapeHtml(section.text)}</p>` : ''}
              ${actionHtml}
              ${section.note ? `<p class="vh-cta-note">${escapeHtml(section.note)}</p>` : ''}
            </div>
          </div>
        </section>`);
        break;
      }

      case 'contact': {
        const provider = section.provider || 'mailto';
        const isMailto = provider === 'mailto' && !section.action;
        const formAction = isMailto
          ? `mailto:${section.email || 'hello@example.com'}`
          : provider === 'web3forms'
          ? 'https://api.web3forms.com/submit'
          : section.action || '#';
        const netlifyAttr = provider === 'netlify' ? ' data-netlify="true" name="contact"' : '';

        htmlParts.push(`<section class="vh-section${toneClass}"${idAttr}>
          <div class="vh-container vh-container--narrow">
            ${renderSectionHead(section.title || 'Get in touch', section.subtitle)}
            <form class="vh-contact-form" action="${escapeHtml(formAction)}" method="${isMailto ? 'GET' : 'POST'}"${netlifyAttr}${isMailto ? ' enctype="text/plain"' : ''}>
              ${provider === 'web3forms' && section.accessKey ? `<input type="hidden" name="access_key" value="${escapeHtml(section.accessKey)}" />` : ''}
              <div class="vh-form-row">
                <label class="vh-field">
                  <span>Name</span>
                  <input type="text" name="name" required placeholder="Your name" />
                </label>
                <label class="vh-field">
                  <span>Email</span>
                  <input type="email" name="email" required placeholder="you@domain.com" />
                </label>
              </div>
              <label class="vh-field">
                <span>Message</span>
                <textarea name="message" rows="4" required placeholder="How can we help?"></textarea>
              </label>
              <div class="vh-form-footer">
                <button type="submit" class="vh-btn vh-btn--primary">${escapeHtml(section.buttonLabel || 'Send message')}</button>
                ${section.note ? `<span class="vh-form-note">${escapeHtml(section.note)}</span>` : ''}
              </div>
            </form>
          </div>
        </section>`);
        break;
      }
    }
  });

  return `<div class="voludoc-homepage-sections">\n${htmlParts.join('\n')}\n</div>`;
}

/**
 * Complete, theme-adaptive CSS for all 14 Homepage Section types.
 * Uses `--volu-*` design tokens with safe fallbacks so sections harmonize
 * across both the Landing theme and any other VoluDoc theme in light & dark mode.
 */
export function getHomepageSectionsStyles(): string {
  return `
/* VoluDoc Homepage Section System */
.voludoc-homepage-sections {
  --vh-bg: var(--volu-bg, var(--bg-page, var(--bg, #ffffff)));
  --vh-surface: var(--volu-surface, var(--bg-surface, #ffffff));
  --vh-surface-subtle: var(--volu-surface-subtle, var(--bg-alt, #f6f8f7));
  --vh-text: var(--volu-text, var(--text-main, var(--text, #0f172a)));
  --vh-text-sec: var(--volu-text-secondary, var(--text-muted, #475569));
  --vh-text-muted: var(--volu-text-muted, var(--text-muted, #64748b));
  --vh-border: var(--volu-border, var(--border-color, var(--border, #e2e8f0)));
  --vh-accent: var(--volu-accent, var(--accent, var(--primary, #0f766e)));
  --vh-accent-hover: var(--volu-accent-hover, var(--accent-hover, color-mix(in srgb, var(--vh-accent) 85%, black)));
  --vh-accent-soft: var(--volu-accent-soft, color-mix(in srgb, var(--vh-accent) 10%, transparent));
  --vh-radius: var(--volu-radius, var(--radius, 12px));
  color: var(--vh-text);
  font-family: var(--volu-font-sans, var(--font-sans, inherit));
}
.vh-container {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 1.5rem;
}
.vh-container--narrow {
  max-width: 780px;
}
.vh-section {
  padding: 4.5rem 0;
  background: var(--vh-bg);
}
.vh-section--compact {
  padding: 2.5rem 0;
}
.vh-section--muted {
  background: var(--vh-surface-subtle);
  border-top: 1px solid var(--vh-border);
  border-bottom: 1px solid var(--vh-border);
}
.vh-section-head {
  max-width: 680px;
  margin-bottom: 2.4rem;
}
.vh-section-head--center {
  margin-left: auto;
  margin-right: auto;
  text-align: center;
}
.vh-section-bar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}
.vh-section-title {
  margin: 0 0 0.65rem;
  font-size: clamp(1.65rem, 2.8vw, 2.25rem);
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.025em;
  text-wrap: balance;
  color: var(--vh-text);
}
.vh-section-sub {
  margin: 0;
  font-size: 1.04rem;
  line-height: 1.65;
  color: var(--vh-text-sec);
}
.vh-eyebrow {
  margin: 0 0 0.75rem;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--vh-accent);
  letter-spacing: 0.01em;
}

/* Buttons */
.vh-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.72rem 1.35rem;
  border-radius: calc(var(--vh-radius) - 4px);
  font-size: 0.94rem;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none !important;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.vh-btn--primary {
  background: var(--vh-accent);
  color: #ffffff !important;
}
.vh-btn--primary:hover {
  background: var(--vh-accent-hover);
}
.vh-btn--secondary {
  background: var(--vh-surface);
  color: var(--vh-text) !important;
  border-color: var(--vh-border);
}
.vh-btn--secondary:hover {
  border-color: var(--vh-accent);
  color: var(--vh-accent) !important;
}
.vh-btn--full {
  width: 100%;
  box-sizing: border-box;
}
.vh-inline-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--vh-accent) !important;
  text-decoration: none !important;
  margin-top: auto;
  padding-top: 0.35rem;
}
.vh-inline-link:hover {
  text-decoration: underline !important;
}

/* Hero */
.vh-hero {
  padding: 5.25rem 0 4.75rem;
  background: radial-gradient(75% 65% at 50% 0%, color-mix(in srgb, var(--vh-accent) 7%, transparent) 0%, transparent 72%), var(--vh-bg);
}
.vh-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.85fr);
  gap: 3rem;
  align-items: center;
}
.vh-hero-grid--single {
  grid-template-columns: minmax(0, 760px);
}
.vh-hero-title {
  margin: 0 0 1rem;
  font-size: clamp(2.15rem, 4.4vw, 3.35rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.03em;
  text-wrap: balance;
  color: var(--vh-text);
}
.vh-hero-highlight {
  margin: 0 0 0.85rem;
  font-size: 1.18rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vh-text);
}
.vh-hero-lead {
  margin: 0;
  font-size: 1.02rem;
  line-height: 1.7;
  color: var(--vh-text-sec);
  max-width: 60ch;
}
.vh-hero-actions {
  margin-top: 1.85rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.vh-cta-card {
  background: var(--vh-surface);
  border: 1px solid var(--vh-border);
  border-radius: var(--vh-radius);
  padding: 2rem;
  box-shadow: 0 12px 32px -18px rgba(15, 23, 42, 0.16);
}
.vh-cta-card h2 {
  margin: 0 0 0.65rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--vh-text);
}
.vh-cta-card-text {
  margin: 0 0 1.4rem;
  font-size: 0.95rem;
  line-height: 1.65;
  color: var(--vh-text-sec);
}
.vh-cta-card-actions {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vh-cta-card-note {
  margin: 1rem 0 0;
  font-size: 0.82rem;
  color: var(--vh-text-muted);
}
.vh-hero-media img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
}

/* Logos */
.vh-logos-title {
  margin: 0 0 1.25rem;
  text-align: center;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--vh-text-muted);
}
.vh-logos-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 1.25rem 2.75rem;
}
.vh-logo-item {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  text-decoration: none;
  color: var(--vh-text-sec);
  opacity: 0.82;
  transition: opacity 0.15s ease;
}
.vh-logo-item:hover { opacity: 1; }
.vh-logo-wordmark {
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.vh-logo-sub {
  font-size: 0.75rem;
  color: var(--vh-text-muted);
}
.vh-logo-img {
  max-height: 30px;
  width: auto;
  display: block;
}

/* Stats */
.vh-stats-grid {
  display: grid;
  gap: 1.5rem;
}
.vh-stats-grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.vh-stats-grid--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.vh-stats-grid--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.vh-stat-item {
  padding: 1.5rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
}
.vh-stat-value {
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
  color: var(--vh-accent);
  line-height: 1.1;
}
.vh-stat-label {
  margin-top: 0.45rem;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--vh-text);
}
.vh-stat-detail {
  margin: 0.3rem 0 0;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--vh-text-muted);
}

/* Cards & Grids */
.vh-card-grid {
  display: grid;
  gap: 1.5rem;
}
.vh-card-grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.vh-card-grid--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.vh-card {
  background: var(--vh-surface);
  border: 1px solid var(--vh-border);
  border-radius: var(--vh-radius);
  padding: 1.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vh-kicker {
  font-size: 0.82rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--vh-accent);
}
.vh-card h3 {
  margin: 0;
  font-size: 1.12rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--vh-text);
}
.vh-card p {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.65;
  color: var(--vh-text-sec);
}
.vh-step-num {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--vh-accent-soft);
  color: var(--vh-accent);
  font-size: 0.9rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.vh-callout-banner {
  margin-top: 2rem;
  background: var(--vh-accent-soft);
  border: 1px solid color-mix(in srgb, var(--vh-accent) 24%, var(--vh-border));
  border-radius: var(--vh-radius);
  padding: 1.5rem 1.8rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}
.vh-callout-banner h3 { margin: 0 0 0.25rem; font-size: 1.08rem; color: var(--vh-text); }
.vh-callout-banner p { margin: 0; font-size: 0.94rem; color: var(--vh-text-sec); max-width: 65ch; }

/* Split Spotlight */
.vh-split-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 3rem;
  align-items: center;
}
.vh-split-grid--reverse .vh-split-media { order: -1; }
.vh-checklist {
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.vh-checklist li {
  position: relative;
  padding-left: 1.4rem;
  font-size: 0.94rem;
  line-height: 1.55;
  color: var(--vh-text-sec);
}
.vh-checklist li::before {
  content: "✓";
  position: absolute;
  left: 0;
  top: 0;
  color: var(--vh-accent);
  font-weight: 700;
}
.vh-split-actions { margin-top: 1.6rem; }
.vh-split-media img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
}
.vh-editorial-plate {
  min-height: 260px;
  padding: 2.25rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: linear-gradient(145deg, var(--vh-accent-soft) 0%, var(--vh-surface-subtle) 100%);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.5rem;
}
.vh-editorial-plate span { font-size: 0.84rem; font-weight: 700; color: var(--vh-accent); }
.vh-editorial-plate strong { font-size: 1.45rem; line-height: 1.25; color: var(--vh-text); text-wrap: balance; }

/* Testimonials */
.vh-quote-card {
  margin: 0;
  padding: 1.75rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.25rem;
}
.vh-quote-card blockquote {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 0.98rem;
  line-height: 1.68;
  color: var(--vh-text);
}
.vh-quote-card figcaption {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  font-size: 0.86rem;
}
.vh-quote-card figcaption strong { color: var(--vh-text); }
.vh-quote-card figcaption span { color: var(--vh-text-muted); }

/* Pricing */
.vh-price-card {
  padding: 2rem;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.vh-price-card--featured {
  border-color: var(--vh-accent);
  box-shadow: 0 12px 28px -18px color-mix(in srgb, var(--vh-accent) 45%, transparent);
}
.vh-price-head h3 { margin: 0 0 0.5rem; font-size: 1.15rem; color: var(--vh-text); }
.vh-price-row { display: flex; align-items: baseline; gap: 0.35rem; }
.vh-price-amount { font-size: 2.25rem; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -0.03em; color: var(--vh-text); }
.vh-price-period { font-size: 0.9rem; color: var(--vh-text-muted); }
.vh-price-desc { margin: 0.65rem 0 0; font-size: 0.92rem; line-height: 1.55; color: var(--vh-text-sec); }
.vh-price-card .vh-checklist { margin-top: 0; flex: 1; }

/* FAQ */
.vh-faq-list {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--vh-border);
}
.vh-faq-item {
  border-bottom: 1px solid var(--vh-border);
}
.vh-faq-item summary {
  list-style: none;
  padding: 1.15rem 0;
  font-size: 1.02rem;
  font-weight: 700;
  color: var(--vh-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.vh-faq-item summary::-webkit-details-marker { display: none; }
.vh-faq-item summary::after {
  content: "+";
  font-size: 1.25rem;
  font-weight: 500;
  color: var(--vh-accent);
  flex-shrink: 0;
}
.vh-faq-item[open] summary::after { content: "−"; }
.vh-faq-answer p {
  margin: 0 0 1.25rem;
  font-size: 0.96rem;
  line-height: 1.7;
  color: var(--vh-text-sec);
  max-width: 68ch;
}

/* Gallery */
.vh-gallery-card {
  margin: 0;
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vh-gallery-card figure { margin: 0; display: flex; flex-direction: column; gap: 0.65rem; }
.vh-gallery-frame {
  aspect-ratio: 16 / 10;
  border-radius: var(--vh-radius);
  border: 1px solid var(--vh-border);
  overflow: hidden;
  background: var(--vh-surface-subtle);
}
.vh-gallery-frame img { width: 100%; height: 100%; object-fit: cover; display: block; }
.vh-gallery-empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--vh-text-muted);
}
.vh-gallery-card figcaption {
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--vh-text-sec);
}

/* About */
.vh-about-grid {
  display: grid;
  grid-template-columns: 212px minmax(0, 1fr);
  gap: 3rem;
  align-items: start;
}
.vh-about-media {
  width: 212px;
  height: 212px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--vh-border);
  background: var(--vh-surface-subtle);
}
.vh-about-photo { width: 100%; height: 100%; object-fit: cover; display: block; }
.vh-about-monogram {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, var(--vh-accent-soft) 0%, var(--vh-surface-subtle) 100%);
  color: var(--vh-accent);
  font-size: 2.8rem;
  font-weight: 800;
}
.vh-about-role { margin: 0 0 0.45rem; font-size: 0.88rem; font-weight: 600; color: var(--vh-text-muted); }
.vh-about-body p { margin: 0 0 1rem; font-size: 1rem; line-height: 1.72; color: var(--vh-text-sec); max-width: 65ch; }
.vh-about-signature { font-weight: 700; color: var(--vh-text) !important; margin-top: 1.25rem !important; }

/* Blog Preview */
.vh-post-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}
.vh-post-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.6rem;
  background: var(--vh-surface);
  border: 1px solid var(--vh-border);
  border-radius: var(--vh-radius);
  text-decoration: none !important;
  color: inherit !important;
  transition: border-color 0.16s ease, transform 0.16s ease;
}
.vh-post-card:hover { border-color: var(--vh-accent); transform: translateY(-2px); }
.vh-meta-line { display: flex; flex-wrap: wrap; gap: 0.45rem; font-size: 0.82rem; color: var(--vh-text-muted); font-variant-numeric: tabular-nums; }
.vh-post-card h3 { margin: 0; font-size: 1.12rem; font-weight: 700; line-height: 1.35; color: var(--vh-text); }
.vh-post-card p { margin: 0; font-size: 0.93rem; line-height: 1.6; color: var(--vh-text-sec); }

/* CTA & Forms */
.vh-cta-band { max-width: 640px; margin: 0 auto; text-align: center; }
.vh-cta-band h2 { margin: 0 0 0.8rem; font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; letter-spacing: -0.025em; text-wrap: balance; color: var(--vh-text); }
.vh-cta-band p { margin: 0 0 1.65rem; font-size: 1.02rem; line-height: 1.65; color: var(--vh-text-sec); }
.vh-cta-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 0.75rem; }
.vh-cta-note { margin: 1rem 0 0 !important; font-size: 0.84rem !important; color: var(--vh-text-muted) !important; }
.vh-newsletter-form {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.65rem;
  max-width: 480px;
  margin: 0 auto;
}
.vh-newsletter-form input {
  flex: 1 1 240px;
  padding: 0.72rem 0.95rem;
  font-size: 0.95rem;
  font-family: inherit;
  border-radius: calc(var(--vh-radius) - 4px);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  color: var(--vh-text);
}
.vh-contact-form { display: flex; flex-direction: column; gap: 1.15rem; }
.vh-form-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
.vh-field { display: flex; flex-direction: column; gap: 0.4rem; }
.vh-field span { font-size: 0.86rem; font-weight: 600; color: var(--vh-text); }
.vh-field input,
.vh-field textarea {
  padding: 0.72rem 0.9rem;
  font-size: 0.94rem;
  font-family: inherit;
  border-radius: calc(var(--vh-radius) - 4px);
  border: 1px solid var(--vh-border);
  background: var(--vh-surface);
  color: var(--vh-text);
  box-sizing: border-box;
  width: 100%;
}
.vh-form-footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.vh-form-note { font-size: 0.82rem; color: var(--vh-text-muted); }

@media (max-width: 860px) {
  .vh-hero-grid,
  .vh-split-grid,
  .vh-about-grid,
  .vh-card-grid--3,
  .vh-card-grid--2,
  .vh-stats-grid--4,
  .vh-stats-grid--3,
  .vh-form-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .vh-split-grid--reverse .vh-split-media { order: 0; }
  .vh-about-media { width: 140px; height: 140px; }
  .vh-section { padding: 3.25rem 0; }
  .vh-hero { padding: 3.5rem 0 3rem; }
}
`;
}

export const HOMEPAGE_SECTIONS_PLACEHOLDER = '<!-- VOLUDOC_HOMEPAGE_SECTIONS_PLACEHOLDER -->';

/**
 * Injects scoped homepage section styles into HTML (idempotent).
 */
export function injectHomepageSectionsStyles(html: string): string {
  if (html.includes('id="voludoc-homepage-sections-styles"')) return html;
  const tag = `  <style id="voludoc-homepage-sections-styles">${getHomepageSectionsStyles()}</style>\n`;
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${tag}</head>`) : `${tag}${html}`;
}
