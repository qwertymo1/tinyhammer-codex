import { Grid } from '../grid';
import { CX, H, W, cog, floor, stoneWall, vault, type Animated } from './common';
import { SKULL_SMALL } from './small';

export const SHRINE_ANIMATED: Animated[] = [
  { x: CX - 17, y: 20, sprite: 'candle' },
  { x: CX + 12, y: 20, sprite: 'candle' },
  { x: CX - 58, y: 25, sprite: 'candle' },
  { x: CX + 53, y: 25, sprite: 'candle' },
];

/** A machine shrine: a great gold cog over a console altar, lesser cogs and pipework around it. */
export function shrine(): string[] {
  const g = new Grid(W, H, '2');
  vault(g, 8);
  stoneWall(g, 8, 37);
  floor(g, 38);

  // Pipework down the walls, joined overhead.
  for (const off of [-44, -38, 37, 43, -70, 70]) {
    const x = CX + off;
    g.rect(x, 10, 3, 28, '6');
    g.rect(x, 10, 1, 28, '7');
    g.rect(x + 2, 10, 1, 28, '4');
    for (let y = 14; y < 38; y += 6) g.rect(x - 1, y, 5, 1, 'G');
  }
  g.rect(CX - 44, 10, 90, 2, '6');
  g.rect(CX - 44, 10, 90, 1, '7');

  // Lesser cogs.
  cog(g, CX - 25, 16, 4, 8, '6', '4', '1');
  cog(g, CX + 26, 15, 5, 10, '6', '4', '1');
  cog(g, CX - 22, 28, 3, 6, 'G', '5', '1');
  cog(g, CX + 24, 28, 3, 6, 'G', '5', '1');

  // The great cog with a crimson lens at its heart.
  cog(g, CX, 20, 10, 12);
  g.paint((x, y) => (Math.hypot(x + 0.5 - CX, y + 0.5 - 20) <= 1.6 ? 'c' : null));

  // Console altar with crimson lights, skulls at its ends.
  g.rect(CX - 14, 33, 28, 5, '4');
  g.rect(CX - 14, 33, 28, 1, '6');
  for (let x = CX - 11; x < CX + 12; x += 3) g.set(x, 35, x % 2 ? 'c' : 'g');
  g.blit(SKULL_SMALL, CX - 13, 29);
  g.blit(SKULL_SMALL, CX + 9, 29);
  return g.rows();
}
