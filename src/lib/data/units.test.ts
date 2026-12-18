import { describe, expect, it } from 'vitest';
import { FIXTURE_ROOT } from './fixture';
import { readDataDir } from './readFiles';
import { buildCodex } from './validate';
import { resolveWeapon } from './weapons';
import headerPts from './header-pts.json';
import knownGaps from './known-gaps.json';

// Reference checks run on the live data (a broken weapon name should fail the build); the counts
// and header totals were conversion checks and run on the frozen copy so rules edits never fail CI.
const codex = buildCodex(readDataDir());
const units = Object.values(codex.units);
const frozen = Object.values(buildCodex(readDataDir(FIXTURE_ROOT)).units);
const gaps = new Set(knownGaps.unresolved.map((g) => g.name.toLowerCase()));
const resolvesOne = (name: string) => !!resolveWeapon(name, codex.weapons) || gaps.has(name.toLowerCase());
// A list entry "A & B" is one choice that gives both weapons.
const resolves = (name: string) => name.split(' & ').every(resolvesOne);

describe('Astartes datasheets', () => {
  it('converted all 36 sheets (frozen copy)', () => {
    expect(frozen).toHaveLength(36);
  });

  it('matches every sheet header points total at minimum size (frozen copy)', () => {
    const mismatches = frozen
      .map((u) => {
        const min = u.models.filter((m) => !m.variantOf).reduce((sum, m) => sum + m.min * m.pts, 0);
        return { id: u.id, min, header: (headerPts as Record<string, number>)[u.id] };
      })
      .filter((x) => x.min !== x.header);
    expect(mismatches).toEqual([]);
  });

  it('gives every model profile a default loadout', () => {
    const missing = units.flatMap((u) =>
      u.models.filter((m) => !u.equipment[m.name]).map((m) => `${u.id}: ${m.name}`),
    );
    expect(missing).toEqual([]);
  });

  it('resolves every default equipment item to a weapon or a known gap', () => {
    const bad = units.flatMap((u) =>
      Object.values(u.equipment)
        .flat()
        .filter((i) => !resolves(i.name))
        .map((i) => `${u.id}: ${i.name}`),
    );
    expect(bad).toEqual([]);
  });

  it('resolves every name in every wargear list to a weapon or a known gap', () => {
    const bad = units.flatMap((u) =>
      Object.entries(u.lists).flatMap(([list, names]) =>
        names.filter((n) => !resolves(n)).map((n) => `${u.id} / ${list}: ${n}`),
      ),
    );
    expect(bad).toEqual([]);
  });

  it('points every dedicated transport at a real sheet', () => {
    const bad = units.flatMap((u) => (u.dedicatedTransports ?? []).filter((id) => !codex.units[id]).map((id) => `${u.id}: ${id}`));
    expect(bad).toEqual([]);
  });

  it('names And They Shall Know No Fear as its own ability with its rule text', () => {
    const tac = codex.units['tactical-astartes'];
    const atsknf = tac.abilities.find((a) => a.name === 'And They Shall Know No Fear');
    expect(atsknf?.text).toMatch(/ADVANTAGE on all Rattled and Suppression tests/);
  });
});

describe('resolveWeapon', () => {
  it('fixes typos with aliases', () => {
    expect(resolveWeapon('Elmininator Warhammer', codex.weapons)?.weapon.name).toBe('Eliminator Warhammer');
    expect(resolveWeapon('Multi-Melta', codex.weapons)?.weapon.name).toBe('Multimelta');
  });

  it('recognises twin-linked names', () => {
    const r = resolveWeapon('Twin-Linked Heavy Bolter', codex.weapons);
    expect(r?.weapon.name).toBe('Heavy Bolter');
    expect(r?.twinLinked).toBe(true);
    expect(resolveWeapon('TL Lascannon', codex.weapons)?.twinLinked).toBe(true);
  });

  it('is case-insensitive and returns undefined for unknown names', () => {
    expect(resolveWeapon('boltgun', codex.weapons)?.weapon.name).toBe('Boltgun');
    expect(resolveWeapon('Banana Cannon', codex.weapons)).toBeUndefined();
  });
});
