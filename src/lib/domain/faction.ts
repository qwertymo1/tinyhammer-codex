import type { Route } from '../router';

interface FactionContext {
  armies: { id: string; faction: string }[];
  games: { id: string; army: { faction: string } }[];
  /** The army chosen in the Codex tab's switcher. */
  codexFaction: string;
}

/** Which faction's codex a screen shows: the army being edited, the game's army, else the Codex choice. */
export function factionFor(route: Route, ctx: FactionContext): string {
  const [first] = route.path;
  if (route.tab === 'muster' && first) {
    const a = ctx.armies.find((x) => x.id === first);
    if (a) return a.faction;
  }
  if (route.tab === 'battle' && first) {
    const g = ctx.games.find((x) => x.id === first);
    if (g) return g.army.faction;
  }
  return ctx.codexFaction;
}
