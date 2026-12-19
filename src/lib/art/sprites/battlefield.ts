import { Grid, inArch } from "../grid";
import { CX, H, W, type Animated } from "./common";
import { SKULL_SMALL } from "./small";

/** Fires, all inside the 360px-wide safe zone (CX ± 60). */
export const BATTLEFIELD_ANIMATED: Animated[] = [
  { x: CX - 56, y: 31, sprite: "fire" },
  { x: CX - 30, y: 33, sprite: "fire" },
  { x: CX + 24, y: 33, sprite: "fire" },
  { x: CX + 47, y: 30, sprite: "fire" },
];

/** 2 × 2 ordered dither between two colours. */
const dither = (x: number, y: number, a: string, b: string) =>
  (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? a : b;

/** A ruined battlefield at night: smouldering horizon, shattered gothic walls, a broken arch, rubble. */
export function battlefield(): string[] {
  const g = new Grid(W, H, "0");

  // Sky in stepped bands: night, then a horizon smouldering crimson.
  g.paint((x, y) => {
    if (y < 18) return (x * 37 + y * 101) % 211 === 0 ? "5" : null;
    if (y < 24) return "1";
    if (y < 28) return dither(x, y, "R", "1");
    if (y < 34) return "R";
    return dither(x, y, "r", "R");
  });

  // Distant spires on the horizon.
  for (const off of [-40, -32, 20, 30]) {
    const sx = CX + off;
    const h = 5 + ((((off * 7) % 5) + 5) % 5);
    g.paint((x, y) => {
      const dx = Math.abs(x + 0.5 - sx);
      return dx < 2.5 && y < 40 && y >= 40 - h - (2.5 - dx) * 3 ? "2" : null;
    });
  }

  // Shattered walls either side, each with a gothic window open to the sky.
  g.paint((x, y) => {
    const dist = Math.abs(x + 0.5 - CX);
    if (dist < 36 || y > 40) return null;
    const u = dist - 36;
    const jag = (Math.floor(x / 2) * 7) % 3;
    const top =
      (u < 18 ? 40 - u * 1.5 : 13) + jag + (u > 58 && u < 66 ? 14 : 0);
    if (y < top) return null;
    const wx = x < CX ? CX - 58 : CX + 58;
    if (inArch(x, y, wx, 24, 4, 6) && y < 34) return null;
    const course = Math.floor(y / 4);
    if (y % 4 === 3 || (x + (course % 2) * 5) % 10 === 0) return "4";
    if (y <= top + 1) return "7";
    return "5";
  });

  // A gothic arch at the centre, its crown broken open; fallen blocks at its feet.
  g.paint((x, y) => {
    if (y > 40) return null;
    const outer = inArch(x, y, CX, 22, 16, 19);
    const inner = inArch(x, y, CX, 22, 11, 14);
    if (!outer || inner) return null;
    const dx = x + 0.5 - CX;
    if (y < 12 && Math.abs(dx - 1) < 2.5) return null; // the broken crown
    const lit =
      dx < 0
        ? !inArch(x - 1, y, CX, 22, 16, 19) || !inArch(x, y - 1, CX, 22, 16, 19)
        : false;
    return lit ? "7" : "6";
  });
  for (const [bx, by, bw] of [
    [CX - 3, 38, 4],
    [CX + 2, 39, 3],
    [CX - 6, 39, 2],
  ]) {
    g.rect(bx, by, bw, 2, "6");
    g.rect(bx, by, bw, 1, "7");
  }

  // Ground: rubble and craters, a few skulls.
  g.paint((x, y) => {
    if (y < 40) return null;
    const crater = [
      [CX - 40, 44, 9],
      [CX + 32, 45, 11],
    ].some(([cx, cy, r]) => ((x - cx) / r) ** 2 + ((y - cy) / 2.5) ** 2 < 1);
    if (crater) return "1";
    return (x * 13 + y * 7) % 9 === 0
      ? "6"
      : (x * 5 + y * 3) % 7 === 0
        ? "2"
        : "4";
  });
  g.rect(0, 40, W, 1, "5");
  for (const off of [-70, -8, 16, 68])
    g.blit(SKULL_SMALL, CX + off, 38 + (off % 2 === 0 ? 0 : 1));
  return g.rows();
}
