import { Grid } from '../grid';

/**
 * Pixel frame for panels: a mitred gold-and-iron edge sliced by CSS border-image, with larger
 * medallions laid over the corners (skulls above, cogs below).
 */
const EDGE = ['0', 'G', 'g', 'G', '5']; // outside → inside
export const FRAME_SLICE = EDGE.length;

/** The frame image: a square ring whose corners mitre the edge colours. */
export function frameGrid(): string[] {
  const n = EDGE.length;
  const size = n * 3;
  const g = new Grid(size, size);
  g.paint((x, y) => {
    const d = Math.min(x, y, size - 1 - x, size - 1 - y);
    return d < n ? EDGE[d] : null;
  });
  return g.rows();
}

export const MEDAL_SKULL = [
  '..0000000..',
  '.0GgggggG0.',
  '0Gg22222gG0',
  '0g2bbbbb2G0',
  '0gbbbbbbBG0',
  '0gb00b00BG0',
  '0gbbb0bbBG0',
  '0g2bbbbB2G0',
  '0Gg2b2B2GG0',
  '.0GGGGGGG0.',
  '..0000000..',
];

/** A gold cog medallion: eight teeth, shaded below-right, dark hub, outlined in iron. */
export function medalCog(): string[] {
  const size = 11;
  const c = size / 2;
  const g = new Grid(size, size);
  g.paint((x, y) => {
    const dx = x + 0.5 - c;
    const dy = y + 0.5 - c;
    const d = Math.hypot(dx, dy);
    const tooth = d <= 5.4 && Math.abs(Math.cos(Math.atan2(dy, dx) * 4)) > 0.55;
    if (d <= 1.6) return '2';
    if (d <= 3.9 || tooth) return dx + dy > 1.2 ? 'G' : d <= 2.6 ? 'h' : 'g';
    return null;
  });
  // Iron outline around the shape.
  const filled = (x: number, y: number) => g.get(x, y) !== '.' && g.get(x, y) !== '0';
  g.paint((x, y) =>
    g.get(x, y) === '.' && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) ? '0' : null,
  );
  return g.rows();
}

/** A section divider: a small skull. */
export const DIVIDER_SKULL = [
  '.bbb.',
  'b0b0B',
  'bbbbB',
  '.b.B.',
];
