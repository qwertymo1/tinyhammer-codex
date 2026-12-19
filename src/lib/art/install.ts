import { ART } from "./palette";
import { pixelDataUri } from "./pixel";
import {
  CRENEL,
  DIVIDER_SKULL,
  MEDAL_SKULL,
  TAB_MARK,
  frameGrid,
  medalCog,
  plateGrid,
} from "./sprites/frame";

/** Publishes the pixel frame and ornaments as CSS custom properties, for use from any stylesheet. */
export function installArt(root: HTMLElement = document.documentElement) {
  const set = (name: string, grid: string[]) =>
    root.style.setProperty(name, `url("${pixelDataUri(grid, ART)}")`);
  set("--px-frame", frameGrid());
  set("--px-skull", DIVIDER_SKULL);
  set("--px-medal-skull", MEDAL_SKULL);
  set("--px-medal-cog", medalCog());
  set("--px-plate", plateGrid());
  set("--px-crenel", CRENEL);
  set("--px-tab", TAB_MARK);
}
