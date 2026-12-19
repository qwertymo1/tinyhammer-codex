import { Grid, inArch } from '../grid';
import { CX, H, W, type Animated } from './common';
import { SKULL_SMALL } from './small';

export const BATTLEFIELD_ANIMATED: Animated[] = [
  { x: 22, y: 31, sprite: 'fire' },
  { x: CX + 26, y: 33, sprite: 'fire' },
  { x: 130, y: 30, sprite: 'fire' },
  { x: CX - 30, y: 34, sprite: 'fire' },
];

/** A ruined battlefield at night: burning horizon, shattered gothic walls, a broken arch, rubble. */
export function battlefield(): string[] {
  const g = new Grid(W, H, '0');

  // Sky: night above, a low horizon smouldering in dithered bands of deep crimson.
  g.paint((x, y) => {
    if (y < 18) return (x * 37 + y * 101) % 211 === 0 ? '5' : null;
    if (y < 23) return (x + y) % 2 && y > 20 ? '1' : null;
    if (y < 29) return y > 26 && (x + y) % 2 ? 'R' : '1';
    if (y < 34) return (x + y) % 2 || y > 31 ? 'R' : '1';
    return y > 36 && (x + y) % 2 ? 'r' : 'R';
  });

  // Distant spires on the horizon.
  for (const [sx, h] of [
    [58, 9],
    [66, 6],
    [101, 8],
    [93, 5],
  ])
    g.paint((x, y) => (y >= 40 - h - Math.abs(x + 0.5 - sx) * 3 && y < 40 && Math.abs(x + 0.5 - sx) < 2.5 ? '1' : null));

  // Shattered walls either side, gothic windows open to the sky.
  const wallTop = (t: number) => {
    if (t > 44) return 99;
    return 12 + ((t * 7) % 3) + (t > 26 ? Math.round((t - 26) * 1.4) : 0) - (t > 10 && t < 15 ? 4 : 0);
  };
  g.paint((x, y) => {
    const t = x < CX ? x : W - 1 - x;
    const top = wallTop(t);
    if (y < top || y > 40) return null;
    const wx = x < CX ? 22 : W - 22;
    if (inArch(x, y, wx, 24, 4, 6) && y < 34) return null;
    const course = Math.floor(y / 4);
    if (y % 4 === 3 || (x + (course % 2) * 5) % 10 === 0) return '2';
    return y <= top + 1 ? '5' : '3';
  });

  // A broken arch at the centre: thick pillars, the ring snapped away on the right.
  g.paint((x, y) => {
    if (y > 40) return null;
    const outer = inArch(x, y, CX, 22, 16, 19);
    const inner = inArch(x, y, CX, 22, 10, 13);
    if (!outer || inner) return null;
    const broken = x + 0.5 > CX + 3 && y < 20 - ((x * 3) % 4);
    if (broken) return null;
    return x + 0.5 < CX - 13 || (x + 0.5 > CX && x + 0.5 < CX + 13) ? '4' : '3';
  });
  g.rect(CX + 9, 38, 6, 2, '4');
  g.rect(CX + 16, 39, 4, 1, '3');

  // Ground: rubble and craters, a few skulls.
  g.paint((x, y) => {
    if (y < 40) return null;
    const crater = [
      [40, 44, 9],
      [112, 45, 11],
    ].some(([cx, cy, r]) => ((x - cx) / r) ** 2 + ((y - cy) / 2.5) ** 2 < 1);
    if (crater) return '1';
    return (x * 13 + y * 7) % 9 === 0 ? '6' : (x * 5 + y * 3) % 7 === 0 ? '2' : '4';
  });
  g.rect(0, 40, W, 1, '5');
  for (const [x, y] of [
    [10, 38],
    [CX - 6, 39],
    [96, 38],
    [148, 39],
  ])
    g.blit(SKULL_SMALL, x, y);
  return g.rows();
}
