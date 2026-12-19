import type { Codex } from './types';
import { resolveWeapon } from './weapons';

/**
 * Cross-file mistakes the schemas cannot see, for one faction's codex: wargear that names no
 * weapon (and is not a known gap), dedicated transports that name no datasheet, and names repeated
 * where the screens list things by name (a repeat there freezes the page). Each message starts
 * with the faction id and unit or weapon. A list entry "A & B" is one choice giving both items.
 */
export function referenceErrors(codex: Codex, knownGaps: string[]): string[] {
  const gaps = new Set(knownGaps.map((g) => g.toLowerCase()));
  const ok = (name: string) =>
    name.split(' & ').every((n) => !!resolveWeapon(n, codex.weapons) || gaps.has(n.toLowerCase()));
  const f = codex.faction.id;
  const errors: string[] = [];
  const repeated = (names: string[]) => names.filter((n, i) => names.indexOf(n) !== i);
  for (const u of Object.values(codex.units)) {
    for (const n of repeated(u.models.map((m) => m.name))) errors.push(`${f} / ${u.id}: model ${n} is listed twice`);
    for (const [profile, items] of Object.entries(u.equipment))
      for (const n of repeated(items.map((i) => i.name))) errors.push(`${f} / ${u.id}: ${profile} wargear lists ${n} twice`);
    for (const [list, names] of Object.entries(u.lists))
      for (const n of repeated(names)) errors.push(`${f} / ${u.id} / ${list}: ${n} is listed twice`);
    for (const n of repeated(u.unclear ?? [])) errors.push(`${f} / ${u.id}: note "${n}" is listed twice`);
    for (const m of u.models) if (!u.equipment[m.name]) errors.push(`${f} / ${u.id}: ${m.name} has no default wargear`);
    for (const i of Object.values(u.equipment).flat()) if (!ok(i.name)) errors.push(`${f} / ${u.id}: ${i.name} (equipment)`);
    for (const [list, names] of Object.entries(u.lists))
      for (const n of names) if (!ok(n)) errors.push(`${f} / ${u.id} / ${list}: ${n}`);
    for (const id of u.dedicatedTransports ?? [])
      if (!codex.units[id]) errors.push(`${f} / ${u.id}: transport ${id} is not a datasheet`);
  }
  for (const w of codex.weapons) {
    for (const n of repeated(w.profiles.map((p) => p.name))) errors.push(`${f} / ${w.name}: profile ${n} is listed twice`);
    for (const p of w.profiles)
      for (const n of repeated(p.abilities)) errors.push(`${f} / ${w.name} / ${p.name}: ability ${n} is listed twice`);
  }
  return errors;
}
