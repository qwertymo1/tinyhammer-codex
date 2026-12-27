import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { buildCodex } from '../data/validate';
import { addItem, newUnit, swapItem } from './army';
import { pricedOptions } from './options';
import { unitPoints } from './points';

const codex = buildCodex(readDataDir());
const opts = (id: string, profile: string) => pricedOptions(codex.units[id], profile);

describe('priced datasheet options (GM: the premium is added to the item cost)', () => {
  it('reads a "take 1 of the following" line and a single-item line with their premiums', () => {
    expect(opts('hellfire-dreadnought', 'Hellfire Dreadnought')).toEqual([
      { mode: 'add', premium: 15, items: ['Cyclone Missile Launcher', 'Havoc Launcher'], text: expect.stringMatching(/^Any model may take 1/) },
      { mode: 'add', premium: 10, items: ['Targeter'], text: 'Any model may choose to take: 1 Targeter' },
    ]);
  });

  it('reads an exchange line: the item it replaces, its choices, and the premium for this profile', () => {
    const [o] = opts('astartes-warsmith', 'Astartes Warsmith');
    expect(o).toMatchObject({ mode: 'swap', from: 'Servo Arm', premium: 2, items: ['Conversion Beamer', 'Servo Harness'] });
    expect(opts('astartes-warsmith', 'Tartaros Warsmith')[0]).toMatchObject({ premium: 5 });
  });

  it('expands "1 option from the X list" and leaves out upgrades the unit buys separately', () => {
    const sicaran = opts('sicaran-battle-tank', 'Sicaran Battle Tank');
    // "Extra Armor" is an upgrade (priced on its own, plus the premium); the sponsons list comes back as pairs.
    expect(sicaran.filter((o) => o.premium === 15)).toEqual([
      expect.objectContaining({ paired: true, items: codex.units['sicaran-battle-tank'].lists['Light Vehicle Sponsons'] }),
    ]);
  });

  it('the Sicaran carries a Heavy Bolter and exchanges it with no premium (12.26.26)', () => {
    const sheet = codex.units['sicaran-battle-tank'];
    expect(sheet.models[0]).toMatchObject({ pts: 175, w: 9 });
    expect(opts('sicaran-battle-tank', 'Sicaran Battle Tank').map((o) => o.premium)).toEqual([2, 15]);
    const u = newUnit(sheet);
    const pts = (x: typeof u) => unitPoints(x, codex).total;
    expect(u.groups[0].loadout).toContainEqual({ name: 'Heavy Bolter', count: 1 });
    expect(pts(u)).toBe(175);
    expect(pts(swapItem(u, 0, 'Heavy Bolter', 'Lascannon'))).toBe(177);
  });

  it('the Assault Astartes Sergeant can add any Sergeant Weapon at its own price (12.26.26)', () => {
    const u = newUnit(codex.units['assault-astartes']);
    const sgt = u.groups.findIndex((g) => g.profile === 'Sergeant');
    const added = (name: string) => unitPoints(addItem(u, sgt, name), codex).total - unitPoints(u, codex).total;
    expect(['Chainaxe', 'Chainmaul', 'Chainsword', 'Lightning Claw', 'Thunder Hammer'].map(added)).toEqual([2, 2, 2, 5, 10]);
    expect(codex.units['assault-astartes'].lists['Sergeant Weapons']).toEqual(expect.arrayContaining(['Chainaxe', 'Chainmaul', 'Chainsword']));
  });

  it('reads a line with no colon', () => {
    expect(opts('veteran-astartes', 'Veteran Astartes')).toContainEqual(
      expect.objectContaining({ mode: 'add', premium: 2, items: ['Specialist Ammunition'] }),
    );
  });

  it('keeps to the profiles a line applies to and ignores x2 and unreadable notes', () => {
    expect(opts('astartes-captain', 'Astartes Captain')).toEqual([]);
    expect(opts('astartes-captain', 'Tartaros Captain').map((o) => o.premium)).toEqual([1, 5]);
    expect(opts('siege-vindicator', 'Siege Vindicator')).toEqual([]);
  });
});
