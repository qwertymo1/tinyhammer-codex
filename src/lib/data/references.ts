import type { Codex } from './types';
import { resolveWeapon } from './weapons';

/**
 * Cross-file mistakes the schemas cannot see, for one faction's codex: wargear that names no
 * weapon (and is not a known gap) and dedicated transports that name no datasheet. Each message
 * starts with the faction id and unit id. A list entry "A & B" is one choice giving both items.
 */
export function referenceErrors(codex: Codex, knownGaps: string[]): string[] {
  const gaps = new Set(knownGaps.map((g) => g.toLowerCase()));
  const ok = (name: string) =>
    name.split(' & ').every((n) => !!resolveWeapon(n, codex.weapons) || gaps.has(n.toLowerCase()));
  const f = codex.faction.id;
  const errors: string[] = [];
  for (const u of Object.values(codex.units)) {
    for (const m of u.models) if (!u.equipment[m.name]) errors.push(`${f} / ${u.id}: ${m.name} has no default wargear`);
    for (const i of Object.values(u.equipment).flat()) if (!ok(i.name)) errors.push(`${f} / ${u.id}: ${i.name} (equipment)`);
    for (const [list, names] of Object.entries(u.lists))
      for (const n of names) if (!ok(n)) errors.push(`${f} / ${u.id} / ${list}: ${n}`);
    for (const id of u.dedicatedTransports ?? [])
      if (!codex.units[id]) errors.push(`${f} / ${u.id}: transport ${id} is not a datasheet`);
  }
  return errors;
}
