import type { Codex, Datasheet, Item, Role, Stats, WeaponProfile } from '../data/types';
import { withReviews, type Review } from './review';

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
  /** Questions left by a rules update that clashed with how the unit was built. */
  review?: Review[];
}

export interface Army {
  schema: 1;
  id: string;
  name: string;
  /** Which faction codex the army is built from (data/factions/<id>). */
  faction: string;
  chapterTactics: string[];
  units: ArmyUnit[];
  updatedAt: number;
}

export const uuid = (): string => crypto.randomUUID();
const clone = <T>(v: T): T => structuredClone(v);

export function newArmy(name: string, faction = 'astartes'): Army {
  return { schema: 1, id: uuid(), name, faction, chapterTactics: [], units: [], updatedAt: Date.now() };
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

/**
 * The unit's current datasheet, or its saved snapshot when the sheet was removed or no longer has one of
 * the unit's model profiles (a data edit renamed it), so points, stats and wounds stay as built.
 */
export function resolveSheet(unit: ArmyUnit, codex: Codex): { sheet: Datasheet; missing: boolean } {
  const current = codex.units[unit.sheetId];
  const fits = current && unit.groups.every((g) => current.models.some((m) => m.name === g.profile));
  return fits ? { sheet: current, missing: false } : { sheet: unit.sheetSnapshot, missing: true };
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

/** The original item of an item's wargear slot: what it replaced, or itself. */
export const originOf = (item: Item): string => item.replaces ?? item.name;

/**
 * Swaps one item (all of its count) for another. The new item remembers the slot's original item.
 * `doubled` marks a pick made through an x2 option: it costs double, unless it is the slot's
 * original item coming back.
 */
export function swapItem(
  unit: ArmyUnit,
  groupIdx: number,
  from: string | number,
  to: string,
  opts: { doubled?: boolean; premium?: number } = {},
): ArmyUnit {
  const groups = clone(unit.groups);
  const item = itemAt(groups[groupIdx]?.loadout, from);
  if (!item) return unit;
  const origin = originOf(item);
  item.name = to;
  delete item.premium;
  delete item.paired;
  if (to === origin) {
    delete item.replaces;
    delete item.doubled;
  } else {
    if (opts.premium) item.premium = opts.premium;
    item.replaces = origin;
    if (opts.doubled) item.doubled = item.count;
    else delete item.doubled;
  }
  return { ...unit, groups };
}

/**
 * Whether picking from sheet list `list` to replace `from` goes through a datasheet option marked
 * x2 ("exchange their 1 Boltgun with 1 option from the Captain Weapons list ... x2").
 */
export function doubledPick(sheet: Datasheet, profile: string, from: string, list: string | undefined): boolean {
  if (!list) return false;
  // Longest names first, so "Terminator Melee Weapons" is not also read as "Melee Weapons".
  const names = Object.keys(sheet.lists).sort((a, b) => b.length - a.length);
  return sheet.options.some((o) => {
    if (o.costNote?.toLowerCase() !== 'x2') return false;
    if (o.appliesTo?.length && !o.appliesTo.includes(profile)) return false;
    let text = o.text.toLowerCase();
    if (!text.includes(from.toLowerCase())) return false;
    const named: string[] = [];
    for (const n of names) {
      if (text.includes(n.toLowerCase())) {
        named.push(n);
        text = text.split(n.toLowerCase()).join(' ');
      }
    }
    return named.includes(list);
  });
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

/** Models per profile across all groups. */
export function profileCounts(unit: ArmyUnit): Record<string, number> {
  const out: Record<string, number> = {};
  for (const g of unit.groups) out[g.profile] = (out[g.profile] ?? 0) + g.count;
  return out;
}

/** Sets a group's model count (never below 0). A group set to 0 is removed unless it is the last one. */
export function setGroupCount(unit: ArmyUnit, groupIdx: number, count: number): ArmyUnit {
  if (!unit.groups[groupIdx]) return unit;
  const groups = clone(unit.groups);
  const n = Math.max(0, Math.round(count));
  if (n === 0 && groups.length > 1) groups.splice(groupIdx, 1);
  else groups[groupIdx].count = Math.max(n, groups.length > 1 ? 0 : 1);
  return { ...unit, groups };
}

/** Adds one model of a profile (an extra model type or variant) with that profile's default gear. */
export function addGroup(unit: ArmyUnit, sheet: Datasheet, profile: string): ArmyUnit {
  return { ...unit, groups: [...clone(unit.groups), { profile, count: 1, loadout: defaultLoadout(sheet, profile) }] };
}

/**
 * Gives every model in a group one more of an item (stacks with a matching entry). One taken through a
 * priced datasheet option carries its premium; a sponson pick is a paired set and adds two. Priced and
 * paired copies are kept apart from plain ones.
 */
export function addItem(unit: ArmyUnit, groupIdx: number, name: string, opts: { premium?: number; paired?: boolean } = {}): ArmyUnit {
  const groups = clone(unit.groups);
  const g = groups[groupIdx];
  if (!g) return unit;
  const premium = opts.premium || undefined;
  const paired = opts.paired || undefined;
  const n = paired ? 2 : 1;
  const existing = g.loadout.find((i) => i.name === name && !i.replaces && i.premium === premium && i.paired === paired);
  if (existing) existing.count += n;
  else g.loadout.push({ name, count: n, ...(premium ? { premium } : {}), ...(paired ? { paired } : {}) });
  return { ...unit, groups };
}

/**
 * Takes an item away from every model in a group. A position removes that entry only (a model can
 * carry two entries of the same name, one per wargear slot); a name removes every entry of it.
 */
export function removeItem(unit: ArmyUnit, groupIdx: number, item: string | number): ArmyUnit {
  const groups = clone(unit.groups);
  const g = groups[groupIdx];
  if (!g) return unit;
  g.loadout = typeof item === 'number' ? g.loadout.filter((_, i) => i !== item) : g.loadout.filter((i) => i.name !== item);
  return { ...unit, groups };
}

/** A loadout entry by position, or the first of that name. */
function itemAt(loadout: Item[] | undefined, at: string | number): Item | undefined {
  return typeof at === 'number' ? loadout?.[at] : loadout?.find((i) => i.name === at);
}

/** Sets how many of an upgrade the unit takes; 0 removes it. */
export function setUpgrade(unit: ArmyUnit, upgradeId: string, count: number): ArmyUnit {
  const rest = unit.upgrades.filter((u) => u.upgradeId !== upgradeId);
  const n = Math.max(0, Math.round(count));
  return { ...unit, upgrades: n > 0 ? [...rest, { upgradeId, count: n }] : rest };
}

/** GM change to one characteristic of one profile; null resets it to the codex value. */
export function setStatOverride(unit: ArmyUnit, profile: string, key: keyof Stats, value: number | null): ArmyUnit {
  const all = clone(unit.statOverrides);
  const one = { ...all[profile] };
  if (value === null) delete one[key];
  else one[key] = value;
  if (Object.keys(one).length) all[profile] = one;
  else delete all[profile];
  return { ...unit, statOverrides: all };
}

/** GM change to one field of a weapon profile (key "weapon" or "weapon/profile"); null resets it. */
export function setWeaponOverride<K extends keyof WeaponProfile>(
  unit: ArmyUnit,
  key: string,
  field: K,
  value: WeaponProfile[K] | null,
): ArmyUnit {
  const all = clone(unit.weaponOverrides);
  const one: Partial<WeaponProfile> = { ...all[key] };
  if (value === null) delete one[field];
  else one[field] = value;
  if (Object.keys(one).length) all[key] = one;
  else delete all[key];
  return { ...unit, weaponOverrides: all };
}

/**
 * Adds a dedicated transport for a unit (a unit may take only 1; a second is refused). The
 * transport is a unit of its own with its own role for force organization.
 */
export function attachTransport(army: Army, ownerUid: string, transport: Datasheet): Army {
  if (army.units.some((u) => u.dedicatedTo === ownerUid)) return army;
  return { ...army, units: [...army.units, { ...newUnit(transport), dedicatedTo: ownerUid }], updatedAt: Date.now() };
}

/** Removes a unit and any dedicated transport attached to it. */
export function removeUnit(army: Army, uid: string): Army {
  return { ...army, units: army.units.filter((u) => u.uid !== uid && u.dedicatedTo !== uid), updatedAt: Date.now() };
}

/**
 * Saves an edited unit into the army, refreshing its snapshot when the codex sheet still fits it, and
 * dropping questions the edit settled.
 */
export function replaceUnit(army: Army, unit: ArmyUnit, codex: Codex): Army {
  const { sheet, missing } = resolveSheet(unit, codex);
  const next = withReviews(missing ? unit : { ...unit, sheetSnapshot: clone(sheet) }, unit.review ?? []);
  return { ...army, units: army.units.map((u) => (u.uid === unit.uid ? next : u)), updatedAt: Date.now() };
}

/** A copy of an army with new ids. */
export function duplicateArmy(army: Army): Army {
  const remap = new Map(army.units.map((u) => [u.uid, uuid()]));
  return {
    ...clone(army),
    id: uuid(),
    name: `${army.name} (copy)`,
    updatedAt: Date.now(),
    units: clone(army.units).map((u) => ({
      ...u,
      uid: remap.get(u.uid)!,
      dedicatedTo: u.dedicatedTo ? (remap.get(u.dedicatedTo) ?? null) : null,
    })),
  };
}
