import type { GlossaryEntry, ScoringButton } from '../data/types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** D10 target to wound for Strength s vs Toughness t (1-20, clamped). null means it cannot wound. */
export function woundTarget(chart: (number | null)[][], s: number, t: number): number | null {
  return chart[clamp(Math.round(s), 1, 20) - 1]?.[clamp(Math.round(t), 1, 20) - 1] ?? null;
}

function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d*d\d+\b/g, ' ')
    .replace(/[0-9+*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The glossary entry an ability string refers to ("Sustained 8+" -> Sustained X+), longest name first. */
export function findGlossary(text: string, glossary: GlossaryEntry[]): GlossaryEntry | undefined {
  const n = normalise(text);
  let best: { entry: GlossaryEntry; len: number } | undefined;
  for (const entry of glossary) {
    for (const stem of entry.match) {
      const hit = n === stem || n.startsWith(stem + ' ') || n.startsWith(stem + '-');
      if (hit && (!best || stem.length > best.len)) best = { entry, len: stem.length };
    }
  }
  return best?.entry;
}

/** VP for one press of a mission scoring button. */
export function scoreButton(btn: ScoringButton, turn: number, dice?: number): number {
  if (btn.zeroOnTurn1 && turn <= 1) return 0;
  if (btn.kind === 'turnMinus1') return Math.max(0, turn - 1);
  if (btn.kind === 'dice') return dice ?? 0;
  return btn.value ?? 0;
}
