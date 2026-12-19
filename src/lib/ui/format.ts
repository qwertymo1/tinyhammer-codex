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

/** A Twin weapon's attacks: double the number of shots ("2" → "4", "D6" → "2D6"), keeping * marks. */
export function twinAttacks(a: string): string {
  const m = /^(\d*)(D\d+)?(\**)$/i.exec(a.trim());
  if (!m || (!m[1] && !m[2])) return `${a} ×2`;
  const n = (m[1] ? Number(m[1]) : 1) * 2;
  return m[2] ? `${n}${m[2].toUpperCase()}${m[3]}` : `${n}${m[3]}`;
}
