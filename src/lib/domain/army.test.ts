import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import {
  resolveSheet,
  newUnit,
  addGroup,
  addItem,
  addUnit,
  attachTransport,
  customSheet,
  duplicateArmy,
  newArmy,
  profileCounts,
  removeItem,
  swapItem,
  removeUnit,
  replaceUnit,
  setGroupCount,
  setStatOverride,
  setUpgrade,
  setWeaponOverride,
  splitGroup,
  type ArmyUnit,
} from './army';
import { unitPoints, weaponCost } from './points';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));
const unitOf = (sheetId: string): ArmyUnit => addUnit(newArmy('T'), codex.units[sheetId]).units[0];

describe('model groups', () => {
  it('sets a group count, removing the group at 0', () => {
    const u = unitOf('tactical-astartes');
    expect(setGroupCount(u, 0, 7).groups[0].count).toBe(7);
    const split = splitGroup(u, 0, 1);
    expect(setGroupCount(split, 1, 0).groups).toHaveLength(2);
    expect(setGroupCount(u, 0, -3).groups.map((g) => g.profile)).toEqual(['Sergeant']);
    expect(setGroupCount(unitOf('astartes-captain'), 0, 0).groups[0].count).toBe(1);
  });

  it('adds a group of another profile with its default gear', () => {
    const u = addGroup(unitOf('astartes-techmarine'), codex.units['astartes-techmarine'], 'Servitor');
    expect(u.groups.map((g) => g.profile)).toEqual(['Astartes Techmarine', 'Servitor']);
    expect(u.groups[1].count).toBe(1);
    expect(u.groups[1].loadout).toEqual(codex.units['astartes-techmarine'].equipment['Servitor']);
  });

  it('counts models per profile across groups', () => {
    const u = splitGroup(unitOf('tactical-astartes'), 0, 1);
    expect(profileCounts(u)).toEqual({ 'Tactical Astartes': 4, Sergeant: 1 });
  });
});

describe('loadout edits', () => {
  it('adds and removes items, merging repeats', () => {
    let u = unitOf('tactical-astartes');
    u = addItem(u, 0, 'Plasma Pistol');
    expect(u.groups[0].loadout.at(-1)).toEqual({ name: 'Plasma Pistol', count: 1 });
    u = addItem(u, 0, 'Plasma Pistol');
    expect(u.groups[0].loadout.filter((i) => i.name === 'Plasma Pistol')).toEqual([{ name: 'Plasma Pistol', count: 2 }]);
    u = removeItem(u, 0, 'Plasma Pistol');
    expect(u.groups[0].loadout.some((i) => i.name === 'Plasma Pistol')).toBe(false);
  });

  it('prices added and removed wargear against the default loadout', () => {
    const u = unitOf('tactical-astartes');
    const base = unitPoints(u, codex).total;
    expect(unitPoints(addItem(u, 1, 'Plasma Pistol'), codex).total).toBe(base + weaponCost('Plasma Pistol', codex)!);
    expect(unitPoints(removeItem(u, 1, 'Boltgun'), codex).total).toBeLessThan(base);
  });
});

describe('upgrades and overrides', () => {
  it('sets an upgrade count and drops it at 0', () => {
    const u = unitOf('tactical-astartes');
    const up = codex.units['tactical-astartes'].upgrades[0];
    const withUp = setUpgrade(u, up.id, 2);
    expect(withUp.upgrades).toEqual([{ upgradeId: up.id, count: 2 }]);
    expect(setUpgrade(withUp, up.id, 0).upgrades).toEqual([]);
  });

  it('sets and clears stat overrides per profile', () => {
    const u = setStatOverride(unitOf('tactical-astartes'), 'Sergeant', 'w', 3);
    expect(u.statOverrides).toEqual({ Sergeant: { w: 3 } });
    expect(setStatOverride(u, 'Sergeant', 'w', null).statOverrides).toEqual({});
  });

  it('sets and clears weapon overrides', () => {
    const u = setWeaponOverride(unitOf('tactical-astartes'), 'Boltgun', 'range', '30”');
    expect(u.weaponOverrides).toEqual({ Boltgun: { range: '30”' } });
    expect(setWeaponOverride(u, 'Boltgun', 'range', null).weaponOverrides).toEqual({});
  });
});

describe('army edits', () => {
  it('attaches a dedicated transport to its unit', () => {
    let army = addUnit(newArmy('T'), codex.units['tactical-astartes']);
    const owner = army.units[0].uid;
    army = attachTransport(army, owner, codex.units['rhino-apc']);
    expect(army.units).toHaveLength(2);
    expect(army.units[1].dedicatedTo).toBe(owner);
  });

  it('gives a unit at most one dedicated transport ("may take 1 Dedicated Transport")', () => {
    let army = addUnit(newArmy('T'), codex.units['tactical-astartes']);
    const owner = army.units[0].uid;
    army = attachTransport(army, owner, codex.units['rhino-apc']);
    const again = attachTransport(army, owner, codex.units['razorback-apc']);
    expect(again.units.map((u) => u.sheetId)).toEqual(['tactical-astartes', 'rhino-apc']);
  });

  it('removes a unit together with its dedicated transports', () => {
    let army = addUnit(newArmy('T'), codex.units['tactical-astartes']);
    army = addUnit(army, codex.units['assault-astartes']);
    army = attachTransport(army, army.units[0].uid, codex.units['rhino-apc']);
    const after = removeUnit(army, army.units[0].uid);
    expect(after.units.map((u) => u.sheetId)).toEqual(['assault-astartes']);
  });

  it('replaces a unit and refreshes its snapshot from the codex', () => {
    let army = addUnit(newArmy('T'), codex.units['tactical-astartes']);
    const stale = { ...army.units[0], sheetSnapshot: { ...army.units[0].sheetSnapshot, name: 'Old name' } };
    army = replaceUnit(army, stale, codex);
    expect(army.units[0].sheetSnapshot.name).toBe('Tactical Astartes');
  });

  it('keeps the snapshot of a custom unit when replacing it', () => {
    const sheet = customSheet('Ork Boyz', 'BTL');
    let army = addUnit(newArmy('T'), sheet);
    const edited = { ...army.units[0], sheetSnapshot: { ...sheet, os: 3 } };
    army = replaceUnit(army, edited, codex);
    expect(army.units[0].sheetSnapshot.os).toBe(3);
  });

  it('duplicates an army with new ids and remapped transports', () => {
    let army = addUnit(newArmy('Ultras'), codex.units['tactical-astartes']);
    army = attachTransport(army, army.units[0].uid, codex.units['rhino-apc']);
    const copy = duplicateArmy(army);
    expect(copy.id).not.toBe(army.id);
    expect(copy.name).toBe('Ultras (copy)');
    expect(copy.units[0].uid).not.toBe(army.units[0].uid);
    expect(copy.units[1].dedicatedTo).toBe(copy.units[0].uid);
  });
});

describe('resolveSheet after a data edit renames a profile', () => {
  it('falls back to the saved snapshot so points and wounds stay right, and flags the unit', () => {
    const unit = newUnit(codex.units['tactical-astartes']);
    const before = unitPoints(unit, codex).total;
    const edited = structuredClone(codex);
    const sheet = edited.units['tactical-astartes'];
    sheet.models[0].name = 'Battle Brother';
    sheet.equipment['Battle Brother'] = sheet.equipment[unit.groups[0].profile];
    delete sheet.equipment[unit.groups[0].profile];
    const r = resolveSheet(unit, edited);
    expect(r.missing).toBe(true);
    expect(r.sheet.models.map((m) => m.name)).toContain(unit.groups[0].profile);
    expect(unitPoints(unit, edited).total).toBe(before);
  });
});

describe('a model carrying two of the same item (Hellfire Dreadnought, GM report)', () => {
  const hellfire = () => newUnit(codex.units['hellfire-dreadnought']);
  const names = (u: ReturnType<typeof hellfire>) => u.groups[0].loadout.map((i) => i.name);

  it('keeps each wargear slot separate after swapping to an item it already carries', () => {
    const u = swapItem(hellfire(), 0, 'Dreadnought Assault Cannon', 'Hellfire Missile Launcher');
    expect(names(u)).toEqual(['Armored Hull', 'Armored Mass', 'Hellfire Missile Launcher', 'Hellfire Missile Launcher']);
    // The slot is addressed by its position, so the swapped one goes back, not the original launcher.
    const back = swapItem(u, 0, 2, 'Dreadnought Assault Cannon');
    expect(back.groups[0].loadout).toEqual(hellfire().groups[0].loadout);
  });

  it('removes only the item at the position asked for', () => {
    const u = swapItem(hellfire(), 0, 'Dreadnought Assault Cannon', 'Hellfire Missile Launcher');
    expect(names(removeItem(u, 0, 3))).toEqual(['Armored Hull', 'Armored Mass', 'Hellfire Missile Launcher']);
  });
});
