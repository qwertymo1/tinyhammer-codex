import type { Army } from '../domain/army';
import type { GameState } from '../domain/battle';
import { persisted } from './persist.svelte';
import { readArmies, readGames } from './schemas';

export interface Settings {
  lastArmyId: string | null;
  /** The army whose codex the Codex tab shows. */
  codexFaction?: string;
}

const parseSettings = (raw: unknown) =>
  raw && typeof raw === 'object' && 'lastArmyId' in raw ? { value: raw as Settings } : null;

export const armies = persisted<Army[]>('thc.armies', [], readArmies);
export const games = persisted<GameState[]>('thc.games', [], readGames);
export const settings = persisted<Settings>('thc.settings', { lastArmyId: null }, parseSettings);

export function saveArmy(army: Army): void {
  const next = { ...army, updatedAt: Date.now() };
  const i = armies.value.findIndex((a) => a.id === army.id);
  armies.value = i === -1 ? [...armies.value, next] : armies.value.map((a) => (a.id === army.id ? next : a));
}

export function deleteArmy(id: string): void {
  armies.value = armies.value.filter((a) => a.id !== id);
}

export function saveGame(game: GameState): void {
  const i = games.value.findIndex((g) => g.id === game.id);
  games.value = i === -1 ? [...games.value, game] : games.value.map((g) => (g.id === game.id ? game : g));
}

export function deleteGame(id: string): void {
  games.value = games.value.filter((g) => g.id !== id);
}
