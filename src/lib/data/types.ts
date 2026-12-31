export type Role = 'HQ' | 'CMD' | 'BTL' | 'SPC' | 'ADV';

/** sr/cr/sv are D10 target numbers (4 means 4+). a is the attack modifier (+1 -> 1). m/adv in inches. */
export interface Stats {
  m: number;
  adv: number;
  sr: number;
  cr: number;
  sv: number;
  a: number;
  s: number;
  t: number;
  w: number;
  ld: number;
  cmd: number;
  int: number;
}

export const STAT_KEYS: (keyof Stats)[] = ['m', 'adv', 'sr', 'cr', 'sv', 'a', 's', 't', 'w', 'ld', 'cmd', 'int'];

export interface ModelProfile extends Stats {
  name: string;
  min: number;
  max: number;
  pts: number;
  base?: string;
  variantOf?: string;
}

export interface Item {
  name: string;
  count: number;
  /** How many of `count` were taken through an option marked x2 on the datasheet (they cost double). */
  doubled?: number;
  /** The model's original item this one was swapped in for (its wargear slot). */
  replaces?: string;
  /** Points added to each one, taken through a datasheet option with a premium ("15/ea") (GM: item cost + premium). */
  premium?: number;
  /** Taken as a paired set from a sponsons list (Armory): `count` counts weapons, a premium is charged per pair. */
  paired?: boolean;
}

export interface Upgrade {
  id: string;
  name: string;
  text: string;
  cost: number;
  per: 'model' | 'unit';
  appliesTo?: string[];
  mastery?: number;
}

export interface Ability {
  name: string;
  text: string;
  appliesTo?: string[];
}

export interface OptionLine {
  text: string;
  appliesTo?: string[];
  costNote?: string;
}

export interface Datasheet {
  id: string;
  name: string;
  role: Role;
  os: number;
  limit?: number;
  models: ModelProfile[];
  composition: string;
  equipment: Record<string, Item[]>;
  options: OptionLine[];
  upgrades: Upgrade[];
  abilities: Ability[];
  keywords: string[];
  factionKeywords: string[];
  lists: Record<string, string[]>;
  dedicatedTransports?: string[];
  /** Only a unit of at most this many models may take a dedicated transport ("If this unit only includes 1 model"). */
  dedicatedTransportMaxModels?: number;
  unclear?: string[];
}

export type WeaponType = 'Melee' | 'Pistol' | 'Grenade' | 'Rifle' | 'Heavy' | 'Ordnance';

export interface WeaponProfile {
  name: string;
  range: string;
  attacks: string;
  type: WeaponType;
  hit: number;
  ap: number;
  s: string;
  d: string;
  abilities: string[];
}

/** A weapon has one profile, or several when the sheet says "choose one of the profiles below". */
export interface Weapon {
  id: string;
  name: string;
  aliases?: string[];
  cost: number | null;
  tlCost?: number | null;
  note?: string;
  profiles: WeaponProfile[];
}

export interface GlossaryEntry {
  id: string;
  name: string;
  kind: 'weapon-rule' | 'usr' | 'weapon-type' | 'unit-type' | 'term';
  text: string;
  match: string[];
}

export interface Stratagem {
  id: string;
  name: string;
  cost: number;
  who: string;
  when: string;
  what: string;
  limit: string;
}

export interface ScoringButton {
  id: string;
  label: string;
  kind: 'fixed' | 'turnMinus1' | 'dice';
  value?: number;
  dice?: string;
  zeroOnTurn1?: boolean;
  endOfGame?: boolean;
}

export interface Mission {
  id: string;
  name: string;
  summary: string;
  scoring: ScoringButton[];
}

export interface RulesSection {
  id: string;
  chapter: string;
  title: string;
  body: string;
}

/** One published update, for the What changed screen and the update log (data/updates.json, newest first). */
export interface UpdateEntry {
  id: string;
  date: string;
  title: string;
  /** `unit` (datasheet id) or `weapon` (name) links a change to the armies it touches. */
  rules?: { name: string; unit?: string; weapon?: string; changes: string[] }[];
  app?: string[];
}

export interface Faction {
  id: string;
  name: string;
}

/** Everything one army can use: the core rules plus that faction's own codex. */
export interface Codex {
  faction: Faction;
  /** Every faction in data/factions (for switchers). */
  factions: Faction[];
  units: Record<string, Datasheet>;
  weapons: Weapon[];
  glossary: GlossaryEntry[];
  stratagems: Stratagem[];
  missions: Record<string, Mission>;
  woundChart: (number | null)[][];
  rules: RulesSection[];
  questions: string;
}

/** Raw text of every data file, keyed by repo-relative path like `data/units/x.json`. */
export type RawFiles = Record<string, string>;
