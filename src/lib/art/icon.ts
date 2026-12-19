import { Grid } from './grid';

/**
 * The app icon: a gold cog with a full bone skull in its hub, on Ground Iron. Original art in the
 * app's 16-bit style (a whole, natural skull: not any publisher's half-skull cog). Rendered to the
 * PNG and SVG icons by scripts/make-icons.mjs.
 */
const SKULL = [
  '...bbbbbb...',
  '.bbbbbbbbbB.',
  'bbbbbbbbbbbB',
  'bb000bb000bB',
  'bb000bb000bB',
  'bb000bb000bB',
  'bbbbb00bbbbB',
  '.bbbbbbbbbB.',
  '..bbbbbbbB..',
  '..bb0bb0bB..',
  '...bbbbbB...',
];

const TEETH = 10;
const BODY = 11.5; // cog face radius
const TIP = 14.6; // tooth tip radius
const HUB = 6.9; // dark hub radius

/** The emblem on a square of `size` art pixels, centred. */
function emblem(size: number): string[] {
  const c = size / 2;
  const at = (x: number, y: number) => {
    const dx = x + 0.5 - c;
    const dy = y + 0.5 - c;
    return { d: Math.hypot(dx, dy), a: Math.atan2(dy, dx) };
  };
  // Cog silhouette: a solid ring with square-ish teeth (half the circumference each), hub cut out.
  const solid = (x: number, y: number) => {
    const { d, a } = at(x, y);
    if (d <= HUB + 1 || d > TIP) return false;
    if (d <= BODY) return true;
    const phase = (((a / (Math.PI * 2)) * TEETH) % 1 + 1) % 1;
    return Math.abs(phase - 0.5) < 0.24;
  };
  const g = new Grid(size, size, '1');
  g.paint((x, y) => {
    if (!solid(x, y)) return null;
    if (!solid(x + 1, y + 1) || !solid(x, y + 1)) return 'G'; // shadow on lower and right edges
    if (!solid(x - 1, y - 1) || !solid(x, y - 1)) return 'h'; // light on upper and left edges
    return 'g';
  });
  // Dark hub ringed in dim gold, so the skull reads against it.
  g.paint((x, y) => {
    const { d } = at(x, y);
    return d <= HUB ? '0' : d <= HUB + 1 ? 'G' : null;
  });
  g.blit(SKULL, Math.round(c - SKULL[0].length / 2), Math.round(c - SKULL.length / 2));
  return g.rows();
}

/** The square icon (any purpose, Apple touch icon, favicon): 32 × 32, edge to edge. */
export const iconGrid = (): string[] => emblem(32);

/** The maskable icon: the same emblem padded so it sits inside Android's 80% safe circle. */
export function maskableIconGrid(): string[] {
  const n = 40;
  const g = new Grid(n, n, '1');
  g.blit(emblem(32), 4, 4);
  return g.rows();
}
