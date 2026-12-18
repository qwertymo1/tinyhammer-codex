import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, newArmy } from '../domain/army';
import { newGame } from '../domain/battle';
import { makeBackup, mergeBackup, readBackup } from './backup';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));
const army = addUnit(newArmy('Ultras'), codex.units['tactical-astartes']);
const game = newGame(army, codex, null);

describe('backup', () => {
  it('round-trips armies and games through the backup text', () => {
    const r = readBackup(makeBackup([army], [game]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.armies).toEqual([army]);
    expect(r.games).toEqual([game]);
  });

  it('rejects text that is not a backup, with a plain message', () => {
    for (const bad of ['', 'hello', '{"app":"other"}', JSON.stringify({ app: 'tinyhammer-codex', version: 1, armies: [{}], games: [] })]) {
      const r = readBackup(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toBe('That file is not a Tinyhammer Codex backup.');
    }
  });

  it('merges a restore: same ids are replaced, others are kept', () => {
    const other = { ...newArmy('Fists'), id: 'keep-me' };
    const changed = { ...army, name: 'Ultras v2' };
    const merged = mergeBackup({ armies: [army, other], games: [] }, { armies: [changed], games: [game] });
    expect(merged.armies.map((a) => a.name).sort()).toEqual(['Fists', 'Ultras v2']);
    expect(merged.games).toEqual([game]);
  });
});
