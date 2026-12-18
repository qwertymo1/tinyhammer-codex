import type { z } from 'zod';
import type { Codex, Datasheet, GlossaryEntry, Mission, RawFiles, RulesSection, Stratagem, Weapon } from './types.ts';
import {
  DatasheetSchema,
  GlossarySchema,
  MissionSchema,
  StratagemsSchema,
  WeaponSchema,
  WoundChartSchema,
} from './schemas.ts';

type Rule = { pattern: RegExp; schema: z.ZodType | null };

const RULES: Rule[] = [
  { pattern: /^data\/units\/[^/]+\.json$/, schema: DatasheetSchema },
  { pattern: /^data\/weapons\.json$/, schema: WeaponSchema.array() },
  { pattern: /^data\/glossary\.json$/, schema: GlossarySchema },
  { pattern: /^data\/stratagems\.json$/, schema: StratagemsSchema },
  { pattern: /^data\/missions\/[^/]+\.json$/, schema: MissionSchema },
  { pattern: /^data\/wound-chart\.json$/, schema: WoundChartSchema },
  { pattern: /^data\/rules\/[^/]+\.md$/, schema: null },
  { pattern: /^data\/questions\.md$/, schema: null },
];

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
    }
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

/** Builds the Codex from raw files. Throws with every validation error if any file is bad. */
export function buildCodex(raw: RawFiles): Codex {
  const { errors } = validateCodex(raw);
  if (errors.length) throw new Error('Data files have errors:\n' + errors.join('\n'));
  const json = <T>(file: string, fallback: T): T => (raw[file] ? (JSON.parse(raw[file]) as T) : fallback);
  const units: Record<string, Datasheet> = {};
  const missions: Record<string, Mission> = {};
  const rules: RulesSection[] = [];
  for (const file of Object.keys(raw).sort()) {
    if (/^data\/units\//.test(file)) {
      const u = JSON.parse(raw[file]) as Datasheet;
      units[u.id] = u;
    } else if (/^data\/missions\//.test(file)) {
      const m = JSON.parse(raw[file]) as Mission;
      missions[m.id] = m;
    } else if (/^data\/rules\//.test(file)) {
      rules.push(...splitSections(file, raw[file]));
    }
  }
  return {
    units,
    missions,
    rules,
    weapons: json<Weapon[]>('data/weapons.json', []),
    glossary: json<GlossaryEntry[]>('data/glossary.json', []),
    stratagems: json<Stratagem[]>('data/stratagems.json', []),
    woundChart: json<(number | null)[][]>('data/wound-chart.json', []),
    questions: raw['data/questions.md'] ?? '',
  };
}
