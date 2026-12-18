/** Display helpers shared by the Codex, Muster and Battle screens. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export const target = (n: number) => `${n}+`;
export const inches = (n: number) => `${n}″`;

/** A whole number typed into a field, or null for empty, non-numeric or absurd input (keep the old value). */
export function readNumber(text: string): number | null {
  if (!text.trim()) return null;
  const n = Number(text);
  if (!Number.isFinite(n) || Math.abs(n) > 99999) return null;
  return Math.round(n);
}
