import { loadCodex } from '../../lib/data/codex';
import type { RulesSection } from '../../lib/data/types';
import { buildIndex, type SearchIndex } from '../../lib/domain/search';

/** Codex tab UI state that survives moving between pages (the search box keeps its text). */
export const codexUi = $state({ query: '', s: 4, t: 4 });

let index: SearchIndex | null = null;
export const searchIndex = () => (index ??= buildIndex(loadCodex()));

export interface Chapter {
  file: string;
  title: string;
  sections: RulesSection[];
}

/** Rules sections grouped by their source file, in file order. */
export function chapters(): Chapter[] {
  const out: Chapter[] = [];
  for (const s of loadCodex().rules) {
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
