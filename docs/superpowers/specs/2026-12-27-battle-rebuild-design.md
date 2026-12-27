# Battle page rebuild: design and plan

Approved by the owner in conversation on 2026-12-27, after the first real game with the app.

## Why

At the table the battle page was only usable for wounds, and poor at that. Returning a wound was a
hidden long press; undo covered only Next phase and vanished on the next tap; units' weapons and
rules were not shown, so players read them in the Codex; the wound chart was only in the Codex; and
stepping through nine phases stopped mattering part-way through the game.

**Goal:** a player can run their whole turn from the battle page without opening the Codex.

**Not goals:** syncing phones, tracking the enemy army, resolving attacks or rolling dice for them,
applying cover, range or weapon special rules automatically, stratagem handling.

**A failure even if it works:** a page that needs more taps, or shows everything at once again.

## Approaches

1. **List plus a page per unit (chosen).** Short rows; everything about one unit on its own page.
2. Keep one long page with collapsible cards. Less change, but losing your place is the complaint.
3. A guided phase-by-phase flow. Dropped: the group stopped using phases mid-game.

## What it does

- **List:** one row per unit with wounds left, models left, wargear (dearest first), markers and
  Priority. Destroyed units go last and still open. Turn, Stratagem Points, Warp and VP on top.
- **Unit page:** stats, wounds, target Toughness, shooting, melee, upgrades and abilities, markers,
  Priority and order numbers. Weapons are the ones living models carry, with swaps and GM changes.
- **Wounds:** minus and plus buttons on every model. No long press.
- **Undo:** always on screen on both pages, up to 50 steps, kept with the saved game, and says what
  it will undo. Covers wounds, markers, Priority, points, VP and New turn.
- **Hit and wound numbers:** Hit is SR (CR for melee) after Broken, Suppressed and GM changes, less
  the weapon's Hit value. Wound is the chart at the weapon's S (melee adds the model's S) against
  the chosen T. Over 10 means it cannot. The page says cover, range and weapon rules are not included.
- **Wound chart:** opens over the page from the bottom bar, or from any weapon's Wound number.
- **Phases:** no stepping. A guide on the New game screen and behind a Phases button.
- **New turn:** end-of-turn marker clean-up, reset Priority, Advanced and Regrouping, then +1
  Stratagem Point and Warp Charges, and +1 Rattled for each unit still Broken; lists what changed.
  If any tokens are untested it asks first, because the rules test them before markers clear.
  Turn 1 starts with its Stratagem Point and Warp Charges, and reminds psykers to roll their 1D6s.
- **Order:** one Priority roll gives Leader/Move (Ld), Charge/Combat (Int), Command/Shoot (Cmd).

## Constraints

- Games saved before this change must still open.
- Tap targets 44 px; DESIGN.md rules (crimson acts, gold marks what changed); works offline.
- Rules are shown as written; nothing is invented.
- Nothing goes live until the owner has seen screenshots.

## Plan (built inline, on branch `battle-rebuild`)

1. `src/lib/domain/battle.ts`: drop `phase`, `advancePhase`, `battleOrder`; add `history`, `record`,
   `undoLast`, `newTurn`, `turnOrder`, `unitsInPlay`. Saved-game schema: `history` defaults to `[]`.
2. `src/lib/domain/attacks.ts`: `attackLines(unit, state, codex, toughness)` gives ranged and melee
   lines; `wargear(unit, state, codex)` gives the row summary.
3. `src/lib/ui/WoundChartPanel.svelte`, shared by the Codex page and battle.
4. `src/routes/battle/`: `UnitRow`, `UnitPage`, `WoundTiles`, `AttackList`, `Markers`,
   `PriorityPicker`, `PhaseGuide`, `BattleTools`; rewrite `BattleBoard`; remove `UnitCard`, `PhaseBar`.
5. Browser tests for each complaint, README, screenshots.

**Watch for:** an old saved game with no history; + on a dead model in a destroyed unit; undo of New
turn restoring every unit; a squad whose Sergeant is dead still listing his weapons; a GM unit with
no wargear; weapons with several profiles.
