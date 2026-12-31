import type { UpdateEntry, Weapon } from '../data/types';
import { resolveWeapon } from '../data/weapons';
import type { Army } from './army';

/** The last update before the log existed: phones already in use by then see everything after it. */
export const BEFORE_LOG = '2026-12-23';

/**
 * The updates this phone has not acknowledged, newest first. An unknown id (an entry was renamed)
 * shows the newest one only.
 */
export function unseenUpdates(all: UpdateEntry[], seen: string): UpdateEntry[] {
  const i = all.findIndex((e) => e.id === seen);
  return i === -1 ? all.slice(0, 1) : all.slice(0, i);
}

/** The uids of an army's units that the updates name, directly or through a weapon they carry. */
export function affectedUnits(army: Army, entries: UpdateEntry[], weapons: Weapon[]): string[] {
  const rules = entries.flatMap((e) => e.rules ?? []);
  const sheets = new Set(rules.map((r) => r.unit));
  const guns = new Set(rules.flatMap((r) => (r.weapon ? [resolveWeapon(r.weapon, weapons)?.weapon.id] : [])).filter(Boolean));
  return army.units
    .filter(
      (u) =>
        sheets.has(u.sheetId) ||
        (guns.size > 0 && u.groups.some((g) => g.loadout.some((i) => guns.has(resolveWeapon(i.name, weapons)?.weapon.id)))),
    )
    .map((u) => u.uid);
}
