import type { Army } from '../domain/army';
import type { GameState } from '../domain/battle';
import { parseArmies, parseGames } from './schemas';

const APP = 'tinyhammer-codex';
const INVALID = 'That file is not a Tinyhammer Codex backup.';

export interface BackupData {
  armies: Army[];
  games: GameState[];
}

/** All armies and games as one JSON file's text. */
export function makeBackup(armies: Army[], games: GameState[]): string {
  return JSON.stringify({ app: APP, version: 1, savedAt: new Date().toISOString(), armies, games }, null, 1);
}

/** Reads a backup file; every army and game must pass the storage schemas. */
export function readBackup(text: string): ({ ok: true } & BackupData) | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: INVALID };
  }
  if (!raw || typeof raw !== 'object' || (raw as { app?: unknown }).app !== APP) return { ok: false, error: INVALID };
  const r = raw as { armies?: unknown; games?: unknown };
  const armies = parseArmies(r.armies ?? []);
  const games = parseGames(r.games ?? []);
  if (!armies || !games) return { ok: false, error: INVALID };
  return { ok: true, armies, games };
}

const byId = <T extends { id: string }>(current: T[], incoming: T[]): T[] => {
  const ids = new Set(incoming.map((x) => x.id));
  return [...current.filter((x) => !ids.has(x.id)), ...incoming];
};

/** Restoring adds the backup's armies and games; ones with the same id are replaced by the backup's copy. */
export function mergeBackup(current: BackupData, incoming: BackupData): BackupData {
  return { armies: byId(current.armies, incoming.armies), games: byId(current.games, incoming.games) };
}
