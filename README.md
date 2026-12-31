# Tinyhammer Codex

A phone app for Tinyhammer games: the full rules, the Legiones Astartes roster, an army builder
with points and force-organization checks, and a battle tracker for wounds, tokens and markers.

Open it at **https://qwertymo1.github.io/tinyhammer-codex/**

## Install it on your phone

- **iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the menu, then **Install app** (or **Add to Home screen**).

Once installed it works with no signal. It picks up rule changes the next time you open it online.

Your armies and games are saved on your own phone only. Use **Settings > Export all** to save a
backup file, and **Restore backup** on another phone to move them. To give a friend one army, open
it in Muster, tap the icon at the top right, then **Share code**, and send them the code; they
paste it into **Settings > Import an army**.

## Using it at the table

- **Codex:** search any rule, weapon, unit or stratagem from the box at the top. Tap an underlined
  term to read its rule without leaving the page. The wound chart is under **Wound chart**.
- **Muster:** build an army. Points and force-organization warnings update as you go. Each unit has
  **GM changes** for on-the-fly stat, weapon or points changes; changed values show in gold.
- **Battle:** start a game from an army. The list shows every unit's wounds, wargear and markers;
  tap a unit for its own page, with **−** and **+** for each model's wounds, its weapons, abilities
  and markers. Set **Target Toughness** there and each weapon shows the roll it needs to hit and to
  wound (cover, range and weapon rules are yours to add). **Undo**, the **wound chart** and the
  **phases** are always at the bottom. **New turn** does the end-of-turn clean-up, adds Stratagem
  Points and Warp Charges and says what changed. Tap **VP** to score the mission.

## Editing the rules

Everything the app shows comes from the files in `data/`. To change a rule:

1. On GitHub, open the file in `data/` (see the table below), click the pencil icon.
2. Make the change, then click **Commit changes** (straight to `main`).
3. Wait about two minutes: the **Actions** tab shows the build and tests running.
4. On each phone, open the app while online. The new rules download in the background and a
   **New rules available** bar appears: tap **Reload** (or **Later** to finish your turn first).

If an edit breaks a file, the build fails, the live app stays as it was, and the failed run on the
**Actions** tab names the file and the field that is wrong. Fix the file the same way and commit
again.

| What | File |
|---|---|
| Core rules chapters (turn, combat, psychic, army construction, setup and missions) | `data/core/rules/01-…` to `05-….md` |
| Astartes rules (ATSKNF, Chapter Tactics, Special Issue Equipment, ammo, armory) | `data/factions/astartes/rules/10-astartes.md` |
| Weapon types, weapon special rules, universal special rules | `data/core/glossary.json` |
| Stratagems | `data/core/stratagems.json` |
| Wound chart (row = Strength 1–20, column = Toughness 1–20, `null` = cannot wound) | `data/core/wound-chart.json` |
| Mission and its scoring buttons | `data/core/missions/dawn-of-war.json` |
| Unit datasheets (stats, gear, options, upgrades, abilities, lists) | `data/factions/astartes/units/<unit>.json` |
| Astartes weapon profiles and costs (`aliases` = other spellings used on sheets) | `data/factions/astartes/weapons.json` |
| Weapons every army can use (Close Combat Weapon) | `data/core/weapons.json` |
| What changed screen and update log | `data/updates.json` |
| Questions for the GM | `data/core/questions.md` |

Renaming a weapon: keep the old name in its `aliases` list, so armies already saved on phones
still find it and keep their points. Renaming or removing a unit (or one of its model types) is
safe: saved armies keep the version they were built with and show "No longer in the codex".

Rule pages are Markdown: `# ` is the chapter title and each `## ` heading becomes its own
searchable section.

### The update log

After an update, every phone opens on **What changed** and waits for **Got it**. The text comes from
`data/updates.json`, newest entry first. **Every rules change needs an entry**, or the build fails
and nothing goes live. Editing on GitHub's website: commit the rule first (that build fails, which is
fine), then add the entry to `data/updates.json` and commit it; both go live together.

```json
{
  "id": "2026-12-31",
  "date": "2026-12-31",
  "title": "12.31.26 rules",
  "rules": [{ "name": "Rhino APC", "unit": "rhino-apc", "changes": ["Points 40 → 45"] }],
  "app": ["Only for changes to the app itself"]
}
```

- `id` must be new; it is normally the date (add `-2` for a second update that day). Never change an old one.
- `unit` (the datasheet's file name) or `weapon` (its name) lets the app tell players which of their
  armies are touched. Leave both out for a general rule.
- Write for a player: old value → new value, no code words.

Saved armies follow datasheet changes on their own. Where a change clashes with a player's choices,
the unit is marked **Needs a decision** and they pick the fix on its page. Keep a unit's `id` when
changing its sheet, or saved armies cannot follow it.

### Points rules the app applies

- **x2 options.** An option line on a datasheet with `"costNote": "x2"` doubles the cost of
  wargear taken through it (picked from a list that line names). The pick shows an **x2** tag.
  Swapping back to the item that slot started with costs nothing extra; another copy of gear the
  model already carries elsewhere, taken through x2, is still doubled.
- **Twin-Linked X** costs the weapon's `tlCost`, or 1.5× its cost rounded down, and re-rolls
  failed hits. **Twin X** costs double and doubles the attacks of a ranged weapon. Neither needs
  its own entry in `weapons.json`: the app finds X.

### Adding a new army

Each army has its own folder in `data/factions/`; everything in `data/core/` is shared by all of
them.

1. Make a copy of `data/factions/_template/` named after the army, for example
   `data/factions/orks/`. On GitHub's website, folders are made by naming files: use **Add file →
   Create new file**, type `data/factions/orks/faction.json` as the name, paste in the template's
   `faction.json`, commit, and repeat for each file you need.
2. In the copy's `faction.json`, set `"id"` to the folder name (`"orks"`) and `"name"` to how it
   should read in the app (`"Orks"`).
3. Add one file per datasheet in `units/`, the army's weapons in `weapons.json`, any army-only
   stratagems in `stratagems.json` and army rules as Markdown in `rules/`. Delete the example unit
   and weapon. The Astartes folder is the worked example to copy from.
4. Commit. The build checks every file; a mistake fails the build with the file and field named.

Once there is more than one army, the Codex shows a switcher, **New army** asks which army to
build, and each army's units, weapons and rules show only alongside its own codex. Armies saved
before a second army existed stay Astartes.

## Development

```
npm install
npm run dev      # local dev server
npm test         # unit tests
npm run check    # type check
npm run check:log # fails if the rules changed without an update log entry
npm run build    # production build
npm run e2e      # browser tests (after a build)
npm run icons    # redraw the app icons from src/lib/art/icon.ts
```

Every push to `main` runs the type check, unit tests, build and browser tests on GitHub Actions,
then deploys to GitHub Pages. Svelte 5 + TypeScript + Vite, installable PWA (vite-plugin-pwa),
data validated with zod at build time.

Unofficial fan reference for a homebrew ruleset; not affiliated with any game publisher.
