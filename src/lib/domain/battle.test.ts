import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, customSheet, newArmy, type Army } from './army';
import {
  adjust,
  adjustSp,
  applyResolution,
  effectiveOS,
  effectiveStats,
  mastery,
  newGame,
  newTurn,
  orderValue,
  record,
  score,
  setPriority,
  setWound,
  toggle,
  turnOrder,
  undoLast,
  unitsInPlay,
  untested,
  type GameState,
} from './battle';
import { PHASES } from './phases';
import { readGames } from '../storage/schemas';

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
  it('starts every model at full wounds on turn 1, with nothing to undo', () => {
    const g = gameOf('tactical-astartes');
    expect(g.turn).toBe(1);
    expect(g.history).toEqual([]);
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

  it('Shatters when a casualty leaves Broken at the unit Ld, but never when a marker is removed', () => {
    const army = armyOf('tactical-astartes');
    army.units[0].statOverrides = { Sergeant: { ld: 9 } };
    const uid = army.units[0].uid;
    const start = newGame(army, codex, null);
    expect(st(setWound(adjust(start, uid, 'broken', 5, codex), uid, 4, 0, codex)).shattered).toBe(false);
    const g = adjust(start, uid, 'broken', 7, codex);
    expect(st(g).shattered).toBe(false);
    expect(st(setWound(g, uid, 4, 0, codex)).shattered).toBe(true);
    expect(st(setWound(g, uid, 0, 1, codex)).shattered).toBe(false);
    const cleared = toggle(setWound(g, uid, 4, 0, codex), uid, 'shattered');
    expect(st(cleared).shattered).toBe(false);
    expect(st(adjust(cleared, uid, 'broken', -1, codex)).shattered).toBe(false);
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

describe('a turn', () => {
  it('gives turn 1 its Stratagem Point and Warp Charges at the start', () => {
    const army = armyOf('tactical-astartes', 'astartes-librarian');
    army.units[1].upgrades = [{ upgradeId: 'psyker-mastery-level-2', count: 1 }];
    const g = newGame(army, codex, null);
    expect([g.sp, g.warp]).toEqual([1, 2]);
  });

  it('New turn cleans up markers, clears per-turn state, gains points and says so', () => {
    const army = armyOf('tactical-astartes', 'astartes-librarian');
    let g = newGame(army, codex, null);
    const uid = first(g).uid;
    g = adjust(g, uid, 'broken', 2, codex);
    g = adjust(g, uid, 'rattled', 3, codex);
    g = { ...g, units: { ...g.units, [uid]: { ...st(g), priority: 4, advanced: true } } };
    const { game, notes } = newTurn(g, codex);
    expect([game.turn, game.sp, game.warp]).toEqual([2, 2, 2]);
    expect(st(game)).toMatchObject({ priority: null, advanced: false, regrouping: false, broken: 1, rattled: 4 });
    const text = notes.join(' ');
    expect(text).toMatch(/Turn 2/);
    expect(text).toMatch(/\+1 Stratagem Point/);
    expect(text).toMatch(/\+1 Warp Charge/);
    expect(text).toMatch(/Broken 2→1/);
    expect(text).toMatch(/Tactical Astartes: began the turn Broken, \+1 Rattled token/);
  });

  it('gives the Rattled token only to units still Broken after the clean-up', () => {
    let g = gameOf('tactical-astartes');
    g = adjust(g, first(g).uid, 'broken', 1, codex);
    expect(st(newTurn(g, codex).game)).toMatchObject({ broken: 0, rattled: 0 });
  });

  it('names the units with tokens to test before the turn can end', () => {
    let g = gameOf('tactical-astartes', 'astartes-librarian');
    const [tac, lib] = g.army.units.map((u) => u.uid);
    expect(untested(g, codex)).toEqual([]);
    g = adjust(adjust(g, tac, 'suppressionTokens', 2, codex), tac, 'rattled', 1, codex);
    expect(untested(g, codex)).toEqual([{ uid: tac, name: 'Tactical Astartes', tokens: '2 Suppression, 1 Rattled' }]);
    g = adjust(g, lib, 'rattled', 1, codex);
    st(g, 1).wounds.forEach((_, i) => (g = setWound(g, lib, i, 0, codex)));
    expect(untested(g, codex)).toHaveLength(1);
  });

  it('gives no Warp Charges for a destroyed psyker', () => {
    let g = gameOf('tactical-astartes', 'astartes-librarian');
    const lib = g.army.units[1].uid;
    st(g, 1).wounds.forEach((_, i) => (g = setWound(g, lib, i, 0, codex)));
    expect(newTurn(g, codex).game.warp).toBe(g.warp);
  });
});

describe('Warp Charges', () => {
  it('come only from psykers on the table, so not from one in Reserve', () => {
    let g = gameOf('tactical-astartes', 'astartes-librarian');
    g = toggle(g, g.army.units[1].uid, 'reserve');
    expect(newTurn(g, codex).game.warp).toBe(g.warp);
  });
});

describe('undo', () => {
  const change = (g: GameState, next: GameState, label: string) => record(g, next, label);

  it('goes back one step at a time, naming each', () => {
    let g = gameOf('tactical-astartes');
    const start = g;
    const uid = first(g).uid;
    g = change(g, setWound(g, uid, 0, 1, codex), 'wound');
    g = change(g, adjust(g, uid, 'broken', 1, codex), 'Broken');
    g = change(g, adjustSp(g, -1), 'Stratagem Point');
    let r = undoLast(g)!;
    expect(r.label).toBe('Stratagem Point');
    expect([r.game.sp, r.game.spSpent]).toEqual([1, 0]);
    r = undoLast(r.game)!;
    expect(st(r.game).broken).toBe(0);
    r = undoLast(r.game)!;
    expect(r.game).toEqual(start);
    expect(undoLast(r.game)).toBeNull();
  });

  it('takes back New turn for every unit', () => {
    let g = gameOf('tactical-astartes', 'astartes-librarian');
    g = setPriority(adjust(g, g.army.units[0].uid, 'suppressed', 2, codex), g.army.units[1].uid, 9);
    const next = change(g, newTurn(g, codex).game, 'New turn');
    expect(undoLast(next)!.game).toEqual(g);
  });

  it('takes back VP, and brings a destroyed unit back', () => {
    let g = gameOf('tactical-astartes');
    const uid = first(g).uid;
    for (let i = 1; i < 5; i++) g = setWound(g, uid, i, 0, codex);
    const almost = setWound(g, uid, 0, 1, codex);
    const dead = change(almost, setWound(almost, uid, 0, 0, codex), 'last wound');
    expect(st(dead).destroyed).toBe(true);
    expect(st(undoLast(dead)!.game)).toMatchObject({ destroyed: false, wounds: [1, 0, 0, 0, 0] });
    const scored = change(g, score(g, { id: 'x', label: 'Other VP', kind: 'fixed', value: 1 }), 'VP');
    expect(undoLast(scored)!.game).toMatchObject({ vp: 0, vpLog: [] });
  });

  it('records nothing when nothing changed, and keeps the last 50 steps', () => {
    let g = gameOf('tactical-astartes');
    expect(change(g, setWound(g, first(g).uid, 0, 9, codex), 'full already').history).toHaveLength(0);
    for (let i = 0; i < 60; i++) g = change(g, adjustSp(g, 1), `sp ${i}`);
    expect(g.history).toHaveLength(50);
    expect(undoLast(g)!.label).toBe('sp 59');
  });

  it('opens a game saved before undo existed', () => {
    const { history: _h, ...old } = gameOf('tactical-astartes');
    const read = readGames([JSON.parse(JSON.stringify({ ...old, phase: 'shooting' }))])!;
    expect(read.rejected).toEqual([]);
    expect(read.value[0].history).toEqual([]);
    expect(undoLast(read.value[0])).toBeNull();
  });
});

describe('turnOrder', () => {
  it('gives every phase number from one Priority roll, or null before it', () => {
    let g = gameOf('tactical-astartes');
    expect(turnOrder(first(g), st(g), codex)).toBeNull();
    g = setPriority(g, first(g).uid, 7);
    expect(turnOrder(first(g), st(g), codex)).toEqual({ move: 13, charge: 13, shoot: 13 });
  });
});

describe('unitsInPlay', () => {
  it('keeps army order with destroyed units last', () => {
    let g = gameOf('astartes-librarian', 'tactical-astartes');
    const [lib, tac] = g.army.units.map((u) => u.uid);
    st(g).wounds.forEach((_, i) => (g = setWound(g, lib, i, 0, codex)));
    expect(unitsInPlay(g).map((u) => u.uid)).toEqual([tac, lib]);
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
