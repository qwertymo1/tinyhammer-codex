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

## Overview

**Creative North Star: "The Field Reliquary"**

The app is a dark iron reliquary that opens onto parchment pages. Iron is quiet chrome: near-black grounds, hairline seams, bone-white labels, nothing that competes with the words. Parchment is where the rules live: a warm leaf with iron-gall ink, set in a book face, shown only where something is meant to be read rather than operated. Two accents carry all the meaning: crimson acts (primary actions, wounds, destructive and problem states) and tarnished gold points (what is selected, what has changed, what the tally is).

It is built for one hand at a game table in mixed light. Density is moderate and tap-first: every control is at least 44px, lists are full-width rows of 52px, and the rhythm comes from hairline rules rather than cards floating in space. Gothic display type is rationed to screen titles and chapter heads, so the grimdark register comes through without costuming the controls. The system refuses the generic dark-mode dashboard and fantasy clutter alike: no glass, no gradients, no glows, no Games Workshop marks or trade dress.

**Key Characteristics:**
- Iron chrome in five near-black steps, separated by 1px iron-line seams.
- Parchment leaves only for rules prose and reference results.
- Crimson acts; gold points. Nothing else is accented.
- Blackletter for titles and chapter heads only; humanist sans with lining tabular numerals for everything operable.
- 44px touch floor on every interactive element.
- 4px corners on plates and controls; pills for toggles and chips.
- A 16-bit pixel-art layer (owner request, December 2026): a scene heads each tab, gold pixel frames with skull and cog medallions mark each screen's primary list, iron pixel plates carry the battle cards, and a pixel skull leads every section title. The art frames the words; it never sits behind them.

## Colors

A warm, almost monochrome iron-and-bone palette with one red and one gold, plus a parchment-and-ink pair reserved for reading.

### Primary
- **Reliquary Crimson** (crimson): the primary action fill (Next phase, Open the Wound Chart), filled wound pips, the picked cell of the wound chart, the outline of warning steppers and unclear-in-source notes. Hover deepens to **Lit Crimson** (crimson-hover), which is also the primary button's border.
- **Wound Text Crimson** (crimson-text): crimson lifted for legibility on iron; used for destructive button labels, warning badges, a warning stepper's value, empty wound pip rings and confirm-delete copy. On parchment the base crimson is used instead.

### Secondary
- **Tarnished Gold** (gold): the pointer colour. Active tab and its pixel marker, focus outlines and focused field borders, selected chips, flags and priority numbers, stats that differ from the printed datasheet, the activation-order box, point and victory-point figures, section labels, and text selection.
- **Dim Gold** (gold-dim): a quieter gold for framing rather than pointing: the scene's bottom rule, the VP box and battle-notes border, option bullets.

### Tertiary
- **Mustered Green** (good): a single satisfied-state mark in the force-organization panel. Not an accent; do not spread it.

### Neutral
- **Pit Iron** (iron-0): deepest ground; tab bar, phase bar, input wells, sticky table headers.
- **Ground Iron** (iron-1): the page ground and header; destroyed unit plates and inline definitions.
- **Panel Iron** (iron-2): plates, stat tables, steppers, the bottom sheet.
- **Raised Iron** (iron-3): resting buttons and chips; pressed-row and highlighted-column fill.
- **Worn Iron** (iron-4): button hover, stepper press, disabled stepper glyphs, scrollbar thumb.
- **Seam** (iron-line): every 1px border and row divider on iron.
- **Bone** (bone): primary type on iron.
- **Muted Bone** (bone-muted): secondary type, row meta counts, quiet buttons.
- **Faint Bone** (bone-faint): placeholders, inactive tab labels, column headers, hints.
- **Parchment** (parchment): the leaf ground for rules text, the wound chart result and the loadout guide.
- **Parchment Rule** (parchment-line): the leaf's border and every hairline inside it (section breaks, table rows), and the two rules framing the Codex "At the table" block on iron.
- **Iron-Gall Ink** (ink), **Faded Ink** (ink-muted), **Gilt Ink** (ink-gold): body, secondary and emphasis type on parchment. Gilt Ink is gold's stand-in on the leaf (table headers, glossary terms, stratagem costs).

### Named Rules
**The Crimson Acts, Gold Points Rule.** Crimson marks what a tap will do or what has gone wrong; gold marks where you are, what you picked and what has changed. A colour never does the other's job, and no third accent is introduced.

**The Changed Value Rule.** Any stat that differs from the printed codex value, whether from a GM override or a battle effect, is drawn in gold. Unchanged values stay bone.

**The Ink Swap Rule.** On parchment, gold becomes Gilt Ink and crimson-text becomes base crimson. Bright iron accents never sit on the leaf.

## Typography

**Display Font:** Grenze Gotisch (with Alegreya, serif)
**Body Font:** Alegreya Sans (with system-ui, sans-serif)
**Prose Font:** Alegreya (with Georgia, serif)

**Character:** A condensed blackletter supplies the gothic register in a few words per screen; the Alegreya superfamily does the work, sans for anything tapped or counted and serif for anything read at length.

### Hierarchy
- **Display** (Grenze Gotisch 700, 1.875rem, 1.15): the screen title in the sticky header (Codex, Muster, a game's name).
- **Headline** (Grenze Gotisch 700, 1.5rem, 1.15): chapter heads. Sub-screen headers with a back arrow, section heads on a leaf and on unit sheets (Wargear, Options), the current phase name, bottom-sheet titles (at 600).
- **Title** (Alegreya Sans 800, 1.25rem, 1.2): names inside operable plates, such as a unit card's name.
- **Body** (Alegreya Sans 400, 1.0625rem, 1.45): all UI text, rows and values. Buttons and chips run 700 at 0.9375rem; stat values 700 at 0.9375rem.
- **Prose** (Alegreya 400, 1.0625rem, 1.55): rules text on parchment leaves, inline definitions, weapon notes (italic). Tables and subheads inside prose switch back to Alegreya Sans.
- **Label** (Alegreya Sans 800, 0.8125rem, 0.12em, uppercase): section labels over list groups, in gold. Column heads and stepper labels use the same size at 0.04 to 0.08em tracking.
- **Numeral** (Alegreya Sans 800, 2.75rem, 1): the army points total. Unit points use 1.875rem 800; both in gold.

### Named Rules
**The Titles Only Rule.** Grenze Gotisch is for screen titles and chapter heads, never for labels, buttons, stats, body or prose. If it can be tapped or counted, it is Alegreya Sans.

**The Lining Numbers Rule.** The whole document sets `font-variant-numeric: lining-nums tabular-nums`. Points, wounds, stats and steppers must align in columns; never override this with old-style figures.

**The Leaf Is Serif Rule.** Rules prose is Alegreya only on parchment (or in an inline definition). UI copy on iron stays sans.

## Layout

Single column, mobile first, full-bleed. A sticky 52px header (plus safe-area inset) sits at the top; a fixed 60px four-tab bar (plus safe-area inset) sits at the bottom. Secondary sticky strips pin directly beneath the header: the Codex search well, the chapter jump bar, the battle phase bar. Anchor targets scroll-margin past the header.

Lists are edge-to-edge rows (52px minimum, 0.5rem by 1rem padding) divided by 1px seams, introduced by a gold section label with 1.5rem above it. Detail pages cap their content at 40rem and centre it with 1rem padding. Plates and leaves inset 0.75rem from the screen edge. Spacing follows a 4px-based scale (0.25, 0.5, 0.75, 1, 1.5, 2, 3rem); gaps inside plates are 0.75rem, between page blocks 0.75 to 1rem. No breakpoints: wider screens get the same column, capped.

## Elevation & Depth

Mostly flat, layered by tone: depth comes from the five iron steps and 1px seams, not from shadow. Two shadows exist and both are structural. A short plate shadow lifts things that are objects on the table (parchment leaves, battle unit plates, the wound chart result, the sticky add-unit button); a long upward shadow separates the bottom sheet from the page. The sheet backdrop dims to a warm near-black at 60%.

### Shadow Vocabulary
- **Plate** (`box-shadow: 0 2px 6px rgb(0 0 0 / 0.45)`): leaves, unit plates, floating sticky actions.
- **Sheet** (`box-shadow: 0 -8px 24px rgb(0 0 0 / 0.55)`): the bottom sheet only.

### Named Rules
**The No Glow Rule.** No glows, gradients, blurs or glass. Selection is shown with gold borders and fills, never light. Pixel art may step between flat colours and use a 2 × 2 ordered dither, as 16-bit art does; that is drawing, not a gradient.

## Pixel Art

Original art, drawn in code: each sprite is a grid of characters mapped to the art palette (`src/lib/art/palette.ts`: the iron, bone, gold and crimson tokens plus stone highlights, candle flame and stained-glass amber) and rendered to SVG with one rect per colour run and crisp edges (`src/lib/art/pixel.ts`). Scenes are composed with a small grid helper (`src/lib/art/grid.ts`) from shared shapes (`src/lib/art/sprites/common.ts`: stone wall, vault and cornice, flagstones, cog, banner).

- **Scenes** (`src/lib/ui/Scene.svelte`): one per tab home only (Codex cathedral nave with a cog rose window over a skull altar; Muster armoury of banners, weapon racks and braziers; Battle ruined battlefield under a smouldering horizon; Settings machine shrine of cogs and pipework). 224 × 48 art pixels at a whole-number 3× scale (144px tall), centred and cropped at the sides, so pixels stay square and the art fills the widest content column. Sub-screens keep the slim header. A 2px Dim Gold rule hands the scene off to the iron header.
- **Animated sprites:** candles and fires flicker in three stepped frames (0.9s and 0.6s), always inside the central 360px so no screen width cuts them. Under reduced motion they hold still on their first frame.
- **Frame** (`src/lib/ui/Frame.svelte`): a 10px mitred gold-and-iron pixel edge (border-image) with 22px medallions over the corners, skulls above and cogs below. Used once per screen, on its primary list or panels (At the table; Your armies; Games on this phone; Settings' Import and Backup).
- **Iron plate** (`.px-plate`): an 8px bevelled iron edge with gold corner rivets for battle unit cards and the resource bar; square corners.
- **Ornaments:** every section title opens with a pixel skull and runs out in a hairline gold rule; bottom sheets carry gold battlements on their top edge; the active tab wears a 44 × 4px pixel marker.
- **Never:** art behind text, Games Workshop insignia (no aquila, no half-skull cog), single-pixel checker dither at 3× (it reads as mesh), or decoration on sub-screens where play happens.

## Shapes

Square-ish and hard-edged. Plates, buttons, fields, steppers, stat tables and leaves share one 4px corner. Toggles that read as tokens (ability chips, battle flags, jump links, badges) are full pills. The bottom sheet's top edge is a row of pixel battlements, square-cornered like everything else. Wound pips are 12px circles: hollow crimson ring when lost, filled crimson when standing. A removed model's box turns dashed; a non-weapon wargear item is a dashed plate. Option bullets are small rotated gold-dim squares.

## Components

### Buttons
Solid and blunt, sized for a thumb.
- **Shape:** gently squared (4px), minimum 44px tall, 1rem horizontal padding, Alegreya Sans 700 at 0.9375rem with 0.02em tracking.
- **Default:** Raised Iron fill, Seam border, Bone label. Hover to Worn Iron; press to Panel Iron; disabled at 45% opacity.
- **Primary:** Reliquary Crimson fill with Lit Crimson border; hover to Lit Crimson. One per view: the turn-advancing or tool-opening action.
- **Quiet:** transparent with Muted Bone label; hover fills Raised Iron and brightens to Bone. Used for close, cancel, show/hide.
- **Danger:** default button with Wound Text Crimson label; destructive actions confirm inline before acting.
- **Transitions:** background and border colour, 150ms on the shared ease-out.

### Chips
- **Style:** pill, 44px tall, Raised Iron fill (ability chips) or transparent (flags, jump links), Seam border, 0.9375rem 700.
- **State:** selected or open turns border and label Tarnished Gold; flags add a Raised Iron fill. Priority number chips are 4px squares that fill solid gold with Pit Iron numerals when chosen.

### Badges
Small outlined pills (1px currentColor, 0.8125rem 700): "Unclear in source" in crimson with an alert glyph, linking to Questions for the GM; "GM change" in gold; warnings in crimson; neutral info in Muted Bone.

### Cards / Containers
- **Corner Style:** 4px; battle unit plates are square inside their pixel edge.
- **Background:** Panel Iron plates on Ground Iron; destroyed plates drop to Ground Iron at 80% opacity.
- **Shadow Strategy:** Plate shadow on battle unit plates; flat everywhere else on iron.
- **Border:** 1px Seam; battle plates use the iron pixel plate edge, primary lists the gold pixel Frame (see Pixel Art).
- **Internal Padding:** 0.75rem (0.5rem inside a pixel plate edge).

### Inputs / Fields
- **Style:** Pit Iron well, 1px Seam, 4px corners, 44px minimum (the Codex search well is 48px with a leading search glyph).
- **Focus:** border turns Tarnished Gold, and a wrapping search well tints its glyph gold too; no glow. Caret is gold. Elsewhere focus-visible is a 2px gold outline at 2px offset.

### Navigation
- **Header:** sticky Ground Iron bar with a Seam underline; Grenze title left, optional 44px back arrow and icon actions.
- **Tab bar:** fixed Pit Iron bar, four equal columns, drawn 24px line icons (bound book, banner, crossed blades, gear) over 0.8125rem 700 labels in Faint Bone. The active tab is gold with a pixel marker on its top edge.
- **Jump bar:** a sticky, horizontally scrolling row of pill links for long chapters.

### Stepper
A Panel Iron plate holding a label and 44px minus and plus targets around a 1.25rem 800 value. A compact variant stacks an uppercase label above the controls for two-up grids. A warning stepper with a non-zero value takes a crimson border and crimson-text value.

### Stat Table
A twelve-column characteristics grid on Panel Iron: Faint Bone column heads, 700 values centred in tabular figures, model names in 800 above each row. Changed values are gold.

### Parchment Leaf
The reading surface: Parchment ground, Parchment Rule border, 4px corners, Plate shadow, 1.5rem by 1rem padding, inset 0.75rem from the screen. Sections inside are split by a Parchment Rule hairline with 2rem above; heads are Grenze Gotisch; prose tables rule their rows in Parchment Rule with Gilt Ink headers; glossary terms carry a dotted underline in Gilt Ink and open their definition in a sheet.

### Bottom Sheet
A native dialog rising from the bottom (220ms ease-out from 24px below), Panel Iron, square corners, gold pixel battlements along the top edge, Sheet shadow, max 85dvh, Grenze title with a quiet close button.

### Unit Plate (Battle)
An iron plate per unit: gold activation-order box (48px, 4px corners), unit name and OS line, stat table, a row of model boxes each holding wound pips (tap removes a wound, long-press restores), a two-up grid of compact steppers, then pill flags.

### The At-the-Table Block
On the Codex home, the four table-side lookups (Wound Chart, Units by role, Weapons, Stratagems) sit inside the gold pixel Frame under their own section title, marking them as the pages you reach for mid-game.

## Do's and Don'ts

### Do:
- **Do** keep every tappable element at least 44px in both dimensions; list rows are 52px.
- **Do** use Grenze Gotisch only for screen titles and chapter heads (header, leaf and sheet heads, phase name).
- **Do** set every number in Alegreya Sans with lining tabular figures.
- **Do** put rules prose on a parchment leaf in Alegreya, with Gilt Ink and base crimson as its only accents.
- **Do** draw the current selection, focus and every changed value in gold, and keep crimson for primary, destructive and problem states.
- **Do** separate iron surfaces with 1px Seam borders and tonal steps before reaching for shadow.
- **Do** frame the Codex "At the table" lookups with Parchment Rule hairlines.

### Don't:
- **Don't** set labels, buttons, stats or body copy in Grenze Gotisch.
- **Don't** use glass, gradients, glows or blur; selection is a gold border or fill.
- **Don't** introduce a third accent or use gold for an action or crimson for a selection.
- **Don't** put bright gold or crimson-text on parchment; swap to Gilt Ink and base crimson.
- **Don't** use Games Workshop logos, art, fonts or trade dress, or the word "Warhammer".
- **Don't** round plates or controls beyond 4px; pills are only for chips, flags, jump links and badges.
