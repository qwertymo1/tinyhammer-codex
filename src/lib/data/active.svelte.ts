import { loadCodex } from './codex';
import type { Codex } from './types';

/** The faction whose codex the current screen shows; set by the app shell on every navigation. */
export const active = $state({ faction: 'astartes' });

export const activeCodex = (): Codex => loadCodex(active.faction);

/**
 * A stand-in for the active faction's Codex: every property read goes to `activeCodex()`, so
 * screens that read `codex.units` follow the active faction (and react when it changes).
 */
export const codex: Codex = new Proxy({} as Codex, {
  get: (_t, key) => activeCodex()[key as keyof Codex],
  has: (_t, key) => key in activeCodex(),
  ownKeys: () => Reflect.ownKeys(activeCodex()),
  getOwnPropertyDescriptor: (_t, key) => ({ ...Reflect.getOwnPropertyDescriptor(activeCodex(), key), configurable: true }),
});
