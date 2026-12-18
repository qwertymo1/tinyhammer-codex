export const TABS = ['codex', 'muster', 'battle', 'settings'] as const;
export type Tab = (typeof TABS)[number];
export type Route = { tab: Tab; path: string[] };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [first, ...rest] = parts;
  if (!first || !(TABS as readonly string[]).includes(first)) return { tab: 'codex', path: [] };
  return { tab: first as Tab, path: rest };
}

export function href(tab: Tab, ...path: string[]): string {
  return '#/' + [tab, ...path.map(encodeURIComponent)].join('/');
}
