import { Grid } from "../grid";

/** Wide enough to fill the widest content column (40rem) at 3×; phones see the middle. */
export const W = 224;
export const H = 48;
export const CX = W / 2;

/** Dressed stone: courses of blocks with darker mortar, from row `top` down to row `bottom`. */
export function stoneWall(g: Grid, top: number, bottom: number) {
  g.paint((x, y) => {
    if (y < top || y > bottom) return null;
    const course = Math.floor((y - top) / 4);
    if ((y - top) % 4 === 3) return "3";
    if ((x + (course % 2) * 5) % 10 === 0) return "3";
    return "2";
  });
}

/** A dark ribbed vault over a stone cornice with gold dentils; the cornice ends at row `t - 1`. */
export function vault(g: Grid, t: number) {
  g.paint((x, y) =>
    y < t - 3
      ? (x + y * 2) % 16 === 0 || (x - y * 2 + 64) % 16 === 0
        ? "4"
        : "1"
      : null,
  );
  g.rect(0, t - 3, W, 1, "5");
  g.rect(0, t - 2, W, 1, "7");
  g.paint((x, y) => (y === t - 1 ? (x % 4 === 0 ? "G" : "4") : null));
}

/** Flagstones from row `top` to the bottom, with a lit step above them. */
export function floor(g: Grid, top: number) {
  g.rect(0, top, W, 1, "6");
  g.rect(0, top + 1, W, 1, "4");
  g.paint((x, y) =>
    y >= top + 2
      ? (Math.floor(x / 6) + Math.floor((y - top - 2) / 2)) % 2
        ? "3"
        : "1"
      : null,
  );
}

/**
 * A cog centred at (cx, cy): a lit face to radius r inside a dark rim, square teeth set evenly
 * round it, and a dark hub of radius r / 2.2 (with an optional coloured lens at its centre).
 */
export function cog(
  g: Grid,
  cx: number,
  cy: number,
  r: number,
  teeth: number,
  light = "g",
  dark = "G",
  hole = "1",
  lens?: string,
) {
  const size = r >= 8 ? 4 : 3;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tx = Math.round(cx + Math.cos(a) * (r + 1.5) - size / 2);
    const ty = Math.round(cy + Math.sin(a) * (r + 1.5) - size / 2);
    g.rect(tx, ty, size, size, dark);
    g.rect(tx, ty, size - 1, size - 1, light);
  }
  g.paint((x, y) => {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (d > r) return null;
    if (lens && d <= 1.6) return lens;
    if (d <= r / 2.2) return hole;
    if (d > r - 1) return dark;
    return light;
  });
}

/** A hanging banner: crimson cloth, gold rod and edges, swallowtail foot, emblem sprite in the middle. */
export function banner(
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  emblem?: string[],
) {
  g.rect(x - 1, y, w + 2, 1, "g");
  g.paint((px, py) => {
    if (px < x || px >= x + w || py <= y || py >= y + h) return null;
    const foot = y + h - 1 - py;
    const mid = Math.abs(px + 0.5 - (x + w / 2));
    if (foot < 3 && mid < 3 - foot) return null; // swallowtail notch
    if (px === x || px === x + w - 1) return "G";
    if (py === y + 2) return "G";
    return "r";
  });
  if (emblem) g.blit(emblem, x + Math.floor((w - emblem[0].length) / 2), y + 5);
}

export interface Animated {
  x: number;
  y: number;
  sprite: "candle" | "fire";
}
