/** Display helpers shared by the Codex, Muster and Battle screens. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export const target = (n: number) => `${n}+`;
export const inches = (n: number) => `${n}″`;
