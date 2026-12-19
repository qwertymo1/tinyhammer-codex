# Tinyhammer Codex v2: faction codexes, 16-bit look, rules answers

Short design, approved by the owner on 2026-12-18 ("full scenes, sounds right, go ahead").

## Intent

The GM plans more armies (Orks, Necrons, ...). Each must live in its own codex that is easy to add
without touching the others. The owner wants more visual flair: 16-bit pixel art with gothic
churches, skulls, candles and cogs in backgrounds and borders, as close to the 40k feel as possible
(friend group only). Fonts stay. The GM answered the nine open rules questions; the app must use
the answers. Players should know when a rules update has arrived.

## Goals

1. **Faction codexes.** `data/core/` holds what every army shares: core rules chapters, glossary,
   wound chart, missions, shared weapons (Close Combat Weapon), core stratagems, GM questions.
   `data/factions/<id>/` holds one army: `faction.json` (id, name), `rules/*.md`, `units/*.json`,
   `weapons.json`, `stratagems.json`, optional `glossary.json`. Folders starting with `_` are
   ignored, so `data/factions/_template/` can show the shape. Adding Orks = copy the template.
   Each army in Muster belongs to one faction; the Codex has a faction switcher (shown when there
   is more than one); search covers core + the chosen faction. Saved armies, games and share codes
   without a faction load as Astartes.
2. **16-bit look, option A "full scenes".** Each tab header carries a pixel-art scene (Codex:
   cathedral nave with rose window; Muster: armoury with banners; Battle: ruined battlefield with
   fires; Settings: machine shrine with cogs). Candles flicker (stepped frames; still under
   reduced motion). Panels and cards get pixel frames with skulls and cogs at the corners; section
   dividers become pixel ornaments. Rules text stays on solid parchment and all text keeps 4.5:1
   contrast; art never sits behind body text. The art is original, drawn in code as pixel grids
   (crisp at any size, small, no paid credits), not Games Workshop logos or artwork. One mockup
   screen goes to the owner for approval before the rollout.
3. **Rules answers.**
   - Attack sequence text: hit roll, then an armour save per successful hit, then a wound roll per
     failed save, then damage (as the GM stated, save before wound).
   - Broken/Suppressed worsen SR/CR (4+ becomes 5+): confirmed; the Unclear badge goes.
   - Options marked x2 (`costNote: "x2"`): wargear taken through them that is not the model's
     original equipment costs double. Points = 2 x cost(new) - cost(replaced).
   - Librarian: Smite is the only psychic power for now. Terminator prices are for Terminator
     Armour Librarians (as assumed).
   - New weapon rules: Melta X, Precision, Ammo X, Psychic (Force Weapon power), Unwieldy
     (Meltabomb), Advantage (`*` on a value: roll one extra die per `*`).
   - Twin-linked = cost x1.5 rounded down + Twin-linked ability (data already matches). Twin =
     cost x2 and doubled A of the ranged weapon.
   - AV is dropped. Close Combat Weapon: R 1", A +0, Melee, Hit +0, AP 0, S +0, D 1, cost 0, shared
     by all factions. Omega Twin Plasma Cannon: R 18", A 4, Heavy, Hit +0, AP -5, S 9, D 1,
     Overcharged, Twin-linked, cost 45. Relic Shield rules come from Other Wargear on Terminator
     sheets.
   - Answered questions leave the GM questions list.
4. **Update bar.** When a new version has downloaded, a bar says "New rules available" with a
   Reload button.

## Non-goals

No new armies' data now (only the structure and template). No change to fonts, tabs or flows.

## Anti-goals

Art that hurts table legibility; slow phones; anything copied from Games Workshop.

## Approaches

- Faction split: (a) folders per faction plus core, merged into a per-faction Codex view so domain
  code is unchanged (chosen: smallest change, easiest for the GM to copy); (b) one file per
  faction (rejected: huge files to edit on GitHub); (c) faction field on every unit in one folder
  (rejected: armies would not separate cleanly).
- Art: (a) hand-authored pixel grids rendered to SVG in code (chosen: crisp, tiny, versioned,
  free); (b) AI-generated pixel art (rejected for now: paid credits, inconsistent style, heavy).
- Update bar: switch the service worker to prompt mode so the app knows when an update is ready
  (chosen) vs. silent auto update (current; users cannot tell).

## Left to the builder

Exact scenes and sprite designs (within the motifs), palette for the art (must sit with the
existing iron/bone/crimson/gold tokens), how Codex search ranks core vs faction entries.
