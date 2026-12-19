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
- **Battle:** start a game from an army. Set each unit's Priority, then **Next phase** walks the
  turn: units are listed in activation order for the phase, Stratagem Points and Warp Charges are
  added for you, and the end-of-turn clean-up is applied and reported. Tap a wound pip to remove a
  wound; press and hold to put one back. Tap **VP** to score the mission.

## Editing the rules

Everything the app shows comes from the files in `data/`. To change a rule:

1. On GitHub, open the file in `data/` (see the table below), click the pencil icon.
2. Make the change, then click **Commit changes** (straight to `main`).
3. Wait about two minutes: the **Actions** tab shows the build and tests running.
4. On each phone, close the app and open it again while online. The new rules load in the
   background; open it once more if the change is not showing yet.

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
| Questions for the GM | `data/core/questions.md` |

Renaming a weapon: keep the old name in its `aliases` list, so armies already saved on phones
still find it and keep their points. Renaming or removing a unit (or one of its model types) is
safe: saved armies keep the version they were built with and show "No longer in the codex".

Rule pages are Markdown: `# ` is the chapter title and each `## ` heading becomes its own
searchable section.

## Development

```
npm install
npm run dev      # local dev server
npm test         # unit tests
npm run check    # type check
npm run build    # production build
npm run e2e      # browser tests (after a build)
```

Every push to `main` runs the type check, unit tests, build and browser tests on GitHub Actions,
then deploys to GitHub Pages. Svelte 5 + TypeScript + Vite, installable PWA (vite-plugin-pwa),
data validated with zod at build time.

Unofficial fan reference for a homebrew ruleset; not affiliated with any game publisher.
