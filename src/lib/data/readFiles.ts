// Node-only: reads data/ from disk for tests and the build-time check.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { RawFiles } from './types';

export function readDataDir(root: string = resolve(import.meta.dirname, '../../..')): RawFiles {
  const out: RawFiles = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(json|md)$/.test(name)) out[relative(root, p).split(sep).join('/')] = readFileSync(p, 'utf8');
    }
  };
  walk(join(root, 'data'));
  return out;
}
