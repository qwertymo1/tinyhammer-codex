import type { Codex, GlossaryEntry } from '../data/types';

export type HitKind = 'rule' | 'glossary' | 'unit' | 'weapon' | 'stratagem';

export interface SearchHit {
  kind: HitKind;
  id: string;
  title: string;
  snippet: string;
  href: string;
}

interface Entry extends SearchHit {
  titleLc: string;
  body: string;
  bodyLc: string;
}

export interface SearchIndex {
  entries: Entry[];
}

/** URL path segment for each glossary kind (also the Codex chapter it is listed under). */
export const GLOSSARY_CHAPTERS: Record<GlossaryEntry['kind'], string> = {
  'weapon-type': 'Weapon Types',
  'weapon-rule': 'Weapon Rules',
  usr: 'Universal Special Rules',
  'unit-type': 'Unit Types',
  term: 'Terms',
};

const hash = (...parts: string[]) => '#/' + ['codex', ...parts.map(encodeURIComponent)].join('/');

/** Rule markdown to plain text for snippets. */
const plain = (md: string) =>
  md
    .replace(/^#+\s*/gm, '')
    .replace(/[*_`>|]/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/-{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function entry(kind: HitKind, id: string, title: string, body: string, href: string): Entry {
  const text = plain(body);
  return { kind, id, title, snippet: '', href, titleLc: title.toLowerCase(), body: text, bodyLc: text.toLowerCase() };
}

export function buildIndex(codex: Codex): SearchIndex {
  const entries: Entry[] = [];
  for (const s of codex.rules) {
    const [file, slug] = s.id.split('/');
    entries.push(entry('rule', s.id, s.title, s.body, hash('rules', file, slug)));
  }
  for (const g of codex.glossary) entries.push(entry('glossary', g.id, g.name, g.text, hash('glossary', g.kind, g.id)));
  for (const st of codex.stratagems)
    entries.push(entry('stratagem', st.id, st.name, `${st.who}. ${st.when}. ${st.what} ${st.limit}`, hash('stratagems', st.id)));
  for (const u of Object.values(codex.units)) {
    const body = [
      u.composition,
      u.models.map((m) => m.name).join(', '),
      u.abilities.map((a) => a.name).join(', '),
      u.keywords.join(', '),
      u.factionKeywords.join(', '),
    ].join('. ');
    entries.push(entry('unit', u.id, u.name, body, hash('unit', u.id)));
  }
  for (const w of codex.weapons) {
    const body = [
      ...(w.aliases ?? []),
      ...w.profiles.map((p) => `${p.name === w.name ? '' : p.name + ' '}${p.type} ${p.range} ${p.abilities.join(', ')}`),
      w.note ?? '',
    ].join('. ');
    entries.push(entry('weapon', w.id, w.name, body, hash('weapons', w.id)));
  }
  return { entries };
}

function snippet(body: string, bodyLc: string, terms: string[]): string {
  const at = Math.min(...terms.map((t) => bodyLc.indexOf(t)).filter((i) => i >= 0));
  if (!Number.isFinite(at)) return body.length > 110 ? body.slice(0, 110).trimEnd() + '…' : body;
  const start = Math.max(0, at - 40);
  const out = body.slice(start, start + 120).trim();
  return (start > 0 ? '…' : '') + out + (start + 120 < body.length ? '…' : '');
}

/** Every term must appear in the title or body (case-insensitive). Title matches rank first. */
export function search(index: SearchIndex, query: string, limit = 30): SearchHit[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!q) return [];
  const terms = q.split(' ');
  const scored: { hit: SearchHit; score: number; order: number }[] = [];
  index.entries.forEach((e, order) => {
    if (!terms.every((t) => e.titleLc.includes(t) || e.bodyLc.includes(t))) return;
    let score = 4;
    if (e.titleLc === q) score = 0;
    else if (e.titleLc.startsWith(q)) score = 1;
    else if (e.titleLc.includes(q)) score = 2;
    else if (terms.every((t) => e.titleLc.includes(t))) score = 3;
    const { kind, id, title, href } = e;
    scored.push({ hit: { kind, id, title, href, snippet: snippet(e.body, e.bodyLc, terms) }, score, order });
  });
  scored.sort((a, b) => a.score - b.score || a.order - b.order);
  return scored.slice(0, limit).map((s) => s.hit);
}
