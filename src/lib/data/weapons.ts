import type { Weapon } from './types';

const TL_PREFIX = /^(twin-linked|twin linked|tl)\s+/i;
const TWIN_PREFIX = /^twin\s+/i;
const QUAD_PREFIX = /^quad\s+/i;

export interface ResolvedWeapon {
  weapon: Weapon;
  /** "Twin-Linked X": re-roll failed hits, 1.5x cost. */
  twinLinked: boolean;
  /** "Twin X": double A, double cost. */
  twin: boolean;
  /** "Quad X" (GM): the twin-linked profile with double A, twice the twin-linked cost. */
  quad?: boolean;
}

/**
 * Finds a weapon by name or alias (case-insensitive). "Twin-Linked X" / "TL X" resolves to X as
 * twin-linked; "Twin X" resolves to X as twin, unless a weapon is really called "Twin X"; "Quad X"
 * resolves to X as quad.
 */
export function resolveWeapon(name: string, weapons: Weapon[]): ResolvedWeapon | undefined {
  const find = (n: string) => {
    const key = n.trim().toLowerCase();
    return weapons.find((w) => w.name.toLowerCase() === key || w.aliases?.some((a) => a.toLowerCase() === key));
  };
  const direct = find(name);
  if (direct) return { weapon: direct, twinLinked: false, twin: false };
  if (TL_PREFIX.test(name)) {
    const base = find(name.replace(TL_PREFIX, ''));
    if (base) return { weapon: base, twinLinked: true, twin: false };
  } else if (TWIN_PREFIX.test(name)) {
    const base = find(name.replace(TWIN_PREFIX, ''));
    if (base) return { weapon: base, twinLinked: false, twin: true };
  } else if (QUAD_PREFIX.test(name)) {
    const base = find(name.replace(QUAD_PREFIX, ''));
    if (base) return { weapon: base, twinLinked: false, twin: false, quad: true };
  }
  return undefined;
}
