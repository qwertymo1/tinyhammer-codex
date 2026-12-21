import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { buildCodex } from '../data/validate';
import { pricedOptions } from './options';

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
    expect(sicaran.find((o) => o.premium === 5)?.items).toEqual(codex.units['sicaran-battle-tank'].lists['Heavy Weapons']);
    // "Extra Armor" is an upgrade (priced on its own, plus the premium); the sponsons list comes back as pairs.
    expect(sicaran.filter((o) => o.premium === 15)).toEqual([
      expect.objectContaining({ paired: true, items: codex.units['sicaran-battle-tank'].lists['Light Vehicle Sponsons'] }),
    ]);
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
