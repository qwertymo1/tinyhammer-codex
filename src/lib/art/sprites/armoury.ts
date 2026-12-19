import { Grid } from "../grid";
import {
  CX,
  H,
  W,
  banner,
  floor,
  stoneWall,
  vault,
  type Animated,
} from "./common";
import { BRAZIER, COG, RIFLE, SKULL, SWORD } from "./small";

/** Braziers' fires, drawn as animated sprites. */
export const ARMOURY_ANIMATED: Animated[] = [
  { x: CX - 19, y: 23, sprite: "fire" },
  { x: CX + 13, y: 23, sprite: "fire" },
];

/** The armoury: a skull banner between braziers, weapon racks and cog banners along the walls. */
export function armoury(): string[] {
  const g = new Grid(W, H, "2");
  vault(g, 8);
  stoneWall(g, 8, 37);
  floor(g, 38);

  for (const off of [-34, 34, -62, 62, -90, 90]) {
    const x0 = CX + off - 10;
    g.rect(x0, 15, 21, 20, "1");
    g.rect(x0, 15, 21, 1, "6");
    g.rect(x0, 34, 21, 1, "5");
    g.rect(x0, 15, 1, 20, "5");
    g.rect(x0 + 20, 15, 1, 20, "5");
    for (let i = 0; i < 5; i++)
      g.blit(i % 2 ? RIFLE : SWORD, x0 + 2 + i * 4, 21);
    g.rect(x0 + 1, 19, 19, 1, "G");
    g.rect(x0 + 1, 31, 19, 1, "G");
  }
  for (const off of [-48, 48, -76, 76, -104, 104])
    banner(g, CX + off - 5, 10, 10, 20, COG);

  banner(g, CX - 9, 9, 18, 26, SKULL);
  for (const off of [-16, 16]) g.blit(BRAZIER, CX + off - 3, 32);
  return g.rows();
}
