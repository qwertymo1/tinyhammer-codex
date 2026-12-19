import { describe, expect, it } from 'vitest';
import { FIXTURE_ROOT } from './fixture';
import { readDataDir } from './readFiles';
import { buildCodex } from './validate';
import { resolveWeapon } from './weapons';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));

describe('Twin weapons', () => {
  it('"Twin X" resolves to X marked twin, unless a weapon is really called that', () => {
    const r = resolveWeapon('Twin Lascannon', codex.weapons);
    expect(r?.weapon.name).toBe('Lascannon');
    expect(r?.twin).toBe(true);
    expect(resolveWeapon('Lascannon', codex.weapons)?.twin).toBe(false);
    expect(resolveWeapon('Twin-Linked Lascannon', codex.weapons)?.twin).toBe(false);
  });
});
