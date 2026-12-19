import type { Codex, Item } from '../data/types';
import { resolveWeapon } from '../data/weapons';
import { defaultLoadout, resolveSheet, type Army, type ArmyUnit } from './army';
import { upgradeCost } from './options';

/**
 * Points for one weapon by name. Twin-linked uses the TL cost, else 1.5x base rounded down; Twin is
 * double; Quad is double the twin-linked cost (GM). null if unpriced.
 */
export function weaponCost(name: string, codex: Codex): number | null {
  const r = resolveWeapon(name, codex.weapons);
  if (!r || r.weapon.cost === null) return null;
  if (r.twin) return r.weapon.cost * 2;
  if (!r.twinLinked && !r.quad) return r.weapon.cost;
  const tl = r.weapon.tlCost ?? Math.floor(r.weapon.cost * 1.5);
  return r.quad ? tl * 2 : tl;
}

function loadoutCost(items: Item[], codex: Codex, unresolved: Set<string>): number {
  let sum = 0;
  for (const i of items) {
    const c = weaponCost(i.name, codex);
    if (c === null && !i.premium) unresolved.add(i.name);
    // Gear taken through an x2 option (not the model's original equipment) costs double.
    sum += (i.count + Math.min(i.doubled ?? 0, i.count)) * (c ?? 0);
    // Gear taken through a priced option costs its premium on top (Targeter has no profile: premium only);
    // a paired set of sponsons pays it once per pair.
    sum += (i.paired ? Math.ceil(i.count / 2) : i.count) * (i.premium ?? 0);
  }
  return sum;
}

export function unitPoints(
  unit: ArmyUnit,
  codex: Codex,
): { total: number; computed: number; lines: { label: string; pts: number }[]; unresolved: string[] } {
  const { sheet } = resolveSheet(unit, codex);
  const unresolved = new Set<string>();
  const lines: { label: string; pts: number }[] = [];
  for (const g of unit.groups) {
    const profile = sheet.models.find((m) => m.name === g.profile);
    const base = profile?.pts ?? 0;
    const delta = loadoutCost(g.loadout, codex, unresolved) - loadoutCost(defaultLoadout(sheet, g.profile), codex, new Set());
    lines.push({ label: `${g.count} × ${g.profile}`, pts: g.count * (base + delta) });
  }
  for (const u of unit.upgrades) {
    const up = sheet.upgrades.find((x) => x.id === u.upgradeId);
    if (!up || u.count <= 0) continue;
    const pts = upgradeCost(sheet, up) * (up.per === 'model' ? u.count : 1);
    lines.push({ label: up.per === 'model' ? `${u.count} × ${up.name}` : up.name, pts });
  }
  const computed = lines.reduce((s, l) => s + l.pts, 0);
  return { total: unit.pointsOverride ?? computed, computed, lines, unresolved: [...unresolved] };
}

export function armyPoints(army: Army, codex: Codex): number {
  return army.units.reduce((s, u) => s + unitPoints(u, codex).total, 0);
}
