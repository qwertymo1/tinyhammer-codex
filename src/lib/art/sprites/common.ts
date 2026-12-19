import { Grid } from '../grid';

export const W = 160;
export const H = 48;
export const CX = W / 2;

/** Dressed stone: courses of blocks with darker mortar, from row `top` down to row `bottom`. */
export function stoneWall(g: Grid, top: number, bottom: number) {
  g.paint((x, y) => {
    if (y < top || y > bottom) return null;
    const course = Math.floor((y - top) / 4);
    if ((y - top) % 4 === 3) return '3';
    if ((x + (course % 2) * 5) % 10 === 0) return '3';
    return '2';
  });
}

/** A dark ribbed vault over a stone cornice with gold dentils; the cornice ends at row `t - 1`. */
export function vault(g: Grid, t: number) {
  g.paint((x, y) => (y < t - 3 ? ((x + y * 2) % 16 === 0 || (x - y * 2) % 16 === 0 ? '4' : '1') : null));
  g.rect(0, t - 3, W, 1, '5');
  g.rect(0, t - 2, W, 1, '7');
  g.paint((x, y) => (y === t - 1 ? (x % 4 === 0 ? 'G' : '4') : null));
}

/** Flagstones from row `top` to the bottom, with a lit step above them. */
export function floor(g: Grid, top: number) {
  g.rect(0, top, W, 1, '6');
  g.rect(0, top + 1, W, 1, '4');
  g.paint((x, y) => (y >= top + 2 ? ((Math.floor(x / 6) + Math.floor((y - top - 2) / 2)) % 2 ? '3' : '1') : null));
}

/** A cog centred at (cx, cy): body to radius r, `teeth` teeth to r + 2, a hole of radius r / 3. */
export function cog(g: Grid, cx: number, cy: number, r: number, teeth: number, light = 'g', dark = 'G', hole = '1') {
  g.paint((x, y) => {
    const dx = x + 0.5 - cx;
    const dy = y + 0.5 - cy;
    const d = Math.hypot(dx, dy);
    if (d > r + 2) return null;
    const tooth = d > r && Math.abs(Math.cos((Math.atan2(dy, dx) * teeth) / 2)) > 0.6;
    if (d > r && !tooth) return null;
    if (d <= r / 3) return hole;
    // Shade the rim and teeth on the lower right; the face stays lit.
    return d > r - 1.5 && dx + dy > 0 ? dark : light;
  });
}

/** A hanging banner: crimson cloth, gold rod and edges, swallowtail foot, emblem sprite in the middle. */
export function banner(g: Grid, x: number, y: number, w: number, h: number, emblem?: string[]) {
  g.rect(x - 1, y, w + 2, 1, 'g');
  g.paint((px, py) => {
    if (px < x || px >= x + w || py <= y || py >= y + h) return null;
    const foot = y + h - 1 - py;
    const mid = Math.abs(px + 0.5 - (x + w / 2));
    if (foot < 3 && mid < 3 - foot) return null; // swallowtail notch
    if (px === x || px === x + w - 1) return 'G';
    if (py === y + 2) return 'G';
    return 'r';
  });
  if (emblem) g.blit(emblem, x + Math.floor((w - emblem[0].length) / 2), y + 5);
}

export interface Animated {
  x: number;
  y: number;
  sprite: 'candle' | 'fire';
}
