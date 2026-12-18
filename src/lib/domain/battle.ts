import type { Codex, ScoringButton, Stats } from '../data/types';
import { scoreButton } from './rules';
import { resolveSheet, uuid, type Army, type ArmyUnit } from './army';
import { PHASES, phaseById, type PhaseId } from './phases';

export interface UnitState {
  priority: number | null;
  /** Wounds left per model, in group order. */
  wounds: number[];
  rattled: number;
  broken: number;
  shattered: boolean;
  suppressionTokens: number;
  suppressed: number;
  advanced: boolean;
  engaged: boolean;
  regrouping: boolean;
  reserve: boolean;
  embarked: boolean;
  destroyed: boolean;
}

export interface GameState {
  schema: 1;
  id: string;
  army: Army;
  missionId: string | null;
  turn: number;
  phase: PhaseId;
  sp: number;
  spSpent: number;
  warp: number;
  vp: number;
  vpLog: { turn: number; label: string; pts: number }[];
  units: Record<string, UnitState>;
}

export type Counter = 'rattled' | 'broken' | 'suppressionTokens' | 'suppressed';
export type Flag = 'advanced' | 'engaged' | 'regrouping' | 'reserve' | 'embarked' | 'destroyed';

export const ATSKNF = 'And They Shall Know No Fear';

/** Profile stats with the GM's overrides applied. */
export function baseStats(unit: ArmyUnit, profile: string, codex: Codex): Stats {
  const { sheet } = resolveSheet(unit, codex);
  const p = sheet.models.find((m) => m.name === profile) ?? sheet.models[0];
  const { m, adv, sr, cr, sv, a, s, t, w, ld, cmd, int } = p;
  return { m, adv, sr, cr, sv, a, s, t, w, ld, cmd, int, ...unit.statOverrides[profile] };
}

const brokenPenalty = (st: UnitState) => st.broken + (st.shattered ? 1 : 0);

/** Stats after Broken (+1 SR/CR per marker, +1 more once Shattered) and Suppressed (-1 M, +1 SR/CR per marker). */
export function effectiveStats(unit: ArmyUnit, profile: string, st: UnitState, codex: Codex): Stats {
  const b = baseStats(unit, profile, codex);
  const pen = brokenPenalty(st);
  return { ...b, m: Math.max(0, b.m - st.suppressed), sr: b.sr + pen + st.suppressed, cr: b.cr + pen + st.suppressed };
}

export function effectiveOS(unit: ArmyUnit, st: UnitState, codex: Codex): number {
  return Math.max(0, resolveSheet(unit, codex).sheet.os - brokenPenalty(st));
}

/** Profile name of each model, in the same order as UnitState.wounds. */
export function modelProfiles(unit: ArmyUnit): string[] {
  return unit.groups.flatMap((g) => Array<string>(g.count).fill(g.profile));
}

function aliveProfiles(unit: ArmyUnit, st: UnitState): string[] {
  const all = modelProfiles(unit);
  const alive = all.filter((_, i) => (st.wounds[i] ?? 1) > 0);
  return alive.length ? alive : all;
}

function highest(unit: ArmyUnit, st: UnitState, stat: keyof Stats, codex: Codex): number {
  return Math.max(...aliveProfiles(unit, st).map((p) => baseStats(unit, p, codex)[stat]));
}

/** Activation order value for a phase: highest stat among living models + Priority. */
export function orderValue(unit: ArmyUnit, st: UnitState, phase: PhaseId, codex: Codex): number | null {
  const stat = phaseById(phase).stat;
  if (st.priority === null || stat === null) return null;
  return highest(unit, st, stat, codex) + st.priority;
}

export function newGame(army: Army, codex: Codex, missionId: string | null): GameState {
  const copy = structuredClone(army);
  const units: Record<string, UnitState> = {};
  for (const u of copy.units) {
    units[u.uid] = {
      priority: null,
      wounds: modelProfiles(u).map((p) => baseStats(u, p, codex).w),
      rattled: 0,
      broken: 0,
      shattered: false,
      suppressionTokens: 0,
      suppressed: 0,
      advanced: false,
      engaged: false,
      regrouping: false,
      reserve: false,
      embarked: false,
      destroyed: false,
    };
  }
  return { schema: 1, id: uuid(), army: copy, missionId, turn: 1, phase: 'priority', sp: 0, spSpent: 0, warp: 0, vp: 0, vpLog: [], units };
}

const unitByUid = (g: GameState, uid: string) => g.army.units.find((u) => u.uid === uid);
const withUnit = (g: GameState, uid: string, st: UnitState): GameState => ({ ...g, units: { ...g.units, [uid]: st } });

export function adjust(g: GameState, uid: string, field: Counter, delta: number, codex: Codex): GameState {
  const st = g.units[uid];
  const unit = unitByUid(g, uid);
  if (!st || !unit) return g;
  const next = { ...st, [field]: Math.max(0, st[field] + delta) };
  if (field === 'broken' && next.broken >= highest(unit, st, 'ld', codex)) next.shattered = true;
  return withUnit(g, uid, next);
}

export function setWound(g: GameState, uid: string, modelIdx: number, value: number, codex: Codex): GameState {
  const st = g.units[uid];
  const unit = unitByUid(g, uid);
  const profile = unit && modelProfiles(unit)[modelIdx];
  if (!st || !unit || !profile) return g;
  const wounds = [...st.wounds];
  wounds[modelIdx] = Math.min(baseStats(unit, profile, codex).w, Math.max(0, Math.round(value)));
  return withUnit(g, uid, { ...st, wounds, destroyed: wounds.every((w) => w === 0) });
}

export function toggle(g: GameState, uid: string, flag: Flag): GameState {
  const st = g.units[uid];
  return st ? withUnit(g, uid, { ...st, [flag]: !st[flag] }) : g;
}

/** Psyker Mastery Level: 0 for non-psykers, else the highest bought level (minimum 1). */
export function mastery(unit: ArmyUnit, codex: Codex): number {
  const { sheet } = resolveSheet(unit, codex);
  if (!sheet.keywords.includes('Psyker')) return 0;
  const bought = unit.upgrades
    .filter((u) => u.count > 0)
    .map((u) => sheet.upgrades.find((x) => x.id === u.upgradeId)?.mastery ?? 0);
  return Math.max(1, ...bought);
}

/** End-of-turn clean-up: Suppressed -1 (all if regrouped), regrouped units clear Broken, ATSKNF removes one more of each. */
export function applyResolution(g: GameState, codex: Codex): { game: GameState; notes: string[] } {
  const notes: string[] = [];
  const units = { ...g.units };
  for (const unit of g.army.units) {
    const st = units[unit.uid];
    if (!st || st.destroyed) continue;
    const name = unit.label || resolveSheet(unit, codex).sheet.name;
    const next = { ...st };
    if (st.regrouping) {
      next.broken = 0;
      next.suppressed = 0;
    } else {
      next.suppressed = Math.max(0, next.suppressed - 1);
    }
    if (resolveSheet(unit, codex).sheet.abilities.some((a) => a.name === ATSKNF)) {
      next.broken = Math.max(0, next.broken - 1);
      next.suppressed = Math.max(0, next.suppressed - 1);
    }
    const parts: string[] = [];
    if (next.broken !== st.broken) parts.push(`Broken ${st.broken}→${next.broken}`);
    if (next.suppressed !== st.suppressed) parts.push(`Suppressed ${st.suppressed}→${next.suppressed}`);
    if (parts.length) notes.push(`${name}: ${parts.join(', ')}`);
    units[unit.uid] = next;
  }
  return { game: { ...g, units }, notes };
}

export function advancePhase(g: GameState, codex: Codex): { game: GameState; notes: string[] } {
  const idx = PHASES.findIndex((p) => p.id === g.phase);
  if (g.phase === 'resolution') {
    const { game, notes } = applyResolution(g, codex);
    const units: Record<string, UnitState> = {};
    for (const [uid, st] of Object.entries(game.units)) units[uid] = { ...st, priority: null, advanced: false, regrouping: false };
    return { game: { ...game, units, turn: g.turn + 1, phase: 'priority' }, notes: [...notes, `Turn ${g.turn + 1} begins.`] };
  }
  const next = PHASES[idx + 1].id;
  if (next === 'leader') {
    const warp = g.army.units
      .filter((u) => !g.units[u.uid]?.destroyed)
      .reduce((s, u) => s + mastery(u, codex), 0);
    const notes = ['+1 Stratagem Point.'];
    if (warp) notes.push(`+${warp} Warp Charge${warp === 1 ? '' : 's'}.`);
    return { game: { ...g, phase: next, sp: g.sp + 1, warp: g.warp + warp }, notes };
  }
  return { game: { ...g, phase: next }, notes: [] };
}

/** A unit's Priority die result (1-10), or null to clear it. */
export function setPriority(g: GameState, uid: string, value: number | null): GameState {
  const st = g.units[uid];
  if (!st) return g;
  return withUnit(g, uid, { ...st, priority: value === null ? null : Math.min(10, Math.max(1, Math.round(value))) });
}

/** Plus gains a Stratagem Point; minus spends one (counted in spSpent). Never below 0. */
export function adjustSp(g: GameState, delta: number): GameState {
  if (delta < 0) return g.sp > 0 ? { ...g, sp: g.sp - 1, spSpent: g.spSpent + 1 } : g;
  return { ...g, sp: g.sp + delta };
}

export function adjustWarp(g: GameState, delta: number): GameState {
  return { ...g, warp: Math.max(0, g.warp + delta) };
}

/** Scores one press of a mission button (dice kinds take the rolled value) into the VP total and log. */
export function score(g: GameState, btn: ScoringButton, dice?: number): GameState {
  const pts = scoreButton(btn, g.turn, dice);
  return { ...g, vp: g.vp + pts, vpLog: [...g.vpLog, { turn: g.turn, label: btn.label, pts }] };
}

export function undoScore(g: GameState): GameState {
  const last = g.vpLog.at(-1);
  return last ? { ...g, vp: g.vp - last.pts, vpLog: g.vpLog.slice(0, -1) } : g;
}

/**
 * Units in activation order for the current phase: by stat + Priority in the phase's direction,
 * then living units without a Priority, then destroyed units. Phases without a stat keep army order.
 */
export function battleOrder(g: GameState, codex: Codex): { uid: string; order: number | null }[] {
  const phase = phaseById(g.phase);
  const rows = g.army.units
    .filter((u) => g.units[u.uid])
    .map((u, i) => ({ uid: u.uid, i, st: g.units[u.uid], order: orderValue(u, g.units[u.uid], g.phase, codex) }));
  const dir = phase.order === 'desc' ? -1 : 1;
  const rank = (r: (typeof rows)[number]) => (r.st.destroyed ? 2 : r.order === null ? 1 : 0);
  rows.sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? dir * (a.order! - b.order!) : 0) || a.i - b.i);
  return rows.map(({ uid, order }) => ({ uid, order }));
}
