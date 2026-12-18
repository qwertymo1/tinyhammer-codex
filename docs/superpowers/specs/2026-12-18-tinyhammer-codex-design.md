# Tinyhammer Codex: design

Date: 2026-12-18. Status: approved by owner 2026-12-18.

## Intent

The owner's friend wrote a homebrew 40k-style ruleset ("Tinyhammer") and is the only person at the
table who knows it. Games stall while players ask him. This app puts the whole ruleset, the
Astartes roster and the bookkeeping of a game on every player's phone, so each player can look up
a rule, build a legal army and track their own units during their turn without asking the GM.

Success: in a game night, players resolve their own rules questions from the app, show up with a
points-correct army built in it, and track wounds, tokens and markers on it instead of paper.

## Users and setting

- 3-6 friends, all playing Legiones Astartes (confirmed by the owner). One GM (the friend).
- Phones at the table, often one-handed, in mixed light. Each player uses their own phone for
  their own army; nothing is shared live between phones.

## Goals

1. **Codex (reference):** every rule in the Core Rulebook v2 and the Astartes files, readable and
   searchable from one search box. Weapon names and special-rule names inside a unit sheet or
   weapon profile are tappable and open their definition.
2. **Wound chart lookup:** pick S and T, get the D10 target. Blank (S too low) shows "cannot wound".
3. **Muster (army builder):** build armies from the 40 Astartes datasheets: model counts, variant
   upgrades (e.g. Captain -> Tartaros Captain), wargear swaps from the sheet's named lists, extras
   with their own costs, dedicated transports. Live points total. Force Organization checks with
   plain-language warnings. Several saved armies per phone.
4. **GM overrides:** any stat, any points cost, any weapon profile value on a unit in an army can
   be edited by hand; edited values are visibly marked as changed and can be reset to the sheet.
   A player can also create a unit from scratch (blank datasheet) for one-off GM units.
5. **Battle (game tracker):** pick an army, start a game. For each unit: wound pips per model,
   Priority die (enter or roll), and the order value for the current phase computed from it
   (Ld/Cmd/Int + Priority), Rattled tokens, Broken markers, Shattered, Suppression tokens,
   Suppressed markers, flags (Advanced, Engaged, Regrouping, In Reserve, Embarked, Destroyed).
   The stat line shows penalised values (Broken: -1 SR/CR/OS per marker; Suppressed: -1 M/SR/CR per
   marker; Shattered adds one extra Broken penalty). Game-level: turn number, current phase with a
   one-line reminder of what happens in it, Stratagem Points, Warp Charges, Victory Points, with
   a Dawn of War scoring helper (Relic = turn - 1, 0 on turn 1; Critical Locations 1D6, 0 on
   turn 1; Strategic Points 1; optional objectives).
6. **Share an army:** export/import an army as a file or a copy-paste code, so a list can be sent
   to the GM to check.
7. **Installable and offline:** works as a home-screen app on iPhone and Android, fully offline
   after first load. Updates arrive automatically when the phone next opens the app online.
8. **Looks right:** grimdark, gothic, legible. Dark iron and parchment, gothic display type for
   headings, red/gold accents, high contrast for table use.

## Non-goals

- No live sync between phones, no accounts, no server. Each phone holds its own data.
- No cross-player activation ordering (each phone sorts its own units; players call numbers).
- No dice-rolling attack resolver / combat calculator. The app references and tracks; it does not
  play the game.
- No factions other than Astartes in this version (blank-datasheet units cover edge cases).

## Anti-goals (would be failure even if it works)

- Getting rules wrong silently. Where the source is ambiguous or missing, the app quotes the source
  and shows a visible "unclear in source" note rather than inventing a rule.
- A rules engine that refuses legal-but-unusual GM rulings. Wargear options are guided, not
  enforced; Force Org rules warn, never block.
- Slow or fiddly mid-game: any tracker change must be one tap from the battle screen.
- Using Games Workshop logos, art, fonts or trade dress. Thematic, not copied. Repo and app name
  do not contain "Warhammer".

## Constraints

- Source material (owner-provided, friend-authored):
  - `Core-Rulebook-v2.docx`: canonical core rules (9 phases, wound chart, psychic, army
    construction, cover, missions, transports, weapon types, weapon rules, USRs, stratagems).
  - `Tinyhammer 40k Rules.zip`: Astartes datasheets (40 .ods), Astartes Weapons (.ods, ~90 profiles
    with Base and Twin-Linked costs), Armory (sponson lists), Chapter Tactics, Special Issue
    Equipment, Specialist Ammunition, ATSKNF, missions, older per-topic rule docs.
  - Where v2 and the older docs differ, v2 wins (e.g. phase order: Charge before Command).
- The ruleset is a playtest copy and will change. All rules and unit data live as plain data files
  in the repo that a non-programmer can edit in GitHub's web editor; a push redeploys.
- Public GitHub repo under the owner's account (`qwertymo1`), deployed with GitHub Pages. The owner
  accepted that the rules will be publicly readable.
- Must work on iOS Safari (home-screen PWA) and Android Chrome.

## Approaches considered

1. **Plain static HTML/JS, no build.** Fewest parts, data editable on GitHub. Rejected: the army
   builder (swaps, per-5-models limits, points, force org) and tracker state get unmaintainable
   without components and tests.
2. **Svelte + TypeScript PWA built by GitHub Actions (chosen by owner).** Data files in the repo,
   Actions rebuilds and redeploys on every push (~1 min), unit tests guard points / force org /
   penalty logic so a data edit cannot silently break totals.
3. **Native app-store app.** Rejected: slow updates, iOS needs a paid developer account.

## How it is built (decided)

- Svelte + TypeScript + Vite, PWA with offline service worker, GitHub Pages via Actions.
- All saved armies and game state in the phone's local storage.
- Rules text and unit data are data files in `data/` (Markdown for prose rules, JSON or YAML for
  datasheets, weapons, wound chart, stratagems, missions). The app reads only these; no rule text
  is hard-coded in components.
- Datasheets are converted once from the .ods files by a script, then hand-checked; after that the
  data files are the source of truth (the .ods are not re-imported).

## Points model

- Unit base cost = sum of model counts x Pt/Ea (matches the sheet header, e.g. Tactical 4x18+20=92).
- Variant upgrade: the variant's own Pt/Ea replaces the base model's.
- Wargear swap: cost of the new weapon minus cost of the weapon it replaces, from the weapons file
  (Base cost, or TL cost for twin-linked). Added items cost their listed price. Option lines that
  carry their own cost on the sheet (e.g. Siege Shield 5/ea, Artificer Armor 18, Psyker ML2 17)
  use that cost.
- This swap rule is not written in the source but was confirmed by the owner on 2026-12-18 as how
  the GM prices swaps. Any computed cost can still be overridden by hand.

## Force Organization checks (from v2 4.1, warnings only)

Special <= Battleline; Advanced < Battleline; at least 2 non-HQ per HQ; at least 2 non-Command
per Command; Command points <= 25% of total; each Battleline datasheet max 6 times, others max 3.
Chapter Tactics (optional): up to 3 datasheets promoted (Special -> Battleline, Advanced ->
Special); Land Raider excluded. Per-datasheet limits printed on sheets (e.g. Captain "Limit 1")
also warn. Dedicated transports count with their unit as the rules state.

## Known gaps in the source (shown in-app as "unclear in source", collected on a Questions page)

1. The attack sequence (hit vs SR/CR, armour save vs AP, damage) is never written out.
2. The meaning of the "x2" marks on some option lines (swap pricing itself is settled, see Points
   model).
3. Librarian Powers list is empty on the Librarian sheet.
4. The Librarian sheet lists two different costs for Mastery Level 2/3 (17/40 and 22/50),
   probably base model vs Terminator variants.
5. Twin-linking rule note ("Twin-Linking costs 1.5x, Twin is x2 shots, x2 cost") vs the TL cost
   column: the TL column is used where present, else 1.5x base rounded down.
6. Broken/Suppressed "reduce SR and CR by 1": SR/CR are target numbers (4+), so "reduce" could
   read as 4+ -> 3+ (better). The app applies it as a penalty (4+ -> 5+) and flags it.

## Builder's calls (settled during design review; owner may override)

- Core rules text comes from Core Rulebook v2 only. The older per-topic core docs in the zip
  (Game Turn.odt etc.) are not shown, so outdated wording cannot contradict v2. Astartes-specific
  files from the zip are all used.
- Repo and app name: `tinyhammer-codex` / "Tinyhammer Codex".
- Warp Charges, Stratagem Points and VP are tracked per player (per phone), as the rules assign
  them to the player.
- Backup: army export doubles as backup; the Settings page reminds players to export before
  clearing browser data.
- Data edits are made through GitHub's web editor by anyone the owner adds as a collaborator; the
  repo README explains which file holds what.

## Left to the builder

Component structure, data file schema details, search implementation, exact visual design and
type choices (within the look above), routing, test layout, and how option lines are modelled
(structured where the sheet is regular, free text plus cost where it is not).
