import type { Palette } from "./pixel";

/**
 * The art's own palette: the app's iron, bone, gold and crimson, plus stone highlights, candle
 * flame and stained-glass amber. One character per colour; `.` is transparent.
 */
export const ART: Palette = {
  "0": "#0b0908", // iron-0
  "1": "#110e0c", // iron-1
  "2": "#1a1612", // iron-2
  "3": "#241f19", // iron-3
  "4": "#322b23", // iron-4
  "5": "#3d352b", // iron-line
  "6": "#54483a", // stone
  "7": "#6e604c", // stone highlight
  G: "#8a6d2e", // gold-dim
  g: "#c9a14a", // gold
  h: "#e2c47a", // gold highlight
  R: "#5c1016", // deep crimson
  r: "#9e1b24", // crimson
  c: "#c23a35", // lit crimson glass
  a: "#b86e1e", // amber glass
  B: "#a89c86", // bone-muted
  b: "#ece4d4", // bone
  w: "#d9c9a6", // wax
  F: "#e07a2e", // flame
  f: "#f2c86a", // flame core
};
