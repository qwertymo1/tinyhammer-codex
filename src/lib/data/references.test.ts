import { describe, expect, it } from 'vitest';
import knownGaps from './known-gaps.json';
import { referenceErrors } from './references';
import { readDataDir } from './readFiles';
import { buildCodex, listFactions } from './validate';

const live = readDataDir();
const gaps = knownGaps.unresolved.map((g) => g.name);

describe('reference checks', () => {
  it('pass for every faction in the live data (a typo in any army fails CI)', () => {
    for (const f of listFactions(live)) expect(referenceErrors(buildCodex(live, f.id), gaps)).toEqual([]);
  });

  it('name the faction, unit and bad weapon or transport of a new army', () => {
    const unit = {
      id: 'boyz', name: 'Boyz', role: 'BTL', os: 1, composition: '10 Boyz', options: [], upgrades: [], abilities: [],
      keywords: [], factionKeywords: [],
      models: [{ name: 'Boy', min: 10, max: 30, pts: 6, m: 4, adv: 2, sr: 5, cr: 4, sv: 6, a: 2, s: 4, t: 4, w: 1, ld: 6, cmd: 6, int: 5 }],
      equipment: { Boy: [{ name: 'Choppa', count: 1 }, { name: 'Slugga', count: 1 }] },
      lists: { 'Boy Weapons': ['Big Choppa'] },
      dedicatedTransports: ['trukk'],
    };
    const raw = {
      ...live,
      'data/factions/orks/faction.json': JSON.stringify({ id: 'orks', name: 'Orks' }),
      'data/factions/orks/units/boyz.json': JSON.stringify(unit),
      'data/factions/orks/weapons.json': JSON.stringify([
        { id: 'choppa', name: 'Choppa', cost: 1, profiles: [{ name: 'Choppa', range: '1”', attacks: '+0', type: 'Melee', hit: 0, ap: 0, s: '+1', d: '1', abilities: [] }] },
      ]),
    };
    expect(referenceErrors(buildCodex(raw, 'orks'), gaps)).toEqual([
      'orks / boyz: Slugga (equipment)',
      'orks / boyz / Boy Weapons: Big Choppa',
      'orks / boyz: transport trukk is not a datasheet',
    ]);
  });
});
