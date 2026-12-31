import { z } from 'zod';

const num = z.number();
const str = z.string();

export const StatsShape = {
  m: num,
  adv: num,
  sr: num,
  cr: num,
  sv: num,
  a: num,
  s: num,
  t: num,
  w: num,
  ld: num,
  cmd: num,
  int: num,
};

export const RoleSchema = z.enum(['HQ', 'CMD', 'BTL', 'SPC', 'ADV']);

export const ModelProfileSchema = z
  .object({ name: str, min: num, max: num, pts: num, base: str.optional(), variantOf: str.optional(), ...StatsShape })
  .strict();

export const ItemSchema = z.object({ name: str, count: num }).strict();

export const UpgradeSchema = z
  .object({
    id: str,
    name: str,
    text: str,
    cost: num,
    per: z.enum(['model', 'unit']),
    appliesTo: z.array(str).optional(),
    mastery: num.optional(),
  })
  .strict();

export const DatasheetSchema = z
  .object({
    id: str,
    name: str,
    role: RoleSchema,
    os: num,
    limit: num.optional(),
    models: z.array(ModelProfileSchema).min(1),
    composition: str,
    equipment: z.record(str, z.array(ItemSchema)),
    options: z.array(z.object({ text: str, appliesTo: z.array(str).optional(), costNote: str.optional() }).strict()),
    upgrades: z.array(UpgradeSchema),
    abilities: z.array(z.object({ name: str, text: str, appliesTo: z.array(str).optional() }).strict()),
    keywords: z.array(str),
    factionKeywords: z.array(str),
    lists: z.record(str, z.array(str)),
    dedicatedTransports: z.array(str).optional(),
    dedicatedTransportMaxModels: z.number().int().positive().optional(),
    unclear: z.array(str).optional(),
  })
  .strict();

export const WeaponProfileSchema = z
  .object({
    name: str,
    range: str,
    attacks: str,
    type: z.enum(['Melee', 'Pistol', 'Grenade', 'Rifle', 'Heavy', 'Ordnance']),
    hit: num,
    ap: num,
    s: str,
    d: str,
    abilities: z.array(str),
  })
  .strict();

export const WeaponSchema = z
  .object({
    id: str,
    name: str,
    aliases: z.array(str).optional(),
    cost: num.nullable(),
    tlCost: num.nullable().optional(),
    note: str.optional(),
    profiles: z.array(WeaponProfileSchema).min(1),
  })
  .strict();

export const GlossarySchema = z.array(
  z
    .object({
      id: str,
      name: str,
      kind: z.enum(['weapon-rule', 'usr', 'weapon-type', 'unit-type', 'term']),
      text: str,
      match: z.array(str).min(1),
    })
    .strict(),
);

export const StratagemsSchema = z.array(
  z.object({ id: str, name: str, cost: num, who: str, when: str, what: str, limit: str }).strict(),
);

export const MissionSchema = z
  .object({
    id: str,
    name: str,
    summary: str,
    scoring: z.array(
      z
        .object({
          id: str,
          label: str,
          kind: z.enum(['fixed', 'turnMinus1', 'dice']),
          value: num.optional(),
          dice: str.optional(),
          zeroOnTurn1: z.boolean().optional(),
          endOfGame: z.boolean().optional(),
        })
        .strict(),
    ),
  })
  .strict();

export const WoundChartSchema = z.array(z.array(num.nullable()).length(20)).length(20);

export const UpdatesSchema = z
  .array(
    z
      .strictObject({
        id: str.min(1),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'write the date as 2026-12-31'),
        title: str.min(1),
        rules: z
          .array(z.strictObject({ name: str, unit: str.optional(), weapon: str.optional(), changes: z.array(str).min(1) }))
          .optional(),
        app: z.array(str).optional(),
      })
      .refine((e) => e.rules?.length || e.app?.length, 'needs at least one line under rules or app'),
  )
  .min(1);

export const FactionSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/, 'use lower-case letters, digits and dashes'),
  name: z.string().min(1),
});
