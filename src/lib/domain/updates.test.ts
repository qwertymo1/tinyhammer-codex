import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import type { UpdateEntry } from '../data/types';
import { buildCodex, listFactions, validateCodex } from '../data/validate';
import { addUnit, newArmy } from './army';
import { affectedUnits, BEFORE_LOG, unseenUpdates } from './updates';

const raw = readDataDir();
const log = JSON.parse(raw['data/updates.json']) as UpdateEntry[];
const codex = buildCodex(raw);

describe('the update log', () => {
  it('is newest first with unique ids', () => {
    expect(new Set(log.map((e) => e.id)).size).toBe(log.length);
    expect(log.map((e) => e.date)).toEqual([...log.map((e) => e.date)].sort().reverse());
    expect(log.some((e) => e.id === BEFORE_LOG)).toBe(true);
  });

  it('names real units and weapons in the newest entry', () => {
    const all = listFactions(raw).map((f) => buildCodex(raw, f.id));
    for (const r of log[0].rules ?? []) {
      if (r.unit) expect(all.some((c) => c.units[r.unit!]), `unknown unit "${r.unit}"`).toBe(true);
      if (r.weapon) expect(all.some((c) => c.weapons.some((w) => w.name === r.weapon)), `unknown weapon "${r.weapon}"`).toBe(true);
    }
  });

  it('is checked with the other data files', () => {
    expect(validateCodex({ ...raw, 'data/updates.json': '[{"id":"x"}]' }).errors.join()).toContain('data/updates.json');
  });
});

describe('unseenUpdates', () => {
  const e = (id: string): UpdateEntry => ({ id, date: id, title: id });
  const all = [e('3'), e('2'), e('1')];
  it('returns everything since the acknowledged one', () => {
    expect(unseenUpdates(all, '1').map((x) => x.id)).toEqual(['3', '2']);
    expect(unseenUpdates(all, '3')).toEqual([]);
    expect(unseenUpdates(all, 'gone').map((x) => x.id)).toEqual(['3']);
  });
});

describe('affectedUnits', () => {
  it('finds units by datasheet and by carried weapon', () => {
    let a = addUnit(newArmy('A'), codex.units['sicaran-battle-tank']);
    a = addUnit(a, codex.units['tactical-astartes']);
    const entry = (r: object): UpdateEntry[] => [{ id: 'x', date: 'x', title: 'x', rules: [{ name: 'x', changes: ['x'], ...r }] }];
    expect(affectedUnits(a, entry({ unit: 'sicaran-battle-tank' }), codex.weapons)).toEqual([a.units[0].uid]);
    expect(affectedUnits(a, entry({ weapon: 'Boltgun' }), codex.weapons)).toEqual([a.units[1].uid]);
    expect(affectedUnits(a, entry({}), codex.weapons)).toEqual([]);
  });
});
