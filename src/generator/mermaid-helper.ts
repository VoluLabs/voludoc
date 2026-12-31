/**
 * Helper utility for injecting Mermaid script tags and styles into generated HTML pages.
 */

export function getMermaidScriptTag(): string {
  return `<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs';
  mermaid.initialize({
    startOnLoad: true,
    theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'default',
    securityLevel: 'loose',
    fontFamily: 'inherit'
  });
</script>`;
}

export function getMermaidStyles(): string {
  return `
/* Mermaid Diagram Styling */
.mermaid {
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--code-bg, #f8fafc);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 8px;
  padding: 1.5rem;
  margin: 1.5rem 0;
  overflow-x: auto;
}
[data-theme="dark"] .mermaid {
  background: var(--code-bg, #111827);
  border-color: var(--border-color, #1e293b);
}
`;
}
