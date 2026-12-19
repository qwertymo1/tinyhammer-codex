/** Hand-drawn sprites shared by the scenes and frames. Palette keys: see ../palette.ts. */

export const SKULL = [
  "..bbbbb..",
  ".bbbbbbB.",
  "bbbbbbbbB",
  "b00bb00bB",
  "b00bb00bB",
  "bbbb0bbbB",
  ".bbbbbbB.",
  "..b.b.B..",
];

export const SKULL_SMALL = [".bbb.", "b0b0B", "bbbbB", ".b.B."];

export const COG = [
  "...gg...",
  ".g.gg.g.",
  "..gGGg..",
  "ggG00Ggg",
  "ggG00Ggg",
  "..gGGg..",
  ".g.gg.g.",
  "...gg...",
];

/** A candle on a gold holder: three flame frames, 5 × 13 each, laid out left to right. */
export const CANDLE_FRAMES = [
  [
    "..f..",
    ".fFf.",
    ".fbf.",
    "..F..",
    "..0..",
    ".wwB.",
    ".wwB.",
    "wwwB.",
    ".wwB.",
    ".wwB.",
    ".wwB.",
    "GgggG",
    ".GgG.",
  ],
  [
    ".f...",
    ".Ff..",
    ".fbf.",
    "..F..",
    "..0..",
    ".wwB.",
    ".wwB.",
    "wwwB.",
    ".wwB.",
    ".wwB.",
    ".wwB.",
    "GgggG",
    ".GgG.",
  ],
  [
    "...f.",
    "..fF.",
    ".fbf.",
    "..F..",
    "..0..",
    ".wwB.",
    ".wwB.",
    "wwwB.",
    ".wwB.",
    ".wwB.",
    ".wwB.",
    "GgggG",
    ".GgG.",
  ],
];

/** The frames side by side, for a stepped CSS animation over background-position. */
export function sheet(frames: string[][]): string[] {
  return frames[0].map((_, y) => frames.map((f) => f[y]).join(""));
}

/** A fire in three flicker frames, 7 × 10 each. */
export const FIRE_FRAMES = [
  [
    "...f...",
    "..fF...",
    "..FfF..",
    ".FfbfF.",
    ".FfbfF.",
    "FffbffF",
    "FRfffRF",
    ".RFFFR.",
    "..RRR..",
    ".......",
  ],
  [
    "....f..",
    "...Ff..",
    "..FfF..",
    ".FfbF..",
    ".FfbfF.",
    "FffbffF",
    "FRffFRF",
    ".RFFFR.",
    "..RRR..",
    ".......",
  ],
  [
    "..f....",
    "..fF...",
    ".FfF...",
    ".FbfF..",
    ".FfbfF.",
    "FfbbffF",
    "FRfffRF",
    ".RFfFR.",
    "..RRR..",
    ".......",
  ],
];

/** A short sword, point up. */
export const SWORD = [
  ".b.",
  ".b.",
  ".b.",
  ".b.",
  ".B.",
  ".b.",
  ".B.",
  "ggg",
  ".G.",
  ".G.",
  ".g.",
];
/** A rifle, standing on its stock. */
export const RIFLE = [
  ".0.",
  ".4.",
  ".4.",
  "44.",
  "44G",
  "4G.",
  "44.",
  ".4.",
  "44.",
  "44.",
  "44.",
];
/** A brazier bowl on a stand (the fire sits on top). */
export const BRAZIER = [
  "GgggggG",
  ".GgggG.",
  "..G5G..",
  "...5...",
  "...5...",
  "..555..",
];
