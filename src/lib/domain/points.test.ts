import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addItem, addUnit, changeProfile, doubledPick, newArmy, originOf, resolveSheet, splitGroup, swapItem, type ArmyUnit } from './army';
import { armyPoints, unitPoints, weaponCost } from './points';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));
const unitOf = (sheetId: string): ArmyUnit => {
  const army = addUnit(newArmy('Test'), codex.units[sheetId]);
  return army.units[0];
};

describe('weaponCost', () => {
  it('uses the base cost, or the TL column for twin-linked names', () => {
    expect(weaponCost('Heavy Bolter', codex)).toBe(10);
    expect(weaponCost('Twin-Linked Heavy Bolter', codex)).toBe(15);
  });

  it('prices twin-linked weapons without a TL cost at 1.5x rounded down', () => {
    expect(weaponCost('Twin-Linked Hurricane Bolter', codex)).toBe(22);
  });

  it('returns null for unknown weapons', () => {
    expect(weaponCost('Banana Cannon', codex)).toBeNull();
  });
});

describe('unitPoints', () => {
  it('prices a default Tactical squad at its sheet cost', () => {
    expect(unitPoints(unitOf('tactical-astartes'), codex).total).toBe(92);
  });

  it('charges the difference when one model swaps its Boltgun for a Plasma Gun', () => {
    let u = splitGroup(unitOf('tactical-astartes'), 0, 1);
    u = swapItem(u, 2, 'Boltgun', 'Plasma Gun');
    expect(u.groups.map((g) => g.count)).toEqual([3, 1, 1]);
    expect(unitPoints(u, codex).total).toBe(97);
  });

  it('charges TL Lascannon minus TL Heavy Bolter on a Land Raider', () => {
    const u = swapItem(unitOf('land-raider'), 0, 'Twin-Linked Heavy Bolter', 'Twin-Linked Lascannon');
    expect(unitPoints(u, codex).total).toBe(248);
  });

  it('prices a variant at its own cost with its own default gear', () => {
    const u = changeProfile(unitOf('astartes-captain'), 0, 'Tartaros Captain', codex.units['astartes-captain']);
    expect(u.groups[0].loadout.map((i) => i.name)).toEqual(['Power Fist', 'Storm Bolter']);
    expect(unitPoints(u, codex).total).toBe(95);
  });

  it('adds a per-model upgrade once per model taking it', () => {
    const u = { ...unitOf('astartes-captain'), upgrades: [{ upgradeId: 'artificer-armor', count: 1 }] };
    expect(unitPoints(u, codex).total).toBe(78);
    const tac = { ...unitOf('tactical-astartes'), upgrades: [{ upgradeId: 'siege-shield', count: 5 }] };
    expect(unitPoints(tac, codex).total).toBe(92 + 25);
  });

  it('uses a points override but keeps the computed value', () => {
    const u = { ...unitOf('tactical-astartes'), pointsOverride: 50 };
    const p = unitPoints(u, codex);
    expect(p.total).toBe(50);
    expect(p.computed).toBe(92);
  });

  it('lists weapons it cannot price and charges them nothing', () => {
    const u = swapItem(unitOf('tactical-astartes'), 0, 'Boltgun', 'Banana Cannon');
    const p = unitPoints(u, codex);
    expect(p.unresolved).toContain('Banana Cannon');
    expect(p.total).toBe(92 - 4 * 3);
  });

  it('still prices a unit whose sheet was removed from the codex, from its snapshot', () => {
    const u = { ...unitOf('tactical-astartes'), sheetId: 'retired-unit' };
    expect(resolveSheet(u, codex).missing).toBe(true);
    expect(unitPoints(u, codex).total).toBe(92);
  });

  it('sums an army', () => {
    let army = addUnit(newArmy('Two'), codex.units['tactical-astartes']);
    army = addUnit(army, codex.units['astartes-captain']);
    expect(armyPoints(army, codex)).toBe(152);
  });
});

describe('x2 options and Twin weapons (GM answers)', () => {
  const captain = () => unitOf('astartes-captain');
  const base = () => unitPoints(captain(), codex).total;

  it('a swap through an x2 option costs double the new weapon, less the old one', () => {
    const u = swapItem(captain(), 0, 'Boltgun', 'Power Sword', { doubled: true });
    expect(u.groups[0].loadout.find((i) => i.name === 'Power Sword')?.doubled).toBe(1);
    expect(unitPoints(u, codex).total).toBe(base() + 2 * 7 - 3);
  });

  it('swapping back to the original item costs nothing extra', () => {
    const there = swapItem(captain(), 0, 'Boltgun', 'Power Sword', { doubled: true });
    const back = swapItem(there, 0, 'Power Sword', 'Boltgun', { doubled: true });
    expect(back.groups[0].loadout.find((i) => i.name === 'Boltgun')?.doubled).toBeUndefined();
    expect(unitPoints(back, codex).total).toBe(base());
  });

  it('an ordinary swap is not doubled', () => {
    const u = swapItem(captain(), 0, 'Boltgun', 'Power Sword');
    expect(unitPoints(u, codex).total).toBe(base() + 7 - 3);
  });

  it('a Twin weapon costs double; Twin-Linked keeps its 1.5x price', () => {
    expect(weaponCost('Twin Lascannon', codex)).toBe(24);
    expect(weaponCost('Twin-Linked Heavy Bolter', codex)).toBe(15);
  });
});

describe('doubledPick', () => {
  const sheet = codex.units['astartes-captain'];
  it('is true for a pick from the list an x2 option names for the item being swapped', () => {
    expect(doubledPick(sheet, 'Astartes Captain', 'Boltgun', 'Captain Weapons')).toBe(true);
  });
  it('is false for other lists, other items and similarly named lists', () => {
    expect(doubledPick(sheet, 'Astartes Captain', 'Boltgun', 'Melee Weapons')).toBe(false);
    expect(doubledPick(sheet, 'Astartes Captain', 'Bolt Pistol', 'Captain Weapons')).toBe(false);
    expect(doubledPick(sheet, 'Cataphractii Captain', 'Storm Bolter', 'Melee Weapons')).toBe(false);
    expect(doubledPick(sheet, 'Cataphractii Captain', 'Storm Bolter', 'Terminator Melee Weapons')).toBe(true);
    expect(doubledPick(sheet, 'Astartes Captain', 'Boltgun', undefined)).toBe(false);
  });
});

describe('x2 picks after the first swap (final review)', () => {
  const sheet = codex.units['astartes-captain'];
  const captain = () => unitOf('astartes-captain');
  const base = () => unitPoints(captain(), codex).total;
  const cost = (n: string) => weaponCost(n, codex)!;

  it('re-swapping within the x2 list keeps it doubled and remembers the original item', () => {
    const first = swapItem(captain(), 0, 'Boltgun', 'Power Sword', { doubled: true });
    const item = first.groups[0].loadout.find((i) => i.name === 'Power Sword')!;
    expect(originOf(item)).toBe('Boltgun');
    expect(doubledPick(sheet, 'Astartes Captain', originOf(item), 'Captain Weapons')).toBe(true);
    const again = swapItem(first, 0, 'Power Sword', 'Chainaxe', { doubled: true });
    expect(originOf(again.groups[0].loadout.find((i) => i.name === 'Chainaxe')!)).toBe('Boltgun');
    expect(unitPoints(again, codex).total).toBe(base() + 2 * cost('Chainaxe') - cost('Boltgun'));
  });

  it('adding a plain copy of a doubled weapon costs single price', () => {
    const x2 = swapItem(captain(), 0, 'Boltgun', 'Power Sword', { doubled: true });
    const more = addItem(x2, 0, 'Power Sword');
    expect(unitPoints(more, codex).total).toBe(base() + 2 * cost('Power Sword') - cost('Boltgun') + cost('Power Sword'));
  });

  it('a second copy of gear the model already carries, taken through x2, is doubled (by slot, not by name)', () => {
    const u = swapItem(captain(), 0, 'Boltgun', 'Chainsword', { doubled: true });
    expect(unitPoints(u, codex).total).toBe(base() + 2 * cost('Chainsword') - cost('Boltgun'));
  });
});

describe('wargear taken through a priced datasheet option (GM: item cost + premium)', () => {
  const cost = (n: string) => weaponCost(n, codex)!;

  it('adds the premium on top of the item cost: a Havoc Launcher for a Hellfire costs 10 + 15', () => {
    const u = unitOf('hellfire-dreadnought');
    const base = unitPoints(u, codex).total;
    const withHavoc = addItem(u, 0, 'Havoc Launcher', { premium: 15 });
    expect(unitPoints(withHavoc, codex).total).toBe(base + cost('Havoc Launcher') + 15);
  });

  it('charges the premium for gear with no weapon profile (Targeter)', () => {
    const u = unitOf('hellfire-dreadnought');
    expect(unitPoints(addItem(u, 0, 'Targeter', { premium: 10 }), codex).total).toBe(unitPoints(u, codex).total + 10);
  });

  it('keeps a plain copy separate from a priced one', () => {
    const u = addItem(addItem(unitOf('hellfire-dreadnought'), 0, 'Havoc Launcher', { premium: 15 }), 0, 'Havoc Launcher');
    expect(u.groups[0].loadout.filter((i) => i.name === 'Havoc Launcher').map((i) => i.premium ?? 0)).toEqual([15, 0]);
  });

  it('prices a swap through a priced exchange line, and clears the premium when the slot changes again', () => {
    const u = unitOf('astartes-warsmith');
    const base = unitPoints(u, codex).total;
    const beamer = swapItem(u, 0, 'Twin-Linked Heavy Bolter', 'Conversion Beamer', { premium: 2 });
    expect(unitPoints(beamer, codex).total).toBe(base + cost('Conversion Beamer') + 2 - cost('Twin-Linked Heavy Bolter'));
    expect(swapItem(beamer, 0, 'Conversion Beamer', 'Twin-Linked Heavy Bolter').groups[0].loadout).toEqual(u.groups[0].loadout);
    expect(swapItem(beamer, 0, 'Conversion Beamer', 'Servo Harness').groups[0].loadout.find((i) => i.name === 'Servo Harness')?.premium).toBeUndefined();
  });
});
