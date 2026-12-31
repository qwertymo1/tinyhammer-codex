import type { z } from 'zod';
import type { Codex, Datasheet, Faction, GlossaryEntry, Mission, RawFiles, RulesSection, Stratagem, Weapon } from './types.ts';
import {
  DatasheetSchema,
  FactionSchema,
  GlossarySchema,
  MissionSchema,
  StratagemsSchema,
  UpdatesSchema,
  WeaponSchema,
  WoundChartSchema,
} from './schemas.ts';

type Rule = { pattern: RegExp; schema: z.ZodType | null };

const F = 'data\\/factions\\/[^/]+';
const RULES: Rule[] = [
  { pattern: /^data\/updates\.json$/, schema: UpdatesSchema },
  // Shared by every army.
  { pattern: /^data\/core\/weapons\.json$/, schema: WeaponSchema.array() },
  { pattern: /^data\/core\/glossary\.json$/, schema: GlossarySchema },
  { pattern: /^data\/core\/stratagems\.json$/, schema: StratagemsSchema },
  { pattern: /^data\/core\/missions\/[^/]+\.json$/, schema: MissionSchema },
  { pattern: /^data\/core\/wound-chart\.json$/, schema: WoundChartSchema },
  { pattern: /^data\/core\/rules\/[^/]+\.md$/, schema: null },
  { pattern: /^data\/core\/questions\.md$/, schema: null },
  // One folder per army: data/factions/<id>/...
  { pattern: new RegExp(`^${F}/faction\\.json$`), schema: FactionSchema },
  { pattern: new RegExp(`^${F}/units/[^/]+\\.json$`), schema: DatasheetSchema },
  { pattern: new RegExp(`^${F}/weapons\\.json$`), schema: WeaponSchema.array() },
  { pattern: new RegExp(`^${F}/glossary\\.json$`), schema: GlossarySchema },
  { pattern: new RegExp(`^${F}/stratagems\\.json$`), schema: StratagemsSchema },
  { pattern: new RegExp(`^${F}/rules/[^/]+\\.md$`), schema: null },
  { pattern: new RegExp(`^${F}/README\\.md$`), schema: null },
];

const factionFolder = (file: string) => /^data\/factions\/([^/]+)\//.exec(file)?.[1];

function formatPath(path: PropertyKey[]): string {
  let out = '';
  for (const p of path) out += typeof p === 'number' ? `[${p}]` : out ? `.${String(p)}` : String(p);
  return out || '(root)';
}

/** Checks every data file; each error reads `<file>: <field path>: <message>`. */
export function validateCodex(raw: RawFiles): { errors: string[] } {
  const errors: string[] = [];
  for (const [file, text] of Object.entries(raw)) {
    const rule = RULES.find((r) => r.pattern.test(file));
    if (!rule) {
      errors.push(`${file}: not a recognised data file (see README "Editing the rules")`);
      continue;
    }
    if (!rule.schema) continue;
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch (e) {
      errors.push(`${file}: invalid JSON: ${(e as Error).message}`);
      continue;
    }
    const result = rule.schema.safeParse(value);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const keys = 'keys' in issue && Array.isArray(issue.keys) ? ` (${issue.keys.join(', ')})` : '';
        errors.push(`${file}: ${formatPath(issue.path)}: ${issue.message}${keys}`);
      }
    } else if (rule.schema === FactionSchema) {
      const folder = factionFolder(file)!;
      const id = (result.data as Faction).id;
      if (!folder.startsWith('_') && id !== folder) errors.push(`${file}: id: must match its folder name "${folder}" (is "${id}")`);
    }
  }
  const folders = new Set(Object.keys(raw).map(factionFolder).filter((f): f is string => !!f));
  for (const f of [...folders].sort()) {
    if (!raw[`data/factions/${f}/faction.json`]) errors.push(`data/factions/${f}/faction.json: missing (every faction folder needs one)`);
  }
  return { errors };
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** One section per `## ` heading; chapter is the file's `# ` title. Text before the first `## ` becomes an intro. */
export function splitSections(file: string, md: string): RulesSection[] {
  const base = file.split('/').pop()!.replace(/\.md$/, '');
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  let chapter = base;
  const sections: RulesSection[] = [];
  let current: RulesSection | null = null;
  const intro: string[] = [];
  for (const line of lines) {
    const h1 = /^# (.+)/.exec(line);
    const h2 = /^## (.+)/.exec(line);
    if (h1 && !current) {
      chapter = h1[1].trim();
    } else if (h2) {
      const title = h2[1].trim();
      current = { id: `${base}/${slug(title)}`, chapter, title, body: '' };
      sections.push(current);
    } else if (current) {
      current.body += line + '\n';
    } else {
      intro.push(line);
    }
  }
  const introText = intro.join('\n').trim();
  if (introText) sections.unshift({ id: `${base}/intro`, chapter, title: chapter, body: introText + '\n' });
  for (const s of sections) s.chapter = chapter;
  return sections;
}

/** Factions in data/factions, skipping folders that start with `_` (templates). */
export function listFactions(raw: RawFiles): Faction[] {
  return Object.keys(raw)
    .filter((f) => /^data\/factions\/[^_/][^/]*\/faction\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(raw[f]) as Faction);
}

/**
 * Builds the Codex for one faction: the core rules plus that faction's codex. An unknown faction
 * (e.g. removed from the data) gets the core rules only, so saved armies still open from snapshots.
 * Throws with every validation error if any file is bad.
 */
export function buildCodex(raw: RawFiles, factionId = 'astartes'): Codex {
  const { errors } = validateCodex(raw);
  if (errors.length) throw new Error('Data files have errors:\n' + errors.join('\n'));
  const json = <T>(file: string, fallback: T): T => (raw[file] ? (JSON.parse(raw[file]) as T) : fallback);
  const factions = listFactions(raw);
  const faction = factions.find((f) => f.id === factionId) ?? { id: factionId, name: factionId };
  const fdir = `data/factions/${factionId}/`;
  const units: Record<string, Datasheet> = {};
  const missions: Record<string, Mission> = {};
  const coreRules: RulesSection[] = [];
  const factionRules: RulesSection[] = [];
  for (const file of Object.keys(raw).sort()) {
    if (file.startsWith(`${fdir}units/`)) {
      const u = JSON.parse(raw[file]) as Datasheet;
      units[u.id] = u;
    } else if (file.startsWith('data/core/missions/')) {
      const m = JSON.parse(raw[file]) as Mission;
      missions[m.id] = m;
    } else if (file.startsWith('data/core/rules/')) {
      coreRules.push(...splitSections(file, raw[file]));
    } else if (file.startsWith(`${fdir}rules/`)) {
      factionRules.push(...splitSections(file, raw[file]));
    }
  }
  return {
    faction,
    factions,
    units,
    missions,
    rules: [...coreRules, ...factionRules],
    weapons: [...json<Weapon[]>('data/core/weapons.json', []), ...json<Weapon[]>(`${fdir}weapons.json`, [])],
    glossary: [...json<GlossaryEntry[]>('data/core/glossary.json', []), ...json<GlossaryEntry[]>(`${fdir}glossary.json`, [])],
    stratagems: [...json<Stratagem[]>('data/core/stratagems.json', []), ...json<Stratagem[]>(`${fdir}stratagems.json`, [])],
    woundChart: json<(number | null)[][]>('data/core/wound-chart.json', []),
    questions: raw['data/core/questions.md'] ?? '',
  };
}
