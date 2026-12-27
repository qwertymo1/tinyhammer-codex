import { codex } from '../../lib/data/active.svelte';
import { resolveSheet, type ArmyUnit } from '../../lib/domain/army';
import { record, type GameState } from '../../lib/domain/battle';
import { href } from '../../lib/router';
import { games, saveGame } from '../../lib/storage/stores.svelte';
import { codexUi } from '../codex/state.svelte';

export { codex };

/** The game as a plain object (domain functions structuredClone their input). */
export function findGame(id: string): GameState | undefined {
  const g = games.value.find((x) => x.id === id);
  return g ? ($state.snapshot(g) as GameState) : undefined;
}

export const save = (g: GameState) => saveGame(g);
export const unitName = (u: ArmyUnit) => u.label || resolveSheet(u, codex).sheet.name;
export const go = (...parts: string[]) => {
  location.hash = href('battle', ...parts);
};

/** Saves an action as one Undo step. */
export const commit = (prev: GameState, next: GameState, label: string) => saveGame(record(prev, next, label));

/** Sheets the bottom bar opens, and any weapon's Wound number. */
export const battleUi = $state({ chart: false, phases: false });
export function openChart(strength: number | null = null) {
  if (strength !== null) codexUi.s = Math.min(20, Math.max(1, strength));
  battleUi.chart = true;
}

export const COUNTER_NAMES = { broken: 'Broken', suppressed: 'Suppressed', rattled: 'Rattled', suppressionTokens: 'Supp. tokens' };
export const FLAG_NAMES = { advanced: 'Advanced', engaged: 'Engaged', regrouping: 'Regrouping', reserve: 'Reserve', embarked: 'Embarked' };
