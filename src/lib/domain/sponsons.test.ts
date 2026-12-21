import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { buildCodex } from '../data/validate';
import { addItem, addUnit, newArmy, setUpgrade, swapItem, type ArmyUnit } from './army';
import { pricedOptions, upgradeCost } from './options';
import { unitPoints, weaponCost } from './points';

const codex = buildCodex(readDataDir());
const unitOf = (id: string): ArmyUnit => addUnit(newArmy('Test'), codex.units[id]).units[0];
const pts = (u: ArmyUnit) => unitPoints(u, codex).total;

describe('Siege Vindicator Thunderfire swap (GM: only the difference, Thunderfire costs 2 more)', () => {
  it('has no stray cost note and the swap costs +2', () => {
    const sheet = codex.units['siege-vindicator'];
    expect(sheet.options.some((o) => o.costNote === 'Aany')).toBe(false);
    const u = unitOf('siege-vindicator');
    expect(pts(swapItem(u, 0, 'Demolisher Cannon', 'Thunderfire Cannon'))).toBe(pts(u) + 2);
  });
});

describe('sponson lists (Armory: always a paired set)', () => {
  const light = ['sicaran-battle-tank', 'predator-annihilator', 'predator-destructor', 'siege-vindicator'];

  it('every tank that names the Light Vehicle Sponsons list has it, and every entry has a cost', () => {
    for (const id of light) {
      const list = codex.units[id].lists['Light Vehicle Sponsons'];
      expect(list, id).toContain('Heavy Bolter');
      expect(list.filter((n) => weaponCost(n, codex) === null), id).toEqual([]);
    }
    expect(codex.units['land-raider'].lists['Heavy Vehicle Sponsons']).toContain('TL Lascannon');
  });

  it('a pair adds two weapons as one entry', () => {
    const u = addItem(unitOf('predator-destructor'), 0, 'Heavy Bolter', { paired: true });
    expect(u.groups[0].loadout.find((i) => i.name === 'Heavy Bolter')).toEqual({ name: 'Heavy Bolter', count: 2, paired: true });
    expect(pts(u)).toBe(pts(unitOf('predator-destructor')) + 20);
  });

  it('Sicaran: the 15 point option premium is charged once per pair (two Heavy Bolters = 20 + 15)', () => {
    const o = pricedOptions(codex.units['sicaran-battle-tank'], 'Sicaran Battle Tank').find((p) => p.premium === 15);
    expect(o).toMatchObject({ mode: 'add', paired: true });
    expect(o?.items).toContain('Heavy Bolter');
    const u = unitOf('sicaran-battle-tank');
    expect(pts(addItem(u, 0, 'Heavy Bolter', { premium: 15, paired: true }))).toBe(pts(u) + 35);
  });

  it('Sicaran: Extra Armor taken through the same option costs 20 + 15', () => {
    const sheet = codex.units['sicaran-battle-tank'];
    const armor = sheet.upgrades.find((x) => x.id === 'extra-armor')!;
    expect(upgradeCost(sheet, armor)).toBe(35);
    const u = unitOf('sicaran-battle-tank');
    expect(pts(setUpgrade(u, 'extra-armor', 1))).toBe(pts(u) + 35);
  });

  it('other tanks keep their Extra Armor price (their line has no premium)', () => {
    const sheet = codex.units['predator-destructor'];
    const armor = sheet.upgrades.find((x) => x.id === 'extra-armor')!;
    expect(upgradeCost(sheet, armor)).toBe(armor.cost);
  });
});
