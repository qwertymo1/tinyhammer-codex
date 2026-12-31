import { z } from 'zod';
import { DatasheetSchema, ItemSchema, StatsShape, WeaponProfileSchema } from '../data/schemas';
import type { Army } from '../domain/army';
import type { GameState } from '../domain/battle';

/** Saved snapshots may come from an older or newer data format: require the essentials, default the rest. */
const SnapshotSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    role: DatasheetSchema.shape.role,
    os: z.number(),
    models: DatasheetSchema.shape.models,
  })
  .loose()
  .transform((s) => ({
    composition: '',
    equipment: {},
    options: [],
    upgrades: [],
    abilities: [],
    keywords: [],
    factionKeywords: [],
    lists: {},
    ...s,
  }));

const ArmyUnitSchema = z.object({
  uid: z.string(),
  sheetId: z.string(),
  sheetSnapshot: SnapshotSchema,
  label: z.string().optional(),
  groups: z.array(z.object({ profile: z.string(), count: z.number(), loadout: z.array(ItemSchema.extend({ doubled: z.number().optional(), replaces: z.string().optional(), premium: z.number().optional(), paired: z.boolean().optional() })) })),
  upgrades: z.array(z.object({ upgradeId: z.string(), count: z.number() })),
  statOverrides: z.record(z.string(), z.object(StatsShape).partial()),
  weaponOverrides: z.record(z.string(), WeaponProfileSchema.partial()),
  pointsOverride: z.number().nullable(),
  dedicatedTo: z.string().nullable(),
  // Questions are worked out by the app: ones from another version that do not fit are dropped.
  review: z
    .array(
      z
        .object({
          id: z.string(),
          kind: z.enum(['item', 'profile', 'count', 'upgrade', 'stat', 'points', 'transport']),
          text: z.string(),
          choices: z.array(z.object({ label: z.string(), action: z.object({ do: z.string() }).loose() })),
        })
        .loose(),
    )
    .optional()
    .catch(undefined),
});

export const ArmySchema = z.object({
  schema: z.literal(1),
  id: z.string(),
  name: z.string(),
  // Armies saved before faction codexes existed are Astartes.
  faction: z.string().default('astartes'),
  chapterTactics: z.array(z.string()),
  units: z.array(ArmyUnitSchema),
  updatedAt: z.number(),
});

const UnitStateSchema = z.object({
  priority: z.number().nullable(),
  wounds: z.array(z.number()),
  rattled: z.number(),
  broken: z.number(),
  shattered: z.boolean(),
  suppressionTokens: z.number(),
  suppressed: z.number(),
  advanced: z.boolean(),
  engaged: z.boolean(),
  regrouping: z.boolean(),
  reserve: z.boolean(),
  embarked: z.boolean(),
  destroyed: z.boolean(),
});

const ProgressShape = {
  sp: z.number(),
  spSpent: z.number(),
  warp: z.number(),
  vp: z.number(),
  vpLog: z.array(z.object({ turn: z.number(), label: z.string(), pts: z.number() })),
};

export const GameSchema = z.object({
  schema: z.literal(1),
  id: z.string(),
  army: ArmySchema,
  missionId: z.string().nullable(),
  turn: z.number(),
  ...ProgressShape,
  units: z.record(z.string(), UnitStateSchema),
  // Games saved before Undo existed have no history.
  history: z
    .array(z.object({ label: z.string(), before: z.object({ turn: z.number(), ...ProgressShape }).partial(), units: z.record(z.string(), UnitStateSchema) }))
    .default([]),
});

/** Keeps every item that passes the schema; the rest are returned as rejected, with a note for the user. */
function readList<T>(schema: z.ZodType, noun: [string, string]) {
  return (raw: unknown): { value: T[]; rejected: unknown[]; note?: string } | null => {
    if (!Array.isArray(raw)) return null;
    const value: T[] = [];
    const rejected: unknown[] = [];
    for (const item of raw) {
      const r = schema.safeParse(item);
      if (r.success) value.push(r.data as T);
      else rejected.push(item);
    }
    const n = rejected.length;
    return n
      ? { value, rejected, note: `${n} saved ${n === 1 ? noun[0] : noun[1]} could not be read and ${n === 1 ? 'was' : 'were'} set aside.` }
      : { value, rejected };
  };
}

export const readArmies = readList<Army>(ArmySchema, ['army', 'armies']);
export const readGames = readList<GameState>(GameSchema, ['game', 'games']);

export const parseArmies = (raw: unknown): Army[] | null => {
  const r = z.array(ArmySchema).safeParse(raw);
  return r.success ? (r.data as Army[]) : null;
};

export const parseGames = (raw: unknown): GameState[] | null => {
  const r = z.array(GameSchema).safeParse(raw);
  return r.success ? (r.data as GameState[]) : null;
};
