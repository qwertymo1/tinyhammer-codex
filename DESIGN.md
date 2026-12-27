---
name: Tinyhammer Codex
description: A field codex carried into battle; dark iron chrome that opens onto parchment pages.
colors:
  iron-0: "#0b0908"
  iron-1: "#110e0c"
  iron-2: "#1a1612"
  iron-3: "#241f19"
  iron-4: "#322b23"
  iron-line: "#3d352b"
  bone: "#ece4d4"
  bone-muted: "#a89c86"
  bone-faint: "#908573"
  parchment: "#e8dcc2"
  parchment-line: "#b9a57d"
  ink: "#22190f"
  ink-muted: "#5b4932"
  ink-gold: "#6e4f12"
  crimson: "#9e1b24"
  crimson-hover: "#b4232d"
  crimson-text: "#e0646a"
  gold: "#c9a14a"
  gold-dim: "#8a6d2e"
  good: "#8fb27a"
typography:
  display:
    fontFamily: "Grenze Gotisch, Alegreya, serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Grenze Gotisch, Alegreya, serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.2
    fontFeature: "\"lnum\" 1, \"tnum\" 1"
  body:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "\"lnum\" 1, \"tnum\" 1"
  prose:
    fontFamily: "Alegreya, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 800
    lineHeight: 1.45
    letterSpacing: "0.12em"
  numeral:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "\"lnum\" 1, \"tnum\" 1"
rounded:
  plate: "4px"
  pill: "999px"
  sheet: "0px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
components:
  button:
    backgroundColor: "{colors.iron-3}"
    textColor: "{colors.bone}"
    rounded: "{rounded.plate}"
    padding: "0 1rem"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.iron-4}"
  button-primary:
    backgroundColor: "{colors.crimson}"
    textColor: "{colors.bone}"
    rounded: "{rounded.plate}"
    padding: "0 1rem"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.crimson-hover}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.bone-muted}"
    rounded: "{rounded.plate}"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.iron-3}"
    textColor: "{colors.crimson-text}"
    rounded: "{rounded.plate}"
    height: "44px"
  field:
    backgroundColor: "{colors.iron-0}"
    textColor: "{colors.bone}"
    rounded: "{rounded.plate}"
    padding: "0 0.75rem"
    height: "44px"
  row:
    textColor: "{colors.bone}"
    padding: "0.5rem 1rem"
    height: "52px"
  chip:
    backgroundColor: "{colors.iron-3}"
    textColor: "{colors.bone}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.iron-3}"
    textColor: "{colors.gold}"
    rounded: "{rounded.pill}"
  stepper:
    backgroundColor: "{colors.iron-2}"
    textColor: "{colors.bone}"
    rounded: "{rounded.plate}"
    height: "44px"
  plate:
    backgroundColor: "{colors.iron-2}"
    textColor: "{colors.bone}"
    rounded: "{rounded.plate}"
    padding: "0.75rem"
  leaf:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.ink}"
    typography: "{typography.prose}"
    rounded: "{rounded.plate}"
    padding: "1.5rem 1rem"
  sheet:
    backgroundColor: "{colors.iron-2}"
    textColor: "{colors.bone}"
    rounded: "{rounded.sheet}"
  tab-bar:
    backgroundColor: "{colors.iron-0}"
    textColor: "{colors.bone-faint}"
    height: "60px"
  header:
    backgroundColor: "{colors.iron-1}"
    textColor: "{colors.bone}"
    typography: "{typography.display}"
    height: "52px"
---

# Design System: Tinyhammer Codex

<!-- impeccable:design-map -->
Name: Tinyhammer Codex
Colors: primary: crimson #9e1b24; secondary: gold #c9a14a; tertiary: good #8fb27a; neutral: iron-0 #0b0908; primary: crimson-hover #b4232d; primary: crimson-text #e0646a; secondary: gold-dim #8a6d2e (+13 more in the sidecar)
Fonts: Grenze Gotisch (display, headline); Alegreya Sans (title, body, label, numeral); Alegreya (prose)
Spacing: 1 0.25rem, 2 0.5rem, 3 0.75rem, 4 1rem, 5 1.5rem, 6 2rem, 7 3rem
Radius: plate 4px, pill 999px, sheet 0px
North Star: "The Field Reliquary"
Rules:
- The Crimson Acts, Gold Points Rule. Crimson marks what a tap will do or what has gone wrong; gold marks where you are, what you picked and what has changed.
- The Changed Value Rule. Any stat that differs from the printed codex value, whether from a GM override or a battle effect, is drawn in gold.
- The Ink Swap Rule. On parchment, gold becomes Gilt Ink and crimson-text becomes base crimson.
- The Titles Only Rule. Grenze Gotisch is for screen titles and chapter heads, never for labels, buttons, stats, body or prose.
- The Lining Numbers Rule. The whole document sets `font-variant-numeric: lining-nums tabular-nums`.
- The Leaf Is Serif Rule. Rules prose is Alegreya only on parchment (or in an inline definition).
- The No Glow Rule. No glows, gradients, blurs or glass.
Elevation:
- Plate: 0 2px 6px rgb(0 0 0 / 0.45)
- Sheet: 0 -8px 24px rgb(0 0 0 / 0.55)
Don't:
- Don't set labels, buttons, stats or body copy in Grenze Gotisch.
- Don't use glass, gradients, glows or blur; selection is a gold border or fill.
- Don't introduce a third accent or use gold for an action or crimson for a selection.
- Don't put bright gold or crimson-text on parchment; swap to Gilt Ink and base crimson.
- Don't use Games Workshop logos, art, fonts or trade dress, or the word "Warhammer".
- Don't round plates or controls beyond 4px; pills are only for chips, flags, jump links and badges.
Do:
- Do keep every tappable element at least 44px in both dimensions; list rows are 52px.
- Do use Grenze Gotisch only for screen titles and chapter heads (header, leaf and sheet heads, turn number).
- (+5 more)
Map: src/lib/art/palette.ts
Map: src/lib/art/pixel.ts
Map: src/lib/art/grid.ts
Map: src/lib/art/sprites/common.ts
Map: src/lib/ui/Scene.svelte
Map: src/lib/ui/Frame.svelte
Full: .impeccable/design-full.md (read a section when you need its detail)
