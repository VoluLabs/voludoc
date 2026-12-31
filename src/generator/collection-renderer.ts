import type { ResolvedCollection, ResolvedContent, ResolvedPost } from '../core/types.js';
import { escapeHtml } from './markdown-to-html.js';

export const COLLECTION_FEED_PLACEHOLDER = '<!-- VOLUDOC_COLLECTION_FEED_PLACEHOLDER -->';

export interface CollectionRenderOptions {
  baseUrl: string;
  cleanUrls: boolean;
  /** Resolve a target item to a clean href from the collection page */
  resolveItemHref: (target: ResolvedContent) => string;
}

function getItemCategories(item: ResolvedContent): string[] {
  if (item.kind === 'post' && Array.isArray(item.categories) && item.categories.length > 0) {
    return item.categories;
  }
  const fmCats = item.frontmatter?.categories;
  if (Array.isArray(fmCats)) return fmCats.map(String).filter(Boolean);
  if (typeof fmCats === 'string' && fmCats.trim()) return [fmCats.trim()];
  return [];
}

function getItemTags(item: ResolvedContent): string[] {
  if (item.kind === 'post' && Array.isArray(item.tags) && item.tags.length > 0) {
    return item.tags;
  }
  const fmTags = item.frontmatter?.tags;
  if (Array.isArray(fmTags)) return fmTags.map(String).filter(Boolean);
  if (typeof fmTags === 'string' && fmTags.trim()) return [fmTags.trim()];
  return [];
}

function getItemDate(item: ResolvedContent): string {
  if (item.kind === 'post' && (item as ResolvedPost).publishedAt) {
    return String((item as ResolvedPost).publishedAt).slice(0, 10);
  }
  if (item.frontmatter?.publishedAt) return String(item.frontmatter.publishedAt).slice(0, 10);
  if (item.frontmatter?.date) return String(item.frontmatter.date).slice(0, 10);
  return '';
}

function buildQuerySummary(collection: ResolvedCollection): string {
  const parts: string[] = [];
  const f = collection.query?.filter;
  if (f?.kind) parts.push(`Kind: ${f.kind}`);
  if (f?.categories && f.categories.length > 0) parts.push(`Category: ${f.categories.join(', ')}`);
  if (f?.tags && f.tags.length > 0) parts.push(`Tag: ${f.tags.join(', ')}`);
  if (f?.publishedAfter) parts.push(`From ${f.publishedAfter}`);
  if (f?.publishedBefore) parts.push(`Until ${f.publishedBefore}`);
  if (collection.query?.sort?.field) {
    const dir = collection.query.sort.direction || (collection.query.sort.field === 'publishedAt' ? 'desc' : 'asc');
    parts.push(`Sorted by ${collection.query.sort.field} (${dir})`);
  }
  if (collection.query?.limit) {
    parts.push(`Limit: ${collection.query.limit}`);
  }
  return parts.join(' · ');
}

export interface CollectionFilterBarConfig {
  enabled: boolean;
  search: boolean;
  categories: boolean;
  tags: boolean;
  sort: boolean;
}

function resolveFilterBarConfig(frontmatter: Record<string, unknown> | undefined): CollectionFilterBarConfig {
  const raw =
    frontmatter?.showFilters ??
    frontmatter?.filterBar ??
    frontmatter?.interactiveFilter;

  if (raw === true) {
    return { enabled: true, search: true, categories: true, tags: true, sort: true };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const search = obj.search !== false;
    const categories = obj.categories !== false;
    const tags = obj.tags !== false;
    const sort = obj.sort !== false;
    return {
      enabled: search || categories || tags || sort,
      search,
      categories,
      tags,
      sort,
    };
  }
  return { enabled: false, search: false, categories: false, tags: false, sort: false };
}

/**
 * Renders the resolved items of a `kind: collection` document.
 * Interactive search, category, tag, and sort controls are opt-in via frontmatter `showFilters: true`
 * (or granular `showFilters: { search, categories, tags, sort }`).
 */
export function renderCollectionFeedHtml(
  collection: ResolvedCollection,
  allPages: ResolvedContent[],
  options: CollectionRenderOptions
): string {
  const pageById = new Map<string, ResolvedContent>();
  for (const p of allPages) {
    pageById.set(p.id, p);
  }

  const matchedItems: ResolvedContent[] = [];
  for (const id of collection.items || []) {
    const found = pageById.get(id);
    if (found && !found.hidden) {
      matchedItems.push(found);
    }
  }

  const filterBar = resolveFilterBarConfig(collection.frontmatter);
  const showQuerySummary = Boolean(collection.frontmatter?.showQuerySummary);

  const allCategories = filterBar.categories
    ? Array.from(
        new Set(matchedItems.flatMap((it) => getItemCategories(it).map((c) => c.trim())).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b))
    : [];

  const allTags = filterBar.tags
    ? Array.from(
        new Set(matchedItems.flatMap((it) => getItemTags(it).map((t) => t.trim())).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b))
    : [];

  const querySummary = showQuerySummary ? buildQuerySummary(collection) : '';
  const collectionDomId = `vc-${collection.slug.replace(/[^a-z0-9]+/gi, '-') || 'collection'}`;

  const categoryButtonsHtml =
    filterBar.categories && allCategories.length > 1
      ? `<div class="vc-filter-group" role="group" aria-label="Filter by category">
          <span class="vc-filter-label">Category</span>
          <div class="vc-btn-row">
            <button type="button" class="vc-filter-btn is-active" data-vc-cat="">All</button>
            ${allCategories
              .map(
                (cat) =>
                  `<button type="button" class="vc-filter-btn" data-vc-cat="${escapeHtml(cat.toLowerCase())}">${escapeHtml(cat)}</button>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  const tagButtonsHtml =
    filterBar.tags && allTags.length > 1
      ? `<div class="vc-filter-group" role="group" aria-label="Filter by tag">
          <span class="vc-filter-label">Tag</span>
          <div class="vc-btn-row">
            <button type="button" class="vc-filter-btn is-active" data-vc-tag="">All</button>
            ${allTags
              .map(
                (tag) =>
                  `<button type="button" class="vc-filter-btn" data-vc-tag="${escapeHtml(tag.toLowerCase())}">#${escapeHtml(tag)}</button>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  const cardsHtml =
    matchedItems.length > 0
      ? matchedItems
          .map((item, idx) => {
            const href = options.resolveItemHref(item);
            const date = getItemDate(item);
            const cats = getItemCategories(item);
            const tags = getItemTags(item);
            const readingTime = item.readingTime?.text || '';
            const desc = item.description || item.excerpt || '';
            const metaParts: string[] = [];
            if (date) metaParts.push(`<span>${escapeHtml(date)}</span>`);
            if (cats.length > 0) metaParts.push(`<span>${escapeHtml(cats.join(', '))}</span>`);
            if (readingTime) metaParts.push(`<span>${escapeHtml(readingTime)}</span>`);
            if (tags.length > 0) {
              metaParts.push(`<span class="vc-card-tags">${tags.map((t) => `#${escapeHtml(t)}`).join(' ')}</span>`);
            }

            const searchBlob = [item.title, desc, ...cats, ...tags, date].join(' ').toLowerCase();
            return `<article
              class="vc-card"
              data-vc-item="true"
              data-vc-order="${idx}"
              data-vc-title="${escapeHtml(item.title.toLowerCase())}"
              data-vc-date="${escapeHtml(date)}"
              data-vc-cats="${escapeHtml(cats.map((c) => c.toLowerCase()).join('|'))}"
              data-vc-tags="${escapeHtml(tags.map((t) => t.toLowerCase()).join('|'))}"
              data-vc-search="${escapeHtml(searchBlob)}"
            >
              ${metaParts.length > 0 ? `<div class="vc-card-meta">${metaParts.join('<span aria-hidden="true">·</span>')}</div>` : ''}
              <h3 class="vc-card-title"><a href="${escapeHtml(href)}">${escapeHtml(item.title)}</a></h3>
              ${desc ? `<p class="vc-card-desc">${escapeHtml(desc)}</p>` : ''}
            </article>`;
          })
          .join('\n')
      : `<div class="vc-empty-initial">No documents match this collection query yet.</div>`;

  const showControls = filterBar.enabled && matchedItems.length > 0;
  const topRowHtml =
    filterBar.search || filterBar.sort
      ? `<div class="vc-toolbar-top">
      ${
        filterBar.search
          ? `<div class="vc-search-wrap">
        <input type="search" class="vc-search-input" data-vc-search-input placeholder="Filter ${matchedItems.length} ${matchedItems.length === 1 ? 'item' : 'items'}..." aria-label="Filter collection items" />
      </div>`
          : ''
      }
      ${
        filterBar.sort
          ? `<div class="vc-sort-wrap">
        <label class="vc-sort-label" for="${escapeHtml(collectionDomId)}-sort">Sort</label>
        <select id="${escapeHtml(collectionDomId)}-sort" class="vc-sort-select" data-vc-sort>
          <option value="default">Collection order</option>
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="title-asc">Title (A–Z)</option>
          <option value="title-desc">Title (Z–A)</option>
        </select>
      </div>`
          : ''
      }
    </div>`
      : '';

  return `<section class="voludoc-collection-view" id="${escapeHtml(collectionDomId)}"${showControls ? ' data-voludoc-collection="true"' : ''}>
  ${querySummary ? `<p class="vc-query-summary">${escapeHtml(querySummary)}</p>` : ''}
  ${
    showControls
      ? `<div class="vc-toolbar">
    ${topRowHtml}
    ${categoryButtonsHtml}
    ${tagButtonsHtml}
    <div class="vc-status-row">
      <span class="vc-count" data-vc-count>Showing ${matchedItems.length} of ${matchedItems.length}</span>
      <button type="button" class="vc-reset-btn" data-vc-reset hidden>Clear filters</button>
    </div>
  </div>`
      : ''
  }
  <div class="vc-list" data-vc-list>
    ${cardsHtml}
  </div>
  ${
    showControls
      ? `<div class="vc-empty-filtered" data-vc-empty hidden>
    <p>No items match your active filters.</p>
    <button type="button" class="vc-reset-btn" data-vc-reset>Clear all filters</button>
  </div>`
      : ''
  }
</section>`;
}

export function getCollectionFeedStyles(): string {
  return `
/* VoluDoc Dynamic Collection View & Interactive Filters */
.voludoc-collection-view {
  margin-top: 2rem;
  font-family: var(--font-sans, var(--volu-font-sans, inherit));
}
.vc-query-summary {
  margin: 0 0 1.15rem !important;
  font-size: 0.84rem;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  letter-spacing: 0.01em;
}
.vc-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1rem 1.15rem;
  margin-bottom: 1.5rem;
  border-radius: var(--radius, var(--volu-radius, 10px));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
  background: var(--bg-surface, var(--bg-alt, var(--volu-surface-subtle, #f8fafc)));
}
.vc-toolbar-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.vc-search-wrap {
  flex: 1 1 220px;
}
.vc-search-input {
  width: 100%;
  box-sizing: border-box;
  padding: 0.55rem 0.85rem;
  font-size: 0.9rem;
  font-family: inherit;
  color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
  background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  border-radius: 8px;
  outline: none;
  transition: border-color 0.15s ease;
}
.vc-search-input:focus {
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
}
.vc-sort-wrap {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}
.vc-sort-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
}
.vc-sort-select {
  padding: 0.5rem 0.75rem;
  font-size: 0.86rem;
  font-family: inherit;
  color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
  background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  border-radius: 8px;
  cursor: pointer;
}
.vc-filter-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}
.vc-filter-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  min-width: 60px;
}
.vc-btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.vc-filter-btn {
  appearance: none;
  padding: 0.32rem 0.72rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  border-radius: 7px;
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  background: var(--bg-page, var(--bg, var(--volu-bg, #ffffff)));
  color: var(--text-secondary, var(--text-muted, var(--volu-text-secondary, #475569)));
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.vc-filter-btn:hover {
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  color: var(--text-main, var(--text, var(--volu-text, #0f172a)));
}
.vc-filter-btn.is-active {
  background: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  color: #ffffff;
}
.vc-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.5rem;
  border-top: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
  font-size: 0.82rem;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  font-variant-numeric: tabular-nums;
}
.vc-reset-btn {
  appearance: none;
  background: transparent;
  border: none;
  padding: 0.2rem 0.4rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  cursor: pointer;
}
.vc-reset-btn:hover {
  text-decoration: underline;
}
.vc-list {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}
.vc-card {
  padding: 1.15rem 1.3rem;
  border-radius: var(--radius, var(--volu-radius, 10px));
  border: 1px solid var(--border-color, var(--border, var(--volu-border, #e2e8f0)));
  background: var(--bg-surface, var(--bg-alt, var(--volu-surface, #ffffff)));
  transition: border-color 0.16s ease, transform 0.16s ease;
}
.vc-card:hover {
  border-color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  transform: translateY(-1px);
}
.vc-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.8rem;
  color: var(--text-muted, var(--volu-text-muted, #64748b));
  font-variant-numeric: tabular-nums;
  margin-bottom: 0.35rem;
}
.vc-card-tags {
  color: var(--accent, var(--primary, var(--volu-accent, #2563eb)));
  font-weight: 600;
}
.vc-card-title {
  margin: 0 !important;
  font-size: 1.12rem !important;
  font-weight: 700 !important;
  line-height: 1.35 !important;
  border: none !important;
  padding: 0 !important;
}
.vc-card-title a {
  color: var(--text-main, var(--text, var(--volu-text, #0f172a))) !important;
  text-decoration: none !important;
}
.vc-card-title a:hover {
  color: var(--accent, var(--primary, var(--volu-accent, #2563eb))) !important;
}
.vc-card-desc {
  margin: 0.45rem 0 0 !important;
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--text-secondary, var(--text-muted, var(--volu-text-secondary, #475569)));
}
.vc-empty-initial,
.vc-empty-filtered {
  padding: 2rem 1.25rem;
  text-align: center;
  border-radius: var(--radius, var(--volu-radius, 10px));
  border: 1px dashed var(--border-color, var(--border, var(--volu-border, #cbd5e1)));
  color: var(--text-muted, var(--volu-text-muted, #64748b));
}
.vc-empty-filtered p {
  margin: 0 0 0.5rem;
}
`;
}

export function getCollectionFeedScript(): string {
  return `
(function() {
  var sections = document.querySelectorAll('[data-voludoc-collection="true"]');
  sections.forEach(function(root) {
    var listEl = root.querySelector('[data-vc-list]');
    if (!listEl) return;
    var items = Array.prototype.slice.call(listEl.querySelectorAll('[data-vc-item="true"]'));
    var searchInput = root.querySelector('[data-vc-search-input]');
    var sortSelect = root.querySelector('[data-vc-sort]');
    var catBtns = Array.prototype.slice.call(root.querySelectorAll('[data-vc-cat]'));
    var tagBtns = Array.prototype.slice.call(root.querySelectorAll('[data-vc-tag]'));
    var countEl = root.querySelector('[data-vc-count]');
    var emptyEl = root.querySelector('[data-vc-empty]');
    var resetBtns = Array.prototype.slice.call(root.querySelectorAll('[data-vc-reset]'));

    var state = { q: '', cat: '', tag: '', sort: 'default' };

    function apply() {
      var q = state.q.trim().toLowerCase();
      var sorted = items.slice().sort(function(a, b) {
        if (state.sort === 'date-desc') {
          return (b.getAttribute('data-vc-date') || '').localeCompare(a.getAttribute('data-vc-date') || '');
        }
        if (state.sort === 'date-asc') {
          return (a.getAttribute('data-vc-date') || '').localeCompare(b.getAttribute('data-vc-date') || '');
        }
        if (state.sort === 'title-asc') {
          return (a.getAttribute('data-vc-title') || '').localeCompare(b.getAttribute('data-vc-title') || '');
        }
        if (state.sort === 'title-desc') {
          return (b.getAttribute('data-vc-title') || '').localeCompare(a.getAttribute('data-vc-title') || '');
        }
        return Number(a.getAttribute('data-vc-order') || '0') - Number(b.getAttribute('data-vc-order') || '0');
      });

      var visible = 0;
      sorted.forEach(function(el) {
        listEl.appendChild(el);
        var cats = (el.getAttribute('data-vc-cats') || '').split('|').filter(Boolean);
        var tags = (el.getAttribute('data-vc-tags') || '').split('|').filter(Boolean);
        var blob = el.getAttribute('data-vc-search') || '';
        var ok = true;
        if (q && blob.indexOf(q) === -1) ok = false;
        if (ok && state.cat && cats.indexOf(state.cat) === -1) ok = false;
        if (ok && state.tag && tags.indexOf(state.tag) === -1) ok = false;
        el.style.display = ok ? '' : 'none';
        if (ok) visible++;
      });

      if (countEl) {
        countEl.textContent = 'Showing ' + visible + ' of ' + items.length;
      }
      var hasActiveFilter = Boolean(q || state.cat || state.tag || state.sort !== 'default');
      resetBtns.forEach(function(btn) {
        if (btn.closest('[data-vc-empty]')) return;
        btn.hidden = !hasActiveFilter;
      });
      if (emptyEl) {
        emptyEl.hidden = visible > 0;
      }
    }

    if (searchInput) {
      searchInput.addEventListener('input', function(e) {
        state.q = e.target.value || '';
        apply();
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener('change', function(e) {
        state.sort = e.target.value || 'default';
        apply();
      });
    }
    catBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.cat = btn.getAttribute('data-vc-cat') || '';
        catBtns.forEach(function(b) { b.classList.toggle('is-active', b === btn); });
        apply();
      });
    });
    tagBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.tag = btn.getAttribute('data-vc-tag') || '';
        tagBtns.forEach(function(b) { b.classList.toggle('is-active', b === btn); });
        apply();
      });
    });
    resetBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.q = '';
        state.cat = '';
        state.tag = '';
        state.sort = 'default';
        if (searchInput) searchInput.value = '';
        if (sortSelect) sortSelect.value = 'default';
        catBtns.forEach(function(b) { b.classList.toggle('is-active', (b.getAttribute('data-vc-cat') || '') === ''); });
        tagBtns.forEach(function(b) { b.classList.toggle('is-active', (b.getAttribute('data-vc-tag') || '') === ''); });
        apply();
      });
    });
  });
})();
`;
}

/**
 * Injects rendered collection feed HTML + scoped CSS + interactive filter script into final page HTML.
 */
export function injectCollectionFeedIntoHtml(html: string, feedHtml: string): string {
  let out = html;
  if (out.includes(COLLECTION_FEED_PLACEHOLDER)) {
    out = out.replace(COLLECTION_FEED_PLACEHOLDER, feedHtml);
  } else if (/<\/article>/i.test(out)) {
    out = out.replace(/<\/article>/i, `${feedHtml}\n</article>`);
  } else if (/<\/main>/i.test(out)) {
    out = out.replace(/<\/main>/i, `${feedHtml}\n</main>`);
  } else if (/<\/body>/i.test(out)) {
    out = out.replace(/<\/body>/i, `${feedHtml}\n</body>`);
  } else {
    out += `\n${feedHtml}`;
  }

  const styleTag = `  <style id="voludoc-collection-styles">${getCollectionFeedStyles()}</style>\n`;
  if (!out.includes('id="voludoc-collection-styles"')) {
    out = /<\/head>/i.test(out) ? out.replace(/<\/head>/i, `${styleTag}</head>`) : `${styleTag}${out}`;
  }

  if (feedHtml.includes('data-voludoc-collection="true"') && !out.includes('id="voludoc-collection-script"')) {
    const scriptTag = `  <script id="voludoc-collection-script">${getCollectionFeedScript()}</script>\n`;
    out = /<\/body>/i.test(out) ? out.replace(/<\/body>/i, `${scriptTag}</body>`) : `${out}${scriptTag}`;
  }

  return out;
}
