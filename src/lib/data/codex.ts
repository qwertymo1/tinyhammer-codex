import type { Codex, Faction, RawFiles, UpdateEntry } from './types';
import { buildCodex, listFactions } from './validate';

let raw: RawFiles | null = null;
const cache = new Map<string, Codex>();

function files(): RawFiles {
  if (raw) return raw;
  const found = import.meta.glob('/data/**/*.{json,md}', { query: '?raw', import: 'default', eager: true }) as Record<
    string,
    string
  >;
  raw = {};
  for (const [path, text] of Object.entries(found)) raw[path.replace(/^\//, '')] = text;
  return raw;
}

/** The rules and roster for one army: data/core plus data/factions/<faction>. Built once per faction. */
export function loadCodex(faction = 'astartes'): Codex {
  let c = cache.get(faction);
  if (!c) {
    c = buildCodex(files(), faction);
    cache.set(faction, c);
  }
  return c;
}

/** Every published update, newest first. */
export function loadUpdates(): UpdateEntry[] {
  return JSON.parse(files()['data/updates.json'] ?? '[]') as UpdateEntry[];
}

/** Every army in data/factions (folders starting with `_` are templates and skipped). */
export function loadFactions(): Faction[] {
  return listFactions(files());
}
