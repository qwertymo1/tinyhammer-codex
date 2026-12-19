/** Hand-drawn sprites shared by the scenes and frames. Palette keys: see ../palette.ts. */

export const SKULL = [
  '..bbbbb..',
  '.bbbbbbB.',
  'bbbbbbbbB',
  'b00bb00bB',
  'b00bb00bB',
  'bbbb0bbbB',
  '.bbbbbbB.',
  '..b.b.B..',
];

export const SKULL_SMALL = [
  '.bbb.',
  'b0b0B',
  'bbbbB',
  '.b.B.',
];

export const COG = [
  '...gg...',
  '.g.gg.g.',
  '..gGGg..',
  'ggG00Ggg',
  'ggG00Ggg',
  '..gGGg..',
  '.g.gg.g.',
  '...gg...',
];

/** A candle on a gold holder: three flame frames, 5 × 13 each, laid out left to right. */
export const CANDLE_FRAMES = [
  [
    '..f..',
    '.fFf.',
    '.fbf.',
    '..F..',
    '..0..',
    '.wwB.',
    '.wwB.',
    'wwwB.',
    '.wwB.',
    '.wwB.',
    '.wwB.',
    'GgggG',
    '.GgG.',
  ],
  [
    '.f...',
    '.Ff..',
    '.fbf.',
    '..F..',
    '..0..',
    '.wwB.',
    '.wwB.',
    'wwwB.',
    '.wwB.',
    '.wwB.',
    '.wwB.',
    'GgggG',
    '.GgG.',
  ],
  [
    '...f.',
    '..fF.',
    '.fbf.',
    '..F..',
    '..0..',
    '.wwB.',
    '.wwB.',
    'wwwB.',
    '.wwB.',
    '.wwB.',
    '.wwB.',
    'GgggG',
    '.GgG.',
  ],
];

/** The frames side by side, for a stepped CSS animation over background-position. */
export function sheet(frames: string[][]): string[] {
  return frames[0].map((_, y) => frames.map((f) => f[y]).join(''));
}
