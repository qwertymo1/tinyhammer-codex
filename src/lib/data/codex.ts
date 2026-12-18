import type { Codex, RawFiles } from './types';
import { buildCodex } from './validate';

let cached: Codex | null = null;

/** The app's rules and roster, built once from the files in data/. */
export function loadCodex(): Codex {
  if (cached) return cached;
  const files = import.meta.glob('/data/**/*.{json,md}', { query: '?raw', import: 'default', eager: true }) as Record<
    string,
    string
  >;
  const raw: RawFiles = {};
  for (const [path, text] of Object.entries(files)) raw[path.replace(/^\//, '')] = text;
  cached = buildCodex(raw);
  return cached;
}
