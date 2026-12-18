import type { Weapon } from './types';

const TL_PREFIX = /^(twin-linked|tl)\s+/i;

/** Finds a weapon by name or alias (case-insensitive). A "Twin-Linked X" / "TL X" name resolves to X. */
export function resolveWeapon(name: string, weapons: Weapon[]): { weapon: Weapon; twinLinked: boolean } | undefined {
  const find = (n: string) => {
    const key = n.trim().toLowerCase();
    return weapons.find((w) => w.name.toLowerCase() === key || w.aliases?.some((a) => a.toLowerCase() === key));
  };
  const direct = find(name);
  if (direct) return { weapon: direct, twinLinked: false };
  if (TL_PREFIX.test(name)) {
    const base = find(name.replace(TL_PREFIX, ''));
    if (base) return { weapon: base, twinLinked: true };
  }
  return undefined;
}
