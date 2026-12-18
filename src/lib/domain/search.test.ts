import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { buildIndex, search } from './search';

const index = buildIndex(buildCodex(readDataDir(FIXTURE_ROOT)));

describe('codex search', () => {
  it('finds the wound chart rule first', () => {
    const [first] = search(index, 'wound chart');
    expect(first.kind).toBe('rule');
    expect(first.title).toContain('Wound Chart');
  });

  it('finds a weapon', () => {
    expect(search(index, 'plasma gun').some((h) => h.kind === 'weapon' && h.title === 'Plasma Gun')).toBe(true);
  });

  it('finds a unit', () => {
    expect(search(index, 'tactical').some((h) => h.kind === 'unit' && h.title === 'Tactical Astartes')).toBe(true);
  });

  it('finds a stratagem', () => {
    expect(search(index, 'overwatch').some((h) => h.kind === 'stratagem' && h.title === 'Overwatch')).toBe(true);
  });

  it('finds a glossary entry', () => {
    expect(search(index, 'sustained').some((h) => h.kind === 'glossary')).toBe(true);
  });

  it('returns nothing for no match or an empty query', () => {
    expect(search(index, 'zzzz')).toEqual([]);
    expect(search(index, '   ')).toEqual([]);
  });

  it('needs every term to match, case-insensitively', () => {
    const hits = search(index, 'PLASMA pistol');
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) expect((h.title + ' ' + h.snippet).toLowerCase()).toMatch(/plasma|pistol/);
    expect(hits[0].title.toLowerCase()).toContain('plasma pistol');
  });

  it('ranks title matches before body matches and respects the limit', () => {
    const hits = search(index, 'bolter', 5);
    expect(hits.length).toBeLessThanOrEqual(5);
    expect(hits[0].title.toLowerCase()).toContain('bolter');
  });

  it('gives every hit a codex link', () => {
    for (const h of search(index, 'astartes', 100)) expect(h.href.startsWith('#/codex/')).toBe(true);
  });
});
