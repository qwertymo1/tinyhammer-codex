import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, customSheet, newArmy, type Army } from './army';
import {
  adjust,
  advancePhase,
  applyResolution,
  effectiveOS,
  effectiveStats,
  mastery,
  newGame,
  orderValue,
  setWound,
  toggle,
  type GameState,
} from './battle';
import { PHASES } from './phases';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));
const armyOf = (...ids: string[]): Army => ids.reduce((a, id) => addUnit(a, codex.units[id]), newArmy('T'));
const gameOf = (...ids: string[]) => newGame(armyOf(...ids), codex, null);
const first = (g: GameState) => g.army.units[0];
const st = (g: GameState, i = 0) => g.units[g.army.units[i].uid];

describe('PHASES', () => {
  it('follows the v2 order with each phase stat and direction', () => {
    expect(PHASES.map((p) => p.id)).toEqual([
      'priority', 'leader', 'movement', 'charge', 'command', 'shooting', 'combat', 'reinforcement', 'resolution',
    ]);
    expect(PHASES.find((p) => p.id === 'shooting')).toMatchObject({ stat: 'cmd', order: 'desc' });
    expect(PHASES.find((p) => p.id === 'charge')).toMatchObject({ stat: 'int', order: 'asc' });
  });
});

describe('newGame', () => {
  it('starts every model at full wounds on turn 1, priority phase', () => {
    const g = gameOf('tactical-astartes');
    expect(g.turn).toBe(1);
    expect(g.phase).toBe('priority');
    expect(st(g).wounds).toEqual([2, 2, 2, 2, 2]);
  });

  it('keeps its own copy of the army', () => {
    const army = armyOf('tactical-astartes');
    const g = newGame(army, codex, null);
    army.name = 'Changed';
    army.units[0].groups[0].count = 9;
    expect(g.army.name).toBe('T');
    expect(g.army.units[0].groups[0].count).toBe(4);
  });
});

describe('effectiveStats', () => {
  it('worsens SR and CR and lowers OS per Broken marker', () => {
    const g = adjust(gameOf('tactical-astartes'), first(gameOf('tactical-astartes')).uid, 'broken', 0, codex);
    const g2 = adjust(g, first(g).uid, 'broken', 2, codex);
    const s = effectiveStats(first(g2), 'Tactical Astartes', st(g2), codex);
    expect([s.sr, s.cr]).toEqual([6, 6]);
    expect(effectiveOS(first(g2), st(g2), codex)).toBe(3);
  });

  it('lowers M and worsens SR and CR per Suppressed marker', () => {
    const g = gameOf('tactical-astartes');
    const g2 = adjust(g, first(g).uid, 'suppressed', 1, codex);
    const s = effectiveStats(first(g2), 'Tactical Astartes', st(g2), codex);
    expect([s.m, s.sr, s.cr]).toEqual([3, 5, 5]);
  });

  it('stacks Broken and Suppressed', () => {
    let g = gameOf('tactical-astartes');
    g = adjust(g, first(g).uid, 'broken', 1, codex);
    g = adjust(g, first(g).uid, 'suppressed', 1, codex);
    expect(effectiveStats(first(g), 'Tactical Astartes', st(g), codex).sr).toBe(6);
  });

  it('never takes M or OS below zero', () => {
    let g = gameOf('tactical-astartes');
    g = adjust(g, first(g).uid, 'suppressed', 9, codex);
    g = adjust(g, first(g).uid, 'broken', 9, codex);
    expect(effectiveStats(first(g), 'Tactical Astartes', st(g), codex).m).toBe(0);
    expect(effectiveOS(first(g), st(g), codex)).toBe(0);
  });

  it('applies GM stat overrides before penalties', () => {
    const army = armyOf('tactical-astartes');
    army.units[0].statOverrides = { 'Tactical Astartes': { sr: 3 } };
    let g = newGame(army, codex, null);
    g = adjust(g, first(g).uid, 'broken', 1, codex);
    expect(effectiveStats(first(g), 'Tactical Astartes', st(g), codex).sr).toBe(4);
  });
});

describe('adjust', () => {
  it('marks a unit Shattered when Broken markers reach its Ld, and keeps it Shattered', () => {
    let g = gameOf('tactical-astartes');
    g = adjust(g, first(g).uid, 'broken', 6, codex);
    expect(st(g).shattered).toBe(true);
    g = adjust(g, first(g).uid, 'broken', -6, codex);
    expect(st(g).broken).toBe(0);
    expect(st(g).shattered).toBe(true);
    expect(effectiveStats(first(g), 'Tactical Astartes', st(g), codex).sr).toBe(5);
  });

  it('never takes a counter below zero', () => {
    const g = gameOf('tactical-astartes');
    expect(st(adjust(g, first(g).uid, 'rattled', -3, codex)).rattled).toBe(0);
  });
});

describe('orderValue', () => {
  it('adds the phase stat to the Priority die', () => {
    let g = gameOf('tactical-astartes');
    g = { ...g, units: { ...g.units, [first(g).uid]: { ...st(g), priority: 7 } } };
    expect(orderValue(first(g), st(g), 'leader', codex)).toBe(13);
    expect(orderValue(first(g), st(g), 'shooting', codex)).toBe(13);
    expect(orderValue(first(g), st(g), 'reinforcement', codex)).toBeNull();
  });

  it('is null before Priority is rolled', () => {
    const g = gameOf('tactical-astartes');
    expect(orderValue(first(g), st(g), 'leader', codex)).toBeNull();
  });

  it('uses the highest value among models still alive', () => {
    // Tactical: 4 marines Ld 6, Sergeant Ld 6; override the sergeant to Ld 9 then kill him
    const army = armyOf('tactical-astartes');
    army.units[0].statOverrides = { Sergeant: { ld: 9 } };
    let g = newGame(army, codex, null);
    g = { ...g, units: { ...g.units, [first(g).uid]: { ...st(g), priority: 5 } } };
    expect(orderValue(first(g), st(g), 'leader', codex)).toBe(14);
    g = setWound(g, first(g).uid, 4, 0, codex);
    expect(orderValue(first(g), st(g), 'leader', codex)).toBe(11);
  });
});

describe('setWound', () => {
  it('clamps wounds between 0 and the model W', () => {
    let g = gameOf('tactical-astartes');
    g = setWound(g, first(g).uid, 0, 5, codex);
    expect(st(g).wounds[0]).toBe(2);
    g = setWound(g, first(g).uid, 0, -1, codex);
    expect(st(g).wounds[0]).toBe(0);
  });

  it('marks the unit Destroyed when every model is at 0, and healing clears it', () => {
    let g = gameOf('tactical-astartes');
    for (let i = 0; i < 5; i++) g = setWound(g, first(g).uid, i, 0, codex);
    expect(st(g).destroyed).toBe(true);
    g = setWound(g, first(g).uid, 2, 1, codex);
    expect(st(g).destroyed).toBe(false);
  });

  it('uses an overridden W as the maximum', () => {
    const army = armyOf('tactical-astartes');
    army.units[0].statOverrides = { 'Tactical Astartes': { w: 3 } };
    let g = newGame(army, codex, null);
    expect(st(g).wounds[0]).toBe(3);
    g = setWound(g, first(g).uid, 0, 9, codex);
    expect(st(g).wounds[0]).toBe(3);
  });
});

describe('mastery', () => {
  it('is 0 for non-psykers, 1 for a Librarian, and the upgraded level when bought', () => {
    const army = armyOf('tactical-astartes', 'astartes-librarian');
    expect(mastery(army.units[0], codex)).toBe(0);
    expect(mastery(army.units[1], codex)).toBe(1);
    army.units[1].upgrades = [{ upgradeId: 'psyker-mastery-level-3', count: 1 }];
    expect(mastery(army.units[1], codex)).toBe(3);
  });
});

describe('advancePhase', () => {
  it('adds 1 Stratagem Point and Warp Charges per Mastery Level on entering the Leader phase', () => {
    const army = armyOf('tactical-astartes', 'astartes-librarian');
    army.units[1].upgrades = [{ upgradeId: 'psyker-mastery-level-2', count: 1 }];
    const { game, notes } = advancePhase(newGame(army, codex, null), codex);
    expect(game.phase).toBe('leader');
    expect(game.sp).toBe(1);
    expect(game.warp).toBe(2);
    expect(notes.join(' ')).toMatch(/Stratagem Point/);
  });

  it('starts a new turn after Resolution and clears per-turn state', () => {
    let g = gameOf('tactical-astartes');
    const uid = first(g).uid;
    g = { ...g, phase: 'resolution', units: { [uid]: { ...st(g), priority: 4, advanced: true, regrouping: true } } };
    const { game } = advancePhase(g, codex);
    expect(game.turn).toBe(2);
    expect(game.phase).toBe('priority');
    expect(game.units[uid]).toMatchObject({ priority: null, advanced: false, regrouping: false });
  });
});

describe('applyResolution', () => {
  it('removes 1 Suppressed marker from a unit without ATSKNF', () => {
    let g = newGame(addUnit(newArmy('T'), customSheet('Militia', 'BTL')), codex, null);
    g = adjust(g, first(g).uid, 'suppressed', 3, codex);
    expect(st(applyResolution(g, codex).game).suppressed).toBe(2);
  });

  it('clears Broken and Suppressed on a unit that regrouped', () => {
    let g = gameOf('tactical-astartes');
    g = adjust(g, first(g).uid, 'broken', 2, codex);
    g = adjust(g, first(g).uid, 'suppressed', 2, codex);
    g = toggle(g, first(g).uid, 'regrouping');
    const after = st(applyResolution(g, codex).game);
    expect([after.broken, after.suppressed]).toEqual([0, 0]);
  });

  it('removes an extra Broken and Suppressed marker for And They Shall Know No Fear', () => {
    let g = gameOf('tactical-astartes');
    g = adjust(g, first(g).uid, 'broken', 2, codex);
    g = adjust(g, first(g).uid, 'suppressed', 3, codex);
    const { game, notes } = applyResolution(g, codex);
    expect([st(game).broken, st(game).suppressed]).toEqual([1, 1]);
    expect(notes.join(' ')).toMatch(/Tactical Astartes/);
  });
});
