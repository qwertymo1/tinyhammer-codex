import { activeCodex } from '../../lib/data/active.svelte';
import type { RulesSection } from '../../lib/data/types';
import { buildIndex, type SearchIndex } from '../../lib/domain/search';

/** Codex tab UI state that survives moving between pages (the search box keeps its text). */
export const codexUi = $state({ query: '', s: 4, t: 4 });

const indexes = new Map<string, SearchIndex>();
/** The search index for the active faction's codex, built once per faction. */
export const searchIndex = (): SearchIndex => {
  const c = activeCodex();
  let i = indexes.get(c.faction.id);
  if (!i) indexes.set(c.faction.id, (i = buildIndex(c)));
  return i;
};

export interface Chapter {
  file: string;
  title: string;
  sections: RulesSection[];
}

/** Rules sections grouped by their source file, in file order. */
export function chapters(): Chapter[] {
  const out: Chapter[] = [];
  for (const s of activeCodex().rules) {
    const file = s.id.split('/')[0];
    let ch = out.find((c) => c.file === file);
    if (!ch) out.push((ch = { file, title: s.chapter, sections: [] }));
    ch.sections.push(s);
  }
  return out;
}

/** Scrolls the page to an element id once it has rendered. */
export function scrollToId(id: string | undefined) {
  if (!id) return;
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
}
