import type { Codex, Datasheet, Item, Role, Stats, WeaponProfile } from '../data/types';

/** Models of one profile sharing one loadout. `loadout` is per model. */
export interface ModelGroup {
  profile: string;
  count: number;
  loadout: Item[];
}

export interface ArmyUnit {
  uid: string;
  sheetId: string;
  /** Copy of the datasheet when last saved; used if the sheet later disappears from the codex. */
  sheetSnapshot: Datasheet;
  label?: string;
  groups: ModelGroup[];
  upgrades: { upgradeId: string; count: number }[];
  statOverrides: Record<string, Partial<Stats>>;
  /** Key: weapon name (first profile) or "weapon/profile". */
  weaponOverrides: Record<string, Partial<WeaponProfile>>;
  pointsOverride: number | null;
  dedicatedTo: string | null;
}

export interface Army {
  schema: 1;
  id: string;
  name: string;
  chapterTactics: string[];
  units: ArmyUnit[];
  updatedAt: number;
}

export const uuid = (): string => crypto.randomUUID();
const clone = <T>(v: T): T => structuredClone(v);

export function newArmy(name: string): Army {
  return { schema: 1, id: uuid(), name, chapterTactics: [], units: [], updatedAt: Date.now() };
}

export function defaultLoadout(sheet: Datasheet, profile: string): Item[] {
  const p = sheet.models.find((m) => m.name === profile);
  return clone(sheet.equipment[profile] ?? (p?.variantOf ? sheet.equipment[p.variantOf] : undefined) ?? []);
}

export function newUnit(sheet: Datasheet): ArmyUnit {
  const groups = sheet.models
    .filter((m) => !m.variantOf && m.min > 0)
    .map((m) => ({ profile: m.name, count: m.min, loadout: defaultLoadout(sheet, m.name) }));
  return {
    uid: uuid(),
    sheetId: sheet.id,
    sheetSnapshot: clone(sheet),
    groups,
    upgrades: [],
    statOverrides: {},
    weaponOverrides: {},
    pointsOverride: null,
    dedicatedTo: null,
  };
}

/** Adds a unit at minimum size with default loadouts. */
export function addUnit(army: Army, sheet: Datasheet): Army {
  return { ...army, units: [...army.units, newUnit(sheet)], updatedAt: Date.now() };
}

export function resolveSheet(unit: ArmyUnit, codex: Codex): { sheet: Datasheet; missing: boolean } {
  const current = codex.units[unit.sheetId];
  return current ? { sheet: current, missing: false } : { sheet: unit.sheetSnapshot, missing: true };
}

/** Moves n models out of a group into a new group with the same loadout (to give them different gear). */
export function splitGroup(unit: ArmyUnit, groupIdx: number, n: number): ArmyUnit {
  const g = unit.groups[groupIdx];
  if (!g || n <= 0 || n >= g.count) return unit;
  const groups = clone(unit.groups);
  groups[groupIdx].count -= n;
  groups.splice(groupIdx + 1, 0, { ...clone(g), count: n });
  return { ...unit, groups };
}

/** Replaces one item in a group's loadout (all of that item's count). */
export function swapItem(unit: ArmyUnit, groupIdx: number, from: string, to: string): ArmyUnit {
  const groups = clone(unit.groups);
  const item = groups[groupIdx]?.loadout.find((i) => i.name === from);
  if (!item) return unit;
  item.name = to;
  return { ...unit, groups };
}

/** Switches a group to another profile (e.g. a Terminator variant) and gives it that profile's default gear. */
export function changeProfile(unit: ArmyUnit, groupIdx: number, profile: string, sheet: Datasheet): ArmyUnit {
  const groups = clone(unit.groups);
  if (!groups[groupIdx]) return unit;
  groups[groupIdx] = { ...groups[groupIdx], profile, loadout: defaultLoadout(sheet, profile) };
  return { ...unit, groups };
}

/** A blank one-model datasheet for a GM unit that has no sheet. */
export function customSheet(name: string, role: Role): Datasheet {
  return {
    id: `custom:${uuid()}`,
    name,
    role,
    os: 1,
    models: [{ name, min: 1, max: 1, pts: 0, m: 4, adv: 2, sr: 4, cr: 4, sv: 4, a: 1, s: 4, t: 4, w: 1, ld: 6, cmd: 6, int: 6 }],
    composition: `1 ${name}`,
    equipment: { [name]: [] },
    options: [],
    upgrades: [],
    abilities: [],
    keywords: [],
    factionKeywords: [],
    lists: {},
  };
}
