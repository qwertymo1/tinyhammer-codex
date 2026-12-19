import { Grid, inArch } from "../grid";
import type { Animated } from "./common";
import { SKULL, SKULL_SMALL } from "./small";

import { CX, H, W } from "./common";
/** Rows of vault and cornice above the arcade. */
const T = 8;

/** Candle positions (top-left of the sprite) in scene pixels; drawn as separate animated sprites. */
/** Inside the 360px-wide safe zone (CX ± 60), so no candle is ever cut by the screen edge. */
export const CATHEDRAL_ANIMATED: Animated[] = [
  { x: CX - 12, y: 24, sprite: "candle" },
  { x: CX + 7, y: 24, sprite: "candle" },
  { x: CX - 36, y: 29, sprite: "candle" },
  { x: CX + 32, y: 29, sprite: "candle" },
];

/** A gothic nave: rose window with a cog at its heart over a skull altar, arcades either side. */
export function cathedral(): string[] {
  const full = new Grid(W, H, "2");
  // The arcade is drawn on a 40-row canvas, then set below a vault and cornice.
  const g = new Grid(W, H - T, "2");

  // Back wall of dressed stone.
  g.paint((x, y) => {
    if (y > 33) return null;
    const course = Math.floor(y / 4);
    if (y % 4 === 3) return "3";
    if ((x + (course % 2) * 5) % 10 === 0) return "3";
    return null;
  });

  // Floor: a step, then worn flagstones.
  g.rect(0, 34, W, 1, "6");
  g.rect(0, 35, W, 1, "4");
  g.paint((x, y) =>
    y >= 36
      ? (Math.floor(x / 6) + Math.floor((y - 36) / 2)) % 2
        ? "3"
        : "1"
      : null,
  );

  // Side arcades: dark bays with a crimson lancet window in each.
  for (const off of [-34, 34, -62, 62, -90, 90]) {
    const ax = CX + off;
    g.paint((x, y) => {
      if (y > 33) return null;
      if (!inArch(x, y, ax, 20, 10, 13)) return null;
      const edge =
        !inArch(x, y, ax, 20, 9, 12) || !inArch(x, y - 1, ax, 20, 9, 12);
      if (edge) return x + 0.5 < ax ? "6" : "4";
      return "0";
    });
    g.paint((x, y) => {
      if (!inArch(x, y, ax, 17, 3, 5) || y > 28) return null;
      if (Math.round(x + 0.5 - ax) === 0 && y > 12) return "3";
      return y < 15 ? "c" : "R";
    });
  }

  // The great central arch.
  g.paint((x, y) => {
    if (y > 33 || !inArch(x, y, CX, 19, 16, 19)) return null;
    const inner =
      inArch(x, y, CX, 19, 14, 17) && inArch(x, y - 2, CX, 19, 14, 17);
    if (!inner) return x + 0.5 < CX ? "7" : "5";
    return "1";
  });

  // Rose window: gold rim, eight crimson petals in dark tracery, a gold cog at the heart.
  const wy = 15;
  g.paint((x, y) => {
    const dx = x + 0.5 - CX;
    const dy = y + 0.5 - wy;
    const d = Math.hypot(dx, dy);
    if (d > 12.2) return null;
    if (d > 11.2) return "G";
    if (d > 10.2) return "g";
    if (d > 9.4) return "0";
    const ang = Math.atan2(dy, dx);
    if (d <= 1.4) return "0";
    if (d <= 3.4) return dx + dy > 1 ? "G" : "g";
    if (d <= 5 && Math.abs(Math.cos(ang * 4)) > 0.62)
      return dx + dy > 1 ? "G" : "g";
    if (d <= 5.8) return "0";
    const sector = (ang + Math.PI) / (Math.PI / 4) + 0.5;
    const frac = sector - Math.floor(sector);
    if (frac < 0.14 || frac > 0.94) return "0";
    if (d < 7) return "a";
    return Math.floor(sector) % 2 ? "c" : "r";
  });

  // Pillars between the bays, each with a small skull on its capital.
  for (const off of [-20, 20, -48, 48, -76, 76, -104, 104]) {
    const px = CX + off - 2;
    g.rect(px, 19, 4, 15, "4");
    g.rect(px, 19, 1, 15, "6");
    g.rect(px + 3, 19, 1, 15, "2");
    g.rect(px - 1, 18, 6, 1, "6");
    g.rect(px - 1, 17, 6, 1, "G");
    g.rect(px - 1, 32, 6, 2, "5");
    g.blit(SKULL_SMALL, px - 0, 13);
  }

  // Altar draped in crimson, a skull upon it.
  g.rect(CX - 14, 29, 28, 5, "4");
  g.rect(CX - 14, 29, 28, 1, "6");
  g.rect(CX - 14, 30, 28, 1, "G");
  g.rect(CX - 7, 30, 14, 4, "r");
  g.rect(CX - 7, 33, 14, 1, "R");
  for (let x = CX - 7; x < CX + 7; x += 2) g.set(x, 33, "g");
  g.blit(SKULL, CX - 4, 21);

  return g.rows();
}
