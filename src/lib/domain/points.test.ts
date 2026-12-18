import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, changeProfile, newArmy, resolveSheet, splitGroup, swapItem, type ArmyUnit } from './army';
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
