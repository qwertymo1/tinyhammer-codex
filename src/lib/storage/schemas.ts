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
  groups: z.array(z.object({ profile: z.string(), count: z.number(), loadout: z.array(ItemSchema) })),
  upgrades: z.array(z.object({ upgradeId: z.string(), count: z.number() })),
  statOverrides: z.record(z.string(), z.object(StatsShape).partial()),
  weaponOverrides: z.record(z.string(), WeaponProfileSchema.partial()),
  pointsOverride: z.number().nullable(),
  dedicatedTo: z.string().nullable(),
});

export const ArmySchema = z.object({
  schema: z.literal(1),
  id: z.string(),
  name: z.string(),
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

export const GameSchema = z.object({
  schema: z.literal(1),
  id: z.string(),
  army: ArmySchema,
  missionId: z.string().nullable(),
  turn: z.number(),
  phase: z.enum(['priority', 'leader', 'movement', 'charge', 'command', 'shooting', 'combat', 'reinforcement', 'resolution']),
  sp: z.number(),
  spSpent: z.number(),
  warp: z.number(),
  vp: z.number(),
  vpLog: z.array(z.object({ turn: z.number(), label: z.string(), pts: z.number() })),
  units: z.record(z.string(), UnitStateSchema),
});

export const parseArmies = (raw: unknown): Army[] | null => {
  const r = z.array(ArmySchema).safeParse(raw);
  return r.success ? (r.data as Army[]) : null;
};

export const parseGames = (raw: unknown): GameState[] | null => {
  const r = z.array(GameSchema).safeParse(raw);
  return r.success ? (r.data as GameState[]) : null;
};
