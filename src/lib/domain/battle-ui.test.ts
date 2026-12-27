import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, newArmy } from './army';
import { adjustSp, adjustWarp, newGame, score, setPriority, undoScore, type GameState } from './battle';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));
const gameOf = (...ids: string[]) =>
  newGame(ids.reduce((a, id) => addUnit(a, codex.units[id]), newArmy('T')), codex, 'dawn-of-war');
const uid = (g: GameState, i: number) => g.army.units[i].uid;
const btn = (id: string) => codex.missions['dawn-of-war'].scoring.find((b) => b.id === id)!;

describe('priority', () => {
  it('sets a priority between 1 and 10, or clears it', () => {
    let g = gameOf('tactical-astartes');
    g = setPriority(g, uid(g, 0), 7);
    expect(g.units[uid(g, 0)].priority).toBe(7);
    expect(setPriority(g, uid(g, 0), 14).units[uid(g, 0)].priority).toBe(10);
    expect(setPriority(g, uid(g, 0), 0).units[uid(g, 0)].priority).toBe(1);
    expect(setPriority(g, uid(g, 0), null).units[uid(g, 0)].priority).toBeNull();
  });
});

describe('resources', () => {
  it('spends a Stratagem Point on minus and counts it, gains on plus, never below 0', () => {
    let g = { ...gameOf('tactical-astartes'), sp: 2 };
    g = adjustSp(g, -1);
    expect([g.sp, g.spSpent]).toEqual([1, 1]);
    g = adjustSp(adjustSp(g, -1), -1);
    expect([g.sp, g.spSpent]).toEqual([0, 2]);
    expect(adjustSp(g, 1).sp).toBe(1);
  });

  it('adjusts Warp Charges, never below 0', () => {
    const g = gameOf('tactical-astartes');
    expect(adjustWarp(g, 2).warp).toBe(2);
    expect(adjustWarp(g, -1).warp).toBe(0);
  });
});

describe('scoring', () => {
  it('adds mission VP to the total and the log, and undoes the last entry', () => {
    let g = { ...gameOf('tactical-astartes'), turn: 3 };
    g = score(g, btn('relic'));
    expect(g.vp).toBe(2);
    g = score(g, btn('first-blood'), 3);
    expect(g.vp).toBe(5);
    expect(g.vpLog.map((l) => [l.turn, l.label, l.pts])).toEqual([
      [3, 'Relic held', 2],
      [3, 'First Blood', 3],
    ]);
    g = undoScore(g);
    expect(g.vp).toBe(2);
    expect(g.vpLog).toHaveLength(1);
    expect(undoScore(undoScore(g)).vp).toBe(0);
  });
});
