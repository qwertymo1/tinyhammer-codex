import type { Codex, ScoringButton, Stats } from '../data/types';
import { scoreButton } from './rules';
import { resolveSheet, uuid, type Army, type ArmyUnit } from './army';
import { phaseById, type PhaseId } from './phases';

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

/** What Undo puts back: the parts of the game one action changed, as they were before it. */
export interface UndoStep {
  label: string;
  before: Partial<Pick<GameState, 'turn' | 'sp' | 'spSpent' | 'warp' | 'vp' | 'vpLog'>>;
  units: Record<string, UnitState>;
}

export interface GameState {
  schema: 1;
  id: string;
  army: Army;
  missionId: string | null;
  turn: number;
  sp: number;
  spSpent: number;
  warp: number;
  vp: number;
  vpLog: { turn: number; label: string; pts: number }[];
  units: Record<string, UnitState>;
  /** Oldest first; saved with the game so Undo survives closing the app. */
  history: UndoStep[];
}

export type Counter = 'rattled' | 'broken' | 'suppressionTokens' | 'suppressed';
export type Flag = 'advanced' | 'engaged' | 'regrouping' | 'reserve' | 'embarked' | 'destroyed' | 'shattered';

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
  const game: GameState = { schema: 1, id: uuid(), army: copy, missionId, turn: 1, sp: 0, spSpent: 0, warp: 0, vp: 0, vpLog: [], units, history: [] };
  return leaderGains(game, codex).game;
}

const HISTORY = 50;
const TRACKED = ['turn', 'sp', 'spSpent', 'warp', 'vp', 'vpLog'] as const;
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** `next` with one more undo step back to `prev`. An action that changed nothing adds no step. */
export function record(prev: GameState, next: GameState, label: string): GameState {
  const before = Object.fromEntries(TRACKED.filter((k) => !same(prev[k], next[k])).map((k) => [k, prev[k]]));
  const units = Object.fromEntries(Object.entries(prev.units).filter(([uid, st]) => !same(st, next.units[uid])));
  if (!Object.keys(before).length && !Object.keys(units).length) return next;
  return { ...next, history: [...prev.history, { label, before, units }].slice(-HISTORY) };
}

/** The game before its last recorded action, with that action's label; null when there is none. */
export function undoLast(g: GameState): { game: GameState; label: string } | null {
  const step = g.history.at(-1);
  if (!step) return null;
  return { game: { ...g, ...step.before, units: { ...g.units, ...step.units }, history: g.history.slice(0, -1) }, label: step.label };
}

const unitByUid = (g: GameState, uid: string) => g.army.units.find((u) => u.uid === uid);
const withUnit = (g: GameState, uid: string, st: UnitState): GameState => ({ ...g, units: { ...g.units, [uid]: st } });

export function adjust(g: GameState, uid: string, field: Counter, delta: number, codex: Codex): GameState {
  const st = g.units[uid];
  const unit = unitByUid(g, uid);
  if (!st || !unit) return g;
  const next = { ...st, [field]: Math.max(0, st[field] + delta) };
  if (field === 'broken' && delta > 0 && next.broken >= highest(unit, st, 'ld', codex)) next.shattered = true;
  return withUnit(g, uid, next);
}

export function setWound(g: GameState, uid: string, modelIdx: number, value: number, codex: Codex): GameState {
  const st = g.units[uid];
  const unit = unitByUid(g, uid);
  const profile = unit && modelProfiles(unit)[modelIdx];
  if (!st || !unit || !profile) return g;
  const wounds = [...st.wounds];
  wounds[modelIdx] = Math.min(baseStats(unit, profile, codex).w, Math.max(0, Math.round(value)));
  const next = { ...st, wounds, destroyed: wounds.every((w) => w === 0) };
  // Losing the model with the best Ld can bring the unit's Ld down to its Broken markers.
  const casualty = st.wounds[modelIdx] > 0 && wounds[modelIdx] === 0 && !next.destroyed;
  if (casualty && st.broken > 0 && st.broken >= highest(unit, next, 'ld', codex)) next.shattered = true;
  return withUnit(g, uid, next);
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
    const name = nameOf(unit, codex);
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

/** The Leader Phase income: 1 Stratagem Point, and 1 Warp Charge per Mastery Level of each psyker on the table. */
function leaderGains(g: GameState, codex: Codex): { game: GameState; notes: string[] } {
  const onTable = (u: ArmyUnit) => !g.units[u.uid]?.destroyed && !g.units[u.uid]?.reserve;
  const warp = g.army.units.filter(onTable).reduce((s, u) => s + mastery(u, codex), 0);
  const notes = ['+1 Stratagem Point.'];
  if (warp) notes.push(`+${warp} Warp Charge${warp === 1 ? '' : 's'}.`);
  return { game: { ...g, sp: g.sp + 1, warp: g.warp + warp }, notes };
}

const nameOf = (unit: ArmyUnit, codex: Codex) => unit.label || resolveSheet(unit, codex).sheet.name;

/** Units with tokens left to test. The rules test them in Resolution, before markers clear. */
export function untested(g: GameState, codex: Codex): { uid: string; name: string; tokens: string }[] {
  return g.army.units.flatMap((unit) => {
    const st = g.units[unit.uid];
    if (!st || st.destroyed) return [];
    const tokens = [st.suppressionTokens && `${st.suppressionTokens} Suppression`, st.rattled && `${st.rattled} Rattled`].filter(Boolean);
    return tokens.length ? [{ uid: unit.uid, name: nameOf(unit, codex), tokens: tokens.join(', ') }] : [];
  });
}

/**
 * Ends this turn and starts the next: Resolution clean-up, Priority, Advanced and Regrouping reset,
 * a Rattled token for each unit still Broken, then the Leader Phase income. The notes say what changed.
 */
export function newTurn(g: GameState, codex: Codex): { game: GameState; notes: string[] } {
  const resolved = applyResolution(g, codex);
  const units: Record<string, UnitState> = {};
  const rattled: string[] = [];
  for (const unit of g.army.units) {
    const st = resolved.game.units[unit.uid];
    if (!st) continue;
    const broken = st.broken > 0 && !st.destroyed;
    units[unit.uid] = { ...st, priority: null, advanced: false, regrouping: false, rattled: st.rattled + (broken ? 1 : 0) };
    if (broken) rattled.push(`${nameOf(unit, codex)}: began the turn Broken, +1 Rattled token`);
  }
  const gained = leaderGains({ ...resolved.game, units, turn: g.turn + 1 }, codex);
  return { game: gained.game, notes: [`Turn ${g.turn + 1} begins.`, ...gained.notes, ...resolved.notes, ...rattled] };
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

/** A unit's order numbers for the turn from its one Priority roll, or null before it is rolled. */
export function turnOrder(unit: ArmyUnit, st: UnitState, codex: Codex): { move: number; charge: number; shoot: number } | null {
  if (st.priority === null) return null;
  const of = (phase: PhaseId) => orderValue(unit, st, phase, codex)!;
  return { move: of('movement'), charge: of('charge'), shoot: of('shooting') };
}

/** The army's units in army order, destroyed ones last. */
export function unitsInPlay(g: GameState): ArmyUnit[] {
  const here = g.army.units.filter((u) => g.units[u.uid]);
  return [...here.filter((u) => !g.units[u.uid].destroyed), ...here.filter((u) => g.units[u.uid].destroyed)];
}
