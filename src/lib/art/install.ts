import { ART } from './palette';
import { pixelDataUri } from './pixel';
import { DIVIDER_SKULL, MEDAL_SKULL, frameGrid, medalCog } from './sprites/frame';

/** Publishes the pixel frame and ornaments as CSS custom properties, for use from any stylesheet. */
export function installArt(root: HTMLElement = document.documentElement) {
  const set = (name: string, grid: string[]) => root.style.setProperty(name, `url("${pixelDataUri(grid, ART)}")`);
  set('--px-frame', frameGrid());
  set('--px-skull', DIVIDER_SKULL);
  set('--px-medal-skull', MEDAL_SKULL);
  set('--px-medal-cog', medalCog());
}
