import type { Codex, Datasheet, Role } from '../data/types';
import { resolveSheet, type Army } from './army';
import { unitPoints } from './points';

export interface FoWarning {
  rule:
    | 'special-vs-battleline'
    | 'advanced-vs-battleline'
    | 'hq-ratio'
    | 'command-ratio'
    | 'command-points'
    | 'duplicates'
    | 'limit'
    | 'chapter-tactics'
    | 'transports';
  message: string;
}

export const ROLE_NAMES: Record<Role, string> = {
  HQ: 'HQ',
  CMD: 'Command',
  BTL: 'Battleline',
  SPC: 'Special',
  ADV: 'Advanced',
};

const CHAPTER_TACTICS_EXCLUDED = 'land-raider';

/** Role after Chapter Tactics (Special -> Battleline, Advanced -> Special; never the Land Raider). */
export function effectiveRole(sheet: Datasheet, army: Army): Role {
  if (sheet.id === CHAPTER_TACTICS_EXCLUDED || !army.chapterTactics.includes(sheet.id)) return sheet.role;
  if (sheet.role === 'SPC') return 'BTL';
  if (sheet.role === 'ADV') return 'SPC';
  return sheet.role;
}

/**
 * Units per role for force organisation. A dedicated transport is its own unit with its own role
 * (a Rhino is Battleline, a Razorback Special), never the role of the unit that bought it (GM
 * ruling; only deployment counts a unit and its dedicated transport as one).
 */
export function roleCounts(army: Army, codex: Codex): Record<Role, number> {
  const n: Record<Role, number> = { HQ: 0, CMD: 0, BTL: 0, SPC: 0, ADV: 0 };
  for (const u of army.units) n[effectiveRole(resolveSheet(u, codex).sheet, army)]++;
  return n;
}

/** v2 4.1 Army Force Organization List, as warnings. Dedicated transports count as units (see roleCounts). */
export function checkForceOrg(army: Army, codex: Codex): FoWarning[] {
  const out: FoWarning[] = [];
  const counted = army.units.map((u) => ({ u, sheet: resolveSheet(u, codex).sheet }));
  const n = roleCounts(army, codex);
  const total = counted.length;

  if (n.SPC > n.BTL)
    out.push({ rule: 'special-vs-battleline', message: `Special units (${n.SPC}) outnumber Battleline units (${n.BTL}).` });
  if (n.ADV > 0 && n.ADV >= n.BTL)
    out.push({ rule: 'advanced-vs-battleline', message: `Advanced units (${n.ADV}) must be fewer than Battleline units (${n.BTL}).` });
  if (n.HQ > 0 && total - n.HQ < 2 * n.HQ)
    out.push({ rule: 'hq-ratio', message: `Each HQ needs 2 other units: ${n.HQ} HQ, ${total - n.HQ} other.` });
  if (n.CMD > 0 && total - n.CMD < 2 * n.CMD)
    out.push({ rule: 'command-ratio', message: `Each Command unit needs 2 other units: ${n.CMD} Command, ${total - n.CMD} other.` });

  const pts = army.units.reduce((s, u) => s + unitPoints(u, codex).total, 0);
  const cmdPts = counted
    .filter(({ sheet }) => effectiveRole(sheet, army) === 'CMD')
    .reduce((s, { u }) => s + unitPoints(u, codex).total, 0);
  if (pts > 0 && cmdPts / pts > 0.25)
    out.push({
      rule: 'command-points',
      message: `Command units are ${Math.round((cmdPts / pts) * 100)}% of points (${cmdPts} of ${pts}); the maximum is 25%.`,
    });

  const bySheet = new Map<string, { sheet: Datasheet; count: number }>();
  for (const { sheet } of counted) {
    const e = bySheet.get(sheet.id) ?? { sheet, count: 0 };
    e.count++;
    bySheet.set(sheet.id, e);
  }
  for (const { sheet, count } of bySheet.values()) {
    const cap = effectiveRole(sheet, army) === 'BTL' ? 6 : 3;
    if (count > cap) out.push({ rule: 'duplicates', message: `${sheet.name} is taken ${count} times; the maximum is ${cap}.` });
    if (sheet.limit !== undefined && count > sheet.limit)
      out.push({ rule: 'limit', message: `${sheet.name} is limited to ${sheet.limit} per army (taken ${count}).` });
  }

  for (const { u, sheet } of counted) {
    const carried = army.units.filter((t) => t.dedicatedTo === u.uid).length;
    if (carried > 1)
      out.push({ rule: 'transports', message: `${sheet.name} has ${carried} dedicated transports; a unit may take only 1.` });
    const models = u.groups.reduce((s, g) => s + g.count, 0);
    const max = sheet.dedicatedTransportMaxModels;
    if (carried > 0 && max !== undefined && models > max)
      out.push({ rule: 'transports', message: `${sheet.name} has ${models} models; only a unit of ${max} may take a Dedicated Transport.` });
  }

  if (army.chapterTactics.length > 3)
    out.push({ rule: 'chapter-tactics', message: `Chapter Tactics may improve up to 3 datasheets (${army.chapterTactics.length} chosen).` });
  if (army.chapterTactics.includes(CHAPTER_TACTICS_EXCLUDED))
    out.push({ rule: 'chapter-tactics', message: 'Land Raiders may not be chosen for Chapter Tactics.' });
  return out;
}
