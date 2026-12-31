import React, { useMemo, useState } from 'react';
import YAML from 'yaml';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  createDefaultSection,
  extractSectionsFromFrontmatter,
  HOMEPAGE_SECTION_CATALOG,
  type AboutSectionData,
  type BlogSectionData,
  type ContactSectionData,
  type CtaSectionData,
  type FaqSectionData,
  type FeaturesSectionData,
  type GallerySectionData,
  type HeroSectionData,
  type HomepageSection,
  type HomepageSectionType,
  type LogosSectionData,
  type PricingSectionData,
  type SplitSectionData,
  type StatsSectionData,
  type StepsSectionData,
  type TestimonialsSectionData,
} from '../../generator/homepage-sections.js';

interface HomepageBuilderProps {
  markdownContent: string;
  onChangeMarkdown: (nextMarkdown: string) => void;
}

const LEGACY_LANDING_KEYS = [
  'hero',
  'features',
  'steps',
  'ctaBand',
  'about',
  'showLatestPosts',
  'latestPostsTitle',
  'latestPostsSubtitle',
];

function splitFrontmatter(raw: string): { yamlRaw: string; body: string; hasFrontmatter: boolean } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { yamlRaw: '', body: raw, hasFrontmatter: false };
  }
  return { yamlRaw: match[1], body: match[2], hasFrontmatter: true };
}

function serializeSectionsToMarkdown(rawMarkdown: string, nextSections: HomepageSection[]): string {
  const { yamlRaw, body, hasFrontmatter } = splitFrontmatter(rawMarkdown);
  const doc = hasFrontmatter ? YAML.parseDocument(yamlRaw) : YAML.parseDocument('title: Home\n');

  for (const key of LEGACY_LANDING_KEYS) {
    doc.delete(key);
  }

  // Strip undefined properties cleanly before serializing
  const cleaned = JSON.parse(JSON.stringify(nextSections)) as HomepageSection[];
  doc.set('sections', cleaned);

  const nextYaml = doc.toString({ lineWidth: 110 }).trimEnd();
  const normalizedBody = body.replace(/^\r?\n+/, '');
  return normalizedBody ? `---\n${nextYaml}\n---\n\n${normalizedBody}` : `---\n${nextYaml}\n---\n`;
}

function getSectionMeta(type: HomepageSectionType) {
  return (
    HOMEPAGE_SECTION_CATALOG.find((c) => c.type === type) || {
      type,
      label: type,
      category: 'Content & Story' as const,
      description: '',
    }
  );
}

function getSectionPreviewTitle(section: HomepageSection): string {
  switch (section.type) {
    case 'hero':
      return section.headline || 'Hero Banner';
    case 'logos':
      return section.title || `${section.items?.length || 0} partners`;
    case 'stats':
      return section.title || `${section.items?.length || 0} metrics`;
    case 'features':
      return section.title || `${section.items?.length || 0} features`;
    case 'split':
      return section.title || 'Spotlight';
    case 'steps':
      return section.title || `${section.items?.length || 0} steps`;
    case 'testimonials':
      return section.title || `${section.items?.length || 0} quotes`;
    case 'pricing':
      return section.title || `${section.plans?.length || 0} plans`;
    case 'faq':
      return section.title || `${section.items?.length || 0} questions`;
    case 'gallery':
      return section.title || `${section.items?.length || 0} images`;
    case 'about':
      return section.title || 'About';
    case 'blog':
      return section.title || 'Latest articles';
    case 'cta':
      return section.title || 'Call to Action';
    case 'contact':
      return section.title || 'Contact Form';
  }
}

const STARTER_BLUEPRINTS: Array<{
  id: string;
  label: string;
  description: string;
  types: HomepageSectionType[];
}> = [
  {
    id: 'product',
    label: 'Product Launch',
    description: 'Hero, Trust Bar, Features, How It Works, Pricing, FAQ & Newsletter CTA',
    types: ['hero', 'logos', 'features', 'steps', 'pricing', 'faq', 'cta'],
  },
  {
    id: 'service',
    label: 'Studio / Agency',
    description: 'Hero, Key Metrics, Image Spotlight, Testimonials, About & Contact Form',
    types: ['hero', 'stats', 'split', 'testimonials', 'about', 'contact'],
  },
  {
    id: 'creator',
    label: 'Writer / Creator',
    description: 'Hero, About Story, Showcase Gallery, Latest Posts & Newsletter Signup',
    types: ['hero', 'about', 'gallery', 'blog', 'cta'],
  },
];

const inputCls =
  'w-full bg-slate-950 border border-slate-700/90 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors';
const labelCls = 'block text-[11px] font-semibold text-slate-300 mb-1';

export const HomepageBuilder: React.FC<HomepageBuilderProps> = ({
  markdownContent,
  onChangeMarkdown,
}) => {
  const sections = useMemo<HomepageSection[]>(() => {
    const { yamlRaw, hasFrontmatter } = splitFrontmatter(markdownContent);
    if (!hasFrontmatter) return [];
    try {
      const parsed = YAML.parse(yamlRaw) as Record<string, unknown> | null;
      return extractSectionsFromFrontmatter(parsed || undefined);
    } catch {
      return [];
    }
  }, [markdownContent]);

  const [expandedIndex, setExpandedIndex] = useState<number | null>(sections.length > 0 ? 0 : null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const commitSections = (next: HomepageSection[], nextExpanded?: number | null) => {
    const nextMd = serializeSectionsToMarkdown(markdownContent, next);
    onChangeMarkdown(nextMd);
    if (nextExpanded !== undefined) {
      setExpandedIndex(nextExpanded);
    }
  };

  const handleAddSection = (type: HomepageSectionType) => {
    const created = createDefaultSection(type);
    const next = [...sections, created];
    commitSections(next, next.length - 1);
    setIsPickerOpen(false);
  };

  const handleApplyBlueprint = (types: HomepageSectionType[]) => {
    const next = types.map((t) => createDefaultSection(t));
    commitSections(next, 0);
  };

  const handleUpdateSection = (index: number, updated: HomepageSection) => {
    const next = sections.map((s, i) => (i === index ? updated : s));
    commitSections(next);
  };

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= sections.length || from === to) return;
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    let nextExp = expandedIndex;
    if (expandedIndex === from) nextExp = to;
    else if (expandedIndex !== null) {
      if (from < expandedIndex && to >= expandedIndex) nextExp = expandedIndex - 1;
      else if (from > expandedIndex && to <= expandedIndex) nextExp = expandedIndex + 1;
    }
    commitSections(next, nextExp);
  };

  const handleDuplicate = (index: number) => {
    const clone = JSON.parse(JSON.stringify(sections[index])) as HomepageSection;
    if (clone.id) clone.id = `${clone.id}-2`;
    const next = [...sections];
    next.splice(index + 1, 0, clone);
    commitSections(next, index + 1);
  };

  const handleDelete = (index: number) => {
    const next = sections.filter((_, i) => i !== index);
    const nextExp =
      expandedIndex === index
        ? null
        : expandedIndex !== null && expandedIndex > index
        ? expandedIndex - 1
        : expandedIndex;
    commitSections(next, nextExp);
  };

  const handleToggleHidden = (index: number) => {
    const current = sections[index];
    handleUpdateSection(index, { ...current, hidden: !current.hidden });
  };

  const handleToggleTone = (index: number) => {
    const current = sections[index];
    const nextTone = current.tone === 'muted' ? 'default' : 'muted';
    handleUpdateSection(index, { ...current, tone: nextTone });
  };

  const hiddenCount = sections.filter((s) => s.hidden).length;

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, typeof HOMEPAGE_SECTION_CATALOG>();
    for (const item of HOMEPAGE_SECTION_CATALOG) {
      const list = map.get(item.category) || [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden relative">
      {/* Top Builder Bar */}
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-100 truncate">Homepage Sections</span>
          <span className="text-[11px] text-slate-400">
            · {sections.length} {sections.length === 1 ? 'section' : 'sections'}
            {hiddenCount > 0 ? ` (${hiddenCount} hidden)` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsPickerOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Section</span>
        </button>
      </div>

      {/* Main Scrollable Section Stack */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {sections.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100">Build your homepage visually</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Start with a ready-made blueprint below or add individual sections one by one. Everything is saved cleanly inside this page&apos;s frontmatter.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {STARTER_BLUEPRINTS.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => handleApplyBlueprint(bp.types)}
                  className="text-left p-3 rounded-lg border border-slate-800 bg-slate-950 hover:border-emerald-500/60 hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100">{bp.label}</span>
                    <span className="text-[11px] font-medium text-emerald-400">Use blueprint &rarr;</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{bp.description}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          sections.map((section, index) => {
            const meta = getSectionMeta(section.type);
            const isExpanded = expandedIndex === index;
            const isDragging = dragIndex === index;
            const isDropTarget = dragOverIndex === index && dragIndex !== null && dragIndex !== index;

            return (
              <div
                key={`${section.type}-${index}`}
                draggable
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverIndex !== index) setDragOverIndex(index);
                }}
                onDragLeave={() => {
                  if (dragOverIndex === index) setDragOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== index) {
                    handleMove(dragIndex, index);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={`rounded-xl border transition-colors ${
                  isDropTarget
                    ? 'border-emerald-400 bg-emerald-950/20'
                    : isExpanded
                    ? 'border-blue-500/60 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                } ${isDragging ? 'opacity-50' : ''} ${section.hidden ? 'opacity-65' : ''}`}
              >
                {/* Section Header Row */}
                <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      title="Drag to reorder"
                      className="text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedIndex(isExpanded ? null : index)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-100">{meta.label}</span>
                          {section.hidden && (
                            <span className="text-[10px] font-medium text-amber-400">Hidden</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate max-w-[260px]">
                          {getSectionPreviewTitle(section)}
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Quick Row Controls */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMove(index, index - 1)}
                      title="Move up"
                      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sections.length - 1}
                      onClick={() => handleMove(index, index + 1)}
                      title="Move down"
                      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleHidden(index)}
                      title={section.hidden ? 'Show section' : 'Hide section'}
                      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                    >
                      {section.hidden ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(index)}
                      title="Duplicate section"
                      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(index)}
                      title="Remove section"
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded Section Editor Form */}
                {isExpanded && (
                  <div className="px-3.5 pb-4 pt-3 border-t border-slate-800 space-y-3.5 bg-slate-900/50 rounded-b-xl">
                    {/* Common Appearance Row: Surface Tone + Optional Anchor ID */}
                    <div className="grid grid-cols-2 gap-2.5 pb-2.5 border-b border-slate-800/80">
                      <div>
                        <label className={labelCls}>Background Surface</label>
                        <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateSection(index, { ...section, tone: 'default' })}
                            className={`flex-1 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                              section.tone !== 'muted' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Primary
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleTone(index)}
                            className={`flex-1 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                              section.tone === 'muted' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Soft Band
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className={labelCls}>Section Anchor ID (optional)</label>
                        <input
                          type="text"
                          value={section.id || ''}
                          onChange={(e) =>
                            handleUpdateSection(index, { ...section, id: e.target.value.trim() || undefined })
                          }
                          placeholder="e.g. features, pricing, faq"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <SectionFieldsEditor
                      section={section}
                      onChange={(updated) => handleUpdateSection(index, updated)}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}

        {sections.length > 0 && (
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="w-full py-2.5 rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/70 text-xs font-semibold text-slate-400 hover:text-emerald-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add another section</span>
          </button>
        )}
      </div>

      {/* Add Section Picker Overlay */}
      {isPickerOpen && (
        <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-xs flex flex-col">
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-100">Choose a Section to Add</h3>
              <p className="text-[11px] text-slate-400">All sections adapt automatically to mobile and dark mode.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsPickerOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Close section picker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {groupedCatalog.map(([category, items]) => (
              <div key={category}>
                <h4 className="text-[11px] font-bold text-slate-400 mb-2">{category}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {items.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleAddSection(item.type)}
                      className="text-left p-3 rounded-xl border border-slate-800 bg-slate-900 hover:border-emerald-500/70 hover:bg-slate-800/80 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-100">{item.label}</div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{item.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * Per-Section Typed Field Editors (Plain-English, Zero-Code Controls)
 * ========================================================================== */

const SectionFieldsEditor: React.FC<{
  section: HomepageSection;
  onChange: (next: HomepageSection) => void;
}> = ({ section, onChange }) => {
  switch (section.type) {
    case 'hero':
      return <HeroEditor section={section} onChange={onChange} />;
    case 'logos':
      return <LogosEditor section={section} onChange={onChange} />;
    case 'stats':
      return <StatsEditor section={section} onChange={onChange} />;
    case 'features':
      return <FeaturesEditor section={section} onChange={onChange} />;
    case 'split':
      return <SplitEditor section={section} onChange={onChange} />;
    case 'steps':
      return <StepsEditor section={section} onChange={onChange} />;
    case 'testimonials':
      return <TestimonialsEditor section={section} onChange={onChange} />;
    case 'pricing':
      return <PricingEditor section={section} onChange={onChange} />;
    case 'faq':
      return <FaqEditor section={section} onChange={onChange} />;
    case 'gallery':
      return <GalleryEditor section={section} onChange={onChange} />;
    case 'about':
      return <AboutEditor section={section} onChange={onChange} />;
    case 'blog':
      return <BlogEditor section={section} onChange={onChange} />;
    case 'cta':
      return <CtaEditor section={section} onChange={onChange} />;
    case 'contact':
      return <ContactEditor section={section} onChange={onChange} />;
  }
};

const HeroEditor: React.FC<{ section: HeroSectionData; onChange: (s: HeroSectionData) => void }> = ({
  section,
  onChange,
}) => {
  const mode: 'buttons' | 'card' | 'image' = section.card ? 'card' : section.image !== undefined ? 'image' : 'buttons';
  return (
    <div className="space-y-3">
      <div>
        <label className={labelCls}>Small Kicker / Eyebrow</label>
        <input
          type="text"
          value={section.eyebrow || ''}
          onChange={(e) => onChange({ ...section, eyebrow: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Main Headline</label>
        <input
          type="text"
          value={section.headline || ''}
          onChange={(e) => onChange({ ...section, headline: e.target.value })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Sub-headline (bold highlight)</label>
        <input
          type="text"
          value={section.highlight || ''}
          onChange={(e) => onChange({ ...section, highlight: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Intro Paragraph</label>
        <textarea
          rows={2}
          value={section.lead || ''}
          onChange={(e) => onChange({ ...section, lead: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Hero Layout Style</label>
        <div className="grid grid-cols-3 gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
          {(['buttons', 'card', 'image'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                if (m === 'buttons') {
                  onChange({ ...section, card: undefined, image: undefined, imageAlt: undefined });
                } else if (m === 'card') {
                  onChange({
                    ...section,
                    image: undefined,
                    imageAlt: undefined,
                    card: section.card || {
                      title: 'Start today',
                      text: 'Everything you need to launch fast.',
                      primaryLabel: 'Get started',
                      primaryHref: '#features',
                    },
                  });
                } else {
                  onChange({ ...section, card: undefined, image: section.image || '' });
                }
              }}
              className={`py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                mode === m ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m === 'buttons' ? 'Buttons Only' : m === 'card' ? 'Side CTA Card' : 'Hero Image'}
            </button>
          ))}
        </div>
      </div>

      {mode === 'buttons' && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Primary Button Label</label>
            <input
              type="text"
              value={section.primaryLabel || ''}
              onChange={(e) => onChange({ ...section, primaryLabel: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Primary Link</label>
            <input
              type="text"
              value={section.primaryHref || ''}
              onChange={(e) => onChange({ ...section, primaryHref: e.target.value || undefined })}
              placeholder="#features or contact.html"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Secondary Button Label</label>
            <input
              type="text"
              value={section.secondaryLabel || ''}
              onChange={(e) => onChange({ ...section, secondaryLabel: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Secondary Link</label>
            <input
              type="text"
              value={section.secondaryHref || ''}
              onChange={(e) => onChange({ ...section, secondaryHref: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
        </div>
      )}

      {mode === 'card' && section.card && (
        <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2.5">
          <div>
            <label className={labelCls}>Card Title</label>
            <input
              type="text"
              value={section.card.title || ''}
              onChange={(e) => onChange({ ...section, card: { ...section.card, title: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Card Description</label>
            <textarea
              rows={2}
              value={section.card.text || ''}
              onChange={(e) => onChange({ ...section, card: { ...section.card, text: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Primary Button</label>
              <input
                type="text"
                value={section.card.primaryLabel || ''}
                onChange={(e) => onChange({ ...section, card: { ...section.card, primaryLabel: e.target.value } })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Primary Link</label>
              <input
                type="text"
                value={section.card.primaryHref || ''}
                onChange={(e) => onChange({ ...section, card: { ...section.card, primaryHref: e.target.value } })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Secondary Button</label>
              <input
                type="text"
                value={section.card.secondaryLabel || ''}
                onChange={(e) => onChange({ ...section, card: { ...section.card, secondaryLabel: e.target.value } })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Secondary Link</label>
              <input
                type="text"
                value={section.card.secondaryHref || ''}
                onChange={(e) => onChange({ ...section, card: { ...section.card, secondaryHref: e.target.value } })}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Small Footnote</label>
            <input
              type="text"
              value={section.card.note || ''}
              onChange={(e) => onChange({ ...section, card: { ...section.card, note: e.target.value || undefined } })}
              className={inputCls}
            />
          </div>
        </div>
      )}

      {mode === 'image' && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Hero Image Path or URL</label>
            <input
              type="text"
              value={section.image || ''}
              onChange={(e) => onChange({ ...section, image: e.target.value })}
              placeholder="assets/hero.png"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Image Alt Description</label>
            <input
              type="text"
              value={section.imageAlt || ''}
              onChange={(e) => onChange({ ...section, imageAlt: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const LogosEditor: React.FC<{ section: LogosSectionData; onChange: (s: LogosSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div>
      <label className={labelCls}>Bar Title</label>
      <input
        type="text"
        value={section.title || ''}
        onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
        className={inputCls}
      />
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Partners / Brands</span>
        <button
          type="button"
          onClick={() => onChange({ ...section, items: [...(section.items || []), { name: 'New Partner' }] })}
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add partner
        </button>
      </div>
      {(section.items || []).map((item, idx) => (
        <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
          <input
            type="text"
            value={item.name}
            onChange={(e) => {
              const items = [...section.items];
              items[idx] = { ...item, name: e.target.value };
              onChange({ ...section, items });
            }}
            placeholder="Brand name"
            className={inputCls}
          />
          <input
            type="text"
            value={item.url || ''}
            onChange={(e) => {
              const items = [...section.items];
              items[idx] = { ...item, url: e.target.value || undefined };
              onChange({ ...section, items });
            }}
            placeholder="Optional link URL"
            className={inputCls}
          />
          <button
            type="button"
            onClick={() => onChange({ ...section, items: section.items.filter((_, i) => i !== idx) })}
            className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  </div>
);

const StatsEditor: React.FC<{ section: StatsSectionData; onChange: (s: StatsSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Subtitle</label>
        <input
          type="text"
          value={section.subtitle || ''}
          onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Metrics</span>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              items: [...(section.items || []), { value: '100+', label: 'New metric', detail: '' }],
            })
          }
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add metric
        </button>
      </div>
      {(section.items || []).map((st, idx) => (
        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="grid grid-cols-[100px_1fr_auto] gap-2 items-center">
            <input
              type="text"
              value={st.value}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...st, value: e.target.value };
                onChange({ ...section, items });
              }}
              placeholder="99.9%"
              className={inputCls}
            />
            <input
              type="text"
              value={st.label}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...st, label: e.target.value };
                onChange({ ...section, items });
              }}
              placeholder="Label"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...section, items: section.items.filter((_, i) => i !== idx) })}
              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="text"
            value={st.detail || ''}
            onChange={(e) => {
              const items = [...section.items];
              items[idx] = { ...st, detail: e.target.value || undefined };
              onChange({ ...section, items });
            }}
            placeholder="Optional short caption"
            className={inputCls}
          />
        </div>
      ))}
    </div>
  </div>
);

const FeaturesEditor: React.FC<{ section: FeaturesSectionData; onChange: (s: FeaturesSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Columns</label>
        <select
          value={section.columns || 3}
          onChange={(e) => onChange({ ...section, columns: Number(e.target.value) === 2 ? 2 : 3 })}
          className={inputCls}
        >
          <option value={3}>3 Columns</option>
          <option value={2}>2 Columns</option>
        </select>
      </div>
    </div>
    <div>
      <label className={labelCls}>Subtitle</label>
      <input
        type="text"
        value={section.subtitle || ''}
        onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
        className={inputCls}
      />
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Feature Cards</span>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              items: [
                ...(section.items || []),
                {
                  label: String((section.items?.length || 0) + 1).padStart(2, '0'),
                  title: 'New feature',
                  text: 'Describe why this matters to your visitors.',
                },
              ],
            })
          }
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add feature
        </button>
      </div>
      {(section.items || []).map((item, idx) => (
        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="grid grid-cols-[64px_1fr_auto] gap-2 items-center">
            <input
              type="text"
              value={item.label || ''}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...item, label: e.target.value || undefined };
                onChange({ ...section, items });
              }}
              placeholder="01"
              className={inputCls}
            />
            <input
              type="text"
              value={item.title}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...item, title: e.target.value };
                onChange({ ...section, items });
              }}
              placeholder="Feature title"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...section, items: section.items.filter((_, i) => i !== idx) })}
              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <textarea
            rows={2}
            value={item.text}
            onChange={(e) => {
              const items = [...section.items];
              items[idx] = { ...item, text: e.target.value };
              onChange({ ...section, items });
            }}
            placeholder="Feature description"
            className={inputCls}
          />
        </div>
      ))}
    </div>
  </div>
);

const SplitEditor: React.FC<{ section: SplitSectionData; onChange: (s: SplitSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Eyebrow Label</label>
        <input
          type="text"
          value={section.eyebrow || ''}
          onChange={(e) => onChange({ ...section, eyebrow: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Image Position</label>
        <select
          value={section.imageSide || 'right'}
          onChange={(e) => onChange({ ...section, imageSide: e.target.value === 'left' ? 'left' : 'right' })}
          className={inputCls}
        >
          <option value="right">Image on Right</option>
          <option value="left">Image on Left</option>
        </select>
      </div>
    </div>
    <div>
      <label className={labelCls}>Heading</label>
      <input
        type="text"
        value={section.title || ''}
        onChange={(e) => onChange({ ...section, title: e.target.value })}
        className={inputCls}
      />
    </div>
    <div>
      <label className={labelCls}>Body Text</label>
      <textarea
        rows={3}
        value={section.text || ''}
        onChange={(e) => onChange({ ...section, text: e.target.value })}
        className={inputCls}
      />
    </div>
    <div>
      <label className={labelCls}>Checklist Highlights (one per line)</label>
      <textarea
        rows={3}
        value={(section.bullets || []).join('\n')}
        onChange={(e) =>
          onChange({
            ...section,
            bullets: e.target.value
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean),
          })
        }
        className={inputCls}
      />
    </div>
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Image Path or URL (optional)</label>
        <input
          type="text"
          value={section.image || ''}
          onChange={(e) => onChange({ ...section, image: e.target.value || undefined })}
          placeholder="assets/preview.png"
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Image Alt Text</label>
        <input
          type="text"
          value={section.imageAlt || ''}
          onChange={(e) => onChange({ ...section, imageAlt: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Button Label</label>
        <input
          type="text"
          value={section.buttonLabel || ''}
          onChange={(e) => onChange({ ...section, buttonLabel: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Button Link</label>
        <input
          type="text"
          value={section.buttonHref || ''}
          onChange={(e) => onChange({ ...section, buttonHref: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
    </div>
  </div>
);

const StepsEditor: React.FC<{ section: StepsSectionData; onChange: (s: StepsSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Subtitle</label>
        <input
          type="text"
          value={section.subtitle || ''}
          onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Steps</span>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              items: [
                ...(section.items || []),
                { step: String((section.items?.length || 0) + 1), title: 'Next step', text: 'Describe this step.' },
              ],
            })
          }
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add step
        </button>
      </div>
      {(section.items || []).map((st, idx) => (
        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="grid grid-cols-[54px_1fr_auto] gap-2 items-center">
            <input
              type="text"
              value={st.step || String(idx + 1)}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...st, step: e.target.value };
                onChange({ ...section, items });
              }}
              className={inputCls}
            />
            <input
              type="text"
              value={st.title}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...st, title: e.target.value };
                onChange({ ...section, items });
              }}
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...section, items: section.items.filter((_, i) => i !== idx) })}
              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <textarea
            rows={2}
            value={st.text}
            onChange={(e) => {
              const items = [...section.items];
              items[idx] = { ...st, text: e.target.value };
              onChange({ ...section, items });
            }}
            className={inputCls}
          />
        </div>
      ))}
    </div>
  </div>
);

const TestimonialsEditor: React.FC<{
  section: TestimonialsSectionData;
  onChange: (s: TestimonialsSectionData) => void;
}> = ({ section, onChange }) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Subtitle</label>
        <input
          type="text"
          value={section.subtitle || ''}
          onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Quotes</span>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              items: [...(section.items || []), { quote: 'Add customer quote here.', author: 'Name', role: 'Role' }],
            })
          }
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add quote
        </button>
      </div>
      {(section.items || []).map((t, idx) => (
        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="flex items-start gap-2">
            <textarea
              rows={2}
              value={t.quote}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...t, quote: e.target.value };
                onChange({ ...section, items });
              }}
              placeholder="Quote text"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...section, items: section.items.filter((_, i) => i !== idx) })}
              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={t.author}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...t, author: e.target.value };
                onChange({ ...section, items });
              }}
              placeholder="Author name"
              className={inputCls}
            />
            <input
              type="text"
              value={t.role || ''}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...t, role: e.target.value || undefined };
                onChange({ ...section, items });
              }}
              placeholder="Role / Company"
              className={inputCls}
            />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const PricingEditor: React.FC<{ section: PricingSectionData; onChange: (s: PricingSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Subtitle</label>
        <input
          type="text"
          value={section.subtitle || ''}
          onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Pricing Plans</span>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              plans: [
                ...(section.plans || []),
                {
                  name: 'New Plan',
                  price: '$19',
                  period: '/ month',
                  description: 'Plan summary',
                  features: ['Key feature 1', 'Key feature 2'],
                  buttonLabel: 'Get started',
                  buttonHref: '#contact',
                },
              ],
            })
          }
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add plan
        </button>
      </div>
      {(section.plans || []).map((plan, idx) => (
        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="grid grid-cols-[1fr_80px_80px_auto] gap-2 items-center">
            <input
              type="text"
              value={plan.name}
              onChange={(e) => {
                const plans = [...section.plans];
                plans[idx] = { ...plan, name: e.target.value };
                onChange({ ...section, plans });
              }}
              placeholder="Plan name"
              className={inputCls}
            />
            <input
              type="text"
              value={plan.price}
              onChange={(e) => {
                const plans = [...section.plans];
                plans[idx] = { ...plan, price: e.target.value };
                onChange({ ...section, plans });
              }}
              placeholder="$29"
              className={inputCls}
            />
            <input
              type="text"
              value={plan.period || ''}
              onChange={(e) => {
                const plans = [...section.plans];
                plans[idx] = { ...plan, period: e.target.value || undefined };
                onChange({ ...section, plans });
              }}
              placeholder="/ mo"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...section, plans: section.plans.filter((_, i) => i !== idx) })}
              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="text"
            value={plan.description || ''}
            onChange={(e) => {
              const plans = [...section.plans];
              plans[idx] = { ...plan, description: e.target.value || undefined };
              onChange({ ...section, plans });
            }}
            placeholder="Short plan description"
            className={inputCls}
          />
          <textarea
            rows={3}
            value={(plan.features || []).join('\n')}
            onChange={(e) => {
              const plans = [...section.plans];
              plans[idx] = {
                ...plan,
                features: e.target.value
                  .split('\n')
                  .map((f) => f.trim())
                  .filter(Boolean),
              };
              onChange({ ...section, plans });
            }}
            placeholder="One included feature per line"
            className={inputCls}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={plan.buttonLabel || ''}
              onChange={(e) => {
                const plans = [...section.plans];
                plans[idx] = { ...plan, buttonLabel: e.target.value || undefined };
                onChange({ ...section, plans });
              }}
              placeholder="Button label"
              className={inputCls}
            />
            <input
              type="text"
              value={plan.buttonHref || ''}
              onChange={(e) => {
                const plans = [...section.plans];
                plans[idx] = { ...plan, buttonHref: e.target.value || undefined };
                onChange({ ...section, plans });
              }}
              placeholder="Button link"
              className={inputCls}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(plan.featured)}
              onChange={(e) => {
                const plans = [...section.plans];
                plans[idx] = { ...plan, featured: e.target.checked || undefined };
                onChange({ ...section, plans });
              }}
              className="rounded border-slate-600"
            />
            <span>Highlight as recommended plan</span>
          </label>
        </div>
      ))}
    </div>
  </div>
);

const FaqEditor: React.FC<{ section: FaqSectionData; onChange: (s: FaqSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Subtitle</label>
        <input
          type="text"
          value={section.subtitle || ''}
          onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Questions & Answers</span>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              items: [...(section.items || []), { question: 'New question?', answer: 'Clear answer here.' }],
            })
          }
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add question
        </button>
      </div>
      {(section.items || []).map((qa, idx) => (
        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={qa.question}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...qa, question: e.target.value };
                onChange({ ...section, items });
              }}
              placeholder="Question"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...section, items: section.items.filter((_, i) => i !== idx) })}
              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <textarea
            rows={2}
            value={qa.answer}
            onChange={(e) => {
              const items = [...section.items];
              items[idx] = { ...qa, answer: e.target.value };
              onChange({ ...section, items });
            }}
            placeholder="Answer"
            className={inputCls}
          />
        </div>
      ))}
    </div>
  </div>
);

const GalleryEditor: React.FC<{ section: GallerySectionData; onChange: (s: GallerySectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Columns</label>
        <select
          value={section.columns || 3}
          onChange={(e) => onChange({ ...section, columns: Number(e.target.value) === 2 ? 2 : 3 })}
          className={inputCls}
        >
          <option value={3}>3 Columns</option>
          <option value={2}>2 Columns</option>
        </select>
      </div>
    </div>
    <div>
      <label className={labelCls}>Subtitle</label>
      <input
        type="text"
        value={section.subtitle || ''}
        onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
        className={inputCls}
      />
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">Gallery Items</span>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              items: [...(section.items || []), { image: '', caption: 'Caption for image' }],
            })
          }
          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
        >
          + Add image
        </button>
      </div>
      {(section.items || []).map((item, idx) => (
        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={item.image}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...item, image: e.target.value };
                onChange({ ...section, items });
              }}
              placeholder="Image path (e.g. assets/photo.jpg) or URL"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...section, items: section.items.filter((_, i) => i !== idx) })}
              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={item.caption || ''}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...item, caption: e.target.value || undefined };
                onChange({ ...section, items });
              }}
              placeholder="Caption"
              className={inputCls}
            />
            <input
              type="text"
              value={item.href || ''}
              onChange={(e) => {
                const items = [...section.items];
                items[idx] = { ...item, href: e.target.value || undefined };
                onChange({ ...section, items });
              }}
              placeholder="Optional click link"
              className={inputCls}
            />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const AboutEditor: React.FC<{ section: AboutSectionData; onChange: (s: AboutSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Role / Kicker</label>
        <input
          type="text"
          value={section.role || ''}
          onChange={(e) => onChange({ ...section, role: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Heading</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Photo Path / URL (optional)</label>
        <input
          type="text"
          value={section.photo || ''}
          onChange={(e) => onChange({ ...section, photo: e.target.value || undefined })}
          placeholder="assets/founder.jpg"
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Monogram Initials (fallback)</label>
        <input
          type="text"
          value={section.initials || ''}
          onChange={(e) => onChange({ ...section, initials: e.target.value || undefined })}
          placeholder="VL"
          className={inputCls}
        />
      </div>
    </div>
    <div>
      <label className={labelCls}>Story Paragraphs (blank line between paragraphs)</label>
      <textarea
        rows={4}
        value={(section.paragraphs || []).join('\n\n')}
        onChange={(e) =>
          onChange({
            ...section,
            paragraphs: e.target.value
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean),
          })
        }
        className={inputCls}
      />
    </div>
    <div>
      <label className={labelCls}>Signature</label>
      <input
        type="text"
        value={section.signature || ''}
        onChange={(e) => onChange({ ...section, signature: e.target.value || undefined })}
        className={inputCls}
      />
    </div>
  </div>
);

const BlogEditor: React.FC<{ section: BlogSectionData; onChange: (s: BlogSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Posts to Show</label>
        <select
          value={section.limit || 3}
          onChange={(e) => onChange({ ...section, limit: Number(e.target.value) })}
          className={inputCls}
        >
          <option value={2}>2 Posts</option>
          <option value={3}>3 Posts</option>
          <option value={4}>4 Posts</option>
          <option value={6}>6 Posts</option>
        </select>
      </div>
    </div>
    <div>
      <label className={labelCls}>Subtitle</label>
      <input
        type="text"
        value={section.subtitle || ''}
        onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
        className={inputCls}
      />
    </div>
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>&ldquo;View all&rdquo; Link Label (optional)</label>
        <input
          type="text"
          value={section.ctaLabel || ''}
          onChange={(e) => onChange({ ...section, ctaLabel: e.target.value || undefined })}
          placeholder="Read all articles"
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>&ldquo;View all&rdquo; Link URL</label>
        <input
          type="text"
          value={section.ctaHref || ''}
          onChange={(e) => onChange({ ...section, ctaHref: e.target.value || undefined })}
          placeholder="blog.html"
          className={inputCls}
        />
      </div>
    </div>
  </div>
);

const CtaEditor: React.FC<{ section: CtaSectionData; onChange: (s: CtaSectionData) => void }> = ({
  section,
  onChange,
}) => {
  const isNewsletter = Boolean(section.newsletter);
  return (
    <div className="space-y-3">
      <div>
        <label className={labelCls}>Headline</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Supporting Text</label>
        <textarea
          rows={2}
          value={section.text || ''}
          onChange={(e) => onChange({ ...section, text: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Action Style</label>
        <div className="grid grid-cols-2 gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => onChange({ ...section, newsletter: undefined })}
            className={`py-1 text-[11px] font-medium rounded-md cursor-pointer ${
              !isNewsletter ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Action Buttons
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                newsletter: section.newsletter || {
                  provider: 'mailto',
                  email: 'hello@example.com',
                  emailPlaceholder: 'you@domain.com',
                  buttonLabel: 'Subscribe',
                },
              })
            }
            className={`py-1 text-[11px] font-medium rounded-md cursor-pointer ${
              isNewsletter ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Newsletter Signup
          </button>
        </div>
      </div>

      {!isNewsletter ? (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Primary Button</label>
            <input
              type="text"
              value={section.buttonLabel || ''}
              onChange={(e) => onChange({ ...section, buttonLabel: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Primary Link</label>
            <input
              type="text"
              value={section.buttonHref || ''}
              onChange={(e) => onChange({ ...section, buttonHref: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Recipient Email (mailto)</label>
            <input
              type="email"
              value={section.newsletter?.email || ''}
              onChange={(e) =>
                onChange({ ...section, newsletter: { ...section.newsletter, email: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Or Form Action URL</label>
            <input
              type="text"
              value={section.newsletter?.action || ''}
              onChange={(e) =>
                onChange({
                  ...section,
                  newsletter: { ...section.newsletter, action: e.target.value || undefined },
                })
              }
              placeholder="Buttondown / Formspree URL"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Button Label</label>
            <input
              type="text"
              value={section.newsletter?.buttonLabel || 'Subscribe'}
              onChange={(e) =>
                onChange({ ...section, newsletter: { ...section.newsletter, buttonLabel: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Email Placeholder</label>
            <input
              type="text"
              value={section.newsletter?.emailPlaceholder || 'you@domain.com'}
              onChange={(e) =>
                onChange({ ...section, newsletter: { ...section.newsletter, emailPlaceholder: e.target.value } })
              }
              className={inputCls}
            />
          </div>
        </div>
      )}

      <div>
        <label className={labelCls}>Small Footnote</label>
        <input
          type="text"
          value={section.note || ''}
          onChange={(e) => onChange({ ...section, note: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
    </div>
  );
};

const ContactEditor: React.FC<{ section: ContactSectionData; onChange: (s: ContactSectionData) => void }> = ({
  section,
  onChange,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className={labelCls}>Section Title</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ ...section, title: e.target.value || undefined })}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Form Delivery</label>
        <select
          value={section.provider || 'mailto'}
          onChange={(e) =>
            onChange({
              ...section,
              provider: e.target.value as ContactSectionData['provider'],
            })
          }
          className={inputCls}
        >
          <option value="mailto">Email App (mailto)</option>
          <option value="formspree">Formspree</option>
          <option value="web3forms">Web3Forms</option>
          <option value="netlify">Netlify Forms</option>
          <option value="custom">Custom Endpoint</option>
        </select>
      </div>
    </div>
    <div>
      <label className={labelCls}>Subtitle</label>
      <input
        type="text"
        value={section.subtitle || ''}
        onChange={(e) => onChange({ ...section, subtitle: e.target.value || undefined })}
        className={inputCls}
      />
    </div>
    <div className="grid grid-cols-2 gap-2">
      {(section.provider || 'mailto') === 'mailto' ? (
        <div>
          <label className={labelCls}>Recipient Email</label>
          <input
            type="email"
            value={section.email || ''}
            onChange={(e) => onChange({ ...section, email: e.target.value })}
            placeholder="hello@example.com"
            className={inputCls}
          />
        </div>
      ) : section.provider === 'web3forms' ? (
        <div>
          <label className={labelCls}>Web3Forms Access Key</label>
          <input
            type="text"
            value={section.accessKey || ''}
            onChange={(e) => onChange({ ...section, accessKey: e.target.value })}
            placeholder="Your Web3Forms key"
            className={inputCls}
          />
        </div>
      ) : (
        <div>
          <label className={labelCls}>Form Endpoint URL</label>
          <input
            type="text"
            value={section.action || ''}
            onChange={(e) => onChange({ ...section, action: e.target.value })}
            placeholder="https://formspree.io/f/..."
            className={inputCls}
          />
        </div>
      )}
      <div>
        <label className={labelCls}>Submit Button Label</label>
        <input
          type="text"
          value={section.buttonLabel || 'Send message'}
          onChange={(e) => onChange({ ...section, buttonLabel: e.target.value })}
          className={inputCls}
        />
      </div>
    </div>
    <div>
      <label className={labelCls}>Helper Note</label>
      <input
        type="text"
        value={section.note || ''}
        onChange={(e) => onChange({ ...section, note: e.target.value || undefined })}
        className={inputCls}
      />
    </div>
  </div>
);
