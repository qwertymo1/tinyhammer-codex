import type { Codex, Stats, WeaponProfile } from '../data/types';
import { resolveWeapon } from '../data/weapons';
import { twinAttacks } from '../ui/format';
import { resolveSheet, type ArmyUnit, type ModelGroup } from './army';
import { baseStats, effectiveStats, type UnitState } from './battle';
import { weaponCost } from './points';
import { woundTarget } from './rules';

/** One weapon profile as the unit can use it now. */
export interface AttackLine {
  key: string;
  name: string;
  /** Profile name, for a weapon with several. */
  profile?: string;
  /** Copies carried by living models. */
  count: number;
  /** The model types carrying it, when not every living type does. */
  who?: string;
  range: string;
  attacks: string;
  type: WeaponProfile['type'];
  /** D10 roll needed to hit after markers and GM changes; null when no roll can. */
  hit: number | null;
  ap: number;
  s: number;
  d: string;
  /** D10 roll needed to wound the chosen Toughness; null when it cannot. */
  wound: number | null;
  abilities: string[];
  /** Values that differ from the printed codex. */
  changed: ('hit' | 'range' | 'attacks' | 'ap' | 's' | 'd')[];
}

/** Each group with its living models; a destroyed unit counts every model, so its sheet still reads. */
function livingGroups(unit: ArmyUnit, st: UnitState): { group: ModelGroup; alive: number }[] {
  let at = 0;
  const all = unit.groups.map((group) => {
    const alive = st.wounds.slice(at, at + group.count).filter((w) => w > 0).length;
    at += group.count;
    return { group, alive };
  });
  const living = all.filter((g) => g.alive > 0);
  return living.length ? living : unit.groups.map((group) => ({ group, alive: group.count }));
}

const strength = (s: string, model: number): number => (/^[+\-−]/.test(s.trim()) ? model + Number(s.replace('−', '-')) : Number(s));
const reachable = (n: number): number | null => (n > 10 ? null : Math.max(1, n));

/** What the unit's living models can attack with against `toughness`, and gear with no weapon profile. */
export function attackLines(
  unit: ArmyUnit,
  st: UnitState,
  codex: Codex,
  toughness: number,
): { ranged: AttackLine[]; melee: AttackLine[]; other: string[] } {
  const { sheet } = resolveSheet(unit, codex);
  const groups = livingGroups(unit, st);
  const types = [...new Set(groups.map((g) => g.group.profile))];
  const lines = new Map<string, AttackLine & { by: Set<string> }>();
  const other = new Set<string>();

  for (const { group, alive } of groups) {
    const now = effectiveStats(unit, group.profile, st, codex);
    const printed: Stats = sheet.models.find((m) => m.name === group.profile) ?? sheet.models[0];
    for (const item of group.loadout) {
      const r = resolveWeapon(item.name, codex.weapons);
      if (!r) {
        other.add(item.name);
        continue;
      }
      r.weapon.profiles.forEach((orig, i) => {
        const p = { ...orig, ...unit.weaponOverrides[i === 0 ? r.weapon.name : `${r.weapon.name}/${orig.name}`] };
        const melee = p.type === 'Melee';
        const skill = melee ? 'cr' : 'sr';
        const hit = now[skill] - p.hit;
        const s = strength(p.s, now.s);
        const changed = (['range', 'attacks', 'ap', 'd'] as const).filter((k) => p[k] !== orig[k]) as AttackLine['changed'];
        if (hit !== printed[skill] - orig.hit) changed.push('hit');
        if (s !== strength(orig.s, printed.s)) changed.push('s');
        const key = [item.name, orig.name, hit, s].join('|');
        const line = lines.get(key);
        if (line) {
          line.count += alive * item.count;
          line.by.add(group.profile);
          return;
        }
        const rerolls = (r.twinLinked || r.quad) && !p.abilities.includes('Twin-Linked');
        lines.set(key, {
          key,
          name: item.name,
          ...(r.weapon.profiles.length > 1 ? { profile: orig.name } : {}),
          count: alive * item.count,
          range: p.range,
          attacks: (r.twin || r.quad) && !melee ? twinAttacks(p.attacks) : p.attacks,
          type: p.type,
          hit: reachable(hit),
          ap: p.ap,
          s,
          d: p.d,
          wound: woundTarget(codex.woundChart, s, toughness),
          abilities: rerolls ? ['Twin-Linked', ...p.abilities] : p.abilities,
          changed,
          by: new Set([group.profile]),
        });
      });
    }
  }

  // Dearest first, as on the battle list, so a unit's main weapons lead.
  const cost = (l: AttackLine) => weaponCost(l.name, codex) ?? 0;
  const all = [...lines.values()].sort((a, b) => cost(b) - cost(a)).map(({ by, ...l }): AttackLine => (by.size < types.length ? { ...l, who: [...by].join(', ') } : l));
  return {
    ranged: all.filter((l) => l.type !== 'Melee'),
    melee: all.filter((l) => l.type === 'Melee'),
    other: [...other],
  };
}

/** The A bonus each living model type adds to one melee weapon. */
export function meleeBonus(unit: ArmyUnit, st: UnitState, codex: Codex): { profile: string; a: number }[] {
  const types = [...new Set(livingGroups(unit, st).map((g) => g.group.profile))];
  return types.map((profile) => ({ profile, a: baseStats(unit, profile, codex).a })).filter((x) => x.a !== 0);
}

/** What living models carry ("2× Storm Bolter"), dearest first, so special gear is never cut off. */
export function wargear(unit: ArmyUnit, st: UnitState, codex: Codex): string[] {
  const counts = new Map<string, number>();
  for (const { group, alive } of livingGroups(unit, st))
    for (const i of group.loadout) counts.set(i.name, (counts.get(i.name) ?? 0) + alive * i.count);
  return [...counts]
    .map(([name, n]) => ({ text: n > 1 ? `${n}× ${name}` : name, cost: weaponCost(name, codex) ?? 0 }))
    .sort((a, b) => b.cost - a.cost)
    .map((x) => x.text);
}

/** The rule for gear with no weapon profile, from the rules tables ("| Iron Halo | 10 | All enemy ... |"). */
export function gearRule(name: string, codex: Codex): string | undefined {
  const key = name.trim().toLowerCase();
  for (const section of codex.rules)
    for (const row of section.body.split('\n')) {
      const cells = row.split('|').map((x) => x.trim());
      if (cells.length > 3 && cells[1].toLowerCase() === key) return cells.at(-2);
    }
  return undefined;
}
