import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addItem, customSheet, newUnit, swapItem, type ArmyUnit } from './army';
import { attackLines, gearRule, meleeBonus, wargear } from './attacks';
import { adjust, baseStats, newGame, setWound, type GameState } from './battle';
import { woundTarget } from './rules';

const fixture = buildCodex(readDataDir(FIXTURE_ROOT));
const live = buildCodex(readDataDir());
const gameWith = (unit: ArmyUnit, codex = fixture): GameState =>
  newGame({ schema: 1, id: 'a', name: 'T', faction: 'astartes', chapterTactics: [], units: [unit], updatedAt: 0 }, codex, null);
const only = (g: GameState) => [g.army.units[0], g.units[g.army.units[0].uid]] as const;

describe('attackLines', () => {
  it('works out hit from SR and the weapon, and wound from the chart', () => {
    const u = newUnit(fixture.units['tactical-astartes']);
    const g = gameWith(u);
    const { ranged } = attackLines(...only(g), fixture, 4);
    const bolter = ranged.find((l) => l.name === 'Boltgun')!;
    const p = fixture.weapons.find((w) => w.name === 'Boltgun')!.profiles[0];
    expect(bolter.hit).toBe(baseStats(u, 'Tactical Astartes', fixture).sr - p.hit);
    expect(bolter.wound).toBe(woundTarget(fixture.woundChart, Number(p.s), 4));
    expect(bolter.changed).toEqual([]);
  });

  it('adds the model Strength to melee weapons and uses CR', () => {
    const u = newUnit(live.units['contemptor-dreadnought']);
    const fist = attackLines(...only(gameWith(u, live)), live, 9).melee.find((l) => l.name === 'Dreadnought Power Fist')!;
    const base = baseStats(u, 'Contemptor Dreadnought', live);
    expect(fist).toMatchObject({ count: 2, s: base.s + 4, hit: base.cr });
    expect(fist.wound).toBe(woundTarget(live.woundChart, base.s + 4, 9));
  });

  it('makes hits harder with markers, marks them changed, and says when a hit is impossible', () => {
    let g = gameWith(newUnit(fixture.units['tactical-astartes']));
    const before = attackLines(...only(g), fixture, 4).ranged.find((l) => l.name === 'Boltgun')!.hit!;
    g = adjust(g, g.army.units[0].uid, 'suppressed', 1, fixture);
    const after = attackLines(...only(g), fixture, 4).ranged.find((l) => l.name === 'Boltgun')!;
    expect(after.hit).toBe(before + 1);
    expect(after.changed).toContain('hit');
    g = adjust(g, g.army.units[0].uid, 'suppressed', 9, fixture);
    expect(attackLines(...only(g), fixture, 4).ranged.find((l) => l.name === 'Boltgun')!.hit).toBeNull();
  });

  it('counts only living models and drops the gear of dead ones', () => {
    const sheet = live.units['assault-astartes'];
    const base = newUnit(sheet);
    const sgt = base.groups.findIndex((x) => x.profile === 'Sergeant');
    const u = addItem(base, sgt, 'Thunder Hammer');
    let g = gameWith(u, live);
    const swords = () => attackLines(...only(g), live, 4).melee.filter((l) => l.name === 'Chainsword').reduce((n, l) => n + l.count, 0);
    expect(attackLines(...only(g), live, 4).melee.find((l) => l.name === 'Thunder Hammer')).toMatchObject({ count: 1, who: 'Sergeant' });
    expect(swords()).toBe(5);
    g = setWound(g, u.uid, 4, 0, live);
    expect(attackLines(...only(g), live, 4).melee.some((l) => l.name === 'Thunder Hammer')).toBe(false);
    expect(swords()).toBe(4);
  });

  it('still lists the gear of a destroyed unit', () => {
    let g = gameWith(newUnit(fixture.units['tactical-astartes']));
    for (let i = 0; i < 5; i++) g = setWound(g, g.army.units[0].uid, i, 0, fixture);
    expect(attackLines(...only(g), fixture, 4).ranged.length).toBeGreaterThan(0);
  });

  it('uses swapped wargear, doubles Twin shots and names Twin-Linked', () => {
    const u = swapItem(newUnit(live.units['sicaran-battle-tank']), 0, 'Heavy Bolter', 'Twin-Linked Lascannon');
    const names = attackLines(...only(gameWith(u, live)), live, 9).ranged;
    expect(names.some((l) => l.name === 'Heavy Bolter')).toBe(false);
    expect(names.find((l) => l.name === 'Twin-Linked Lascannon')!.abilities).toContain('Twin-Linked');
    const twin = attackLines(...only(gameWith(addItem(u, 0, 'Twin Autocannon'), live)), live, 9).ranged;
    expect(twin.find((l) => l.name === 'Twin Autocannon')!.attacks).toBe('4');
  });

  it('gives one line per profile of a weapon with several', () => {
    const u = addItem(newUnit(live.units['sicaran-battle-tank']), 0, 'Missile Launcher');
    const l = attackLines(...only(gameWith(u, live)), live, 9).ranged.filter((x) => x.name === 'Missile Launcher');
    expect(l.map((x) => x.profile)).toEqual(['Frag', 'Krak']);
  });

  it('applies GM weapon changes and marks them', () => {
    const u = { ...newUnit(fixture.units['tactical-astartes']), weaponOverrides: { Boltgun: { s: '9', hit: 2 } } };
    const l = attackLines(...only(gameWith(u)), fixture, 4).ranged.find((x) => x.name === 'Boltgun')!;
    expect(l.s).toBe(9);
    expect(l.changed).toEqual(expect.arrayContaining(['s', 'hit']));
  });

  it('puts the main weapons first', () => {
    const u = newUnit(live.units['contemptor-dreadnought']);
    expect(attackLines(...only(gameWith(u, live)), live, 4).melee[0].name).toBe('Dreadnought Power Fist');
  });

  it('shows a GM Strength it cannot work out as written, without guessing a wound roll', () => {
    const withS = (s: string) => {
      const u = { ...newUnit(fixture.units['tactical-astartes']), weaponOverrides: { Boltgun: { s } } };
      return attackLines(...only(gameWith(u)), fixture, 4).ranged.find((x) => x.name === 'Boltgun')!;
    };
    for (const odd of ['User', 'x2', '-', '']) expect(withS(odd), odd).toMatchObject({ s: null, printedS: odd, wound: null });
    expect(withS('+ 2').s).toBe(baseStats(newUnit(fixture.units['tactical-astartes']), 'Tactical Astartes', fixture).s + 2);
    expect(withS('User').changed).toContain('s');
  });

  it('copes with a GM unit that has no wargear', () => {
    const g = gameWith(newUnit(customSheet('Militia', 'BTL')));
    expect(attackLines(...only(g), fixture, 4)).toEqual({ ranged: [], melee: [], other: [] });
    expect(wargear(...only(g), fixture)).toEqual([]);
  });

  it('gives every unit in the codex a hit and wound number for every weapon', () => {
    for (const sheet of Object.values(live.units)) {
      const { ranged, melee } = attackLines(...only(gameWith(newUnit(sheet), live)), live, 4);
      for (const l of [...ranged, ...melee]) {
        expect(l.hit === null || (l.hit >= 1 && l.hit <= 10), `${sheet.id} ${l.name} hit ${l.hit}`).toBe(true);
        expect(Number.isFinite(l.s), `${sheet.id} ${l.name} S`).toBe(true);
      }
    }
  });
});

describe('wargear', () => {
  it('lists what living models carry, dearest first, with counts', () => {
    const u = newUnit(live.units['contemptor-dreadnought']);
    expect(wargear(...only(gameWith(u, live)), live).slice(0, 2)).toEqual(['2× Dreadnought Power Fist', '2× Storm Bolter']);
  });
});

describe('gearRule', () => {
  it('finds gear rules in the codex tables', () => {
    expect(gearRule('Iron Halo', live)).toMatch(/must be re-rolled/);
    expect(gearRule('Nothing Like This', live)).toBeUndefined();
  });
});

describe('meleeBonus', () => {
  it('leaves out models with no melee weapon to add it to', () => {
    const u = newUnit(live.units['assault-astartes']);
    const sgt = u.groups.find((g) => g.profile === 'Sergeant')!;
    sgt.loadout = sgt.loadout.filter((i) => i.name === 'Bolt Pistol');
    expect(meleeBonus(...only(gameWith(u, live)), live)).toEqual([{ profile: 'Assault Astartes', a: 1 }]);
  });

  it('gives the A bonus of each living model type', () => {
    const u = newUnit(live.units['assault-astartes']);
    expect(meleeBonus(...only(gameWith(u, live)), live)).toEqual([
      { profile: 'Assault Astartes', a: 1 },
      { profile: 'Sergeant', a: 2 },
    ]);
  });
});
