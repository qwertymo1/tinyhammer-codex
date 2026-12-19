import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { buildCodex } from '../data/validate';
import { resolveWeapon } from '../data/weapons';
import { weaponCost } from './points';

const codex = buildCodex(readDataDir());

describe('Quad weapons (GM: twin-linked cost doubled, twin-linked profile with twice the attacks)', () => {
  it('resolves "Quad X" to X as quad', () => {
    const r = resolveWeapon('Quad Meltagun', codex.weapons);
    expect(r?.weapon.name).toBe('Meltagun');
    expect(r).toMatchObject({ quad: true, twinLinked: false, twin: false });
  });

  it('costs twice the twin-linked cost', () => {
    expect(weaponCost('Quad Flamer', codex)).toBe(2 * weaponCost('TL Flamer', codex)!);
    expect(weaponCost('Quad Meltagun', codex)).toBe(30);
  });

  it('the Land Raider Heavy Vehicle Sponsons list has all four, each priced', () => {
    const list = codex.units['land-raider'].lists['Heavy Vehicle Sponsons'];
    const quads = list.filter((n) => n.startsWith('Quad '));
    expect(quads).toHaveLength(4);
    expect(quads.filter((n) => weaponCost(n, codex) === null)).toEqual([]);
  });
});

describe('Burst (GM: 1 additional Armor Save, not Wound roll)', () => {
  it('says Armor Save', () => {
    const burst = codex.glossary.find((g) => g.id === 'burst')!;
    expect(burst.text).toMatch(/additional Armor Save/i);
    expect(burst.text).not.toMatch(/Wound/i);
  });
});
