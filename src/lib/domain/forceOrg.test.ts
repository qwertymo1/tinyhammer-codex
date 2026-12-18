import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, newArmy, type Army } from './army';
import { checkForceOrg, effectiveRole } from './forceOrg';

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

  it('does not count a dedicated transport as a unit', () => {
    const army = build('tactical-astartes', 'rhino-apc', 'assault-astartes');
    army.units[1] = { ...army.units[1], dedicatedTo: army.units[0].uid };
    // without the Rhino counted: 1 BTL vs 1 SPC is legal
    expect(rules(army)).not.toContain('special-vs-battleline');
    const counted = build('tactical-astartes', 'assault-astartes', 'assault-astartes', 'rhino-apc');
    expect(rules(counted)).not.toContain('special-vs-battleline');
  });
});
