/** A pixel canvas for composing scenes from shapes and sprites; `.` is transparent. */
export class Grid {
  readonly cells: string[][];
  constructor(
    readonly w: number,
    readonly h: number,
    fill = ".",
  ) {
    this.cells = Array.from({ length: h }, () => Array<string>(w).fill(fill));
  }
  set(x: number, y: number, c: string) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y][x] = c;
  }
  get(x: number, y: number): string {
    return this.cells[y]?.[x] ?? ".";
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  /** Paints every cell for which `inside(x, y)` holds with the colour it returns (or skips on null). */
  paint(fn: (x: number, y: number) => string | null) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = fn(x, y);
        if (c) this.set(x, y, c);
      }
  }
  /** Draws a sprite with its top-left at (x, y); its `.` cells leave the canvas as it was. */
  blit(sprite: string[], x: number, y: number, flip = false) {
    sprite.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = flip ? row[row.length - 1 - i] : row[i];
        if (c !== ".") this.set(x + i, y + j, c);
      }
    });
  }
  rows(): string[] {
    return this.cells.map((r) => r.join(""));
  }
}

/** Whether (x, y) is inside a pointed gothic arch centred on cx, springing at ys, half-width s, radius r. */
export function inArch(
  x: number,
  y: number,
  cx: number,
  ys: number,
  s: number,
  r: number,
): boolean {
  const dx = x + 0.5 - cx;
  if (Math.abs(dx) > s) return false;
  if (y >= ys) return true;
  const ox = dx <= 0 ? -s + r : s - r; // centre of the arc for this side
  const ex = dx - ox;
  const ey = y + 0.5 - ys;
  return ex * ex + ey * ey <= r * r;
}
