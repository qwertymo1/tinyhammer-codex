# Faction Codexes, 16-bit Look and Rules Answers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the data into core + per-faction codexes, apply the GM's rules answers, add an update-ready bar, and give the app a 16-bit pixel-art gothic look.

**Architecture:** Data moves to `data/core/` and `data/factions/<id>/`; the loader builds one merged `Codex` view per faction so all domain code keeps taking a `Codex`. Armies carry a `faction`. Pixel art is authored as character grids in TypeScript and rendered to SVG (data URIs / inline), drawn crisp with `shape-rendering: crispEdges`.

**Tech Stack:** Svelte 5 + TS, Vite 8, vite-plugin-pwa 2 (prompt mode, `virtual:pwa-register`), zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-18-factions-pixel-rules-design.md`

## Global Constraints

- Fonts unchanged (Grenze Gotisch titles only, Alegreya Sans UI, Alegreya prose).
- Text contrast >= 4.5:1; touch targets >= 44px; art never behind body text.
- Original art only: no Games Workshop logos, insignia or artwork.
- Old saved armies, games, backups and share codes (no `faction`) load as `astartes`.
- Data errors still fail the build naming file and field; `_`-prefixed faction folders are ignored.
- Unit tests read `test/fixture/data` (migrated to the new layout); e2e expectations come from live data.
- Commit attribution: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A saved army or game from before this change (no `faction`) opens, prices and plays as Astartes.
2. A share code from an old version imports as Astartes.
3. A faction folder with a typo (bad `faction.json`, unit in the wrong place) fails the build with the path.
4. A swap through an x2 option that is later swapped back to the original item costs nothing extra.
5. Reduced motion: candles and any animated art are still; no layout shift from art loading.

---

### Task 1: Faction data layout and loader

**Files:** move `data/*` into `data/core/` and `data/factions/astartes/`; add `data/factions/astartes/faction.json`, `data/factions/_template/` (faction.json, one example unit, empty lists, README.md); modify `src/lib/data/{types,validate,codex,readFiles}.ts`, `test/fixture/data` (same move), `src/lib/storage/schemas.ts`, `src/lib/domain/army.ts`, every `loadCodex()` caller.

**Interfaces:**
- Produces: `Faction { id: string; name: string }`; `Library { core: CoreData; factions: Record<string, FactionData> }`; `buildLibrary(raw): Library`; `codexFor(lib, factionId): Codex` (units/weapons/stratagems/rules/glossary = core + faction; missions, woundChart, questions from core); `loadLibrary()`, `loadCodex(factionId = 'astartes')` cached per id; `validateLibrary(raw): { errors }`.
- `Army.faction: string` (schema default `'astartes'`); `newArmy(name, faction)`.

- [ ] Step 1: Tests in `validate.test.ts`: a faction folder builds a codex with core + faction weapons; `_template` is ignored; unknown file under a faction is reported with its path; missing `faction.json` is reported. Run: fail.
- [ ] Step 2: Implement; move `data/` and `test/fixture/data` (git mv); all unit tests green against the fixture.
- [ ] Step 3: Storage test: an army/game/share code without `faction` parses with `faction: 'astartes'`. Fail, implement, pass.
- [ ] Step 4: `npm run check && npm test && npm run build && npm run e2e` pass. Commit "faction codex layout".

### Task 2: Faction in the UI

**Files:** `src/routes/codex/{CodexHome,state.svelte}.ts/svelte`, `src/routes/muster/{ArmyList,edit.svelte}.*`, `src/routes/battle/game.svelte.ts`, `src/routes/settings/Settings.svelte`.

- Codex: `codexUi.faction` (persisted in settings); a faction switcher row under search only when >1 faction; search index per faction.
- Muster: New army picks a faction when >1 (else Astartes directly); editors use `loadCodex(army.faction)`.
- Battle: games use `loadCodex(game.army.faction)`.
- [ ] Step 1: e2e `e2e/factions.spec.ts`: an old-format army seeded in localStorage (no faction) opens in Muster with its points and starts a game. Fail if needed, implement, pass.
- [ ] Step 2: Full gate. Commit "faction-aware screens".

### Task 3: Rules answers in the data

**Files:** `data/core/rules/02-combat.md` (attack sequence), `data/core/glossary.json` (Melta X, Precision, Ammo X, Psychic, Unwieldy, Advantage, Twin, Twin-linked wording), `data/core/weapons.json` (Close Combat Weapon), `data/factions/astartes/weapons.json` (Omega Twin Plasma Cannon; Meltabomb gains Unwieldy), Librarian sheet (Smite only note), Bikers sheet (drop AV `unclear`), Terminator sheets (Relic Shield rule from Other Wargear), `data/core/questions.md` (remove answered 1–9), `src/lib/data/known-gaps.json` (drop CCW, Omega, Relic Shield), BattleBoard legend (drop Unclear badge), README table paths.

- [ ] Step 1: Tests (live data, `units.test.ts`): Close Combat Weapon and Omega Twin Plasma Cannon resolve with cost 0 and 45; glossary has the six new rules; no `unclear` mentions AV. Fail, edit data, pass.
- [ ] Step 2: Full gate (e2e expectations recompute). Commit "GM rules answers".

### Task 4: Pricing rules (x2 options, Twin)

**Files:** `src/lib/data/types.ts` (`Item.doubled?: boolean`), `src/lib/data/weapons.ts`, `src/lib/domain/{points,army}.ts`, `LoadoutEditor.svelte`, `WeaponCard.svelte`, storage schema.

**Interfaces:** `resolveWeapon` returns `{ weapon, twinLinked, twin }` ("Twin X" with no exact weapon named that); `weaponCost`: twin = cost x2; `swapItem(unit, groupIdx, from, to, opts?: { doubled?: boolean })`; loadout cost counts a `doubled` item at 2x; swapping back to an original item clears `doubled`.

- [ ] Step 1: Tests (fixture): swap through an x2 option prices 2 x cost(new) - cost(old); swapping back restores the base price; "Twin Lascannon" costs 2x Lascannon and its card shows doubled A; Twin-linked unchanged. Fail, implement, pass.
- [ ] Step 2: LoadoutEditor passes `doubled` when the chosen line has `costNote: "x2"` and shows "x2" on those picks. Full gate. Commit "x2 and twin pricing".

### Task 5: Update-ready bar

**Files:** `vite.config.ts` (`registerType: 'prompt'`), `src/lib/ui/UpdateBar.svelte`, `src/App.svelte`, `src/env.d.ts` (pwa types).

- `registerSW({ onNeedRefresh })` shows "New rules available" + Reload (`updateSW(true)`).
- [ ] Step 1: Offline e2e still passes; add e2e that the bar is absent on a fresh load. Implement. Full gate. Commit "update-ready bar".

### Task 6: Pixel art engine and mockup (owner checkpoint)

Load the impeccable skill (refinement of the incumbent world; DESIGN.md exists). **Files:** `src/lib/art/pixel.ts`, `src/lib/art/pixel.test.ts`, `src/lib/art/palette.ts`, `src/lib/art/sprites/*.ts`, `src/lib/ui/Scene.svelte`, `src/lib/ui/Frame.svelte`.

**Interfaces:** `pixelSvg(grid: string[], palette: Record<string, string>, scale?: number): string` (one `<rect>` per horizontal run, `.` transparent); `pixelDataUri(...)`; `Scene` props `{ kind: 'cathedral' | 'armoury' | 'battlefield' | 'shrine', height?: number }`; `Frame` (pixel border via `border-image`, skull/cog corners).

- [ ] Step 1: `pixel.test.ts`: runs merge into one rect; transparent cells emit nothing; unknown palette key throws with the row/col. Fail, implement, pass.
- [ ] Step 2: Sprites: cathedral nave (arches, rose window, pillars), candle (3 flicker frames), skull, cog, border tiles. Codex home mockup with header scene + framed "At the table" block. Screenshot 390 and 360.
- [ ] Step 3: **Stop and show the owner the mockup screenshots.** Adjust until approved. Commit "pixel art engine and Codex mockup".

### Task 7: Rollout across the app

**Files:** Header (scene slot), each tab's home screen, UnitCard/panels (Frame), section dividers, TabBar accents, Sheet top edge, `DESIGN.md` + `.impeccable/design.json` (update).

- [ ] Step 1: Scenes on all four tabs (armoury, battlefield, shrine), frames on cards/panels/sheets, pixel dividers, reduced-motion still frames. Screenshots at 390/360 for every tab; contrast check.
- [ ] Step 2: impeccable finish review (subagent); apply material fixes; update DESIGN.md. Full gate. Commit "16-bit look".

### Task 8: Release

- [ ] README: "Adding a new army" (copy `_template`, edit `faction.json`, add units/weapons), updated data table paths, x2/Twin notes.
- [ ] Full gate; push; `gh run watch`; live screenshots of each tab. Final whole-branch review (fresh reviewer), one fix pass. Commit and push.
