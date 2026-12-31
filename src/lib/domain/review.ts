import type { Stats } from '../data/types';
import type { ArmyUnit } from './army';

/** One way to settle an open question about a unit after its datasheet changed. */
export type ReviewAction =
  /** Leave the unit as built. */
  | { do: 'keep' }
  /** Take the item, models or upgrade away. */
  | { do: 'remove' }
  /** Put the slot's original item back. */
  | { do: 'restore' }
  /** Put the original back and carry the item as well. */
  | { do: 'extra'; premium?: number }
  /** The item takes the place of a standard one. */
  | { do: 'swapFor'; from: string; premium?: number }
  /** Pay another option premium. */
  | { do: 'premium'; premium: number }
  | { do: 'profile'; to: string }
  | { do: 'count'; n: number }
  /** Drop the GM change and use the codex value. */
  | { do: 'codex' }
  /** A dedicated transport becomes a unit of its own. */
  | { do: 'detach' };

/** A question the player must settle: an update clashed with how they built the unit. */
export interface Review {
  id: string;
  kind: 'item' | 'profile' | 'count' | 'upgrade' | 'stat' | 'points' | 'transport';
  text: string;
  choices: { label: string; action: ReviewAction }[];
  profile?: string;
  item?: string;
  replaces?: string;
  upgradeId?: string;
  stat?: keyof Stats;
  /** For a size question: what the datasheet allows. */
  min?: number;
  max?: number;
}

/** Whether what the question is about is still there (the player may have fixed it by hand). */
function stillOpen(unit: ArmyUnit, r: Review): boolean {
  const groups = unit.groups.filter((g) => g.profile === r.profile);
  switch (r.kind) {
    case 'item':
      return groups.some((g) => g.loadout.some((i) => i.name === r.item && i.replaces === r.replaces));
    case 'profile':
      return groups.length > 0;
    case 'count': {
      const n = groups.reduce((s, g) => s + g.count, 0);
      return n > 0 && (n < (r.min ?? 0) || n > (r.max ?? Infinity));
    }
    case 'upgrade':
      return unit.upgrades.some((u) => u.upgradeId === r.upgradeId);
    case 'stat':
      return !!r.profile && !!r.stat && unit.statOverrides[r.profile]?.[r.stat] !== undefined;
    case 'points':
      return unit.pointsOverride !== null;
    case 'transport':
      return unit.dedicatedTo !== null;
  }
}

/** The unit with these open questions; answered or outdated ones are dropped. */
export function withReviews(unit: ArmyUnit, reviews: Review[]): ArmyUnit {
  const open = reviews.filter((r) => stillOpen(unit, r));
  if (!open.length && !unit.review) return unit;
  const { review: _old, ...rest } = unit;
  return open.length ? { ...rest, review: open } : rest;
}
