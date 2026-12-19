<script lang="ts">
  import { marked } from 'marked';
  import type { GlossaryEntry } from '../data/types';
  import { activeCodex } from '../data/active.svelte';
  import Sheet from './Sheet.svelte';

  /**
   * Markdown from data/ (the repo's own files, reviewed in CI), with the first mention of each
   * glossary term turned into a tap target that opens its definition.
   */
  let { md, exclude, link = true }: { md: string; exclude?: string; link?: boolean } = $props();

  // Rich text is rebuilt on every navigation, and the faction only changes by navigating or from Codex home.
  const glossary = activeCodex().glossary;
  const html = $derived(marked.parse(md, { async: false, gfm: true }) as string);
  let open: GlossaryEntry | null = $state(null);

  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const terms = glossary
    .flatMap((g) => g.match.filter((m) => m.length >= 4).map((m) => ({ m, g })))
    .sort((a, b) => b.m.length - a.m.length);
  const pattern = new RegExp(`\\b(${terms.map((t) => escape(t.m)).join('|')})\\b`, 'i');
  const byStem = new Map(terms.map((t) => [t.m, t.g]));

  function linkTerms(node: HTMLElement, _html: string) {
    const run = () => {
      if (!link) return;
      const seen = new Set<string>(exclude ? [exclude] : []);
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          n.parentElement?.closest('a,button,code,h1,h2,h3,h4,th') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      const texts: Text[] = [];
      while (walker.nextNode()) texts.push(walker.currentNode as Text);
      for (let text of texts) {
        let offset = 0;
        for (;;) {
          const rest = text.data.slice(offset);
          const m = pattern.exec(rest);
          if (!m) break;
          const entry = byStem.get(m[1].toLowerCase());
          if (!entry || seen.has(entry.id)) {
            offset += m.index + m[1].length;
            continue;
          }
          seen.add(entry.id);
          const start = offset + m.index;
          const word = text.splitText(start);
          const after = word.splitText(m[1].length);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gloss';
          btn.dataset.gloss = entry.id;
          btn.textContent = word.data;
          word.replaceWith(btn);
          text = after;
          offset = 0;
        }
      }
    };
    run();
    return { update: run };
  }

  function onclick(e: MouseEvent) {
    const id = (e.target as HTMLElement).closest<HTMLElement>('button.gloss')?.dataset.gloss;
    if (id) open = glossary.find((g) => g.id === id) ?? null;
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="prose" {onclick}>
  {#key html}
    <div use:linkTerms={html}>{@html html}</div>
  {/key}
</div>

<Sheet open={!!open} title={open?.name ?? ''} onclose={() => (open = null)}>
  {#if open}<p class="def">{open.text}</p>{/if}
</Sheet>

<style>
  .prose {
    font-family: var(--font-prose);
    font-size: var(--text-md);
    line-height: 1.55;
  }
  .prose :global(p) {
    margin: 0 0 0.8em;
  }
  .prose :global(p:last-child) {
    margin-bottom: 0;
  }
  .prose :global(ul),
  .prose :global(ol) {
    margin: 0 0 0.8em;
    padding-left: 1.3em;
  }
  .prose :global(li) {
    margin-bottom: 0.3em;
  }
  .prose :global(strong) {
    font-weight: 700;
  }
  .prose :global(h3) {
    margin: 1.2em 0 0.4em;
    font-family: var(--font-ui);
    font-size: var(--text-md);
    font-weight: 800;
  }
  .prose :global(table) {
    display: block;
    max-width: 100%;
    margin: 0 0 1em;
    overflow-x: auto;
    border-collapse: collapse;
    font-family: var(--font-ui);
    font-size: var(--text-sm);
    line-height: 1.35;
  }
  .prose :global(th),
  .prose :global(td) {
    padding: 6px 8px;
    border-bottom: 1px solid var(--parchment-line);
    text-align: left;
    vertical-align: top;
  }
  .prose :global(th) {
    color: var(--ink-gold);
    font-weight: 800;
    white-space: nowrap;
  }
  .prose :global(hr) {
    margin: 1.2em 0;
    border: 0;
    border-top: 1px solid var(--parchment-line);
  }
  .prose :global(button.gloss) {
    padding: 0;
    border: 0;
    border-bottom: 1px dotted currentColor;
    background: none;
    color: inherit;
    font: inherit;
    cursor: help;
  }
  :global(.leaf) .prose :global(button.gloss) {
    color: var(--ink-gold);
  }
  .def {
    font-family: var(--font-prose);
    line-height: 1.55;
  }
</style>
