import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, newArmy, type Army } from './army';
import { checkForceOrg, effectiveRole, roleCounts } from './forceOrg';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));
const build = (...ids: string[]): Army => ids.reduce((a, id) => addUnit(a, codex.units[id]), newArmy('T'));
const rules = (army: Army) => checkForceOrg(army, codex).map((w) => w.rule);

describe('checkForceOrg', () => {
  it('passes a legal list', () => {
    expect(checkForceOrg(build('astartes-lieutenant', 'tactical-astartes', 'tactical-astartes', 'assault-astartes'), codex)).toEqual([]);
  });

  it('warns when an HQ has fewer than 2 other units', () => {
    expect(rules(build('astartes-lieutenant', 'tactical-astartes'))).toContain('hq-ratio');
  });

  it('warns when Special units outnumber Battleline', () => {
    expect(rules(build('tactical-astartes', 'assault-astartes', 'assault-astartes'))).toContain('special-vs-battleline');
  });

  it('warns when Advanced units are not fewer than Battleline', () => {
    expect(rules(build('tactical-astartes', 'land-raider'))).toContain('advanced-vs-battleline');
  });

  it('warns when Command points exceed 25% and says by how much', () => {
    const army = build('astartes-praetor', 'tactical-astartes', 'tactical-astartes');
    const w = checkForceOrg(army, codex).find((x) => x.rule === 'command-points');
    expect(w?.message).toMatch(/29%/);
    expect(w?.message).toMatch(/25%/);
  });

  it('warns about more than 6 of one Battleline sheet or 3 of any other', () => {
    expect(rules(build(...Array(7).fill('tactical-astartes')))).toContain('duplicates');
    expect(rules(build(...Array(6).fill('tactical-astartes'), ...Array(4).fill('assault-astartes')))).toContain('duplicates');
    expect(rules(build(...Array(6).fill('tactical-astartes')))).not.toContain('duplicates');
  });

  it('warns when a sheet limit is exceeded', () => {
    expect(rules(build('astartes-captain', 'astartes-captain', ...Array(4).fill('tactical-astartes')))).toContain('limit');
  });

  it('promotes Chapter Tactics sheets one step', () => {
    const army = { ...build('tactical-astartes', 'assault-astartes', 'assault-astartes'), chapterTactics: ['assault-astartes'] };
    expect(effectiveRole(codex.units['assault-astartes'], army)).toBe('BTL');
    expect(effectiveRole(codex.units['land-raider'], { ...army, chapterTactics: ['land-raider'] })).toBe('ADV');
    expect(rules(army)).not.toContain('special-vs-battleline');
  });

  it('warns about Chapter Tactics on a Land Raider or on more than 3 sheets', () => {
    const base = build('tactical-astartes');
    expect(rules({ ...base, chapterTactics: ['land-raider'] })).toContain('chapter-tactics');
    expect(rules({ ...base, chapterTactics: ['a', 'b', 'c', 'd'] })).toContain('chapter-tactics');
  });

  // GM: a dedicated transport keeps its own role and counts as its own unit for force organisation.
  const dedicate = (army: Army, transportIdx: number, ownerIdx: number): Army => {
    army.units[transportIdx] = { ...army.units[transportIdx], dedicatedTo: army.units[ownerIdx].uid };
    return army;
  };

  it('counts a dedicated Rhino as its own Battleline unit', () => {
    const army = dedicate(build('tactical-astartes', 'rhino-apc', 'assault-astartes', 'assault-astartes'), 1, 0);
    expect(roleCounts(army, codex)).toMatchObject({ BTL: 2, SPC: 2 });
    expect(rules(army)).not.toContain('special-vs-battleline');
  });

  it('counts a dedicated Razorback as a Special unit, not as the role of the unit that bought it', () => {
    const army = dedicate(build('tactical-astartes', 'razorback-apc'), 1, 0);
    expect(roleCounts(army, codex)).toMatchObject({ BTL: 1, SPC: 1 });
  });

  it('warns about a second dedicated transport (from an older save) and a Drop Pod for a unit of two Dreadnoughts', () => {
    const twoRhinos = build('tactical-astartes', 'rhino-apc', 'rhino-apc');
    dedicate(twoRhinos, 1, 0);
    dedicate(twoRhinos, 2, 0);
    expect(checkForceOrg(twoRhinos, codex).map((w) => w.message)).toContain(
      'Tactical Astartes has 2 dedicated transports; a unit may take only 1.',
    );
    const dread = { ...codex.units['hellfire-dreadnought'], dedicatedTransports: ['drop-pod'], dedicatedTransportMaxModels: 1 };
    let army = addUnit(newArmy('T'), dread);
    army.units[0] = { ...army.units[0], groups: [{ ...army.units[0].groups[0], count: 2 }] };
    army = addUnit(army, codex.units['drop-pod']);
    dedicate(army, 1, 0);
    const withDread = { ...codex, units: { ...codex.units, [dread.id]: dread } };
    expect(checkForceOrg(army, withDread).map((w) => w.message)).toContain(
      'Hellfire Dreadnought has 2 models; only a unit of 1 may take a Dedicated Transport.',
    );
  });

  it('counts a dedicated transport towards the units each HQ needs', () => {
    const army = dedicate(build('astartes-captain', 'tactical-astartes', 'rhino-apc'), 2, 1);
    expect(rules(army)).not.toContain('hq-ratio');
  });
});
