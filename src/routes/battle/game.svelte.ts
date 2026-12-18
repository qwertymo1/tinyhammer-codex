import { loadCodex } from '../../lib/data/codex';
import { resolveSheet, type ArmyUnit } from '../../lib/domain/army';
import type { GameState } from '../../lib/domain/battle';
import { href } from '../../lib/router';
import { games, saveGame } from '../../lib/storage/stores.svelte';

export const codex = loadCodex();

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
